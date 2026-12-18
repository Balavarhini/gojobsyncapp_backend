'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Zap } from 'lucide-react';

interface BirdAdPopupProps {
  adBanner: {
    heroTitle: string;
    heroSubText: string;
    heroIsActive: boolean;
  };
  isDark: boolean;
  onOpenModal: () => void;
}

export default function BirdAdPopup({ adBanner, isDark, onOpenModal }: BirdAdPopupProps) {
  const [phase, setPhase] = useState<'bird' | 'egg' | 'revealed'>('bird');

  if (!adBanner?.heroIsActive) return null;

  const handleClickBird = () => {
    if (phase !== 'bird') return;
    setPhase('egg');

    // After 1.2 seconds of egg falling/hatching, reveal the ad
    setTimeout(() => {
      setPhase('revealed');
    }, 1200);
  };

  return (
    <div style={{ position: 'absolute', right: '-200px', top: '-40px', zIndex: 20 }} className="hidden md:flex">
      <AnimatePresence mode="wait">

        {/* PHASE 1 & 2: BIRD & EGG */}
        {(phase === 'bird' || phase === 'egg') && (
          <motion.div
            key="bird-container"
            initial={{ opacity: 0, scale: 0 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0, transition: { duration: 0.3 } }}
            style={{ position: 'relative', display: 'flex', flexDirection: 'column', alignItems: 'center', cursor: phase === 'bird' ? 'pointer' : 'default' }}
            onClick={handleClickBird}
          >
            {/* "Click me!" Tooltip */}
            {phase === 'bird' && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 1, duration: 0.5 }}
                style={{
                  background: 'white',
                  color: '#0f172a',
                  padding: '4px 10px',
                  borderRadius: '12px',
                  fontSize: '0.75rem',
                  fontWeight: 700,
                  boxShadow: '0 4px 12px rgba(0,0,0,0.1)',
                  position: 'absolute',
                  top: '-30px',
                  whiteSpace: 'nowrap'
                }}
              >
                Click me!
                <div style={{
                  position: 'absolute',
                  bottom: '-4px',
                  left: '50%',
                  transform: 'translateX(-50%)',
                  width: 0,
                  height: 0,
                  borderLeft: '5px solid transparent',
                  borderRight: '5px solid transparent',
                  borderTop: '5px solid white'
                }} />
              </motion.div>
            )}

            {/* Bird */}
            <motion.div
              animate={phase === 'bird' ? {
                y: [0, -10, 0],
              } : {
                y: -30,
                rotate: [0, -15, 15, 0]
              }}
              transition={phase === 'bird' ? {
                duration: 2,
                repeat: Infinity,
                ease: "easeInOut"
              } : {
                duration: 0.5
              }}
              style={{ fontSize: '3rem', filter: 'drop-shadow(0 10px 15px rgba(0,0,0,0.2))', zIndex: 2 }}
            >
              🐦
            </motion.div>

            {/* Egg dropping animation */}
            <AnimatePresence>
              {phase === 'egg' && (
                <motion.div
                  initial={{ opacity: 0, y: -20, scale: 0.5 }}
                  animate={{ opacity: 1, y: 50, scale: 1, rotate: [0, 180, 360] }}
                  exit={{ opacity: 0, scale: 2 }}
                  transition={{ duration: 1, ease: "easeOut" }}
                  style={{ fontSize: '2rem', position: 'absolute', top: '30px', zIndex: 1 }}
                >
                  🥚
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        )}

        {/* PHASE 3: REVEALED AD */}
        {phase === 'revealed' && (
          <motion.div
            key="ad-card"
            initial={{ opacity: 0, scale: 0.5, y: 40 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ type: "spring", bounce: 0.5, duration: 0.8 }}
            onClick={onOpenModal}
            style={{
              background: isDark ? 'rgba(30, 41, 59, 0.8)' : 'rgba(255, 255, 255, 0.9)',
              backdropFilter: 'blur(12px)',
              border: `1px solid ${isDark ? 'rgba(255,255,255,0.1)' : 'rgba(14, 165, 233, 0.2)'}`,
              boxShadow: '0 20px 40px -10px rgba(14, 165, 233, 0.2)',
              borderRadius: '20px',
              padding: '0.75rem 1rem',
              display: 'flex',
              alignItems: 'center',
              gap: '0.75rem',
              cursor: 'pointer',
              whiteSpace: 'nowrap'
            }}
            className="hover:scale-105 transition-transform shadow-[0_0_20px_rgba(14,165,233,0.3)] hover:shadow-[0_0_30px_rgba(14,165,233,0.5)]"
          >
            <div style={{ background: 'linear-gradient(135deg, #0ea5e9, #0077B6)', width: 36, height: 36, borderRadius: 10, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Zap size={18} color="white" />
            </div>
            <div style={{ textAlign: 'left' }}>
              <h4 style={{ fontSize: '0.9rem', fontWeight: 800, color: isDark ? 'white' : '#0f172a', margin: 0, letterSpacing: 'normal' }}>{adBanner.heroTitle || 'Mock AI'}</h4>
              <p style={{ fontSize: '0.75rem', fontWeight: 600, color: '#0ea5e9', margin: 0, letterSpacing: 'normal' }}>{adBanner.heroSubText || '₹49 Only'}</p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
