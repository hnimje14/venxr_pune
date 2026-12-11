-- S2 checks: check-in / check-out (AC-M1-01…03, 06–08, 12, 18). Rolled back.
-- Test offices sit far from any real office (Gulf of Guinea / Sahara), so real
-- offices can't affect the results. 0.001° of latitude ≈ 111 m.
begin;

insert into public.employees (id, email, full_name, role) values
  ('00000000-0000-0000-0000-0000000002a1', 's2-lead@example.test',  'S2 Lead',  'manager'),
  ('00000000-0000-0000-0000-0000000002a2', 's2-dev@example.test',   'S2 Dev',   'employee'),
  ('00000000-0000-0000-0000-0000000002a3', 's2-other@example.test', 'S2 Other', 'employee'),
  ('00000000-0000-0000-0000-0000000002a4', 's2-hr@example.test',    'S2 HR',    'admin');
update public.employees set manager_id = '00000000-0000-0000-0000-0000000002a1' where id = '00000000-0000-0000-0000-0000000002a2';
update public.employees set location_consent_at = now() where email like 's2-%' and email <> 's2-other@example.test';
insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000002b1', 's2-lead@example.test'),
  ('00000000-0000-0000-0000-0000000002b2', 's2-dev@example.test'),
  ('00000000-0000-0000-0000-0000000002b3', 's2-other@example.test'),
  ('00000000-0000-0000-0000-0000000002b4', 's2-hr@example.test');
insert into public.offices (id, name, latitude, longitude, radius_m) values
  ('00000000-0000-0000-0000-0000000002f1', 'S2 Office A', 5.0, 2.0, 150),
  ('00000000-0000-0000-0000-0000000002f2', 'S2 Office B', 20.0, 10.0, 300);

-- A forgotten session from yesterday, to be closed as a missed punch.
insert into public.attendance_sessions (employee_id, work_date, mode, office_id, check_in_at, status)
values ('00000000-0000-0000-0000-0000000002a2', public.today_ist() - 1, 'office',
        '00000000-0000-0000-0000-0000000002f1', now() - interval '20 hours', 'open');

set local role authenticated;

-- Employee (S2 Dev)
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000002b2","role":"authenticated"}', true);
do $$
declare
  r jsonb;
  n int;
begin
  -- Outside the fence (≈1.1 km from the centre, ≈960 m past the 150 m edge): refused with the
  -- distance to the office area (0031 onwards) and the office name.
  r := public.check_in(5.01, 2.0, 20);
  if (r->>'ok')::boolean or r->>'code' <> 'outside' or (r->>'distance_m')::int not between 900 and 1050
     or r->>'office_name' <> 'S2 Office A' then
    raise exception 'CHECK FAILED: outside check-in: %', r;
  end if;

  -- Inside but GPS too imprecise: refused.
  r := public.check_in(5.0005, 2.0, 150);
  if (r->>'ok')::boolean or r->>'code' <> 'accuracy' then raise exception 'CHECK FAILED: accuracy 150 accepted: %', r; end if;

  -- Inside (≈55 m from the centre), accuracy 20 m: accepted.
  r := public.check_in(5.0005, 2.0, 20);
  if not (r->>'ok')::boolean or r->>'code' <> 'office' then raise exception 'CHECK FAILED: inside check-in refused: %', r; end if;

  -- Yesterday's forgotten session became a missed punch worth 0 minutes.
  select count(*) into n from public.attendance_sessions
   where employee_id = public.me() and work_date = public.today_ist() - 1 and status = 'missed_punch' and minutes = 0;
  if n <> 1 then raise exception 'CHECK FAILED: stale session not closed as missed punch'; end if;

  -- A second check-in while one is open: refused.
  r := public.check_in(5.0005, 2.0, 20);
  if (r->>'ok')::boolean or r->>'code' <> 'already_in' then raise exception 'CHECK FAILED: double check-in: %', r; end if;

  -- Direct writes are refused (RPCs only).
  begin
    insert into public.attendance_sessions (employee_id, work_date, mode) values (public.me(), public.today_ist(), 'wfh');
    raise exception 'CHECK FAILED: direct insert accepted';
  exception when insufficient_privilege then null;
  end;
  update public.attendance_sessions set minutes = 999 where employee_id = public.me();
  get diagnostics n = row_count;
  if n <> 0 then raise exception 'CHECK FAILED: direct update accepted'; end if;
end $$;

-- Pretend the session started 90 minutes ago (as the database owner), then check out far away.
reset role;
update public.attendance_sessions set check_in_at = now() - interval '90 minutes'
 where employee_id = '00000000-0000-0000-0000-0000000002a2' and status = 'open';
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000002b2","role":"authenticated"}', true);
do $$
declare r jsonb;
begin
  r := public.check_out(40.0, 70.0, 500);
  if not (r->>'ok')::boolean or (r->>'minutes')::int <> 90 or (r->>'today_minutes')::int <> 90 then
    raise exception 'CHECK FAILED: check-out from anywhere / minutes: %', r;
  end if;
  r := public.check_out(5.0, 2.0, 20);
  if (r->>'ok')::boolean or r->>'code' <> 'not_in' then raise exception 'CHECK FAILED: check-out without session: %', r; end if;

  -- Check in again at Office B: a new session, recorded against the nearer office.
  r := public.check_in(20.001, 10.0, 15);
  if not (r->>'ok')::boolean or r->>'office_name' <> 'S2 Office B' then raise exception 'CHECK FAILED: second office: %', r; end if;
  if (select count(*) from public.attendance_sessions where employee_id = public.me() and work_date = public.today_ist()) <> 2 then
    raise exception 'CHECK FAILED: second session today not recorded';
  end if;
end $$;

-- Without consent: refused.
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000002b3","role":"authenticated"}', true);
do $$
declare
  r jsonb;
  n int;
begin
  r := public.check_in(5.0, 2.0, 10);
  if (r->>'ok')::boolean or r->>'code' <> 'consent' then raise exception 'CHECK FAILED: check-in without consent: %', r; end if;
  -- Can't see a colleague's sessions.
  select count(*) into n from public.attendance_sessions where employee_id = '00000000-0000-0000-0000-0000000002a2';
  if n <> 0 then raise exception 'CHECK FAILED: employee read a colleague''s sessions'; end if;
end $$;

-- The manager above sees the report's sessions; HR sees them too.
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000002b1","role":"authenticated"}', true);
do $$
begin
  if (select count(*) from public.attendance_sessions where employee_id = '00000000-0000-0000-0000-0000000002a2') < 3 then
    raise exception 'CHECK FAILED: manager cannot see report''s sessions';
  end if;
end $$;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000002b4","role":"authenticated"}', true);
do $$
begin
  if (select count(*) from public.attendance_sessions where employee_id = '00000000-0000-0000-0000-0000000002a2') < 3 then
    raise exception 'CHECK FAILED: admin cannot see sessions';
  end if;
  raise notice 'ALL CHECKS PASSED';
end $$;

rollback;
