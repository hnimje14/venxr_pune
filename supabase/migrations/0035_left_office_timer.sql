-- Venxr People: the "return to the office" timer (decision-log #51; replaces #47's one-minute wait).
--
-- * When someone checked in at the office leaves the rectangle, the phone reports it about
--   once a minute (report_outside). The first report tells HR; each report reminds the
--   employee to come back.
-- * After 2 minutes outside they are checked out at the time they left (auto_check_out), the
--   employee and HR are told, and check-in stays blocked for the rest of the day.
-- * HR (admin, HR exec, super-admin) can allow check-in again for that day (unlock_check_in).
-- Keep AUTO_CHECKOUT_SECONDS in src/lib/geo.ts in sync.

alter table public.notifications drop constraint if exists notifications_kind_check;
alter table public.notifications add constraint notifications_kind_check check (kind = any (array[
  'request_submitted',
  'request_approved',
  'request_rejected',
  'request_question',
  'request_reply',
  'expense_submitted',
  'expense_approved',
  'expense_rejected',
  'expense_paid',
  'badge_awarded',
  'badge_nominated',
  'birthday_today',
  'payslip_published',
  'salary_window_open',
  'missed_punch_reminder',
  'attendance_corrected',
  'appraisal_scheduled',
  'appraisal_self_submitted',
  'appraisal_manager_submitted',
  'appraisal_closed',
  'meeting_proposed',
  'meeting_accepted',
  'meeting_declined',
  'meeting_cancelled',
  'left_office_reminder',  -- to the employee, each minute outside; detail = minutes left
  'left_office_alert',     -- to HR when someone leaves; actor = the employee
  'left_office_checked_out' -- to the employee and HR when the timer ran out; actor = the employee
]));

-- HR's "allow check-in again" for one day. Covers every auto check-out before unlocked_at.
create table if not exists public.attendance_unlocks (
  employee_id uuid not null references public.employees (id) on delete cascade,
  work_date   date not null,
  unlocked_by uuid references public.employees (id) on delete set null,
  unlocked_at timestamptz not null default now(),
  primary key (employee_id, work_date)
);
alter table public.attendance_unlocks enable row level security;
create policy attendance_unlocks_read on public.attendance_unlocks for select to authenticated
  using (employee_id = me() or my_role() in ('admin', 'hr_exec', 'super_admin'));

-- Locked out of check-in today: auto checked out after leaving, and HR hasn't unlocked since.
create or replace function public.checkin_locked(p_employee uuid, p_day date) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from attendance_sessions s
     where s.employee_id = p_employee and s.work_date = p_day and s.auto_checked_out
       and s.check_out_at > coalesce((select u.unlocked_at from attendance_unlocks u
                                       where u.employee_id = p_employee and u.work_date = p_day), '-infinity'))
$$;
revoke execute on function public.checkin_locked(uuid, date) from public, anon;
grant execute on function public.checkin_locked(uuid, date) to authenticated;

create or replace function public._notify_hr(p_kind text, p_actor uuid, p_detail text) returns void
language sql security definer set search_path = public as $$
  insert into notifications (recipient_id, kind, actor_id, detail)
  select e.id, p_kind, p_actor, p_detail from employees e
   where e.active and e.role in ('admin', 'hr_exec') and e.id <> p_actor
$$;
revoke execute on function public._notify_hr(text, uuid, text) from public, anon, authenticated;

-- check_in as in 0034, refusing anyone locked out today.
create or replace function public.check_in(p_lat double precision, p_lng double precision, p_accuracy double precision)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  k_max_accuracy constant double precision := 30;
  k_edge_allowance constant double precision := 20;
  v_me uuid := me();
  v_consent timestamptz;
  v_today date := today_ist();
  v_office record;
  v_wfh boolean;
  v_id uuid;
