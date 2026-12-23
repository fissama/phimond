import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { skillPower, skillText, type SkillLike } from '../../src/game/skillText.ts';

const skills = JSON.parse(readFileSync(new URL('../../../../data/skills/skills.json', import.meta.url), 'utf8')) as Record<string, SkillLike>;

describe('mô tả kỹ năng cho người chơi', () => {
  it.each(Object.keys(skills))('%s: có chữ, không từ kỹ thuật, số khớp thiết kế', (id) => {
    const s = skills[id]!;
    const t = skillText(id, s);
    expect(t.length).toBeGreaterThan(10);
    expect(t).not.toMatch(/AoE|target|tier|hit|crit|damage|status|floor|MAG|ATK|DEF|SPD|action|base|skill|×|self|ally|buff/i);
    const d = s.description!;
    for (const [, n] of t.matchAll(/(\d+)%/g)) {
      const v = Number(n);
      expect(d.includes(`${v}%`) || d.includes(`${(v / 100).toFixed(2)}×`) || d.includes(`${(v / 100).toFixed(2)}*`) || d.includes(`${v} điểm phần trăm`), `${id}: ${v}% không có trong "${d}"`).toBe(true);
    }
    // Đòn đánh: đúng chỉ số được nhân.
    const m = /([\d.]+)×(ATK|MAG|DEF)/.exec(d);
    if (s.power_pm && m) expect(skillPower(s)).toContain({ ATK: 'Tấn công', MAG: 'Phép', DEF: 'Phòng thủ' }[m[2]!]!);
  });
});
