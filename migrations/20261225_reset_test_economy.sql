-- Executar apenas na implantação transacional gerada por scripts/build-economy-deployment.js.
begin;

create table if not exists private.migration_history (
  name text primary key,
  applied_at timestamptz not null default now()
);
revoke all on private.migration_history from public, anon, authenticated;

do $$
declare
  v_first_run boolean;
  v_save record;
  v_entry record;
  v_data jsonb;
  v_library jsonb;
  v_profile jsonb;
  v_trophies jsonb;
  v_levels jsonb;
  v_attempts jsonb;
  v_mode text;
  v_name text;
  v_wins_text text;
  v_wins integer;
  v_trophy_count integer;
begin
  insert into private.migration_history (name)
    values ('20261225_reset_test_economy')
    on conflict (name) do nothing
    returning true into v_first_run;

  if not coalesce(v_first_run, false) then
    return;
  end if;

  update public.challenge_rooms
    set cancelled = true, settled = true
    where not settled;
  update public.challenge_wallets set balance = 0;
  for v_save in select user_id, data from public.player_saves for update loop
    v_data := v_save.data - 'biblia_wallet';
    v_data := jsonb_set(v_data, '{biblia_economy_reset_v2}', to_jsonb('done'::text), true);
    if v_data ? 'biblia_unlocked_modes' then
      v_data := jsonb_set(v_data, '{biblia_unlocked_modes}', to_jsonb('["PENTATEUCH"]'::text));
    end if;
    for v_entry in select key, value from jsonb_each_text(v_data)
      where starts_with(key, 'biblia_attempts_') and right(key, 8) = '_library'
    loop
      v_library := v_entry.value::jsonb;
      if jsonb_typeof(v_library) is distinct from 'object' then
        raise exception 'Biblioteca inválida para o usuário %.', v_save.user_id;
      end if;
      v_trophies := coalesce(nullif(v_library->'trophies', 'null'::jsonb), '{}'::jsonb);
      if jsonb_typeof(v_trophies) is distinct from 'object' or
        (v_library ? 'sectionWins' and jsonb_typeof(v_library->'sectionWins') is distinct from 'object') then
        raise exception 'Troféus inválidos para o usuário %.', v_save.user_id;
      end if;
      v_attempts := '[]'::jsonb;
      if not (v_library ? 'sectionWins') and v_save.data ? left(v_entry.key, length(v_entry.key) - 8) then
        v_attempts := (v_save.data->>left(v_entry.key, length(v_entry.key) - 8))::jsonb;
        if jsonb_typeof(v_attempts) is distinct from 'array' then
          raise exception 'Histórico inválido para o usuário %.', v_save.user_id;
        end if;
      end if;
      foreach v_mode in array array['PENTATEUCH','HISTORY','POETRY','MAJOR','MINOR','GOSPEL_ACTS','PAULINE','GENERAL','REVELATION','AT','NT','ALL'] loop
        v_levels := coalesce(nullif(v_trophies->v_mode, 'null'::jsonb), '[]'::jsonb);
        if jsonb_typeof(v_levels) is distinct from 'array' then
          raise exception 'Troféus inválidos para o usuário %.', v_save.user_id;
        end if;
        if v_library ? 'sectionWins' then
          v_wins_text := coalesce(v_library->'sectionWins'->>v_mode, '0');
          if v_wins_text !~ '^[0-9]+$' or length(v_wins_text) > 9 then
            raise exception 'Vitórias inválidas para o usuário %.', v_save.user_id;
          end if;
          v_wins := v_wins_text::integer;
        else
          v_name := case v_mode
            when 'PENTATEUCH' then 'Pentateuco' when 'HISTORY' then 'Livros Históricos'
            when 'POETRY' then 'Livros Poéticos' when 'MAJOR' then 'Profetas Maiores'
            when 'MINOR' then 'Profetas Menores' when 'GOSPEL_ACTS' then 'Evangelhos e Atos'
            when 'PAULINE' then 'Cartas Paulinas' when 'GENERAL' then 'Cartas Gerais'
            when 'REVELATION' then 'Apocalipse' when 'AT' then 'Antigo Testamento'
            when 'NT' then 'Novo Testamento' else 'Bíblia Toda' end;
          select count(*) into v_wins from jsonb_array_elements(v_attempts) a
            where a.value->>'reason' = 'WIN' and a.value->'practice' = 'false'::jsonb
              and a.value->'questions' = '16'::jsonb and a.value->>'modeName' = v_name;
          select count(distinct value) into v_trophy_count from jsonb_array_elements_text(v_levels)
            where value in ('Fácil', 'Moderado', 'Difícil', 'Salomão');
          v_wins := greatest(v_wins, v_trophy_count);
        end if;
        if v_wins > 0 or jsonb_array_length(v_levels) > 0 then
          insert into private.trophy_progress (user_id, mode, wins, legacy_levels)
            values (v_save.user_id, v_mode, v_wins, v_levels)
            on conflict (user_id, mode) do update set
              wins = greatest(private.trophy_progress.wins, excluded.wins),
              legacy_levels = coalesce((select jsonb_agg(distinct level.value)
                from jsonb_array_elements(private.trophy_progress.legacy_levels || excluded.legacy_levels) level), '[]'::jsonb);
        end if;
      end loop;
      if v_library ? 'books' then
        v_data := jsonb_set(v_data, array[v_entry.key], to_jsonb((v_library - 'books')::text));
      end if;
    end loop;
    if v_data->>'biblia_profile_configured' = 'true' then
      v_profile := coalesce(v_data->>'biblia_profile',
        '{"sex":"male","skin":"#D98A6A","hairStyle":"bagunçado","eyeColor":"#5B3A29","hairColor":"#A44A32","outfit":"laranja","emotion":"neutral"}')::jsonb;
      if jsonb_typeof(v_profile) is distinct from 'object' or coalesce(v_profile->>'sex', '') not in ('male', 'female') or
        (v_profile ? 'svgParts' and jsonb_typeof(v_profile->'svgParts') is distinct from 'object') then
        raise exception 'Perfil inválido para o usuário %.', v_save.user_id;
      end if;
      v_profile := jsonb_set(
        v_profile - 'svgParts',
        '{character}',
        private.character_profile_options(v_profile, v_profile->>'sex'),
        true
      );
      v_data := jsonb_set(v_data, '{biblia_profile}', to_jsonb(v_profile::text), true);
      insert into private.character_profiles (user_id, profile, revision) values (v_save.user_id, v_profile, 1)
        on conflict (user_id) do nothing;
    end if;
    update public.player_saves set data = v_data, revision = revision + 1, updated_at = now()
      where user_id = v_save.user_id;
  end loop;
  perform 1 from private.talent_wallets order by user_id for update;
  insert into private.talent_transactions (user_id, operation_id, amount, reason, balance_after)
    select user_id, gen_random_uuid(), -balance, 'reset economia', 0
    from private.talent_wallets where balance > 0;
  update private.talent_wallets set balance = 0;
  delete from private.purchased_books;
  delete from private.purchased_sections;
  delete from private.purchase_requests;
  delete from private.master_logins;
  delete from private.character_requests;
  delete from private.quiz_sessions;
  delete from private.cancelled_challenge_requests;
end $$;

alter table public.challenge_wallets alter column balance set default 0;

commit;
