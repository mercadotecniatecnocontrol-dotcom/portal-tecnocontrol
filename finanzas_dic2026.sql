-- ══════════════════════════════════════════════════════════════════════
-- finanzas_dic2026.sql — Tablas de los módulos nuevos (17-dic-2026)
-- Correr UNA vez en Supabase → SQL Editor (proyecto vlbyjoqessxcmkejcujp).
-- Se puede volver a correr sin perder datos (todo es "if not exists").
--
--   fin_roles                 Quién autoriza/atiende cada paso (se edita desde el botón "Responsables")
--   fact_solicitudes          Cancelaciones y devoluciones de facturas  (fact-solicitudes.js)
--   adm_lineas_telefonicas    Líneas telefónicas y celulares            (lineas-telefonicas.js)
--   cob_gestiones             Bitácora de cobranza y promesas de pago   (cobranza-cartera.js)
--   cob_comisiones_base       Archivo base de comisiones (pendiente)    (cobranza-cartera.js)
--   egr_cargas                Archivos subidos en Egresos               (egresos-conciliaciones.js)
--   egr_facturas_proveedor    Auxiliar de proveedores / facturas        (egresos-conciliaciones.js)
--   egr_tarjeta_movs          Movimientos de tarjetas de crédito        (egresos-conciliaciones.js)
--   cp_importaciones          Expedientes de importación                (compras-importacion.js)
--   Storage: bucket privado finanzas-docs
-- ══════════════════════════════════════════════════════════════════════

-- ───────────── Responsables por paso ─────────────
create table if not exists public.fin_roles (
  clave           text primary key,
  correos         text[] not null default '{}',
  nombres         text[] not null default '{}',
  descripcion     text,
  actualizado_por text,
  actualizado_en  timestamptz default now()
);
insert into public.fin_roles (clave, correos, nombres, descripcion) values
  ('autoriza_cancelacion', '{p.pinedo@tecnocontrol.com.mx}', '{Paloma Pinedo}', 'Autoriza cancelaciones de facturas'),
  ('recibe_devolucion',    '{}',                             '{Nidia,Araceli}', 'Confirma que la mercancía devuelta llegó'),
  ('ejecuta_ingresos',     '{ingresos2@tecnocontrol.com.mx}', '{Ale}',          'Cancela en el SAT / emite nota de crédito'),
  ('egresos_baja',         '{c.acosta@tecnocontrol.com.mx}', '{Cristina Acosta,Idaly González}', 'Da de baja facturas de proveedor pagadas'),
  ('egresos_resp',         '{}',                             '{Idaly González}', 'Responsable de Egresos'),
  ('comisiones_base',      '{c.acosta@tecnocontrol.com.mx}', '{Cristina Acosta}', 'Entrega el archivo base de comisiones de cobranza'),
  ('admin_finanzas',       '{}',                             '{}',              'Puede cambiar responsables (además de los administradores del portal)')
on conflict (clave) do nothing;

-- ───────────── Folios consecutivos ─────────────
create table if not exists public.fin_folios (prefijo text primary key, ultimo int not null default 0);
create or replace function public.fin_siguiente_folio(p_prefijo text) returns text
language plpgsql security definer set search_path = public as $$
declare n int;
begin
  insert into public.fin_folios (prefijo, ultimo) values (p_prefijo, 1)
  on conflict (prefijo) do update set ultimo = public.fin_folios.ultimo + 1
  returning ultimo into n;
  return p_prefijo || '-' || lpad(n::text, 4, '0');
end $$;

-- ───────────── Cancelaciones y devoluciones ─────────────
create table if not exists public.fact_solicitudes (
  id                 bigint generated always as identity primary key,
  folio              text unique,
  tipo               text not null check (tipo in ('cancelacion','devolucion')),
  empresa            text,
  cliente            text,
  factura_folio      text,
  uuid               text,
  fecha_factura      date,
  importe            numeric(14,2) default 0,
  motivo_sat         text,
  refacturar         boolean,
  partidas           text,
  almacen            text,
  motivo             text,
  departamento       text,
  solicitante_email  text,
  solicitante_nombre text,
  estado             text not null,
  autorizado_por     text,
  autorizado_en      timestamptz,
  recepcion          jsonb,
  ejecucion          jsonb,
  rechazo            jsonb,
  concluida_en       timestamptz,
  adjuntos           jsonb not null default '[]'::jsonb,
  historial          jsonb not null default '[]'::jsonb,
  creado_en          timestamptz not null default now(),
  actualizado_en     timestamptz not null default now()
);
create or replace function public.fact_solicitudes_folio() returns trigger language plpgsql as $$
begin
  if new.folio is null then new.folio := public.fin_siguiente_folio(case when new.tipo = 'cancelacion' then 'CAN' else 'DEV' end); end if;
  return new;
