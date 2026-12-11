-- 1:1 meeting links (AC-M3-13) and auto check-out retired (AC-M1-29). Rolled back.
begin;

insert into public.employees (id, email, full_name, role, manager_id, joining_date) values
  ('00000000-0000-0000-0000-0000000029a1', 'ml-mgr@example.test',  'ML Mgr',  'manager',  null, '2020-01-01'),
  ('00000000-0000-0000-0000-0000000029a2', 'ml-dev@example.test',  'ML Dev',  'employee', '00000000-0000-0000-0000-0000000029a1', '2020-01-01'),
  ('00000000-0000-0000-0000-0000000029a3', 'ml-peer@example.test', 'ML Peer', 'employee', '00000000-0000-0000-0000-0000000029a1', '2020-01-01');
insert into auth.users (id, email)
select ('00000000-0000-0000-0000-0000000029b' || substr(id::text, 36, 1))::uuid, email
  from public.employees where email like 'ml-%@example.test';

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000029b1","role":"authenticated"}', true);
do $$
declare v_id uuid;
begin
  -- A Teams link is kept with the invite.
  v_id := public.propose_one_on_one('00000000-0000-0000-0000-0000000029a2', now() + interval '1 day', 30, 'Weekly',
                                    'https://teams.microsoft.com/l/meetup-join/abc');
  perform set_config('ml.m1', v_id::text, false);
  if (select meeting_link from public.one_on_ones where id = v_id) <> 'https://teams.microsoft.com/l/meetup-join/abc' then
    raise exception 'CHECK FAILED: link not saved';
  end if;
  -- Not a link: refused.
  begin perform public.propose_one_on_one('00000000-0000-0000-0000-0000000029a3', now() + interval '2 days', 30, null, 'teams meeting');
        raise exception 'CHECK FAILED: non-https link accepted';
  exception when raise_exception then if sqlerrm like 'CHECK FAILED%' then raise; end if; end;
  -- The old 4-argument call still works, with no link.
  v_id := public.propose_one_on_one('00000000-0000-0000-0000-0000000029a3', now() + interval '3 days', 30, 'No link');
  if (select meeting_link from public.one_on_ones where id = v_id) is not null then raise exception 'CHECK FAILED: phantom link'; end if;
end $$;

-- The other person can add or change the link; someone outside the pair can't.
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000029b2","role":"authenticated"}', true);
do $$
begin
  perform public.set_one_on_one_link(current_setting('ml.m1')::uuid, 'https://teams.microsoft.com/l/meetup-join/xyz');
  if (select meeting_link from public.one_on_ones where id = current_setting('ml.m1')::uuid) <> 'https://teams.microsoft.com/l/meetup-join/xyz' then
    raise exception 'CHECK FAILED: attendee could not change the link';
  end if;
end $$;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000029b3","role":"authenticated"}', true);
do $$
begin
  begin perform public.set_one_on_one_link(current_setting('ml.m1')::uuid, 'https://evil.example/x');
        raise exception 'CHECK FAILED: outsider changed the link';
  exception when insufficient_privilege then null; end;
end $$;

-- Auto check-out can't be called by signed-in users any more.
do $$
begin
  perform public.auto_check_out(18.5, 73.8, 20, now() - interval '40 minutes');
  raise exception 'CHECK FAILED: auto check-out still callable';
exception when insufficient_privilege then
  raise notice 'ALL CHECKS PASSED';
end $$;

rollback;
