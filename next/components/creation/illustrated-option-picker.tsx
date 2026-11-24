'use client';

import Image from 'next/image';
import { useId } from 'react';

/** 種族與職業共用選取、鍵盤操作與圖片版型，避免兩邊的互動逐漸分歧。 */
export function IllustratedOptionPicker({
  options,
  selected,
  onSelect,
  ariaLabel,
  columns,
}: {
  options: { key: string; label: string; subtitle: string; artwork?: string }[];
  selected: string | null;
  onSelect: (key: string) => void;
  ariaLabel: string;
  columns: 'species' | 'classes';
}) {
  const groupName = useId();

  return (
    <fieldset>
      <legend className="sr-only">{ariaLabel}</legend>
      <div className={`grid grid-cols-3 gap-2 medium:gap-3 ${columns === 'classes' ? 'medium:grid-cols-4 min-[1200px]:grid-cols-6' : 'medium:grid-cols-5 min-[1200px]:grid-cols-9'}`}>
        {options.map((option) => {
          const artwork = option.artwork;
          const chosen = selected === option.key;

          return (
            <label key={option.key} className="relative min-w-0 cursor-pointer">
              <input
                type="radio"
                name={groupName}
                value={option.key}
                checked={chosen}
                onChange={() => onSelect(option.key)}
                className="peer sr-only"
              />
              <span className="flex h-full flex-col items-center rounded-card border border-border-2 bg-surface-1 px-2 pb-3 pt-2 text-text-primary transition-colors hover:border-gold/60 peer-checked:border-gold peer-checked:bg-gold/10 peer-focus-visible:outline-2 peer-focus-visible:outline-offset-4 peer-focus-visible:outline-gold">
                <span aria-hidden="true" className={`absolute right-1.5 top-1.5 flex size-5 items-center justify-center rounded-full border text-xs ${chosen ? 'border-gold-solid bg-gold-solid text-on-gold' : 'border-border bg-surface-0'}`}>
                  {chosen ? '✓' : ''}
                </span>
                {artwork ? (
                  <Image
                    src={artwork}
                    alt=""
                    width={320}
                    height={480}
                    unoptimized
                    draggable={false}
                    className="pointer-events-none h-28 w-full select-none object-contain medium:h-36"
                  />
                ) : (
                  <span aria-hidden="true" className="flex h-28 w-full items-center justify-center font-display text-4xl text-gold-dim medium:h-36">✧</span>
                )}
                <span className={`mt-1 text-ui font-semibold ${chosen ? 'text-gold' : ''}`}>{option.label}</span>
                <span className="mt-0.5 max-w-full break-words text-center font-label text-tiny text-text-secondary">
                  {option.subtitle}
                </span>
              </span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
