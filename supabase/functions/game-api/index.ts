import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

function generateReferralCode(): string {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  let result = '';
  for (let i = 0; i < 8; i++) result += chars.charAt(Math.floor(Math.random() * chars.length));
  return result;
}

function xpForLevel(level: number): number {
  return Math.floor(100 * Math.pow(1.5, level - 1));
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  const supabase = createClient(
    Deno.env.get('SUPABASE_URL')!,
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
  );

  try {
    const body = await req.json();
    const { action } = body;

    switch (action) {
      case 'login': {
        const { telegramId, username, firstName, lastName, photoUrl, referralCode } = body;
        if (!telegramId) throw new Error('telegramId required');

        // Check existing user
        const { data: existing } = await supabase
          .from('users')
          .select('*')
          .eq('telegram_id', telegramId)
          .maybeSingle();

        if (existing) {
          // Update user info
          await supabase.from('users').update({
            username, first_name: firstName, last_name: lastName, photo_url: photoUrl,
          }).eq('telegram_id', telegramId);
          return json({ user: existing });
        }

        // New user
        const newReferralCode = generateReferralCode();
        const insertData: Record<string, unknown> = {
          telegram_id: telegramId,
          username, first_name: firstName, last_name: lastName, photo_url: photoUrl,
          referral_code: newReferralCode,
          xp_to_next_level: xpForLevel(1),
        };

        // Handle referral
        if (referralCode) {
          const { data: referrer } = await supabase
            .from('users')
            .select('id, telegram_id')
            .eq('referral_code', referralCode)
            .maybeSingle();

          if (referrer && referrer.telegram_id !== telegramId) {
            insertData.referred_by = referrer.id;
          }
        }

        const { data: newUser, error: insertErr } = await supabase
          .from('users')
          .insert(insertData)
          .select()
          .single();

        if (insertErr) throw insertErr;

        // Create referral record
        if (newUser.referred_by) {
          const { data: config } = await supabase
            .from('game_config')
            .select('value')
            .eq('key', 'signup_bonus')
            .single();
          const signupBonus = config ? parseInt(config.value) : 500;

          await supabase.from('referrals').insert({
            referrer_id: newUser.referred_by,
            referee_id: newUser.id,
            signup_bonus: signupBonus,
          });

          // Give referrer signup bonus
          await supabase.rpc('increment_points', { user_id_param: newUser.referred_by, amount: signupBonus });
        }

        return json({ user: newUser });
      }

      case 'tap': {
        const { telegramId, taps = 1 } = body;
        if (!telegramId) throw new Error('telegramId required');

        const { data: user } = await supabase
          .from('users')
          .select('*')
          .eq('telegram_id', telegramId)
          .single();

        if (!user) throw new Error('User not found');

        // Calculate energy regen
        const now = new Date();
        const lastUpdate = new Date(user.last_energy_update);
        const secondsElapsed = Math.floor((now.getTime() - lastUpdate.getTime()) / 1000);
        const regenEnergy = Math.min(secondsElapsed * user.energy_regen_rate, user.max_energy - user.energy);
        const currentEnergy = Math.min(user.energy + regenEnergy, user.max_energy);

        const actualTaps = Math.min(taps, currentEnergy);
        if (actualTaps <= 0) throw new Error('No energy');

        const pointsEarned = actualTaps * user.points_per_tap;
        let newXp = user.xp + pointsEarned;
        let newLevel = user.level;
        let newXpToNext = user.xp_to_next_level;
        let newPointsPerTap = user.points_per_tap;

        // Level up
        while (newXp >= newXpToNext) {
          newXp -= newXpToNext;
          newLevel++;
          newXpToNext = xpForLevel(newLevel);
          newPointsPerTap = Math.floor(1 + (newLevel - 1) * 0.5);
        }

        const { data: updated } = await supabase
          .from('users')
          .update({
            points: user.points + pointsEarned,
            xp: newXp,
            level: newLevel,
            xp_to_next_level: newXpToNext,
            points_per_tap: newPointsPerTap,
            energy: currentEnergy - actualTaps,
            last_energy_update: now.toISOString(),
            total_taps: user.total_taps + actualTaps,
          })
          .eq('telegram_id', telegramId)
          .select()
          .single();

        // Referral earnings (10% to referrer)
        if (user.referred_by && pointsEarned > 0) {
          const referralShare = Math.floor(pointsEarned * 0.1);
          if (referralShare > 0) {
            await supabase.from('users')
              .update({ points: supabase.rpc ? user.points : 0 })
              .eq('id', 'never'); // placeholder

            // Direct update for referrer
            const { data: referrer } = await supabase
              .from('users')
              .select('points')
              .eq('id', user.referred_by)
              .single();

            if (referrer) {
              await supabase.from('users')
                .update({ points: referrer.points + referralShare })
                .eq('id', user.referred_by);

              await supabase.from('referrals')
                .update({ lifetime_earnings: supabase.sql ? 0 : 0 })
                .eq('referrer_id', user.referred_by)
                .eq('referee_id', user.id);

              // Simpler approach: just increment
              const { data: ref } = await supabase
                .from('referrals')
                .select('lifetime_earnings')
                .eq('referrer_id', user.referred_by)
                .eq('referee_id', user.id)
                .maybeSingle();

              if (ref) {
                await supabase.from('referrals')
                  .update({ lifetime_earnings: ref.lifetime_earnings + referralShare })
                  .eq('referrer_id', user.referred_by)
                  .eq('referee_id', user.id);
              }
            }
          }
        }

        return json({ user: updated });
      }

      case 'convert': {
        const { telegramId, from, to, amount } = body;
        const { data: user } = await supabase
          .from('users')
          .select('*')
          .eq('telegram_id', telegramId)
          .single();

        if (!user) throw new Error('User not found');

        if (from === 'points' && to === 'coins') {
          const cost = amount * 1000;
          if (user.points < cost) throw new Error('Not enough points');
          const { data: updated } = await supabase.from('users')
            .update({ points: user.points - cost, coins: user.coins + amount })
            .eq('telegram_id', telegramId)
            .select().single();
          return json({ user: updated });
        }

        if (from === 'coins' && to === 'diamonds') {
          const cost = amount * 500;
          if (user.coins < cost) throw new Error('Not enough coins');
          const { data: updated } = await supabase.from('users')
            .update({ coins: user.coins - cost, diamonds: user.diamonds + amount })
            .eq('telegram_id', telegramId)
            .select().single();
          return json({ user: updated });
        }

        throw new Error('Invalid conversion');
      }

      case 'claim_daily': {
        const { telegramId } = body;
        const { data: user } = await supabase
          .from('users')
          .select('*')
          .eq('telegram_id', telegramId)
          .single();

        if (!user) throw new Error('User not found');

        const now = new Date();
        if (user.last_daily_reward) {
          const last = new Date(user.last_daily_reward);
          const hoursSince = (now.getTime() - last.getTime()) / (1000 * 60 * 60);
          if (hoursSince < 24) throw new Error('Already claimed today');
          // Check if streak is broken (more than 48 hours)
          if (hoursSince > 48) {
            await supabase.from('users').update({ daily_streak: 0 }).eq('telegram_id', telegramId);
            user.daily_streak = 0;
          }
        }

        const newStreak = user.daily_streak + 1;
        const dayNum = ((newStreak - 1) % 7) + 1;

        const { data: reward } = await supabase
          .from('daily_rewards')
          .select('*')
          .eq('day_number', dayNum)
          .single();

        if (!reward) throw new Error('Reward config missing');

        const { data: updated } = await supabase.from('users')
          .update({
            points: user.points + reward.reward_points,
            coins: user.coins + reward.reward_coins,
            diamonds: user.diamonds + reward.reward_diamonds,
            daily_streak: newStreak,
            last_daily_reward: now.toISOString(),
          })
          .eq('telegram_id', telegramId)
          .select().single();

        return json({ user: updated, reward });
      }

      case 'complete_task': {
        const { telegramId, taskId } = body;
        const { data: user } = await supabase
          .from('users')
          .select('id')
          .eq('telegram_id', telegramId)
          .single();

        if (!user) throw new Error('User not found');

        // Check if already exists
        const { data: existing } = await supabase
          .from('user_tasks')
          .select('id, state')
          .eq('user_id', user.id)
          .eq('task_id', taskId)
          .maybeSingle();

        if (existing && existing.state !== 'pending') {
          return json({ success: true, state: existing.state });
        }

        if (existing) {
          await supabase.from('user_tasks')
            .update({ state: 'completed', completed_at: new Date().toISOString() })
            .eq('id', existing.id);
        } else {
          await supabase.from('user_tasks').insert({
            user_id: user.id,
            task_id: taskId,
            state: 'completed',
            completed_at: new Date().toISOString(),
          });
        }

        return json({ success: true, state: 'completed' });
      }

      case 'claim_task': {
        const { telegramId, taskId } = body;
        const { data: user } = await supabase
          .from('users')
          .select('id, points')
          .eq('telegram_id', telegramId)
          .single();

        if (!user) throw new Error('User not found');

        const { data: ut } = await supabase
          .from('user_tasks')
          .select('id, state')
          .eq('user_id', user.id)
          .eq('task_id', taskId)
          .single();

        if (!ut || ut.state !== 'completed') throw new Error('Task not completed');

        const { data: task } = await supabase
          .from('tasks')
          .select('reward_points')
          .eq('id', taskId)
          .single();

        if (!task) throw new Error('Task not found');

        await supabase.from('user_tasks')
          .update({ state: 'claimed', claimed_at: new Date().toISOString() })
          .eq('id', ut.id);

        await supabase.from('users')
          .update({ points: user.points + task.reward_points })
          .eq('id', user.id);

        return json({ success: true });
      }

      default:
        throw new Error(`Unknown action: ${action}`);
    }
  } catch (error) {
    console.error('Game API error:', error);
    return new Response(
      JSON.stringify({ error: error.message }),
      { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});

function json(data: unknown) {
  return new Response(JSON.stringify(data), {
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });
}
