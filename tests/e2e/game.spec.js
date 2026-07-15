import { expect, test } from "@playwright/test";

test.beforeEach(async ({ page }) => {
  await page.goto("/");
  await page.evaluate(() => {
    localStorage.clear();
    localStorage.setItem("tic-tac-combat-settings-v1", JSON.stringify({
      theme: "neon",
      soundEnabled: true,
      fightersConfigured: true,
      players: [
        { name: "Maya", fighter: "🐉", score: 0 },
        { name: "Leo", fighter: "🦊", score: 0 },
      ],
    }));
  });
  await page.reload();
});

test("prompts first-time players to name and choose their fighters", async ({ page }) => {
  await page.evaluate(() => localStorage.clear());
  await page.reload();

  const overlay = page.locator("[data-setup-overlay]");
  const fightersButton = page.locator("[data-setup-fighters]");
  await expect(overlay).toBeVisible();
  await expect(overlay).toContainText("Give both players a name and choose their objects");
  await expect(fightersButton).toBeFocused();
  await expect(fightersButton).toHaveCSS("animation-name", "setup-fighters-pulse");

  await fightersButton.click();
  await expect(page.locator("[data-fighter-dialog]")).toBeVisible();
  await page.locator('[data-name-input="0"]').fill("Nova");
  await page.locator('[data-name-input="1"]').fill("Blaze");
  await page.locator('[data-fighter-options="0"] button[aria-label="Rocket"]').click();
  await page.locator('[data-fighter-options="1"] button[aria-label="Alien"]').click();
  await page.locator("[data-save-players]").click();

  await expect(overlay).toBeHidden();
  await expect(page.locator('[data-player-name="0"]')).toHaveText("Nova");
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem("tic-tac-combat-settings-v1")).fightersConfigured)).toBe(true);

  await page.reload();
  await expect(overlay).toBeHidden();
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

  const victoryOverlay = page.locator("[data-victory-overlay]");
  await expect(victoryOverlay).toBeVisible();
  await expect(page.locator("[data-victory-name]")).toHaveText("Maya");
  await expect(page.locator("[data-victory-fighter]")).toHaveText("🐉");
  await expect(page.locator("[data-victory-new-game]")).toBeFocused();
  await expect(page.locator(".victory-laser").first()).toBeVisible();
  await expect(page.locator(".victory-firework").first()).toBeVisible();

  await page.locator("[data-victory-new-game]").click();
  await expect(page.locator("[data-status]")).toContainText("Leo’s turn");
  await expect(cells.nth(0)).toBeEmpty();
  await expect(page.locator("[data-win-connection]")).toBeHidden();
  await expect(victoryOverlay).toBeHidden();
});

test("fits a maximum-length winner name without truncating it", async ({ page }) => {
  await page.locator("[data-edit-players]").click();
  await page.locator('[data-name-input="0"]').fill("The Hacker 123");
  await page.locator("[data-save-players]").click();

  const cells = page.locator("[data-cell]");
  for (const index of [0, 4, 1, 5, 2, 6, 3]) {
    await cells.nth(index).click();
  }

  const winnerName = page.locator("[data-victory-name]");
  await expect(winnerName).toHaveText("The Hacker 123");
  await expect(winnerName).toBeVisible();
  const measurements = await winnerName.evaluate((element) => ({
    clientWidth: element.clientWidth,
    scrollWidth: element.scrollWidth,
  }));
  expect(measurements.scrollWidth).toBeLessThanOrEqual(measurements.clientWidth + 1);
});

test("uses Neon Arena as the only theme and migrates old preferences", async ({ page }) => {
  await page.evaluate(() => {
    const settings = JSON.parse(localStorage.getItem("tic-tac-combat-settings-v1"));
    localStorage.setItem("tic-tac-combat-settings-v1", JSON.stringify({ ...settings, theme: "cozy" }));
  });
  await page.reload();
  await expect(page.locator("body")).toHaveAttribute("data-theme", "neon");
  await expect(page.locator("html")).toHaveAttribute("data-theme", "neon");
  await expect(page.locator("[data-theme-choice]")).toHaveCount(0);
  await expect(page.locator(".theme-picker")).toHaveCount(0);
  await expect(page.locator(".game-header [data-sound-toggle]")).toBeVisible();
  expect(await page.locator("html").evaluate((element) => getComputedStyle(element).backgroundImage)).not.toBe("none");
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem("tic-tac-combat-settings-v1")).theme)).toBe("neon");
});

