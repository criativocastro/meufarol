begin;

update private.character_catalog
set price = 2000
where kind = 'outfit' and category = 'estilo-geral';

insert into private.purchased_character_outfits (user_id, outfit_id)
select profile.user_id, profile.profile->'character'->>'outfitId'
from private.character_profiles profile
join private.character_catalog outfit
  on outfit.id = profile.profile->'character'->>'outfitId'
where outfit.kind = 'outfit' and outfit.category = 'estilo-geral'
on conflict do nothing;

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
    if v_outfit.price > 0 and not exists (
      select 1 from private.purchased_character_outfits
      where user_id = v_user and outfit_id = v_outfit.id
    ) then
      raise exception 'Compre este conjunto na loja antes de equipá-lo.';
    end if;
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
    if v_outfit.price > 0 and v_outfit.category <> 'estilo-geral' and not exists (
      select 1 from private.purchased_character_outfits
      where user_id = v_user and outfit_id = v_outfit.id
    ) then
      raise exception 'Compre este conjunto na loja antes de equipá-lo.';
    end if;
    insert into private.character_profiles (user_id, profile, revision) values (v_user, p_profile, 1)
      returning * into v_current;
    if v_outfit.category = 'estilo-geral' then
      insert into private.purchased_character_outfits (user_id, outfit_id)
        values (v_user, v_outfit.id) on conflict do nothing;
    end if;
  end if;
  insert into private.character_requests (user_id, operation_id, profile, revision, expected_cost)
    values (v_user, p_operation, p_profile, p_revision, p_expected_cost);
  return jsonb_build_object('balance', v_balance, 'profile', v_current.profile, 'revision', v_current.revision);
end $$;

commit;
