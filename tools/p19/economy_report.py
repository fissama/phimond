#!/usr/bin/env python3
"""P19c: báo cáo nguồn/tiêu vàng và Tinh Thạch từ audit_events (chỉ đọc).

Mỗi sự kiện tiền có `ledger` {currency, delta, reason, ref, balance} (P19 §9.2). Script gọi CLI `mysql`
với cấu hình từ biến môi trường như server (MYSQL_HOST, MYSQL_PORT, MYSQL_USER, MYSQL_PASSWORD,
MYSQL_DATABASE hoặc GAME_DB_NAME, MYSQL_TLS=true). Mật khẩu truyền qua MYSQL_PWD, không in ra.

Dùng:
  python3 tools/p19/economy_report.py                 # 7 ngày gần nhất
  python3 tools/p19/economy_report.py --days 30
  python3 tools/p19/economy_report.py --input rows.tsv  # file TSV (created_at<TAB>data) đã xuất sẵn
"""
import argparse
import collections
import json
import os
import subprocess
import sys

QUERY = (
    "SELECT DATE(created_at), data FROM audit_events "
    "WHERE event_type IN ('currency_gain','currency_spend') AND created_at >= UTC_TIMESTAMP() - INTERVAL {days} DAY"
)


def fetch(days: int) -> list[tuple[str, str]]:
    db = os.environ.get("MYSQL_DATABASE") or os.environ.get("GAME_DB_NAME") or "phimond_reconstruction"
    cmd = ["mysql", "--batch", "--skip-column-names", "-h", os.environ.get("MYSQL_HOST", "127.0.0.1"),
           "-P", os.environ.get("MYSQL_PORT", "3306"), "-u", os.environ["MYSQL_USER"], db, "-e", QUERY.format(days=int(days))]
    if os.environ.get("MYSQL_TLS") == "true":
        cmd.insert(1, "--ssl")
    env = dict(os.environ)
    if "MYSQL_PASSWORD" in env:
        env["MYSQL_PWD"] = env["MYSQL_PASSWORD"]
    out = subprocess.run(cmd, check=True, capture_output=True, text=True, env=env).stdout
    return [tuple(line.split("\t", 1)) for line in out.splitlines() if "\t" in line]


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--days", type=int, default=7)
    ap.add_argument("--input")
    a = ap.parse_args()
    if a.input:
        rows = [tuple(l.rstrip("\n").split("\t", 1)) for l in open(a.input, encoding="utf-8") if "\t" in l]
    else:
        rows = fetch(a.days)
    total = collections.defaultdict(lambda: collections.Counter())
    by_day = collections.defaultdict(lambda: collections.Counter())
    legacy = 0
    for day, data in rows:
        try:
            led = json.loads(data.replace("\\\\", "\\")).get("ledger")
        except json.JSONDecodeError:
            continue
        if not led:
            legacy += 1  # sự kiện trước P19 không có sổ ghi
            continue
        key = (led["currency"], "nguồn" if led["delta"] > 0 else "tiêu", led["reason"])
        total[key[0]][key[1:]] += led["delta"]
        by_day[(day, led["currency"])]["net"] += led["delta"]
    for cur in sorted(total):
        print(f"== {cur}")
        for (kind, reason), v in sorted(total[cur].items(), key=lambda x: (x[0][0], -abs(x[1]))):
            print(f"  {kind:5} {reason:24} {v:>12}")
        print(f"  {'ròng':30} {sum(total[cur].values()):>12}")
    print("== theo ngày (ròng)")
    for (day, cur), c in sorted(by_day.items()):
        print(f"  {day} {cur:9} {c['net']:>12}")
    if legacy:
        print(f"({legacy} sự kiện tiền cũ không có sổ ghi, bỏ qua)")
    return 0


if __name__ == "__main__":
    sys.exit(main())
