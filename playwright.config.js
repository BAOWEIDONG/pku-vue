import { defineConfig } from "@playwright/test";

const isCI = Boolean(process.env.CI);
const demoUrl = "http://127.0.0.1:4173/pku-vue/";
const apiUrl = "http://127.0.0.1:4174/pku-vue/";
const wechatUserAgent =
  "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) " +
  "AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 " +
  "MicroMessenger/8.0.50(0x1800322d) NetType/WIFI Language/zh_CN";

export default defineConfig({
  testDir: "./tests/e2e",
  timeout: 45_000,
  expect: { timeout: 8_000 },
  fullyParallel: false,
  workers: 1,
  forbidOnly: isCI,
  retries: isCI ? 1 : 0,
  reporter: isCI
    ? [["list"], ["html", { open: "never" }]]
    : [["list"]],
  outputDir: "test-results",
  use: {
    browserName: "chromium",
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 3,
    isMobile: true,
    hasTouch: true,
    locale: "zh-CN",
    timezoneId: "Asia/Shanghai",
    userAgent: wechatUserAgent,
    geolocation: { latitude: 39.9042, longitude: 116.4074 },
    permissions: ["geolocation"],
    trace: "on-first-retry",
    screenshot: "only-on-failure",
    video: "retain-on-failure"
  },
  projects: [
    {
      name: "demo",
      testMatch: /demo\.spec\.js/,
      use: { baseURL: demoUrl }
    },
    {
      name: "api",
      testMatch: /api\.spec\.js/,
      use: { baseURL: apiUrl }
    }
  ],
  webServer: [
    {
      command: "npm run dev -- --port 4173 --strictPort",
      url: demoUrl,
      reuseExistingServer: !isCI,
      timeout: 120_000
    },
    {
      command: "npm run mock",
      url: "http://127.0.0.1:4188/api/v1/auth/session",
      reuseExistingServer: !isCI,
      timeout: 30_000
    },
    {
      command: "npm run dev -- --port 4174 --strictPort",
      url: apiUrl,
      reuseExistingServer: !isCI,
      timeout: 120_000,
      env: {
        VITE_API_MODE: "api",
        VITE_API_BASE_URL: "http://127.0.0.1:4188/api/v1"
      }
    }
  ]
});
