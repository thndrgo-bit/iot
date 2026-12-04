import { defineConfig, devices } from "@playwright/test";
import path from "node:path";

const PORT = 8788;
export default defineConfig({
  testDir: "tests/e2e",
  timeout: 90_000,
  workers: 1,
  reporter: [["list"]],
  use: {
    baseURL: `http://localhost:${PORT}`,
    ...devices["Desktop Chrome"],
    permissions: ["geolocation"],
    geolocation: { latitude: 33.4, longitude: 8.95, accuracy: 5 },
    locale: "fr-FR",
    serviceWorkers: "allow"
  },
  webServer: {
    command: "npx vite build && npx tsx server/index.ts",
    url: `http://localhost:${PORT}/api/health`,
    reuseExistingServer: false,
    timeout: 180_000,
    env: { PORT: String(PORT), DATA_DIR: path.resolve("test-results/server-data-" + Date.now()) }
  }
});
