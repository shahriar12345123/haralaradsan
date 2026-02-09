
-- Enum for task states
CREATE TYPE public.task_state AS ENUM ('pending', 'completed', 'claimed');

-- Users table (Telegram ID as primary identifier)
CREATE TABLE public.users (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  telegram_id BIGINT NOT NULL UNIQUE,
  username TEXT,
  first_name TEXT,
  last_name TEXT,
  photo_url TEXT,
  points BIGINT NOT NULL DEFAULT 0,
  coins BIGINT NOT NULL DEFAULT 0,
  diamonds BIGINT NOT NULL DEFAULT 0,
  level INTEGER NOT NULL DEFAULT 1,
  xp BIGINT NOT NULL DEFAULT 0,
  xp_to_next_level BIGINT NOT NULL DEFAULT 100,
  points_per_tap INTEGER NOT NULL DEFAULT 1,
  energy INTEGER NOT NULL DEFAULT 100,
  max_energy INTEGER NOT NULL DEFAULT 100,
  energy_regen_rate INTEGER NOT NULL DEFAULT 1,
  last_energy_update TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  last_daily_reward TIMESTAMP WITH TIME ZONE,
  daily_streak INTEGER NOT NULL DEFAULT 0,
  referral_code TEXT NOT NULL UNIQUE,
  referred_by UUID REFERENCES public.users(id),
  total_taps BIGINT NOT NULL DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Referrals tracking
CREATE TABLE public.referrals (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  referrer_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  referee_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  bonus_claimed BOOLEAN NOT NULL DEFAULT false,
  signup_bonus INTEGER NOT NULL DEFAULT 500,
  lifetime_earnings BIGINT NOT NULL DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(referee_id)
);

-- Tasks
CREATE TABLE public.tasks (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  title TEXT NOT NULL,
  description TEXT,
  task_type TEXT NOT NULL DEFAULT 'telegram_channel',
  reward_points INTEGER NOT NULL DEFAULT 100,
  channel_url TEXT,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- User task completions
CREATE TABLE public.user_tasks (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  task_id UUID NOT NULL REFERENCES public.tasks(id) ON DELETE CASCADE,
  state task_state NOT NULL DEFAULT 'pending',
  completed_at TIMESTAMP WITH TIME ZONE,
  claimed_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(user_id, task_id)
);

-- Achievements
CREATE TABLE public.achievements (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  title TEXT NOT NULL,
  description TEXT,
  icon TEXT NOT NULL DEFAULT '🏆',
  requirement_type TEXT NOT NULL,
  requirement_value BIGINT NOT NULL,
  reward_points INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- User achievements
CREATE TABLE public.user_achievements (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  achievement_id UUID NOT NULL REFERENCES public.achievements(id) ON DELETE CASCADE,
  unlocked_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  claimed BOOLEAN NOT NULL DEFAULT false,
  UNIQUE(user_id, achievement_id)
);

-- Daily rewards config
CREATE TABLE public.daily_rewards (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  day_number INTEGER NOT NULL UNIQUE,
  reward_points INTEGER NOT NULL,
  reward_coins INTEGER NOT NULL DEFAULT 0,
  reward_diamonds INTEGER NOT NULL DEFAULT 0
);

-- Game config (admin-adjustable)
CREATE TABLE public.game_config (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  key TEXT NOT NULL UNIQUE,
  value TEXT NOT NULL,
  description TEXT,
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Transaction log
CREATE TABLE public.transactions (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  type TEXT NOT NULL,
  amount BIGINT NOT NULL,
  currency TEXT NOT NULL DEFAULT 'points',
  description TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS on all tables
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.referrals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.achievements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_achievements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.daily_rewards ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.game_config ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.transactions ENABLE ROW LEVEL SECURITY;

-- Public read policies (this is a Telegram app, no Supabase auth - we use edge functions for writes)
CREATE POLICY "Anyone can read users" ON public.users FOR SELECT USING (true);
CREATE POLICY "Anyone can read tasks" ON public.tasks FOR SELECT USING (true);
CREATE POLICY "Anyone can read achievements" ON public.achievements FOR SELECT USING (true);
CREATE POLICY "Anyone can read daily_rewards" ON public.daily_rewards FOR SELECT USING (true);
CREATE POLICY "Anyone can read game_config" ON public.game_config FOR SELECT USING (true);
CREATE POLICY "Anyone can read referrals" ON public.referrals FOR SELECT USING (true);
CREATE POLICY "Anyone can read user_tasks" ON public.user_tasks FOR SELECT USING (true);
CREATE POLICY "Anyone can read user_achievements" ON public.user_achievements FOR SELECT USING (true);
CREATE POLICY "Anyone can read transactions" ON public.transactions FOR SELECT USING (true);

-- Service role will handle all writes through edge functions (no direct client writes)

-- Insert default game config
INSERT INTO public.game_config (key, value, description) VALUES
  ('referral_bonus_percent', '10', 'Percentage of referee earnings given to referrer'),
  ('signup_bonus', '500', 'Points given to referrer on new signup'),
  ('points_per_coin', '1000', 'Points needed for 1 coin'),
  ('coins_per_diamond', '500', 'Coins needed for 1 diamond'),
  ('max_energy', '100', 'Default max energy'),
  ('energy_regen_seconds', '60', 'Seconds per 1 energy regen'),
  ('tap_cooldown_ms', '50', 'Minimum ms between taps');

-- Insert default daily rewards (7 days)
INSERT INTO public.daily_rewards (day_number, reward_points, reward_coins, reward_diamonds) VALUES
  (1, 100, 0, 0),
  (2, 200, 0, 0),
  (3, 300, 1, 0),
  (4, 500, 2, 0),
  (5, 750, 3, 0),
  (6, 1000, 5, 0),
  (7, 2000, 10, 1);

-- Insert default achievements
INSERT INTO public.achievements (title, description, icon, requirement_type, requirement_value, reward_points) VALUES
  ('First Tap', 'Tap for the first time', '👆', 'total_taps', 1, 10),
  ('Tapping Machine', 'Reach 1,000 taps', '⚡', 'total_taps', 1000, 500),
  ('Tap Legend', 'Reach 10,000 taps', '🔥', 'total_taps', 10000, 2000),
  ('Coin Collector', 'Earn your first coin', '🪙', 'coins', 1, 100),
  ('Diamond Hands', 'Earn your first diamond', '💎', 'diamonds', 1, 1000),
  ('Level 5', 'Reach level 5', '⭐', 'level', 5, 500),
  ('Level 10', 'Reach level 10', '🌟', 'level', 10, 2000),
  ('Referral Master', 'Invite 5 friends', '👥', 'referrals', 5, 1500),
  ('Social Butterfly', 'Invite 10 friends', '🦋', 'referrals', 10, 5000),
  ('Week Warrior', 'Login 7 days in a row', '📅', 'daily_streak', 7, 1000);

-- Update timestamp trigger
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SET search_path = public;

CREATE TRIGGER update_users_updated_at
  BEFORE UPDATE ON public.users
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Indexes
CREATE INDEX idx_users_telegram_id ON public.users(telegram_id);
CREATE INDEX idx_users_points ON public.users(points DESC);
CREATE INDEX idx_users_level ON public.users(level DESC);
CREATE INDEX idx_users_referral_code ON public.users(referral_code);
CREATE INDEX idx_referrals_referrer ON public.referrals(referrer_id);
CREATE INDEX idx_transactions_user ON public.transactions(user_id);
