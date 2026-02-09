import { useGame } from '@/contexts/GameContext';

function formatNumber(n: number): string {
  if (n >= 1_000_000) return (n / 1_000_000).toFixed(1) + 'M';
  if (n >= 1_000) return (n / 1_000).toFixed(1) + 'K';
  return n.toString();
}

export default function CurrencyBar() {
  const { user } = useGame();
  if (!user) return null;

  return (
    <div className="flex items-center justify-between px-4 py-2">
      <div className="flex items-center gap-1.5 bg-secondary/60 rounded-full px-3 py-1.5">
        <span className="text-sm">⚡</span>
        <span className="text-sm font-semibold font-mono text-foreground">{formatNumber(user.points)}</span>
      </div>
      <div className="flex items-center gap-1.5 bg-secondary/60 rounded-full px-3 py-1.5">
        <span className="text-sm">🪙</span>
        <span className="text-sm font-semibold font-mono text-gold">{formatNumber(user.coins)}</span>
      </div>
      <div className="flex items-center gap-1.5 bg-secondary/60 rounded-full px-3 py-1.5">
        <span className="text-sm">💎</span>
        <span className="text-sm font-semibold font-mono text-diamond">{formatNumber(user.diamonds)}</span>
      </div>
    </div>
  );
}
