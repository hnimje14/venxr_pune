-- Venxr People: a meeting link on 1:1s (e.g. Microsoft Teams), and auto check-out retired
-- (decision-log #40, #41; AC-M3-13, AC-M1-29). From UAT: an employee asked for the Teams
-- link on the invite, and didn't want location read while the app is open.

-- ---------------------------------------------------------------------------
-- 1:1 meeting link: https only, set when proposing or added later by either person.
-- ---------------------------------------------------------------------------
alter table public.one_on_ones
  add column meeting_link text check (meeting_link is null or (meeting_link ~ '^https://\S+$' and length(meeting_link) <= 500));

create or replace function public._clean_meeting_link(p_link text) returns text
language plpgsql immutable set search_path = public as $$
declare v text := nullif(trim(coalesce(p_link, '')), '');
begin
  if v is not null and (v !~ '^https://\S+$' or length(v) > 500) then
    raise exception 'Paste the full meeting link, starting with https://';
  end if;
  return v;
end $$;

drop function if exists public.propose_one_on_one(uuid, timestamptz, integer, text);
create or replace function public.propose_one_on_one(
  p_with uuid, p_starts timestamptz, p_minutes integer, p_agenda text default null, p_link text default null)
returns uuid language plpgsql security definer set search_path = public as $$
declare
  v_me   uuid := me();
  v_id   uuid;
  v_link text := _clean_meeting_link(p_link);
begin
  if v_me is null then raise exception 'Sign in again to continue.' using errcode = 'insufficient_privilege'; end if;
  if not exists (select 1 from employees where id = p_with and active and manager_id = v_me)
     and not exists (select 1 from employees me_row join employees m on m.id = me_row.manager_id and m.active
                      where me_row.id = v_me and me_row.manager_id = p_with) then
    raise exception '1:1s are between a manager and their direct report.' using errcode = 'insufficient_privilege';
  end if;
  if p_starts is null or p_starts <= now() then raise exception 'Pick a time in the future.'; end if;
  if p_starts > now() + interval '90 days' then raise exception 'Schedule within the next 90 days.'; end if;
  if p_minutes is null or p_minutes not between 15 and 120 then raise exception 'A 1:1 lasts 15 minutes to 2 hours.'; end if;
  if exists (
    select 1 from one_on_ones o
     where o.status in ('proposed', 'accepted')
       and (v_me in (o.organiser_id, o.attendee_id) or p_with in (o.organiser_id, o.attendee_id))
       and tstzrange(o.starts_at, o.starts_at + make_interval(mins => o.minutes)) && tstzrange(p_starts, p_starts + make_interval(mins => p_minutes))
  ) then
    raise exception 'One of you already has a 1:1 at that time.';
  end if;

  insert into one_on_ones (organiser_id, attendee_id, starts_at, minutes, agenda, meeting_link)
  values (v_me, p_with, p_starts, p_minutes, nullif(trim(coalesce(p_agenda, '')), ''), v_link)
  returning id into v_id;
  insert into notifications (recipient_id, meeting_id, kind, actor_id) values (p_with, v_id, 'meeting_proposed', v_me);
  return v_id;
end $$;

-- Either person adds or changes the link while the 1:1 is still on (a Teams link is often made later).
create or replace function public.set_one_on_one_link(p_id uuid, p_link text) returns void
language plpgsql security definer set search_path = public as $$
declare o one_on_ones;
begin
  select * into o from one_on_ones where id = p_id for update;
  if not found or me() is null or me() not in (o.organiser_id, o.attendee_id) then
    raise exception 'That 1:1 isn''t yours.' using errcode = 'insufficient_privilege';
  end if;
  if o.status not in ('proposed', 'accepted') or o.starts_at + make_interval(mins => o.minutes) < now() then
    raise exception 'This 1:1 is no longer on.';
  end if;
  update one_on_ones set meeting_link = _clean_meeting_link(p_link) where id = p_id;
end $$;

revoke execute on function public._clean_meeting_link(text) from public, anon;
revoke execute on function public.propose_one_on_one(uuid, timestamptz, integer, text, text) from public, anon;
revoke execute on function public.set_one_on_one_link(uuid, text) from public, anon;
grant execute on function public.propose_one_on_one(uuid, timestamptz, integer, text, text) to authenticated;
grant execute on function public.set_one_on_one_link(uuid, text) to authenticated;

-- ---------------------------------------------------------------------------
-- Auto check-out: the app no longer calls it. Keep the column (past sessions stay tagged
-- "Auto out") but refuse new calls, so an old cached app can't keep doing it.
-- ---------------------------------------------------------------------------
revoke execute on function public.auto_check_out(double precision, double precision, double precision, timestamptz) from authenticated;
