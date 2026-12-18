'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';
import { ArrowLeft, Trophy, Keyboard, Delete } from 'lucide-react';

const WORDS = ['REACT', 'CLOUD', 'ARRAY', 'STACK', 'QUEUE', 'TOKEN', 'LOGIC', 'FETCH'];
const WORD_LENGTH = 5;
const MAX_GUESSES = 6;

export default function CodeWordle({ isDark, onBack }: { isDark: boolean; onBack: () => void }) {
  const [targetWord, setTargetWord] = useState('');
  const [guesses, setGuesses] = useState<string[]>([]);
  const [currentGuess, setCurrentGuess] = useState('');
  const [isCompleted, setIsCompleted] = useState(false);
  const [isWin, setIsWin] = useState(false);

  useEffect(() => {
    setTargetWord(WORDS[Math.floor(Math.random() * WORDS.length)]);
  }, []);

  const handleKeyPress = useCallback((key: string) => {
    if (isCompleted) return;

    if (key === 'ENTER') {
      if (currentGuess.length !== WORD_LENGTH) return;
      
      const newGuesses = [...guesses, currentGuess];
      setGuesses(newGuesses);
      
      if (currentGuess === targetWord) {
        setIsCompleted(true);
        setIsWin(true);
      } else if (newGuesses.length >= MAX_GUESSES) {
        setIsCompleted(true);
        setIsWin(false);
      }
      
      setCurrentGuess('');
    } else if (key === 'BACKSPACE' || key === 'DELETE') {
      setCurrentGuess(prev => prev.slice(0, -1));
    } else if (/^[A-Z]$/.test(key)) {
      if (currentGuess.length < WORD_LENGTH) {
        setCurrentGuess(prev => prev + key);
      }
    }
  }, [currentGuess, guesses, isCompleted, targetWord]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Enter') handleKeyPress('ENTER');
      else if (e.key === 'Backspace') handleKeyPress('BACKSPACE');
      else {
        const key = e.key.toUpperCase();
        if (/^[A-Z]$/.test(key)) handleKeyPress(key);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleKeyPress]);

  // Helper to color keyboard keys
  const getLetterStatus = (letter: string) => {
    let status = 'default';
    for (const guess of guesses) {
      for (let i = 0; i < WORD_LENGTH; i++) {
        if (guess[i] === letter) {
          if (targetWord[i] === letter) return 'correct';
          if (targetWord.includes(letter)) status = 'present';
          else if (status === 'default') status = 'absent';
        }
      }
    }
    return status;
  };

  const KeyboardRow = ({ keys }: { keys: string[] }) => (
    <div style={{ display: 'flex', justifyContent: 'center', gap: 4, marginBottom: 6 }}>
      {keys.map(key => {
        const status = getLetterStatus(key);
        let bg = isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.05)';
        let color = isDark ? 'white' : '#0f172a';
        
        if (status === 'correct') { bg = '#22c55e'; color = 'white'; }
        else if (status === 'present') { bg = '#eab308'; color = 'white'; }
        else if (status === 'absent') { bg = isDark ? '#334155' : '#94a3b8'; color = 'white'; }

        return (
          <button
            key={key}
            onClick={() => handleKeyPress(key)}
            style={{
              padding: '0.6rem 0.4rem', minWidth: key.length > 1 ? 48 : 28,
              background: bg, color, border: 'none', borderRadius: 4,
              fontSize: '0.75rem', fontWeight: 700, cursor: 'pointer'
            }}
          >
            {key === 'BACKSPACE' ? <Delete size={16} /> : key}
          </button>
        );
      })}
    </div>
  );

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      <button onClick={onBack} style={{ display: 'flex', alignItems: 'center', gap: 4, background: 'none', border: 'none', color: isDark ? '#94a3b8' : '#64748b', cursor: 'pointer', fontSize: '0.8rem', fontWeight: 600, marginBottom: '0.5rem', padding: 0 }}>
        <ArrowLeft size={16} /> Back
      </button>

      <div style={{ textAlign: 'center', marginBottom: '1rem' }}>
        <h3 style={{ fontSize: '1.1rem', fontWeight: 800, color: isDark ? 'white' : '#0f172a', margin: 0 }}>Code Wordle</h3>
        <p style={{ fontSize: '0.75rem', color: isDark ? '#94a3b8' : '#64748b', margin: 0 }}>Guess the 5-letter tech word</p>
      </div>

      {isCompleted && (
        <div style={{ textAlign: 'center', marginBottom: '1rem', padding: '0.75rem', background: isWin ? 'rgba(34, 197, 94, 0.1)' : 'rgba(239, 68, 68, 0.1)', borderRadius: 8, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.5rem' }}>
          <div style={{ fontWeight: 700, color: isWin ? '#22c55e' : '#ef4444' }}>
            {isWin ? 'Great Job!' : `Word was: ${targetWord}`}
          </div>
          <button 
            onClick={() => {
              setTargetWord(WORDS[Math.floor(Math.random() * WORDS.length)]);
              setGuesses([]);
              setCurrentGuess('');
              setIsCompleted(false);
              setIsWin(false);
            }}
            style={{ padding: '0.4rem 1rem', background: isWin ? '#22c55e' : '#ef4444', color: 'white', border: 'none', borderRadius: 6, fontSize: '0.8rem', fontWeight: 700, cursor: 'pointer' }}
          >
            Play Again
          </button>
        </div>
      )}

      {/* Grid */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 4, alignItems: 'center', marginBottom: '1.5rem', flex: 1 }}>
        {Array.from({ length: MAX_GUESSES }).map((_, r) => {
          const guess = r < guesses.length ? guesses[r] : (r === guesses.length ? currentGuess : '');
          
          return (
            <div key={r} style={{ display: 'flex', gap: 4 }}>
              {Array.from({ length: WORD_LENGTH }).map((_, c) => {
                const letter = guess[c] || '';
                let bg = 'transparent';
                let borderColor = isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.1)';
                let color = isDark ? 'white' : '#0f172a';

                if (r < guesses.length) {
                  if (targetWord[c] === letter) { bg = '#22c55e'; borderColor = '#22c55e'; color = 'white'; }
                  else if (targetWord.includes(letter)) { bg = '#eab308'; borderColor = '#eab308'; color = 'white'; }
                  else { bg = isDark ? '#334155' : '#94a3b8'; borderColor = bg; color = 'white'; }
                } else if (letter) {
                  borderColor = isDark ? 'rgba(255,255,255,0.3)' : 'rgba(0,0,0,0.3)';
                }

                return (
                  <motion.div
                    key={c}
                    animate={r === guesses.length && letter ? { scale: [1, 1.1, 1] } : {}}
                    transition={{ duration: 0.1 }}
                    style={{
                      width: 40, height: 40, display: 'flex', alignItems: 'center', justifyContent: 'center',
                      background: bg, border: `2px solid ${borderColor}`, borderRadius: 8,
                      fontSize: '1.25rem', fontWeight: 800, color
                    }}
                  >
                    {letter}
                  </motion.div>
                );
              })}
            </div>
          );
        })}
      </div>

      {/* Keyboard */}
      <div style={{ marginTop: 'auto' }}>
        <KeyboardRow keys={['Q','W','E','R','T','Y','U','I','O','P']} />
        <KeyboardRow keys={['A','S','D','F','G','H','J','K','L']} />
        <KeyboardRow keys={['ENTER','Z','X','C','V','B','N','M','BACKSPACE']} />
      </div>
    </motion.div>
  );
}
