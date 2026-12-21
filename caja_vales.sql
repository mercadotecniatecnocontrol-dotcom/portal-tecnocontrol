-- caja_vales.sql — 21-dic-2026 (pedido de Cristina Acosta)
-- Vales de caja chica: cualquier área solicita → Ale imprime y entrega el efectivo →
-- el solicitante comprueba en 3 días (si no, adeudo de 5% adicional) →
-- Administración de Operaciones sube el soporte de cobro → Caja cierra.
-- Se corre UNA sola vez en Supabase → SQL Editor. Se puede volver a correr sin problema.

-- (por si no se ha corrido caja_chica_empresa.sql)
alter table public.caja_movimientos add column if not exists empresa text;
alter table public.caja_prestamos   add column if not exists empresa text;
alter table public.caja_cortes      add column if not exists empresa text;
update public.caja_movimientos set empresa = 'JOMAR'        where empresa is null and lower(coalesce(plaza,'')) = 'jomar';
update public.caja_movimientos set empresa = 'TECNOCONTROL' where empresa is null;
update public.caja_prestamos   set empresa = 'TECNOCONTROL' where empresa is null;

create sequence if not exists public.caja_vales_folio_seq;

create table if not exists public.caja_vales (
  id                 bigserial primary key,
  folio              text unique default ('CV-' || lpad(nextval('public.caja_vales_folio_seq')::text, 4, '0')),
  creado_en          timestamptz not null default now(),
  empresa            text,
  area               text,
  plaza              text,
  solicitante_correo text,
  solicitante_nombre text,
  concepto           text not null,
  proyecto           text,            -- proyecto y/o estación
  estadia            text,            -- fecha de estadía
  ciudad             text,            -- ciudad / lugar
  monto              numeric(12,2) not null default 0,
  estado             text not null default 'Solicitado',   -- Solicitado · Entregado · Comprobado · Cerrado · Rechazado · Cancelado
  entregado_en       timestamptz,
  entregado_por      text,
  monto_entregado    numeric(12,2),
  mov_entrega_id     bigint,
  comprobado         numeric(12,2) not null default 0,
  devuelto           numeric(12,2) not null default 0,
  comprobantes       jsonb not null default '[]'::jsonb,
  soporte_cobro      jsonb not null default '[]'::jsonb,
  adeudo             numeric(12,2),
  aviso_vencido_en   timestamptz,
  cerrado_en         timestamptz,
  cerrado_por        text,
  notas              text,
  historial          jsonb not null default '[]'::jsonb,
  actualizado_en     timestamptz default now()
);
create index if not exists caja_vales_estado_idx on public.caja_vales (estado);
create index if not exists caja_vales_sol_idx    on public.caja_vales (solicitante_correo);

alter table public.caja_vales enable row level security;
drop policy if exists "caja_vales_sel" on public.caja_vales;
drop policy if exists "caja_vales_ins" on public.caja_vales;
drop policy if exists "caja_vales_upd" on public.caja_vales;
create policy "caja_vales_sel" on public.caja_vales for select to anon, authenticated using (true);
create policy "caja_vales_ins" on public.caja_vales for insert to anon, authenticated with check (true);
create policy "caja_vales_upd" on public.caja_vales for update to anon, authenticated using (true) with check (true);
grant usage, select on sequence public.caja_vales_folio_seq to anon, authenticated;

-- Responsables (se cambian desde el botón "Responsables" del módulo)
insert into public.fin_roles (clave, correos, nombres, descripcion) values
  ('caja_vales',     '{ingresos2@tecnocontrol.com.mx,c.acosta@tecnocontrol.com.mx}', '{Ale,Cristina Acosta}', 'Caja chica: recibe los vales, entrega el efectivo y cierra la comprobación'),
  ('caja_vales_ops', '{}', '{}', 'Administración de Operaciones: sube el soporte donde se cobra el material')
on conflict (clave) do nothing;

-- columnas agregadas después (por si la tabla ya existía)
alter table public.caja_vales add column if not exists proyecto text;
alter table public.caja_vales add column if not exists estadia  text;
alter table public.caja_vales add column if not exists ciudad   text;
