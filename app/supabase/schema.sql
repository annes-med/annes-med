-- Shared tasks between the two phones.
-- The tables are closed to everyone. The only way in is the two functions below, and both need the
-- home's secret code. Only the code's fingerprint is stored, so it cannot be read back from here.
-- After this file, add the home once:  insert into yawmi.homes values (yawmi.mark('<the code>'));

create schema if not exists yawmi;
revoke all on schema yawmi from public;

create table if not exists yawmi.homes (home text primary key);
create sequence if not exists yawmi.steps;
create table if not exists yawmi.items (
  home text not null references yawmi.homes on delete cascade,
  id text not null check (length(id) <= 60),
  data jsonb not null check (octet_length(data::text) <= 40000),
  deleted boolean not null default false,
  step bigint not null default nextval('yawmi.steps'),
  primary key (home, id)
);
create index if not exists items_step on yawmi.items (home, step);

alter table yawmi.homes enable row level security;
alter table yawmi.items enable row level security;

create or replace function yawmi.mark(code text) returns text
language sql immutable set search_path = ''
as $$ select encode(sha256(convert_to(code, 'UTF8')), 'hex') $$;

create or replace function public.yawmi_pull(code text, since bigint)
returns table (id text, data jsonb, deleted boolean, step bigint)
language plpgsql stable security definer set search_path = ''
as $$
begin
  if not exists (select 1 from yawmi.homes h where h.home = yawmi.mark(code)) then
    raise exception 'unknown home' using errcode = '28000';
  end if;
  return query
    select i.id, i.data, i.deleted, i.step from yawmi.items i
    where i.home = yawmi.mark(code) and i.step > since order by i.step limit 1000;
end $$;

create or replace function public.yawmi_push(code text, items jsonb) returns void
language plpgsql security definer set search_path = ''
as $$
begin
  if not exists (select 1 from yawmi.homes h where h.home = yawmi.mark(code)) then
    raise exception 'unknown home' using errcode = '28000';
  end if;
  if jsonb_array_length(items) > 500 then
    raise exception 'too many items';
  end if;
  -- One writer at a time, so a reader never skips a step that is still being saved
  perform pg_advisory_xact_lock(hashtext('yawmi:' || yawmi.mark(code)));
  insert into yawmi.items as i (home, id, data, deleted)
    select yawmi.mark(code), e->>'id', coalesce(e->'data', '{}'), coalesce((e->>'deleted')::boolean, false)
    from jsonb_array_elements(items) e
  on conflict (home, id) do update
    set data = excluded.data, deleted = excluded.deleted, step = nextval('yawmi.steps');
end $$;

revoke all on function public.yawmi_pull(text, bigint), public.yawmi_push(text, jsonb) from public;
grant execute on function public.yawmi_pull(text, bigint), public.yawmi_push(text, jsonb) to anon, authenticated;

-- Voice recordings of shared tasks, kept as text next to them.
create table if not exists yawmi.voices (
  home text not null references yawmi.homes on delete cascade,
  id text not null check (length(id) <= 60),
  mime text not null check (length(mime) <= 80),
  audio text not null check (length(audio) <= 6000000),
  at timestamptz not null default now(),
  primary key (home, id)
);
alter table yawmi.voices enable row level security;

create or replace function public.yawmi_voice_put(code text, voice text, mime text, audio text) returns void
language plpgsql security definer set search_path = ''
as $$
begin
  if not exists (select 1 from yawmi.homes h where h.home = yawmi.mark(code)) then
    raise exception 'unknown home' using errcode = '28000';
  end if;
  insert into yawmi.voices values (yawmi.mark(code), voice, mime, audio) on conflict do nothing;
  -- Forget recordings that no task has used for a day
  delete from yawmi.voices v where v.home = yawmi.mark(code) and v.at < now() - interval '1 day'
    and not exists (select 1 from yawmi.items i where i.home = v.home and not i.deleted and i.data->'voice'->>'id' = v.id);
end $$;

create or replace function public.yawmi_voice_get(code text, voice text)
returns table (mime text, audio text)
language plpgsql stable security definer set search_path = ''
as $$
begin
  if not exists (select 1 from yawmi.homes h where h.home = yawmi.mark(code)) then
    raise exception 'unknown home' using errcode = '28000';
  end if;
  return query select v.mime, v.audio from yawmi.voices v where v.home = yawmi.mark(code) and v.id = voice;
end $$;

revoke all on function public.yawmi_voice_put(text, text, text, text), public.yawmi_voice_get(text, text) from public;
grant execute on function public.yawmi_voice_put(text, text, text, text), public.yawmi_voice_get(text, text) to anon, authenticated;
