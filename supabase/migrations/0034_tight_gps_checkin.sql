-- Venxr People: tighter GPS check-in (decision-log #48). Nobody 100–200 m from the office
-- may check in, using GPS only.
--
-- * A reading must be accurate to 30 m or better (was 100 m). A vague reading is never let
--   through; the phone keeps trying for up to 15 s and sends its best one.
-- * The point may be at most 20 m outside the office area, and no further than its own
--   accuracy (was 30 m).
-- So the furthest reported point that can ever be accepted is 20 m beyond the edge.
-- Auto check-out (0031) is unchanged. Keep the numbers in sync with src/lib/geo.ts.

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

  -- Approved WFH: anywhere, however precise the reading.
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
