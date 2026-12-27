begin;

create table if not exists private.character_catalog (
  id text primary key,
  kind text not null check (kind in ('outfit', 'hair', 'skin', 'hair-color')),
  gender text check (gender in ('masculino', 'feminino')),
  category text,
  price bigint not null default 0 check (price >= 0),
  active boolean not null default true,
  is_default boolean not null default false,
  shirt_colors jsonb not null default '[]'::jsonb check (jsonb_typeof(shirt_colors) = 'array'),
  default_shirt_color text,
  check ((kind = 'outfit' and gender is not null and category is not null) or
         (kind = 'hair' and gender is not null and category is null) or
         (kind in ('skin', 'hair-color') and gender is null and category is null))
);

create table if not exists private.purchased_character_outfits (
  user_id uuid not null references auth.users (id) on delete cascade,
  outfit_id text not null references private.character_catalog (id),
  primary key (user_id, outfit_id)
);

revoke all on private.character_catalog, private.purchased_character_outfits from public, anon, authenticated;

create or replace function private.sync_character_challenge_avatar()
returns trigger language plpgsql set search_path = '' as $$
declare
  v_profile jsonb;
begin
  select profile into v_profile from private.character_profiles where user_id = new.user_id;
  if found then
    new.avatar := jsonb_strip_nulls(jsonb_build_object(
      'sex', v_profile->'sex', 'character', v_profile->'character'
    ));
  end if;
  return new;
end $$;

drop trigger if exists sync_character_challenge_avatar on public.challenge_players;
create trigger sync_character_challenge_avatar before insert on public.challenge_players
  for each row execute function private.sync_character_challenge_avatar();

