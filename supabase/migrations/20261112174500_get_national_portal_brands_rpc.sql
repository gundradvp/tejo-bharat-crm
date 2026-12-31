-- =========================================================================
-- RPC: Return distinct Module Brands and Inverter Brands with live counts
-- =========================================================================

CREATE OR REPLACE FUNCTION public.get_national_portal_brands()
RETURNS TABLE (
  kind TEXT,
  name TEXT,
  count BIGINT
)
LANGUAGE sql
STABLE
SECURITY INVOKER
SET search_path = public
AS $$
  SELECT
    'module'::TEXT AS kind,
    btrim(m.brand) AS name,
    COUNT(*)::BIGINT AS count
  FROM public.national_portal_applications npa,
       LATERAL regexp_split_to_table(npa.module_mfr, '\s*,\s*') AS m(brand)
  WHERE npa.module_mfr IS NOT NULL
    AND btrim(m.brand) <> ''
  GROUP BY btrim(m.brand)

  UNION ALL

  SELECT
    'inverter'::TEXT AS kind,
    btrim(i.brand) AS name,
    COUNT(*)::BIGINT AS count
  FROM public.national_portal_applications npa,
       LATERAL regexp_split_to_table(npa.inv_mfr, '\s*,\s*') AS i(brand)
  WHERE npa.inv_mfr IS NOT NULL
    AND btrim(i.brand) <> ''
  GROUP BY btrim(i.brand)

  ORDER BY kind ASC, count DESC, name ASC;
$$;

GRANT EXECUTE ON FUNCTION public.get_national_portal_brands() TO anon, authenticated, service_role;
