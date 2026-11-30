create role ecovida_alert_sender nologin;
create table private.financial_alert_control (
  singleton boolean primary key check (singleton),
  enabled boolean not null default false
);
insert into private.financial_alert_control values (true,false);
create table private.financial_alerts (
  event_id uuid primary key references private.site_settings_history(id),
  created_at timestamptz not null default statement_timestamp(),
  delivered_at timestamptz
);
alter table private.financial_alert_control enable row level security;
alter table private.financial_alerts enable row level security;
revoke all on private.financial_alert_control, private.financial_alerts from public, anon, authenticated, service_role;
create function private.queue_financial_alert() returns trigger
language plpgsql security definer set search_path='' as $$
begin
  if not exists (select 1 from private.financial_alert_control where singleton and enabled) then
    raise exception 'Canal financiero pendiente de habilitación' using errcode='PT503';
  end if;
  insert into private.financial_alerts(event_id) values (new.id);
  return new;
end;
$$;
create trigger queue_financial_alert after insert on private.site_settings_history
for each row when (new.financial) execute function private.queue_financial_alert();
create function private.pending_financial_alerts() returns table(event_id uuid, created_at timestamptz)
language sql stable security definer set search_path='' as $$
  select a.event_id, a.created_at from private.financial_alerts a where a.delivered_at is null
  order by a.created_at,a.event_id limit 40
$$;
create function private.ack_financial_alert(p_id uuid) returns void
language sql security definer set search_path='' as $$
  update private.financial_alerts set delivered_at=statement_timestamp() where event_id=p_id and delivered_at is null
$$;
revoke all on function private.queue_financial_alert(),private.pending_financial_alerts(),private.ack_financial_alert(uuid) from public,anon,authenticated,service_role;
grant usage on schema private to ecovida_alert_sender;
grant execute on function private.pending_financial_alerts(),private.ack_financial_alert(uuid) to ecovida_alert_sender;
