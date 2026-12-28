export const damageNames: Record<string, string> = {
  radiant: '光耀', necrotic: '黯蝕', fire: '火焰', cold: '寒冷', lightning: '閃電',
  thunder: '雷鳴', acid: '強酸', poison: '毒素', psychic: '心靈', force: '力場',
  piercing: '穿刺', bludgeoning: '鈍擊', slashing: '揮砍', healing: '治療',
};

const aliases = new Map([['劈砍', 'slashing'], ['寒冰', 'cold'], ['轟雷', 'thunder'], ['光輝', 'radiant']]);
export const weaponDamageTypes = Object.keys(damageNames).filter(k => k !== 'healing');

export function damageKey(value: string) {
  const key = value.trim().toLowerCase();
  return aliases.get(key) ?? weaponDamageTypes.find(k => k === key || damageNames[k] === key);
}

export function damageLabel(value?: string | null) {
  if (!value) return '';
  const key = damageKey(value);
  return key ? damageNames[key] + '（' + key[0].toUpperCase() + key.slice(1) + '）' : value;
}
