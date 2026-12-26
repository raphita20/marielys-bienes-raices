-- Required when automatic API grants were disabled during project creation.
-- This role is for trusted server-side administrative operations, never the browser.
GRANT SELECT, INSERT, UPDATE, DELETE
ON public.site_owner, public.properties
TO service_role;
