-- Comisiones del mecánico de Flotilla (01-dic-2026)
-- Cada servicio en el que el mecánico sube evidencia (descripción + fotos/videos) genera UNA comisión de $200.
-- Flujo: Por autorizar → Autorizada → Pagada  (o "No procede" con motivo). Todo queda en el historial.
create table if not exists public.flotilla_comisiones (
  id               bigint generated always as identity primary key,
  solicitud_id     text not null unique,        -- una comisión por servicio
  folio            text,
  eco              text,
  tipo_servicio    text,
  taller           text,
  mecanico_email   text not null,
  mecanico_nombre  text,
  monto            numeric(10,2) not null default 200,
  estado           text not null default 'Por autorizar'
                   check (estado in ('Por autorizar','Autorizada','Pagada','No procede')),
  evidencia_en     timestamptz,                 -- cuándo subió la primera evidencia
  evidencia_texto  text,
  num_fotos        int default 0,
  num_videos       int default 0,
  autorizado_por   text,
  autorizado_en    timestamptz,
  pagado_por       text,
  pagado_en        timestamptz,
  referencia_pago  text,
  motivo           text,
  historial        jsonb not null default '[]'::jsonb,
  creado_en        timestamptz not null default now(),
  actualizado_en   timestamptz not null default now()
);

create index if not exists flotilla_comisiones_mec    on public.flotilla_comisiones (mecanico_email);
create index if not exists flotilla_comisiones_estado on public.flotilla_comisiones (estado);
create index if not exists flotilla_comisiones_fecha  on public.flotilla_comisiones (evidencia_en desc);

alter table public.flotilla_comisiones enable row level security;

drop policy if exists "com_select" on public.flotilla_comisiones;
drop policy if exists "com_insert" on public.flotilla_comisiones;
drop policy if exists "com_update" on public.flotilla_comisiones;
create policy "com_select" on public.flotilla_comisiones for select to anon, authenticated using (true);
create policy "com_insert" on public.flotilla_comisiones for insert to anon, authenticated with check (true);
create policy "com_update" on public.flotilla_comisiones for update to anon, authenticated using (true) with check (true);
-- Sin política de borrado: las comisiones no se eliminan, se marcan "No procede".
