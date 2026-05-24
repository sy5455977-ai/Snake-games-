import React, { useState, useEffect, useCallback, useRef } from 'react';
import { ChevronUp, ChevronDown, ChevronLeft, ChevronRight, Play, Pause, RotateCcw, Trophy } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

const GRID_SIZE = 20;
const INITIAL_SNAKE = [{ x: 10, y: 10 }];
const INITIAL_DIRECTION = { x: 0, y: -1 }; // Start moving up
const INITIAL_FOOD = { x: 5, y: 5 };
const GAME_SPEED = 150;

type Point = { x: number; y: number };

export default function App() {
  const [snake, setSnake] = useState<Point[]>(INITIAL_SNAKE);
  const [direction, setDirection] = useState<Point>(INITIAL_DIRECTION);
  const [food, setFood] = useState<Point>(INITIAL_FOOD);
  const [gameOver, setGameOver] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [score, setScore] = useState(0);
  const [highScore, setHighScore] = useState(0);
  
  const directionRef = useRef(direction);
  // Keeps track of the direction applied in the current tick to prevent rapid double-turns
  const lastTickDirectionRef = useRef(direction);
  
  useEffect(() => {
     const storedHighScore = localStorage.getItem('snakeHighScore');
     if (storedHighScore) {
         setHighScore(parseInt(storedHighScore, 10));
     }
  }, []);

  const vibrate = (ms: number | number[]) => {
      if (typeof window !== 'undefined' && 'navigator' in window && 'vibrate' in navigator) {
          navigator.vibrate(ms);
      }
  };

  const generateFood = useCallback((currentSnake: Point[]): Point => {
    let newFood: Point;
    while (true) {
        newFood = {
            x: Math.floor(Math.random() * GRID_SIZE),
            y: Math.floor(Math.random() * GRID_SIZE)
        };
        // Check if food is on snake
        const isOnSnake = currentSnake.some(segment => segment.x === newFood.x && segment.y === newFood.y);
        if (!isOnSnake) break;
    }
    return newFood;
  }, []);

  const resetGame = () => {
      setSnake(INITIAL_SNAKE);
      setDirection(INITIAL_DIRECTION);
      directionRef.current = INITIAL_DIRECTION;
      lastTickDirectionRef.current = INITIAL_DIRECTION;
      setFood(generateFood(INITIAL_SNAKE));
      setScore(0);
      setGameOver(false);
      setIsPaused(false);
      vibrate(100);
  };

  const handleInput = useCallback((newDir: Point) => {
      if (gameOver || isPaused) return;
      
      const currentDir = lastTickDirectionRef.current;
      
      // Prevent reversing direction
      if (
          (newDir.x !== 0 && currentDir.x === -newDir.x) ||
          (newDir.y !== 0 && currentDir.y === -newDir.y)
      ) {
          return;
      }
      
      directionRef.current = newDir;
      setDirection(newDir);
      vibrate(15);
  }, [gameOver, isPaused]);

  useEffect(() => {
      const handleKeyDown = (e: KeyboardEvent) => {
          switch (e.key) {
              case 'ArrowUp': 
                  e.preventDefault();
                  handleInput({ x: 0, y: -1 }); 
                  break;
              case 'ArrowDown': 
                  e.preventDefault();
                  handleInput({ x: 0, y: 1 }); 
                  break;
              case 'ArrowLeft': 
                  e.preventDefault();
                  handleInput({ x: -1, y: 0 }); 
                  break;
              case 'ArrowRight': 
                  e.preventDefault();
                  handleInput({ x: 1, y: 0 }); 
                  break;
              case ' ': 
                  e.preventDefault();
                  setIsPaused(p => !p); 
                  break;
          }
      };
      window.addEventListener('keydown', handleKeyDown);
      return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleInput]);

  useEffect(() => {
      if (gameOver || isPaused) return;

      const moveSnake = () => {
          setSnake(prevSnake => {
              const head = prevSnake[0];
              const currentDir = directionRef.current;
              lastTickDirectionRef.current = currentDir;
              
              const newHead = {
                  x: head.x + currentDir.x,
                  y: head.y + currentDir.y
              };

              // Check walls
              if (
                  newHead.x < 0 || newHead.x >= GRID_SIZE ||
                  newHead.y < 0 || newHead.y >= GRID_SIZE
              ) {
                  setGameOver(true);
                  vibrate([100, 50, 150]);
                  return prevSnake;
              }

              // Check self collision (ignoring the last tail segment which will move)
              const bodyToCheck = prevSnake.slice(0, -1);
              if (bodyToCheck.some(segment => segment.x === newHead.x && segment.y === newHead.y)) {
                  setGameOver(true);
                  vibrate([100, 50, 150]);
                  return prevSnake;
              }

              const newSnake = [newHead, ...prevSnake];

              // Check food
              if (newHead.x === food.x && newHead.y === food.y) {
                  vibrate(40);
                  const newScore = score + 10;
                  setScore(newScore);
                  if (newScore > highScore) {
                      setHighScore(newScore);
                      localStorage.setItem('snakeHighScore', newScore.toString());
                  }
                  setFood(generateFood(newSnake));
              } else {
                  newSnake.pop();
              }

              return newSnake;
          });
      };

      const gameInterval = setInterval(moveSnake, GAME_SPEED);
      return () => clearInterval(gameInterval);
  }, [gameOver, isPaused, food, score, highScore, generateFood]);

  return (
      <div className="min-h-[100dvh] bg-[#0A0A0A] flex flex-col items-center py-8 p-4 font-sans text-slate-100 select-none overflow-hidden touch-none sm:justify-center">
          <div className="w-full max-w-sm flex flex-col gap-6">
              
              {/* Top Header */}
              <div className="flex items-center justify-between px-2">
                  <div>
                      <h1 className="text-3xl font-bold tracking-tight text-white mb-1">Snake</h1>
                      <div className="flex items-center gap-2">
                          <div className="flex items-center gap-1.5">
                              <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                              <span className="text-[10px] text-slate-400 font-mono tracking-widest uppercase">CLASSIC</span>
                          </div>
                      </div>
                  </div>
                  <div className="flex gap-4">
                      <div className="flex flex-col items-end">
                          <span className="text-[10px] text-slate-500 font-bold tracking-widest uppercase mb-1">Score</span>
                          <span className="text-2xl tabular-nums font-semibold leading-none text-white">{score}</span>
                      </div>
                      <div className="w-px bg-slate-800/80 my-1" />
                      <div className="flex flex-col items-end">
                          <span className="text-[10px] text-emerald-500/80 font-bold tracking-widest uppercase mb-1 flex items-center gap-1">
                              Best <Trophy size={10} />
                          </span>
                          <span className="text-2xl tabular-nums font-semibold leading-none text-emerald-400">{highScore}</span>
                      </div>
                  </div>
              </div>

              {/* Game Board container */}
              <div className="relative w-full aspect-square bg-[#111111] rounded-2xl border border-slate-800/60 shadow-2xl overflow-hidden p-1">
                  <div 
                      className="w-full h-full"
                      style={{ 
                          display: 'grid',
                          gridTemplateColumns: `repeat(${GRID_SIZE}, 1fr)`,
                          gridTemplateRows: `repeat(${GRID_SIZE}, 1fr)`
                      }}
                  >
                        {Array.from({ length: GRID_SIZE * GRID_SIZE }).map((_, i) => {
                            const x = i % GRID_SIZE;
                            const y = Math.floor(i / GRID_SIZE);
                            const isSnakeNode = snake.some(s => s.x === x && s.y === y);
                            const isSnakeHead = snake[0].x === x && snake[0].y === y;
                            const isFoodNode = food.x === x && food.y === y;

                            return (
                                <div 
                                    key={i} 
                                    className="w-full h-full flex items-center justify-center relative"
                                >
                                    {/* faint grid dot */}
                                    <div className="w-[1px] h-[1px] bg-slate-800/40 rounded-full" />
                                    
                                    {isSnakeNode && (
                                        <div className={`
                                            absolute inset-0 
                                            ${isSnakeHead ? 'bg-emerald-400 z-10' : 'bg-emerald-500/80'} 
                                            shadow-[0_0_8px_rgba(52,211,153,0.2)] 
                                            rounded-[2px] m-[1px]
                                        `} />
                                    )}
                                    
                                    {isFoodNode && (
                                        <div className="absolute inset-0 m-[4px] bg-rose-500 rounded-full shadow-[0_0_12px_rgba(244,63,94,0.6)] animate-pulse z-0" />
                                    )}
                                </div>
                            )
                        })}

                        {/* Overlays */}
                        <AnimatePresence>
                            {(gameOver || isPaused) && (
                                <motion.div 
                                    initial={{ opacity: 0 }}
                                    animate={{ opacity: 1 }}
                                    exit={{ opacity: 0 }}
                                    className="absolute inset-0 bg-[#0A0A0A]/80 backdrop-blur-sm flex flex-col items-center justify-center z-20"
                                >
                                    <h2 className="text-3xl font-bold text-white mb-2 tracking-tight">
                                        {gameOver ? "Game Over" : "Paused"}
                                    </h2>
                                    {gameOver && <p className="text-emerald-400 mb-6 font-mono text-lg">{score} points</p>}
                                    <button 
                                        onClick={gameOver ? resetGame : () => setIsPaused(false)}
                                        className="flex items-center gap-2 bg-emerald-500 hover:bg-emerald-400 text-[#0A0A0A] px-6 py-3 rounded-full font-bold transition-all active:scale-95 shadow-lg shadow-emerald-500/20"
                                    >
                                        {gameOver ? <><RotateCcw size={18}/> Play Again</> : <><Play size={18}/> Resume</>}
                                    </button>
                                </motion.div>
                            )}
                        </AnimatePresence>
                  </div>
              </div>

              {/* Controls Area */}
              <div className="flex items-center justify-between mt-6 px-1">
                  
                  {/* Left Utilities */}
                  <div className="flex flex-col gap-4">
                      <button 
                         onClick={() => setIsPaused(p => !p)}
                         className="w-14 h-14 rounded-full bg-[#161616] border border-slate-800 flex items-center justify-center active:bg-slate-800/80 active:scale-95 transition-all shadow-md"
                      >
                         {isPaused ? <Play size={22} className="text-emerald-400 ml-1" /> : <Pause size={22} className="text-slate-300" />}
                      </button>
                      <button 
                         onClick={resetGame}
                         className="w-14 h-14 rounded-full bg-[#161616] border border-slate-800 flex items-center justify-center active:bg-slate-800/80 active:scale-95 transition-all shadow-md"
                      >
                         <RotateCcw size={22} className="text-rose-400" />
                      </button>
                  </div>

                  {/* D-PAD */}
                  <div className="grid grid-cols-3 gap-2 flex-shrink-0">
                      <div />
                      {/* UP */}
                      <button 
                          onPointerDown={() => handleInput({x:0, y:-1})} 
                          className="w-[64px] h-[64px] bg-[#1A1A1A] rounded-2xl flex items-center justify-center active:scale-95 transition-transform active:bg-slate-800 shadow-md border-b-4 border-black active:border-b-0 active:translate-y-1 touch-manipulation"
                      >
                          <ChevronUp size={32} className="text-slate-200" />
                      </button>
                      <div />
                      {/* LEFT */}
                      <button 
                          onPointerDown={() => handleInput({x:-1, y:0})} 
                          className="w-[64px] h-[64px] bg-[#1A1A1A] rounded-2xl flex items-center justify-center active:scale-95 transition-transform active:bg-slate-800 shadow-md border-b-4 border-black active:border-b-0 active:translate-y-1 touch-manipulation"
                      >
                          <ChevronLeft size={32} className="text-slate-200" />
                      </button>
                      {/* DOWN */}
                      <button 
                          onPointerDown={() => handleInput({x:0, y:1})} 
                          className="w-[64px] h-[64px] bg-[#1A1A1A] rounded-2xl flex items-center justify-center active:scale-95 transition-transform active:bg-slate-800 shadow-md border-b-4 border-black active:border-b-0 active:translate-y-1 touch-manipulation"
                      >
                          <ChevronDown size={32} className="text-slate-200" />
                      </button>
                      {/* RIGHT */}
                      <button 
                          onPointerDown={() => handleInput({x:1, y:0})} 
                          className="w-[64px] h-[64px] bg-[#1A1A1A] rounded-2xl flex items-center justify-center active:scale-95 transition-transform active:bg-slate-800 shadow-md border-b-4 border-black active:border-b-0 active:translate-y-1 touch-manipulation"
                      >
                          <ChevronRight size={32} className="text-slate-200" />
                      </button>
                  </div>

              </div>
              
          </div>
      </div>
  );
}
