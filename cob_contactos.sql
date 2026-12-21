-- ═══════════════════════════════════════════════════════════════════════
-- cob_contactos (21-dic-2026) — Teléfono/WhatsApp y correo de cada cliente
-- capturados en Cobranza (cobranza-cartera.js), para no recapturarlos.
-- Aspel no se toca: esto se guarda en el portal y tiene prioridad sobre el
-- contacto que llega de Aspel (aspel_clientes).
-- Correr UNA vez en el editor SQL de Supabase.
-- ═══════════════════════════════════════════════════════════════════════
create table if not exists public.cob_contactos (
  empresa          text not null,
  clave            text not null,
  cliente_nombre   text,
  telefono         text,
  correo           text,
  actualizado_por  text,
  actualizado_en   timestamptz not null default now(),
  primary key (empresa, clave)
);

alter table public.cob_contactos enable row level security;
drop policy if exists "cob_contactos_sel" on public.cob_contactos;
drop policy if exists "cob_contactos_ins" on public.cob_contactos;
drop policy if exists "cob_contactos_upd" on public.cob_contactos;
create policy "cob_contactos_sel" on public.cob_contactos for select to anon, authenticated using (true);
create policy "cob_contactos_ins" on public.cob_contactos for insert to anon, authenticated with check (true);
create policy "cob_contactos_upd" on public.cob_contactos for update to anon, authenticated using (true) with check (true);

-- ═══════════════════════════════════════════════════════════════════════
-- cob_vendedores (21-dic-2026) — Correo del vendedor por su número en Aspel,
-- para avisarle en automático cuando un cliente pide una aclaración de factura.
-- Se llena solo desde Cobranza la primera vez que se necesita.
-- ═══════════════════════════════════════════════════════════════════════
create table if not exists public.cob_vendedores (
  empresa          text not null,
  cve_vend         text not null,
  nombre           text,
  correo           text,
  actualizado_por  text,
  actualizado_en   timestamptz not null default now(),
  primary key (empresa, cve_vend)
);

alter table public.cob_vendedores enable row level security;
drop policy if exists "cob_vendedores_sel" on public.cob_vendedores;
drop policy if exists "cob_vendedores_ins" on public.cob_vendedores;
drop policy if exists "cob_vendedores_upd" on public.cob_vendedores;
create policy "cob_vendedores_sel" on public.cob_vendedores for select to anon, authenticated using (true);
create policy "cob_vendedores_ins" on public.cob_vendedores for insert to anon, authenticated with check (true);
create policy "cob_vendedores_upd" on public.cob_vendedores for update to anon, authenticated using (true) with check (true);
