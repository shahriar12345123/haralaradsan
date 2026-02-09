import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useGame } from '@/contexts/GameContext';
import { apiClaimDailyReward } from '@/lib/api';
import BottomNav from '@/components/game/BottomNav';
import { toast } from '@/hooks/use-toast';

interface DailyReward {
  day_number: number;
  reward_points: number;
  reward_coins: number;
  reward_diamonds: number;
}

interface Achievement {
  id: string;
  title: string;
  description: string | null;
  icon: string;
  requirement_type: string;
  requirement_value: number;
  reward_points: number;
}

interface UserAchievement {
  achievement_id: string;
  claimed: boolean;
}

export default function RewardsPage() {
  const { user, refreshUser } = useGame();
  const [dailyRewards, setDailyRewards] = useState<DailyReward[]>([]);
  const [achievements, setAchievements] = useState<Achievement[]>([]);
  const [userAchievements, setUserAchievements] = useState<UserAchievement[]>([]);
  const [claiming, setClaiming] = useState(false);
  const [tab, setTab] = useState<'daily' | 'achievements'>('daily');

  useEffect(() => {
    async function load() {
      const [{ data: dr }, { data: ach }, { data: ua }] = await Promise.all([
        supabase.from('daily_rewards').select('*').order('day_number'),
        supabase.from('achievements').select('*'),
        user ? supabase.from('user_achievements').select('achievement_id, claimed').eq('user_id', user.id) : Promise.resolve({ data: [] }),
      ]);
      if (dr) setDailyRewards(dr as DailyReward[]);
      if (ach) setAchievements(ach as Achievement[]);
      if (ua) setUserAchievements(ua as UserAchievement[]);
    }
    load();
  }, [user]);

  const canClaimDaily = () => {
    if (!user || !user.last_daily_reward) return true;
    const last = new Date(user.last_daily_reward);
    const now = new Date();
    return now.getTime() - last.getTime() > 24 * 60 * 60 * 1000;
  };

  const handleClaimDaily = async () => {
    if (!user) return;
    setClaiming(true);
    try {
      await apiClaimDailyReward(user.telegram_id);
      await refreshUser();
      toast({ title: '🎁 Daily Reward Claimed!' });
    } catch {
      toast({ title: 'Error', variant: 'destructive' });
    } finally {
      setClaiming(false);
    }
  };

  const currentDay = user ? Math.min((user.daily_streak % 7) + 1, 7) : 1;

  return (
    <div className="flex flex-col h-full bg-background">
      <div className="px-4 pt-4 pb-2">
        <h1 className="text-xl font-bold text-foreground">🎁 Rewards</h1>
      </div>

      <div className="flex gap-2 px-4 mb-3">
        <button
          onClick={() => setTab('daily')}
          className={`flex-1 py-2 rounded-lg text-sm font-medium transition-colors ${tab === 'daily' ? 'bg-primary text-primary-foreground' : 'bg-secondary text-secondary-foreground'}`}
        >
          Daily
        </button>
        <button
          onClick={() => setTab('achievements')}
          className={`flex-1 py-2 rounded-lg text-sm font-medium transition-colors ${tab === 'achievements' ? 'bg-primary text-primary-foreground' : 'bg-secondary text-secondary-foreground'}`}
        >
          Achievements
        </button>
      </div>

      <div className="flex-1 overflow-y-auto px-4 pb-4">
        {tab === 'daily' ? (
          <div className="space-y-3">
            <div className="text-center mb-4">
              <p className="text-sm text-muted-foreground">Streak: {user?.daily_streak || 0} days 🔥</p>
              <button
                onClick={handleClaimDaily}
                disabled={!canClaimDaily() || claiming}
                className={`mt-2 px-6 py-3 rounded-xl text-sm font-bold transition-colors ${
                  canClaimDaily() ? 'bg-accent text-accent-foreground' : 'bg-secondary text-muted-foreground'
                }`}
              >
                {canClaimDaily() ? '🎁 Claim Daily Reward' : '⏰ Come Back Tomorrow'}
              </button>
            </div>

            <div className="grid grid-cols-7 gap-1.5">
              {dailyRewards.map(dr => {
                const isCurrent = dr.day_number === currentDay;
                const isPast = dr.day_number < currentDay;
                return (
                  <div
                    key={dr.day_number}
                    className={`rounded-lg p-2 text-center border ${
                      isCurrent ? 'bg-primary/20 border-primary' : isPast ? 'bg-secondary/60 border-border' : 'bg-card border-border'
                    }`}
                  >
                    <p className="text-[10px] text-muted-foreground">Day</p>
                    <p className="text-xs font-bold text-foreground">{dr.day_number}</p>
                    <p className="text-[10px] font-mono text-accent">{dr.reward_points}</p>
                    {isPast && <span className="text-[10px]">✓</span>}
                  </div>
                );
              })}
            </div>
          </div>
        ) : (
          <div className="space-y-2">
            {achievements.map(ach => {
              const ua = userAchievements.find(u => u.achievement_id === ach.id);
              const unlocked = !!ua;
              return (
                <div key={ach.id} className={`bg-card rounded-xl p-3 border border-border flex items-center gap-3 ${!unlocked ? 'opacity-50' : ''}`}>
                  <span className="text-2xl">{ach.icon}</span>
                  <div className="flex-1">
                    <p className="text-sm font-semibold text-foreground">{ach.title}</p>
                    <p className="text-xs text-muted-foreground">{ach.description}</p>
                    <p className="text-xs font-mono text-accent">+{ach.reward_points} Points</p>
                  </div>
                  {unlocked && <span className="text-sm text-energy">✓</span>}
                </div>
              );
            })}
          </div>
        )}
      </div>

      <BottomNav />
    </div>
  );
}