test("toggles and remembers sound preferences", async ({ page }) => {
  const soundToggle = page.locator("[data-sound-toggle]");
  await expect(soundToggle).toHaveAttribute("aria-pressed", "true");
  await soundToggle.click();
  await expect(soundToggle).toHaveAttribute("aria-pressed", "false");
  await page.reload();
  await expect(soundToggle).toHaveAttribute("aria-pressed", "false");
});

test("collects, stores, fires, and consumes a Random Bullet without ending the turn", async ({ page }) => {
  await page.addInitScript(() => {
    Math.random = () => 0;
  });
  await page.reload();

  const cells = page.locator("[data-cell]");
  const bullet = page.locator('[data-bullet-power="0"]');
  await expect(bullet).toBeHidden();

  await cells.nth(0).click();
  const bulletPickup = page.locator(".power-pickup-flight--bullet");
  await expect(bulletPickup).toBeVisible();
  await expect(bulletPickup.locator(".random-bullet-icon")).toBeVisible();
  await expect(bulletPickup).toHaveCSS("animation-name", "power-pickup-reveal");
  await expect(bullet).toBeVisible();
  await expect(page.locator('[data-bullet-count="0"]')).toHaveText("1");
  await expect(page.locator("[data-status]")).toContainText("Random Bullet");
  await expect(bullet).not.toHaveClass(/is-collecting/);

  const bulletBox = await bullet.boundingBox();
  expect(bulletBox.width).toBeGreaterThanOrEqual(44);
  expect(bulletBox.height).toBeGreaterThanOrEqual(44);
  const nameIsClipped = await page.locator('[data-player-name="0"]').evaluate(
    (name) => name.scrollWidth > name.clientWidth,
  );
  expect(nameIsClipped).toBe(false);

  await cells.nth(4).click();
  await expect(bullet).toBeEnabled();
  await bullet.click();
  await expect(page.locator(".random-bullet-projectile")).toBeVisible();
  await expect(page.locator(".random-bullet-explosion")).toBeVisible();
  await expect(bullet).toBeHidden({ timeout: 3000 });
  await expect(cells.nth(0)).toBeEmpty();
  await expect(page.locator('[data-player-card="0"]')).toHaveClass(/is-current/);
  await expect(page.locator("[data-status]")).toContainText("Maya’s turn");
});

test("collects and activates Jumble with a full pickup and board shuffle animation", async ({ page }) => {
  await page.addInitScript(() => {
    Math.random = () => 0;
  });
  await page.reload();

  const cells = page.locator("[data-cell]");
  const jumble = page.locator('[data-jumble-power="1"]');
  await expect(jumble).toBeHidden();

  await cells.nth(4).click();
  await cells.nth(3).click();
  const jumblePickup = page.locator(".power-pickup-flight--jumble");
  await expect(jumblePickup).toBeVisible();
  await expect(jumblePickup).toHaveCSS("animation-name", "power-pickup-reveal");
  await expect(jumble).toBeVisible();
  await expect(page.locator('[data-jumble-count="1"]')).toHaveText("1");
  await expect(page.locator("[data-status]")).toContainText("Jumble");

  await cells.nth(5).click();
  await expect(jumble).toBeEnabled();
  await jumble.click();
  await expect(page.locator(".jumble-vortex")).toBeVisible();
  await expect(page.locator(".jumble-piece")).toHaveCount(3);
  await expect(page.locator(".jumble-piece").first()).toHaveCSS("animation-name", "jumble-piece-flight");
  await expect(page.locator("[data-board]")).toHaveAttribute("aria-busy", "true");
  await expect(jumble).toBeHidden();

  await expect(page.locator(".jumble-vortex")).toBeHidden({ timeout: 4000 });
  await expect(page.locator("[data-board]")).not.toHaveAttribute("aria-busy", "true");
  await expect(cells.nth(0)).not.toBeEmpty();
  await expect(cells.nth(1)).not.toBeEmpty();
  await expect(cells.nth(2)).not.toBeEmpty();
  await expect(cells.nth(3)).toBeEmpty();
  await expect(cells.nth(4)).toBeEmpty();
  await expect(cells.nth(5)).toBeEmpty();
  await expect(page.locator('[data-player-card="1"]')).toHaveClass(/is-current/);
  await cells.nth(6).click();
  await expect(cells.nth(6)).not.toBeEmpty();
});

