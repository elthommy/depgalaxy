import { expect, test } from "@playwright/test";
import { openSettledGalaxy, searchFor, showPath } from "./galaxy";

test.beforeEach(async ({ page }) => {
  await openSettledGalaxy(page);
  // the panels are translucent: hide the 3D scene behind them
  await page.addStyleTag({ content: "canvas { visibility: hidden; }" });
});

test("default panels", async ({ page }) => {
  await expect(page).toHaveScreenshot("default.png");
});

test("selected node", async ({ page }) => {
  await searchFor(page, "curl");
  await expect(page.getByText("Direct dependencies")).toBeVisible();
  await expect(page).toHaveScreenshot("selected-node.png");
});

test("shortest path", async ({ page }) => {
  await showPath(page);
  await expect(page).toHaveScreenshot("shortest-path.png");
});