begin
  if v_me is null then
    raise exception 'Not signed in as an active employee';
  end if;
  if p_lat is null or p_lng is null or p_lat not between -90 and 90 or p_lng not between -180 and 180 then
    return jsonb_build_object('ok', false, 'code', 'bad_location', 'message', 'Your phone sent an invalid location. Try again.');
  end if;

  select location_consent_at into v_consent from employees where id = v_me;
  if v_consent is null then
    return jsonb_build_object('ok', false, 'code', 'consent', 'message', 'Allow location use for attendance first.');
  end if;

  perform close_missed_punches(v_me);

  if exists (select 1 from attendance_sessions where employee_id = v_me and status = 'open') then
    return jsonb_build_object('ok', false, 'code', 'already_in', 'message', 'You are already checked in.');
  end if;
  if checkin_locked(v_me, v_today) then
    return jsonb_build_object('ok', false, 'code', 'locked',
      'message', 'You left the office for more than 2 minutes and were checked out. Ask HR to allow check-in again today.');
  end if;

  v_wfh := has_approved_wfh(v_me, v_today);

  select o.id, o.name, office_outside_m(o, p_lat, p_lng) as outside
    into v_office
    from offices o
   order by office_outside_m(o, p_lat, p_lng)
   limit 1;

  if v_office.id is not null and coalesce(p_accuracy, 1e9) <= k_max_accuracy
     and v_office.outside <= least(coalesce(p_accuracy, 0), k_edge_allowance) then
    insert into attendance_sessions (employee_id, work_date, mode, office_id, check_in_lat, check_in_lng, check_in_accuracy_m)
    values (v_me, v_today, 'office', v_office.id, p_lat, p_lng, p_accuracy)
    returning id into v_id;
    return jsonb_build_object('ok', true, 'code', 'office', 'session_id', v_id, 'office_name', v_office.name,
                              'distance_m', round(greatest(v_office.outside, 0)));
  end if;

  if v_wfh then
    insert into attendance_sessions (employee_id, work_date, mode, check_in_lat, check_in_lng, check_in_accuracy_m)
    values (v_me, v_today, 'wfh', p_lat, p_lng, p_accuracy)
    returning id into v_id;
    return jsonb_build_object('ok', true, 'code', 'wfh', 'session_id', v_id);
  end if;

  if v_office.id is null then
    return jsonb_build_object('ok', false, 'code', 'no_office', 'message', 'No office location is set up yet. Ask your super-admin.');
  end if;
  if coalesce(p_accuracy, 1e9) > k_max_accuracy then
    return jsonb_build_object('ok', false, 'code', 'accuracy', 'accuracy_m', round(coalesce(p_accuracy, -1)),
                              'max_accuracy_m', k_max_accuracy,
                              'message', 'Location isn''t precise enough. Move near a window and try again.');
  end if;
  return jsonb_build_object('ok', false, 'code', 'outside', 'office_name', v_office.name,
                            'distance_m', round(greatest(v_office.outside, 0)),
                            'message', 'You are outside the office area.');
end $$;
revoke execute on function public.check_in(double precision, double precision, double precision) from public, anon;
grant execute on function public.check_in(double precision, double precision, double precision) to authenticated;

-- Shared checks for report_outside and auto_check_out: an open office session, a sane
-- "left at" time, and a reading clearly outside every office even allowing for GPS error.
create or replace function public._outside_check(
  p_session attendance_sessions, p_lat double precision, p_lng double precision, p_accuracy double precision, p_outside_since timestamptz)
returns jsonb language plpgsql stable security definer set search_path = public as $$
begin
  if p_session.mode <> 'office' then
    return jsonb_build_object('ok', false, 'code', 'wfh', 'message', 'WFH sessions are not checked out automatically.');
  end if;
  if p_outside_since is null or p_outside_since < p_session.check_in_at or p_outside_since > now() then
    return jsonb_build_object('ok', false, 'code', 'bad_time', 'message', 'The time you left is not valid.');
  end if;
  if p_lat is null or p_lng is null or coalesce(p_accuracy, 1e9) > 100 then
    return jsonb_build_object('ok', false, 'code', 'accuracy', 'message', 'Location isn''t precise enough to be sure you left.');
  end if;
  if exists (select 1 from offices o where office_outside_m(o, p_lat, p_lng) - p_accuracy <= 0) then
    return jsonb_build_object('ok', false, 'code', 'inside', 'message', 'You are still at an office.');
  end if;
  return null;
end $$;
revoke execute on function public._outside_check(attendance_sessions, double precision, double precision, double precision, timestamptz)
  from public, anon, authenticated;

-- The phone, about once a minute while outside: remind the employee; tell HR once per exit.
create or replace function public.report_outside(
  p_lat double precision, p_lng double precision, p_accuracy double precision, p_outside_since timestamptz)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_me uuid := me();
  v_session attendance_sessions;
  v_refused jsonb;
  v_left integer;
