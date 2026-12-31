import { defineConfig } from "@playwright/test";

const port = 3489;
const baseURL = `http://127.0.0.1:${port}`;

export default defineConfig({
  testDir: "./browser-tests",
  use: {
    baseURL,
    browserName: "chromium",
    launchOptions: {
      executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE,
    },
    trace: "retain-on-failure",
  },
  webServer: {
    command: `npm run dev -- --hostname 127.0.0.1 --port ${port}`,
    url: `${baseURL}/chat`,
    timeout: 120_000,
    env: {
      NEXT_BUILD_DIR: ".next-browser",
      NEXT_TELEMETRY_DISABLED: "1",
      NEXT_PUBLIC_SUPABASE_URL: "http://127.0.0.1:9",
      NEXT_PUBLIC_SUPABASE_ANON_KEY: "browser-test-only",
    },
  },
});
