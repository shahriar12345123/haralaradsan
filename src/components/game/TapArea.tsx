import { useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useGame } from '@/contexts/GameContext';
import { hapticFeedback } from '@/lib/telegram';

export default function TapArea() {
  const { user, tap, floatingPoints } = useGame();
  const tapRef = useRef<HTMLDivElement>(null);

  const handleTap = (e: React.PointerEvent) => {
    e.preventDefault();
    if (!user || user.energy <= 0) return;
    hapticFeedback('light');
    tap();
  };

  const noEnergy = !user || user.energy <= 0;

  return (
    <div className="flex-1 flex items-center justify-center relative select-none">
      {/* Floating points */}
      <AnimatePresence>
        {floatingPoints.map(fp => (
          <motion.div
            key={fp.id}
            initial={{ opacity: 1, y: 0 }}
            animate={{ opacity: 0, y: -80 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.8, ease: 'easeOut' }}
            className="absolute text-2xl font-bold text-primary pointer-events-none z-10"
            style={{ left: `${fp.x}%`, top: `${fp.y}%` }}
          >
            +{fp.value}
          </motion.div>
        ))}
      </AnimatePresence>

      <motion.div
        ref={tapRef}
        onPointerDown={handleTap}
        whileTap={noEnergy ? {} : { scale: 0.92 }}
        className={`relative w-44 h-44 rounded-full flex items-center justify-center cursor-pointer touch-none ${
          noEnergy ? 'opacity-40' : 'pulse-glow'
        }`}
        style={{
          background: `radial-gradient(circle at 40% 40%, hsl(var(--primary) / 0.3), hsl(var(--background)) 70%)`,
          border: '2px solid hsl(var(--primary) / 0.4)',
        }}
      >
        <div className="w-32 h-32 rounded-full flex items-center justify-center"
          style={{
            background: `radial-gradient(circle at 40% 40%, hsl(var(--primary) / 0.2), transparent 70%)`,
            border: '1px solid hsl(var(--primary) / 0.2)',
          }}
        >
          <span className="text-6xl">⚡</span>
        </div>
      </motion.div>

      {noEnergy && (
        <div className="absolute bottom-4 text-center">
          <p className="text-sm text-muted-foreground">Recharging energy...</p>
        </div>
      )}
    </div>
  );
}
