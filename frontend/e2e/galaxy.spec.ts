import { expect, test } from "@playwright/test";
import {
  drawnNodes,
  expectGalaxyInPlace,
  highlightedLinks,
  openSettledGalaxy,
  showPath,
} from "./galaxy";

let errors: string[];

test.beforeEach(async ({ page }) => {
  errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  await openSettledGalaxy(page);
});

test.afterEach(() => {
  expect(errors).toEqual([]);
});

test("draws every node and link where the layout puts it", async ({ page }) => {
  await expect(page.getByText("10 nodes · 9 edges")).toBeVisible();
  await expectGalaxyInPlace(page);
});

test("showing names on a settled galaxy adds them without moving anything", async ({ page }) => {
  const before = await drawnNodes(page);
  await page.getByText("Show names").click();
  await expect
    .poll(async () => (await drawnNodes(page)).map((n) => n.children))
    .toEqual(before.map((n) => n.children + 1));
  await expectGalaxyInPlace(page);
});

test("highlighting a path on a settled galaxy keeps everything in place", async ({ page }) => {
  expect(await highlightedLinks(page)).toBe(0);
  await showPath(page);
  // curl → libssl → libc
  await expect.poll(() => highlightedLinks(page)).toBe(2);
  await expectGalaxyInPlace(page);
});

// e.g. picking a second node while the camera still flies to the first one
test("a camera flight can interrupt another", async ({ page }) => {
  await page.evaluate(() => {
    const galaxy = window.__galaxy!.current!;
    galaxy.cameraPosition({ x: 0, y: 0, z: 300 }, { x: 0, y: 0, z: 0 }, 1200);
    galaxy.cameraPosition({ x: 300, y: 0, z: 0 }, { x: 0, y: 0, z: 0 }, 1200);
  });
  await expect
    .poll(() => page.evaluate(() => window.__galaxy!.current!.camera().position.x))
    .toBeCloseTo(300, 0);
});

test("a node stays clickable after its object is rebuilt", async ({ page }) => {
  await page.getByText("Show names").click();
  await page.waitForTimeout(300);
  const { x, y } = await page.evaluate(() => {
    const galaxy = window.__galaxy!.current!;
    let at = { x: 0, y: 0, z: 0 };
    galaxy.scene().traverse((object) => {
      const { __graphObjType, __data } = object as unknown as {
        __graphObjType?: string;
        __data?: { id: string; x: number; y: number; z: number };
      };
      if (__graphObjType === "node" && __data?.id === "curl") at = __data;
    });
    return galaxy.graph2ScreenCoords(at.x, at.y, at.z);
  });
  await page.mouse.move(x, y);
  await expect(page.getByText("curl · binary")).toBeVisible();
  await page.mouse.click(x, y);
  await expect(page.getByRole("button", { name: "Path to…" })).toBeVisible();
});
