import { tmpdir } from 'node:os';
import { join } from 'node:path';

/** File trạng thái của cặp server thử bảo trì (playwright.config.ts). */
export const GATE_FILE = join(tmpdir(), 'phimond-e2e-status.json');
