import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "./tests/e2e",
  fullyParallel: true,
  workers: 4,
  reporter: "line",
  use: {
    baseURL: "http://127.0.0.1:8080",
    trace: "retain-on-failure",
  },
  webServer: {
    command: "node server.js",
    url: "http://127.0.0.1:8080",
    reuseExistingServer: true,
  },
  projects: [
    { name: "iPhone", use: { ...devices["iPhone 13"] } },
    { name: "iPad", use: { ...devices["iPad (gen 7)"] } },
  ],
});
