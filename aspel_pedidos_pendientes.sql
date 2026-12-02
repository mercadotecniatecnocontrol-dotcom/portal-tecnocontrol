-- ============================================================================
-- aspel_pedidos_pendientes_portal · 2-dic-2026
-- Lista los PEDIDOS de Aspel SAE (tip_doc = 'P') que todavía NO se han mandado
-- al portal (no existe un surtido con ese folio). La usan los botones
-- "Subir pedido" de Ventas y de Operaciones (almacen-pdf.js).
-- Fuera de la lista: cancelados, ya remisionados/facturados en Aspel (doc_sig)
-- y los de más de p_dias días.
-- Solo responde a sesiones reales del portal (con correo); las anónimas
-- (kiosco, TV) reciben la lista vacía.
-- Correr UNA vez en Supabase → SQL Editor → Run.
-- ============================================================================
create or replace function public.aspel_pedidos_pendientes_portal(p_dias int default 45)
returns table (
  cve_doc    text,
  fecha_doc  date,
  cve_clpv   text,
  cliente    text,
  total      numeric,
  cve_vend   text,
  cotizacion text,
  partidas   int,
  empresa    text
)
language sql
stable
security definer
set search_path = public
as $$
  select
    trim(d.cve_doc)::text,
    d.fecha_doc::date,
    trim(coalesce(d.cve_clpv::text, ''))::text,
    coalesce((select c.nombre from aspel_clientes c
              where trim(c.clave::text) = trim(d.cve_clpv::text) limit 1), '')::text,
    d.total::numeric,
    trim(coalesce(d.cve_vend::text, ''))::text,
    (case when trim(coalesce(d.tip_doc_ant::text, '')) = 'C' then trim(coalesce(d.doc_ant::text, '')) else '' end)::text,
    (select count(*) from aspel_partidas p where p.cve_doc = d.cve_doc and p.tip_doc = 'P')::int,
    coalesce(d.empresa::text, '')
  from aspel_documentos d
  where coalesce(auth.jwt() ->> 'email', '') <> ''
    and d.tip_doc = 'P'
    and coalesce(trim(d.status::text), '') <> 'C'
    and d.fecha_cancela is null
    and d.fecha_doc >= current_date - greatest(coalesce(p_dias, 45), 1)
    and coalesce(trim(d.doc_sig::text), '') = ''
    and not exists (
      select 1 from surtidos s
      where upper(trim(s.folio)) = upper(trim(d.cve_doc))
        and coalesce(s.eliminada, false) = false
    )
  order by 4, 1
  limit 500;
$$;

revoke all on function public.aspel_pedidos_pendientes_portal(int) from public;
grant execute on function public.aspel_pedidos_pendientes_portal(int) to authenticated;

-- Prueba (debe regresar filas si hay pedidos pendientes; desde el editor sale vacía
-- porque ahí no hay sesión con correo, eso es normal):
-- select * from aspel_pedidos_pendientes_portal(45);
