import { defineConfig, devices } from '@playwright/test';

// HDP R0 — cấu hình riêng cho máy chụp so sánh (tests/look). Devserver dữ liệu trong bộ nhớ, cổng riêng 8099/5189.
// PHIMOND_DEVSERVER_BIN: binary devserver build sẵn (thay `go run`); PHIMOND_CHROME: đường dẫn Chrome có sẵn trên máy
// (khi không tải được trình duyệt của Playwright).
const SERVER_PORT = Number(process.env.LOOK_SERVER_PORT ?? 8099);
const WEB_PORT = Number(process.env.LOOK_WEB_PORT ?? 5189);
// LOOK_VIEWPORT=844x390: điện thoại ngang (iPhone).
const [VW, VH] = (process.env.LOOK_VIEWPORT ?? '1280x720').split('x').map(Number) as [number, number];
const DEVSERVER = process.env.PHIMOND_DEVSERVER_BIN ?? 'go run ./cmd/devserver';

export default defineConfig({
  testDir: 'tests/look',
  timeout: 420_000,
  retries: 0,
  fullyParallel: true,
  reporter: [['list']],
  workers: Number(process.env.LOOK_WORKERS ?? 3),
  use: {
    baseURL: `http://127.0.0.1:${WEB_PORT}`,
    viewport: { width: VW, height: VH },
  },
  projects: [
    {
      name: 'chromium',
      use: {
        ...devices['Desktop Chrome'],
        ...(VW < 1000 ? { deviceScaleFactor: 2, hasTouch: true } : {}),
        viewport: { width: VW, height: VH },
        launchOptions: {
          ...(process.env.PHIMOND_CHROME ? { executablePath: process.env.PHIMOND_CHROME } : {}),
          args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
        },
      },
    },
  ],
  webServer: [
    {
      command: DEVSERVER,
      cwd: '../game-server',
      // Không có quái chạm vào (weights 0 nếu devserver hỗ trợ; mặc định vẫn chạy được, test tự bấm Chạy).
      env: { GAME_ADDR: `127.0.0.1:${SERVER_PORT}`, GAME_DATA_DIR: '../../data' },
      url: `http://127.0.0.1:${SERVER_PORT}/healthz`,
      timeout: 120_000,
      reuseExistingServer: false,
    },
    {
      command: `npx vite --port ${WEB_PORT} --strictPort`,
      env: { GAME_SERVER: `http://127.0.0.1:${SERVER_PORT}` },
      url: `http://127.0.0.1:${WEB_PORT}`,
      timeout: 60_000,
      reuseExistingServer: false,
    },
  ],
});
