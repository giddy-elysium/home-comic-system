import { expect, test, type Page } from "@playwright/test";

test.describe.configure({ mode: "serial" });

function statusButton(page: Page, issue: number, name: "Owned" | "Wanted") {
  return page.getByRole("group", { name: `#${issue} covers` }).getByRole("button", { name: `${name === "Owned" ? "Own" : "Want"} Cover A`, exact: true });
}

async function mark(page: Page, issue: number, name: "Owned" | "Wanted") {
  const saved = page.waitForResponse((response) => response.request().method() === "POST" && response.ok());
  await statusButton(page, issue, name).click();
  await saved;
  await expect(statusButton(page, issue, name)).toHaveAttribute("aria-pressed", "true");
}

async function progress(page: Page) {
  return Number(await page.getByRole("progressbar", { name: "New Mutants progress" }).getAttribute("aria-valuenow"));
}

test("4. Add my first comics: a run not in the catalogue, then one that is", async ({ page }) => {
  await page.goto("/collection");
  await page.getByRole("link", { name: "Find your first comic" }).click();
  await expect(page).toHaveURL("/find");
  await page.goBack();
  await expect(page).toHaveURL("/collection");
  await page.getByRole("navigation", { name: "Main" }).getByRole("link", { name: "Find", exact: true }).click();

  await page.getByRole("searchbox", { name: "Find a run" }).fill("saga");
  await page.getByRole("button", { name: "Find", exact: true }).click();
  await expect(page).toHaveURL("/find?q=saga");
  await expect(page.getByText("That run isn't in the catalogue yet.")).toBeVisible();

  await page.getByRole("link", { name: "Add a series" }).click();
  await expect(page).toHaveURL("/runs/new?title=saga");
  await expect(page.getByRole("textbox", { name: "Title" })).toHaveValue("saga");
  await expect(page.getByRole("button", { name: "Add series and continue" })).toBeDisabled();
  await page.getByRole("link", { name: "Cancel" }).click();
  await expect(page).toHaveURL("/find?q=saga");

  await page.getByRole("searchbox", { name: "Find a run" }).fill("new mutants");
  await page.getByRole("button", { name: "Find", exact: true }).click();
  await page.getByRole("link", { name: "Mark what I own" }).first().click();
  await expect(page).toHaveURL("/runs/new-mutants-2019?show=missing");

  await mark(page, 1, "Owned");
  await page.reload();
  await expect(page.getByRole("group", { name: "#1 covers" })).toBeHidden();
  await page.goto("/runs/new-mutants-2019");
  await expect(statusButton(page, 1, "Owned")).toHaveAttribute("aria-pressed", "true");

  await page.goto("/runs/new-mutants-2019/issues/new");
  await page.getByRole("link", { name: "Cancel" }).click();
  await expect(page).toHaveURL("/runs/new-mutants-2019");
});

test("1. Check whether I own a book, from the search box", async ({ page }) => {
  await page.goto("/collection");
  const search = page.getByRole("combobox");
  await expect(async () => {
    await page.keyboard.press("/");
    await expect(search).toBeFocused({ timeout: 500 });
  }).toPass();

  await search.fill("new mutants 1");
  await expect(page.getByRole("listbox", { name: "Quick results" })).toBeVisible();
  await search.press("Enter");
  await expect(page).toHaveURL(/\/search\?q=new(\+|%20)mutants(\+|%20)1$/);

  const result = page.locator('a[href="/runs/new-mutants-2019/issues/1"]').first();
  await expect(page.getByRole("main").getByText("Owned", { exact: true }).first()).toBeVisible();
  await result.click();
  await expect(page).toHaveURL("/runs/new-mutants-2019/issues/1");

  await page.goBack();
  await expect(page).toHaveURL(/\/search\?q=new(\+|%20)mutants(\+|%20)1$/);
  await expect(page.locator('a[href="/runs/new-mutants-2019/issues/1"]').first()).toBeVisible();
});

