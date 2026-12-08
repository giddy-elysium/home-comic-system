import { expect, test } from "@playwright/test";

test("the API page works offline: it shows every route and reaches nothing outside the app", async ({ page, baseURL }) => {
  const outside: string[] = [];
  page.on("request", (request) => {
    if (!request.url().startsWith(baseURL!)) outside.push(request.url());
  });

  await page.goto("/api-docs");
  await expect(page.getByRole("heading", { name: "Quick search results" })).toBeVisible({ timeout: 15000 });
  await expect(page.getByRole("heading", { name: "setIssueStatus" })).toBeVisible();
  await expect(page.getByText("Developer Tools")).toHaveCount(0);

  const document = await (await page.request.get("/api/openapi.json")).json();
  for (const route of Object.keys(document.paths)) await expect(page.getByText(route).first()).toBeVisible();

  expect(outside).toEqual([]);
});
