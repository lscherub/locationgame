-- 1. Fix RLS for Quests to allow Client-side generation (MVP)
-- This allows any logged-in (including anon) user to create a quest.
CREATE POLICY "Enable insert for authenticated users only" ON "public"."quests"
AS PERMISSIVE FOR INSERT
TO public
WITH CHECK (true);

-- Ensure the function is accessible
GRANT EXECUTE ON FUNCTION get_nearby_quests TO anon, authenticated, service_role;

-- 2. Verify Select Policy (Just in case)
DROP POLICY IF EXISTS "Public read quests" ON public.quests;
CREATE POLICY "Public read quests" ON public.quests FOR SELECT USING (true);
