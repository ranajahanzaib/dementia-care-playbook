import { expect, test } from "@playwright/test";
test("safety gate and guided flow", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto("/");
  await expect(
    page.getByRole("heading", { name: "Care overview" }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Get help now", exact: true })
    .last()
    .click();
  await page.getByRole("button", { name: "Yes or I’m concerned" }).click();
  await expect(
    page.getByText("For immediate danger", { exact: false }),
  ).toContainText("emergency services");
  await page.getByRole("button", { name: "Start safety check again" }).click();
  await page.getByRole("button", { name: "No immediate concern" }).click();
  await page.getByRole("button", { name: "Repeated questions" }).click();
  for (let i = 0; i < 3; i++)
    await page.getByRole("button", { name: "Not sure" }).click();
  await expect(
    page.getByRole("heading", { name: "Approach to consider" }),
  ).toBeVisible();
  expect(errors).toEqual([]);
});
