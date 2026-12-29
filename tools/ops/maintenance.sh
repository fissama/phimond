#!/usr/bin/env bash
# Báo trước, đóng và mở cửa game. Chạy trên philand-01 (docs/MAINTENANCE.md).
#
#   maintenance.sh soon  --at '2027-01-06 02:00' --minutes 30 --message 'Cập nhật v1.2.0' --testers phi_test
#   maintenance.sh soon  --in 10 --minutes 5            # 10 phút nữa đóng cửa
#   maintenance.sh close --minutes 30 --testers phi_test # đóng ngay
#   maintenance.sh open
#   maintenance.sh status
#
# --at tính theo giờ Việt Nam. Bản thử: thêm NS=phimond-staging đằng trước.
# Lệnh ghi ConfigMap phimond-status. Kubernetes đưa vào pod sau khoảng 1–2 phút, nên `soon` phải báo trước ít nhất 5 phút.
set -euo pipefail
NS="${NS:-phimond}"
KUBECTL="${KUBECTL:-sudo k3s kubectl}"
k() { $KUBECTL -n "$NS" "$@"; }
die() { echo "LỖI: $*" >&2; exit 1; }
esc() { printf '%s' "$1" | tr -d '\000-\037' | sed 's/\\/\\\\/g; s/"/\\"/g'; }
iso() { date -u -d "@$1" +%Y-%m-%dT%H:%M:%SZ; }

cmd="${1:-status}"; shift || true
at=""; in=""; minutes=""; message=""; testers=""
while [ $# -gt 0 ]; do
  [ $# -ge 2 ] || die "$1 thiếu giá trị"
  case "$1" in
    --at) at="$2" ;; --in) in="$2" ;; --minutes) minutes="$2" ;; --message) message="$2" ;; --testers) testers="$2" ;;
    *) die "không hiểu $1" ;;
  esac
  shift 2
done
for n in "$in" "$minutes"; do [[ "$n" =~ ^[0-9]*$ ]] || die "số phút không hợp lệ: $n"; done
[[ "$testers" =~ ^[A-Za-z0-9_,]*$ ]] || die "tên tài khoản thử không hợp lệ (cách nhau bằng dấu phẩy, không có dấu cách)"

show() { # những gì pod đang đọc được, không phải thứ vừa ghi
  echo "ConfigMap: $(k get configmap phimond-status -o jsonpath='{.data.status\.json}' 2>/dev/null || echo '(chưa có, cửa mở)')"
  for pod in $(k get pods -l app=phimond-web -o name) ; do
    echo "$pod: $(k exec "$pod" -- cat /etc/phimond/status/public.json 2>/dev/null || echo '(chưa có, cửa mở)')"
  done
  echo "server: $(k logs deploy/phimond-server --tail=2000 2>/dev/null | grep 'bảo trì:' | tail -1 || true)"
}

now=$(date +%s); start="$now"
case "$cmd" in
  status) show; exit 0 ;;
  open) body='"state":"open"'; secret="" ;;
  soon | close)
    if [ "$cmd" = soon ]; then
      state=soon
      if [ -n "$at" ]; then start=$(TZ=Asia/Ho_Chi_Minh date -d "$at" +%s) || die "không đọc được giờ: $at"
      elif [ -n "$in" ]; then start=$((now + in * 60))
      else die "soon cần --at hoặc --in"; fi
      [ $((start - now)) -ge 300 ] || die "phải báo trước ít nhất 5 phút"
    else
      state=closed
    fi
    body="\"state\":\"$state\",\"starts_at\":\"$(iso "$start")\""
    [ -z "$minutes" ] || body="$body,\"ends_at\":\"$(iso $((start + minutes * 60)))\""
    [ -z "$message" ] || body="$body,\"message\":\"$(esc "$message")\""
    secret=""
    [ -z "$testers" ] || secret=",\"testers\":[\"${testers//,/\",\"}\"]"
    ;;
  *) die "lệnh là soon, close, open hoặc status" ;;
esac

# Hai file: public.json cho web (không lộ tài khoản thử), status.json cho server.
$KUBECTL create configmap phimond-status -n "$NS" --dry-run=client -o yaml \
  --from-literal=public.json="{$body}" --from-literal=status.json="{$body$secret}" | k apply -f -
echo "Đã ghi: {$body$secret}"
[ "$cmd" = open ] || echo "Đóng cửa lúc $(TZ=Asia/Ho_Chi_Minh date -d "@$start" '+%H:%M ngày %d/%m') giờ Việt Nam."
echo "Sau 1–2 phút chạy '$0 status' để xem các pod đã nhận chưa."
