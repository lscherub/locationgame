-- Drop old function to redefine
DROP FUNCTION IF EXISTS get_nearby_quests;

-- Redefine with higher limit
CREATE OR REPLACE FUNCTION get_nearby_quests(
  user_lat DOUBLE PRECISION,
  user_lng DOUBLE PRECISION,
  search_radius_m INT
)
RETURNS TABLE (
  id UUID,
  location_wkt TEXT,
  lat DOUBLE PRECISION,
  lng DOUBLE PRECISION,
  radius_m INT,
  task_type TEXT,
  description TEXT,
  location_type TEXT,
  active_date DATE
)
LANGUAGE sql
AS $$
  SELECT 
    id,
    ST_AsText(location) as location_wkt,
    ST_Y(location::geometry) as lat,
    ST_X(location::geometry) as lng,
    radius_m,
    task_type,
    description,
    location_type,
    active_date
  FROM quests
  WHERE 
    ST_DWithin(
      location,
      ST_SetSRID(ST_MakePoint(user_lng, user_lat), 4326)::geography,
      search_radius_m
    )
    AND active_date = CURRENT_DATE
  ORDER BY 
    location <-> ST_SetSRID(ST_MakePoint(user_lng, user_lat), 4326)::geography -- Order by distance
  LIMIT 50; -- Increased from 5 to 50 to allow radius expansion to show more results
$$;

GRANT EXECUTE ON FUNCTION get_nearby_quests TO anon, authenticated, service_role;
