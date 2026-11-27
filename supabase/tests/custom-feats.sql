-- 由驗證腳本包在 BEGIN / ROLLBACK；測試帳號與內容絕不保留。
insert into auth.users (id) values ('a1111111-1111-4111-8111-111111111111'), ('b2222222-2222-4222-8222-222222222222');
set local role authenticated;
select set_config('request.jwt.claim.sub', 'a1111111-1111-4111-8111-111111111111', true);
insert into public.user_feats (id, name, data) values ('verification-feat', '測試專長', '{"id":"verification-feat","name":"測試專長","category":"origin"}');
insert into public.homebrew_shares (token, owner_id, kind, homebrew_id) values ('verification-only-custom-feat-token', auth.uid(), 'feat', 'verification-feat');
insert into public.user_backgrounds (id, user_id, name, data) values ('verification-background', auth.uid(), '測試背景', '{"id":"verification-background","name":"測試背景","abilities":["STR","DEX","CON"],"skills":["運動","求生"],"originFeat":"內嵌專長","originFeatCustom":true,"customOriginFeat":{"id":"nested-uncollected","name":"內嵌專長","category":"origin","effects":[{"kind":"ac","condition":"always","value":1}]}}');
do $$ begin
  if not exists(select 1 from public.user_feats where user_id = auth.uid() and id = 'background-verification-background') then raise exception '背景專長沒有進收藏'; end if;
  if not exists(select 1 from public.user_feats where user_id = auth.uid() and id = 'background-verification-background' and data->'effects'->0->>'kind' = 'ac') then raise exception '背景專長遺失自動效果'; end if;
  if not exists(select 1 from public.user_backgrounds where user_id = auth.uid() and id = 'verification-background' and data->'customOriginFeat'->>'id' = 'background-verification-background') then raise exception '背景缺少快照'; end if;
end $$;
select set_config('request.jwt.claim.sub', 'b2222222-2222-4222-8222-222222222222', true);
do $$ begin
  if exists(select 1 from public.user_feats where id = 'verification-feat') then raise exception '他人可讀私有專長'; end if;
  update public.user_feats set name = '越權' where id = 'verification-feat';
  if found then raise exception '他人可改私有專長'; end if;
  begin
    insert into public.user_feats (id,user_id,name,data) values ('forged','a1111111-1111-4111-8111-111111111111','越權','{}');
    raise exception '可冒用其他擁有者';
  exception when insufficient_privilege then null; end;
end $$;
-- 收藏到自己的帳號，後續編輯不改動原作者。
insert into public.user_feats (id,name,data,source_token)
select 'verification-copy', data->>'name', jsonb_set(data,'{id}','"verification-copy"'), 'verification-only-custom-feat-token'
from public.get_shared_homebrew('verification-only-custom-feat-token') where status = 'ok';
update public.user_feats set name = '副本' where user_id = auth.uid() and id = 'verification-copy';
reset role;
set local role anon;
select set_config('request.jwt.claim.sub', '', true);
do $$ begin
  if not exists(select 1 from public.get_shared_homebrew('verification-only-custom-feat-token') where status = 'ok' and kind = 'feat' and data->>'name' = '測試專長') then raise exception '匿名分享失敗或原件被副本改動'; end if;
  begin
    perform 1 from public.user_feats;
    raise exception '匿名可讀整張收藏表';
  exception when insufficient_privilege then null; end;
end $$;
reset role;
set local role authenticated;
select set_config('request.jwt.claim.sub', 'a1111111-1111-4111-8111-111111111111', true);
update public.homebrew_shares set revoked_at = now() where owner_id = auth.uid() and token = 'verification-only-custom-feat-token';
do $$ begin
  if not exists(select 1 from public.get_shared_homebrew('verification-only-custom-feat-token') where status = 'revoked') then raise exception '撤銷失敗'; end if;
end $$;
update public.homebrew_shares set revoked_at = null where owner_id = auth.uid() and token = 'verification-only-custom-feat-token';
update public.user_feats set deleted_at = now() where user_id = auth.uid() and id = 'verification-feat';
do $$ begin
  if not exists(select 1 from public.get_shared_homebrew('verification-only-custom-feat-token') where status = 'deleted') then raise exception '軟刪除後仍分享'; end if;
end $$;
reset role;
select '收藏權限、分享、複製、撤銷、刪除與背景快照驗證通過' as result;
