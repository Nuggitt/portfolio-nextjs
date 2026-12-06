import { defineConfig, devices } from "@playwright/test";

const baseURL = "http://127.0.0.1:3310";

export default defineConfig({
  testDir: "./tests/browser",
  workers: 1,
  use: {
    ...devices["Desktop Chrome"],
    baseURL,
    serviceWorkers: "block",
    reducedMotion: "reduce",
    colorScheme: "light",
    launchOptions: {
      executablePath: process.env.PLAYWRIGHT_CHROME_EXECUTABLE || undefined,
      args: ["--enable-unsafe-swiftshader"],
    },
  },
  webServer: {
    command: "npm run start -- --hostname 127.0.0.1 --port 3310",
    url: baseURL,
    reuseExistingServer: false,
  },
});
