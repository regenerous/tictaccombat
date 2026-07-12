import { expect, test } from "@playwright/test";

test.beforeEach(async ({ page }) => {
  await page.goto("/");
  await page.evaluate(() => localStorage.clear());
  await page.reload();
});

test("plays a winning round, increments the score, and connects the winning cells", async ({ page }) => {
  const cells = page.locator("[data-cell]");
  await expect(cells).toHaveCount(16);

  await cells.nth(0).click();
  await expect(page.locator(".claim-effect")).toBeVisible();

  for (const index of [4, 1, 5, 2, 6, 3]) {
    await cells.nth(index).click();
  }

  await expect(page.locator("[data-status]")).toContainText("Maya wins");
  await expect(page.locator('[data-player-score="0"]')).toHaveText("1");
  await expect(page.locator('[data-player-score="0"]')).toHaveAttribute("aria-label", "1 win");
  await expect(page.locator(".cell.is-winning")).toHaveCount(4);
  await expect(page.locator("[data-win-connection]")).toBeVisible();
  await expect(page.locator("[data-win-line]")).toHaveAttribute("x1", /.+/);
  await expect(page.locator("[data-win-line]")).toHaveAttribute("x2", /.+/);
  await expect(cells.nth(7)).toBeDisabled();

  await page.locator("[data-new-round]").click();
  await expect(page.locator("[data-status]")).toContainText("Leo’s turn");
  await expect(cells.nth(0)).toBeEmpty();
  await expect(page.locator("[data-win-connection]")).toBeHidden();
});

test("switches and remembers all three themes", async ({ page }) => {
  for (const theme of ["cozy", "arcade", "neon"]) {
    await page.locator(`[data-theme-choice="${theme}"]`).click();
    await expect(page.locator("body")).toHaveAttribute("data-theme", theme);
  }

  await page.locator('[data-theme-choice="cozy"]').click();
  await page.reload();
  await expect(page.locator("body")).toHaveAttribute("data-theme", "cozy");
  await expect(page.locator('[data-theme-choice="cozy"]')).toHaveAttribute("aria-pressed", "true");
});

test("toggles and remembers sound preferences", async ({ page }) => {
  const soundToggle = page.locator("[data-sound-toggle]");
  await expect(soundToggle).toHaveAttribute("aria-pressed", "true");
  await soundToggle.click();
  await expect(soundToggle).toHaveAttribute("aria-pressed", "false");
  await page.reload();
  await expect(soundToggle).toHaveAttribute("aria-pressed", "false");
});

test("edits player names and lets each player choose a distinct fighter", async ({ page }) => {
  await page.locator("[data-edit-players]").click();
  await page.locator('[data-name-input="0"]').fill("Avery");
  await page.locator('[data-name-input="1"]').fill("Sam");
  await page.locator('[data-fighter-options="0"] button[aria-label="Rocket"]').click();
  await page.locator('[data-fighter-options="1"] button[aria-label="Alien"]').click();
  await page.locator("[data-save-players]").click();

  await expect(page.locator('[data-player-name="0"]')).toHaveText("Avery");
  await expect(page.locator('[data-player-name="1"]')).toHaveText("Sam");
  await expect(page.locator('[data-player-fighter="0"]')).toHaveText("🚀");
  await expect(page.locator('[data-player-fighter="1"]')).toHaveText("👾");
});

test("fits the device width and keeps game controls touch friendly", async ({ page }) => {
  const measurements = await page.evaluate(() => ({
    viewportWidth: document.documentElement.clientWidth,
    documentWidth: document.documentElement.scrollWidth,
    cellSizes: [...document.querySelectorAll("[data-cell]")].map((cell) => cell.getBoundingClientRect().width),
    actionHeights: [...document.querySelectorAll(".action-button")]
      .filter((button) => button.getClientRects().length > 0)
      .map((button) => button.getBoundingClientRect().height),
  }));

  expect(measurements.documentWidth).toBeLessThanOrEqual(measurements.viewportWidth);
  expect(Math.min(...measurements.cellSizes)).toBeGreaterThanOrEqual(44);
  expect(Math.min(...measurements.actionHeights)).toBeGreaterThanOrEqual(44);
});