end $$;
drop trigger if exists trg_fact_solicitudes_folio on public.fact_solicitudes;
create trigger trg_fact_solicitudes_folio before insert on public.fact_solicitudes for each row execute function public.fact_solicitudes_folio();
create index if not exists fact_solicitudes_estado on public.fact_solicitudes (estado);

-- ───────────── Líneas telefónicas ─────────────
create table if not exists public.adm_lineas_telefonicas (
  id                 bigint generated always as identity primary key,
  numero             text not null unique,
  compania           text,
  plan               text,
  costo_mensual      numeric(12,2),
  datos_gb           numeric(8,2),
  cuenta             text,
  fecha_contratacion date,
  fecha_vencimiento  date,
  dia_corte          int,
  empresa            text,
  asignado_nombre    text,
  asignado_email     text,
  departamento       text,
  equipo_marca       text,
  equipo_modelo      text,
  imei               text,
  fecha_entrega      date,
  estatus            text not null default 'Activa',
  bloqueo_redes      text default 'Sin bloqueo',
  bloqueo_fecha      date,
  bloqueo_referencia text,
  notas              text,
  adjuntos           jsonb not null default '[]'::jsonb,
  historial          jsonb not null default '[]'::jsonb,
  creado_en          timestamptz not null default now(),
  actualizado_en     timestamptz not null default now()
);

-- ───────────── Cobranza ─────────────
create table if not exists public.cob_gestiones (
  id                  bigint generated always as identity primary key,
  empresa             text,
  cliente_clave       text,
  cliente_nombre      text not null,
  tipo                text,
  resultado           text,
  contacto            text,
  monto_prometido     numeric(14,2),
  fecha_promesa       date,
  estado_promesa      text check (estado_promesa in ('Pendiente','Cumplida','Incumplida')),
  promesa_cerrada_en  timestamptz,
  promesa_cerrada_por text,
  documentos          text,
  nota                text,
  proximo_contacto    date,
  usuario_email       text,
  usuario_nombre      text,
  creado_en           timestamptz not null default now()
);
create index if not exists cob_gestiones_cliente on public.cob_gestiones (cliente_nombre);
create index if not exists cob_gestiones_prox on public.cob_gestiones (proximo_contacto);

create table if not exists public.cob_comisiones_base (
  id            bigint generated always as identity primary key,
  archivo       jsonb,
  nota          text,
  subido_por    text,
  subido_nombre text,
  creado_en     timestamptz not null default now()
);

-- ───────────── Egresos ─────────────
create table if not exists public.egr_cargas (
  id             bigint generated always as identity primary key,
  tipo           text not null check (tipo in ('auxiliar','tarjeta','banco')),
  periodo        text,
  banco_tarjeta  text,
  archivo_nombre text,
  archivo        jsonb,
  filas          int,
  resumen        jsonb,
  hecho_por      text,
  hecho_nombre   text,
  creado_en      timestamptz not null default now()
);

create table if not exists public.egr_facturas_proveedor (
  id                bigint generated always as identity primary key,
  empresa           text,
  proveedor         text not null,
  rfc               text,
  folio             text,
  uuid              text,
  fecha             date,
  vencimiento       date,
  importe           numeric(14,2),
  saldo             numeric(14,2),
  moneda            text default 'MXN',
  requisicion_folio text,
  estado            text not null default 'Pendiente' check (estado in ('Pendiente','Pagada','Falta factura')),
  origen            text,
  carga_id          bigint references public.egr_cargas(id) on delete set null,
  pago_fecha        date,
  pago_referencia   text,
  pago_cuenta       text,
  pago_ref_id       text,
  dado_baja_por     text,
  dado_baja_nombre  text,
  dado_baja_en      timestamptz,
  notas             text,
  adjuntos          jsonb not null default '[]'::jsonb,
  historial         jsonb not null default '[]'::jsonb,
  creado_en         timestamptz not null default now(),
  actualizado_en    timestamptz not null default now()
);
create index if not exists egr_fp_estado on public.egr_facturas_proveedor (estado);
create index if not exists egr_fp_req on public.egr_facturas_proveedor (requisicion_folio);
create index if not exists egr_fp_uuid on public.egr_facturas_proveedor (uuid);

