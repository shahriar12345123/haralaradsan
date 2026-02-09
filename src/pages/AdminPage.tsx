import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from '@/hooks/use-toast';

interface ConfigItem {
  id: string;
  key: string;
  value: string;
  description: string | null;
}

interface Task {
  id: string;
  title: string;
  description: string | null;
  reward_points: number;
  channel_url: string | null;
  is_active: boolean;
}

export default function AdminPage() {
  const [configs, setConfigs] = useState<ConfigItem[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [tab, setTab] = useState<'config' | 'tasks' | 'stats'>('stats');
  const [stats, setStats] = useState({ totalUsers: 0, totalTaps: 0, totalPoints: 0 });
  const [newTask, setNewTask] = useState({ title: '', description: '', reward_points: 100, channel_url: '' });

  useEffect(() => {
    async function load() {
      const [{ data: c }, { data: t }, { data: u }] = await Promise.all([
        supabase.from('game_config').select('*'),
        supabase.from('tasks').select('*'),
        supabase.from('users').select('total_taps, points'),
      ]);
      if (c) setConfigs(c as ConfigItem[]);
      if (t) setTasks(t as Task[]);
      if (u) {
        setStats({
          totalUsers: u.length,
          totalTaps: u.reduce((s, x) => s + (x.total_taps || 0), 0),
          totalPoints: u.reduce((s, x) => s + (x.points || 0), 0),
        });
      }
    }
    load();
  }, []);

  const updateConfig = async (id: string, value: string) => {
    setConfigs(prev => prev.map(c => c.id === id ? { ...c, value } : c));
    // Note: Admin writes would go through an edge function in production
    toast({ title: 'Updated locally', description: 'Config changes require admin edge function to persist' });
  };

  return (
    <div className="min-h-screen bg-background p-4">
      <div className="max-w-lg mx-auto">
        <h1 className="text-xl font-bold text-foreground mb-4">⚙️ Admin Panel</h1>

        <div className="flex gap-2 mb-4">
          {(['stats', 'config', 'tasks'] as const).map(t => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={`flex-1 py-2 rounded-lg text-sm font-medium transition-colors capitalize ${tab === t ? 'bg-primary text-primary-foreground' : 'bg-secondary text-secondary-foreground'}`}
            >
              {t}
            </button>
          ))}
        </div>

        {tab === 'stats' && (
          <div className="grid grid-cols-3 gap-3">
            <div className="bg-card rounded-xl p-4 border border-border text-center">
              <p className="text-2xl font-bold font-mono text-primary">{stats.totalUsers}</p>
              <p className="text-xs text-muted-foreground">Users</p>
            </div>
            <div className="bg-card rounded-xl p-4 border border-border text-center">
              <p className="text-2xl font-bold font-mono text-accent">{stats.totalTaps.toLocaleString()}</p>
              <p className="text-xs text-muted-foreground">Total Taps</p>
            </div>
            <div className="bg-card rounded-xl p-4 border border-border text-center">
              <p className="text-2xl font-bold font-mono text-energy">{stats.totalPoints.toLocaleString()}</p>
              <p className="text-xs text-muted-foreground">Total Points</p>
            </div>
          </div>
        )}

        {tab === 'config' && (
          <div className="space-y-3">
            {configs.map(config => (
              <div key={config.id} className="bg-card rounded-xl p-3 border border-border">
                <label className="text-xs text-muted-foreground">{config.description || config.key}</label>
                <input
                  type="text"
                  value={config.value}
                  onChange={e => updateConfig(config.id, e.target.value)}
                  className="w-full mt-1 bg-secondary rounded-lg px-3 py-2 text-sm text-foreground border-none outline-none"
                />
              </div>
            ))}
          </div>
        )}

        {tab === 'tasks' && (
          <div className="space-y-4">
            <div className="bg-card rounded-xl p-4 border border-border space-y-3">
              <h3 className="text-sm font-semibold text-foreground">Add Task</h3>
              <input
                placeholder="Task title"
                value={newTask.title}
                onChange={e => setNewTask(p => ({ ...p, title: e.target.value }))}
                className="w-full bg-secondary rounded-lg px-3 py-2 text-sm text-foreground"
              />
              <input
                placeholder="Channel URL (optional)"
                value={newTask.channel_url}
                onChange={e => setNewTask(p => ({ ...p, channel_url: e.target.value }))}
                className="w-full bg-secondary rounded-lg px-3 py-2 text-sm text-foreground"
              />
              <input
                type="number"
                placeholder="Reward points"
                value={newTask.reward_points}
                onChange={e => setNewTask(p => ({ ...p, reward_points: Number(e.target.value) }))}
                className="w-full bg-secondary rounded-lg px-3 py-2 text-sm text-foreground"
              />
              <button className="w-full py-2 bg-primary text-primary-foreground rounded-lg text-sm font-medium">
                Add Task (requires admin API)
              </button>
            </div>

            <div className="space-y-2">
              {tasks.map(task => (
                <div key={task.id} className="bg-card rounded-xl p-3 border border-border flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-foreground">{task.title}</p>
                    <p className="text-xs text-muted-foreground">+{task.reward_points} pts</p>
                  </div>
                  <span className={`text-xs px-2 py-1 rounded ${task.is_active ? 'bg-energy/20 text-energy' : 'bg-destructive/20 text-destructive'}`}>
                    {task.is_active ? 'Active' : 'Inactive'}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