-- BEGIN GENERATED CHARACTER CATALOG
insert into private.character_catalog (id, kind, gender, category, price, is_default, shirt_colors, default_shirt_color) values ('masc-conjunto-01', 'outfit', 'masculino', 'estilo-geral', 0, true, '[]'::jsonb, null) on conflict (id) do update set kind = excluded.kind, gender = excluded.gender, category = excluded.category, price = excluded.price, active = true, is_default = excluded.is_default, shirt_colors = excluded.shirt_colors, default_shirt_color = excluded.default_shirt_color;
insert into private.character_catalog (id, kind, gender, category, price, is_default, shirt_colors, default_shirt_color) values ('masc-conjunto-02', 'outfit', 'masculino', 'estilo-geral', 0, false, '[]'::jsonb, null) on conflict (id) do update set kind = excluded.kind, gender = excluded.gender, category = excluded.category, price = excluded.price, active = true, is_default = excluded.is_default, shirt_colors = excluded.shirt_colors, default_shirt_color = excluded.default_shirt_color;
insert into private.character_catalog (id, kind, gender, category, price, is_default, shirt_colors, default_shirt_color) values ('masc-conjunto-03', 'outfit', 'masculino', 'estilo-geral', 0, false, '[]'::jsonb, null) on conflict (id) do update set kind = excluded.kind, gender = excluded.gender, category = excluded.category, price = excluded.price, active = true, is_default = excluded.is_default, shirt_colors = excluded.shirt_colors, default_shirt_color = excluded.default_shirt_color;
insert into private.character_catalog (id, kind, gender, category, price, is_default, shirt_colors, default_shirt_color) values ('masc-conjunto-04', 'outfit', 'masculino', 'estilo-geral', 0, false, '[]'::jsonb, null) on conflict (id) do update set kind = excluded.kind, gender = excluded.gender, category = excluded.category, price = excluded.price, active = true, is_default = excluded.is_default, shirt_colors = excluded.shirt_colors, default_shirt_color = excluded.default_shirt_color;
insert into private.character_catalog (id, kind, gender, category, price, is_default, shirt_colors, default_shirt_color) values ('masc-conjunto-05', 'outfit', 'masculino', 'estilo-geral', 0, false, '[]'::jsonb, null) on conflict (id) do update set kind = excluded.kind, gender = excluded.gender, category = excluded.category, price = excluded.price, active = true, is_default = excluded.is_default, shirt_colors = excluded.shirt_colors, default_shirt_color = excluded.default_shirt_color;
insert into private.character_catalog (id, kind, gender, category, price, is_default, shirt_colors, default_shirt_color) values ('masc-conjunto-06', 'outfit', 'masculino', 'estilo-geral', 0, false, '[]'::jsonb, null) on conflict (id) do update set kind = excluded.kind, gender = excluded.gender, category = excluded.category, price = excluded.price, active = true, is_default = excluded.is_default, shirt_colors = excluded.shirt_colors, default_shirt_color = excluded.default_shirt_color;
insert into private.character_catalog (id, kind, gender, category, price, is_default, shirt_colors, default_shirt_color) values ('masc-conjunto-07', 'outfit', 'masculino', 'estilo-geral', 0, false, '[]'::jsonb, null) on conflict (id) do update set kind = excluded.kind, gender = excluded.gender, category = excluded.category, price = excluded.price, active = true, is_default = excluded.is_default, shirt_colors = excluded.shirt_colors, default_shirt_color = excluded.default_shirt_color;
insert into private.character_catalog (id, kind, gender, category, price, is_default, shirt_colors, default_shirt_color) values ('masc-conjunto-08', 'outfit', 'masculino', 'estilo-geral', 0, false, '[]'::jsonb, null) on conflict (id) do update set kind = excluded.kind, gender = excluded.gender, category = excluded.category, price = excluded.price, active = true, is_default = excluded.is_default, shirt_colors = excluded.shirt_colors, default_shirt_color = excluded.default_shirt_color;
insert into private.character_catalog (id, kind, gender, category, price, is_default, shirt_colors, default_shirt_color) values ('masc-conjunto-09', 'outfit', 'masculino', 'estilo-geral', 0, false, '[]'::jsonb, null) on conflict (id) do update set kind = excluded.kind, gender = excluded.gender, category = excluded.category, price = excluded.price, active = true, is_default = excluded.is_default, shirt_colors = excluded.shirt_colors, default_shirt_color = excluded.default_shirt_color;
insert into private.character_catalog (id, kind, gender, category, price, is_default, shirt_colors, default_shirt_color) values ('masc-conjunto-10', 'outfit', 'masculino', 'estilo-geral', 0, false, '[]'::jsonb, null) on conflict (id) do update set kind = excluded.kind, gender = excluded.gender, category = excluded.category, price = excluded.price, active = true, is_default = excluded.is_default, shirt_colors = excluded.shirt_colors, default_shirt_color = excluded.default_shirt_color;
insert into private.character_catalog (id, kind, gender, category, price, is_default, shirt_colors, default_shirt_color) values ('fem-conjunto-01', 'outfit', 'feminino', 'estilo-geral', 0, true, '[]'::jsonb, null) on conflict (id) do update set kind = excluded.kind, gender = excluded.gender, category = excluded.category, price = excluded.price, active = true, is_default = excluded.is_default, shirt_colors = excluded.shirt_colors, default_shirt_color = excluded.default_shirt_color;
insert into private.character_catalog (id, kind, gender, category, price, is_default, shirt_colors, default_shirt_color) values ('fem-conjunto-02', 'outfit', 'feminino', 'estilo-geral', 0, false, '[]'::jsonb, null) on conflict (id) do update set kind = excluded.kind, gender = excluded.gender, category = excluded.category, price = excluded.price, active = true, is_default = excluded.is_default, shirt_colors = excluded.shirt_colors, default_shirt_color = excluded.default_shirt_color;
insert into private.character_catalog (id, kind, gender, category, price, is_default, shirt_colors, default_shirt_color) values ('fem-conjunto-03', 'outfit', 'feminino', 'estilo-geral', 0, false, '[]'::jsonb, null) on conflict (id) do update set kind = excluded.kind, gender = excluded.gender, category = excluded.category, price = excluded.price, active = true, is_default = excluded.is_default, shirt_colors = excluded.shirt_colors, default_shirt_color = excluded.default_shirt_color;
insert into private.character_catalog (id, kind, gender, category, price, is_default, shirt_colors, default_shirt_color) values ('fem-conjunto-04', 'outfit', 'feminino', 'estilo-geral', 0, false, '[]'::jsonb, null) on conflict (id) do update set kind = excluded.kind, gender = excluded.gender, category = excluded.category, price = excluded.price, active = true, is_default = excluded.is_default, shirt_colors = excluded.shirt_colors, default_shirt_color = excluded.default_shirt_color;
insert into private.character_catalog (id, kind, gender, category, price, is_default, shirt_colors, default_shirt_color) values ('fem-conjunto-05', 'outfit', 'feminino', 'estilo-geral', 0, false, '[]'::jsonb, null) on conflict (id) do update set kind = excluded.kind, gender = excluded.gender, category = excluded.category, price = excluded.price, active = true, is_default = excluded.is_default, shirt_colors = excluded.shirt_colors, default_shirt_color = excluded.default_shirt_color;
insert into private.character_catalog (id, kind, gender, category, price, is_default, shirt_colors, default_shirt_color) values ('fem-conjunto-06', 'outfit', 'feminino', 'estilo-geral', 0, false, '[]'::jsonb, null) on conflict (id) do update set kind = excluded.kind, gender = excluded.gender, category = excluded.category, price = excluded.price, active = true, is_default = excluded.is_default, shirt_colors = excluded.shirt_colors, default_shirt_color = excluded.default_shirt_color;
insert into private.character_catalog (id, kind, gender, category, price, is_default, shirt_colors, default_shirt_color) values ('fem-conjunto-07', 'outfit', 'feminino', 'estilo-geral', 0, false, '[]'::jsonb, null) on conflict (id) do update set kind = excluded.kind, gender = excluded.gender, category = excluded.category, price = excluded.price, active = true, is_default = excluded.is_default, shirt_colors = excluded.shirt_colors, default_shirt_color = excluded.default_shirt_color;
insert into private.character_catalog (id, kind, gender, category, price, is_default, shirt_colors, default_shirt_color) values ('fem-conjunto-08', 'outfit', 'feminino', 'estilo-geral', 0, false, '[]'::jsonb, null) on conflict (id) do update set kind = excluded.kind, gender = excluded.gender, category = excluded.category, price = excluded.price, active = true, is_default = excluded.is_default, shirt_colors = excluded.shirt_colors, default_shirt_color = excluded.default_shirt_color;
insert into private.character_catalog (id, kind, gender, category, price, is_default, shirt_colors, default_shirt_color) values ('fem-conjunto-09', 'outfit', 'feminino', 'estilo-geral', 0, false, '[]'::jsonb, null) on conflict (id) do update set kind = excluded.kind, gender = excluded.gender, category = excluded.category, price = excluded.price, active = true, is_default = excluded.is_default, shirt_colors = excluded.shirt_colors, default_shirt_color = excluded.default_shirt_color;
insert into private.character_catalog (id, kind, gender, category, price, is_default, shirt_colors, default_shirt_color) values ('fem-conjunto-10', 'outfit', 'feminino', 'estilo-geral', 0, false, '[]'::jsonb, null) on conflict (id) do update set kind = excluded.kind, gender = excluded.gender, category = excluded.category, price = excluded.price, active = true, is_default = excluded.is_default, shirt_colors = excluded.shirt_colors, default_shirt_color = excluded.default_shirt_color;
insert into private.character_catalog (id, kind, gender, category, price, is_default, shirt_colors, default_shirt_color) values ('masc-biblico-01', 'outfit', 'masculino', 'tempos-biblicos', 15000, false, '[]'::jsonb, null) on conflict (id) do update set kind = excluded.kind, gender = excluded.gender, category = excluded.category, price = excluded.price, active = true, is_default = excluded.is_default, shirt_colors = excluded.shirt_colors, default_shirt_color = excluded.default_shirt_color;
insert into private.character_catalog (id, kind, gender, category, price, is_default, shirt_colors, default_shirt_color) values ('masc-biblico-02', 'outfit', 'masculino', 'tempos-biblicos', 15000, false, '[]'::jsonb, null) on conflict (id) do update set kind = excluded.kind, gender = excluded.gender, category = excluded.category, price = excluded.price, active = true, is_default = excluded.is_default, shirt_colors = excluded.shirt_colors, default_shirt_color = excluded.default_shirt_color;
insert into private.character_catalog (id, kind, gender, category, price, is_default, shirt_colors, default_shirt_color) values ('masc-biblico-03', 'outfit', 'masculino', 'tempos-biblicos', 15000, false, '[]'::jsonb, null) on conflict (id) do update set kind = excluded.kind, gender = excluded.gender, category = excluded.category, price = excluded.price, active = true, is_default = excluded.is_default, shirt_colors = excluded.shirt_colors, default_shirt_color = excluded.default_shirt_color;
insert into private.character_catalog (id, kind, gender, category, price, is_default, shirt_colors, default_shirt_color) values ('masc-biblico-04', 'outfit', 'masculino', 'tempos-biblicos', 15000, false, '[]'::jsonb, null) on conflict (id) do update set kind = excluded.kind, gender = excluded.gender, category = excluded.category, price = excluded.price, active = true, is_default = excluded.is_default, shirt_colors = excluded.shirt_colors, default_shirt_color = excluded.default_shirt_color;
insert into private.character_catalog (id, kind, gender, category, price, is_default, shirt_colors, default_shirt_color) values ('masc-biblico-05', 'outfit', 'masculino', 'tempos-biblicos', 15000, false, '[]'::jsonb, null) on conflict (id) do update set kind = excluded.kind, gender = excluded.gender, category = excluded.category, price = excluded.price, active = true, is_default = excluded.is_default, shirt_colors = excluded.shirt_colors, default_shirt_color = excluded.default_shirt_color;
insert into private.character_catalog (id, kind, gender, category, price, is_default, shirt_colors, default_shirt_color) values ('masc-biblico-06', 'outfit', 'masculino', 'tempos-biblicos', 15000, false, '[]'::jsonb, null) on conflict (id) do update set kind = excluded.kind, gender = excluded.gender, category = excluded.category, price = excluded.price, active = true, is_default = excluded.is_default, shirt_colors = excluded.shirt_colors, default_shirt_color = excluded.default_shirt_color;
insert into private.character_catalog (id, kind, gender, category, price, is_default, shirt_colors, default_shirt_color) values ('masc-biblico-07', 'outfit', 'masculino', 'tempos-biblicos', 15000, false, '[]'::jsonb, null) on conflict (id) do update set kind = excluded.kind, gender = excluded.gender, category = excluded.category, price = excluded.price, active = true, is_default = excluded.is_default, shirt_colors = excluded.shirt_colors, default_shirt_color = excluded.default_shirt_color;
insert into private.character_catalog (id, kind, gender, category, price, is_default, shirt_colors, default_shirt_color) values ('masc-biblico-08', 'outfit', 'masculino', 'tempos-biblicos', 15000, false, '[]'::jsonb, null) on conflict (id) do update set kind = excluded.kind, gender = excluded.gender, category = excluded.category, price = excluded.price, active = true, is_default = excluded.is_default, shirt_colors = excluded.shirt_colors, default_shirt_color = excluded.default_shirt_color;
insert into private.character_catalog (id, kind, gender, category, price, is_default, shirt_colors, default_shirt_color) values ('masc-biblico-09', 'outfit', 'masculino', 'tempos-biblicos', 15000, false, '[]'::jsonb, null) on conflict (id) do update set kind = excluded.kind, gender = excluded.gender, category = excluded.category, price = excluded.price, active = true, is_default = excluded.is_default, shirt_colors = excluded.shirt_colors, default_shirt_color = excluded.default_shirt_color;
insert into private.character_catalog (id, kind, gender, category, price, is_default, shirt_colors, default_shirt_color) values ('masc-biblico-10', 'outfit', 'masculino', 'tempos-biblicos', 15000, false, '[]'::jsonb, null) on conflict (id) do update set kind = excluded.kind, gender = excluded.gender, category = excluded.category, price = excluded.price, active = true, is_default = excluded.is_default, shirt_colors = excluded.shirt_colors, default_shirt_color = excluded.default_shirt_color;
insert into private.character_catalog (id, kind, gender, category, price, is_default, shirt_colors, default_shirt_color) values ('fem-biblico-01', 'outfit', 'feminino', 'tempos-biblicos', 15000, false, '[]'::jsonb, null) on conflict (id) do update set kind = excluded.kind, gender = excluded.gender, category = excluded.category, price = excluded.price, active = true, is_default = excluded.is_default, shirt_colors = excluded.shirt_colors, default_shirt_color = excluded.default_shirt_color;
insert into private.character_catalog (id, kind, gender, category, price, is_default, shirt_colors, default_shirt_color) values ('fem-biblico-02', 'outfit', 'feminino', 'tempos-biblicos', 15000, false, '[]'::jsonb, null) on conflict (id) do update set kind = excluded.kind, gender = excluded.gender, category = excluded.category, price = excluded.price, active = true, is_default = excluded.is_default, shirt_colors = excluded.shirt_colors, default_shirt_color = excluded.default_shirt_color;
insert into private.character_catalog (id, kind, gender, category, price, is_default, shirt_colors, default_shirt_color) values ('fem-biblico-03', 'outfit', 'feminino', 'tempos-biblicos', 15000, false, '[]'::jsonb, null) on conflict (id) do update set kind = excluded.kind, gender = excluded.gender, category = excluded.category, price = excluded.price, active = true, is_default = excluded.is_default, shirt_colors = excluded.shirt_colors, default_shirt_color = excluded.default_shirt_color;
insert into private.character_catalog (id, kind, gender, category, price, is_default, shirt_colors, default_shirt_color) values ('fem-biblico-04', 'outfit', 'feminino', 'tempos-biblicos', 15000, false, '[]'::jsonb, null) on conflict (id) do update set kind = excluded.kind, gender = excluded.gender, category = excluded.category, price = excluded.price, active = true, is_default = excluded.is_default, shirt_colors = excluded.shirt_colors, default_shirt_color = excluded.default_shirt_color;
insert into private.character_catalog (id, kind, gender, category, price, is_default, shirt_colors, default_shirt_color) values ('fem-biblico-05', 'outfit', 'feminino', 'tempos-biblicos', 15000, false, '[]'::jsonb, null) on conflict (id) do update set kind = excluded.kind, gender = excluded.gender, category = excluded.category, price = excluded.price, active = true, is_default = excluded.is_default, shirt_colors = excluded.shirt_colors, default_shirt_color = excluded.default_shirt_color;
insert into private.character_catalog (id, kind, gender, category, price, is_default, shirt_colors, default_shirt_color) values ('fem-biblico-06', 'outfit', 'feminino', 'tempos-biblicos', 15000, false, '[]'::jsonb, null) on conflict (id) do update set kind = excluded.kind, gender = excluded.gender, category = excluded.category, price = excluded.price, active = true, is_default = excluded.is_default, shirt_colors = excluded.shirt_colors, default_shirt_color = excluded.default_shirt_color;
insert into private.character_catalog (id, kind, gender, category, price, is_default, shirt_colors, default_shirt_color) values ('fem-biblico-07', 'outfit', 'feminino', 'tempos-biblicos', 15000, false, '[]'::jsonb, null) on conflict (id) do update set kind = excluded.kind, gender = excluded.gender, category = excluded.category, price = excluded.price, active = true, is_default = excluded.is_default, shirt_colors = excluded.shirt_colors, default_shirt_color = excluded.default_shirt_color;
insert into private.character_catalog (id, kind, gender, category, price, is_default, shirt_colors, default_shirt_color) values ('fem-biblico-08', 'outfit', 'feminino', 'tempos-biblicos', 15000, false, '[]'::jsonb, null) on conflict (id) do update set kind = excluded.kind, gender = excluded.gender, category = excluded.category, price = excluded.price, active = true, is_default = excluded.is_default, shirt_colors = excluded.shirt_colors, default_shirt_color = excluded.default_shirt_color;
insert into private.character_catalog (id, kind, gender, category, price, is_default, shirt_colors, default_shirt_color) values ('fem-biblico-09', 'outfit', 'feminino', 'tempos-biblicos', 15000, false, '[]'::jsonb, null) on conflict (id) do update set kind = excluded.kind, gender = excluded.gender, category = excluded.category, price = excluded.price, active = true, is_default = excluded.is_default, shirt_colors = excluded.shirt_colors, default_shirt_color = excluded.default_shirt_color;
insert into private.character_catalog (id, kind, gender, category, price, is_default, shirt_colors, default_shirt_color) values ('fem-biblico-10', 'outfit', 'feminino', 'tempos-biblicos', 15000, false, '[]'::jsonb, null) on conflict (id) do update set kind = excluded.kind, gender = excluded.gender, category = excluded.category, price = excluded.price, active = true, is_default = excluded.is_default, shirt_colors = excluded.shirt_colors, default_shirt_color = excluded.default_shirt_color;
insert into private.character_catalog (id, kind, gender, category, price, is_default, shirt_colors, default_shirt_color) values ('masc-soldado-01', 'outfit', 'masculino', 'soldados', 20000, false, '[]'::jsonb, null) on conflict (id) do update set kind = excluded.kind, gender = excluded.gender, category = excluded.category, price = excluded.price, active = true, is_default = excluded.is_default, shirt_colors = excluded.shirt_colors, default_shirt_color = excluded.default_shirt_color;
insert into private.character_catalog (id, kind, gender, category, price, is_default, shirt_colors, default_shirt_color) values ('fem-soldado-01', 'outfit', 'feminino', 'soldados', 20000, false, '[]'::jsonb, null) on conflict (id) do update set kind = excluded.kind, gender = excluded.gender, category = excluded.category, price = excluded.price, active = true, is_default = excluded.is_default, shirt_colors = excluded.shirt_colors, default_shirt_color = excluded.default_shirt_color;
insert into private.character_catalog (id, kind, gender, category, price, is_default, shirt_colors, default_shirt_color) values ('masc-soldado-02', 'outfit', 'masculino', 'soldados', 20000, false, '[]'::jsonb, null) on conflict (id) do update set kind = excluded.kind, gender = excluded.gender, category = excluded.category, price = excluded.price, active = true, is_default = excluded.is_default, shirt_colors = excluded.shirt_colors, default_shirt_color = excluded.default_shirt_color;
insert into private.character_catalog (id, kind, gender, category, price, is_default, shirt_colors, default_shirt_color) values ('fem-soldado-02', 'outfit', 'feminino', 'soldados', 20000, false, '[]'::jsonb, null) on conflict (id) do update set kind = excluded.kind, gender = excluded.gender, category = excluded.category, price = excluded.price, active = true, is_default = excluded.is_default, shirt_colors = excluded.shirt_colors, default_shirt_color = excluded.default_shirt_color;
insert into private.character_catalog (id, kind, gender, category, price, is_default, shirt_colors, default_shirt_color) values ('masc-soldado-03', 'outfit', 'masculino', 'soldados', 20000, false, '[]'::jsonb, null) on conflict (id) do update set kind = excluded.kind, gender = excluded.gender, category = excluded.category, price = excluded.price, active = true, is_default = excluded.is_default, shirt_colors = excluded.shirt_colors, default_shirt_color = excluded.default_shirt_color;
insert into private.character_catalog (id, kind, gender, category, price, is_default, shirt_colors, default_shirt_color) values ('fem-soldado-03', 'outfit', 'feminino', 'soldados', 20000, false, '[]'::jsonb, null) on conflict (id) do update set kind = excluded.kind, gender = excluded.gender, category = excluded.category, price = excluded.price, active = true, is_default = excluded.is_default, shirt_colors = excluded.shirt_colors, default_shirt_color = excluded.default_shirt_color;
insert into private.character_catalog (id, kind, gender, category, price, is_default, shirt_colors, default_shirt_color) values ('masc-soldado-04', 'outfit', 'masculino', 'soldados', 20000, false, '[]'::jsonb, null) on conflict (id) do update set kind = excluded.kind, gender = excluded.gender, category = excluded.category, price = excluded.price, active = true, is_default = excluded.is_default, shirt_colors = excluded.shirt_colors, default_shirt_color = excluded.default_shirt_color;
insert into private.character_catalog (id, kind, gender, category, price, is_default, shirt_colors, default_shirt_color) values ('fem-soldado-04', 'outfit', 'feminino', 'soldados', 20000, false, '[]'::jsonb, null) on conflict (id) do update set kind = excluded.kind, gender = excluded.gender, category = excluded.category, price = excluded.price, active = true, is_default = excluded.is_default, shirt_colors = excluded.shirt_colors, default_shirt_color = excluded.default_shirt_color;
insert into private.character_catalog (id, kind, gender, category, price, is_default, shirt_colors, default_shirt_color) values ('masc-soldado-05', 'outfit', 'masculino', 'soldados', 20000, false, '[]'::jsonb, null) on conflict (id) do update set kind = excluded.kind, gender = excluded.gender, category = excluded.category, price = excluded.price, active = true, is_default = excluded.is_default, shirt_colors = excluded.shirt_colors, default_shirt_color = excluded.default_shirt_color;
insert into private.character_catalog (id, kind, gender, category, price, is_default, shirt_colors, default_shirt_color) values ('fem-soldado-05', 'outfit', 'feminino', 'soldados', 20000, false, '[]'::jsonb, null) on conflict (id) do update set kind = excluded.kind, gender = excluded.gender, category = excluded.category, price = excluded.price, active = true, is_default = excluded.is_default, shirt_colors = excluded.shirt_colors, default_shirt_color = excluded.default_shirt_color;
insert into private.character_catalog (id, kind, gender, category, price, is_default, shirt_colors, default_shirt_color) values ('masc-esporte-01', 'outfit', 'masculino', 'esportes', 15000, false, '[]'::jsonb, null) on conflict (id) do update set kind = excluded.kind, gender = excluded.gender, category = excluded.category, price = excluded.price, active = true, is_default = excluded.is_default, shirt_colors = excluded.shirt_colors, default_shirt_color = excluded.default_shirt_color;
insert into private.character_catalog (id, kind, gender, category, price, is_default, shirt_colors, default_shirt_color) values ('masc-esporte-02', 'outfit', 'masculino', 'esportes', 15000, false, '[]'::jsonb, null) on conflict (id) do update set kind = excluded.kind, gender = excluded.gender, category = excluded.category, price = excluded.price, active = true, is_default = excluded.is_default, shirt_colors = excluded.shirt_colors, default_shirt_color = excluded.default_shirt_color;
insert into private.character_catalog (id, kind, gender, category, price, is_default, shirt_colors, default_shirt_color) values ('masc-esporte-03', 'outfit', 'masculino', 'esportes', 15000, false, '[]'::jsonb, null) on conflict (id) do update set kind = excluded.kind, gender = excluded.gender, category = excluded.category, price = excluded.price, active = true, is_default = excluded.is_default, shirt_colors = excluded.shirt_colors, default_shirt_color = excluded.default_shirt_color;
insert into private.character_catalog (id, kind, gender, category, price, is_default, shirt_colors, default_shirt_color) values ('masc-esporte-04', 'outfit', 'masculino', 'esportes', 15000, false, '[]'::jsonb, null) on conflict (id) do update set kind = excluded.kind, gender = excluded.gender, category = excluded.category, price = excluded.price, active = true, is_default = excluded.is_default, shirt_colors = excluded.shirt_colors, default_shirt_color = excluded.default_shirt_color;
insert into private.character_catalog (id, kind, gender, category, price, is_default, shirt_colors, default_shirt_color) values ('masc-esporte-05', 'outfit', 'masculino', 'esportes', 15000, false, '[]'::jsonb, null) on conflict (id) do update set kind = excluded.kind, gender = excluded.gender, category = excluded.category, price = excluded.price, active = true, is_default = excluded.is_default, shirt_colors = excluded.shirt_colors, default_shirt_color = excluded.default_shirt_color;
insert into private.character_catalog (id, kind, gender, category, price, is_default, shirt_colors, default_shirt_color) values ('masc-esporte-06', 'outfit', 'masculino', 'esportes', 15000, false, '[]'::jsonb, null) on conflict (id) do update set kind = excluded.kind, gender = excluded.gender, category = excluded.category, price = excluded.price, active = true, is_default = excluded.is_default, shirt_colors = excluded.shirt_colors, default_shirt_color = excluded.default_shirt_color;
insert into private.character_catalog (id, kind, gender, category, price, is_default, shirt_colors, default_shirt_color) values ('masc-esporte-07', 'outfit', 'masculino', 'esportes', 15000, false, '[]'::jsonb, null) on conflict (id) do update set kind = excluded.kind, gender = excluded.gender, category = excluded.category, price = excluded.price, active = true, is_default = excluded.is_default, shirt_colors = excluded.shirt_colors, default_shirt_color = excluded.default_shirt_color;
insert into private.character_catalog (id, kind, gender, category, price, is_default, shirt_colors, default_shirt_color) values ('masc-esporte-08', 'outfit', 'masculino', 'esportes', 15000, false, '[]'::jsonb, null) on conflict (id) do update set kind = excluded.kind, gender = excluded.gender, category = excluded.category, price = excluded.price, active = true, is_default = excluded.is_default, shirt_colors = excluded.shirt_colors, default_shirt_color = excluded.default_shirt_color;
insert into private.character_catalog (id, kind, gender, category, price, is_default, shirt_colors, default_shirt_color) values ('masc-esporte-09', 'outfit', 'masculino', 'esportes', 15000, false, '[]'::jsonb, null) on conflict (id) do update set kind = excluded.kind, gender = excluded.gender, category = excluded.category, price = excluded.price, active = true, is_default = excluded.is_default, shirt_colors = excluded.shirt_colors, default_shirt_color = excluded.default_shirt_color;
insert into private.character_catalog (id, kind, gender, category, price, is_default, shirt_colors, default_shirt_color) values ('masc-esporte-10', 'outfit', 'masculino', 'esportes', 15000, false, '[]'::jsonb, null) on conflict (id) do update set kind = excluded.kind, gender = excluded.gender, category = excluded.category, price = excluded.price, active = true, is_default = excluded.is_default, shirt_colors = excluded.shirt_colors, default_shirt_color = excluded.default_shirt_color;
insert into private.character_catalog (id, kind, gender, category, price, is_default, shirt_colors, default_shirt_color) values ('fem-esporte-01', 'outfit', 'feminino', 'esportes', 15000, false, '[]'::jsonb, null) on conflict (id) do update set kind = excluded.kind, gender = excluded.gender, category = excluded.category, price = excluded.price, active = true, is_default = excluded.is_default, shirt_colors = excluded.shirt_colors, default_shirt_color = excluded.default_shirt_color;
insert into private.character_catalog (id, kind, gender, category, price, is_default, shirt_colors, default_shirt_color) values ('fem-esporte-02', 'outfit', 'feminino', 'esportes', 15000, false, '[]'::jsonb, null) on conflict (id) do update set kind = excluded.kind, gender = excluded.gender, category = excluded.category, price = excluded.price, active = true, is_default = excluded.is_default, shirt_colors = excluded.shirt_colors, default_shirt_color = excluded.default_shirt_color;
insert into private.character_catalog (id, kind, gender, category, price, is_default, shirt_colors, default_shirt_color) values ('fem-esporte-03', 'outfit', 'feminino', 'esportes', 15000, false, '[]'::jsonb, null) on conflict (id) do update set kind = excluded.kind, gender = excluded.gender, category = excluded.category, price = excluded.price, active = true, is_default = excluded.is_default, shirt_colors = excluded.shirt_colors, default_shirt_color = excluded.default_shirt_color;
insert into private.character_catalog (id, kind, gender, category, price, is_default, shirt_colors, default_shirt_color) values ('fem-esporte-04', 'outfit', 'feminino', 'esportes', 15000, false, '[]'::jsonb, null) on conflict (id) do update set kind = excluded.kind, gender = excluded.gender, category = excluded.category, price = excluded.price, active = true, is_default = excluded.is_default, shirt_colors = excluded.shirt_colors, default_shirt_color = excluded.default_shirt_color;
insert into private.character_catalog (id, kind, gender, category, price, is_default, shirt_colors, default_shirt_color) values ('fem-esporte-05', 'outfit', 'feminino', 'esportes', 15000, false, '[]'::jsonb, null) on conflict (id) do update set kind = excluded.kind, gender = excluded.gender, category = excluded.category, price = excluded.price, active = true, is_default = excluded.is_default, shirt_colors = excluded.shirt_colors, default_shirt_color = excluded.default_shirt_color;
insert into private.character_catalog (id, kind, gender, category, price, is_default, shirt_colors, default_shirt_color) values ('fem-esporte-06', 'outfit', 'feminino', 'esportes', 15000, false, '[]'::jsonb, null) on conflict (id) do update set kind = excluded.kind, gender = excluded.gender, category = excluded.category, price = excluded.price, active = true, is_default = excluded.is_default, shirt_colors = excluded.shirt_colors, default_shirt_color = excluded.default_shirt_color;
insert into private.character_catalog (id, kind, gender, category, price, is_default, shirt_colors, default_shirt_color) values ('fem-esporte-07', 'outfit', 'feminino', 'esportes', 15000, false, '[]'::jsonb, null) on conflict (id) do update set kind = excluded.kind, gender = excluded.gender, category = excluded.category, price = excluded.price, active = true, is_default = excluded.is_default, shirt_colors = excluded.shirt_colors, default_shirt_color = excluded.default_shirt_color;
insert into private.character_catalog (id, kind, gender, category, price, is_default, shirt_colors, default_shirt_color) values ('fem-esporte-08', 'outfit', 'feminino', 'esportes', 15000, false, '[]'::jsonb, null) on conflict (id) do update set kind = excluded.kind, gender = excluded.gender, category = excluded.category, price = excluded.price, active = true, is_default = excluded.is_default, shirt_colors = excluded.shirt_colors, default_shirt_color = excluded.default_shirt_color;
insert into private.character_catalog (id, kind, gender, category, price, is_default, shirt_colors, default_shirt_color) values ('fem-esporte-09', 'outfit', 'feminino', 'esportes', 15000, false, '[]'::jsonb, null) on conflict (id) do update set kind = excluded.kind, gender = excluded.gender, category = excluded.category, price = excluded.price, active = true, is_default = excluded.is_default, shirt_colors = excluded.shirt_colors, default_shirt_color = excluded.default_shirt_color;
insert into private.character_catalog (id, kind, gender, category, price, is_default, shirt_colors, default_shirt_color) values ('fem-esporte-10', 'outfit', 'feminino', 'esportes', 15000, false, '[]'::jsonb, null) on conflict (id) do update set kind = excluded.kind, gender = excluded.gender, category = excluded.category, price = excluded.price, active = true, is_default = excluded.is_default, shirt_colors = excluded.shirt_colors, default_shirt_color = excluded.default_shirt_color;
insert into private.character_catalog (id, kind, gender, category, price, is_default, shirt_colors, default_shirt_color) values ('masc-profissao-01', 'outfit', 'masculino', 'profissoes', 35000, false, '[]'::jsonb, null) on conflict (id) do update set kind = excluded.kind, gender = excluded.gender, category = excluded.category, price = excluded.price, active = true, is_default = excluded.is_default, shirt_colors = excluded.shirt_colors, default_shirt_color = excluded.default_shirt_color;
insert into private.character_catalog (id, kind, gender, category, price, is_default, shirt_colors, default_shirt_color) values ('masc-profissao-02', 'outfit', 'masculino', 'profissoes', 35000, false, '[]'::jsonb, null) on conflict (id) do update set kind = excluded.kind, gender = excluded.gender, category = excluded.category, price = excluded.price, active = true, is_default = excluded.is_default, shirt_colors = excluded.shirt_colors, default_shirt_color = excluded.default_shirt_color;
insert into private.character_catalog (id, kind, gender, category, price, is_default, shirt_colors, default_shirt_color) values ('masc-profissao-03', 'outfit', 'masculino', 'profissoes', 35000, false, '[]'::jsonb, null) on conflict (id) do update set kind = excluded.kind, gender = excluded.gender, category = excluded.category, price = excluded.price, active = true, is_default = excluded.is_default, shirt_colors = excluded.shirt_colors, default_shirt_color = excluded.default_shirt_color;
insert into private.character_catalog (id, kind, gender, category, price, is_default, shirt_colors, default_shirt_color) values ('masc-profissao-04', 'outfit', 'masculino', 'profissoes', 35000, false, '[]'::jsonb, null) on conflict (id) do update set kind = excluded.kind, gender = excluded.gender, category = excluded.category, price = excluded.price, active = true, is_default = excluded.is_default, shirt_colors = excluded.shirt_colors, default_shirt_color = excluded.default_shirt_color;
insert into private.character_catalog (id, kind, gender, category, price, is_default, shirt_colors, default_shirt_color) values ('masc-profissao-05', 'outfit', 'masculino', 'profissoes', 35000, false, '[]'::jsonb, null) on conflict (id) do update set kind = excluded.kind, gender = excluded.gender, category = excluded.category, price = excluded.price, active = true, is_default = excluded.is_default, shirt_colors = excluded.shirt_colors, default_shirt_color = excluded.default_shirt_color;
insert into private.character_catalog (id, kind, gender, category, price, is_default, shirt_colors, default_shirt_color) values ('masc-profissao-06', 'outfit', 'masculino', 'profissoes', 35000, false, '[]'::jsonb, null) on conflict (id) do update set kind = excluded.kind, gender = excluded.gender, category = excluded.category, price = excluded.price, active = true, is_default = excluded.is_default, shirt_colors = excluded.shirt_colors, default_shirt_color = excluded.default_shirt_color;
insert into private.character_catalog (id, kind, gender, category, price, is_default, shirt_colors, default_shirt_color) values ('masc-profissao-07', 'outfit', 'masculino', 'profissoes', 35000, false, '[]'::jsonb, null) on conflict (id) do update set kind = excluded.kind, gender = excluded.gender, category = excluded.category, price = excluded.price, active = true, is_default = excluded.is_default, shirt_colors = excluded.shirt_colors, default_shirt_color = excluded.default_shirt_color;
insert into private.character_catalog (id, kind, gender, category, price, is_default, shirt_colors, default_shirt_color) values ('masc-profissao-08', 'outfit', 'masculino', 'profissoes', 35000, false, '[]'::jsonb, null) on conflict (id) do update set kind = excluded.kind, gender = excluded.gender, category = excluded.category, price = excluded.price, active = true, is_default = excluded.is_default, shirt_colors = excluded.shirt_colors, default_shirt_color = excluded.default_shirt_color;
insert into private.character_catalog (id, kind, gender, category, price, is_default, shirt_colors, default_shirt_color) values ('masc-profissao-09', 'outfit', 'masculino', 'profissoes', 35000, false, '[]'::jsonb, null) on conflict (id) do update set kind = excluded.kind, gender = excluded.gender, category = excluded.category, price = excluded.price, active = true, is_default = excluded.is_default, shirt_colors = excluded.shirt_colors, default_shirt_color = excluded.default_shirt_color;
insert into private.character_catalog (id, kind, gender, category, price, is_default, shirt_colors, default_shirt_color) values ('masc-profissao-10', 'outfit', 'masculino', 'profissoes', 35000, false, '[]'::jsonb, null) on conflict (id) do update set kind = excluded.kind, gender = excluded.gender, category = excluded.category, price = excluded.price, active = true, is_default = excluded.is_default, shirt_colors = excluded.shirt_colors, default_shirt_color = excluded.default_shirt_color;
insert into private.character_catalog (id, kind, gender, category, price, is_default, shirt_colors, default_shirt_color) values ('fem-profissao-01', 'outfit', 'feminino', 'profissoes', 35000, false, '[]'::jsonb, null) on conflict (id) do update set kind = excluded.kind, gender = excluded.gender, category = excluded.category, price = excluded.price, active = true, is_default = excluded.is_default, shirt_colors = excluded.shirt_colors, default_shirt_color = excluded.default_shirt_color;
insert into private.character_catalog (id, kind, gender, category, price, is_default, shirt_colors, default_shirt_color) values ('fem-profissao-02', 'outfit', 'feminino', 'profissoes', 35000, false, '[]'::jsonb, null) on conflict (id) do update set kind = excluded.kind, gender = excluded.gender, category = excluded.category, price = excluded.price, active = true, is_default = excluded.is_default, shirt_colors = excluded.shirt_colors, default_shirt_color = excluded.default_shirt_color;
insert into private.character_catalog (id, kind, gender, category, price, is_default, shirt_colors, default_shirt_color) values ('fem-profissao-03', 'outfit', 'feminino', 'profissoes', 35000, false, '[]'::jsonb, null) on conflict (id) do update set kind = excluded.kind, gender = excluded.gender, category = excluded.category, price = excluded.price, active = true, is_default = excluded.is_default, shirt_colors = excluded.shirt_colors, default_shirt_color = excluded.default_shirt_color;
insert into private.character_catalog (id, kind, gender, category, price, is_default, shirt_colors, default_shirt_color) values ('fem-profissao-04', 'outfit', 'feminino', 'profissoes', 35000, false, '[]'::jsonb, null) on conflict (id) do update set kind = excluded.kind, gender = excluded.gender, category = excluded.category, price = excluded.price, active = true, is_default = excluded.is_default, shirt_colors = excluded.shirt_colors, default_shirt_color = excluded.default_shirt_color;
insert into private.character_catalog (id, kind, gender, category, price, is_default, shirt_colors, default_shirt_color) values ('fem-profissao-05', 'outfit', 'feminino', 'profissoes', 35000, false, '[]'::jsonb, null) on conflict (id) do update set kind = excluded.kind, gender = excluded.gender, category = excluded.category, price = excluded.price, active = true, is_default = excluded.is_default, shirt_colors = excluded.shirt_colors, default_shirt_color = excluded.default_shirt_color;
insert into private.character_catalog (id, kind, gender, category, price, is_default, shirt_colors, default_shirt_color) values ('fem-profissao-06', 'outfit', 'feminino', 'profissoes', 35000, false, '[]'::jsonb, null) on conflict (id) do update set kind = excluded.kind, gender = excluded.gender, category = excluded.category, price = excluded.price, active = true, is_default = excluded.is_default, shirt_colors = excluded.shirt_colors, default_shirt_color = excluded.default_shirt_color;
insert into private.character_catalog (id, kind, gender, category, price, is_default, shirt_colors, default_shirt_color) values ('fem-profissao-07', 'outfit', 'feminino', 'profissoes', 35000, false, '[]'::jsonb, null) on conflict (id) do update set kind = excluded.kind, gender = excluded.gender, category = excluded.category, price = excluded.price, active = true, is_default = excluded.is_default, shirt_colors = excluded.shirt_colors, default_shirt_color = excluded.default_shirt_color;
insert into private.character_catalog (id, kind, gender, category, price, is_default, shirt_colors, default_shirt_color) values ('fem-profissao-08', 'outfit', 'feminino', 'profissoes', 35000, false, '[]'::jsonb, null) on conflict (id) do update set kind = excluded.kind, gender = excluded.gender, category = excluded.category, price = excluded.price, active = true, is_default = excluded.is_default, shirt_colors = excluded.shirt_colors, default_shirt_color = excluded.default_shirt_color;
insert into private.character_catalog (id, kind, gender, category, price, is_default, shirt_colors, default_shirt_color) values ('fem-profissao-09', 'outfit', 'feminino', 'profissoes', 35000, false, '[]'::jsonb, null) on conflict (id) do update set kind = excluded.kind, gender = excluded.gender, category = excluded.category, price = excluded.price, active = true, is_default = excluded.is_default, shirt_colors = excluded.shirt_colors, default_shirt_color = excluded.default_shirt_color;
insert into private.character_catalog (id, kind, gender, category, price, is_default, shirt_colors, default_shirt_color) values ('fem-profissao-10', 'outfit', 'feminino', 'profissoes', 35000, false, '[]'::jsonb, null) on conflict (id) do update set kind = excluded.kind, gender = excluded.gender, category = excluded.category, price = excluded.price, active = true, is_default = excluded.is_default, shirt_colors = excluded.shirt_colors, default_shirt_color = excluded.default_shirt_color;
insert into private.character_catalog (id, kind, gender, category, price, is_default, shirt_colors, default_shirt_color) values ('masc-adventista-01', 'outfit', 'masculino', 'adventista', 50000, false, '[]'::jsonb, null) on conflict (id) do update set kind = excluded.kind, gender = excluded.gender, category = excluded.category, price = excluded.price, active = true, is_default = excluded.is_default, shirt_colors = excluded.shirt_colors, default_shirt_color = excluded.default_shirt_color;
insert into private.character_catalog (id, kind, gender, category, price, is_default, shirt_colors, default_shirt_color) values ('masc-adventista-02', 'outfit', 'masculino', 'adventista', 50000, false, '[]'::jsonb, null) on conflict (id) do update set kind = excluded.kind, gender = excluded.gender, category = excluded.category, price = excluded.price, active = true, is_default = excluded.is_default, shirt_colors = excluded.shirt_colors, default_shirt_color = excluded.default_shirt_color;
insert into private.character_catalog (id, kind, gender, category, price, is_default, shirt_colors, default_shirt_color) values ('masc-adventista-03', 'outfit', 'masculino', 'adventista', 50000, false, '["off-white","amarelo","azul-marinho"]'::jsonb, 'amarelo') on conflict (id) do update set kind = excluded.kind, gender = excluded.gender, category = excluded.category, price = excluded.price, active = true, is_default = excluded.is_default, shirt_colors = excluded.shirt_colors, default_shirt_color = excluded.default_shirt_color;
insert into private.character_catalog (id, kind, gender, category, price, is_default, shirt_colors, default_shirt_color) values ('fem-adventista-01', 'outfit', 'feminino', 'adventista', 50000, false, '[]'::jsonb, null) on conflict (id) do update set kind = excluded.kind, gender = excluded.gender, category = excluded.category, price = excluded.price, active = true, is_default = excluded.is_default, shirt_colors = excluded.shirt_colors, default_shirt_color = excluded.default_shirt_color;
insert into private.character_catalog (id, kind, gender, category, price, is_default, shirt_colors, default_shirt_color) values ('fem-adventista-02', 'outfit', 'feminino', 'adventista', 50000, false, '[]'::jsonb, null) on conflict (id) do update set kind = excluded.kind, gender = excluded.gender, category = excluded.category, price = excluded.price, active = true, is_default = excluded.is_default, shirt_colors = excluded.shirt_colors, default_shirt_color = excluded.default_shirt_color;
insert into private.character_catalog (id, kind, gender, category, price, is_default, shirt_colors, default_shirt_color) values ('fem-adventista-03', 'outfit', 'feminino', 'adventista', 50000, false, '["off-white","amarelo","azul-marinho"]'::jsonb, 'amarelo') on conflict (id) do update set kind = excluded.kind, gender = excluded.gender, category = excluded.category, price = excluded.price, active = true, is_default = excluded.is_default, shirt_colors = excluded.shirt_colors, default_shirt_color = excluded.default_shirt_color;
insert into private.character_catalog (id, kind, gender, category, price, is_default, shirt_colors, default_shirt_color) values ('masc-cabelo-01', 'hair', 'masculino', null, 0, true, '[]'::jsonb, null) on conflict (id) do update set kind = excluded.kind, gender = excluded.gender, category = excluded.category, price = excluded.price, active = true, is_default = excluded.is_default, shirt_colors = excluded.shirt_colors, default_shirt_color = excluded.default_shirt_color;
insert into private.character_catalog (id, kind, gender, category, price, is_default, shirt_colors, default_shirt_color) values ('masc-cabelo-02', 'hair', 'masculino', null, 0, false, '[]'::jsonb, null) on conflict (id) do update set kind = excluded.kind, gender = excluded.gender, category = excluded.category, price = excluded.price, active = true, is_default = excluded.is_default, shirt_colors = excluded.shirt_colors, default_shirt_color = excluded.default_shirt_color;
insert into private.character_catalog (id, kind, gender, category, price, is_default, shirt_colors, default_shirt_color) values ('masc-cabelo-03', 'hair', 'masculino', null, 0, false, '[]'::jsonb, null) on conflict (id) do update set kind = excluded.kind, gender = excluded.gender, category = excluded.category, price = excluded.price, active = true, is_default = excluded.is_default, shirt_colors = excluded.shirt_colors, default_shirt_color = excluded.default_shirt_color;
insert into private.character_catalog (id, kind, gender, category, price, is_default, shirt_colors, default_shirt_color) values ('masc-cabelo-04', 'hair', 'masculino', null, 0, false, '[]'::jsonb, null) on conflict (id) do update set kind = excluded.kind, gender = excluded.gender, category = excluded.category, price = excluded.price, active = true, is_default = excluded.is_default, shirt_colors = excluded.shirt_colors, default_shirt_color = excluded.default_shirt_color;
insert into private.character_catalog (id, kind, gender, category, price, is_default, shirt_colors, default_shirt_color) values ('masc-cabelo-05', 'hair', 'masculino', null, 0, false, '[]'::jsonb, null) on conflict (id) do update set kind = excluded.kind, gender = excluded.gender, category = excluded.category, price = excluded.price, active = true, is_default = excluded.is_default, shirt_colors = excluded.shirt_colors, default_shirt_color = excluded.default_shirt_color;
insert into private.character_catalog (id, kind, gender, category, price, is_default, shirt_colors, default_shirt_color) values ('masc-cabelo-06', 'hair', 'masculino', null, 0, false, '[]'::jsonb, null) on conflict (id) do update set kind = excluded.kind, gender = excluded.gender, category = excluded.category, price = excluded.price, active = true, is_default = excluded.is_default, shirt_colors = excluded.shirt_colors, default_shirt_color = excluded.default_shirt_color;
insert into private.character_catalog (id, kind, gender, category, price, is_default, shirt_colors, default_shirt_color) values ('masc-cabelo-07', 'hair', 'masculino', null, 0, false, '[]'::jsonb, null) on conflict (id) do update set kind = excluded.kind, gender = excluded.gender, category = excluded.category, price = excluded.price, active = true, is_default = excluded.is_default, shirt_colors = excluded.shirt_colors, default_shirt_color = excluded.default_shirt_color;
insert into private.character_catalog (id, kind, gender, category, price, is_default, shirt_colors, default_shirt_color) values ('masc-cabelo-08', 'hair', 'masculino', null, 0, false, '[]'::jsonb, null) on conflict (id) do update set kind = excluded.kind, gender = excluded.gender, category = excluded.category, price = excluded.price, active = true, is_default = excluded.is_default, shirt_colors = excluded.shirt_colors, default_shirt_color = excluded.default_shirt_color;
insert into private.character_catalog (id, kind, gender, category, price, is_default, shirt_colors, default_shirt_color) values ('masc-cabelo-09', 'hair', 'masculino', null, 0, false, '[]'::jsonb, null) on conflict (id) do update set kind = excluded.kind, gender = excluded.gender, category = excluded.category, price = excluded.price, active = true, is_default = excluded.is_default, shirt_colors = excluded.shirt_colors, default_shirt_color = excluded.default_shirt_color;
insert into private.character_catalog (id, kind, gender, category, price, is_default, shirt_colors, default_shirt_color) values ('masc-cabelo-10', 'hair', 'masculino', null, 0, false, '[]'::jsonb, null) on conflict (id) do update set kind = excluded.kind, gender = excluded.gender, category = excluded.category, price = excluded.price, active = true, is_default = excluded.is_default, shirt_colors = excluded.shirt_colors, default_shirt_color = excluded.default_shirt_color;
insert into private.character_catalog (id, kind, gender, category, price, is_default, shirt_colors, default_shirt_color) values ('fem-cabelo-01', 'hair', 'feminino', null, 0, true, '[]'::jsonb, null) on conflict (id) do update set kind = excluded.kind, gender = excluded.gender, category = excluded.category, price = excluded.price, active = true, is_default = excluded.is_default, shirt_colors = excluded.shirt_colors, default_shirt_color = excluded.default_shirt_color;
insert into private.character_catalog (id, kind, gender, category, price, is_default, shirt_colors, default_shirt_color) values ('fem-cabelo-02', 'hair', 'feminino', null, 0, false, '[]'::jsonb, null) on conflict (id) do update set kind = excluded.kind, gender = excluded.gender, category = excluded.category, price = excluded.price, active = true, is_default = excluded.is_default, shirt_colors = excluded.shirt_colors, default_shirt_color = excluded.default_shirt_color;
insert into private.character_catalog (id, kind, gender, category, price, is_default, shirt_colors, default_shirt_color) values ('fem-cabelo-03', 'hair', 'feminino', null, 0, false, '[]'::jsonb, null) on conflict (id) do update set kind = excluded.kind, gender = excluded.gender, category = excluded.category, price = excluded.price, active = true, is_default = excluded.is_default, shirt_colors = excluded.shirt_colors, default_shirt_color = excluded.default_shirt_color;
insert into private.character_catalog (id, kind, gender, category, price, is_default, shirt_colors, default_shirt_color) values ('fem-cabelo-04', 'hair', 'feminino', null, 0, false, '[]'::jsonb, null) on conflict (id) do update set kind = excluded.kind, gender = excluded.gender, category = excluded.category, price = excluded.price, active = true, is_default = excluded.is_default, shirt_colors = excluded.shirt_colors, default_shirt_color = excluded.default_shirt_color;
insert into private.character_catalog (id, kind, gender, category, price, is_default, shirt_colors, default_shirt_color) values ('fem-cabelo-05', 'hair', 'feminino', null, 0, false, '[]'::jsonb, null) on conflict (id) do update set kind = excluded.kind, gender = excluded.gender, category = excluded.category, price = excluded.price, active = true, is_default = excluded.is_default, shirt_colors = excluded.shirt_colors, default_shirt_color = excluded.default_shirt_color;
insert into private.character_catalog (id, kind, gender, category, price, is_default, shirt_colors, default_shirt_color) values ('fem-cabelo-06', 'hair', 'feminino', null, 0, false, '[]'::jsonb, null) on conflict (id) do update set kind = excluded.kind, gender = excluded.gender, category = excluded.category, price = excluded.price, active = true, is_default = excluded.is_default, shirt_colors = excluded.shirt_colors, default_shirt_color = excluded.default_shirt_color;
insert into private.character_catalog (id, kind, gender, category, price, is_default, shirt_colors, default_shirt_color) values ('fem-cabelo-07', 'hair', 'feminino', null, 0, false, '[]'::jsonb, null) on conflict (id) do update set kind = excluded.kind, gender = excluded.gender, category = excluded.category, price = excluded.price, active = true, is_default = excluded.is_default, shirt_colors = excluded.shirt_colors, default_shirt_color = excluded.default_shirt_color;
insert into private.character_catalog (id, kind, gender, category, price, is_default, shirt_colors, default_shirt_color) values ('fem-cabelo-08', 'hair', 'feminino', null, 0, false, '[]'::jsonb, null) on conflict (id) do update set kind = excluded.kind, gender = excluded.gender, category = excluded.category, price = excluded.price, active = true, is_default = excluded.is_default, shirt_colors = excluded.shirt_colors, default_shirt_color = excluded.default_shirt_color;
insert into private.character_catalog (id, kind, gender, category, price, is_default, shirt_colors, default_shirt_color) values ('fem-cabelo-09', 'hair', 'feminino', null, 0, false, '[]'::jsonb, null) on conflict (id) do update set kind = excluded.kind, gender = excluded.gender, category = excluded.category, price = excluded.price, active = true, is_default = excluded.is_default, shirt_colors = excluded.shirt_colors, default_shirt_color = excluded.default_shirt_color;
insert into private.character_catalog (id, kind, gender, category, price, is_default, shirt_colors, default_shirt_color) values ('fem-cabelo-10', 'hair', 'feminino', null, 0, false, '[]'::jsonb, null) on conflict (id) do update set kind = excluded.kind, gender = excluded.gender, category = excluded.category, price = excluded.price, active = true, is_default = excluded.is_default, shirt_colors = excluded.shirt_colors, default_shirt_color = excluded.default_shirt_color;
insert into private.character_catalog (id, kind, gender, category, price, is_default, shirt_colors, default_shirt_color) values ('masc-cabelo-11', 'hair', 'masculino', null, 0, false, '[]'::jsonb, null) on conflict (id) do update set kind = excluded.kind, gender = excluded.gender, category = excluded.category, price = excluded.price, active = true, is_default = excluded.is_default, shirt_colors = excluded.shirt_colors, default_shirt_color = excluded.default_shirt_color;
insert into private.character_catalog (id, kind, gender, category, price, is_default, shirt_colors, default_shirt_color) values ('masc-cabelo-12', 'hair', 'masculino', null, 0, false, '[]'::jsonb, null) on conflict (id) do update set kind = excluded.kind, gender = excluded.gender, category = excluded.category, price = excluded.price, active = true, is_default = excluded.is_default, shirt_colors = excluded.shirt_colors, default_shirt_color = excluded.default_shirt_color;
insert into private.character_catalog (id, kind, gender, category, price, is_default, shirt_colors, default_shirt_color) values ('masc-cabelo-13', 'hair', 'masculino', null, 0, false, '[]'::jsonb, null) on conflict (id) do update set kind = excluded.kind, gender = excluded.gender, category = excluded.category, price = excluded.price, active = true, is_default = excluded.is_default, shirt_colors = excluded.shirt_colors, default_shirt_color = excluded.default_shirt_color;
insert into private.character_catalog (id, kind, gender, category, price, is_default, shirt_colors, default_shirt_color) values ('fem-cabelo-11', 'hair', 'feminino', null, 0, false, '[]'::jsonb, null) on conflict (id) do update set kind = excluded.kind, gender = excluded.gender, category = excluded.category, price = excluded.price, active = true, is_default = excluded.is_default, shirt_colors = excluded.shirt_colors, default_shirt_color = excluded.default_shirt_color;
insert into private.character_catalog (id, kind, gender, category, price, is_default, shirt_colors, default_shirt_color) values ('fem-cabelo-12', 'hair', 'feminino', null, 0, false, '[]'::jsonb, null) on conflict (id) do update set kind = excluded.kind, gender = excluded.gender, category = excluded.category, price = excluded.price, active = true, is_default = excluded.is_default, shirt_colors = excluded.shirt_colors, default_shirt_color = excluded.default_shirt_color;
insert into private.character_catalog (id, kind, gender, category, price, is_default, shirt_colors, default_shirt_color) values ('fem-cabelo-13', 'hair', 'feminino', null, 0, false, '[]'::jsonb, null) on conflict (id) do update set kind = excluded.kind, gender = excluded.gender, category = excluded.category, price = excluded.price, active = true, is_default = excluded.is_default, shirt_colors = excluded.shirt_colors, default_shirt_color = excluded.default_shirt_color;
insert into private.character_catalog (id, kind, gender, category, price, is_default, shirt_colors, default_shirt_color) values ('rosada', 'skin', null, null, 0, false, '[]'::jsonb, null) on conflict (id) do update set kind = excluded.kind, gender = excluded.gender, category = excluded.category, price = excluded.price, active = true, is_default = excluded.is_default, shirt_colors = excluded.shirt_colors, default_shirt_color = excluded.default_shirt_color;
insert into private.character_catalog (id, kind, gender, category, price, is_default, shirt_colors, default_shirt_color) values ('oliva', 'skin', null, null, 0, false, '[]'::jsonb, null) on conflict (id) do update set kind = excluded.kind, gender = excluded.gender, category = excluded.category, price = excluded.price, active = true, is_default = excluded.is_default, shirt_colors = excluded.shirt_colors, default_shirt_color = excluded.default_shirt_color;
insert into private.character_catalog (id, kind, gender, category, price, is_default, shirt_colors, default_shirt_color) values ('parda', 'skin', null, null, 0, true, '[]'::jsonb, null) on conflict (id) do update set kind = excluded.kind, gender = excluded.gender, category = excluded.category, price = excluded.price, active = true, is_default = excluded.is_default, shirt_colors = excluded.shirt_colors, default_shirt_color = excluded.default_shirt_color;
insert into private.character_catalog (id, kind, gender, category, price, is_default, shirt_colors, default_shirt_color) values ('caramelo', 'skin', null, null, 0, false, '[]'::jsonb, null) on conflict (id) do update set kind = excluded.kind, gender = excluded.gender, category = excluded.category, price = excluded.price, active = true, is_default = excluded.is_default, shirt_colors = excluded.shirt_colors, default_shirt_color = excluded.default_shirt_color;
insert into private.character_catalog (id, kind, gender, category, price, is_default, shirt_colors, default_shirt_color) values ('negra', 'skin', null, null, 0, false, '[]'::jsonb, null) on conflict (id) do update set kind = excluded.kind, gender = excluded.gender, category = excluded.category, price = excluded.price, active = true, is_default = excluded.is_default, shirt_colors = excluded.shirt_colors, default_shirt_color = excluded.default_shirt_color;
insert into private.character_catalog (id, kind, gender, category, price, is_default, shirt_colors, default_shirt_color) values ('preto', 'hair-color', null, null, 0, true, '[]'::jsonb, null) on conflict (id) do update set kind = excluded.kind, gender = excluded.gender, category = excluded.category, price = excluded.price, active = true, is_default = excluded.is_default, shirt_colors = excluded.shirt_colors, default_shirt_color = excluded.default_shirt_color;
insert into private.character_catalog (id, kind, gender, category, price, is_default, shirt_colors, default_shirt_color) values ('castanho', 'hair-color', null, null, 0, false, '[]'::jsonb, null) on conflict (id) do update set kind = excluded.kind, gender = excluded.gender, category = excluded.category, price = excluded.price, active = true, is_default = excluded.is_default, shirt_colors = excluded.shirt_colors, default_shirt_color = excluded.default_shirt_color;
insert into private.character_catalog (id, kind, gender, category, price, is_default, shirt_colors, default_shirt_color) values ('loiro', 'hair-color', null, null, 0, false, '[]'::jsonb, null) on conflict (id) do update set kind = excluded.kind, gender = excluded.gender, category = excluded.category, price = excluded.price, active = true, is_default = excluded.is_default, shirt_colors = excluded.shirt_colors, default_shirt_color = excluded.default_shirt_color;
insert into private.character_catalog (id, kind, gender, category, price, is_default, shirt_colors, default_shirt_color) values ('ruivo', 'hair-color', null, null, 0, false, '[]'::jsonb, null) on conflict (id) do update set kind = excluded.kind, gender = excluded.gender, category = excluded.category, price = excluded.price, active = true, is_default = excluded.is_default, shirt_colors = excluded.shirt_colors, default_shirt_color = excluded.default_shirt_color;
insert into private.character_catalog (id, kind, gender, category, price, is_default, shirt_colors, default_shirt_color) values ('cinza', 'hair-color', null, null, 0, false, '[]'::jsonb, null) on conflict (id) do update set kind = excluded.kind, gender = excluded.gender, category = excluded.category, price = excluded.price, active = true, is_default = excluded.is_default, shirt_colors = excluded.shirt_colors, default_shirt_color = excluded.default_shirt_color;
-- END GENERATED CHARACTER CATALOG

