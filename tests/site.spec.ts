import { test, expect } from "@playwright/test";
test("layouts and menu", async ({ page, browserName }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/");
  await expect(page.locator("aside")).toHaveCount(0);
  await expect(page.locator(".counter")).toBeVisible();
  for (const [width, height] of [
    [320, 640],
    [375, 812],
    [390, 844],
    [768, 1024],
    [1024, 768],
    [1440, 900],
    [1920, 1080],
    [2560, 1080],
  ]) {
    await page.setViewportSize({ width, height });
    await page.evaluate(() => document.fonts.ready);
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(width);
    if (browserName === "chromium" && [390, 1440].includes(width))
      await page.screenshot({ path: "art/" + width + ".png" });
  }
  await page.setViewportSize({ width: 375, height: 812 });
  await page.click(".hamb");
  await page.keyboard.press("Escape");
  await expect(page.locator(".hamb")).toBeFocused();
  await page.click(".hamb");
  await page.locator('dialog a[href="#gallery"]').click();
  await expect(page).toHaveURL(/#gallery/);
  await page.locator("summary").first().click();
  await expect(page.locator("details[open]")).toHaveCount(1);
  expect(errors).toEqual([]);
});
test("opening", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/");
  await expect(page.locator("aside button")).toBeVisible();
  if (page.context().browser()?.browserType().name() !== "firefox")
    await page.click("aside button");
  await expect(page.locator("aside")).toHaveCount(0);
});
test("mock group and retry", async ({ page }) => {
  let calls = 0;
  await page.route("**/rest/v1/rpc/submit_endnote*", (r) =>
    r.fulfill(
      ++calls === 1
        ? { status: 400, json: { code: "22023" } }
        : { json: "ENDNOTE-099" },
    ),
  );
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto("/");
  await page.click(".actions button");
  const click = (name: string) =>
    page.getByRole("button", { name, exact: true }).click();
  await click("Next");
  await expect(page.locator("[aria-invalid=true]")).toHaveCount(3);
  for (const [k, v] of Object.entries({
    participantName: "Test",
    contact: "9000000000",
    classSection: "11 A",
  }))
    await page.fill("[name=" + k + "]", v);
  await click("Next");
  await page.selectOption("[name=activity]", "Dance");
  await page.selectOption("[name=participation]", "Group");
  await click("Next");
  await page.fill("[name=teamName]", "ABC");
  await page.fill("[name=teamMembers]", "A and B");
  await click("Next");
  await click("Submit registration");
  await expect(page.getByText(/Check your details/)).toBeVisible();
  await click("Submit registration");
  await expect(page.getByText("ENDNOTE-099")).toBeVisible();
  expect(calls).toBe(2);
});
test("admin requires login", async ({ page }) => {
  await page.goto("/admin");
  await expect(page.getByText("Organizer sign-in")).toBeVisible();
  await expect(page.locator("table")).toHaveCount(0);
});
test("mock admin edit and delete", async ({ page }) => {
  let rows = [
    {
      id: "123",
      registration_id: "ENDNOTE-022",
      participantName: "Alice",
      contact: "9000000000",
      activity: "Dance",
      classSection: "11 B",
      participation: "Solo",
      created_at: new Date().toISOString(),
    },
  ];
  await page.route("**/api/organizer", (r) => {
    const { action, payload } = r.request().postDataJSON();
    if (action === "edit") Object.assign(rows[0], payload.entry);
    if (action === "delete") rows = [];
    return r.fulfill({
      json:
        action === "login"
          ? { session: "mock" }
          : action === "list"
            ? rows
            : { id: "123" },
    });
  });
  await page.goto("/admin");
  await expect(page.locator("form input")).toHaveCount(1);
  await page.fill("[name=password]", "mock");
  await page.click("form button");
  await page.getByLabel("Search").fill("absent");
  await expect(page.getByText("0 records")).toBeVisible();
  await page.getByText("Clear filters").click();
  await page.getByRole("button", { name: "ENDNOTE-022" }).click();
  await page.getByText("Edit", { exact: true }).click();
  await page.fill("[name=participantName]", "Ann");
  for (const name of ["Next", "Next", "Save changes"])
    await page.getByRole("button", { name, exact: true }).click();
  await expect(page.getByText("Ann", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "ENDNOTE-022" }).click();
  page.once("dialog", (d) => d.accept());
  await page.getByText("Delete", { exact: true }).click();
  await expect(page.getByText("0 records")).toBeVisible();
});
test("pass ticket", async ({ page, browserName, context }) => {
  if (browserName === "chromium")
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto("/");
  const buttons = page.getByRole("button", { name: "Get Your Passes" });
  await expect(buttons).toHaveCount(3);
  await buttons.first().click();
  await expect(page.locator("dialog a")).toHaveAttribute(
    "href",
    "https://www.instagram.com/endnote_2026/",
  );
  await expect(page.locator("dialog")).toContainText(
    "Only the organizers can confirm entry",
  );
  if (browserName === "chromium") {
    await page.screenshot({ path: "art/pass.png" });
    await page.locator(".ticket button").click();
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(
      "@endnote_2026",
    );
  }
  await page.keyboard.press("Escape");
  await buttons.nth(1).click();
  await page.keyboard.press("Escape");
  await buttons.last().click();
  await page.locator("dialog .close").click();
  await expect(page.locator("dialog")).toHaveCount(0);
});

