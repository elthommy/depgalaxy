import { type Page, expect } from "@playwright/test";
import { VIEW, mockNetwork } from "./fixtures";

/** Longer than the layout's cooldownTime for small graphs (src/simulation.ts). */
const COOLDOWN_MS = 16_000;

declare global {
  interface Window {
    __skippedMs?: number;
  }
}

export interface DrawnNode {
  id: string;
  /** Where the layout puts the node. */
  layout: number[];
  /** Where its three.js object (pack orb, label, click target) is. */
  drawn: number[];
  /** Child objects: one more when the name is shown. */
  children: number;
}

/** Read every node object from the live three.js scene. */
export function drawnNodes(page: Page): Promise<DrawnNode[]> {
  return page.evaluate(() => {
    const nodes: DrawnNode[] = [];
    window.__galaxy?.current?.scene().traverse((object) => {
      const { __graphObjType, __data } = object as unknown as {
        __graphObjType?: string;
        __data?: { id: string; x: number; y: number; z: number };
      };
      if (__graphObjType !== "node" || !__data) return;
      nodes.push({
        id: __data.id,
        layout: [__data.x, __data.y, __data.z],
        drawn: object.position.toArray(),
        children: object.children.length,
      });
    });
    return nodes;
  });
}

/**
 * Let `skipTime` move the page's Date forward. Not `page.clock`: it also fakes
 * requestAnimationFrame, which then outruns the software renderer and stalls
 * the page for half a minute.
 */
async function installSkippableDate(page: Page): Promise<void> {
  await page.addInitScript(() => {
    const RealDate = Date;
    window.__skippedMs = 0;
    window.Date = class extends RealDate {
      constructor(...args: [] | [number]) {
        super(...((args.length ? args : [RealDate.now() + window.__skippedMs!]) as [number]));
      }
      static now() {
        return RealDate.now() + window.__skippedMs!;
      }
    } as DateConstructor;
  });
}

async function skipTime(page: Page, ms: number): Promise<void> {
  await page.evaluate((skipped) => {
    window.__skippedMs! += skipped;
  }, ms);
}

/** Open the app on the fixture galaxy and wait until its layout has stopped. */
export async function openSettledGalaxy(page: Page): Promise<void> {
  await installSkippableDate(page);
  await mockNetwork(page);
  await page.goto("/");
  await expect.poll(async () => (await drawnNodes(page)).length).toBe(VIEW.nodes.length);
  await skipTime(page, COOLDOWN_MS);
  await expect
    .poll(async () => {
      const before = await drawnNodes(page);
      await page.waitForTimeout(300);
      const after = await drawnNodes(page);
      return JSON.stringify(after) === JSON.stringify(before);
    })
    .toBe(true);
}

/** Every node must be drawn where the layout puts it. */
export async function expectNodesInPlace(page: Page): Promise<void> {
  await expect(async () => {
    const nodes = await drawnNodes(page);
    expect(nodes).toHaveLength(VIEW.nodes.length);
    for (const { id, layout, drawn } of nodes) expect(drawn, id).toEqual(layout);
  }).toPass({ timeout: 5_000 });
}

/** Pick a node from the search suggestions. */
export async function searchFor(page: Page, label: string): Promise<void> {
  await page.getByRole("textbox").fill(label);
  await page
    .locator(".hover-row")
    .filter({ has: page.getByText(label, { exact: true }) })
    .first()
    .click();
}

/** Search the path from curl to libc through the panels. */
export async function showPath(page: Page): Promise<void> {
  await searchFor(page, "curl");
  await page.getByRole("button", { name: "Path to…" }).click();
  await searchFor(page, "libc");
  await expect(page.getByText("2 hops · 1 shortest path")).toBeVisible();
}
