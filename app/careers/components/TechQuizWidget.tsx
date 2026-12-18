'use client';

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronRight, Brain, Grid3X3, Keyboard, Gamepad2, Route } from 'lucide-react';
import TechQuiz from './games/TechQuiz';
import MiniSudoku from './games/MiniSudoku';
import CodeWordle from './games/CodeWordle';
import SnakeGame from './games/SnakeGame';
import ZipGame from './games/ZipGame';

type GameType = 'menu' | 'techquiz' | 'minisudoku' | 'codewordle' | 'snakegame' | 'zipgame';

const GAMES = [
  {
    id: 'zipgame',
    title: 'Zip #521',
    subtitle: 'Find the hidden word path',
    icon: <Route size={24} color="white" />,
    color: '#f97316', // Orange
  },
  {
    id: 'minisudoku',
    title: 'Mini Sudoku #374',
    subtitle: 'The classic game, made mini',
    icon: <Grid3X3 size={24} color="white" />,
    color: '#10b981', // Emerald green
  },
  {
    id: 'codewordle',
    title: 'Code Wordle #73',
    subtitle: 'Guess the tech term',
    icon: <Keyboard size={24} color="white" />,
    color: '#f59e0b', // Amber
  },
  {
    id: 'techquiz',
    title: 'Tech Quiz #156',
    subtitle: 'Test your knowledge',
    icon: <Brain size={24} color="white" />,
    color: '#8b5cf6', // Purple
  },
  {
    id: 'snakegame',
    title: 'Retro Snake',
    subtitle: 'Classic nostalgia',
    icon: <Gamepad2 size={24} color="white" />,
    color: '#ef4444', // Red
  }
];

export default function TechQuizWidget({ isDark }: { isDark: boolean }) {
  const [activeGame, setActiveGame] = useState<GameType>('menu');

  return (
    <motion.div 
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      style={{
        background: isDark ? 'rgba(30, 41, 59, 0.95)' : 'rgba(255, 255, 255, 0.95)',
        border: `1px solid ${isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.1)'}`,
        borderRadius: 20,
        padding: '1.25rem',
        boxShadow: isDark ? '0 10px 30px rgba(0,0,0,0.3)' : '0 10px 30px rgba(0,0,0,0.05)',
        backdropFilter: 'blur(10px)',
        minHeight: '350px',
        display: 'flex',
        flexDirection: 'column'
      }}
    >
      <AnimatePresence mode="wait">
        {activeGame === 'menu' && (
          <motion.div 
            key="menu"
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            transition={{ duration: 0.2 }}
          >
            <h3 style={{ fontSize: '1.1rem', fontWeight: 800, color: isDark ? 'white' : '#0f172a', marginBottom: '1rem' }}>
              Today's puzzles
            </h3>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem', maxHeight: '350px', overflowY: 'auto' }} className="custom-scrollbar pr-1">
              {GAMES.map(game => (
                <button
                  key={game.id}
                  onClick={() => setActiveGame(game.id as GameType)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '0.75rem',
                    background: 'transparent',
                    border: 'none',
                    borderRadius: 12,
                    cursor: 'pointer',
                    width: '100%',
                    textAlign: 'left',
                    transition: 'background 0.2s'
                  }}
                  className={isDark ? "hover:bg-white/10" : "hover:bg-slate-100"}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                    <div style={{ background: game.color, borderRadius: 10, width: 40, height: 40, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                      {game.icon}
                    </div>
                    <div>
                      <div style={{ fontSize: '0.9rem', fontWeight: 700, color: isDark ? 'white' : '#1e293b', marginBottom: 2 }}>
                        {game.title}
                      </div>
                      <div style={{ fontSize: '0.75rem', color: isDark ? '#94a3b8' : '#64748b' }}>
                        {game.subtitle}
                      </div>
                    </div>
                  </div>
                  <ChevronRight size={18} color={isDark ? '#64748b' : '#94a3b8'} />
                </button>
              ))}
            </div>
          </motion.div>
        )}

        {activeGame === 'techquiz' && (
          <motion.div key="techquiz" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 20 }} transition={{ duration: 0.2 }} style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
            <TechQuiz isDark={isDark} onBack={() => setActiveGame('menu')} />
          </motion.div>
        )}
        
        {activeGame === 'minisudoku' && (
          <motion.div key="minisudoku" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 20 }} transition={{ duration: 0.2 }} style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
            <MiniSudoku isDark={isDark} onBack={() => setActiveGame('menu')} />
          </motion.div>
        )}

        {activeGame === 'codewordle' && (
          <motion.div key="codewordle" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 20 }} transition={{ duration: 0.2 }} style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
            <CodeWordle isDark={isDark} onBack={() => setActiveGame('menu')} />
          </motion.div>
        )}

        {activeGame === 'snakegame' && (
          <motion.div key="snakegame" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 20 }} transition={{ duration: 0.2 }} style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
            <SnakeGame isDark={isDark} onBack={() => setActiveGame('menu')} />
          </motion.div>
        )}

        {activeGame === 'zipgame' && (
          <motion.div key="zipgame" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 20 }} transition={{ duration: 0.2 }} style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
            <ZipGame isDark={isDark} onBack={() => setActiveGame('menu')} />
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
