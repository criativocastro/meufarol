-- Correções de segurança: conta master por ID, ranking limitado às partidas registradas e tabelas antigas fechadas.
-- Pode ser executada novamente sem efeitos adicionais.
begin;

create table if not exists private.master_accounts (
  user_id uuid primary key references auth.users (id) on delete cascade
);

create table if not exists private.score_baselines (
  user_id uuid primary key references auth.users (id) on delete cascade,
  score bigint not null check (score >= 0)
);

revoke all on private.master_accounts, private.score_baselines from public, anon, authenticated;

create index if not exists quiz_sessions_user on private.quiz_sessions (user_id);

-- Quem já entrou como master continua master, agora identificado pelo ID da conta.
-- Só na primeira execução, para não devolver o acesso a uma conta removida depois.
insert into private.master_accounts (user_id)
  select distinct user_id from private.master_logins
  where not exists (select 1 from private.migration_history where name = '20261230_security_hardening')
  on conflict (user_id) do nothing;

create or replace function private.score_limit(p_user uuid)
returns bigint language sql stable set search_path = '' as $$
  select coalesce((select score from private.score_baselines where user_id = p_user), 0)
    + coalesce((select sum((array[1,2,3,4,5,7,9,11,13,15,19,23,27,31,35,43])[position])
        from private.quiz_sessions where user_id = p_user and position > 0), 0);
$$;

revoke all on function private.score_limit(uuid) from public, anon, authenticated;

-- Preserva a pontuação atual: a parte não coberta por partidas registradas vira a base de cada conta.
insert into private.score_baselines (user_id, score)
  select id, greatest(score - private.score_limit(id), 0) from public.profiles
  on conflict (user_id) do nothing;

create or replace function public.talent_login()
returns bigint language plpgsql security definer set search_path = '' as $$
declare
  v_user uuid := private.require_talent_economy();
  v_balance bigint;
  v_login text := auth.jwt()->>'session_id';
begin
  v_balance := private.lock_talent_wallet(v_user);
  if exists (select 1 from private.master_accounts where user_id = v_user) then
    if coalesce(v_login, '') !~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then
      raise exception 'Sessão de login inválida.';
    end if;
    insert into private.master_logins (user_id, login_id) values (v_user, v_login::uuid)
      on conflict (user_id, login_id) do nothing;
    if found and v_balance <> 50000 then
      v_balance := private.apply_talent_transaction(v_user, gen_random_uuid(), 50000 - v_balance, 'saldo master no login');
    end if;
  end if;
  return v_balance;
end $$;

create or replace function public.talent_state()
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare
  v_user uuid := private.require_talent_economy();
  v_character private.character_profiles;
begin
  select * into v_character from private.character_profiles where user_id = v_user;
  return jsonb_build_object(
    'balance', coalesce((select balance from private.talent_wallets where user_id = v_user), 0),
    'sections', coalesce((select jsonb_agg(section order by section) from private.purchased_sections where user_id = v_user), '[]'::jsonb),
    'books', coalesce((select jsonb_agg(book_id order by book_id) from private.purchased_books where user_id = v_user), '[]'::jsonb),
    'outfits', coalesce((select jsonb_agg(outfit_id order by outfit_id) from private.purchased_character_outfits where user_id = v_user), '[]'::jsonb),
    'profile', v_character.profile,
    'characterRevision', coalesce(v_character.revision, 0),
    'master', exists (select 1 from private.master_accounts where user_id = v_user),
    'wins', (select jsonb_object_agg(m.mode, coalesce(t.wins, 0)) from
      unnest(array['PENTATEUCH','HISTORY','POETRY','MAJOR','MINOR','GOSPEL_ACTS','PAULINE','GENERAL','REVELATION','AT','NT','ALL']) m(mode)
      left join private.trophy_progress t on t.user_id = v_user and t.mode = m.mode),
    'trophies', (select jsonb_object_agg(m.mode, coalesce(t.legacy_levels, '[]'::jsonb)) from
      unnest(array['PENTATEUCH','HISTORY','POETRY','MAJOR','MINOR','GOSPEL_ACTS','PAULINE','GENERAL','REVELATION','AT','NT','ALL']) m(mode)
      left join private.trophy_progress t on t.user_id = v_user and t.mode = m.mode)
  );
end $$;

create or replace function public.save_progress(p_user uuid, p_data jsonb, p_revision bigint, p_score integer)
returns bigint language plpgsql security definer set search_path = '' as $$
declare
  v_user uuid := auth.uid();
  v_revision bigint;
begin
  if v_user is null or p_user is distinct from v_user then
    raise exception 'Entre na sua conta para salvar o progresso.';
  end if;
  if p_revision = 0 then
    insert into public.player_saves (user_id, data, revision) values (v_user, p_data, 1)
      on conflict (user_id) do nothing
      returning revision into v_revision;
  else
    update public.player_saves set data = p_data, revision = revision + 1, updated_at = now()
      where user_id = v_user and revision = p_revision
      returning revision into v_revision;
  end if;
  if v_revision is null then
    raise exception 'SAVE_CONFLICT';
  end if;
  update public.profiles
    set score = least(greatest(coalesce(p_score, 0), 0), private.score_limit(v_user))::integer where id = v_user;
  return v_revision;
end $$;

revoke all on function public.talent_login(), public.talent_state(),
  public.save_progress(uuid, jsonb, bigint, integer) from public, anon;
grant execute on function public.talent_login(), public.talent_state(),
  public.save_progress(uuid, jsonb, bigint, integer) to authenticated;

-- Tabelas de versões antigas, sem uso, que podem ter ficado abertas na API. Os dados não são apagados.
do $$
declare
  v_table text;
begin
  foreach v_table in array array['questions', 'leaderboard', 'game_sessions'] loop
    if to_regclass('public.' || v_table) is not null then
      execute format('alter table public.%I enable row level security', v_table);
      execute format('revoke all on public.%I from public, anon, authenticated', v_table);
    end if;
  end loop;
end $$;

insert into private.migration_history (name) values ('20261230_security_hardening') on conflict (name) do nothing;
commit;

notify pgrst, 'reload schema';
