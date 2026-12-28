import { describe, expect, it } from 'vitest';
import type { Chat, Social } from '@phimond/protocol';
import { LEASH, Trail } from '../../src/render/follower.ts';
import { bondOf, chatLine } from '../../src/state/social.ts';
import { log, pushLog } from '../../src/state/ui.ts';

const p = (id: string, name = id) => ({ id, name, level: 3 });
const social: Social = { friends: [p('b', 'Bình')], incoming: [p('i')], outgoing: [p('o')], blocked: [p('x')] };
const chat = (c: Partial<Chat>): Chat => ({ seq: 1, channel: 'private', text: 'chào', at: 0, from: p('l', 'Lạ'), ...c });

describe('chat và bạn bè (P06-S03)', () => {
  it('biết quan hệ với một người', () => {
    expect(['b', 'i', 'o', 'x', '?'].map((id) => bondOf(social, id))).toEqual(['friend', 'in', 'out', 'blocked', 'none']);
    expect(bondOf(null, 'b')).toBe('none');
  });

  it('xếp tin đúng tab, người kia luôn là bên không phải mình', () => {
    expect(chatLine(chat({}), social)).toMatchObject({ tab: 'private', who: { name: 'Lạ' }, lead: 'Lạ nhắn bạn' });
    expect(chatLine(chat({ mine: true, from: p('me', 'Bình'), to: p('b', 'Bình') }), social)).toMatchObject({ tab: 'friend', who: { id: 'b' }, lead: 'Bạn nhắn Bình' });
    expect(chatLine(chat({ channel: 'map' }), social)).toMatchObject({ tab: 'area', lead: 'Lạ' });
  });

  it('chỗ đông người nói nhiều không đẩy mất thông báo của game', () => {
    log.value = [];
    pushLog('Nhận 100 vàng');
    for (let i = 0; i < 200; i++) pushLog(`tin ${i}`, 'area', { who: p('b'), lead: 'Bình', me: false });
    expect(log.value.some((l) => l.text === 'Nhận 100 vàng')).toBe(true);
    expect(log.value.length).toBe(81);
    expect(log.value.at(-1)!.text).toBe('tin 199');
  });
});

describe('vết chân cho linh thú đi theo', () => {
  it('rẽ góc thì thú đi đúng đường chủ đã đi, không cắt chéo', () => {
    const t = new Trail();
    t.reset({ x: 0, z: 0 });
    for (let x = 0; x <= 5; x += 0.1) t.push({ x, z: 0 });
    for (let z = 0; z <= 0.5; z += 0.1) t.push({ x: 5, z });
    const at = t.at(LEASH);
    expect(at.z).toBeLessThan(0.13);
    expect(at.x).toBeGreaterThan(4.2);
    expect(at.x).toBeLessThan(4.7);
    expect(t.size).toBeLessThan(30);
  });

  it('dịch chuyển xa thì thú hiện ngay sau lưng chủ', () => {
    const t = new Trail();
    t.reset({ x: 0, z: 0 });
    t.push({ x: 20, z: 9 });
    expect(t.at(LEASH)).toEqual({ x: 20 - LEASH, z: 9 });
  });
});
