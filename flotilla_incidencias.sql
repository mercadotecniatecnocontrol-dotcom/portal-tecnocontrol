-- flotilla_incidencias.sql — 21-dic-2026 (pedido de Cristina Acosta)
-- Incidencias de vehículos + datos legales por empresa para las actas administrativas.
-- Se corre UNA sola vez en Supabase → SQL Editor. Se puede volver a correr sin problema.

create sequence if not exists public.flotilla_incidencias_folio_seq;

create table if not exists public.flotilla_incidencias (
  id                  bigserial primary key,
  folio               text unique default ('INC-' || lpad(nextval('public.flotilla_incidencias_folio_seq')::text, 4, '0')),
  creado_en           timestamptz not null default now(),
  creado_por          text,
  empresa             text,
  fecha               date not null,
  hora                text,
  eco                 text,
  conductor_nombre    text,
  lugar               text,
  tipo                text not null,
  descripcion         text,
  danos               text,
  costo               numeric(12,2),
  responsable         boolean default false,     -- fue responsabilidad del conductor
  procede_acta        boolean default false,
  supervisor_nombre   text,
  supervisor_cargo    text,
  trabajador_ingreso  date,
  trabajador_horario  text,
  acta_motivo         text,
  acta_hechos         text,
  acta_pregunta       text,
  acta_en             timestamptz,
  acta_por            text,
  vac_solicitud_id    text,                      -- si viene de "entrega de unidad por vacaciones"
  evidencias          jsonb not null default '[]'::jsonb,
  historial           jsonb not null default '[]'::jsonb,
  actualizado_en      timestamptz default now()
);
-- Acta = llamada de atención; solo procede con aprobación de Paloma o Cristina
alter table public.flotilla_incidencias add column if not exists acta_estado text;          -- solicitada · aprobada · rechazada
alter table public.flotilla_incidencias add column if not exists acta_aprobada_por text;
alter table public.flotilla_incidencias add column if not exists acta_aprobada_en timestamptz;
alter table public.flotilla_incidencias add column if not exists acta_comentario text;
alter table public.flotilla_incidencias add column if not exists llamada_atencion boolean default false;
create index if not exists flotilla_incidencias_fecha_idx on public.flotilla_incidencias (fecha desc);
create index if not exists flotilla_incidencias_cond_idx  on public.flotilla_incidencias (conductor_nombre);

create table if not exists public.actas_empresas (
  empresa        text primary key,          -- mismo nombre que el selector de empresa (TECNOCONTROL, JOMAR…)
  razon_social   text,
  representante  text,
  domicilio      text,
  ciudad         text default 'Chihuahua, Chih.'
);

alter table public.flotilla_incidencias enable row level security;
alter table public.actas_empresas       enable row level security;
drop policy if exists "flotilla_incidencias_sel" on public.flotilla_incidencias;
drop policy if exists "flotilla_incidencias_ins" on public.flotilla_incidencias;
drop policy if exists "flotilla_incidencias_upd" on public.flotilla_incidencias;
drop policy if exists "actas_empresas_sel" on public.actas_empresas;
drop policy if exists "actas_empresas_ins" on public.actas_empresas;
drop policy if exists "actas_empresas_upd" on public.actas_empresas;
create policy "flotilla_incidencias_sel" on public.flotilla_incidencias for select to anon, authenticated using (true);
create policy "flotilla_incidencias_ins" on public.flotilla_incidencias for insert to anon, authenticated with check (true);
create policy "flotilla_incidencias_upd" on public.flotilla_incidencias for update to anon, authenticated using (true) with check (true);
create policy "actas_empresas_sel" on public.actas_empresas for select to anon, authenticated using (true);
create policy "actas_empresas_ins" on public.actas_empresas for insert to anon, authenticated with check (true);
create policy "actas_empresas_upd" on public.actas_empresas for update to anon, authenticated using (true) with check (true);
grant usage, select on sequence public.flotilla_incidencias_folio_seq to anon, authenticated;

-- Datos legales (se corrigen desde "Datos para actas"). JOMAR tomado del acta de Lucero.
insert into public.actas_empresas (empresa, razon_social, representante, domicilio, ciudad) values
  ('JOMAR', 'JOMAR VERIFICACIONES, S.A. DE C.V.', 'CYNTHIA PALOMA PINEDO REYES', 'calle Av Fuerza Aerea Mexicana #7030 B2 de la colonia Tabalaopa de esta ciudad', 'Chihuahua, Chih.'),
  ('TECNOCONTROL', 'HEDMA TECNOCONTROL, S.A. DE C.V.', null, 'calle Av Fuerza Aerea Mexicana #7030 B2 de la colonia Tabalaopa de esta ciudad', 'Chihuahua, Chih.'),
  ('VH', 'VERIFICACIÓN DE HIDROCARBUROS, S.A. DE C.V.', null, null, 'Chihuahua, Chih.'),
  ('DESARROLLOS', 'DESARROLLOS Y CONSTRUCCIONES TECNO-CONTROL ML', null, null, 'Chihuahua, Chih.')
on conflict (empresa) do nothing;

insert into public.fin_roles (clave, correos, nombres, descripcion) values
  ('flotilla_incidencias', '{c.acosta@tecnocontrol.com.mx,flotilla@tecnocontrol.com.mx,rh@tecnocontrol.com.mx}', '{Cristina Acosta,Flotilla,Lucero (RH)}', 'Flotilla: registran incidencias de vehículos y generan las actas administrativas')
on conflict (clave) do nothing;
update public.fin_roles set correos = correos || '{rh@tecnocontrol.com.mx}'::text[], nombres = nombres || '{Lucero (RH)}'::text[]
  where clave = 'flotilla_incidencias' and not ('rh@tecnocontrol.com.mx' = any(correos));

insert into public.fin_roles (clave, correos, nombres, descripcion) values
  ('flotilla_actas_aprueban', '{p.pinedo@tecnocontrol.com.mx,c.acosta@tecnocontrol.com.mx}', '{Paloma Pinedo,Cristina Acosta}', 'Flotilla: aprueban las actas administrativas (cuentan como llamada de atención)')
on conflict (clave) do nothing;