test("2. Browse at home and pick something to read", async ({ page }) => {
  await page.goto("/collection?publisher=Marvel");
  await expect(page.getByText("Reading").first()).toBeVisible();
  await page.getByRole("group", { name: "View" }).getByRole("link", { name: "list" }).click();
  await expect(page).toHaveURL("/collection?view=list&publisher=Marvel");
  await page.getByRole("group", { name: "View" }).getByRole("link", { name: "Covers" }).click();
  await expect(page).toHaveURL("/collection?publisher=Marvel");

  await page.locator('a[href="/runs/new-mutants-2019"]').first().click();
  await expect(page).toHaveURL("/runs/new-mutants-2019");

  await page.locator('a[href="/runs/new-mutants-2019/issues/2"]').first().click();
  await expect(page).toHaveURL("/runs/new-mutants-2019/issues/2");
  await expect(page.getByRole("region", { name: "Reading (preview)" })).toBeVisible();

  await page.goBack();
  await expect(page).toHaveURL("/runs/new-mutants-2019");
  await page.goForward();
  await page.getByRole("navigation", { name: "Breadcrumb" }).getByRole("link", { name: "New Mutants" }).click();
  await expect(page).toHaveURL("/runs/new-mutants-2019");
});

test("3. Complete a run: want an issue, then buy it from the wishlist", async ({ page }) => {
  await page.goto("/runs/new-mutants-2019?show=missing");
  const before = await progress(page);
  await mark(page, 12, "Wanted");

  await page.getByRole("link", { name: /^Wishlist/ }).click();
  await expect(page).toHaveURL("/wishlist");
  const bought = page.getByRole("button", { name: "I bought it for New Mutants #12" });
  await expect(bought).toBeVisible();

  await page.locator('a[href="/runs/new-mutants-2019/issues/12/copies/new?from=wishlist"]').click();
  await expect(page.getByText("Saving this marks the wishlist entry as bought.")).toBeVisible();
  await page.getByRole("link", { name: "Cancel" }).click();
  await expect(page).toHaveURL("/wishlist");
  await expect(bought).toBeVisible();

  await bought.click();
  await expect(bought).toBeHidden();
  await expect(page.getByRole("main").getByRole("status")).toHaveText("New Mutants #12 is marked as owned, and is now in your collection.");

  await page.goto("/runs/new-mutants-2019");
  expect(await progress(page)).toBe(before + 1);
  await expect(statusButton(page, 12, "Owned")).toHaveAttribute("aria-pressed", "true");
});

test("5. Add a series from Image Comics with what's out, then add it again", async ({ page }) => {
  await page.goto("/find?q=final+boss");
  const image = page.getByRole("region", { name: "From Image Comics" });
  await image.getByRole("link", { name: /^Preview and (add|update) Final Boss$/ }).click();
  await expect(page).toHaveURL("/find/image/final-boss?q=final%20boss");
  await expect(page.getByRole("heading", { name: "Choose what you own" })).toBeFocused();
  await expect(page.getByText("Nothing marked owned yet.")).toBeVisible();

  await page.getByText(/^All released \(\d+\)$/).click();
  await expect(page.getByText(/^Marks \d+ issues owned\.$/)).toBeVisible();
  await page.getByRole("button", { name: "Add Final Boss" }).click();
  await expect(page).toHaveURL("/runs/final-boss-2025");
  const owned = await page.getByRole("progressbar", { name: "Final Boss progress" }).getAttribute("aria-valuenow");
  expect(Number(owned)).toBeGreaterThan(0);
  const copies = await page.getByRole("list", { name: "In this run" }).locator("li").first().textContent();

  await page.goto("/find?q=final+boss");
  await expect(image.getByText("In your catalogue:")).toBeVisible();
  await image.getByRole("link", { name: /^Preview and (add|update) Final Boss$/ }).click();
  await expect(page.getByText("Already in your catalogue.")).toBeVisible();
  await page.getByText(/^All released \(\d+\)$/).click();
  await page.getByRole("button", { name: "Add Final Boss" }).focus();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL("/runs/final-boss-2025");
  await expect(page.getByRole("list", { name: "In this run" }).locator("li").first()).toHaveText(copies!);
});

