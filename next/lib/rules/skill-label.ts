// 舊角色、背景、種族與建角草稿沿用「感知」作為技能鍵，能力名稱 Wisdom 不經此處。
export const skillLabel = (name: string) => name === '感知' || name === 'Perception' ? '察覺' : name;

export function isPerception(skill: { name: string; nameEn: string }) {
  return skill.nameEn === 'Perception' || skillLabel(skill.name) === '察覺';
}
