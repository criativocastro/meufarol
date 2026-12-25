-- Meu Farol no Supabase.
-- Cole o arquivo inteiro no SQL Editor do projeto e execute. Pode ser executado novamente.
begin;

create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

-- ---------------------------------------------------------------- Tabelas

create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  username text not null unique check (username ~ '^[a-z][a-z0-9._]{2,19}$'),
  full_name text not null check (char_length(full_name) between 1 and 24),
  birth date,
  sex text not null default 'male' check (sex in ('male', 'female')),
  church text check (char_length(church) <= 80),
  district text check (char_length(district) <= 80),
  field text check (char_length(field) <= 80),
  union_name text check (char_length(union_name) <= 80),
  score integer not null default 0 check (score >= 0),
  created_at timestamptz not null default now()
);

create table if not exists public.player_saves (
  user_id uuid primary key references auth.users (id) on delete cascade,
  data jsonb not null check (jsonb_typeof(data) = 'object' and octet_length(data::text) <= 1000000),
  revision bigint not null,
  updated_at timestamptz not null default now()
);

create table if not exists public.challenge_wallets (
  user_id uuid primary key references auth.users (id) on delete cascade,
  balance integer not null default 100000 check (balance >= 0)
);

create table if not exists public.challenge_rooms (
  code text primary key,
  host uuid not null references auth.users (id) on delete cascade,
  kind text not null check (kind in ('custom', 'section')),
  fee integer not null check (fee between 0 and 10000),
  capacity integer not null,
  questions jsonb not null,
  started_at bigint,
  settled boolean not null default false,
  cancelled boolean not null default false,
  awards jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.challenge_players (
  code text not null references public.challenge_rooms (code) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  name text not null,
  avatar jsonb,
  ready boolean not null default false,
  answers jsonb not null default '{}',
  last_seen bigint not null default 0,
  primary key (code, user_id)
);

create index if not exists challenge_players_user on public.challenge_players (user_id);

-- ---------------------------------------------------------------- Permissões

alter table public.profiles enable row level security;
alter table public.player_saves enable row level security;
alter table public.challenge_wallets enable row level security;
alter table public.challenge_rooms enable row level security;
alter table public.challenge_players enable row level security;

revoke all on public.profiles, public.player_saves, public.challenge_wallets,
  public.challenge_rooms, public.challenge_players from anon, authenticated;

grant select on public.profiles, public.player_saves to authenticated;
grant update (full_name, birth, sex, church, district, field, union_name) on public.profiles to authenticated;

drop policy if exists "perfil proprio: leitura" on public.profiles;
create policy "perfil proprio: leitura" on public.profiles
  for select to authenticated using (id = (select auth.uid()));

drop policy if exists "perfil proprio: edicao" on public.profiles;
create policy "perfil proprio: edicao" on public.profiles
  for update to authenticated using (id = (select auth.uid())) with check (id = (select auth.uid()));

drop policy if exists "progresso proprio: leitura" on public.player_saves;
create policy "progresso proprio: leitura" on public.player_saves
  for select to authenticated using (user_id = (select auth.uid()));

-- As tabelas de salas não têm políticas: só as funções abaixo as acessam,
-- para que as respostas corretas e os créditos nunca fiquem expostos.

-- ---------------------------------------------------------------- Contas

create or replace function private.create_profile(p_id uuid, p_meta jsonb)
returns void language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, username, full_name, birth, sex, church, district, field, union_name)
  values (
    p_id,
    coalesce(nullif(lower(trim(p_meta->>'username')), ''), 'jogador_' || substr(replace(p_id::text, '-', ''), 21, 12)),
    coalesce(nullif(left(trim(p_meta->>'full_name'), 24), ''), 'Jogador'),
    nullif(p_meta->>'birth', '')::date,
    coalesce(nullif(p_meta->>'sex', ''), 'male'),
    nullif(p_meta->>'church', ''),
    nullif(p_meta->>'district', ''),
    nullif(p_meta->>'field', ''),
    nullif(p_meta->>'union_name', '')
  )
  on conflict (id) do nothing;
