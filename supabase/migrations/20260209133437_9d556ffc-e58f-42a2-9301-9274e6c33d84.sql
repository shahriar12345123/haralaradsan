
-- Create increment_points function used by referral system
CREATE OR REPLACE FUNCTION public.increment_points(user_id_param UUID, amount BIGINT)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  UPDATE public.users SET points = points + amount WHERE id = user_id_param;
END;
$$;
