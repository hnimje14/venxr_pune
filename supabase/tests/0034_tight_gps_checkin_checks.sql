-- Tighter GPS check-in (decision-log #48): accuracy 30 m or better, at most 20 m beyond the
-- edge, so nobody 100–200 m away gets in. Rolled back.
begin;

insert into public.employees (id, email, full_name, role, location_consent_at) values
  ('00000000-0000-0000-0000-0000000034a1', 'gps-dev@example.test', 'GPS Dev', 'employee', now());
insert into auth.users (id, email) values ('00000000-0000-0000-0000-0000000034b1', 'gps-dev@example.test');
-- A 40 m x 63 m rectangle far from any real office (South Atlantic). 0.0001° lat ≈ 11.1 m.
insert into public.offices (name, latitude, longitude, radius_m, corners) values
  ('GPS Office', -30.00018, -20.000284, 36,
   '[[-30.0, -20.0], [-30.00036, -20.0], [-30.00036, -20.000568], [-30.0, -20.000568]]');

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000034b1","role":"authenticated"}', true);

-- Refused: a vague reading even at the centre; 100 m and 200 m away whatever the accuracy;
-- 25 m beyond the edge (allowance is 20 m); 15 m beyond with a 10 m reading (beyond its accuracy).
do $$
declare r jsonb;
begin
  r := public.check_in(-30.00018, -20.000284, 35);
  if r->>'code' <> 'accuracy' or (r->>'max_accuracy_m')::int <> 30 then raise exception 'CHECK FAILED: 35 m reading accepted: %', r; end if;
  r := public.check_in(-30.00108, -20.000284, 30);           -- 100 m south of the centre
  if r->>'code' <> 'outside' then raise exception 'CHECK FAILED: 100 m away accepted: %', r; end if;
  r := public.check_in(-30.00198, -20.000284, 5);            -- 200 m south of the centre
  if r->>'code' <> 'outside' then raise exception 'CHECK FAILED: 200 m away accepted: %', r; end if;
  r := public.check_in(-30.0 + 0.000225, -20.000284, 30);    -- ~25 m north of the north edge
  if r->>'code' <> 'outside' then raise exception 'CHECK FAILED: 25 m beyond the edge accepted: %', r; end if;
  r := public.check_in(-30.0 + 0.000135, -20.000284, 10);    -- ~15 m beyond, reading says ±10 m
  if r->>'code' <> 'outside' then raise exception 'CHECK FAILED: beyond its own accuracy accepted: %', r; end if;
end $$;

-- Accepted: 15 m beyond the edge with a ±20 m reading (within the allowance and its accuracy).
do $$
declare r jsonb;
begin
  r := public.check_in(-30.0 + 0.000135, -20.000284, 20);
  if r->>'code' <> 'office' then raise exception 'CHECK FAILED: 15 m beyond the edge at ±20 m refused: %', r; end if;
end $$;

-- Approved WFH still checks in from anywhere, even with a vague reading.
reset role;
update public.attendance_sessions set status = 'closed', check_out_at = now(), minutes = 0
 where employee_id = '00000000-0000-0000-0000-0000000034a1' and status = 'open';
delete from public.attendance_sessions where employee_id = '00000000-0000-0000-0000-0000000034a1';
with r as (
  insert into public.requests (kind, requester_id, reason, start_date, end_date, days, status)
  values ('wfh', '00000000-0000-0000-0000-0000000034a1', 'GPS check', public.today_ist(), public.today_ist(), 1, 'approved')
  returning id)
insert into public.request_days (request_id, day, portion) select id, public.today_ist(), 1 from r;
set local role authenticated;
do $$
declare r jsonb;
begin
  r := public.check_in(-31.5, -21.5, 80);
  if r->>'code' <> 'wfh' then raise exception 'CHECK FAILED: approved WFH refused: %', r; end if;
  raise notice 'ALL CHECKS PASSED';
end $$;

rollback;