create or replace function public.purchase_character_outfit(p_outfit text, p_operation uuid, p_expected_price bigint)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_user uuid := private.require_talent_economy();
  v_outfit private.character_catalog;
  v_balance bigint;
  v_reason text := 'conjunto ' || p_outfit;
  v_used_reason text;
  v_owned boolean;
begin
  if p_operation is null or p_expected_price is null or p_expected_price <= 0 or coalesce(p_outfit, '') = '' then
    raise exception 'Compra de conjunto inválida.';
  end if;
  select * into v_outfit from private.character_catalog where id = p_outfit and kind = 'outfit' and active;
  if not found then raise exception 'Conjunto não encontrado.'; end if;
  if v_outfit.price <= 0 then raise exception 'Este conjunto é gratuito e pode ser equipado sem compra.'; end if;
  if v_outfit.price <> p_expected_price then raise exception 'O preço do conjunto mudou. Atualize e confirme novamente.'; end if;
  v_balance := private.lock_talent_wallet(v_user);
  select reason into v_used_reason from private.purchase_requests where user_id = v_user and operation_id = p_operation;
  if found and v_used_reason <> v_reason then
    raise exception 'Identificador de compra já usado para outra operação.';
  end if;
  select exists (select 1 from private.purchased_character_outfits where user_id = v_user and outfit_id = p_outfit)
    into v_owned;
  if v_used_reason is not null and not v_owned then
    raise exception 'A compra registrada não está mais disponível.';
  end if;
  if v_used_reason is null and exists
    (select 1 from private.talent_transactions where user_id = v_user and operation_id = p_operation) then
    raise exception 'Identificador de compra já utilizado.';
  end if;
  if v_used_reason is null and exists
    (select 1 from private.character_requests where user_id = v_user and operation_id = p_operation) then
    raise exception 'Identificador de compra já utilizado.';
  end if;
  if v_owned then
    insert into private.purchase_requests (user_id, operation_id, reason) values (v_user, p_operation, v_reason)
      on conflict (user_id, operation_id) do nothing;
    return jsonb_build_object('balance', v_balance, 'alreadyOwned', true);
  end if;
  v_balance := private.apply_talent_transaction(v_user, p_operation, -v_outfit.price, v_reason);
  insert into private.purchased_character_outfits (user_id, outfit_id) values (v_user, p_outfit);
  insert into private.purchase_requests (user_id, operation_id, reason) values (v_user, p_operation, v_reason);
  return jsonb_build_object('balance', v_balance, 'alreadyOwned', false);
