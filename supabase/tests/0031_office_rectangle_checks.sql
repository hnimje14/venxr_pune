-- Rectangular office geofence and one-minute auto check-out (decision-log #47). Rolled back.
begin;

insert into public.employees (id, email, full_name, role, location_consent_at) values
  ('00000000-0000-0000-0000-0000000031a1', 'rect-dev@example.test', 'Rect Dev', 'employee', now()),
  ('00000000-0000-0000-0000-0000000031a2', 'rect-two@example.test', 'Rect Two', 'employee', now());
insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000031b1', 'rect-dev@example.test'),
  ('00000000-0000-0000-0000-0000000031b2', 'rect-two@example.test');
-- A 40 m x 60 m rectangle far from any real office (South Atlantic). 0.0001° lat ≈ 11.1 m.
insert into public.offices (name, latitude, longitude, radius_m, corners) values
  ('Rect Office', -20.00018, -10.000284, 36,
   '[[-20.0, -10.0], [-20.00036, -10.0], [-20.00036, -10.000568], [-20.0, -10.000568]]');

-- Distances: inside is negative, outside roughly the metres to the nearest edge.
do $$
declare o public.offices; d double precision;
begin
  select * into o from public.offices where name = 'Rect Office';
  d := public.office_outside_m(o, -20.00018, -10.000284);
  if d > -15 then raise exception 'CHECK FAILED: centre not inside: %', d; end if;
  d := public.office_outside_m(o, -20.00018 + 0.00036, -10.000284); -- ~20 m north of the north edge
  if d < 18 or d > 22 then raise exception 'CHECK FAILED: 20 m outside measured as %', d; end if;
end $$;

set local role authenticated;

-- Check-in: inside works; ~100 m outside is refused with the distance to the area.
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000031b1","role":"authenticated"}', true);
do $$
declare r jsonb;
begin
  r := public.check_in(-20.0009, -10.000284, 15);
  if r->>'code' <> 'outside' then raise exception 'CHECK FAILED: check-in 60 m outside the rectangle: %', r; end if;
  r := public.check_in(-20.00018, -10.000284, 15);
  if r->>'code' <> 'office' then raise exception 'CHECK FAILED: check-in inside the rectangle: %', r; end if;
end $$;

-- Auto check-out: not before ~a minute, not while within GPS error of the edge, then yes.
-- (now() is fixed inside a transaction, so the check-in is moved 10 minutes back first.)
reset role;
update public.attendance_sessions set check_in_at = now() - interval '10 minutes'
 where employee_id = '00000000-0000-0000-0000-0000000031a1' and status = 'open';
set local role authenticated;
do $$
declare r jsonb;
begin
  r := public.auto_check_out(-20.0012, -10.000284, 15, now() - interval '20 seconds');
  if r->>'code' <> 'too_soon' then raise exception 'CHECK FAILED: 20 s accepted: %', r; end if;
  r := public.auto_check_out(-20.00018 + 0.00036, -10.000284, 40, now() - interval '2 minutes');
  if r->>'code' <> 'inside' then raise exception 'CHECK FAILED: GPS margin ignored: %', r; end if;
end $$;
do $$
declare r jsonb;
begin
  r := public.auto_check_out(-20.0012, -10.000284, 15, now() - interval '70 seconds');
  if not (r->>'ok')::boolean then raise exception 'CHECK FAILED: auto check-out after 70 s: %', r; end if;
end $$;

-- An office without corners still uses its radius.
reset role;
insert into public.offices (name, latitude, longitude, radius_m) values ('Round Office', -21.0, -11.0, 100);
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000031b2","role":"authenticated"}', true);
do $$
declare r jsonb;
begin
  r := public.check_in(-21.0005, -11.0, 15);
  if r->>'code' <> 'office' then raise exception 'CHECK FAILED: radius office check-in: %', r; end if;
  raise notice 'ALL CHECKS PASSED';
end $$;

rollback;
