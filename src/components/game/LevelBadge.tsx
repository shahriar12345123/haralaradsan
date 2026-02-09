import { useGame } from '@/contexts/GameContext';

export default function LevelBadge() {
  const { user } = useGame();
  if (!user) return null;

  const xpPct = (user.xp / user.xp_to_next_level) * 100;

  return (
    <div className="px-6 py-1">
      <div className="flex items-center justify-between mb-1">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-full bg-primary/20 border border-primary/40 flex items-center justify-center">
            <span className="text-xs font-bold text-primary">{user.level}</span>
          </div>
          <span className="text-sm font-medium text-foreground">{user.first_name || user.username || 'Player'}</span>
        </div>
        <span className="text-xs font-mono text-xp">XP {user.xp}/{user.xp_to_next_level}</span>
      </div>
      <div className="h-1.5 bg-secondary rounded-full overflow-hidden">
        <div
          className="h-full rounded-full transition-all duration-300"
          style={{
            width: `${Math.min(xpPct, 100)}%`,
            background: `linear-gradient(90deg, hsl(var(--xp-purple)), hsl(var(--primary)))`,
          }}
        />
      </div>
    </div>
  );
}
