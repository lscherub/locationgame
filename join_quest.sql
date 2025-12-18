-- Function to Join a Quest with Daily Limit Check
CREATE OR REPLACE FUNCTION join_quest(quest_id_input UUID)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  current_user_id UUID;
  existing_quest_id UUID;
BEGIN
  -- Get ID of currently logged in user
  current_user_id := auth.uid();

  -- Check if user already has an active or completed quest TODAY
  -- (Assuming 'joined_at' is reliably set to NOW() on insert)
  SELECT quest_id INTO existing_quest_id
  FROM public.quest_participants
  WHERE user_id = current_user_id
    AND joined_at::date = CURRENT_DATE
  LIMIT 1;

  IF existing_quest_id IS NOT NULL THEN
    RETURN jsonb_build_object('success', false, 'message', 'Daily limit reached. You can only join 1 quest per day.');
  END IF;

  -- Join the quest
  INSERT INTO public.quest_participants (quest_id, user_id, status)
  VALUES (quest_id_input, current_user_id, 'joined');

  RETURN jsonb_build_object('success', true);
END;
$$;

GRANT EXECUTE ON FUNCTION join_quest TO authenticated, anon;
