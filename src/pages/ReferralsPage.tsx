import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useGame } from '@/contexts/GameContext';
import BottomNav from '@/components/game/BottomNav';
import { toast } from '@/hooks/use-toast';

interface Referral {
  referee_id: string;
  lifetime_earnings: number;
  created_at: string;
  users: { username: string | null; first_name: string | null; level: number } | null;
}

export default function ReferralsPage() {
  const { user } = useGame();
  const [referrals, setReferrals] = useState<Referral[]>([]);
  const [totalEarnings, setTotalEarnings] = useState(0);

  useEffect(() => {
    async function load() {
      if (!user) return;
      const { data } = await supabase
        .from('referrals')
        .select('referee_id, lifetime_earnings, created_at, users:referee_id(username, first_name, level)')
        .eq('referrer_id', user.id)
        .order('created_at', { ascending: false });
      if (data) {
        setReferrals(data as unknown as Referral[]);
        setTotalEarnings(data.reduce((sum, r) => sum + (r.lifetime_earnings || 0), 0));
      }
    }
    load();
  }, [user]);

  const referralLink = user ? `https://t.me/aralardasan_bot?start=${user.referral_code}` : '';

  const copyLink = () => {
    navigator.clipboard.writeText(referralLink);
    toast({ title: 'Copied!', description: 'Referral link copied to clipboard' });
  };

  const shareLink = () => {
    const text = `Join me and earn crypto! 🚀`;
    const url = `https://t.me/share/url?url=${encodeURIComponent(referralLink)}&text=${encodeURIComponent(text)}`;
    window.open(url, '_blank');
  };

  return (
    <div className="flex flex-col h-full bg-background">
      <div className="px-4 pt-4 pb-2">
        <h1 className="text-xl font-bold text-foreground">👥 Invite Friends</h1>
        <p className="text-xs text-muted-foreground">Earn 10% of your friends' Points forever</p>
      </div>

      <div className="flex-1 overflow-y-auto px-4 space-y-4 pb-4">
        {/* Stats */}
        <div className="grid grid-cols-2 gap-3">
          <div className="bg-card rounded-xl p-4 border border-border text-center">
            <p className="text-2xl font-bold font-mono text-primary">{referrals.length}</p>
            <p className="text-xs text-muted-foreground">Total Invites</p>
          </div>
          <div className="bg-card rounded-xl p-4 border border-border text-center">
            <p className="text-2xl font-bold font-mono text-accent">{totalEarnings.toLocaleString()}</p>
            <p className="text-xs text-muted-foreground">Total Earnings</p>
          </div>
        </div>

        {/* Referral link */}
        <div className="bg-card rounded-xl p-4 border border-border space-y-3">
          <p className="text-sm font-medium text-foreground">Your Referral Link</p>
          <div className="bg-secondary rounded-lg px-3 py-2">
            <p className="text-xs font-mono text-muted-foreground truncate">{referralLink}</p>
          </div>
          <div className="flex gap-2">
            <button onClick={copyLink} className="flex-1 py-2 bg-secondary text-secondary-foreground rounded-lg text-sm font-medium">
              📋 Copy
            </button>
            <button onClick={shareLink} className="flex-1 py-2 bg-primary text-primary-foreground rounded-lg text-sm font-medium">
              📤 Share
            </button>
          </div>
        </div>

        {/* Referral list */}
        <div>
          <h2 className="text-sm font-semibold text-foreground mb-2">Your Friends</h2>
          {referrals.length === 0 ? (
            <p className="text-center py-8 text-sm text-muted-foreground">No referrals yet. Share your link!</p>
          ) : (
            <div className="space-y-2">
              {referrals.map(r => (
                <div key={r.referee_id} className="bg-card rounded-xl p-3 border border-border flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-foreground">
                      {r.users?.first_name || r.users?.username || 'User'}
                    </p>
                    <p className="text-xs text-muted-foreground">Level {r.users?.level || 1}</p>
                  </div>
                  <p className="text-sm font-mono text-accent">+{r.lifetime_earnings}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <BottomNav />
    </div>
  );
}