begin
  if v_me is null then
    raise exception 'Not signed in as an active employee';
  end if;
  select * into v_session from attendance_sessions where employee_id = v_me and status = 'open';
  if not found then
    return jsonb_build_object('ok', false, 'code', 'not_in', 'message', 'You are not checked in.');
  end if;
  v_refused := _outside_check(v_session, p_lat, p_lng, p_accuracy, p_outside_since);
  if v_refused is not null then
    return v_refused;
  end if;

  v_left := greatest(0, ceil(2 - extract(epoch from (now() - p_outside_since)) / 60))::int;
  -- HR once per exit; the employee at most once every 50 seconds.
  if not exists (select 1 from notifications where kind = 'left_office_alert' and actor_id = v_me
                   and created_at >= p_outside_since) then
    perform _notify_hr('left_office_alert', v_me, to_char(p_outside_since at time zone 'Asia/Kolkata', 'HH24:MI'));
  end if;
  if not exists (select 1 from notifications where kind = 'left_office_reminder' and recipient_id = v_me
                   and created_at > now() - interval '50 seconds') then
    insert into notifications (recipient_id, kind, detail) values (v_me, 'left_office_reminder', v_left::text);
  end if;
  return jsonb_build_object('ok', true, 'code', 'reminded', 'minutes_left', v_left);
end $$;
revoke execute on function public.report_outside(double precision, double precision, double precision, timestamptz) from public, anon;
grant execute on function public.report_outside(double precision, double precision, double precision, timestamptz) to authenticated;

-- After 2 minutes outside: checked out at the time they left, told, and locked for the day.
create or replace function public.auto_check_out(
  p_lat double precision, p_lng double precision, p_accuracy double precision, p_outside_since timestamptz)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_me      uuid := me();
  v_session attendance_sessions;
  v_refused jsonb;
  v_minutes integer;
  v_at      text;
begin
  if v_me is null then
    raise exception 'Not signed in as an active employee';
  end if;

  select * into v_session from attendance_sessions where employee_id = v_me and status = 'open' for update;
  if not found then
    return jsonb_build_object('ok', false, 'code', 'not_in', 'message', 'You are not checked in.');
  end if;
  if v_session.mode = 'office' and p_outside_since is not null and p_outside_since <= now()
     and now() - p_outside_since < interval '110 seconds' then
    return jsonb_build_object('ok', false, 'code', 'too_soon', 'message', 'Not outside for 2 minutes yet.');
  end if;
  v_refused := _outside_check(v_session, p_lat, p_lng, p_accuracy, p_outside_since);
  if v_refused is not null then
    return v_refused;
  end if;

  v_minutes := floor(extract(epoch from (p_outside_since - v_session.check_in_at)) / 60);
  update attendance_sessions
     set check_out_at = p_outside_since, check_out_lat = p_lat, check_out_lng = p_lng,
         check_out_accuracy_m = p_accuracy, status = 'closed', minutes = v_minutes, auto_checked_out = true
   where id = v_session.id;

  v_at := to_char(p_outside_since at time zone 'Asia/Kolkata', 'HH24:MI');
  insert into notifications (recipient_id, kind, actor_id, detail) values (v_me, 'left_office_checked_out', v_me, v_at);
  perform _notify_hr('left_office_checked_out', v_me, v_at);

  return jsonb_build_object('ok', true, 'code', 'auto_closed', 'minutes', v_minutes, 'checked_out_at', p_outside_since);
end $$;
revoke execute on function public.auto_check_out(double precision, double precision, double precision, timestamptz) from public, anon;
grant execute on function public.auto_check_out(double precision, double precision, double precision, timestamptz) to authenticated;

-- HR allows someone to check in again today after the timer ran out.
create or replace function public.unlock_check_in(p_employee uuid) returns jsonb
language plpgsql security definer set search_path = public as $$
declare v_me uuid := me();
begin
  if v_me is null or my_role() not in ('admin', 'hr_exec', 'super_admin') then
    raise exception 'Only HR can allow check-in again';
  end if;
  insert into attendance_unlocks (employee_id, work_date, unlocked_by)
  values (p_employee, today_ist(), v_me)
  on conflict (employee_id, work_date) do update set unlocked_by = excluded.unlocked_by, unlocked_at = now();
  return jsonb_build_object('ok', true);
end $$;
revoke execute on function public.unlock_check_in(uuid) from public, anon;
grant execute on function public.unlock_check_in(uuid) to authenticated;
