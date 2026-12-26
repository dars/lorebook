'use server';

import { redirect } from 'next/navigation';

import type { Character } from '@/lib/domain/character';
import { Character as CharacterSchema } from '@/lib/domain/character';
import { setCurrentCharacterId } from '@/lib/characters/current';
import { createClient } from '@/lib/supabase/server';

/**
 * 建立角色並設為當前角色。
 *
 * 走 Server Action：建角是一次性的低頻動作，且寫入後要立刻設定 cookie。
 * 由用戶端確認成功並清除草稿後再導向，避免 redirect 中斷清理。
 *
 * 傳入的是完整角色而非表單欄位：組裝與推導在 client 端用 buildCharacter
 * 完成，那樣使用者在確認頁看到的數值就是實際會存下的數值，不會出現「預覽
 * 與結果不同」。伺服器端仍以 schema 重新驗證。
 */
export async function createCharacter(
  character: Character,
): Promise<{ error: string | null }> {
  const parsed = CharacterSchema.safeParse(character);
  if (!parsed.success) {
    return { error: '角色資料格式有誤，請重試' };
  }
  const c = parsed.data;

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: '需要登入' };
  const { error } = await supabase.from('user_characters').insert({
    user_id: user.id,
    id: c.id,
    name: c.name,
    class_name: c.className,
    level: c.level,
    data: c,
  });

  if (error) {
    if (error.code !== '23505') return { error: error.message };
    // 上次已寫入但回應遺失時，沿用原卡，避免舊草稿覆寫後續編輯。
    const existing = await supabase.from('user_characters').select('id')
      .eq('user_id', user.id).eq('id', c.id).is('deleted_at', null).maybeSingle();
    if (existing.error) return { error: existing.error.message };
    if (!existing.data) return { error: '原角色已不存在，請重新開始建角。' };
  }

  await setCurrentCharacterId(c.id);
  return { error: null };
}

/** 取消建角：回選角頁。 */
export async function cancelCreate() {
  redirect('/character-select');
}
