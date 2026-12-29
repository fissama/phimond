import { defineConfig, devices } from '@playwright/test';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

// E2E chạy với server game thật nhưng kho dữ liệu trong bộ nhớ (cmd/devserver) để không đụng DB dev.
// Cổng riêng (8098/5188) để không đụng server/Vite đang mở tay.
const SERVER_PORT = 8098;
const WEB_PORT = 5188;
// P14: cổng cấp đồ thử nghiệm của devserver (chỉ dev/e2e), test gửi thư quà cho nhân vật.
const GRANT_PORT = 8096;
// Cặp thứ hai giữ luật encounter thật (2–3 quái) cho test chọn mục tiêu.
const MULTI_SERVER_PORT = 8097;
const MULTI_WEB_PORT = 5187;
// Cặp thứ ba để thử bảo trì: test đóng/mở cửa bằng cách ghi file trạng thái, nên không dùng chung với test khác.
const GATE_SERVER_PORT = 8095;
const GATE_WEB_PORT = 5186;
// Khai ở đây, không ở tests/: image web build không có thư mục tests nhưng tsc vẫn đọc file này.
export const GATE_FILE = join(tmpdir(), 'phimond-e2e-status.json');
// PHIMOND_DEVSERVER_BIN: dùng binary devserver đã build sẵn thay cho `go run` (môi trường không tải được toolchain Go).
const DEVSERVER = process.env.PHIMOND_DEVSERVER_BIN ?? 'go run ./cmd/devserver';
// PHIMOND_E2E_DIST=1: chạy trên bản build (`npm run build` trước) qua `vite preview` thay vì Vite dev — để kiểm tên asset đã băm (AD1).
// Bản build chỉ bật móc __phimond khi URL có `?debug`.
const WEB = (port: number) => (process.env.PHIMOND_E2E_DIST ? `npx vite preview --port ${port} --strictPort` : `npx vite --port ${port}`);

export default defineConfig({
  testDir: 'tests/e2e',
  timeout: 60_000,
  retries: 0,
  reporter: [['list']],
  use: {
    baseURL: `http://127.0.0.1:${WEB_PORT}`,
    trace: 'retain-on-failure',
    // P17: test cũ không diễn cảnh truyện (server vẫn đi đủ bước); story.spec.ts tự tắt cờ này.
    storageState: { cookies: [], origins: [WEB_PORT, MULTI_WEB_PORT, GATE_WEB_PORT].map((p) => ({ origin: `http://127.0.0.1:${p}`, localStorage: [{ name: 'phimond.story', value: 'skip' }] })) },
  },
  workers: 2,
  // webkit/iphone cần `npx playwright install webkit` trên máy dev.
  projects: [
    // WebGL trên máy không có GPU (CI/container) qua SwiftShader; trên Mac có GPU vẫn chạy được.
    { name: 'chromium', use: { ...devices['Desktop Chrome'], launchOptions: { args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] } } },
    { name: 'webkit', use: { ...devices['Desktop Safari'] } },
    { name: 'iphone', use: { ...devices['iPhone 15 Pro Max'] } },
  ],
  webServer: [
    {
      command: DEVSERVER,
      cwd: '../game-server',
      env: { GAME_ADDR: `127.0.0.1:${SERVER_PORT}`, GAME_DATA_DIR: '../../data', GAME_ENCOUNTER_WEIGHTS: '1', GAME_GARDEN_TIME_SCALE: '12', GAME_DEV_GRANT_ADDR: `127.0.0.1:${GRANT_PORT}` },
      url: `http://127.0.0.1:${SERVER_PORT}/healthz`,
      timeout: 120_000,
      reuseExistingServer: false,
    },
    {
      command: WEB(WEB_PORT),
      env: { GAME_SERVER: `http://127.0.0.1:${SERVER_PORT}` },
      url: `http://127.0.0.1:${WEB_PORT}`,
      timeout: 60_000,
      reuseExistingServer: false,
    },
    {
      command: DEVSERVER,
      cwd: '../game-server',
      env: { GAME_ADDR: `127.0.0.1:${MULTI_SERVER_PORT}`, GAME_DATA_DIR: '../../data', GAME_PRESENCE: '1' },
      url: `http://127.0.0.1:${MULTI_SERVER_PORT}/healthz`,
      timeout: 120_000,
      reuseExistingServer: false,
    },
    {
      command: WEB(MULTI_WEB_PORT),
      env: { GAME_SERVER: `http://127.0.0.1:${MULTI_SERVER_PORT}` },
      url: `http://127.0.0.1:${MULTI_WEB_PORT}`,
      timeout: 60_000,
      reuseExistingServer: false,
    },
    {
      command: DEVSERVER,
      cwd: '../game-server',
      env: { GAME_ADDR: `127.0.0.1:${GATE_SERVER_PORT}`, GAME_DATA_DIR: '../../data', GAME_PRESENCE: '1', GAME_STATUS_FILE: GATE_FILE },
      url: `http://127.0.0.1:${GATE_SERVER_PORT}/healthz`,
      timeout: 120_000,
      reuseExistingServer: false,
    },
    {
      command: WEB(GATE_WEB_PORT),
      env: { GAME_SERVER: `http://127.0.0.1:${GATE_SERVER_PORT}`, VITE_BUILD: 'ban-cu' },
      url: `http://127.0.0.1:${GATE_WEB_PORT}`,
      timeout: 60_000,
      reuseExistingServer: false,
    },
  ],
});
