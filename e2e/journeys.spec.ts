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

  const saved = page.waitForResponse((response) => response.request().method() === "POST" && response.ok());
  await statusButton(page, 1, "Owned").click();
  await saved;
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
