'use client';

import { useRef } from 'react';
import { useRouter } from 'next/navigation';

/** 只在伺服器確認成功後清草稿。導頁完成前保持鎖定，失敗則允許原稿重送。 */
export function useCharacterSave(
  draft: { checkpoint(): void; clear(): void },
  setBusy: (busy: boolean) => void,
  setError: (error: string) => void,
) {
  const submitting = useRef(false);
  const router = useRouter();
  return async (save: () => Promise<{ error: string | null }>) => {
    if (submitting.current) return;
    submitting.current = true;
    draft.checkpoint();
    setBusy(true);
    setError('');
    let error;
    try {
      ({ error } = await save());
    } catch {
      error = '無法確認保存結果，請重試。';
    }
    if (error) {
      submitting.current = false;
      setBusy(false);
      setError(error);
      return;
    }
    draft.clear();
    router.replace('/main/character');
  };
}
