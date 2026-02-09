import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { getTelegramUser, getStartParam, isInTelegram, getMockUser, type TelegramUser } from '@/lib/telegram';
import { apiLogin, apiTap } from '@/lib/api';

interface GameUser {
  id: string;
  telegram_id: number;
  username: string | null;
  first_name: string | null;
  points: number;
  coins: number;
  diamonds: number;
  level: number;
  xp: number;
  xp_to_next_level: number;
  points_per_tap: number;
  energy: number;
  max_energy: number;
  energy_regen_rate: number;
  last_energy_update: string;
  daily_streak: number;
  last_daily_reward: string | null;
  referral_code: string;
  total_taps: number;
}

interface GameContextType {
  user: GameUser | null;
  loading: boolean;
  error: string | null;
  tap: () => void;
  refreshUser: () => Promise<void>;
  telegramUser: TelegramUser | null;
  floatingPoints: { id: number; x: number; y: number; value: number }[];
}

const GameContext = createContext<GameContextType | null>(null);

export function GameProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<GameUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [telegramUser, setTelegramUser] = useState<TelegramUser | null>(null);
  const [floatingPoints, setFloatingPoints] = useState<{ id: number; x: number; y: number; value: number }[]>([]);
  const pointIdRef = useRef(0);
  const tapBufferRef = useRef(0);
  const tapTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const energyTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const refreshUser = useCallback(async () => {
    if (!telegramUser) return;
    const { data } = await supabase
      .from('users')
      .select('*')
      .eq('telegram_id', telegramUser.id)
      .maybeSingle();
    if (data) setUser(data as unknown as GameUser);
  }, [telegramUser]);

  // Initialize
  useEffect(() => {
    async function init() {
      try {
        const tgUser = isInTelegram() ? getTelegramUser() : getMockUser();
        if (!tgUser) {
          setError('Please open this app inside Telegram');
          setLoading(false);
          return;
        }
        setTelegramUser(tgUser);
        const startParam = getStartParam();

        const result = await apiLogin(
          tgUser.id,
          tgUser.username,
          tgUser.first_name,
          tgUser.last_name,
          tgUser.photo_url,
          startParam,
          window.Telegram?.WebApp?.initData,
        );
        setUser(result.user);
      } catch (e: unknown) {
        setError(e instanceof Error ? e.message : 'Failed to initialize');
      } finally {
        setLoading(false);
      }
    }
    init();
  }, []);

  // Energy regeneration (client-side visual)
  useEffect(() => {
    if (!user) return;
    energyTimerRef.current = setInterval(() => {
      setUser(prev => {
        if (!prev || prev.energy >= prev.max_energy) return prev;
        return { ...prev, energy: Math.min(prev.energy + 1, prev.max_energy) };
      });
    }, 1000);
    return () => { if (energyTimerRef.current) clearInterval(energyTimerRef.current); };
  }, [user?.id]);

  const tap = useCallback(() => {
    if (!user || user.energy <= 0) return;

    // Optimistic update
    setUser(prev => {
      if (!prev) return prev;
      return {
        ...prev,
        points: prev.points + prev.points_per_tap,
        xp: prev.xp + prev.points_per_tap,
        energy: prev.energy - 1,
        total_taps: prev.total_taps + 1,
      };
    });

    // Add floating point
    const id = pointIdRef.current++;
    const x = 40 + Math.random() * 20;
    const y = 30 + Math.random() * 10;
    setFloatingPoints(prev => [...prev, { id, x, y, value: user.points_per_tap }]);
    setTimeout(() => {
      setFloatingPoints(prev => prev.filter(p => p.id !== id));
    }, 800);

    // Buffer taps and send in batch
    tapBufferRef.current += 1;
    if (tapTimerRef.current) clearTimeout(tapTimerRef.current);
    tapTimerRef.current = setTimeout(async () => {
      const taps = tapBufferRef.current;
      tapBufferRef.current = 0;
      try {
        const result = await apiTap(user.telegram_id, taps);
        if (result.user) setUser(result.user);
      } catch {
        // Revert on failure
        refreshUser();
      }
    }, 300);
  }, [user, refreshUser]);

  return (
    <GameContext.Provider value={{ user, loading, error, tap, refreshUser, telegramUser, floatingPoints }}>
      {children}
    </GameContext.Provider>
  );
}

export function useGame() {
  const ctx = useContext(GameContext);
  if (!ctx) throw new Error('useGame must be used within GameProvider');
  return ctx;
}
