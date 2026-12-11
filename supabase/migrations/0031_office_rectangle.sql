-- Venxr People: rectangular office geofence + fast automatic check-out (mentor feedback,
-- decision-log #47, reverses #40).
--
-- The super-admin can give an office four corners (a rectangle drawn tightly around the
-- building) instead of a centre and radius. Check-in is allowed inside the rectangle;
-- while someone is checked in at the office with the app open, the phone watches
-- location and checks them out about a minute after they leave it. The server re-checks
-- every check-out. Offices without corners keep working with the centre + radius.

alter table public.offices
  add column corners jsonb
    check (corners is null or (jsonb_typeof(corners) = 'array' and jsonb_array_length(corners) = 4));

comment on column public.offices.corners is
  'Four corners [[lat,lng],…] in order around the rectangle; null = use latitude/longitude + radius_m';

-- Metres outside an office's area: <= 0 inside, > 0 outside. For a rectangle the corners
-- are projected to local metres around the first corner (accurate for building-sized areas).
create or replace function public.office_outside_m(o public.offices, p_lat double precision, p_lng double precision)
returns double precision language plpgsql immutable set search_path = public as $$
declare
  k_lat constant double precision := 111320;
  v_lat0 double precision;
  v_lng0 double precision;
  k_lng double precision;
  px double precision;
  py double precision;
  xs double precision[] := '{}';
  ys double precision[] := '{}';
  i integer;
  j integer;
  v_inside boolean := false;
  v_best double precision := 1e12;
  ax double precision; ay double precision; bx double precision; by_ double precision;
  dx double precision; dy double precision; t double precision; d double precision;
begin
  if o.corners is null then
    return distance_m(p_lat, p_lng, o.latitude, o.longitude) - o.radius_m;
  end if;

  v_lat0 := (o.corners -> 0 ->> 0)::double precision;
  v_lng0 := (o.corners -> 0 ->> 1)::double precision;
  k_lng := k_lat * cos(radians(v_lat0));
  for i in 0..3 loop
    xs := xs || ((o.corners -> i ->> 1)::double precision - v_lng0) * k_lng;
    ys := ys || ((o.corners -> i ->> 0)::double precision - v_lat0) * k_lat;
  end loop;
  px := (p_lng - v_lng0) * k_lng;
  py := (p_lat - v_lat0) * k_lat;

  for i in 1..4 loop
    j := case when i = 4 then 1 else i + 1 end;
    ax := xs[i]; ay := ys[i]; bx := xs[j]; by_ := ys[j];
    if ((ay > py) <> (by_ > py)) and (px < (bx - ax) * (py - ay) / (by_ - ay) + ax) then
      v_inside := not v_inside;
    end if;
    dx := bx - ax; dy := by_ - ay;
    t := greatest(0, least(1, ((px - ax) * dx + (py - ay) * dy) / nullif(dx * dx + dy * dy, 0)));
    d := sqrt((px - ax - coalesce(t, 0) * dx) ^ 2 + (py - ay - coalesce(t, 0) * dy) ^ 2);
    v_best := least(v_best, d);
  end loop;

  return case when v_inside then -v_best else v_best end;
end $$;

-- Check-in: inside the area, allowing up to 30 m of GPS error at the edge (a tight
-- rectangle would otherwise refuse people at their desks).
create or replace function public.check_in(p_lat double precision, p_lng double precision, p_accuracy double precision)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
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

  if v_office.id is not null and coalesce(p_accuracy, 1e9) <= 100
     and v_office.outside <= least(coalesce(p_accuracy, 0), 30) then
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
  if coalesce(p_accuracy, 1e9) > 100 then
    return jsonb_build_object('ok', false, 'code', 'accuracy', 'accuracy_m', round(coalesce(p_accuracy, -1)),
                              'message', 'Location isn''t precise enough. Move near a window and try again.');
  end if;
  return jsonb_build_object('ok', false, 'code', 'outside', 'office_name', v_office.name,
                            'distance_m', round(greatest(v_office.outside, 0)),
                            'message', 'You are outside the office area.');
end $$;

-- Automatic check-out, back on (reverses 0029): after one minute clearly outside every
-- office (even allowing for GPS error), closed at the time the person left.
create or replace function public.auto_check_out(
  p_lat double precision, p_lng double precision, p_accuracy double precision, p_outside_since timestamptz)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_me      uuid := me();
  v_session attendance_sessions;
  v_inside  boolean;
  v_minutes integer;
begin
  if v_me is null then
    raise exception 'Not signed in as an active employee';
  end if;

  select * into v_session from attendance_sessions where employee_id = v_me and status = 'open' for update;
  if not found then
    return jsonb_build_object('ok', false, 'code', 'not_in', 'message', 'You are not checked in.');
  end if;
  if v_session.mode <> 'office' then
    return jsonb_build_object('ok', false, 'code', 'wfh', 'message', 'WFH sessions are not checked out automatically.');
  end if;
  if p_outside_since is null or p_outside_since < v_session.check_in_at or p_outside_since > now() then
    return jsonb_build_object('ok', false, 'code', 'bad_time', 'message', 'The time you left is not valid.');
  end if;
  if now() - p_outside_since < interval '50 seconds' then
    return jsonb_build_object('ok', false, 'code', 'too_soon', 'message', 'Not outside for a minute yet.');
  end if;
  if p_lat is null or p_lng is null or coalesce(p_accuracy, 1e9) > 100 then
    return jsonb_build_object('ok', false, 'code', 'accuracy', 'message', 'Location isn''t precise enough to be sure you left.');
  end if;

  select exists (select 1 from offices o where office_outside_m(o, p_lat, p_lng) - p_accuracy <= 0) into v_inside;
  if v_inside then
    return jsonb_build_object('ok', false, 'code', 'inside', 'message', 'You are still at an office.');
  end if;

  v_minutes := floor(extract(epoch from (p_outside_since - v_session.check_in_at)) / 60);
  update attendance_sessions
     set check_out_at = p_outside_since, check_out_lat = p_lat, check_out_lng = p_lng,
         check_out_accuracy_m = p_accuracy, status = 'closed', minutes = v_minutes, auto_checked_out = true
   where id = v_session.id;

  return jsonb_build_object('ok', true, 'code', 'auto_closed', 'minutes', v_minutes, 'checked_out_at', p_outside_since);
end $$;

revoke execute on function public.office_outside_m(public.offices, double precision, double precision) from public, anon;
grant execute on function public.office_outside_m(public.offices, double precision, double precision) to authenticated;
revoke execute on function public.check_in(double precision, double precision, double precision) from public, anon;
grant execute on function public.check_in(double precision, double precision, double precision) to authenticated;
revoke execute on function public.auto_check_out(double precision, double precision, double precision, timestamptz) from public, anon;
grant execute on function public.auto_check_out(double precision, double precision, double precision, timestamptz) to authenticated;
