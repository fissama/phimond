import { describe, expect, it } from 'vitest';
import { Character } from '@phimond/protocol';
import type { Content } from '../../src/game/content.ts';
import { eventText } from '../../src/game/content.ts';
import { eggArt, eggRoom, hatchBlock, partyWithout } from '../../src/game/eggs.ts';
import { npcDecor, questHint, questViews } from '../../src/game/quests.ts';

const pet = (id: string) => ({ id, species_id: 'species_0022', name: 'Hoa Tinh', level: 1 });
const ch = (o: object = {}) => Character.parse({ id: 'c', name: 'C', level: 5, map_id: 'm', x: 1, revision: 1, active_pet_id: 'a', party: ['a'], pets: [pet('a'), pet('b'), pet('d')], inventory: {}, quests: {}, ...o });

describe('P16-S01 trứng', () => {
  it('nhân vật cũ không có trứng thì rỗng; trứng đọc được linh thú bên trong', () => {
    expect(ch().eggs).toEqual([]);
    const c = ch({ eggs: [{ id: 'e1', source: 'capture', pet: pet('x') }] });
    expect(c.eggs[0]!.pet.appraised).toBe(false);
  });
  it('đội đủ 3 chặn trước, rồi tới kho đầy', () => {
    const full = { pet_storage: { used: 30, max: 30 } };
    expect(hatchBlock(ch())).toBeNull();
    expect(hatchBlock(ch({ party: ['a', 'b', 'd'], ...full }))).toBe('team');
    expect(hatchBlock(ch(full))).toBe('storage');
  });
  it('tài khoản cũ chưa xếp đội tự đầy 3 con; cất bớt gửi đội rõ ràng', () => {
    const c = ch({ party: [] });
    expect(hatchBlock(c)).toBe('team');
    expect(partyWithout(c, c.pets[2]!)).toEqual(['a', 'b']);
  });
  it('túi đầy thì không bắt được', () => {
    expect(eggRoom(ch({ bag: { used: 47, max: 48 } }))).toBe(true);
    expect(eggRoom(ch({ bag: { used: 48, max: 48 } }))).toBe(false);
  });
  it('tám tộc có hình trứng riêng', () => {
    const races = ['bird', 'beast', 'dragon', 'spirit', 'plant', 'insect', 'undead', 'demon'];
    expect(new Set(races.map(eggArt)).size).toBe(8);
  });
  it('nhiệm vụ ấp chỉ đường tới Nimu; câu báo khi bắt nói rõ là trứng', () => {
    const content = {
      cat: { quests: { h: { id: 'h', name: 'Ấp', kind: 'pet_hatch', giver: 't' } }, npcs: { t: { roles: ['quest'] }, pet_hatch: { name: 'Ấp Sư Nimu', roles: ['hatch'], map_id: 'pr' } } },
      mapName: () => 'Phòng thú cưng',
    } as unknown as Content;
    const c = ch({ quests: { h: { progress: 0, claimed: false } } });
    expect(questHint(questViews(c, content)[0]!, content, c)).toBe('Ấp trứng ở Ấp Sư Nimu (Phòng thú cưng) · 0/1');
    expect(npcDecor(c, content).pet_hatch).toEqual({ role: 'hatch', mark: 'active' });
    expect(eventText({ type: 'pet_capture', message: 'Hoa Tinh joined as an egg in your bag' } as never)).toBe('Bắt được Hoa Tinh! Trứng đã vào túi');
  });
});
