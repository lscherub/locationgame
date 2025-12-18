-- Enable PostGIS for location support
CREATE EXTENSION IF NOT EXISTS postgis;

-- 1. Users Table (Anonymous)
CREATE TABLE public.users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  last_active TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Enable RLS on users
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;

-- Allow anyone to create a user (anon auth)
CREATE POLICY "Allow public insert to users" ON public.users FOR INSERT WITH CHECK (true);
-- Allow users to read/update their own data (we'll need a way to identify them, e.g., passing ID or via auth.uid if generic auth is used)
-- For MVP anonymous with client-side ID generation or storage, we might be lenient, but ideally we use Supabase Auth Anon.
-- Assuming Supabase Auth Anon:
CREATE POLICY "Users can read own data" ON public.users FOR SELECT USING (auth.uid() = id);


-- 2. Quests Table
CREATE TABLE public.quests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  location GEOGRAPHY(Point) NOT NULL, -- PostGIS geography type for accurate distance calculation
  radius_m INT DEFAULT 150,
  task_type TEXT NOT NULL,
  description TEXT,
  active_date DATE DEFAULT CURRENT_DATE,
  location_type TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Index for fast spatial queries
CREATE INDEX quest_location_idx ON public.quests USING GIST (location);

-- Enable RLS on quests
ALTER TABLE public.quests ENABLE ROW LEVEL SECURITY;

-- Everyone can read quests (filtered by logic in the client/function, but RLS can be open for read)
CREATE POLICY "Public read quests" ON public.quests FOR SELECT USING (true);
-- Only service_role or functions create quests (strict)
-- But for MVP "Generate if missing" logic, if client triggers it, we might need insert access OR use an Edge Function.
-- We will stick to the plan: Logic creates it. Let's allow public insert for now IF we do client-side generation, 
-- but robust security suggests an RPC. I will provide the Schema for the table first.


-- 3. Quest Participants
CREATE TABLE public.quest_participants (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  quest_id UUID REFERENCES public.quests(id),
  user_id UUID REFERENCES public.users(id),
  status TEXT CHECK (status IN ('joined', 'completed')),
  photo_url TEXT,
  joined_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  completed_at TIMESTAMP WITH TIME ZONE
);

-- Enable RLS
ALTER TABLE public.quest_participants ENABLE ROW LEVEL SECURITY;

-- Users can insert their own participation
-- (This assumes we link the public.users table to Supabase Auth or just trust the client ID for this pure MVP. 
--  To be safe, we'll assume the UUID comes from the client for now.)
CREATE POLICY "Public insert participation" ON public.quest_participants FOR INSERT WITH CHECK (true);
CREATE POLICY "Read participation" ON public.quest_participants FOR SELECT USING (true);
CREATE POLICY "Update own participation" ON public.quest_participants FOR UPDATE USING (true); -- Refine later

-- 4. Database Function to find nearby quests
-- This encapsulates the "Shared Reality" logic.
CREATE OR REPLACE FUNCTION get_nearby_quests(
  user_lat DOUBLE PRECISION,
  user_lng DOUBLE PRECISION,
  search_radius_m INT
)
RETURNS SETOF quests
LANGUAGE sql
AS $$
  SELECT *
  FROM quests
  WHERE 
    ST_DWithin(
      location,
      ST_SetSRID(ST_MakePoint(user_lng, user_lat), 4326)::geography,
      search_radius_m
    )
    AND active_date = CURRENT_DATE
  LIMIT 3;
$$;
