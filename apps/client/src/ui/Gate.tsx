import { useState } from 'preact/hooks';
import { session } from '../state/app.ts';
import { blocked, checkNow, clock, closed, gate, leftText, milestone, minutesOf, mustReload, newBuild, now, stateAt, testerView } from '../state/gate.ts';
import { uiUrl } from './skin.ts';

const reload = () => location.reload();

/** Dải báo trước bảo trì / có bản mới, và màn che khi game đóng cửa. Nằm trên mọi màn, kể cả đăng nhập. */
export function Gate() {
  const [hidden, setHidden] = useState('');
  const [busy, setBusy] = useState(false);
  const s = gate.value;
  const t = now.value;

  if (blocked.value) {
    const back = s.endsAt && s.endsAt > t ? `Dự kiến mở lại lúc ${clock(s.endsAt, t)}.` : 'Sắp xong rồi, bạn chờ thêm chút nhé.';
    return (
      <div class="loading elsewhere gate" data-testid="maintenance" role="alert">
        <img src={uiUrl('logo-badge')} alt="" width={96} />
        <h2>Game đang bảo trì</h2>
        {s.message && <p>{s.message}</p>}
        <p class="gate-when">{back}</p>
        <p>Tiến độ của bạn đã được lưu. Trang sẽ tự vào lại khi mở cửa.</p>
        <button class="btn" disabled={busy} data-testid="gate-check" onClick={() => { setBusy(true); void checkNow().finally(() => setBusy(false)); }}>
          {busy ? 'Đang kiểm tra…' : 'Kiểm tra lại'}
        </button>
      </div>
    );
  }
  if (mustReload.value)
    return (
      <div class="loading elsewhere gate" data-testid="must-reload" role="alert">
        <h2>Game vừa có bản mới</h2>
        <p>Tải lại trang để chơi tiếp. Tiến độ của bạn đã được lưu.</p>
        <button class="btn primary" onClick={reload}>Tải lại</button>
      </div>
    );

  let key = '';
  let body = null;
  if (stateAt(s, t) === 'soon') {
    const left = s.startsAt! - t;
    const dur = minutesOf(s);
    key = `${s.startsAt}/${milestone(left)}`;
    body = <span>Bảo trì lúc {clock(s.startsAt!, t)}{dur ? `, khoảng ${dur} phút` : ''} · còn <b>{leftText(left)}</b></span>;
  } else if (closed.value && testerView) {
    key = 'tester';
    body = <span>Cửa đang đóng, bạn vào bằng tài khoản thử</span>;
  } else if (newBuild.value && !session.character.value?.battle) {
    key = 'build';
    body = <><span>Game có bản mới</span><button class="gate-go" data-testid="gate-reload" onClick={reload}>Tải lại</button></>;
  }
  if (!body || hidden === key) return null;
  return (
    <div class={`gate-bar${key.endsWith('/1') ? ' now' : ''}${session.character.value ? '' : ' out'}`} data-testid="gate-bar" role="status">
      {body}
      <button class="gate-x" aria-label="Ẩn thông báo" onClick={() => setHidden(key)}>×</button>
    </div>
  );
}
