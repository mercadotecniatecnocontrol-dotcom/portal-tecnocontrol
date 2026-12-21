-- vacaciones_unidad.sql — 21-dic-2026 (pedido de Cristina Acosta)
-- Seguimiento de la entrega de unidad cuando alguien sale de vacaciones más de 1 día.
-- Se corre UNA sola vez en Supabase → SQL Editor. Se puede volver a correr sin problema.

create table if not exists public.flotilla_vac_unidad (
  solicitud_id        text primary key,          -- id de rh_solicitudes_ausencia
  folio               text,
  colaborador_email   text,
  colaborador_nombre  text,
  eco                 text,
  fecha_inicio        date,
  fecha_fin           date,
  aviso_en            timestamptz,               -- se le avisó que debe entregar
  entregada_en        timestamptz,               -- Flotilla marcó la entrega a mano
  recibida_por        text,
  incumplida_en       timestamptz,               -- primer día de vacaciones y seguía con la unidad
  acta_en             timestamptz,               -- se generó el acta administrativa
  acta_por            text,
  notas               text,
  historial           jsonb not null default '[]'::jsonb,
  actualizado_en      timestamptz default now()
);

alter table public.flotilla_vac_unidad enable row level security;
drop policy if exists "flotilla_vac_unidad_sel" on public.flotilla_vac_unidad;
drop policy if exists "flotilla_vac_unidad_ins" on public.flotilla_vac_unidad;
drop policy if exists "flotilla_vac_unidad_upd" on public.flotilla_vac_unidad;
create policy "flotilla_vac_unidad_sel" on public.flotilla_vac_unidad for select to anon, authenticated using (true);
create policy "flotilla_vac_unidad_ins" on public.flotilla_vac_unidad for insert to anon, authenticated with check (true);
create policy "flotilla_vac_unidad_upd" on public.flotilla_vac_unidad for update to anon, authenticated using (true) with check (true);

insert into public.fin_roles (clave, correos, nombres, descripcion) values
  ('flotilla_vac_unidad', '{c.acosta@tecnocontrol.com.mx,flotilla@tecnocontrol.com.mx}', '{Cristina Acosta,Flotilla}', 'Flotilla: reciben las alertas de entrega de unidad por vacaciones y generan el acta')
on conflict (clave) do nothing;
