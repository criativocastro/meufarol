begin;

alter table private.character_catalog
  drop constraint if exists character_catalog_kind_check;
alter table private.character_catalog
  add constraint character_catalog_kind_check
  check (kind in ('outfit', 'hair', 'skin', 'hair-color', 'eye-color'));
alter table private.character_catalog
  drop constraint if exists character_catalog_check;
alter table private.character_catalog
  drop constraint if exists character_catalog_valid_shape_check;
alter table private.character_catalog
  add constraint character_catalog_valid_shape_check
  check ((kind = 'outfit' and gender is not null and category is not null) or
         (kind = 'hair' and gender is not null and category is null) or
         (kind in ('skin', 'hair-color', 'eye-color') and gender is null and category is null));

insert into private.character_catalog
  (id, kind, gender, category, price, active, is_default, shirt_colors, default_shirt_color)
values
  ('eye-castanho', 'eye-color', null, null, 0, true, true, '[]'::jsonb, null),
  ('eye-verde', 'eye-color', null, null, 0, true, false, '[]'::jsonb, null),
  ('eye-azul', 'eye-color', null, null, 0, true, false, '[]'::jsonb, null)
on conflict (id) do update set
  kind = excluded.kind, gender = excluded.gender, category = excluded.category,
  price = excluded.price, active = true, is_default = excluded.is_default,
  shirt_colors = excluded.shirt_colors, default_shirt_color = excluded.default_shirt_color;

create or replace function private.character_profile_options(p_profile jsonb, p_sex text)
returns jsonb language plpgsql stable set search_path = '' as $$
declare
  v_gender text := case p_sex when 'female' then 'feminino' else 'masculino' end;
  v_options jsonb := coalesce(p_profile->'character', '{}'::jsonb);
  v_outfit private.character_catalog;
  v_hair text;
  v_skin text;
  v_hair_color text;
  v_eye_color text;
  v_shirt_color text;
begin
  if jsonb_typeof(v_options) is distinct from 'object' or exists (
    select 1 from jsonb_object_keys(v_options) as keys(key)
    where key not in ('outfitId', 'skin', 'hairStyleId', 'hairColor', 'eyeColor', 'shirtColor')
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
  select id into v_eye_color from private.character_catalog where kind = 'eye-color' and is_default and active limit 1;
  if v_options ? 'eyeColor' and jsonb_typeof(v_options->'eyeColor') is distinct from 'string' then
    raise exception 'Cor dos olhos inválida.';
  end if;
  if v_options ? 'eyeColor' then
    select id into v_eye_color from private.character_catalog
      where id = v_options->>'eyeColor' and kind = 'eye-color' and active;
  end if;
  if v_eye_color is null then raise exception 'Cor dos olhos inválida.'; end if;
  if jsonb_array_length(v_outfit.shirt_colors) > 0 then
    v_shirt_color := coalesce(v_options->>'shirtColor', v_outfit.default_shirt_color);
    if not (v_outfit.shirt_colors @> jsonb_build_array(v_shirt_color)) then
      raise exception 'Cor de roupa inválida para este conjunto.';
    end if;
  elsif v_options ? 'shirtColor' then
    raise exception 'Este conjunto não oferece variação de cor.';
  end if;
  return jsonb_build_object(
    'outfitId', v_outfit.id, 'skin', v_skin, 'hairStyleId', v_hair, 'hairColor', v_hair_color,
    'eyeColor', v_eye_color
  ) || case when v_shirt_color is null then '{}'::jsonb else jsonb_build_object('shirtColor', v_shirt_color) end;
end $$;

update private.character_profiles
set profile = jsonb_set(profile, '{character}',
  private.character_profile_options(profile, profile->>'sex'), true);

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
    foreach v_key in array array['skin', 'hairStyleId', 'hairColor', 'eyeColor'] loop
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

commit;
