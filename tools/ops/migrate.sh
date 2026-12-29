#!/usr/bin/env bash
# Chạy migration bằng image của một bản. Chạy trên philand-01, SAU KHI cửa đã đóng và đã sao lưu database.
#   migrate.sh v1.2.0
set -euo pipefail
NS="${NS:-phimond}"
KUBECTL="${KUBECTL:-sudo k3s kubectl}"
MANIFEST="${MANIFEST:-https://raw.githubusercontent.com/fissama/phimond-infra/main/deploy/$NS/jobs/migrate-job.yaml}"
v="${1:-}"
[[ "$v" =~ ^v[0-9]+\.[0-9]+\.[0-9]+$ ]] || { echo "Cách dùng: $0 vX.Y.Z" >&2; exit 1; }
if [[ "$MANIFEST" == http* ]]; then yaml=$(curl -fsSL "$MANIFEST"); else yaml=$(cat "$MANIFEST"); fi
yaml=$(sed -E "s#(phimond-server:)[A-Za-z0-9._-]+#\1$v#" <<<"$yaml")
grep -q "phimond-server:$v" <<<"$yaml" || { echo "Không thấy image trong $MANIFEST" >&2; exit 1; }
$KUBECTL -n "$NS" delete job phimond-migrate --ignore-not-found
$KUBECTL apply -f - <<<"$yaml"
if $KUBECTL -n "$NS" wait --for=condition=complete job/phimond-migrate --timeout=180s; then
  $KUBECTL -n "$NS" logs job/phimond-migrate
  echo "Migration $v xong."
else
  $KUBECTL -n "$NS" logs job/phimond-migrate --tail=50 || true
  echo "Migration CHƯA xong: đừng đưa server mới lên." >&2
  exit 1
fi
