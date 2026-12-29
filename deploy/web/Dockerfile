# Phimond web: build client (Vite) rồi phục vụ bằng nginx không cần quyền root.
# Context = gốc repo. Chạy: docker build -f deploy/web/Dockerfile -t phimond-web .
FROM node:20-alpine AS build
WORKDIR /repo
COPY packages/protocol-ts packages/protocol-ts
COPY apps/client apps/client
WORKDIR /repo/apps/client
RUN npm ci --no-audit --no-fund
# VITE_GAME_API_URL để trống: client gọi cùng origin (/api, /ws) qua Ingress.
# ASSET_BASE (AD6): URL CDN chứa asset đã băm, ví dụ https://salt.philand.io.vn/. Trống = chỉ phục vụ cùng origin.
# Bản build vẫn chứa đủ asset để client lùi về khi CDN lỗi.
ARG ASSET_BASE=""
ENV VITE_ASSET_BASE=$ASSET_BASE
# Mã bản build: client so với /version.json để biết web đã có bản mới (src/state/gate.ts). Trống = không kiểm.
ARG BUILD_ID=""
ENV VITE_BUILD=$BUILD_ID
RUN npm run build \
 && find dist -name '*.map' -delete
# Harbor nằm sau Cloudflare: mỗi request (mỗi layer khi push) phải < 100 MB, quá là bị 413 Payload Too Large
# (lỗi CI v1.1.1, 2026-11-18). Bản build được tự chia thành các phần ≤ 80 MB, mỗi phần một layer bên dưới.
COPY deploy/web/split-layers.mjs /repo/split-layers.mjs
RUN node /repo/split-layers.mjs dist /out 10

FROM nginxinc/nginx-unprivileged:1.27-alpine
COPY deploy/web/nginx.conf /etc/nginx/conf.d/default.conf
# 10 phần, phần thừa thì rỗng. Thiếu phần thì split-layers.mjs dừng build và báo cần thêm dòng COPY.
COPY --from=build /out/p0/ /usr/share/nginx/html/
COPY --from=build /out/p1/ /usr/share/nginx/html/
COPY --from=build /out/p2/ /usr/share/nginx/html/
COPY --from=build /out/p3/ /usr/share/nginx/html/
COPY --from=build /out/p4/ /usr/share/nginx/html/
COPY --from=build /out/p5/ /usr/share/nginx/html/
COPY --from=build /out/p6/ /usr/share/nginx/html/
COPY --from=build /out/p7/ /usr/share/nginx/html/
COPY --from=build /out/p8/ /usr/share/nginx/html/
COPY --from=build /out/p9/ /usr/share/nginx/html/
EXPOSE 8080