end $$;

create or replace function public.talent_inventory()
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare
  v_user uuid := private.require_talent_economy();
begin
  return jsonb_build_object(
    'sections', coalesce((select jsonb_agg(section order by section) from private.purchased_sections where user_id = v_user), '[]'::jsonb),
    'books', coalesce((select jsonb_agg(book_id order by book_id) from private.purchased_books where user_id = v_user), '[]'::jsonb),
    'outfits', coalesce((select jsonb_agg(outfit_id order by outfit_id) from private.purchased_character_outfits where user_id = v_user), '[]'::jsonb)
  );
end $$;

create or replace function private.character_profile_options(p_profile jsonb, p_sex text)
returns jsonb language plpgsql stable set search_path = '' as $$
declare
  v_gender text := case p_sex when 'female' then 'feminino' else 'masculino' end;
  v_options jsonb := coalesce(p_profile->'character', '{}'::jsonb);
  v_outfit private.character_catalog;
  v_hair text;
  v_skin text;
  v_hair_color text;
  v_shirt_color text;
begin
  if jsonb_typeof(v_options) is distinct from 'object' or exists (
    select 1 from jsonb_object_keys(v_options) as keys(key)
    where key not in ('outfitId', 'skin', 'hairStyleId', 'hairColor', 'shirtColor')
  ) then
    raise exception 'Personalização de personagem inválida.';
  end if;
  select * into v_outfit from private.character_catalog
    where kind = 'outfit' and gender = v_gender and is_default and active limit 1;
  if not found then raise exception 'Conjunto padrão não encontrado para o personagem.'; end if;
  if v_options ? 'outfitId' and jsonb_typeof(v_options->'outfitId') is distinct from 'string' then
    raise exception 'Conjunto do personagem inválido.';
  end if;
  if v_options ? 'outfitId' then
    select * into v_outfit from private.character_catalog
      where id = v_options->>'outfitId' and kind = 'outfit' and gender = v_gender and active;
    if not found then raise exception 'Conjunto do personagem inválido.'; end if;
  end if;
  if v_options ? 'shirtColor' and jsonb_typeof(v_options->'shirtColor') is distinct from 'string' then
    raise exception 'Cor de roupa inválida.';
  end if;
  select id into v_hair from private.character_catalog
    where kind = 'hair' and gender = v_gender and is_default and active limit 1;
  if v_options ? 'hairStyleId' and jsonb_typeof(v_options->'hairStyleId') is distinct from 'string' then
    raise exception 'Cabelo do personagem inválido.';
  end if;
  if v_options ? 'hairStyleId' then
    select id into v_hair from private.character_catalog
      where id = v_options->>'hairStyleId' and kind = 'hair' and gender = v_gender and active;
  end if;
  if v_hair is null then raise exception 'Cabelo do personagem inválido.'; end if;
  select id into v_skin from private.character_catalog where kind = 'skin' and is_default and active limit 1;
  if v_options ? 'skin' and jsonb_typeof(v_options->'skin') is distinct from 'string' then
    raise exception 'Tom de pele do personagem inválido.';
  end if;
  if v_options ? 'skin' then
    select id into v_skin from private.character_catalog where id = v_options->>'skin' and kind = 'skin' and active;
  end if;
  if v_skin is null then raise exception 'Tom de pele do personagem inválido.'; end if;
  select id into v_hair_color from private.character_catalog where kind = 'hair-color' and is_default and active limit 1;
  if v_options ? 'hairColor' and jsonb_typeof(v_options->'hairColor') is distinct from 'string' then
    raise exception 'Cor do cabelo inválida.';
  end if;
  if v_options ? 'hairColor' then
    select id into v_hair_color from private.character_catalog
      where id = v_options->>'hairColor' and kind = 'hair-color' and active;
  end if;
  if v_hair_color is null then raise exception 'Cor do cabelo inválida.'; end if;
  if jsonb_array_length(v_outfit.shirt_colors) > 0 then
    v_shirt_color := coalesce(v_options->>'shirtColor', v_outfit.default_shirt_color);
    if not (v_outfit.shirt_colors @> jsonb_build_array(v_shirt_color)) then
      raise exception 'Cor de roupa inválida para este conjunto.';
    end if;
  elsif v_options ? 'shirtColor' then
    raise exception 'Este conjunto não oferece variação de cor.';
  end if;
  return jsonb_build_object(
    'outfitId', v_outfit.id, 'skin', v_skin, 'hairStyleId', v_hair, 'hairColor', v_hair_color
  ) || case when v_shirt_color is null then '{}'::jsonb else jsonb_build_object('shirtColor', v_shirt_color) end;