test("collects Tornado, targets a column, and blows both players toward the screen and sides", async ({ page }) => {
  await page.addInitScript(() => {
    Math.random = () => 0;
  });
  await page.reload();

  const cells = page.locator("[data-cell]");
  const tornadoPower = page.locator('[data-tornado-power="0"]');
  await expect(tornadoPower).toBeHidden();

  await cells.nth(4).click();
  const pickup = page.locator(".power-pickup-flight--tornado");
  await expect(pickup).toBeVisible();
  await expect(pickup.locator(".tornado-icon")).toHaveText("🌪️");
  await expect(pickup).toHaveCSS("animation-name", "power-pickup-reveal");
  await expect(tornadoPower).toBeVisible();
  await expect(page.locator('[data-tornado-count="0"]')).toHaveText("1");
  await expect(page.locator("[data-status]")).toContainText("Tornado");
  await pickup.waitFor({ state: "detached" });

  await cells.nth(0).click();
  await expect(tornadoPower).toBeEnabled();
  await tornadoPower.click();
  await expect(page.locator("[data-status]")).toContainText("choose a column");
  await expect(page.locator("[data-board]")).toHaveClass(/is-tornado-targeting/);
  await expect(page.locator(".cell.is-tornado-target")).toHaveCount(16);
  await expect(cells.nth(5)).toHaveCSS("animation-name", "tornado-column-breathe");
  await expect(cells.nth(0)).toBeEnabled();
  await expect(cells.nth(0)).toHaveAttribute("aria-label", "Clear column 1 with Tornado");

  await cells.nth(8).hover();
  await expect(page.locator(".cell.is-tornado-column-hover")).toHaveCount(4);
  await cells.nth(8).click();

  const tornado = page.locator(".tornado-funnel");
  const flyingPieces = page.locator(".tornado-piece");
  await expect(tornado).toBeVisible();
  await expect(tornado).toContainText("🌪️");
  await expect(tornado).toHaveCSS("animation-name", "tornado-sweep");
  await expect(flyingPieces).toHaveCount(2);
  await expect(flyingPieces.first()).toHaveCSS("animation-name", "tornado-piece-flight");
  await expect(page.locator("[data-board]")).toHaveAttribute("aria-busy", "true");
  await expect(tornadoPower).toBeHidden();

  await page.waitForTimeout(1100);
  await expect(page.locator(".tornado-piece.has-taken-flight")).toHaveCount(2);
  await expect(cells.nth(0)).toBeEmpty();
  await expect(cells.nth(4)).toBeEmpty();
  await expect(flyingPieces).toHaveCount(2);

  await expect(tornado).toBeHidden({ timeout: 5000 });
  await expect(page.locator("[data-board]")).not.toHaveAttribute("aria-busy", "true");
  await expect(cells.nth(0)).toBeEmpty();
  await expect(cells.nth(4)).toBeEmpty();
  await expect(page.locator('[data-player-card="0"]')).toHaveClass(/is-current/);
  await expect(page.locator("[data-status]")).toContainText("Maya’s turn");
});

test("animates and preserves every fighter when Jumble is used on a crowded board", async ({ page }) => {
  test.setTimeout(60_000);
  await page.addInitScript(() => {
    Math.random = () => 0;
  });
  await page.reload();
  const pageErrors = [];
  page.on("pageerror", (error) => pageErrors.push(error.message));
  const cells = page.locator("[data-cell]");

  for (const index of [0, 3, 1, 4, 6, 2, 5, 8, 10]) {
    await cells.nth(index).click();
    if ([0, 1, 2, 3].includes(index)) {
      await page.locator(".power-pickup-flight").waitFor({ state: "detached" });
    }
  }

  await expect(page.locator(".cell.is-filled")).toHaveCount(9);
  await page.locator('[data-jumble-power="1"]').click();
  await expect(page.locator(".jumble-piece")).toHaveCount(9);
  await expect(page.locator(".jumble-piece").last()).toHaveCSS("animation-name", "jumble-piece-flight");
  await expect(page.locator(".jumble-animation-layer")).toBeHidden({ timeout: 4000 });
  await expect(page.locator(".cell.is-filled")).toHaveCount(9);
  expect(pageErrors).toEqual([]);
  await expect(cells.nth(15)).toBeEnabled();
});