create table if not exists public.egr_tarjeta_movs (
  id                bigint generated always as identity primary key,
  carga_id          bigint references public.egr_cargas(id) on delete set null,
  tarjeta           text,
  fecha             date,
  descripcion       text,
  referencia        text,
  importe           numeric(14,2),
  comercio_tipo     text,
  estado            text not null default 'Sin factura' check (estado in ('Sin factura','Factura difícil','Conciliado','No requiere factura')),
  factura_id        bigint references public.egr_facturas_proveedor(id) on delete set null,
  factura_folio     text,
  factura_uuid      text,
  requisicion_folio text,
  nota              text,
  adjuntos          jsonb not null default '[]'::jsonb,
  conciliado_por    text,
  conciliado_en     timestamptz,
  creado_en         timestamptz not null default now()
);
create index if not exists egr_tm_estado on public.egr_tarjeta_movs (estado);
create index if not exists egr_tm_req on public.egr_tarjeta_movs (requisicion_folio);

-- ───────────── Importaciones ─────────────
create table if not exists public.cp_importaciones (
  id                bigint generated always as identity primary key,
  folio             text unique,
  empresa           text,
  proveedor         text,
  pais              text,
  incoterm          text,
  descripcion       text,
  estado            text not null default 'Cotización',
  requisicion_folio text,
  oc_folio          text,
  pedimento         text,
  clave_pedimento   text,
  aduana            text,
  agente_aduanal    text,
  fecha_pedimento   date,
  tipo_cambio       numeric(12,4),
  valor_aduana      numeric(14,2),
  contribuciones    jsonb not null default '{}'::jsonb,
  documentos        jsonb not null default '[]'::jsonb,
  costo_total       numeric(14,2),
  notas             text,
  creado_por        text,
  historial         jsonb not null default '[]'::jsonb,
  creado_en         timestamptz not null default now(),
  actualizado_en    timestamptz not null default now()
);
create or replace function public.cp_importaciones_folio() returns trigger language plpgsql as $$
begin
  if new.folio is null then new.folio := public.fin_siguiente_folio('IMP'); end if;
  return new;
end $$;
drop trigger if exists trg_cp_importaciones_folio on public.cp_importaciones;
create trigger trg_cp_importaciones_folio before insert on public.cp_importaciones for each row execute function public.cp_importaciones_folio();

-- ───────────── Seguridad (mismo criterio que flotilla_comisiones) ─────────────
-- Lectura y escritura para sesiones del portal; sin borrado (todo se marca con estado).
do $$
declare t text;
begin
  foreach t in array array['fin_roles','fact_solicitudes','adm_lineas_telefonicas','cob_gestiones','cob_comisiones_base','egr_cargas','egr_facturas_proveedor','egr_tarjeta_movs','cp_importaciones'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists "%s_sel" on public.%I', t, t);
    execute format('drop policy if exists "%s_ins" on public.%I', t, t);
    execute format('drop policy if exists "%s_upd" on public.%I', t, t);
    execute format('create policy "%s_sel" on public.%I for select to anon, authenticated using (true)', t, t);
    execute format('create policy "%s_ins" on public.%I for insert to anon, authenticated with check (true)', t, t);
    execute format('create policy "%s_upd" on public.%I for update to anon, authenticated using (true) with check (true)', t, t);
  end loop;
end $$;
alter table public.fin_folios enable row level security;
grant execute on function public.fin_siguiente_folio(text) to anon, authenticated;

-- ───────────── Archivos (bucket privado) ─────────────
insert into storage.buckets (id, name, public) values ('finanzas-docs', 'finanzas-docs', false)
on conflict (id) do nothing;
drop policy if exists "finanzas_docs_sel" on storage.objects;
drop policy if exists "finanzas_docs_ins" on storage.objects;
create policy "finanzas_docs_sel" on storage.objects for select to anon, authenticated using (bucket_id = 'finanzas-docs');
create policy "finanzas_docs_ins" on storage.objects for insert to anon, authenticated with check (bucket_id = 'finanzas-docs');
