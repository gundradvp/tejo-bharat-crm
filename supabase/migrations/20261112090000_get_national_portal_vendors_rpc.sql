-- =========================================================================
-- RPC: Return ALL distinct National Portal vendors with live application counts
-- Replaces the static top-300 vendor cap in national_portal_filters.json
-- =========================================================================

CREATE OR REPLACE FUNCTION public.get_national_portal_vendors()
RETURNS TABLE (
  name TEXT,
  count BIGINT
)
LANGUAGE sql
STABLE
SECURITY INVOKER
SET search_path = public
AS $$
  SELECT
    btrim(vendor) AS name,
    COUNT(*)::BIGINT AS count
  FROM public.national_portal_applications
  WHERE vendor IS NOT NULL
    AND btrim(vendor) <> ''
  GROUP BY btrim(vendor)
  ORDER BY COUNT(*) DESC, btrim(vendor) ASC;
$$;

GRANT EXECUTE ON FUNCTION public.get_national_portal_vendors() TO anon, authenticated, service_role;
