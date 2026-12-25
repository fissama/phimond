import type { Catalog } from '@phimond/protocol';

/** P15-D01: EXP cần để lên từ cấp L — cùng công thức server (content.Rules.XPNeed). */
type Tier = { a: number; p: number };

const need = (t: Tier, level: number) => Math.max(1, Math.round(t.a * Math.pow(Math.max(1, level), t.p)));

/** Bậc đường cong theo Sao và loại loài: 0–4 = 1★…5★ thường, 5 = 5★ đặc biệt (4★ đặc biệt dùng bậc 3 như thường). */
export function xpTierOf(star: number, cls?: string): number {
  const t = Math.max(0, Math.min(4, star - 1));
  return cls === 'special' && star >= 5 ? 5 : t;
}

export function petXPNeed(cat: Catalog, speciesId: string, level: number): number {
  const r = cat.rules;
  const sp = cat.species[speciesId] as unknown as { star?: number; class?: string } | undefined;
  if (!r || r.xp_curve.length === 0) return Math.max(1, level * (r?.xp_per_level ?? 25));
  const t = r.xp_curve[Math.min(r.xp_curve.length - 1, xpTierOf(sp?.star ?? 1, sp?.class))]!;
  return need(t, level);
}

export function trainerXPNeed(cat: Catalog, level: number): number {
  const r = cat.rules;
  if (!r || r.xp_curve.length === 0) return Math.max(1, level * (r?.xp_per_level ?? 25));
  return need(r.trainer_xp_curve ?? r.xp_curve[0]!, level);
}

/** Nhãn bãi quái trên bản đồ: "Tên · Lv N–M" theo bãi có cấp cố định; bãi cũ chưa gán cấp thì chỉ tên. */
export function spawnLabel(cat: Catalog, mapId: string, zoneId: string | undefined, speciesName: string): string {
  const z = cat.maps[mapId]?.spawn_zones.find((x) => x.id === zoneId);
  const name = zoneId === 'guard' ? `Quái gác ${speciesName}` : speciesName;
  return z && z.level > 0 ? `${name} · Lv ${z.level}${z.spread ? `–${z.level + z.spread}` : ''}` : name;
}

/** Quái ở bãi này đánh đau hơn bao nhiêu % vì hơn linh thú quá nhiều cấp (content.LevelGap); 0 = không phạt. */
export function spawnGap(cat: Catalog, mapId: string, zoneId: string | undefined, petLevel: number): number {
  const z = cat.maps[mapId]?.spawn_zones.find((x) => x.id === zoneId);
  const g = cat.rules?.level_gap;
  if (!z || !g || z.level <= 0 || petLevel <= 0) return 0;
  return Math.max(0, z.level + z.spread - petLevel - g.free) * g.damage_pct;
}
