-- ══════════════════════════════════════════════════════════════════════
-- cartera_caja_dic2026.sql — Cartera desde archivo (JOMAR, VH…) y Caja chica (17-dic-2026)
-- Correr UNA vez en Supabase → SQL Editor. Se puede volver a correr sin perder datos.
-- ══════════════════════════════════════════════════════════════════════

-- ───────────── Cartera cargada desde Excel (antigüedad de saldos de Aspel) ─────────────
-- Para las empresas que el sincronizador de Aspel todavía no lee (JOMAR, VH).
create table if not exists public.cob_cartera_archivo (
  id            bigint generated always as identity primary key,
  empresa       text not null,
  fecha_corte   date not null,
  clave         text,
  cliente       text not null,
  saldo         numeric(14,2) default 0,
  al_corriente  numeric(14,2) default 0,
  d1_30         numeric(14,2) default 0,
  d31_60        numeric(14,2) default 0,
  d61_90        numeric(14,2) default 0,
  d91_mas       numeric(14,2) default 0,
  archivo       text,
  cargado_por   text,
  creado_en     timestamptz not null default now()
);
create index if not exists cob_cartera_archivo_emp on public.cob_cartera_archivo (empresa, fecha_corte desc);

-- ───────────── Caja chica ─────────────
create table if not exists public.caja_config (
  clave          text primary key,
  valor          jsonb not null default '{}'::jsonb,
  actualizado_en timestamptz default now()
);
insert into public.caja_config (clave, valor) values
  ('general', '{"minimo":10000,"maximo":50000,"plazas":["Chihuahua","Reposición","Monterrey","Parral","Juárez","Jomar"]}')
on conflict (clave) do nothing;

create table if not exists public.caja_movimientos (
  id             bigint generated always as identity primary key,
  fecha          date not null,
  concepto       text not null,
  categoria      text,
  plaza          text,
  responsable    text,
  proyecto       text,
  soporte        text,
  entrada        numeric(12,2) default 0,
  salida         numeric(12,2) default 0,
  pendiente_pago text check (pendiente_pago in ('SI','NO','PARCIAL')),
  fecha_pago     date,
  factura_folio  text,
  observacion    text,
  estado         text not null default 'Vigente' check (estado in ('Vigente','Cancelado')),
  adjuntos       jsonb not null default '[]'::jsonb,
  historial      jsonb not null default '[]'::jsonb,
  registrado_por text,
  creado_en      timestamptz not null default now(),
  actualizado_en timestamptz not null default now()
);
create index if not exists caja_mov_fecha on public.caja_movimientos (fecha desc);

create table if not exists public.caja_prestamos (
  id          bigint generated always as identity primary key,
  persona     text not null,
  concepto    text,
  monto       numeric(12,2) not null default 0,
  descuento   numeric(12,2) default 0,
  estado      text not null default 'Pendiente' check (estado in ('Pendiente','Pagado','Reponer en proyectos','Cancelado')),
  notas       text,
  historial   jsonb not null default '[]'::jsonb,
  creado_por  text,
  creado_en   timestamptz not null default now(),
  actualizado_en timestamptz not null default now()
);

create table if not exists public.caja_cortes (
  id             bigint generated always as identity primary key,
  fecha          timestamptz not null default now(),
  conteo         jsonb not null default '{}'::jsonb,
  total_contado  numeric(12,2),
  saldo_sistema  numeric(12,2),
  diferencia     numeric(12,2),
  notas          text,
  hecho_por      text,
  hecho_nombre   text
);

-- ───────────── Seguridad (mismo criterio que finanzas_dic2026.sql: sin borrado) ─────────────
do $$
declare t text;
begin
  foreach t in array array['cob_cartera_archivo','caja_config','caja_movimientos','caja_prestamos','caja_cortes'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists "%s_sel" on public.%I', t, t);
    execute format('drop policy if exists "%s_ins" on public.%I', t, t);
    execute format('drop policy if exists "%s_upd" on public.%I', t, t);
    execute format('create policy "%s_sel" on public.%I for select to anon, authenticated using (true)', t, t);
    execute format('create policy "%s_ins" on public.%I for insert to anon, authenticated with check (true)', t, t);
    execute format('create policy "%s_upd" on public.%I for update to anon, authenticated using (true) with check (true)', t, t);
  end loop;
end $$;
-- Al recargar el mismo corte de cartera se reemplaza: esta política permite borrar solo esa tabla.
drop policy if exists "cob_cartera_archivo_del" on public.cob_cartera_archivo;
create policy "cob_cartera_archivo_del" on public.cob_cartera_archivo for delete to anon, authenticated using (true);
