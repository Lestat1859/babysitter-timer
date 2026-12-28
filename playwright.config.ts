import { defineConfig } from "@playwright/test";

const baseURL = "http://127.0.0.1:4179";
export default defineConfig({
  testDir: "./e2e",
  testMatch: "**/*.pw.ts",
  outputDir: "node_modules/.cache/playwright-results",
  use: {
    baseURL,
    locale: "fr-FR",
    timezoneId: "Europe/Paris",
    colorScheme: "light",
    deviceScaleFactor: 1,
  },
  projects: [
    {
      name: "mobile",
      use: {
        viewport: { width: 390, height: 844 },
        isMobile: true,
        hasTouch: true,
      },
    },
    {
      name: "tablette",
      use: {
        viewport: { width: 820, height: 1180 },
        isMobile: true,
        hasTouch: true,
      },
    },
    { name: "ordinateur", use: { viewport: { width: 1440, height: 900 } } },
  ],
  webServer: {
    command:
      "vite --config e2e/vite.mts --host 127.0.0.1 --port 4179 --strictPort",
    url: baseURL,
  },
});
