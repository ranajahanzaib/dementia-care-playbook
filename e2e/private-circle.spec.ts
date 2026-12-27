import { expect, test } from "@playwright/test";
import { randomInt, randomUUID } from "node:crypto";
import { Pool } from "pg";
test.skip(!process.env.DATABASE_URL, "Requires a disposable seeded database");
test("private circle care workflow", async ({ page, playwright, baseURL }) => {
  test.setTimeout(30000);
  async function navigate(name: string) {
    const target = page.getByRole("button", { name, exact: true }).first();
    if (!(await target.isVisible()))
      await page.getByRole("button", { name: "More", exact: true }).click();
    await target.click();
  }
  const origin = baseURL!,
    email = randomUUID() + "@example.test",
    password = "Test-" + randomUUID();
  const headers = {
    origin,
    "x-forwarded-for": `198.18.${randomInt(256)}.${randomInt(1, 255)}`,
  };
  const signup = await page.request.post("/api/auth/sign-up/email", {
    headers,
    data: { name: "Owner", email, password },
  });
  expect(signup.ok()).toBeTruthy();
  const created = await page.request.post("/api/workspace", {
    headers,
    data: {
      name: "Test family",
      data: { episodes: [], entries: [], shifts: [], handover: false },
    },
  });
  const { id: circleId } = await created.json();
  await page.goto("/");
  await navigate("Settings");
  await page.getByRole("button", { name: "Create care profile" }).click();
  await page.getByLabel("Preferred name").fill("Alex");
  await page.getByRole("button", { name: "Save profile" }).click();
  await expect(page.getByRole("heading", { name: "Alex" })).toBeVisible();
  await navigate("Get help now");
  await page.getByRole("button", { name: "No immediate concern" }).click();
  await page.getByRole("button", { name: "Repeated questions" }).click();
  for (let i = 0; i < 3; i++)
    await page.getByRole("button", { name: "Not sure" }).click();
  await expect(
    page.getByRole("heading", { name: "Guidance unavailable" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Record observations" }).click();
  await page.getByLabel("Notes").fill("Fictional observation");
  await page.getByRole("button", { name: "Save episode" }).click();
  await expect(page.getByText("Fictional observation")).toBeVisible();
  await navigate("Care playbook");
  await page.getByLabel("Title", { exact: true }).fill("Morning routine");
  await page
    .getByLabel("Observation", { exact: true })
    .fill("Enjoys a quiet breakfast");
  await page.getByRole("button", { name: "Save entry" }).click();
  await expect(page.getByText("Enjoys a quiet breakfast")).toBeVisible();
  const other = await playwright.request.newContext({
    baseURL,
    extraHTTPHeaders: headers,
  });
  const otherEmail = randomUUID() + "@example.test";
  const otherSignup = await other.post("/api/auth/sign-up/email", {
    data: { name: "Caregiver", email: otherEmail, password },
  });
  expect(otherSignup.status()).toBe(200);
  const pool = new Pool({ connectionString: process.env.DATABASE_URL });
  try {
    await pool.query('update "user" set "emailVerified"=true where email=$1', [
      otherEmail,
    ]);
  } finally {
    await pool.end();
  }
  const invite = await page.request.post("/api/invitations", {
    headers,
    data: { action: "invite", circleId, email: otherEmail, role: "caregiver" },
  });
  expect(invite.ok()).toBeTruthy();
  const { token } = await invite.json();
  expect(
    (
      await other.post("/api/invitations", {
        data: { action: "accept", token },
      })
    ).ok(),
  ).toBeTruthy();
  const records = await (
    await page.request.get("/api/records?circleId=" + circleId)
  ).json();
  const suggestion = await other.post("/api/suggestions", {
    data: {
      action: "suggest",
      circleId,
      entryId: records.entries[0].id,
      title: "Morning routine",
      body: "Enjoys tea by the window",
      category: "routine",
    },
  });
  expect(suggestion.ok()).toBeTruthy();
  const pending = await (
    await page.request.get("/api/suggestions?circleId=" + circleId)
  ).json();
  const approve = await page.request.post("/api/suggestions", {
    headers,
    data: { action: "approve", circleId, id: pending.suggestions[0].id },
  });
  expect(approve.ok()).toBeTruthy();
  expect((await page.request.get("/api/privacy")).ok()).toBeTruthy();
  const schedule = await page.request.post("/api/rota", {
    headers,
    data: {
      action: "create",
      circleId,
      title: "Morning care",
      start: "2031-01-01T09:00:00Z",
      end: "2031-01-01T10:00:00Z",
      zone: "UTC",
    },
  });
  expect(schedule.ok()).toBeTruthy();
  await navigate("Care rota");
  await page.getByRole("button", { name: "Claim", exact: true }).click();
  await navigate("Care handover");
  await page
    .getByLabel("Incoming caregiver")
    .selectOption({ label: "Caregiver" });
  await page
    .getByLabel("Immediate responsibilities and observations")
    .fill("Fictional handover");
  await page.getByRole("button", { name: "Create handover" }).click();
  await expect(page.getByText("Fictional handover")).toBeVisible();
  await navigate("Care playbook");
  await page.getByRole("button", { name: "Care summary" }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Print or save as PDF" }),
  ).toBeEnabled();
  const stranger = await playwright.request.newContext({ baseURL });
  expect(
    (await stranger.get("/api/records?circleId=" + circleId)).status(),
  ).toBe(403);
  await stranger.dispose();
  await other.dispose();
});
