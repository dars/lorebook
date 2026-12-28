import { subclassName } from '@/lib/catalog/character-labels';
import styles from './portrait-card.module.css';
import { ClassIcon } from '@/components/ui/class-icon';
import type { Character } from '@/lib/domain/character';
import { CustomBadge } from './custom-badge';

/**
 * 遮罩只套在圖片層，避免角色文字和換圖按鈕一起淡出。
 * 原本的封面保留佔位與透明邊線，圖片向欄內留白延伸，不推動文字或下方資料。
 */
export function PortraitCard({
  c,
  onEdit,
}: {
  c: Character;
  /** 編輯入口。唯讀檢視不傳——立繪僅供觀看。 */
  onEdit?: () => void;
}) {
  // 取景：Flutter 端存 scale 與正規化中心點，此處以 object-position 與
  // scale 表達同一件事。
  const objectPosition = `${c.portraitCenterX * 100}% ${c.portraitCenterY * 100}%`;

  return (
    <div className={styles.frame}>
      <div className="relative isolate mx-auto aspect-square w-full max-w-[420px] border border-transparent medium:aspect-4/5">
        <div className={styles.artwork}>
          <div className="absolute left-0 top-0 aspect-square w-full medium:aspect-4/5">
        {c.portraitUrl ? (
          // 立繪為 Supabase Storage 的任意外部 URL，且需要 object-position
          // 取景；next/image 的最佳化在此無用武之地（來源已是壓縮好的上傳圖），
          // 反而要為每個 bucket 設定 remotePatterns。
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={c.portraitUrl}
            alt={`${c.name}的角色圖`}
            className="absolute inset-0 size-full object-cover"
            style={{ objectPosition, scale: c.portraitScale }}
          />
        ) : (
          // 無圖時的「未知人像」，與 Flutter overview_tab 相同（BoxFit.cover）。
          // eslint-disable-next-line @next/next/no-img-element -- 靜態佔位圖
          <img
            src="/images/unknown.jpg"
            alt=""
            className="absolute inset-0 size-full object-cover"
          />
        )}

          </div>
          {/* 遮罩跟著放大的圖片邊界，文字與操作留在原本的座標。 */}
          <div className={styles.scrim} />
        </div>

        {/* z-10 不可省：下方的文字層同為 absolute inset-0 且在 DOM 中較後，
            沒有 z-index 時會疊在按鈕上把點擊吃掉——按鈕看得到卻按不動。
            外層的 isolate 把這個 z-10 關在卡片內，否則捲動時會蓋過同為
            z-10 的 sticky 頂列。 */}
        {onEdit && (
          <button
            type="button"
            onClick={onEdit}
            aria-label="更換角色圖"
            className="absolute right-3 top-3 z-10 flex size-11 items-center justify-center rounded-full border border-border bg-black/60"
          >
            <svg viewBox="0 0 24 24" className="size-[18px] fill-white/90" aria-hidden>
              <path d="M9 3 7.2 5H4a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-3.2L15 3zm3 5a6 6 0 1 1 0 12 6 6 0 0 1 0-12m0 2a4 4 0 1 0 0 8 4 4 0 0 0 0-8" />
            </svg>
          </button>
        )}

        <div className={`${styles.caption} absolute inset-0 flex flex-col justify-end p-5`}>
          {(c.className || c.subclass) && (
            <p className="text-ui tracking-[2px] text-gold">
              <ClassIcon name={c.classNameEn || c.className} className="mr-1.5 size-4" />
              {[
                c.className,
                c.classNameEn.toUpperCase(),
              ]
                .filter(Boolean)
                .join(' ')}
              {c.subclass && ` · ${subclassName(c)}`}
              {c.customSubclass && <CustomBadge className="ml-1.5" />}
            </p>
          )}
          <h1 className="mt-1.5 text-[36px] font-bold leading-[1.05] text-text-primary medium:text-[44px]">
            {c.name}
          </h1>
          {c.nameEn && (
            <p className="font-display text-body tracking-[8px] text-text-secondary">
              {c.nameEn.toUpperCase()}
            </p>
          )}
          {(c.background || c.alignment || c.deity) && (
            <p className="mt-2.5 text-body text-text-primary">
              {c.background}
              {c.backgroundIsCustom && <CustomBadge className="ml-1.5" />}
              {/* 徽章是元素，不能再用 join(' · ')——分隔符改由各項自帶。 */}
              {[c.alignment, c.deity && `${c.deity}信徒`]
                .filter(Boolean)
                .map((s, i) => (
                  <span key={i}>
                    {(c.background || i > 0) && ' · '}
                    {s}
                  </span>
                ))}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
