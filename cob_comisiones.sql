-- ══════════════════════════════════════════════════════════════════════
-- cob_comisiones.sql — Comisión mensual de Cobranza (23-dic-2026)
-- Correr UNA vez en Supabase → SQL Editor. Se puede volver a correr sin perder datos.
-- Requiere finanzas_dic2026.sql (tabla fin_roles). Lo usa cobranza-comisiones.js.
-- ══════════════════════════════════════════════════════════════════════
create table if not exists public.cob_comisiones (
  id             bigint generated always as identity primary key,
  periodo        text not null check (periodo ~ '^\d{4}-\d{2}$'),
  persona        text not null,
  fecha_corte    date not null,
  empresas       jsonb not null default '[]'::jsonb,   -- foto fija: venta, vencido, %, bono y facturas
  suma           numeric(12,2) not null,
  monto          numeric(12,2) not null check (monto between 0 and 7000),
  estado         text not null default 'Por autorizar' check (estado in ('Por autorizar','Regresada','Autorizada','Pagada')),
  motivo         text,
  nota           text,
  propuesto_por  text,
  propuesto_en   timestamptz,
  autorizado_por text,
  autorizado_en  timestamptz,
  pagado_por     text,
  pagado_fecha   date,
  referencia     text,
  comprobante    jsonb,
  historial      jsonb not null default '[]'::jsonb,
  creado_en      timestamptz not null default now(),
  actualizado_en timestamptz not null default now(),
  unique (periodo, persona)
);

-- Responsables: se copian de los que ya están dados de alta. Pagos se llena desde el botón "Responsables".
insert into public.fin_roles (clave, correos, nombres, descripcion)
  select 'com_cob_revisa', correos, nombres, 'Revisa y propone la comisión de cobranza' from public.fin_roles where clave = 'comisiones_base'
on conflict (clave) do nothing;
insert into public.fin_roles (clave, correos, nombres, descripcion)
  select 'com_cob_autoriza', correos, nombres, 'Autoriza la comisión de cobranza' from public.fin_roles where clave = 'autoriza_cancelacion'
on conflict (clave) do nothing;
insert into public.fin_roles (clave, descripcion) values ('com_cob_paga', 'Deposita la comisión de cobranza')
on conflict (clave) do nothing;

-- Candados: solo autoriza quien está en com_cob_autoriza, y lo autorizado ya no cambia de monto.
create or replace function public.cob_comisiones_candado() returns trigger
language plpgsql security definer set search_path = public as $$
declare v_correo text := lower(coalesce(auth.jwt()->>'email', ''));
begin
  if tg_op = 'INSERT' then
    if new.estado <> 'Por autorizar' then raise exception 'La comisión empieza en "Por autorizar".'; end if;
    return new;
  end if;
  if new.estado = 'Autorizada' and old.estado <> 'Autorizada' then
    if old.estado <> 'Por autorizar' then raise exception 'Solo se autoriza lo que está "Por autorizar".'; end if;
    if not exists (select 1 from fin_roles r, unnest(r.correos) e where r.clave = 'com_cob_autoriza' and lower(trim(e)) = v_correo) then
      raise exception 'Solo quien autoriza comisiones puede hacer este paso.';
    end if;
  end if;
  if new.estado = 'Pagada' and old.estado not in ('Autorizada','Pagada') then raise exception 'Primero se tiene que autorizar.'; end if;
  if (old.estado = 'Autorizada' and new.estado not in ('Autorizada','Pagada')) or (old.estado = 'Pagada' and new.estado <> 'Pagada') then
    raise exception 'Una comisión autorizada ya no se puede regresar.';
  end if;
  if (old.estado in ('Autorizada','Pagada') or new.estado = 'Autorizada')
     and (new.monto, new.suma, new.empresas, new.periodo, new.persona, new.fecha_corte) is distinct from (old.monto, old.suma, old.empresas, old.periodo, old.persona, old.fecha_corte) then
    raise exception 'Los números de una comisión autorizada ya no se cambian.';
  end if;
  return new;
end $$;
drop trigger if exists trg_cob_comisiones_candado on public.cob_comisiones;
create trigger trg_cob_comisiones_candado before insert or update on public.cob_comisiones for each row execute function public.cob_comisiones_candado();

-- Seguridad: solo sesiones con correo (no kiosco ni TV). Sin borrado.
alter table public.cob_comisiones enable row level security;
drop policy if exists "cob_comisiones_sel" on public.cob_comisiones;
drop policy if exists "cob_comisiones_ins" on public.cob_comisiones;
drop policy if exists "cob_comisiones_upd" on public.cob_comisiones;
create policy "cob_comisiones_sel" on public.cob_comisiones for select to anon, authenticated using (coalesce(auth.jwt()->>'email','') <> '');
create policy "cob_comisiones_ins" on public.cob_comisiones for insert to anon, authenticated with check (coalesce(auth.jwt()->>'email','') <> '');
create policy "cob_comisiones_upd" on public.cob_comisiones for update to anon, authenticated using (coalesce(auth.jwt()->>'email','') <> '') with check (coalesce(auth.jwt()->>'email','') <> '');
grant select, insert, update on public.cob_comisiones to anon, authenticated;
notify pgrst, 'reload schema';
