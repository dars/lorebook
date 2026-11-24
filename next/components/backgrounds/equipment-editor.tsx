'use client';
import type { BackgroundKit } from '@/lib/backgrounds/equipment';
import type { CatalogItem } from '@/lib/catalog/types';
import { CoinIcon } from '@/components/character/coins';
const field = 'min-h-11 min-w-0 rounded-chip border border-border bg-surface-2 px-2 text-text-primary';
export function BackgroundEquipmentEditor({ value, onChange, items = [] }: { value: BackgroundKit[]; onChange: (next: BackgroundKit[]) => void; items?: CatalogItem[] }) {
  const set = (index: number, patch: Partial<BackgroundKit>) => onChange(value.map((k, i) => i === index ? { ...k, ...patch } : k));
  return <details className="mt-4 rounded-card border border-border-2 p-3" open={value.length > 0 ? true : undefined}>
    <summary className="min-h-11 cursor-pointer content-center text-gold">起始裝備與金幣（選填）</summary>
    <p className="mb-3 text-small text-text-secondary">玩家建角時從以下選項擇一領取。只給金幣時不用加入物品；留空代表自行安排。</p>
    {value.map((kit, i) => <fieldset key={i} className="mb-3 space-y-2 rounded-card border border-border p-3">
      <label className="flex flex-wrap items-center gap-2">選項名稱<input className={`${field} flex-1`} maxLength={80} value={kit.label} onChange={e => set(i, { label: e.target.value })} /></label>
      <label className="flex items-center gap-2">附帶金幣<CoinIcon code="gp" /><input aria-label={`選項 ${i + 1} 金幣`} className={`${field} w-28`} type="number" min={0} max={1000000} step={1} value={kit.gold} onChange={e => set(i, { gold: Number(e.target.value) })} /></label>
      {kit.items.map((item, j) => <div key={j} className="flex flex-wrap gap-2">
        <input aria-label={`選項 ${i + 1} 物品 ${j + 1} 名稱`} className={`${field} flex-1`} maxLength={120} value={item.name} disabled={!!item.catalogId} onChange={e => set(i, { items: kit.items.map((x, n) => n === j ? { ...x, name: e.target.value } : x) })} />
        <input aria-label={`選項 ${i + 1} 物品 ${j + 1} 數量`} className={`${field} w-20`} type="number" min={1} max={999} step={1} value={item.quantity} onChange={e => set(i, { items: kit.items.map((x, n) => n === j ? { ...x, quantity: Number(e.target.value) } : x) })} />
        <button type="button" className="min-h-11 px-2 text-text-secondary" onClick={() => set(i, { items: kit.items.filter((_, n) => n !== j) })}>移除</button>
      </div>)}
      <label className="block text-small">加入系統裝備<select className={`${field} mt-1 w-full`} value="" disabled={kit.items.length >= 50} onChange={e => { const item = items.find(x => x.id === e.target.value); if (item) set(i, { items: [...kit.items, { name: item.name, nameEn: item.eng_name ?? '', catalogId: item.id, quantity: 1 }] }); }}><option value="">選擇裝備…</option>{items.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label>
      <p className="text-small text-text-secondary">系統裝備會帶入武器與護甲資料；自填物品僅記錄名稱與數量。</p>
      <div className="flex flex-wrap gap-3"><button type="button" disabled={kit.items.length >= 50} className="min-h-11 text-gold" onClick={() => set(i, { items: [...kit.items, { name: '', nameEn: '', quantity: 1 }] })}>＋自填物品</button><button type="button" className="min-h-11 text-text-secondary" onClick={() => onChange(value.filter((_, n) => n !== i))}>移除整個選項</button></div>
    </fieldset>)}
    <button type="button" disabled={value.length >= 10} className="min-h-11 text-gold" onClick={() => onChange([...value, { label: `選項 ${value.length + 1}`, gold: 0, items: [] }])}>＋新增物資選項</button>
  </details>;
}
