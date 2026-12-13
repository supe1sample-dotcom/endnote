import { defineConfig } from "@playwright/test";
process.env.PLAYWRIGHT_BROWSERS_PATH = process.cwd() + "/browsers";
export default defineConfig({
  testMatch: "**/*.spec.ts",
  workers: 2,
  timeout: 60000,
  use: { baseURL: "http://127.0.0.1:5186", reducedMotion: "reduce" },
  projects: ["chromium", "firefox", "webkit"].map((name) => ({
    name,
    use: { browserName: name as "chromium" | "webkit" | "firefox" },
  })),
  webServer: {
    command: "npm run preview -- --host 127.0.0.1 --port 5186",
    url: "http://127.0.0.1:5186",
  },
});
