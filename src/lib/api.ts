const FUNCTIONS_URL = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1`;

async function callFunction(name: string, body: Record<string, unknown>) {
  const res = await fetch(`${FUNCTIONS_URL}/${name}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'apikey': import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
    },
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: 'Unknown error' }));
    throw new Error(err.error || 'API call failed');
  }
  return res.json();
}

export async function apiLogin(telegramId: number, username?: string, firstName?: string, lastName?: string, photoUrl?: string, referralCode?: string, initData?: string) {
  return callFunction('game-api', {
    action: 'login',
    telegramId,
    username,
    firstName,
    lastName,
    photoUrl,
    referralCode,
    initData,
  });
}

export async function apiTap(telegramId: number, taps: number = 1) {
  return callFunction('game-api', { action: 'tap', telegramId, taps });
}

export async function apiConvert(telegramId: number, from: string, to: string, amount: number) {
  return callFunction('game-api', { action: 'convert', telegramId, from, to, amount });
}

export async function apiClaimDailyReward(telegramId: number) {
  return callFunction('game-api', { action: 'claim_daily', telegramId });
}

export async function apiCompleteTask(telegramId: number, taskId: string) {
  return callFunction('game-api', { action: 'complete_task', telegramId, taskId });
}

export async function apiClaimTask(telegramId: number, taskId: string) {
  return callFunction('game-api', { action: 'claim_task', telegramId, taskId });
}
