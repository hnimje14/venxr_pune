-- Auto check-out after 30 minutes outside every office. Rolled back.
-- Retired in 0029 (decision-log #40): the rules below still hold for the function, run as the
-- owner, but signed-in users can no longer call it.
begin;

insert into public.employees (id, email, full_name, role, location_consent_at) values
  ('00000000-0000-0000-0000-0000000012a1', 'ac-dev@example.test', 'AC Dev', 'employee', now()),
  ('00000000-0000-0000-0000-0000000012a2', 'ac-wfh@example.test', 'AC Wfh', 'employee', now());
insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000012b1', 'ac-dev@example.test'),
  ('00000000-0000-0000-0000-0000000012b2', 'ac-wfh@example.test');
-- Far from any real office (Gulf of Guinea). 0.001° ≈ 111 m.
insert into public.offices (name, latitude, longitude, radius_m) values ('AC Office', 5.0, 2.0, 150);

-- An office session that started 2 hours ago, and a WFH session for the other person.
insert into public.attendance_sessions (employee_id, work_date, mode, check_in_at, status) values
  ('00000000-0000-0000-0000-0000000012a1', public.ist_today(), 'office', now() - interval '2 hours', 'open'),
  ('00000000-0000-0000-0000-0000000012a2', public.ist_today(), 'wfh',    now() - interval '2 hours', 'open');

select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000012b1","role":"authenticated"}', true);
do $$
declare r jsonb;
begin
  -- Outside for only 10 minutes: not yet.
  r := public.auto_check_out(5.02, 2.0, 20, now() - interval '10 minutes');
  if r->>'code' <> 'too_soon' then raise exception 'CHECK FAILED: 10 minutes accepted: %', r; end if;
  -- Claims to be outside, but the position is inside the office: refused.
  r := public.auto_check_out(5.0005, 2.0, 20, now() - interval '40 minutes');
  if r->>'code' <> 'inside' then raise exception 'CHECK FAILED: inside position accepted: %', r; end if;
  -- Just outside the radius but within GPS error of it: still counts as inside.
  r := public.auto_check_out(5.0015, 2.0, 60, now() - interval '40 minutes');
  if r->>'code' <> 'inside' then raise exception 'CHECK FAILED: GPS margin ignored: %', r; end if;
  -- Imprecise GPS: refused.
  r := public.auto_check_out(5.02, 2.0, 150, now() - interval '40 minutes');
  if r->>'code' <> 'accuracy' then raise exception 'CHECK FAILED: imprecise GPS accepted: %', r; end if;
  -- "Left" before checking in, or in the future: refused.
  r := public.auto_check_out(5.02, 2.0, 20, now() - interval '3 hours');
  if r->>'code' <> 'bad_time' then raise exception 'CHECK FAILED: left before check-in accepted: %', r; end if;
  r := public.auto_check_out(5.02, 2.0, 20, now() + interval '5 minutes');
  if r->>'code' <> 'bad_time' then raise exception 'CHECK FAILED: future time accepted: %', r; end if;

  -- Outside (≈2.2 km away) for 40 minutes: checked out at the time they left → 80 minutes worked.
  r := public.auto_check_out(5.02, 2.0, 20, now() - interval '40 minutes');
  if not (r->>'ok')::boolean or (r->>'minutes')::int <> 80 then raise exception 'CHECK FAILED: auto check-out: %', r; end if;
  if not exists (select 1 from public.attendance_sessions where employee_id = public.me() and status = 'closed'
                   and auto_checked_out and minutes = 80 and check_out_at = now() - interval '40 minutes') then
    raise exception 'CHECK FAILED: session not closed at the time they left';
  end if;
  r := public.auto_check_out(5.02, 2.0, 20, now() - interval '40 minutes');
  if r->>'code' <> 'not_in' then raise exception 'CHECK FAILED: second auto check-out: %', r; end if;
end $$;

-- WFH sessions are never auto-closed.
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000012b2","role":"authenticated"}', true);
do $$
declare r jsonb;
begin
  r := public.auto_check_out(5.02, 2.0, 20, now() - interval '40 minutes');
  if r->>'code' <> 'wfh' then raise exception 'CHECK FAILED: WFH session auto-closed: %', r; end if;
end $$;

-- Retired (0029): a signed-in user can't call it any more.
set local role authenticated;
do $$
begin
  perform public.auto_check_out(5.02, 2.0, 20, now() - interval '40 minutes');
  raise exception 'CHECK FAILED: auto check-out still callable';
exception when insufficient_privilege then
  raise notice 'ALL CHECKS PASSED';
end $$;
rollback;
