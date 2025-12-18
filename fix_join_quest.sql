-- FIXED join_quest function
-- Handles the case where 'public.users' doesn't have the user record yet.

CREATE OR REPLACE FUNCTION join_quest(quest_id_input UUID)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  current_user_id UUID;
  existing_quest_id UUID;
BEGIN
  current_user_id := auth.uid();

  -- 1. Ensure User Exists in public.users
  -- Because we use Anonymous Auth, the user exists in auth.users but maybe not public.users yet.
  -- We lazily insert them here to satisfy the foreign key.
  INSERT INTO public.users (id)
  VALUES (current_user_id)
  ON CONFLICT (id) DO NOTHING;

  -- 2. Check Daily Limit
  SELECT quest_id INTO existing_quest_id
  FROM public.quest_participants
  WHERE user_id = current_user_id
    AND joined_at::date = CURRENT_DATE
  LIMIT 1;

  IF existing_quest_id IS NOT NULL THEN
    RETURN jsonb_build_object('success', false, 'message', 'Daily limit reached. You can only join 1 quest per day.');
  END IF;

  -- 3. Join the quest
  INSERT INTO public.quest_participants (quest_id, user_id, status)
  VALUES (quest_id_input, current_user_id, 'joined');

  RETURN jsonb_build_object('success', true);
END;
$$;

GRANT EXECUTE ON FUNCTION join_quest TO authenticated, anon;
