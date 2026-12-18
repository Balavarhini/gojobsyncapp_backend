'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';
import { ArrowLeft, Trophy, RotateCcw } from 'lucide-react';

const GRID_SIZE = 5;
const WORDS = ['REACT', 'CLOUD', 'PYTHON', 'SERVER', 'DESIGN', 'LOGIC', 'NODEJS', 'DOCKER', 'SYSTEM'];
const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';

type Cell = { r: number, c: number, letter: string };

export default function ZipGame({ isDark, onBack }: { isDark: boolean; onBack: () => void }) {
  const [targetWord, setTargetWord] = useState('');
  const [grid, setGrid] = useState<Cell[][]>([]);
  const [path, setPath] = useState<{r: number, c: number}[]>([]);
  const [isCompleted, setIsCompleted] = useState(false);

  // Helper to generate a new grid
  const generateGame = useCallback(() => {
    const word = WORDS[Math.floor(Math.random() * WORDS.length)];
    setTargetWord(word);

    // Create empty 5x5 grid
    const newGrid: Cell[][] = Array.from({ length: GRID_SIZE }, (_, r) => 
      Array.from({ length: GRID_SIZE }, (_, c) => ({ r, c, letter: '' }))
    );

    // Pick random start
    let currR = Math.floor(Math.random() * GRID_SIZE);
    let currC = Math.floor(Math.random() * GRID_SIZE);
    newGrid[currR][currC].letter = word[0];

    // Random walk to place the rest of the word
    let wordPath = [{r: currR, c: currC}];
    for (let i = 1; i < word.length; i++) {
      const possibleMoves = [
        {r: currR+1, c: currC}, {r: currR-1, c: currC},
        {r: currR, c: currC+1}, {r: currR, c: currC-1},
        {r: currR+1, c: currC+1}, {r: currR-1, c: currC-1},
        {r: currR+1, c: currC-1}, {r: currR-1, c: currC+1}, // Include diagonals
      ].filter(m => 
        m.r >= 0 && m.r < GRID_SIZE && m.c >= 0 && m.c < GRID_SIZE &&
        newGrid[m.r][m.c].letter === ''
      );

      if (possibleMoves.length === 0) {
        // If we get stuck, restart generation
        return generateGame();
      }

      const nextMove = possibleMoves[Math.floor(Math.random() * possibleMoves.length)];
      newGrid[nextMove.r][nextMove.c].letter = word[i];
      currR = nextMove.r;
      currC = nextMove.c;
      wordPath.push(nextMove);
    }

    // Fill rest with random letters
    for (let r = 0; r < GRID_SIZE; r++) {
      for (let c = 0; c < GRID_SIZE; c++) {
        if (newGrid[r][c].letter === '') {
          newGrid[r][c].letter = ALPHABET[Math.floor(Math.random() * ALPHABET.length)];
        }
      }
    }

    setGrid(newGrid);
    setPath([]);
    setIsCompleted(false);
  }, []);

  useEffect(() => {
    generateGame();
  }, [generateGame]);

  const handleCellClick = (r: number, c: number) => {
    if (isCompleted || grid.length === 0) return;

    const isVisitedIndex = path.findIndex(p => p.r === r && p.c === c);

    if (isVisitedIndex !== -1) {
      // If clicking the last cell, undo it. If clicking earlier, truncate path.
      setPath(path.slice(0, isVisitedIndex));
      return;
    }

    // If empty path, just add it
    if (path.length === 0) {
      setPath([{r, c}]);
      return;
    }

    // Must be adjacent (including diagonal) to last cell
    const lastPos = path[path.length - 1];
    const isAdjacent = Math.abs(lastPos.r - r) <= 1 && Math.abs(lastPos.c - c) <= 1;

    if (isAdjacent) {
      const newPath = [...path, {r, c}];
      setPath(newPath);

      // Check win condition
      if (newPath.length === targetWord.length) {
        const spelledWord = newPath.map(p => grid[p.r][p.c].letter).join('');
        if (spelledWord === targetWord) {
          setIsCompleted(true);
        } else {
          // If wrong word of same length, just let them see it or auto-undo last
          // We'll let them undo manually
        }
      }
    }
  };

  const currentSpelled = path.map(p => grid[p.r]?.[p.c]?.letter || '').join('');

  if (isCompleted) {
    return (
      <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} style={{ textAlign: 'center', padding: '2rem 0', flex: 1 }}>
        <Trophy size={48} color="#fbbf24" style={{ margin: '0 auto 1rem' }} />
        <h3 style={{ fontSize: '1.25rem', fontWeight: 800, color: isDark ? 'white' : '#0f172a', marginBottom: '0.5rem' }}>
          Word Found!
        </h3>
        <p style={{ fontSize: '1.25rem', color: '#f97316', marginBottom: '1.5rem', fontWeight: 800, letterSpacing: 2 }}>
          {targetWord}
        </p>
        <div style={{ display: 'flex', justifyContent: 'center', gap: '1rem' }}>
          <button onClick={generateGame} style={{ padding: '0.75rem 1.5rem', background: 'transparent', border: `2px solid ${isDark ? '#3b82f6' : '#2563eb'}`, color: isDark ? '#60a5fa' : '#2563eb', borderRadius: 8, fontSize: '0.9rem', fontWeight: 700, cursor: 'pointer' }}>
            Play Again
          </button>
          <button onClick={onBack} style={{ padding: '0.75rem 1.5rem', background: '#3b82f6', color: 'white', border: 'none', borderRadius: 8, fontSize: '0.9rem', fontWeight: 700, cursor: 'pointer' }}>
            Menu
          </button>
        </div>
      </motion.div>
    );
  }

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
        <button onClick={onBack} style={{ display: 'flex', alignItems: 'center', gap: 4, background: 'none', border: 'none', color: isDark ? '#94a3b8' : '#64748b', cursor: 'pointer', fontSize: '0.8rem', fontWeight: 600, padding: 0 }}>
          <ArrowLeft size={16} /> Back
        </button>
        <button onClick={generateGame} style={{ display: 'flex', alignItems: 'center', gap: 4, background: 'none', border: 'none', color: isDark ? '#94a3b8' : '#64748b', cursor: 'pointer', fontSize: '0.8rem', fontWeight: 600, padding: 0 }}>
          <RotateCcw size={16} /> Reset
        </button>
      </div>

      <div style={{ textAlign: 'center', marginBottom: '1rem' }}>
        <h3 style={{ fontSize: '1.1rem', fontWeight: 800, color: isDark ? 'white' : '#0f172a', margin: 0 }}>Word Path</h3>
        <p style={{ fontSize: '0.85rem', color: isDark ? '#94a3b8' : '#64748b', margin: '4px 0 0' }}>
          Find: <strong style={{ color: isDark ? 'white' : '#0f172a', letterSpacing: 1 }}>{targetWord}</strong>
        </p>
      </div>

      <div style={{ 
        textAlign: 'center', 
        height: 24, 
        fontWeight: 700, 
        color: '#f97316', 
        letterSpacing: 2,
        marginBottom: '1rem'
      }}>
        {currentSpelled}
      </div>

      <div style={{ 
        display: 'grid', 
        gridTemplateColumns: `repeat(${GRID_SIZE}, 1fr)`, 
        gap: 6, 
        margin: '0 auto',
        width: '100%',
        maxWidth: '260px'
      }}>
        {grid.length > 0 && Array.from({ length: GRID_SIZE }).map((_, r) => 
          Array.from({ length: GRID_SIZE }).map((_, c) => {
            const cell = grid[r][c];
            const pathIndex = path.findIndex(p => p.r === r && p.c === c);
            const isVisited = pathIndex !== -1;
            const isCurrent = pathIndex === path.length - 1;

            let bg = isDark ? '#1e293b' : '#f1f5f9';
            let borderColor = isDark ? '#334155' : '#cbd5e1';
            let color = isDark ? 'white' : '#0f172a';

            if (isVisited) {
              bg = isCurrent ? '#f97316' : '#fb923c';
              borderColor = '#ea580c';
              color = 'white';
            }

            return (
              <button
                key={`${r}-${c}`}
                onClick={() => handleCellClick(r, c)}
                style={{
                  width: '100%',
                  aspectRatio: '1/1',
                  background: bg,
                  border: `2px solid ${borderColor}`,
                  borderRadius: 12,
                  fontSize: '1.25rem',
                  fontWeight: 800,
                  color: color,
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  transition: 'all 0.2s',
                  transform: isCurrent ? 'scale(1.05)' : 'scale(1)',
                  boxShadow: isVisited ? '0 4px 10px rgba(249, 115, 22, 0.3)' : 'none'
                }}
              >
                {cell.letter}
              </button>
            );
          })
        )}
      </div>
    </motion.div>
  );
}
