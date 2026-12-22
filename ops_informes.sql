-- ops_informes (22-dic-2026) — Informes técnicos que se le deben entregar al cliente
-- (pruebas de hermeticidad, integridad mecánica, limpieza de tanque, calibraciones, dictámenes…).
-- La solicitud se crea sola cuando una remisión (o una factura directa) de Aspel trae uno de esos códigos.
-- El servicio queda «Cerrado – falta informe» hasta que se sube el PDF.
create table if not exists public.ops_informes (
  id              uuid primary key default gen_random_uuid(),
  empresa         text not null default '01',
  documento       text not null,            -- remisión o factura de Aspel (ej. CHH0000008529)
  tip_doc         text,                     -- R remisión, F factura
  pedido          text,                     -- pedido de Aspel de donde salió
  fecha_doc       date,
  cliente_clave   text,
  cliente_nombre  text,
  codigo          text not null,            -- clave de Aspel (PH, INTEGRIDAD, CALMV…)
  servicio        text,                     -- descripción de la partida
  tipo_informe    text,                     -- Prueba de hermeticidad, Calibración…
  cantidad        numeric,
  os              text,                     -- orden de servicio del técnico
  folio_id        text,                     -- id del servicio en Operaciones
  estacion        text,
  tecnico         text,
  estatus         text not null default 'pendiente',  -- pendiente | entregado | no_aplica
  archivo         jsonb,                    -- {nombre, path, tipo, tam, subido_por, fecha}
  subido_por      text,
  subido_en       timestamptz,
  notas           text,
  historial       jsonb not null default '[]'::jsonb,
  creado_en       timestamptz not null default now(),
  unique (empresa, documento, codigo)
);
create index if not exists ops_informes_estatus on public.ops_informes (estatus, fecha_doc desc);
alter table public.ops_informes enable row level security;
drop policy if exists "ops_informes_sel" on public.ops_informes;
drop policy if exists "ops_informes_ins" on public.ops_informes;
drop policy if exists "ops_informes_upd" on public.ops_informes;
create policy "ops_informes_sel" on public.ops_informes for select to anon, authenticated using (true);
create policy "ops_informes_ins" on public.ops_informes for insert to anon, authenticated with check (true);
create policy "ops_informes_upd" on public.ops_informes for update to anon, authenticated using (true) with check (true);
