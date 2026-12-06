import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

const pages = [
  "/collection",
  "/collection?view=list",
  "/search?q=new+mutants+4",
  "/runs/new-mutants",
  "/runs/new-mutants/issues/4",
  "/runs/new-mutants/issues/4/copies/new?from=wishlist",
  "/copies/sample",
  "/wishlist",
  "/add",
  "/runs/new",
  "/runs/new-mutants/issues/new",
  "/settings",
  "/runs/no-such-run"
];

async function problems(page: Page) {
  const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"]).analyze();
  return results.violations.map((v) => `${v.id}: ${v.help} (${v.nodes.map((n) => [n.target.join(" "), n.any[0]?.message].filter(Boolean).join(" → ")).join("; ")})`);
}

for (const url of pages) {
  test(`${url} has no accessibility problems`, async ({ page }) => {
    await page.goto(url);
    await expect(page.locator("h1")).toBeVisible();
    expect(await problems(page)).toEqual([]);
  });
}

test("the wishlist with wanted issues, and search with quick results open, have no accessibility problems", async ({ page }) => {
  await page.goto("/runs/new-mutants");
  for (const issue of ["#4", "#7"]) {
    const wanted = page.getByRole("group", { name: `${issue} status` }).getByRole("button", { name: "Wanted" });
    if ((await wanted.getAttribute("aria-pressed")) !== "true") await wanted.click();
    await expect(wanted).toHaveAttribute("aria-pressed", "true");
  }

  await page.goto("/wishlist");
  await expect(page.getByRole("button", { name: "I bought it for New Mutants #4" })).toBeVisible();
  expect(await problems(page)).toEqual([]);

  await page.getByRole("combobox").fill("new mutants");
  await expect(page.getByRole("listbox")).toBeVisible();
  expect(await problems(page)).toEqual([]);
});
