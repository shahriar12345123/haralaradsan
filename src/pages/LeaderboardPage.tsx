import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useGame } from '@/contexts/GameContext';
import BottomNav from '@/components/game/BottomNav';

interface LeaderboardEntry {
  telegram_id: number;
  username: string | null;
  first_name: string | null;
  level: number;
  points: number;
}

export default function LeaderboardPage() {
  const { user } = useGame();
  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);
  const [myRank, setMyRank] = useState<number | null>(null);

  useEffect(() => {
    async function load() {
      const { data } = await supabase
        .from('users')
        .select('telegram_id, username, first_name, level, points')
        .order('points', { ascending: false })
        .limit(100);
      if (data) {
        setEntries(data as LeaderboardEntry[]);
        if (user) {
          const rank = data.findIndex(e => e.telegram_id === user.telegram_id);
          setMyRank(rank >= 0 ? rank + 1 : null);
        }
      }
    }
    load();
  }, [user]);

  const medals = ['🥇', '🥈', '🥉'];

  return (
    <div className="flex flex-col h-full bg-background">
      <div className="px-4 pt-4 pb-2">
        <h1 className="text-xl font-bold text-foreground">🏆 Leaderboard</h1>
        {myRank && <p className="text-xs text-muted-foreground">Your rank: #{myRank}</p>}
      </div>

      <div className="flex-1 overflow-y-auto px-4 pb-4">
        <div className="space-y-2">
          {entries.map((entry, i) => {
            const isMe = user && entry.telegram_id === user.telegram_id;
            return (
              <div
                key={entry.telegram_id}
                className={`flex items-center gap-3 p-3 rounded-xl border ${
                  isMe ? 'bg-primary/10 border-primary/30' : 'bg-card border-border'
                }`}
              >
                <span className="w-8 text-center text-sm font-bold">
                  {i < 3 ? medals[i] : `#${i + 1}`}
                </span>
                <div className="flex-1 min-w-0">
                  <p className={`text-sm font-medium truncate ${isMe ? 'text-primary' : 'text-foreground'}`}>
                    {entry.first_name || entry.username || 'Player'}
                  </p>
                  <p className="text-xs text-muted-foreground">Level {entry.level}</p>
                </div>
                <p className="text-sm font-mono font-semibold text-accent">{entry.points.toLocaleString()}</p>
              </div>
            );
          })}
        </div>
      </div>

      <BottomNav />
    </div>
  );
}
