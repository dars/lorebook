'use server';
import { revalidatePath } from 'next/cache';
import { createClient } from '@/lib/supabase/server';
import { CustomClass } from './types';
export async function fetchCustomClasses(): Promise<{ classes: CustomClass[]; error: string | null }> {
  const db = await createClient();
  const { data: { user } } = await db.auth.getUser();
  if (!user) return { classes: [], error: '需要登入' };
  const { data, error } = await db.from('user_classes').select('data')
    .eq('user_id', user.id).is('deleted_at', null).order('created_at');
  if (error) return { classes: [], error: '無法載入自創職業，請稍後再試。' };
  return {
    classes: (data ?? []).flatMap(row => {
      const parsed = CustomClass.safeParse(row.data);
      return parsed.success ? [parsed.data] : [];
    }), error: null
  };
}

export async function upsertCustomClass(input: CustomClass): Promise<{ error: string | null }> {
  const parsed = CustomClass.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? '職業設定有誤，請檢查必填欄位。' };
  const db = await createClient();
  const { data: { user } } = await db.auth.getUser();
  if (!user) return { error: '需要登入' };
  const { error } = await db.from('user_classes').upsert({
    id: parsed.data.id, user_id: user.id, name: parsed.data.name, data: parsed.data,
  }, { onConflict: 'user_id,id' });
  if (error) return { error: '儲存失敗，請稍後再試。' };
  revalidatePath('/library');
  return { error: null };
}

export async function deleteCustomClass(id: string): Promise<{ error: string | null }> {
  if (!/^[A-Za-z0-9_-]{1,160}$/.test(id)) return { error: '職業識別碼有誤' };
  const db = await createClient();
  const { data: { user } } = await db.auth.getUser();
  if (!user) return { error: '需要登入' };
  const { error } = await db.from('user_classes').update({ deleted_at: new Date().toISOString() })
    .eq('id', id).eq('user_id', user.id);
  if (error) return { error: '刪除失敗，請稍後再試。' };
  revalidatePath('/library');
  return { error: null };
}

