import { specOf } from '../render/regionThemes.ts';

/** Nền trận theo map (đường dẫn trong public/): dùng chung cho màn trận và lúc nạp trước khi vào map. */
export function battleBgPath(mapId: string, theme = ''): string {
  const key = specOf(theme) ? theme : mapId.startsWith('treasure_beach') ? 'beach' : mapId.startsWith('desert_') ? 'desert' : mapId.startsWith('windrock_') ? 'windrock' : mapId.includes('deep') ? 'deep_forest' : mapId.includes('gate') ? 'gate' : mapId.startsWith('city') ? 'city' : mapId.includes('hall') ? 'hall' : 'forest';
  return `battle/battle-bg-${key}.png`;
}
