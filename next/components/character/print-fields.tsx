import styles from './character-print.module.css';

export function WriteLine({ wide = false }: { wide?: boolean }) {
  return <span className={`${styles.writeLine} ${wide ? styles.wideLine : ''}`} aria-label="手寫欄位" />;
}

/** 一律印空格：印死的消耗記號無法在休息回復時用橡皮擦清除。 */
export function PrintMarks({ count, label }: { count: number; label: string }) {
  if (count < 1 || count > 20) return <span>剩餘 <WriteLine /></span>;
  return <span className={styles.marks} role="img" aria-label={`${label}，${count} 個空白勾記格`}>
    {Array.from({ length: count }, (_, i) => <span key={i} className={styles.mark} aria-hidden="true" />)}
  </span>;
}

export function WritingLines({ count = 2 }: { count?: number }) {
  return <div className={styles.writingLines} aria-label="手寫筆記區">{Array.from({ length: count }, (_, i) => <div key={i} />)}</div>;
}

/** 用描邊而非背景或裁切文字，關閉列印背景時仍保留完整徽章。 */
export function PrintFrame({ shape }: { shape: 'shield' | 'hex' | 'cut' }) {
  const paths = {
    shield: 'M3 3H97V65L88 80L50 97L12 80L3 65Z',
    hex: 'M50 2L97 16V84L50 98L3 84V16Z',
    cut: 'M9 3H91L97 16V84L91 97H9L3 84V16Z',
  };
  return <svg className={styles.badgeFrame} viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true" focusable="false">
    <path d={paths[shape]} fill="none" stroke="currentColor" strokeWidth="1" vectorEffect="non-scaling-stroke" />
  </svg>;
}
