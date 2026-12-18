'use client';

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Brain, CheckCircle2, XCircle, ChevronRight, Trophy, ArrowLeft } from 'lucide-react';

const QUIZ_QUESTIONS = [
  {
    id: 1,
    question: "What is the output of `typeof null` in JavaScript?",
    options: ["'null'", "'object'", "'undefined'", "Throws an error"],
    answer: 1,
    explanation: "In JavaScript, `typeof null` returns 'object'. This is considered a historical bug in JS."
  },
  {
    id: 2,
    question: "Which hook is used to perform side effects in a React functional component?",
    options: ["useState", "useContext", "useEffect", "useMemo"],
    answer: 2,
    explanation: "useEffect is the hook specifically designed for handling side effects like data fetching or DOM manipulation."
  },
  {
    id: 3,
    question: "In CSS, what does the 'em' unit relative to?",
    options: ["Viewport width", "Root element font-size", "Parent element font-size", "Device pixel ratio"],
    answer: 2,
    explanation: "'em' is relative to the font-size of the element's parent, whereas 'rem' is relative to the root element."
  }
];

export default function TechQuiz({ isDark, onBack }: { isDark: boolean; onBack: () => void }) {
  const [currentQuestion, setCurrentQuestion] = useState(0);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [showResult, setShowResult] = useState(false);
  const [score, setScore] = useState(0);
  const [isCompleted, setIsCompleted] = useState(false);

  useEffect(() => {
    const randomIndex = Math.floor(Math.random() * QUIZ_QUESTIONS.length);
    setCurrentQuestion(randomIndex);
  }, []);

  const question = QUIZ_QUESTIONS[currentQuestion];

  const handleSelect = (index: number) => {
    if (showResult) return;
    setSelectedOption(index);
    setShowResult(true);
    
    if (index === question.answer) {
      setScore(1);
    }
  };

  const handleNext = () => {
    setIsCompleted(true);
  };

  const handlePlayAgain = () => {
    let nextIndex;
    do {
      nextIndex = Math.floor(Math.random() * QUIZ_QUESTIONS.length);
    } while (nextIndex === currentQuestion && QUIZ_QUESTIONS.length > 1);
    
    setCurrentQuestion(nextIndex);
    setSelectedOption(null);
    setShowResult(false);
    setScore(0);
    setIsCompleted(false);
  };

  if (isCompleted) {
    return (
      <motion.div 
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        style={{ textAlign: 'center' }}
      >
        <Trophy size={48} color={score > 0 ? '#fbbf24' : '#94a3b8'} style={{ margin: '0 auto 1rem' }} />
        <h3 style={{ fontSize: '1.1rem', fontWeight: 800, color: isDark ? 'white' : '#0f172a', marginBottom: '0.5rem' }}>
          Quiz Completed!
        </h3>
        <p style={{ fontSize: '0.9rem', color: isDark ? '#94a3b8' : '#64748b', marginBottom: '1.5rem' }}>
          {score > 0 ? 'Great job! You got it right.' : 'Better luck next time!'}
        </p>
        <div style={{ display: 'flex', justifyContent: 'center', gap: '1rem' }}>
          <button onClick={handlePlayAgain} style={{ padding: '0.5rem 1rem', background: 'transparent', border: `2px solid ${isDark ? '#3b82f6' : '#2563eb'}`, color: isDark ? '#60a5fa' : '#2563eb', borderRadius: 8, fontSize: '0.85rem', fontWeight: 700, cursor: 'pointer' }}>
            Play Again
          </button>
          <button onClick={onBack} style={{ padding: '0.5rem 1rem', background: '#3b82f6', color: 'white', border: 'none', borderRadius: 8, fontSize: '0.85rem', fontWeight: 700, cursor: 'pointer' }}>
            Menu
          </button>
        </div>
      </motion.div>
    );
  }

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
      <button onClick={onBack} style={{ display: 'flex', alignItems: 'center', gap: 4, background: 'none', border: 'none', color: isDark ? '#94a3b8' : '#64748b', cursor: 'pointer', fontSize: '0.8rem', fontWeight: 600, marginBottom: '1rem', padding: 0 }}>
        <ArrowLeft size={16} /> Back
      </button>

      <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: '1.25rem' }}>
        <div style={{ background: 'linear-gradient(135deg, #8b5cf6, #3b82f6)', padding: '0.5rem', borderRadius: 10 }}>
          <Brain size={20} color="white" />
        </div>
        <div>
          <h3 style={{ fontSize: '1rem', fontWeight: 800, color: isDark ? 'white' : '#0f172a', margin: 0 }}>Tech Quiz</h3>
          <p style={{ fontSize: '0.75rem', color: isDark ? '#94a3b8' : '#64748b', margin: 0 }}>Sharpen your skills</p>
        </div>
      </div>

      <div style={{ fontSize: '0.95rem', fontWeight: 600, color: isDark ? '#e2e8f0' : '#334155', marginBottom: '1.25rem', lineHeight: 1.5 }}>
        {question.question}
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
        <AnimatePresence>
          {question.options.map((opt, idx) => {
            let bgColor = isDark ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.03)';
            let borderColor = isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.1)';
            let textColor = isDark ? '#cbd5e1' : '#475569';
            let icon = null;

            if (showResult) {
              if (idx === question.answer) {
                bgColor = 'rgba(34, 197, 94, 0.15)';
                borderColor = '#22c55e';
                textColor = isDark ? '#4ade80' : '#16a34a';
                icon = <CheckCircle2 size={16} color={borderColor} />;
              } else if (idx === selectedOption) {
                bgColor = 'rgba(239, 68, 68, 0.15)';
                borderColor = '#ef4444';
                textColor = isDark ? '#f87171' : '#dc2626';
                icon = <XCircle size={16} color={borderColor} />;
              } else {
                textColor = isDark ? '#475569' : '#cbd5e1';
                borderColor = 'transparent';
              }
            }

            return (
              <motion.button
                key={idx}
                onClick={() => handleSelect(idx)}
                disabled={showResult}
                whileHover={!showResult ? { scale: 1.02, backgroundColor: isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.05)' } : {}}
                whileTap={!showResult ? { scale: 0.98 } : {}}
                style={{
                  display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0.75rem 1rem',
                  borderRadius: 12, background: bgColor, border: `1px solid ${borderColor}`, color: textColor,
                  fontSize: '0.85rem', fontWeight: 600, cursor: showResult ? 'default' : 'pointer', transition: 'all 0.2s', textAlign: 'left'
                }}
              >
                {opt}
                {icon}
              </motion.button>
            );
          })}
        </AnimatePresence>
      </div>

      {showResult && (
        <motion.div 
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: 'auto' }}
          style={{ marginTop: '1.25rem', padding: '1rem', background: isDark ? 'rgba(59, 130, 246, 0.1)' : 'rgba(59, 130, 246, 0.05)', borderRadius: 12, border: `1px dashed ${isDark ? 'rgba(59, 130, 246, 0.3)' : 'rgba(59, 130, 246, 0.5)'}` }}
        >
          <div style={{ fontSize: '0.8rem', color: isDark ? '#93c5fd' : '#2563eb', fontWeight: 600, marginBottom: 4 }}>Explanation:</div>
          <p style={{ fontSize: '0.8rem', color: isDark ? '#cbd5e1' : '#475569', margin: 0, lineHeight: 1.5 }}>{question.explanation}</p>
          
          <button 
            onClick={handleNext}
            style={{ marginTop: '1rem', width: '100%', padding: '0.5rem', background: '#3b82f6', color: 'white', border: 'none', borderRadius: 8, fontSize: '0.85rem', fontWeight: 700, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 4 }}
          >
            Continue <ChevronRight size={16} />
          </button>
        </motion.div>
      )}
    </motion.div>
  );
}
