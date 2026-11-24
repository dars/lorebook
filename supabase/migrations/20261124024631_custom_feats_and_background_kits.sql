-- 自創起源專長與戰鬥風格共用收藏表；角色仍保存選用快照。
create table if not exists public.user_feats (
  id          text not null,                    -- 客戶端產生的 128-bit 隨機值
  user_id     uuid not null default auth.uid()
              references auth.users (id) on delete cascade,
  -- 提升欄位：選項清單用，不必下載整份文件
  name        text not null default '',
  data        jsonb not null,                   -- 完整 CustomSpell
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  deleted_at  timestamptz,
  -- 收藏而來的副本才有值；不是外鍵，來源刪掉不影響副本（見 0007 檔頭）
  source_token      text,
  source_updated_at timestamptz,
  source_note       text,
  primary key (user_id, id)
);

create index if not exists user_feats_user_idx
  on public.user_feats (user_id);

-- 「這個 token 我是不是已經收過了」
create index if not exists user_feats_source_idx
  on public.user_feats (user_id, source_token)
  where source_token is not null;

-- updated_at 由 server 維護（複用 0001 的 set_updated_at）
drop trigger if exists user_feats_updated_at on public.user_feats;
create trigger user_feats_updated_at
  before update on public.user_feats
  for each row execute function public.set_updated_at();

-- RLS：只能存取自己的自訂專長
alter table public.user_feats enable row level security;

drop policy if exists "own select" on public.user_feats;
create policy "own select" on public.user_feats
  for select to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "own insert" on public.user_feats;
create policy "own insert" on public.user_feats
  for insert to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "own update" on public.user_feats;
create policy "own update" on public.user_feats
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "own delete" on public.user_feats;
create policy "own delete" on public.user_feats
  for delete to authenticated
  using ((select auth.uid()) = user_id);

-- 使用者資料不開放匿名角色
grant select, insert, update, delete on public.user_feats to authenticated;
revoke all on public.user_feats from anon;

alter table public.homebrew_shares
  drop constraint if exists homebrew_shares_kind_check;

alter table public.homebrew_shares
  add constraint homebrew_shares_kind_check
  check (kind in ('background', 'subclass', 'species', 'spell', 'feat'));

-- 函式全文重貼（create or replace 不接受部分更新）。約束與 0008 相同：
-- search_path = ''、無動態 SQL、回傳形狀固定、不洩漏擁有者資訊。
create or replace function public.get_shared_homebrew(p_token text)
returns table (status text, kind text, data jsonb, source_updated_at timestamptz)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_share   public.homebrew_shares%rowtype;
  v_data    jsonb;
  v_updated timestamptz;
begin
  select * into v_share
  from public.homebrew_shares s
  where s.token = p_token;

  if not found then
    return query select 'not_found'::text, null::text, null::jsonb, null::timestamptz;
    return;
  end if;

  if v_share.revoked_at is not null then
    return query select 'revoked'::text, null::text, null::jsonb, null::timestamptz;
    return;
  end if;

  if v_share.kind = 'background' then
    select b.data, b.updated_at into v_data, v_updated
    from public.user_backgrounds b
    where b.user_id = v_share.owner_id
      and b.id = v_share.homebrew_id
      and b.deleted_at is null;
  elsif v_share.kind = 'subclass' then
    select s.data, s.updated_at into v_data, v_updated
    from public.user_subclasses s
    where s.user_id = v_share.owner_id
      and s.id = v_share.homebrew_id
      and s.deleted_at is null;
  elsif v_share.kind = 'species' then
    select sp.data, sp.updated_at into v_data, v_updated
    from public.user_species sp
    where sp.user_id = v_share.owner_id
      and sp.id = v_share.homebrew_id
      and sp.deleted_at is null;
  elsif v_share.kind = 'spell' then
    select sp.data, sp.updated_at into v_data, v_updated
    from public.user_spells sp
    where sp.user_id = v_share.owner_id
      and sp.id = v_share.homebrew_id
      and sp.deleted_at is null;
  elsif v_share.kind = 'feat' then
    select f.data, f.updated_at into v_data, v_updated
    from public.user_feats f
    where f.user_id = v_share.owner_id and f.id = v_share.homebrew_id and f.deleted_at is null;
  end if;

  -- 來源被軟刪除，或 kind 是這個版本還不認得的型別（舊 App 開新型別的連結）。
  -- 兩者對檢視者是同一件事：這個連結現在給不出內容。
  if v_data is null then
    return query select 'deleted'::text, null::text, null::jsonb, null::timestamptz;
    return;
  end if;

  return query select 'ok'::text, v_share.kind, v_data, v_updated;
end;
$$;

revoke all on function public.get_shared_homebrew(text) from public;
grant execute on function public.get_shared_homebrew(text) to anon, authenticated;

-- 背景內嵌的自創專長也必須進收藏。以 invoker 執行，沿用兩表的 own-row RLS；
-- 背景與專長在同一筆交易寫入，分享收藏背景時也不會漏掉內嵌專長。
create or replace function public.collect_background_origin_feat()
returns trigger language plpgsql security invoker set search_path = '' as $$
declare
  v_feat jsonb;
  v_id text;
begin
  if new.deleted_at is not null or coalesce(new.data->>'originFeatCustom', 'false') <> 'true'
     or length(trim(coalesce(new.data->>'originFeat', ''))) = 0 then
    return new;
  end if;
  v_feat := new.data->'customOriginFeat';
  if v_feat is not null and exists (
    select 1 from public.user_feats f where f.user_id = new.user_id
      and f.id = v_feat->>'id'
  ) then
    return new;
  end if;
  -- 收藏他人背景時不沿用對方的專長 id，避免撞到收藏者已有的作品。
  v_id := 'background-' || new.id;
  v_feat := jsonb_build_object('id', v_id, 'name', new.data->>'originFeat',
    'nameEn', coalesce(v_feat->>'nameEn', ''), 'category', 'origin',
    'description', coalesce(new.data->>'originFeatDescription', ''),
    'repeatable', coalesce((v_feat->>'repeatable')::boolean, false));
  insert into public.user_feats (user_id, id, name, data)
    values (new.user_id, v_id, v_feat->>'name', v_feat)
    on conflict (user_id, id) do update set name = excluded.name, data = excluded.data, deleted_at = null;
  new.data := jsonb_set(new.data, '{customOriginFeat}', v_feat);
  return new;
end;
$$;
revoke all on function public.collect_background_origin_feat() from public, anon, authenticated;
create trigger background_origin_feat_collection
  before insert or update of data on public.user_backgrounds
  for each row execute function public.collect_background_origin_feat();

-- 補齊既有背景的內嵌專長；不改角色快照，也不替舊角色發放金幣。
update public.user_backgrounds set data = data
where deleted_at is null and data->>'originFeatCustom' = 'true'
  and length(trim(coalesce(data->>'originFeat', ''))) > 0;