end $$;

drop function if exists public.character_save(uuid, bigint, jsonb);
create or replace function public.character_save(p_operation uuid, p_revision bigint, p_profile jsonb, p_expected_cost bigint)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_user uuid := private.require_talent_economy();
  v_current private.character_profiles;
  v_request private.character_requests;
  v_outfit private.character_catalog;
  v_balance bigint;
  v_count integer := 0;
  v_key text;
  v_old_options jsonb;
  v_new_options jsonb;
begin
  if p_operation is null or p_revision is null or p_revision < 0 or p_expected_cost is null or p_expected_cost < 0 or
    jsonb_typeof(p_profile) is distinct from 'object' or octet_length(p_profile::text) > 20000 or
    coalesce(p_profile->>'sex', '') not in ('male', 'female') or
    (p_profile ? 'character' and jsonb_typeof(p_profile->'character') is distinct from 'object') then
    raise exception 'Personagem inválido.';
  end if;
  v_new_options := private.character_profile_options(p_profile, p_profile->>'sex');
  p_profile := jsonb_set(p_profile, '{character}', v_new_options, true);
  select * into v_outfit from private.character_catalog
    where id = v_new_options->>'outfitId' and kind = 'outfit' and active;
  if v_outfit.price > 0 and not exists (
    select 1 from private.purchased_character_outfits
    where user_id = v_user and outfit_id = v_outfit.id
  ) then
    raise exception 'Compre este conjunto na loja antes de equipá-lo.';
  end if;
  v_balance := private.lock_talent_wallet(v_user);
  select * into v_request from private.character_requests where user_id = v_user and operation_id = p_operation;
  if found then
    if v_request.profile <> p_profile or v_request.revision <> p_revision or v_request.expected_cost <> p_expected_cost then
      raise exception 'Identificador de personalização já utilizado.';
    end if;
    select * into v_current from private.character_profiles where user_id = v_user;
    if not found then raise exception 'Personalização registrada não está mais disponível.'; end if;
    return jsonb_build_object('balance', v_balance, 'profile', v_current.profile, 'revision', v_current.revision);
  end if;
  if exists (select 1 from private.talent_transactions where user_id = v_user and operation_id = p_operation) or
    exists (select 1 from private.purchase_requests where user_id = v_user and operation_id = p_operation) then
    raise exception 'Identificador de personalização já utilizado.';
  end if;
  select * into v_current from private.character_profiles where user_id = v_user for update;
  if found then
    if v_current.revision <> p_revision then raise exception 'CHARACTER_CONFLICT'; end if;
    v_old_options := private.character_profile_options(v_current.profile, v_current.profile->>'sex');
    v_count := (v_current.profile->>'sex' is distinct from p_profile->>'sex')::integer;
    foreach v_key in array array['skin', 'hairStyleId', 'hairColor'] loop
      if v_old_options->>v_key is distinct from v_new_options->>v_key then v_count := v_count + 1; end if;
    end loop;
    if v_count * 2000 <> p_expected_cost then
      raise exception 'O custo da personalização mudou. Atualize e confirme novamente.';
    end if;
    if v_count > 0 then
      v_balance := private.apply_talent_transaction(v_user, p_operation, -(v_count * 2000), 'personalização');
    end if;
    update private.character_profiles set profile = p_profile, revision = revision + 1
      where user_id = v_user returning * into v_current;
  else
    if p_revision <> 0 then raise exception 'CHARACTER_CONFLICT'; end if;
    if p_expected_cost <> 0 then raise exception 'O custo da personalização mudou. Atualize e confirme novamente.'; end if;
    insert into private.character_profiles (user_id, profile, revision) values (v_user, p_profile, 1)
      returning * into v_current;
  end if;
  insert into private.character_requests (user_id, operation_id, profile, revision, expected_cost)
    values (v_user, p_operation, p_profile, p_revision, p_expected_cost);
  return jsonb_build_object('balance', v_balance, 'profile', v_current.profile, 'revision', v_current.revision);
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
    'wins', (select jsonb_object_agg(m.mode, coalesce(t.wins, 0)) from
      unnest(array['PENTATEUCH','HISTORY','POETRY','MAJOR','MINOR','GOSPEL_ACTS','PAULINE','GENERAL','REVELATION','AT','NT','ALL']) m(mode)
      left join private.trophy_progress t on t.user_id = v_user and t.mode = m.mode),
    'trophies', (select jsonb_object_agg(m.mode, coalesce(t.legacy_levels, '[]'::jsonb)) from
      unnest(array['PENTATEUCH','HISTORY','POETRY','MAJOR','MINOR','GOSPEL_ACTS','PAULINE','GENERAL','REVELATION','AT','NT','ALL']) m(mode)
      left join private.trophy_progress t on t.user_id = v_user and t.mode = m.mode)
  );
end $$;

drop function if exists private.character_slots(jsonb, text);
drop table if exists private.character_defaults;
drop table if exists private.character_hair_pairs;

revoke all on function private.character_profile_options(jsonb, text),
  private.sync_character_challenge_avatar() from public, anon, authenticated;
revoke all on function public.purchase_character_outfit(text, uuid, bigint),
  public.talent_inventory(), public.talent_state(), public.character_save(uuid, bigint, jsonb, bigint)
  from public, anon, authenticated;
grant execute on function public.purchase_character_outfit(text, uuid, bigint),
  public.talent_inventory(), public.talent_state(), public.character_save(uuid, bigint, jsonb, bigint)
  to authenticated;

insert into private.migration_history (name) values ('20261227_character_outfits') on conflict (name) do nothing;
commit;