end $$;

create or replace function private.handle_new_user()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  perform private.create_profile(new.id, coalesce(new.raw_user_meta_data, '{}'::jsonb));
  return new;
end $$;

drop trigger if exists meu_farol_new_user on auth.users;
create trigger meu_farol_new_user after insert on auth.users
  for each row execute function private.handle_new_user();

-- Usuários que já existiam no projeto também recebem um perfil.
select private.create_profile(u.id, '{}'::jsonb) from auth.users u
  where not exists (select 1 from public.profiles p where p.id = u.id);

create or replace function public.username_available(p_username text)
returns boolean language sql stable security definer set search_path = '' as $$
  select not exists (select 1 from public.profiles where username = lower(trim(p_username)));
$$;

-- ---------------------------------------------------------------- Progresso e ranking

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
  update public.profiles set score = greatest(coalesce(p_score, 0), 0) where id = v_user;
  return v_revision;
end $$;

create or replace function public.get_ranking()
returns table (username text, score integer, church text, district text, field text, union_name text, is_current boolean)
language sql stable security definer set search_path = '' as $$
  select p.username, p.score, p.church, p.district, p.field, p.union_name, p.id = auth.uid()
  from public.profiles p
  where auth.uid() is not null and coalesce(p.church, p.district, p.field, p.union_name) is not null
  order by p.score desc, p.username
  limit 500;
$$;

-- ---------------------------------------------------------------- Desafios

create or replace function private.now_ms()
returns bigint language sql volatile set search_path = '' as $$
  select floor(extract(epoch from clock_timestamp()) * 1000)::bigint;
$$;

