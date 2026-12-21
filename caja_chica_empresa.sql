-- caja_chica_empresa.sql — 21-dic-2026
-- Separa la caja chica por empresa (selector global del portal, empresas.js).
-- Se corre UNA sola vez en Supabase → SQL Editor. Se puede volver a correr sin problema.

alter table public.caja_movimientos add column if not exists empresa text;
alter table public.caja_prestamos   add column if not exists empresa text;
alter table public.caja_cortes      add column if not exists empresa text;

-- Lo que ya estaba capturado: plaza "Jomar" → JOMAR; todo lo demás → TECNOCONTROL.
update public.caja_movimientos set empresa = 'JOMAR'        where empresa is null and lower(coalesce(plaza,'')) = 'jomar';
update public.caja_movimientos set empresa = 'TECNOCONTROL' where empresa is null;
update public.caja_prestamos   set empresa = 'TECNOCONTROL' where empresa is null;
-- Los cortes anteriores quedan sin empresa (= corte de toda la caja junta).

create index if not exists caja_movimientos_empresa_idx on public.caja_movimientos (empresa);
create index if not exists caja_prestamos_empresa_idx   on public.caja_prestamos (empresa);
