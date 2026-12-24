import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const root = new URL('../../../../', import.meta.url).pathname;
const pub = `${root}apps/client/public/`;
const json = (p: string) => JSON.parse(readFileSync(p, 'utf8'));

describe('asset ngoài map đủ cho dữ liệu game', () => {
  it('kỹ năng nào cũng có icon, có khai báo trong ui.json', () => {
    const ui = json(`${pub}ui/ui.json`);
    const miss = Object.keys(json(`${root}data/skills/skills.json`)).filter((id) => !ui[`skill_${id}`] || !existsSync(`${pub}ui/skill_${id}.png`));
    expect(miss).toEqual([]);
  });
  it('tộc nào cũng có bảng hiệu ứng đòn đánh', () => {
    expect(Object.keys(json(`${root}data/pets/races.json`)).filter((r) => !existsSync(`${pub}battle/fx-${r}.png`))).toEqual([]);
  });
  it('map nào cũng có nhạc: map mới thì thêm vào contexts trong audio/music/manifest.json', () => {
    const m = json(`${pub}audio/music/manifest.json`);
    const playable = (k: string) => (m.tracks[k] ?? []).some((f: string) => existsSync(`${pub}audio/music/${f}`));
    const miss = readdirSync(`${root}data/maps/p01`)
      .filter((f) => f.endsWith('.json'))
      .map((f) => f.slice(0, -5))
      .filter((id) => ![m.contexts[id] ?? []].flat().some(playable));
    expect(miss).toEqual([]);
  });
});
