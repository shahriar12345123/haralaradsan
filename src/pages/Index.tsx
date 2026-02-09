import { useState } from 'react';
import { useGame } from '@/contexts/GameContext';
import CurrencyBar from '@/components/game/CurrencyBar';
import LevelBadge from '@/components/game/LevelBadge';
import EnergyBar from '@/components/game/EnergyBar';
import TapArea from '@/components/game/TapArea';
import BottomNav from '@/components/game/BottomNav';
import ConvertModal from '@/components/game/ConvertModal';

export default function Index() {
  const { user, loading, error } = useGame();
  const [convertOpen, setConvertOpen] = useState(false);

  if (loading) {
    return (
      <div className="flex h-full items-center justify-center bg-background">
        <div className="text-center space-y-3">
          <div className="w-12 h-12 border-2 border-primary border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-muted-foreground text-sm">Loading game...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex h-full items-center justify-center bg-background p-6">
        <div className="text-center space-y-2">
          <p className="text-destructive text-lg">⚠️</p>
          <p className="text-sm text-muted-foreground">{error}</p>
        </div>
      </div>
    );
  }

  if (!user) return null;

  return (
    <div className="flex flex-col h-full bg-background">
      <LevelBadge />
      <CurrencyBar />

      <div className="px-6 py-1">
        <button
          onClick={() => setConvertOpen(true)}
          className="w-full py-2 rounded-lg bg-secondary/60 text-sm font-medium text-accent hover:bg-secondary transition-colors"
        >
          💱 Convert Currency
        </button>
      </div>

      <TapArea />
      <EnergyBar />

      <div className="px-6 pb-2 text-center">
        <p className="text-xs text-muted-foreground font-mono">
          +{user.points_per_tap} per tap · Level {user.level}
        </p>
      </div>

      <BottomNav />
      <ConvertModal open={convertOpen} onClose={() => setConvertOpen(false)} />
    </div>
  );
}