test("keeps the Jumble flight animation isolated across Random Bullet edge cases", async ({ page }) => {
  test.setTimeout(120_000);
  await page.addInitScript(() => {
    Math.random = () => 0;
  });

  async function waitForPickup() {
    await page.locator(".power-pickup-flight").waitFor({ state: "detached" });
  }

  async function verifyJumbleFlight(playerIndex) {
    await page.locator(`[data-jumble-power="${playerIndex}"]`).click();
    const layer = page.locator(".jumble-animation-layer");
    const firstPiece = page.locator(".jumble-piece").first();
    await expect(layer).toBeVisible();
    await expect(firstPiece).toHaveCSS("animation-name", "jumble-piece-flight");
    const start = await firstPiece.boundingBox();
    await page.waitForTimeout(320);
    const inFlight = await firstPiece.boundingBox();
    expect(Math.hypot(inFlight.x - start.x, inFlight.y - start.y)).toBeGreaterThan(8);
  }

  // The activating player is still holding a collected Random Bullet.
  await page.reload();
  let cells = page.locator("[data-cell]");
  await cells.nth(0).click();
  await waitForPickup();
  await cells.nth(4).click();
  await cells.nth(3).click();
  await waitForPickup();
  await cells.nth(5).click();
  await verifyJumbleFlight(0);

  // The opponent, rather than the activating player, is holding the Bullet.
  await page.reload();
  cells = page.locator("[data-cell]");
  await cells.nth(4).click();
  await cells.nth(0).click();
  await waitForPickup();
  await cells.nth(5).click();
  await cells.nth(3).click();
  await waitForPickup();
  await cells.nth(6).click();
  await verifyJumbleFlight(1);

  // The activating player already fired the collected Bullet.
  await page.reload();
  cells = page.locator("[data-cell]");
  await cells.nth(0).click();
  await waitForPickup();
  await cells.nth(4).click();
  await cells.nth(3).click();
  await waitForPickup();
  await cells.nth(5).click();
  await page.locator('[data-bullet-power="0"]').click();
  await page.locator(".random-bullet-explosion").waitFor({ state: "detached" });
  await verifyJumbleFlight(0);

  // The activating player has stacked multiple Bullets alongside Jumble.
  await page.reload();
  cells = page.locator("[data-cell]");
  await cells.nth(0).click();
  await waitForPickup();
  await cells.nth(4).click();
  await cells.nth(1).click();
  await waitForPickup();
  await cells.nth(5).click();
  await cells.nth(3).click();
  await waitForPickup();
  await cells.nth(6).click();
  await expect(page.locator('[data-bullet-count="0"]')).toHaveText("2");
  await verifyJumbleFlight(0);

  // Reduced-motion users still get a short, visible lift-and-land cue.
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.reload();
  cells = page.locator("[data-cell]");
  await cells.nth(4).click();
  await cells.nth(3).click();
  await page.locator(".power-pickup-flight").waitFor({ state: "detached" });
  await cells.nth(5).click();
  await page.locator('[data-jumble-power="1"]').click();
  const reducedPiece = page.locator(".jumble-piece").first();
  await expect(reducedPiece).toHaveCSS("animation-name", "jumble-piece-reduced");
  await expect(reducedPiece).toHaveCSS("animation-duration", "0.32s");
  await page.waitForTimeout(60);
  await expect(reducedPiece).toBeVisible();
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

test("presents a clear draw bottom sheet and starts the next round", async ({ page }) => {
  await page.addInitScript(() => {
    Math.random = () => 0;
  });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.reload();
  const cells = page.locator("[data-cell]");

  for (const index of [0, 2, 1, 3, 6, 4, 7, 5, 8, 10, 9, 11, 14, 12, 15, 13]) {
    await cells.nth(index).click();
  }

  const overlay = page.locator("[data-draw-overlay]");
  const sheet = page.locator("[data-draw-sheet]");
  const nextRound = page.locator("[data-draw-next]");
  await expect(overlay).toBeVisible();
  await expect(sheet.getByRole("heading")).toHaveText("It’s a draw");
  await expect(sheet).toContainText("Great match. Ready for another?");
  await expect(nextRound).toBeFocused();
  expect((await nextRound.boundingBox()).height).toBeGreaterThanOrEqual(44);

  await nextRound.click();
  await expect(overlay).toBeHidden();
  await expect(page.locator(".cell.is-filled")).toHaveCount(0);
  await expect(page.locator("[data-status]")).toContainText("Leo’s turn");
});

test("fits without scrolling, blocks double-tap zoom, and keeps controls touch friendly", async ({ page }) => {
  await expect(page.locator('[data-power-tray="0"]')).not.toContainText("Find power-ups");
  await expect(page.locator("body")).not.toContainText("Take turns claiming squares");
  const viewportContent = await page.locator('meta[name="viewport"]').getAttribute("content");
  expect(viewportContent).toContain("maximum-scale=1");
  expect(viewportContent).toContain("user-scalable=no");

  for (const viewport of [{ width: 390, height: 667 }, { width: 820, height: 600 }, { width: 390, height: 844 }]) {
    await page.setViewportSize(viewport);
    const measurements = await page.evaluate(() => {
      window.scrollTo(0, 100);
      const shell = document.querySelector(".app-shell");
      const actions = document.querySelector(".actions").getBoundingClientRect();
      const battlePanel = document.querySelector(".battle-panel").getBoundingClientRect();
      const playerCard = document.querySelector(".player-card").getBoundingClientRect();
      const powerTray = document.querySelector(".power-up-tray").getBoundingClientRect();
      return {
        viewportWidth: document.documentElement.clientWidth,
        viewportHeight: document.documentElement.clientHeight,
        documentWidth: document.documentElement.scrollWidth,
        documentHeight: document.documentElement.scrollHeight,
        shellClientHeight: shell.clientHeight,
        shellScrollHeight: shell.scrollHeight,
        actionsBottom: actions.bottom,
        battleBottomGap: innerHeight - battlePanel.bottom,
        powerTrayWidthRatio: powerTray.width / playerCard.width,
        scrollY: window.scrollY,
        htmlTouchAction: getComputedStyle(document.documentElement).touchAction,
        bodyOverflow: getComputedStyle(document.body).overflow,
        cellSizes: [...document.querySelectorAll("[data-cell]")].map((cell) => cell.getBoundingClientRect().width),
        actionHeights: [...document.querySelectorAll(".action-button")]
          .filter((button) => button.getClientRects().length > 0)
          .map((button) => button.getBoundingClientRect().height),
      };
    });

    expect(measurements.documentWidth).toBeLessThanOrEqual(measurements.viewportWidth);
    expect(measurements.documentHeight).toBeLessThanOrEqual(measurements.viewportHeight);
    expect(measurements.shellScrollHeight).toBeLessThanOrEqual(measurements.shellClientHeight);
    expect(measurements.actionsBottom).toBeLessThanOrEqual(measurements.viewportHeight);
    if (viewport.width <= 560) {
      expect(measurements.battleBottomGap).toBeLessThanOrEqual(16);
      expect(measurements.powerTrayWidthRatio).toBeGreaterThanOrEqual(0.85);
    }
    expect(measurements.scrollY).toBe(0);
    expect(measurements.htmlTouchAction).toBe("manipulation");
    expect(measurements.bodyOverflow).toBe("hidden");
    expect(Math.min(...measurements.cellSizes)).toBeGreaterThanOrEqual(44);
    expect(Math.min(...measurements.actionHeights)).toBeGreaterThanOrEqual(44);
  }

  // Standalone iPhone PWAs reserve substantially larger top and bottom safe areas
  // than a normal browser tab. Reproduce the iPhone 16 Pro geometry from cutoff.jpg.
  await page.setViewportSize({ width: 402, height: 812 });
  await page.addStyleTag({
    content: ".app-shell { padding-top: 59px !important; padding-bottom: 34px !important; }",
  });
  const standalone = await page.evaluate(() => {
    const shell = document.querySelector(".app-shell");
    const actions = document.querySelector(".actions").getBoundingClientRect();
    const trayGaps = [0, 1].map((player) => {
      const wins = document.querySelector(`[data-player-card="${player}"] .wins`).getBoundingClientRect();
      const tray = document.querySelector(`[data-power-tray="${player}"]`).getBoundingClientRect();
      return tray.top - wins.bottom;
    });
    return {
      shellClientHeight: shell.clientHeight,
      shellScrollHeight: shell.scrollHeight,
      actionsBottom: actions.bottom,
      safeAreaBottomEdge: innerHeight - 34,
      minimumCell: Math.min(...[...document.querySelectorAll("[data-cell]")].map((cell) => cell.getBoundingClientRect().width)),
      minimumTrayGap: Math.min(...trayGaps),
      scoreBorderWidth: getComputedStyle(document.querySelector(".score-count")).borderTopWidth,
      rootBackground: getComputedStyle(document.documentElement).backgroundImage,
    };
  });
  expect(standalone.shellScrollHeight).toBeLessThanOrEqual(standalone.shellClientHeight);
  expect(standalone.actionsBottom).toBeLessThanOrEqual(standalone.safeAreaBottomEdge);
  expect(standalone.minimumCell).toBeGreaterThanOrEqual(44);
  expect(standalone.minimumTrayGap).toBeGreaterThanOrEqual(7);
  expect(standalone.scoreBorderWidth).toBe("0px");
  expect(standalone.rootBackground).not.toBe("none");

  // iOS exposes navigator.standalone for apps launched from a homescreen icon.
  // WebKit leaves a bottom gap when the root or body is fixed together with
  // viewport-fit=cover, so both canvases must naturally fill the viewport.
  const standaloneCanvas = await page.evaluate(() => {
    Object.defineProperty(window.navigator, "standalone", { configurable: true, value: true });
    window.dispatchEvent(new Event("pageshow"));
    window.scrollTo(0, 100);
    const root = document.documentElement;
    const bodyElement = document.body;
    const body = bodyElement.getBoundingClientRect();
    const rootStyle = getComputedStyle(root);
    const bodyStyle = getComputedStyle(bodyElement);
    return {
      hasStandaloneClass: root.classList.contains("is-standalone"),
      rootHeight: root.getBoundingClientRect().height,
      rootPosition: rootStyle.position,
      rootBackground: rootStyle.backgroundImage,
      bodyPosition: bodyStyle.position,
      bodyBackground: bodyStyle.backgroundImage,
      viewportHeight: innerHeight,
      bodyTop: body.top,
      bodyBottom: body.bottom,
      scrollY,
    };
  });
  expect(standaloneCanvas.hasStandaloneClass).toBe(true);
  expect(standaloneCanvas.rootHeight).toBe(standaloneCanvas.viewportHeight);
  expect(standaloneCanvas.rootPosition).not.toBe("fixed");
  expect(standaloneCanvas.rootBackground).not.toBe("none");
  expect(standaloneCanvas.bodyPosition).not.toBe("fixed");
  expect(standaloneCanvas.bodyBackground).not.toBe("none");
  expect(standaloneCanvas.bodyTop).toBe(0);
  expect(standaloneCanvas.bodyBottom).toBe(standaloneCanvas.viewportHeight);
  expect(standaloneCanvas.scrollY).toBe(0);

  const themedCanvas = await page.locator("html").evaluate((root) => ({
    theme: root.dataset.theme,
    height: root.getBoundingClientRect().height,
    rootBackground: getComputedStyle(root).backgroundImage,
    bodyBackground: getComputedStyle(document.body).backgroundImage,
  }));
  expect(themedCanvas.theme).toBe("neon");
  expect(themedCanvas.height).toBe(standaloneCanvas.viewportHeight);
  expect(themedCanvas.rootBackground).not.toBe("none");
  expect(themedCanvas.bodyBackground).not.toBe("none");
});