test("6. Choose the issues I own from an Image page with two runs", async ({ page }) => {
  await page.goto("/find/image/m-a-s-k");
  await expect(page.getByRole("heading", { name: "2 runs on this Image page" })).toBeFocused();
  const origins = page.getByRole("region", { name: "M.A.S.K. Origins" });
  await origins.getByRole("checkbox", { name: "Add this run" }).uncheck();
  await expect(page.getByRole("button", { name: "Add M.A.S.K." })).toBeVisible();

  const mask = page.getByRole("region", { name: "M.A.S.K.", exact: true });
  await mask.getByText("Let me choose").click();
  await mask.getByRole("checkbox", { name: "I own M.A.S.K. #1" }).check({ force: true });
  await mask.getByRole("checkbox", { name: "I own M.A.S.K. #2" }).check({ force: true });
  await expect(page.getByText("Marks 2 issues owned.")).toBeVisible();
  await page.getByRole("button", { name: "Add M.A.S.K." }).click();

  await expect(page).toHaveURL("/runs/m-a-s-k-2026");
  await expect(page.getByRole("progressbar", { name: "M.A.S.K. progress" })).toHaveAttribute("aria-valuenow", "2");
  await page.goto("/find?q=mask");
  await expect(page.getByRole("region", { name: "From Image Comics" }).getByRole("link", { name: "M.A.S.K.", exact: true })).toBeVisible();
});

test("7. Paste an Image link: a one-shot with no series, a series, and a link from elsewhere", async ({ page }) => {
  const paste = async (link: string) => {
    await page.goto("/find");
    await page.getByRole("searchbox", { name: "Find a run" }).fill(link);
    await page.getByRole("button", { name: "Find", exact: true }).click();
  };

  await paste("https://imagecomics.com/comics/releases/gray-lady-1");
  await expect(page).toHaveURL("/find/image/releases/gray-lady-1");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Gray Lady");
  await expect(page.getByText("24 December 2025")).toBeVisible();
  await page.getByText("All released (1)").click();
  await page.getByRole("button", { name: "Add Gray Lady" }).click();
  await expect(page).toHaveURL("/runs/gray-lady-2025");
  await expect(page.getByRole("heading", { name: "Annuals, specials and one-shots" })).toBeVisible();
  await expect(page.getByRole("progressbar", { name: "Gray Lady progress" })).toHaveAttribute("aria-valuenow", "1");

  await paste("https://imagecomics.com/comics/series/final-boss");
  await expect(page).toHaveURL("/find/image/final-boss");

  await paste("https://www.marvel.com/comics/issue/1");
  await expect(page.getByRole("main").getByRole("alert")).toHaveText(/^Only Image Comics links work for now\..*Nothing was saved\.$/);
});

test("8. Every screen keeps its place through reload, back and forward", async ({ page }) => {
  const visits = [
    "/collection?size=l&status=missing",
    "/collection?view=list",
    "/runs/new-mutants-2019?show=owned",
    "/runs/new-mutants-2019/issues/4",
    "/wishlist",
    "/pull-list",
    "/find?q=mutants",
    "/search?q=new+mutants+4",
    "/settings"
  ];
  for (const url of visits) {
    await page.goto(url);
    const heading = await page.locator("h1").textContent();
    await page.reload();
    await expect(page).toHaveURL(url);
    await expect(page.locator("h1")).toHaveText(heading!);
  }
  for (const url of [...visits].reverse().slice(1)) {
    await page.goBack();
    await expect(page).toHaveURL(url);
  }
  for (const url of visits.slice(1)) {
    await page.goForward();
    await expect(page).toHaveURL(url);
  }
});

test("9. Correct a run's title and an issue's date, then undo", async ({ page }) => {
  await page.goto("/runs/a-man-among-ye-2020");
  await page.getByRole("button", { name: "Correct this run" }).click();
  await page.getByRole("textbox", { name: "Title" }).fill("A Man Among Ye (corrected)");
  await page.getByRole("button", { name: "Save correction" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("A Man Among Ye (corrected)");
  await expect(page.getByText("You corrected this run. The catalogue has “A Man Among Ye”.")).toBeVisible();

  await page.goto("/collection");
  await expect(page.getByRole("main").getByText("A Man Among Ye (corrected)").first()).toBeVisible();

  await page.goto("/runs/a-man-among-ye-2020/issues/1");
  await page.getByRole("button", { name: "Correct this issue" }).click();
  await page.getByLabel("Release date").fill("2020-06-01");
  await page.getByRole("button", { name: "Save correction" }).click();
  await expect(page.getByText("Released 1 June 2020")).toBeVisible();
  await page.getByRole("button", { name: "Undo my correction" }).click();
  await expect(page.getByRole("button", { name: "Undo my correction" })).toBeHidden();

  await page.goto("/runs/a-man-among-ye-2020");
  await page.getByRole("button", { name: "Undo my correction" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("A Man Among Ye");
});
