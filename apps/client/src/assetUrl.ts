/**
 * Đường dẫn asset tĩnh (AD1). Bản build nhúng bảng `đường dẫn logic → tên đã băm` vào index.html
 * (`window.__PHIMOND_ASSETS__`, xem `vite-hash-public.ts`); bản dev không có bảng nên dùng nguyên đường dẫn.
 * Mọi chỗ lấy ảnh/âm thanh/json trong public phải đi qua `assetUrl()` để được cache dài và đổi được sang CDN sau này.
 */
const BASE = import.meta.env.BASE_URL;
const table: Record<string, string> = (globalThis as { __PHIMOND_ASSETS__?: Record<string, string> }).__PHIMOND_ASSETS__ ?? {};
const hashed = Object.keys(table).length > 0;

/** `hd2d/bush-01.png` → `./hd2d/bush-01.3fa9c1d2e4.png` (bản build) hoặc `/hd2d/bush-01.png` (bản dev). */
export function assetUrl(path: string): string {
  return BASE + (table[path] ?? path);
}

/** Bản build: asset có thật trong gói không (để khỏi thử tải file không tồn tại). Bản dev: luôn true. */
export function hasAsset(path: string): boolean {
  return !hashed || path in table;
}

/** Tên gốc của một URL đã băm (`x.3fa9c1d2e4.png` → `x.png`); URL chưa băm trả nguyên. */
export function unhashedUrl(url: string): string {
  return url.replace(/\.[0-9a-f]{10}(\.[a-z0-9]+)$/i, '$1');
}

/**
 * AD6 — CDN cho asset đã băm (`VITE_ASSET_BASE`, ví dụ `https://salt.philand.io.vn/`, đặt lúc build). Trống = chỉ dùng
 * cùng origin như trước. Chỉ file đã băm mới lên CDN (tên đổi khi nội dung đổi, nên cache vĩnh viễn được).
 * Bản build vẫn chứa đủ asset, nên CDN lỗi thì lùi về cùng origin.
 */
const CDN = ((import.meta.env.VITE_ASSET_BASE as string | undefined) ?? '').replace(/\/?$/, (m) => (m ? m : '/'));
const CDN_ON = CDN !== '/';
const HASHED = /\.[0-9a-f]{10}\.[a-z0-9]+$/i;

/** URL cùng origin (`assetUrl`) của file đã băm → URL trên CDN. URL khác giữ nguyên. */
export function cdnUrl(url: string, cdn = CDN_ON ? CDN : ''): string {
  if (!cdn || !HASHED.test(url) || !url.startsWith(BASE)) return url;
  return cdn + url.slice(BASE.length);
}

/**
 * Thứ tự thử tải một asset: CDN (nếu có) → cùng origin bản băm → cùng origin tên gốc (client đang chạy bản cũ khi vừa
 * rollout). Bỏ trùng.
 */
export function assetCandidates(url: string, cdn = CDN_ON ? CDN : ''): string[] {
  return [...new Set([cdnUrl(url, cdn), url, unhashedUrl(url)])];
}

/** fetch asset json theo đường dẫn logic, thử lần lượt các nguồn ở `assetCandidates`. */
export async function fetchAsset(path: string): Promise<Response> {
  const list = assetCandidates(assetUrl(path));
  let last: Response | null = null;
  for (const u of list) {
    const r = await fetch(u, u.startsWith(BASE) ? undefined : { mode: 'cors', credentials: 'omit' }).catch(() => null);
    if (r?.ok) return r;
    last = r ?? last;
  }
  return last ?? fetch(list[list.length - 1]!);
}

/** Đang chạy bản build (có bảng tên đã băm). Bản dev: false. */
export function isBuild(): boolean {
  return hashed;
}
