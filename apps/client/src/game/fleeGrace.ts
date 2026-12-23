/** Thời gian quái không kéo vào trận sau khi bấm Chạy (owner 2026-12-23). */
export const FLEE_GRACE_MS = 2000;

/**
 * Sau khi bấm Chạy, đứng cạnh quái khác không bị kéo vào trận mới trong 2 giây. Chỉ áp cho Chạy: thắng, bắt hay thua thì
 * chạm tiếp ngay để cày liền mạch. Đồng hồ đếm từ lúc màn trận đóng và điều khiển trở lại, không đếm lúc còn xem kết quả.
 */
export class FleeGrace {
  private armed = false;
  private until = 0;
  /** Quái người chơi tự bấm vào: đánh được ngay cả khi đang miễn chạm. */
  wanted: string | null = null;

  /** Gọi với mọi sự kiện server: Chạy thì bật, vào trận mới thì tắt. */
  onEvent(type: string): void {
    if (type === 'battle_flee') {
      this.armed = true;
      this.wanted = null;
    } else if (type === 'battle_start') {
      this.armed = false;
      this.until = 0;
    }
  }

  /** Mỗi khung hình; paused = đang trận, đang mở bảng hoặc tải map. */
  tick(now: number, paused: boolean): void {
    // Giữa lúc trận kết thúc và lúc màn kết quả hiện có một khe rất ngắn không tạm dừng: tạm dừng lại thì đếm lại từ đầu.
    if (paused && now < this.until) {
      this.armed = true;
      this.until = 0;
    }
    if (this.armed && !paused) {
      this.armed = false;
      this.until = now + FLEE_GRACE_MS;
    }
  }

  active(now: number): boolean {
    return this.armed || now < this.until;
  }

  /** Con quái này có được kéo người chơi vào trận lúc này không. */
  allows(spawnId: string, now: number): boolean {
    return this.wanted === spawnId || !this.active(now);
  }
}
