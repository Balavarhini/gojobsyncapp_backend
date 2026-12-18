'use client';

import React, { useState, useEffect, useCallback, useRef } from 'react';
import { motion } from 'framer-motion';
import { ArrowLeft, Trophy, RotateCcw, Gamepad2 } from 'lucide-react';

const GRID_SIZE = 15;
const INITIAL_SNAKE = [[7, 7]];
const INITIAL_FOOD = [3, 3];
const INITIAL_DIRECTION = [0, -1]; // Moving Up initially
const SPEED = 150; // ms

export default function SnakeGame({ isDark, onBack }: { isDark: boolean; onBack: () => void }) {
  const [snake, setSnake] = useState<number[][]>(INITIAL_SNAKE);
  const [food, setFood] = useState<number[]>(INITIAL_FOOD);
  const [direction, setDirection] = useState<number[]>(INITIAL_DIRECTION);
  const [gameOver, setGameOver] = useState(false);
  const [score, setScore] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  
  // Use a ref to keep track of the latest direction to prevent quick double-turn self-collision
  const directionRef = useRef(direction);

  const generateFood = useCallback((currentSnake: number[][]) => {
    let newFood: number[];
    while (true) {
      newFood = [
        Math.floor(Math.random() * GRID_SIZE),
        Math.floor(Math.random() * GRID_SIZE)
      ];
      // Make sure food is not on the snake
      const isOnSnake = currentSnake.some(segment => segment[0] === newFood[0] && segment[1] === newFood[1]);
      if (!isOnSnake) break;
    }
    return newFood;
  }, []);

  const handleKeyDown = useCallback((e: KeyboardEvent) => {
    // Prevent default scrolling for arrow keys
    if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", " "].includes(e.key)) {
      e.preventDefault();
    }

    if (gameOver) return;

    if (e.key === ' ' || e.key === 'Escape') {
      setIsPaused(p => !p);
      return;
    }

    const currentDir = directionRef.current;
    
    switch (e.key) {
      case 'ArrowUp':
      case 'w':
      case 'W':
        if (currentDir[1] !== 1) directionRef.current = [0, -1];
        break;
      case 'ArrowDown':
      case 's':
      case 'S':
        if (currentDir[1] !== -1) directionRef.current = [0, 1];
        break;
      case 'ArrowLeft':
      case 'a':
      case 'A':
        if (currentDir[0] !== 1) directionRef.current = [-1, 0];
        break;
      case 'ArrowRight':
      case 'd':
      case 'D':
        if (currentDir[0] !== -1) directionRef.current = [1, 0];
        break;
    }
  }, [gameOver]);

  useEffect(() => {
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleKeyDown]);

  useEffect(() => {
    if (gameOver || isPaused) return;

    const moveSnake = () => {
      setSnake(prevSnake => {
        const head = prevSnake[0];
        const currentDir = directionRef.current;
        const newHead = [head[0] + currentDir[0], head[1] + currentDir[1]];

        // Check Wall Collision
        if (
          newHead[0] < 0 || 
          newHead[0] >= GRID_SIZE || 
          newHead[1] < 0 || 
          newHead[1] >= GRID_SIZE
        ) {
          setGameOver(true);
          return prevSnake;
        }

        // Check Self Collision
        for (let i = 0; i < prevSnake.length; i++) {
          if (newHead[0] === prevSnake[i][0] && newHead[1] === prevSnake[i][1]) {
            setGameOver(true);
            return prevSnake;
          }
        }

        const newSnake = [newHead, ...prevSnake];

        // Check Food Collision
        if (newHead[0] === food[0] && newHead[1] === food[1]) {
          setScore(s => s + 10);
          setFood(generateFood(newSnake));
        } else {
          newSnake.pop(); // Remove tail if no food eaten
        }

        // Sync state direction with ref
        setDirection(currentDir);

        return newSnake;
      });
    };

    const interval = setInterval(moveSnake, Math.max(50, SPEED - (score * 2))); // Speeds up slightly as you eat
    return () => clearInterval(interval);
  }, [gameOver, isPaused, food, generateFood, score]);

  const handleReset = () => {
    setSnake(INITIAL_SNAKE);
    directionRef.current = INITIAL_DIRECTION;
    setDirection(INITIAL_DIRECTION);
    setScore(0);
    setGameOver(false);
    setIsPaused(false);
    setFood(INITIAL_FOOD);
  };

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
        <button onClick={onBack} style={{ display: 'flex', alignItems: 'center', gap: 4, background: 'none', border: 'none', color: isDark ? '#94a3b8' : '#64748b', cursor: 'pointer', fontSize: '0.8rem', fontWeight: 600, padding: 0 }}>
          <ArrowLeft size={16} /> Back
        </button>
        <div style={{ fontSize: '0.9rem', fontWeight: 700, color: isDark ? 'white' : '#0f172a' }}>
          Score: {score}
        </div>
      </div>

      <div style={{ textAlign: 'center', marginBottom: '1rem' }}>
        <h3 style={{ fontSize: '1.1rem', fontWeight: 800, color: isDark ? 'white' : '#0f172a', margin: 0 }}>Retro Snake</h3>
        <p style={{ fontSize: '0.75rem', color: isDark ? '#94a3b8' : '#64748b', margin: 0 }}>Use arrow keys or WASD</p>
      </div>

      {gameOver ? (
        <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} style={{ textAlign: 'center', padding: '2rem 0', flex: 1 }}>
          <Trophy size={48} color="#ef4444" style={{ margin: '0 auto 1rem' }} />
          <h3 style={{ fontSize: '1.25rem', fontWeight: 800, color: isDark ? 'white' : '#0f172a', marginBottom: '0.5rem' }}>
            Game Over!
          </h3>
          <p style={{ fontSize: '1rem', color: isDark ? '#94a3b8' : '#64748b', marginBottom: '1.5rem', fontWeight: 600 }}>
            Final Score: <span style={{ color: '#3b82f6' }}>{score}</span>
          </p>
          <button onClick={handleReset} style={{ padding: '0.75rem 1.5rem', background: '#3b82f6', color: 'white', border: 'none', borderRadius: 8, fontSize: '0.9rem', fontWeight: 700, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 8, margin: '0 auto' }}>
            <RotateCcw size={16} /> Play Again
          </button>
        </motion.div>
      ) : (
        <div style={{ 
          margin: '0 auto',
          position: 'relative',
          width: '100%',
          maxWidth: '250px',
          aspectRatio: '1/1',
          background: isDark ? '#1e293b' : '#f1f5f9',
          border: `2px solid ${isDark ? '#334155' : '#cbd5e1'}`,
          borderRadius: 8,
          overflow: 'hidden'
        }}>
          {isPaused && (
            <div style={{ position: 'absolute', inset: 0, background: 'rgba(0,0,0,0.5)', zIndex: 10, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'white', fontWeight: 800, fontSize: '1.2rem' }}>
              PAUSED
            </div>
          )}

          {/* Grid Render */}
          {Array.from({ length: GRID_SIZE }).map((_, y) => (
            <div key={`row-${y}`} style={{ display: 'flex', height: `${100 / GRID_SIZE}%` }}>
              {Array.from({ length: GRID_SIZE }).map((_, x) => {
                const isSnakeBody = snake.some((segment, idx) => idx !== 0 && segment[0] === x && segment[1] === y);
                const isSnakeHead = snake[0][0] === x && snake[0][1] === y;
                const isFood = food[0] === x && food[1] === y;

                let bg = 'transparent';
                if (isSnakeHead) bg = '#3b82f6'; // Blue head
                else if (isSnakeBody) bg = '#60a5fa'; // Lighter blue body
                else if (isFood) bg = '#ef4444'; // Red food apple

                return (
                  <div
                    key={`cell-${x}-${y}`}
                    style={{
                      width: `${100 / GRID_SIZE}%`,
                      height: '100%',
                      background: bg,
                      borderRadius: isSnakeHead || isFood ? '50%' : '2px',
                    }}
                  />
                );
              })}
            </div>
          ))}
        </div>
      )}

      {/* Mobile Controls if needed */}
      {!gameOver && (
        <div style={{ display: 'flex', justifyContent: 'center', gap: '1rem', marginTop: '1.5rem', flexWrap: 'wrap' }}>
          <button 
            onClick={() => setIsPaused(p => !p)} 
            style={{ padding: '0.5rem 1rem', background: isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.05)', color: isDark ? 'white' : '#0f172a', border: 'none', borderRadius: 8, fontSize: '0.8rem', fontWeight: 600, cursor: 'pointer' }}
          >
            {isPaused ? 'Resume' : 'Pause'} (Space)
          </button>
        </div>
      )}
    </motion.div>
  );
}