create or replace function private.valid_text(p_value jsonb, p_max integer)
returns boolean language sql immutable set search_path = '' as $$
  select coalesce(jsonb_typeof(p_value) = 'string'
    and btrim(p_value #>> '{}', E' \t\r\n') <> ''
    and char_length(p_value #>> '{}') <= p_max, false);
$$;

create or replace function private.validate_questions(p_items jsonb, p_kind text)
returns jsonb language plpgsql set search_path = '' as $$
declare
  v_min integer := case when p_kind = 'section' then 5 else 1 end;
  v_max integer := case when p_kind = 'section' then 16 else 100 end;
  v_item jsonb;
  v_options jsonb;
  v_clean jsonb := '[]';
begin
  if coalesce(jsonb_typeof(p_items), '') <> 'array' then
    raise exception 'Informe de % a % perguntas.', v_min, v_max;
  end if;
  if jsonb_array_length(p_items) not between v_min and v_max then
    raise exception 'Informe de % a % perguntas.', v_min, v_max;
  end if;
  for v_item in select value from jsonb_array_elements(p_items) loop
    v_options := v_item->'options';
    if not private.valid_text(v_item->'text', 500)
       or coalesce(jsonb_typeof(v_options), '') <> 'array'
       or coalesce(jsonb_typeof(v_item->'correct'), '') <> 'number'
       or v_item->>'correct' !~ '^[0-3]$' then
      raise exception 'Preencha a pergunta, as quatro alternativas e a resposta correta.';
    end if;
    if jsonb_array_length(v_options) <> 4
       or exists (select 1 from jsonb_array_elements(v_options) o where not private.valid_text(o.value, 250)) then
      raise exception 'Preencha a pergunta, as quatro alternativas e a resposta correta.';
    end if;
    v_clean := v_clean || jsonb_build_object(
      'text', btrim(v_item->>'text', E' \t\r\n'),
      'options', (select jsonb_agg(btrim(o.value, E' \t\r\n') order by o.ordinality)
                  from jsonb_array_elements_text(v_options) with ordinality o),
      'correct', (v_item->>'correct')::integer
    );
  end loop;
  return v_clean;
end $$;

create or replace function private.phase(p_code text, p_now bigint)
returns jsonb language plpgsql set search_path = '' as $$
declare
  v_start bigint;
  v_count integer;
  v_players integer;
  v_answered integer;
  v_last bigint;
  v_announcement_end bigint;
  v_question_end bigint;
  v_answer_end bigint;
  v_reveal_end bigint;
  v_ranking_end bigint;
begin
  select started_at, jsonb_array_length(questions) into v_start, v_count
    from public.challenge_rooms where code = p_code;
  if v_start is null then
    return jsonb_build_object('name', 'waiting');
  end if;
  for i in 0 .. v_count - 1 loop
    v_announcement_end := v_start + 3000;
    v_question_end := v_announcement_end + 4000;
    select count(*), count(answers->(i::text)), max((answers->(i::text)->>'answeredAt')::bigint)
      into v_players, v_answered, v_last
      from public.challenge_players where code = p_code;
    v_answer_end := v_question_end + 15000;
    if v_players > 0 and v_answered = v_players then
      v_answer_end := least(v_answer_end, greatest(v_question_end, v_last));
    end if;
    v_reveal_end := v_answer_end + 2000;
    v_ranking_end := v_reveal_end + 3000;
    if p_now < v_announcement_end then
      return jsonb_build_object('name', 'announcement', 'index', i, 'startsAt', v_start, 'endsAt', v_announcement_end);
    elsif p_now < v_question_end then
      return jsonb_build_object('name', 'question', 'index', i, 'startsAt', v_announcement_end, 'endsAt', v_question_end);
    elsif p_now < v_answer_end then
      return jsonb_build_object('name', 'answer', 'index', i, 'startsAt', v_question_end, 'endsAt', v_answer_end);
    elsif p_now < v_reveal_end then
      return jsonb_build_object('name', 'reveal', 'index', i, 'startsAt', v_answer_end, 'endsAt', v_reveal_end);
    elsif p_now < v_ranking_end then
      return jsonb_build_object('name', 'ranking', 'index', i, 'startsAt', v_reveal_end, 'endsAt', v_ranking_end);
    end if;
    v_start := v_ranking_end;
  end loop;
  return jsonb_build_object('name', 'finished', 'finishedAt', v_start);
end $$;

create or replace function private.ranking(p_code text)
returns jsonb language sql stable set search_path = '' as $$
  select coalesce(jsonb_agg(
      jsonb_build_object('id', user_id, 'name', name, 'avatar', avatar, 'score', score, 'ready', ready)
      order by score desc, name collate "C"), '[]'::jsonb)
  from (
    select p.user_id, p.name, p.avatar, p.ready or p.user_id = r.host as ready,
      (select coalesce(sum((a.value->>'points')::integer), 0) from jsonb_each(p.answers) a) as score
    from public.challenge_players p
    join public.challenge_rooms r on r.code = p.code
    where p.code = p_code
  ) ranked;
$$;

-- Paga os prêmios uma única vez quando a partida termina.
create or replace function private.settle(p_code text, p_now bigint)
returns void language plpgsql set search_path = '' as $$
declare
  v_room public.challenge_rooms;
  v_places jsonb;
  v_total integer;
  v_shares integer[];
  v_awards jsonb := '{}';
  v_index integer := 0;
  v_end integer;
  v_numerator integer;
  v_remainder integer := 0;
  v_group integer;
  v_amount integer;
begin
  select * into v_room from public.challenge_rooms where code = p_code;
  if v_room.started_at is null or v_room.settled or private.phase(p_code, p_now)->>'name' <> 'finished' then
    return;
  end if;
  select * into v_room from public.challenge_rooms where code = p_code for update;
  if v_room.settled then
    return;
  end if;
  v_places := private.ranking(p_code);
  v_total := jsonb_array_length(v_places);
  v_shares := case when v_total <= 3 then array[100] else array[50, 35, 15] end;
  while v_index < v_total loop
    v_end := v_index + 1;
    while v_end < v_total and v_places->v_end->>'score' = v_places->v_index->>'score' loop
      v_end := v_end + 1;
    end loop;
    select v_room.fee * v_total * coalesce(sum(s), 0) + v_remainder into v_numerator
      from unnest(v_shares[v_index + 1 : v_end]) s;
    v_group := v_numerator / 100;
    v_remainder := v_numerator % 100;
    for j in v_index .. v_end - 1 loop
      v_amount := v_group / (v_end - v_index)
        + case when j - v_index < v_group % (v_end - v_index) then 1 else 0 end;
      v_awards := v_awards || jsonb_build_object(v_places->j->>'id', v_amount);
      update public.challenge_wallets set balance = balance + v_amount where user_id = (v_places->j->>'id')::uuid;
    end loop;
    v_index := v_end;
  end loop;
  update public.challenge_rooms set awards = v_awards, settled = true where code = p_code;
end $$;

create or replace function public.challenge(p_action text, p_input jsonb default '{}')
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_user uuid := auth.uid();
  v_username text;
  v_now bigint := private.now_ms();
  v_code text := upper(coalesce(p_input->>'code', ''));
  v_room public.challenge_rooms;
  v_player public.challenge_players;
  v_is_player boolean := false;
  v_balance integer;
  v_questions jsonb;
  v_avatar jsonb;
  v_fee numeric;
  v_level numeric;
  v_phase jsonb;
  v_index text;
  v_question jsonb;
  v_choice integer;
  v_pending record;
begin
  if v_user is null then
    raise exception 'Entre na sua conta para desafiar.';
  end if;
  select username into v_username from public.profiles where id = v_user;
  if v_username is null then
    raise exception 'Perfil não encontrado. Saia da conta e entre novamente.';
  end if;
  insert into public.challenge_wallets (user_id) values (v_user) on conflict (user_id) do nothing;

  for v_pending in
    select r.code from public.challenge_rooms r
    where r.started_at is not null and not r.settled and (r.code = v_code or r.host = v_user
      or exists (select 1 from public.challenge_players p where p.code = r.code and p.user_id = v_user))
    order by r.code
  loop
    perform private.settle(v_pending.code, v_now);
  end loop;

  if p_action = 'balance' then
    select balance into v_balance from public.challenge_wallets where user_id = v_user;
    return jsonb_build_object('balance', v_balance, 'protocol', 2);
  end if;

  if jsonb_typeof(p_input->'avatar') = 'object' and octet_length((p_input->'avatar')::text) <= 20000 then
    v_avatar := p_input->'avatar';
  end if;

  if p_action = 'create' then
    select balance into v_balance from public.challenge_wallets where user_id = v_user for update;
    if v_balance < 5000 then
      raise exception 'Créditos de teste insuficientes para criar a sala.';
    end if;
    if coalesce(jsonb_typeof(p_input->'fee'), '') <> 'number' then
      raise exception 'A taxa deve estar entre 0 e 100, com até duas casas decimais.';
    end if;
    v_fee := (p_input->>'fee')::numeric;
    if v_fee < 0 or v_fee > 100 or v_fee * 100 <> round(v_fee * 100) then
      raise exception 'A taxa deve estar entre 0 e 100, com até duas casas decimais.';
    end if;
    if coalesce(jsonb_typeof(p_input->'level'), '') <> 'number' then
      raise exception 'Nível inválido.';
    end if;
    v_level := (p_input->>'level')::numeric;
    if v_level <> trunc(v_level) or v_level not between 1 and 10 then
      raise exception 'Nível inválido.';
    end if;
    if coalesce(p_input->>'kind', '') not in ('custom', 'section') then
      raise exception 'Tipo de pergunta inválido.';
    end if;
    v_questions := private.validate_questions(p_input->'questions', p_input->>'kind');
    loop
      v_code := (100000 + floor(random() * 900000))::integer::text;
      insert into public.challenge_rooms (code, host, kind, fee, capacity, questions)
        values (v_code, v_user, p_input->>'kind', (v_fee * 100)::integer, v_level::integer * 10, v_questions)
        on conflict (code) do nothing;
      exit when found;
    end loop;
    if p_input->>'kind' = 'section' then
      insert into public.challenge_players (code, user_id, name, avatar, ready, last_seen)
        values (v_code, v_user, v_username, v_avatar, true, v_now);
    end if;
    update public.challenge_wallets set balance = balance - 5000 where user_id = v_user;
    select * into v_room from public.challenge_rooms where code = v_code;
  else
    if p_action = 'status' then
      select * into v_room from public.challenge_rooms where code = v_code;
    else
      select * into v_room from public.challenge_rooms where code = v_code for update;
    end if;
    if v_room.code is null then
      raise exception 'Sala não encontrada.';
    end if;
    select * into v_player from public.challenge_players where code = v_code and user_id = v_user;
    v_is_player := found;

    if p_action = 'join' then
      if v_room.cancelled then
        raise exception 'Esta sala foi cancelada.';
      end if;
      if v_room.started_at is not null and v_room.host <> v_user and not v_is_player then
        raise exception 'Esta partida já começou.';
      end if;
      if not v_is_player and not (v_room.host = v_user and v_room.kind = 'custom') then
        if (select count(*) from public.challenge_players where code = v_code) >= v_room.capacity then
          raise exception 'A sala está cheia.';
        end if;
        insert into public.challenge_players (code, user_id, name, avatar, ready, last_seen)
          values (v_code, v_user, v_username, v_avatar, v_room.host = v_user, v_now);
      end if;
    elsif p_action = 'ready' then
      if not v_is_player or v_room.started_at is not null then
        raise exception 'Não é possível confirmar presença agora.';
      end if;
      if v_room.host = v_user then
        raise exception 'O criador da sala já está confirmado.';
      end if;
      if (select balance from public.challenge_wallets where user_id = v_user) < v_room.fee then
        raise exception 'Créditos de teste insuficientes para a partida.';
      end if;
      update public.challenge_players set ready = true, last_seen = v_now where code = v_code and user_id = v_user;
    elsif p_action = 'remove' then
      if v_room.host <> v_user or v_room.started_at is not null then
        raise exception 'Somente o organizador pode retirar jogadores antes do início.';
      end if;
      delete from public.challenge_players
        where code = v_code and user_id::text = p_input->>'playerId' and user_id <> v_room.host;
      if not found then
        raise exception 'Jogador não encontrado.';
      end if;
    elsif p_action = 'leave' then
      if v_room.host = v_user then
        raise exception 'O criador da sala não pode sair como convidado.';
      end if;
      if v_room.started_at is not null then
        raise exception 'A partida já começou; não é possível sair agora.';
      end if;
      delete from public.challenge_players where code = v_code and user_id = v_user;
      if not found then
        raise exception 'Você não participa desta sala.';
      end if;
      return jsonb_build_object('left', true);
    elsif p_action = 'cancel' then
      if v_room.host <> v_user or v_room.started_at is not null then
        raise exception 'Somente o criador pode cancelar a sala antes do início.';
      end if;
      update public.challenge_rooms set cancelled = true where code = v_code;
      return jsonb_build_object('cancelled', true);
    elsif p_action = 'start' then
      if v_room.cancelled then
        raise exception 'Esta sala foi cancelada.';
      end if;
      if v_room.host <> v_user or v_room.started_at is not null then
        raise exception 'Somente o organizador pode iniciar a partida.';
      end if;
      if (select count(*) from public.challenge_players where code = v_code) < 2 then
        raise exception 'São necessários pelo menos dois jogadores.';
      end if;
      if exists (select 1 from public.challenge_players
                 where code = v_code and user_id <> v_room.host and (not ready or v_now - last_seen > 10000)) then
        raise exception 'Aguarde os demais jogadores presentes confirmarem.';
      end if;
      perform 1 from public.challenge_wallets w
        join public.challenge_players p on p.user_id = w.user_id and p.code = v_code
        order by w.user_id for update of w;
      if exists (select 1 from public.challenge_wallets w
                 join public.challenge_players p on p.user_id = w.user_id and p.code = v_code
                 where w.balance < v_room.fee) then
        raise exception 'Um jogador não tem créditos de teste suficientes.';
      end if;
      update public.challenge_wallets set balance = balance - v_room.fee
        where user_id in (select user_id from public.challenge_players where code = v_code);
      update public.challenge_rooms set started_at = v_now where code = v_code;
    elsif p_action = 'answer' then
      v_phase := private.phase(v_code, v_now);
      if not v_is_player or v_phase->>'name' <> 'answer'
         or coalesce(jsonb_typeof(p_input->'answer'), '') <> 'number'
         or p_input->>'answer' !~ '^[0-3]$' then
        raise exception 'Não é possível responder agora.';
      end if;
      v_index := v_phase->>'index';
      if v_player.answers ? v_index then
        raise exception 'Você já respondeu a esta pergunta.';
      end if;
      v_choice := (p_input->>'answer')::integer;
      update public.challenge_players set answers = answers || jsonb_build_object(v_index, jsonb_build_object(
          'choice', v_choice,
          'answeredAt', v_now,
          'points', case when v_choice = (v_room.questions->(v_index::integer)->>'correct')::integer
            then ceil(((v_phase->>'endsAt')::bigint - v_now) / 1000.0)::integer else 0 end
        ))
        where code = v_code and user_id = v_user;
    elsif p_action is distinct from 'status' then
      raise exception 'Operação de desafio inválida.';
    end if;

    select * into v_room from public.challenge_rooms where code = v_code;
    if v_room.cancelled and p_action = 'status' then
      return jsonb_build_object('cancelled', true);
    end if;
    if v_room.host <> v_user
       and not exists (select 1 from public.challenge_players where code = v_code and user_id = v_user) then
      raise exception 'Você não participa desta sala.';
    end if;
    update public.challenge_players set last_seen = v_now
      where code = v_code and user_id = v_user and v_now - last_seen > 2000;
  end if;

  select * into v_player from public.challenge_players where code = v_code and user_id = v_user;
  v_is_player := found;
  select balance into v_balance from public.challenge_wallets where user_id = v_user;
  v_phase := private.phase(v_code, v_now);
  v_index := v_phase->>'index';
  if v_index is not null then
    v_question := v_room.questions->(v_index::integer);
    v_question := jsonb_build_object(
        'text', v_question->'text',
        'options', case when v_phase->>'name' in ('answer', 'reveal') then v_question->'options' else '[]'::jsonb end
      ) || case when v_phase->>'name' = 'reveal'
        then jsonb_build_object('correct', v_question->'correct') else '{}'::jsonb end;
  end if;

  return jsonb_build_object(
    'code', v_room.code, 'host', v_room.host = v_user, 'hostId', v_room.host, 'player', v_is_player,
    'kind', v_room.kind, 'fee', v_room.fee, 'capacity', v_room.capacity,
    'count', jsonb_array_length(v_room.questions), 'balance', v_balance, 'phase', v_phase,
    'now', v_now, 'finishedAt', v_phase->'finishedAt', 'question', v_question,
    'answered', coalesce(v_player.answers ? v_index, false),
    'selected', v_player.answers->v_index->'choice',
    'players', private.ranking(v_code), 'awards', v_room.awards
  );
end $$;

-- ---------------------------------------------------------------- Execução das funções

revoke execute on all functions in schema private from public, anon, authenticated;
revoke execute on function public.username_available(text), public.save_progress(uuid, jsonb, bigint, integer),
  public.get_ranking(), public.challenge(text, jsonb) from public, anon, authenticated;
grant execute on function public.username_available(text) to anon, authenticated;
grant execute on function public.save_progress(uuid, jsonb, bigint, integer),
  public.get_ranking(), public.challenge(text, jsonb) to authenticated;

commit;

notify pgrst, 'reload schema';
