import type { SupabaseClient } from '@supabase/supabase-js';
import type { Character } from '@/lib/domain/character';

export const MISSING_CHARACTER = '找不到原角色，請確認登入帳號或角色是否已刪除。';

/** 自動同步與升級都只能修改原卡，切換帳號或角色已刪除時不可另建副本。 */
export async function writeExistingCharacter(client: SupabaseClient, c: Character) {
  const { data: { user } } = await client.auth.getUser();
  if (!user) return '登入狀態已失效，請重新登入。';
  const { data, error } = await client.from('user_characters')
    .update({ name: c.name, class_name: c.className, level: c.level, data: c })
    .eq('user_id', user.id)
    .eq('id', c.id)
    .is('deleted_at', null)
    .select('id')
    .maybeSingle();
  if (error) return error.message;
  return data ? null : MISSING_CHARACTER;
}
