-- 1. Fix Storage Permissions (Likely cause of Upload Error)
-- Allow public access to 'quest-photos' bucket
BEGIN;
  INSERT INTO storage.buckets (id, name, public) 
  VALUES ('quest-photos', 'quest-photos', true)
  ON CONFLICT (id) DO UPDATE SET public = true;

  -- Policy: Allow anyone (anon/authenticated) to SELECT (view)
  DROP POLICY IF EXISTS "Public Select" ON storage.objects;
  CREATE POLICY "Public Select" ON storage.objects FOR SELECT USING (bucket_id = 'quest-photos');

  -- Policy: Allow anyone to INSERT (upload)
  DROP POLICY IF EXISTS "Public Upload" ON storage.objects;
  CREATE POLICY "Public Upload" ON storage.objects FOR INSERT WITH CHECK (bucket_id = 'quest-photos');
COMMIT;


-- 2. Fix 0,0 Coordinates (Create a robust RPC for fetching active quest)
CREATE OR REPLACE FUNCTION get_my_active_quest()
RETURNS TABLE (
  quest_id UUID,
  task_type TEXT,
  description TEXT,
  location_type TEXT,
  lat DOUBLE PRECISION,
  lng DOUBLE PRECISION,
  status TEXT,
  photo_url TEXT,
  joined_at TIMESTAMP WITH TIME ZONE
)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  current_user_id UUID;
BEGIN
  current_user_id := auth.uid();

  RETURN QUERY
  SELECT 
    q.id as quest_id,
    q.task_type,
    q.description,
    q.location_type,
    ST_Y(q.location::geometry) as lat, -- Explicitly extract Lat
    ST_X(q.location::geometry) as lng, -- Explicitly extract Lng
    qp.status,
    qp.photo_url,
    qp.joined_at
  FROM quest_participants qp
  JOIN quests q ON qp.quest_id = q.id
  WHERE qp.user_id = current_user_id
    AND qp.joined_at::date = CURRENT_DATE
  LIMIT 1;
END;
$$;

GRANT EXECUTE ON FUNCTION get_my_active_quest TO authenticated, anon;
