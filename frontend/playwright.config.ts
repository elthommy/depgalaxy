import { defineConfig } from "@playwright/test";

const PORT = 4173;

// Run through e2e/run.sh: screenshots are only comparable when they come
// from the same browser and fonts, i.e. the official Playwright image.
export default defineConfig({
  testDir: "e2e",
  // WebGL runs on the CPU here: parallel pages would starve each other
  workers: 1,
  timeout: 60_000,
  forbidOnly: true,
  reporter: [["list"], ["html", { open: "never" }]],
  // the platform is always the image's: keep it out of the file names
  snapshotPathTemplate: "{testDir}/screenshots/{arg}{ext}",
  // the image makes rendering reproducible; one line of small text is ~400 pixels
  expect: { timeout: 15_000, toHaveScreenshot: { maxDiffPixels: 50 } },
  use: {
    baseURL: `http://localhost:${PORT}`,
    viewport: { width: 1280, height: 800 },
    trace: "retain-on-failure",
    launchOptions: { args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"] },
  },
  webServer: {
    command: `node e2e/serve.mjs dist-e2e ${PORT}`,
    port: PORT,
  },
});
