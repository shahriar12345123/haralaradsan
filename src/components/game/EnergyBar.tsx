import { useGame } from '@/contexts/GameContext';

export default function EnergyBar() {
  const { user } = useGame();
  if (!user) return null;

  const pct = (user.energy / user.max_energy) * 100;

  return (
    <div className="px-6 py-2">
      <div className="flex items-center justify-between mb-1">
        <span className="text-xs text-muted-foreground">⚡ Energy</span>
        <span className="text-xs font-mono text-energy">{user.energy}/{user.max_energy}</span>
      </div>
      <div className="h-2 bg-secondary rounded-full overflow-hidden">
        <div
          className="h-full rounded-full transition-all duration-300"
          style={{
            width: `${pct}%`,
            background: `linear-gradient(90deg, hsl(var(--energy-green)), hsl(var(--primary)))`,
          }}
        />
      </div>
    </div>
  );
}
