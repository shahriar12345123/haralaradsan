import { useLocation, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';

const tabs = [
  { path: '/', icon: '🎮', label: 'Tap' },
  { path: '/tasks', icon: '📋', label: 'Tasks' },
  { path: '/referrals', icon: '👥', label: 'Friends' },
  { path: '/leaderboard', icon: '🏆', label: 'Top' },
  { path: '/rewards', icon: '🎁', label: 'Rewards' },
];

export default function BottomNav() {
  const location = useLocation();
  const navigate = useNavigate();

  return (
    <div className="flex items-center justify-around bg-card/80 backdrop-blur-lg border-t border-border px-2 py-1 safe-area-bottom">
      {tabs.map(tab => {
        const active = location.pathname === tab.path;
        return (
          <button
            key={tab.path}
            onClick={() => navigate(tab.path)}
            className="relative flex flex-col items-center gap-0.5 py-2 px-3 rounded-xl transition-colors"
          >
            {active && (
              <motion.div
                layoutId="nav-indicator"
                className="absolute inset-0 bg-primary/10 rounded-xl"
                transition={{ type: 'spring', bounce: 0.2, duration: 0.4 }}
              />
            )}
            <span className="text-lg relative z-10">{tab.icon}</span>
            <span className={`text-[10px] font-medium relative z-10 ${active ? 'text-primary' : 'text-muted-foreground'}`}>
              {tab.label}
            </span>
          </button>
        );
      })}
    </div>
  );
}
