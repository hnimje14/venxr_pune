-- The "return to the office" timer (decision-log #51): reminders while outside, check-out
-- after 2 minutes, then no check-in again today until HR allows it. Rolled back.
begin;

insert into public.employees (id, email, full_name, role, location_consent_at) values
  ('00000000-0000-0000-0000-0000000035a1', 'lt-dev@example.test', 'LT Dev', 'employee', now()),
  ('00000000-0000-0000-0000-0000000035a2', 'lt-hr@example.test',  'LT HR',  'admin',    now());
insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000035b1', 'lt-dev@example.test'),
  ('00000000-0000-0000-0000-0000000035b2', 'lt-hr@example.test');
-- A 40 m x 63 m rectangle far from any real office (South Atlantic). 0.0001° lat ≈ 11.1 m.
insert into public.offices (name, latitude, longitude, radius_m, corners) values
  ('LT Office', -40.00018, -30.000284, 36,
   '[[-40.0, -30.0], [-40.00036, -30.0], [-40.00036, -30.000568], [-40.0, -30.000568]]');
-- Checked in 30 minutes ago.
insert into public.attendance_sessions (employee_id, work_date, mode, office_id, check_in_at, status)
select '00000000-0000-0000-0000-0000000035a1', public.today_ist(), 'office', id, now() - interval '30 minutes', 'open'
  from public.offices where name = 'LT Office';

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000035b1","role":"authenticated"}', true);
do $$
declare r jsonb; n int;
begin
  -- Still inside: no reminder.
  r := public.report_outside(-40.00018, -30.000284, 10, now() - interval '30 seconds');
  if r->>'code' <> 'inside' then raise exception 'CHECK FAILED: reminder while inside: %', r; end if;

  -- 200 m away for 30 s: reminded, 2 minutes left; HR told once.
  r := public.report_outside(-40.002, -30.000284, 10, now() - interval '30 seconds');
  if r->>'code' <> 'reminded' or (r->>'minutes_left')::int <> 2 then raise exception 'CHECK FAILED: first reminder: %', r; end if;
  r := public.report_outside(-40.002, -30.000284, 10, now() - interval '30 seconds');
  select count(*) into n from public.notifications where recipient_id = public.me() and kind = 'left_office_reminder';
  if n <> 1 then raise exception 'CHECK FAILED: reminders not limited to one a minute: %', n; end if;

  -- Not 2 minutes yet: not checked out.
  r := public.auto_check_out(-40.002, -30.000284, 10, now() - interval '90 seconds');
  if r->>'code' <> 'too_soon' then raise exception 'CHECK FAILED: checked out before 2 min: %', r; end if;

  -- 2½ minutes: checked out at the time they left.
  r := public.auto_check_out(-40.002, -30.000284, 10, now() - interval '150 seconds');
  if r->>'code' <> 'auto_closed' then raise exception 'CHECK FAILED: not checked out after 2 min: %', r; end if;
  if not exists (select 1 from public.notifications where recipient_id = public.me() and kind = 'left_office_checked_out') then
    raise exception 'CHECK FAILED: employee not told about the check-out';
  end if;

  -- Back inside, a precise reading: still refused for today.
  r := public.check_in(-40.00018, -30.000284, 10);
  if r->>'code' <> 'locked' then raise exception 'CHECK FAILED: re-check-in allowed after the timer: %', r; end if;

  -- Only HR can unlock.
  begin
    perform public.unlock_check_in(public.me());
    raise exception 'CHECK FAILED: employee unlocked themselves';
  exception when others then
    if sqlerrm like 'CHECK FAILED%' then raise; end if;
  end;
end $$;

-- HR was told when they left and when they were checked out, and unlocks them.
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000035b2","role":"authenticated"}', true);
do $$
declare r jsonb;
begin
  if not exists (select 1 from public.notifications where recipient_id = public.me() and kind = 'left_office_alert'
                   and actor_id = '00000000-0000-0000-0000-0000000035a1') then
    raise exception 'CHECK FAILED: HR not told when they left';
  end if;
  if not exists (select 1 from public.notifications where recipient_id = public.me() and kind = 'left_office_checked_out'
                   and actor_id = '00000000-0000-0000-0000-0000000035a1') then
    raise exception 'CHECK FAILED: HR not told about the check-out';
  end if;
  r := public.unlock_check_in('00000000-0000-0000-0000-0000000035a1');
  if not (r->>'ok')::boolean then raise exception 'CHECK FAILED: HR unlock: %', r; end if;
end $$;

select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000035b1","role":"authenticated"}', true);
do $$
declare r jsonb;
begin
  r := public.check_in(-40.00018, -30.000284, 10);
  if r->>'code' <> 'office' then raise exception 'CHECK FAILED: check-in after HR unlock: %', r; end if;
  raise notice 'ALL CHECKS PASSED';
end $$;

rollback;
