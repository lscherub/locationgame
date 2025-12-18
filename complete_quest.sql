-- Function to Complete a Quest
CREATE OR REPLACE FUNCTION complete_quest(quest_id_input UUID, photo_url_input TEXT)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  current_user_id UUID;
BEGIN
  current_user_id := auth.uid();

  -- Update the participation record
  UPDATE public.quest_participants
  SET 
    status = 'completed',
    photo_url = photo_url_input,
    completed_at = NOW()
  WHERE 
    quest_id = quest_id_input 
    AND user_id = current_user_id
    AND status = 'joined';

  IF NOT FOUND THEN
    RETURN jsonb_build_object('success', false, 'message', 'Active quest not found to complete.');
  END IF;

  RETURN jsonb_build_object('success', true);
END;
$$;

GRANT EXECUTE ON FUNCTION complete_quest TO authenticated, anon;
