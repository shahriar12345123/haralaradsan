import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useGame } from '@/contexts/GameContext';
import { apiCompleteTask, apiClaimTask } from '@/lib/api';
import BottomNav from '@/components/game/BottomNav';
import { toast } from '@/hooks/use-toast';

interface Task {
  id: string;
  title: string;
  description: string | null;
  reward_points: number;
  channel_url: string | null;
  task_type: string;
}

interface UserTask {
  task_id: string;
  state: string;
}

export default function TasksPage() {
  const { user, refreshUser } = useGame();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [userTasks, setUserTasks] = useState<UserTask[]>([]);
  const [loadingTask, setLoadingTask] = useState<string | null>(null);

  useEffect(() => {
    async function load() {
      const [{ data: t }, { data: ut }] = await Promise.all([
        supabase.from('tasks').select('*').eq('is_active', true),
        user ? supabase.from('user_tasks').select('task_id, state').eq('user_id', user.id) : Promise.resolve({ data: [] }),
      ]);
      if (t) setTasks(t as Task[]);
      if (ut) setUserTasks(ut as UserTask[]);
    }
    load();
  }, [user]);

  const getTaskState = (taskId: string) => {
    return userTasks.find(ut => ut.task_id === taskId)?.state || 'not_started';
  };

  const handleTask = async (task: Task) => {
    if (!user) return;
    const state = getTaskState(task.id);
    setLoadingTask(task.id);
    try {
      if (state === 'not_started' || state === 'pending') {
        if (task.channel_url) window.open(task.channel_url, '_blank');
        await apiCompleteTask(user.telegram_id, task.id);
        setUserTasks(prev => {
          const existing = prev.find(ut => ut.task_id === task.id);
          if (existing) return prev.map(ut => ut.task_id === task.id ? { ...ut, state: 'completed' } : ut);
          return [...prev, { task_id: task.id, state: 'completed' }];
        });
      } else if (state === 'completed') {
        await apiClaimTask(user.telegram_id, task.id);
        setUserTasks(prev => prev.map(ut => ut.task_id === task.id ? { ...ut, state: 'claimed' } : ut));
        await refreshUser();
        toast({ title: '🎉 Claimed!', description: `+${task.reward_points} Points` });
      }
    } catch {
      toast({ title: 'Error', variant: 'destructive' });
    } finally {
      setLoadingTask(null);
    }
  };

  return (
    <div className="flex flex-col h-full bg-background">
      <div className="px-4 pt-4 pb-2">
        <h1 className="text-xl font-bold text-foreground">📋 Tasks</h1>
        <p className="text-xs text-muted-foreground">Complete tasks to earn Points</p>
      </div>

      <div className="flex-1 overflow-y-auto px-4 space-y-3 pb-4">
        {tasks.length === 0 ? (
          <div className="text-center py-12 text-muted-foreground text-sm">No tasks available</div>
        ) : (
          tasks.map(task => {
            const state = getTaskState(task.id);
            const isClaimed = state === 'claimed';
            return (
              <div key={task.id} className={`bg-card rounded-xl p-4 border border-border ${isClaimed ? 'opacity-60' : ''}`}>
                <div className="flex items-center justify-between">
                  <div className="flex-1">
                    <h3 className="text-sm font-semibold text-foreground">{task.title}</h3>
                    {task.description && <p className="text-xs text-muted-foreground mt-0.5">{task.description}</p>}
                    <p className="text-xs font-mono text-accent mt-1">+{task.reward_points} Points</p>
                  </div>
                  <button
                    onClick={() => handleTask(task)}
                    disabled={isClaimed || loadingTask === task.id}
                    className={`ml-3 px-4 py-2 rounded-lg text-xs font-semibold transition-colors ${
                      isClaimed
                        ? 'bg-secondary text-muted-foreground'
                        : state === 'completed'
                        ? 'bg-accent text-accent-foreground'
                        : 'bg-primary text-primary-foreground'
                    }`}
                  >
                    {isClaimed ? '✓ Done' : state === 'completed' ? 'Claim' : 'Start'}
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>

      <BottomNav />
    </div>
  );
}
