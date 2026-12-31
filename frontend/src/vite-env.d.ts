/// <reference types="vite/client" />

interface Window {
  /** Handle on the 3D scene for the UI tests; only set in `--mode e2e` builds. */
  __galaxy?: { current: import("./GalaxyCanvas").FGMethods | undefined };
}
