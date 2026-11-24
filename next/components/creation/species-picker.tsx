'use client';

import { IllustratedOptionPicker } from './illustrated-option-picker';
import type { SpeciesOption } from '@/lib/creation/data';

export const SPECIES_ARTWORK: Partial<Record<string, string>> = {
  Human: '/images/species/human-v2.webp',
  Elf: '/images/species/elf-v2.webp',
  Dwarf: '/images/species/dwarf-v2.webp',
  Halfling: '/images/species/halfling-v2.webp',
  Dragonborn: '/images/species/dragonborn-v2.webp',
  Orc: '/images/species/orc-v2.webp',
  Tiefling: '/images/species/tiefling-v2.webp',
  Gnome: '/images/species/gnome-v2.webp',
  Goliath: '/images/species/goliath-v2.webp',
};

export function SpeciesPicker({
  options,
  selected,
  onSelect,
}: {
  options: SpeciesOption[];
  selected: string | null;
  onSelect: (name: string) => void;
}) {
  return (
    <IllustratedOptionPicker
      ariaLabel="種族"
      columns="species"
      options={options.map((species) => ({
        key: species.cn,
        label: species.cn,
        subtitle: species.isCustom ? '自訂種族' : species.en,
        artwork: species.isCustom ? undefined : SPECIES_ARTWORK[species.en],
      }))}
      selected={selected}
      onSelect={onSelect}
    />
  );
}
