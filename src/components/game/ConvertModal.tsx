import { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { useGame } from '@/contexts/GameContext';
import { apiConvert } from '@/lib/api';
import { toast } from '@/hooks/use-toast';

interface Props {
  open: boolean;
  onClose: () => void;
}

export default function ConvertModal({ open, onClose }: Props) {
  const { user, refreshUser } = useGame();
  const [loading, setLoading] = useState(false);
  const [tab, setTab] = useState<'coins' | 'diamonds'>('coins');

  if (!user) return null;

  const canConvertCoins = user.points >= 1000;
  const canConvertDiamonds = user.coins >= 500;
  const maxCoins = Math.floor(user.points / 1000);
  const maxDiamonds = Math.floor(user.coins / 500);

  const handleConvert = async () => {
    setLoading(true);
    try {
      if (tab === 'coins') {
        await apiConvert(user.telegram_id, 'points', 'coins', maxCoins);
      } else {
        await apiConvert(user.telegram_id, 'coins', 'diamonds', maxDiamonds);
      }
      await refreshUser();
      toast({ title: 'Converted!', description: `Successfully converted ${tab === 'coins' ? 'Points → Coins' : 'Coins → Diamonds'}` });
      onClose();
    } catch {
      toast({ title: 'Error', description: 'Conversion failed', variant: 'destructive' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={v => !v && onClose()}>
      <DialogContent className="bg-card border-border max-w-sm">
        <DialogHeader>
          <DialogTitle className="text-foreground">Convert Currency</DialogTitle>
        </DialogHeader>

        <div className="flex gap-2 mb-4">
          <button
            onClick={() => setTab('coins')}
            className={`flex-1 py-2 rounded-lg text-sm font-medium transition-colors ${tab === 'coins' ? 'bg-primary text-primary-foreground' : 'bg-secondary text-secondary-foreground'}`}
          >
            Points → Coins
          </button>
          <button
            onClick={() => setTab('diamonds')}
            className={`flex-1 py-2 rounded-lg text-sm font-medium transition-colors ${tab === 'diamonds' ? 'bg-diamond text-diamond-foreground' : 'bg-secondary text-secondary-foreground'}`}
          >
            Coins → Diamonds
          </button>
        </div>

        {tab === 'coins' ? (
          <div className="text-center space-y-3">
            <p className="text-sm text-muted-foreground">1,000 Points = 1 Coin</p>
            <p className="text-2xl font-bold font-mono text-foreground">
              {user.points.toLocaleString()} ⚡ → {maxCoins} 🪙
            </p>
            <Button onClick={handleConvert} disabled={!canConvertCoins || loading} className="w-full">
              {canConvertCoins ? `Convert ${maxCoins} Coins` : 'Not enough Points'}
            </Button>
          </div>
        ) : (
          <div className="text-center space-y-3">
            <p className="text-sm text-muted-foreground">500 Coins = 1 Diamond</p>
            <p className="text-2xl font-bold font-mono text-foreground">
              {user.coins.toLocaleString()} 🪙 → {maxDiamonds} 💎
            </p>
            <Button onClick={handleConvert} disabled={!canConvertDiamonds || loading} className="w-full">
              {canConvertDiamonds ? `Convert ${maxDiamonds} Diamonds` : 'Not enough Coins'}
            </Button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
