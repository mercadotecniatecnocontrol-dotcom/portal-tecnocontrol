-- Políticas de Flotilla + Checklist de Revisión y Cumplimiento (supervisión física) — 12-dic-2026
-- Lo usa flotilla-supervision.js (portal y app). Correr una sola vez en Supabase → SQL Editor.

-- 1) Quién ya leyó las políticas (una fila por persona y versión)
create table if not exists public.flotilla_politicas_lectura (
  id        bigint generated always as identity primary key,
  correo    text not null,
  version   text not null,
  origen    text,                         -- 'app' o 'portal'
  leido_en  timestamptz not null default now(),
  unique (correo, version)
);

-- 2) Supervisiones físicas (Cristina, Ricardo y Alejandro)
create table if not exists public.flotilla_supervisiones (
  id                  bigint generated always as identity primary key,
  creado_en           timestamptz not null default now(),
  eco                 text not null,
  unidad              text,
  placas              text,
  plaza               text,
  responsable_nombre  text,
  responsable_correo  text,
  supervisor_correo   text not null,
  supervisor_nombre   text,
  puntos              jsonb not null default '[]'::jsonb,   -- 9 puntos: clave, aspecto, estatus (si/no/na), observacion
  fallas              int  not null default 0,
  resultado           text not null default 'Cumple' check (resultado in ('Cumple','Con fallas')),
  notas               text,
  firma               text,                                  -- firma del responsable (PNG pequeño, 360 px)
  origen              text
);
create index if not exists flotilla_supervisiones_eco   on public.flotilla_supervisiones (eco);
create index if not exists flotilla_supervisiones_fecha on public.flotilla_supervisiones (creado_en desc);

alter table public.flotilla_politicas_lectura enable row level security;
alter table public.flotilla_supervisiones     enable row level security;

drop policy if exists "pol_sel" on public.flotilla_politicas_lectura;
drop policy if exists "pol_ins" on public.flotilla_politicas_lectura;
create policy "pol_sel" on public.flotilla_politicas_lectura for select to anon, authenticated using (true);
create policy "pol_ins" on public.flotilla_politicas_lectura for insert to anon, authenticated with check (true);

drop policy if exists "sup_sel" on public.flotilla_supervisiones;
drop policy if exists "sup_ins" on public.flotilla_supervisiones;
create policy "sup_sel" on public.flotilla_supervisiones for select to anon, authenticated using (true);
create policy "sup_ins" on public.flotilla_supervisiones for insert to anon, authenticated with check (true);
-- Sin update ni delete: una revisión guardada no se modifica ni se borra (queda como evidencia).
