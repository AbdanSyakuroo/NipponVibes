import { defineConfig } from "@playwright/test";

// Tes memakai database terpisah (data/test.db), jadi data asli tidak tersentuh.
export default defineConfig({
  testDir: "tests",
  fullyParallel: true,
  workers: 4,
  timeout: 40_000,
  reporter: "list",
  use: {
    baseURL: "http://localhost:3100",
    channel: "chrome",
    locale: "id-ID",
    actionTimeout: 8_000,
    navigationTimeout: 8_000,
    // Pemandangan 3D butuh kartu grafis sungguhan supaya lancar.
    launchOptions: { args: ["--enable-gpu", "--ignore-gpu-blocklist"] },
  },
  webServer: [
    {
      command: "node scripts/reset-test-db.mjs && npx next start -p 3100",
      url: "http://localhost:3100",
      env: {
        DATABASE_URL: "file:data/test.db",
        GOOGLE_CLIENT_ID: "tes-klien",
        GOOGLE_CLIENT_SECRET: "tes-rahasia",
        GOOGLE_AUTHORIZE_URL: "http://localhost:3101/auth",
        GOOGLE_TOKEN_URL: "http://localhost:3101/token",
      },
    },
    { command: "node tests/google-palsu.mjs", url: "http://localhost:3101" },
  ],
});
