import React, { useState, useRef, useEffect } from 'react';
import * as XLSX from 'xlsx';
import { 
  Upload, Trophy, Play, MailOpen, Volume2, VolumeX, Heart, MapPin, 
  Calendar, Clock, ChevronDown, ExternalLink, Edit2, X, Check, Image as ImageIcon,
  Save, Trash2, Plus
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import confetti from 'canvas-confetti';
import { cn, fixImageUrl } from './lib/utils';
import { Participant, AppState } from './types';
import { Logo } from './components/Logo';

export default function App() {
  const [participants, setParticipants] = useState<Participant[]>([]);
  const [state, setState] = useState<AppState>('idle');
  const [winner, setWinner] = useState<Participant | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [editingParticipant, setEditingParticipant] = useState<Participant | null>(null);
  const [rollingParticipant, setRollingParticipant] = useState<Participant | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [countdown, setCountdown] = useState<number>(9);
  const [countdownPos, setCountdownPos] = useState({ x: 0, y: 0 });
  const [pin, setPin] = useState('');
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [authError, setAuthError] = useState(false);

  const shuffleIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const countdownIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handlePinSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (pin === '888000') {
      setIsAuthenticated(true);
      setAuthError(false);
    } else {
      setAuthError(true);
      setPin('');
    }
  };

  // Shuffle logic
  useEffect(() => {
    if (!isAuthenticated) return;
    if (state === 'drawing') {
      shuffleIntervalRef.current = setInterval(() => {
        const randomIndex = Math.floor(Math.random() * participants.length);
        setRollingParticipant(participants[randomIndex]);
      }, 3000); // Soft, slow rotation for "floating" effect
    } else if (state === 'countdown') {
      shuffleIntervalRef.current = setInterval(() => {
        const randomIndex = Math.floor(Math.random() * participants.length);
        setRollingParticipant(participants[randomIndex]);
      }, 100); // Fast shuffle for tension during countdown
    } else {
      if (shuffleIntervalRef.current) clearInterval(shuffleIntervalRef.current);
    }
    return () => {
      if (shuffleIntervalRef.current) clearInterval(shuffleIntervalRef.current);
    };
  }, [state, participants, isAuthenticated]);

  // Countdown logic
  useEffect(() => {
    if (state === 'countdown') {
      // Randomize countdown position
      const posInterval = setInterval(() => {
        setCountdownPos({
          x: Math.random() * 40 - 20,
          y: Math.random() * 40 - 20
        });
      }, 400);

      countdownIntervalRef.current = setInterval(() => {
        setCountdown((prev) => {
          if (prev <= 1) {
            clearInterval(countdownIntervalRef.current!);
            clearInterval(posInterval);
            const finalWinner = participants[Math.floor(Math.random() * participants.length)];
            finishDraw(finalWinner);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);

      return () => {
        clearInterval(countdownIntervalRef.current!);
        clearInterval(posInterval);
      };
    }
  }, [state, participants]);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    parseFile(file);
  };

  const parseFile = (file: File) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const data = e.target?.result;
        const workbook = XLSX.read(data, { type: 'binary' });
        const sheetName = workbook.SheetNames[0];
        const sheet = workbook.Sheets[sheetName];
        const json = XLSX.utils.sheet_to_json<any>(sheet);

        if (json.length === 0) {
          setError("EMPTY DATA SOURCE REJECTED.");
          return;
        }

        const formatted = json.map((row, index) => {
          const findKey = (keywords: string[]) => 
            Object.keys(row).find(k => keywords.some(kw => k.toLowerCase().includes(kw.toLowerCase())));

          const nameKey = findKey(['nama', 'name']) || '';
          const codeKey = findKey(['kode', 'code', 'undian']) || '';
          const addressKey = findKey(['alamat', 'address']) || '';
          const socialKey = findKey(['sosmed', 'social', 'media']) || '';
          const contactKey = findKey(['kontak', 'contact', 'telepon', 'phone']) || '';
          const photoKey = findKey(['foto', 'photo', 'gambar', 'image']) || '';

          return {
            id: String(index),
            name: String(row[nameKey] || `ENTRY-${index + 1}`),
            kodeUndian: String(row[codeKey] || `CODE-${index + 1}`),
            alamat: row[addressKey] ? String(row[addressKey]) : undefined,
            sosmed: row[socialKey] ? String(row[socialKey]) : undefined,
            kontak: row[contactKey] ? String(row[contactKey]) : undefined,
            foto: row[photoKey] ? fixImageUrl(String(row[photoKey])) : undefined,
            ...row
          };
        });

        setParticipants(formatted);
        setState('ready');
        setError(null);
      } catch (err) {
        setError("DATA PARSING ERROR.");
      }
    };
    reader.onerror = () => setError("FILE ACCESS ERROR.");
    reader.readAsBinaryString(file);
  };

  const startDraw = () => {
    if (participants.length === 0) return;
    setWinner(null);
    setState('drawing');
  };

  const initiateCountdown = () => {
    setCountdown(9);
    setState('countdown');
  };

  const finishDraw = (winner: Participant) => {
    setWinner(winner);
    setState('winner');
    triggerConfetti();
  };

  const triggerConfetti = () => {
    const duration = 5 * 1000;
    const animationEnd = Date.now() + duration;
    const defaults = { startVelocity: 30, spread: 360, ticks: 60, zIndex: 0 };

    function randomInRange(min: number, max: number) {
      return Math.random() * (max - min) + min;
    }

    const interval: any = setInterval(function() {
      const timeLeft = animationEnd - Date.now();

      if (timeLeft <= 0) {
        return clearInterval(interval);
      }

      const particleCount = 50 * (timeLeft / duration);
      confetti({ ...defaults, particleCount, origin: { x: randomInRange(0.1, 0.3), y: Math.random() - 0.2 } });
      confetti({ ...defaults, particleCount, origin: { x: randomInRange(0.7, 0.9), y: Math.random() - 0.2 } });
    }, 250);
  };

  const reset = () => {
    setParticipants([]);
    setState('idle');
    setWinner(null);
    setError(null);
  };

  const downloadTemplate = () => {
    const templateData = [
      { 
        "Nama": "Budi Santoso", 
        "Alamat": "Samarinda", 
        "Foto": "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=400",
        "Kontak": "081234567890",
        "Sosmed": "@budis"
      },
      { 
        "Nama": "Siti Aminah", 
        "Alamat": "Balikpapan", 
        "Foto": "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=400",
        "Kontak": "081299887766",
        "Sosmed": "@sitiam"
      }
    ];

    const ws = XLSX.utils.json_to_sheet(templateData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Template Undian");
    XLSX.writeFile(wb, "Template_Undian_Satulove.xlsx");
  };

  const loadDemo = () => {
    const demo = [
      { id: '1', name: 'Budi Santoso', kodeUndian: 'HB-10293', alamat: 'Samarinda', sosmed: '@budis', kontak: '081234567890', foto: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=400&h=400&fit=crop' },
      { id: '2', name: 'Siti Aminah', kodeUndian: 'HB-45212', alamat: 'Balikpapan', sosmed: '@sitiam', kontak: '081299887766', foto: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=400&h=400&fit=crop' },
      { id: '3', name: 'Andi Pratama', kodeUndian: 'HB-99212', alamat: 'Jakarta', sosmed: '@andip', kontak: '081311223344', foto: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=400&h=400&fit=crop' },
      { id: '4', name: 'Dewi Lestari', kodeUndian: 'HB-77631', alamat: 'Bandung', sosmed: '@dewilest', kontak: '08112223334', foto: 'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=400&h=400&fit=crop' },
      { id: '5', name: 'Eko Wijaya', kodeUndian: 'HB-33421', alamat: 'Surabaya', sosmed: '@ekow', kontak: '08521112222', foto: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=400&h=400&fit=crop' },
    ];
    setParticipants(demo);
    setState('ready');
  };

  const updateParticipant = (updated: Participant) => {
    const cleaned = { ...updated, foto: fixImageUrl(updated.foto) };
    setParticipants(prev => prev.map(p => p.id === cleaned.id ? cleaned : p));
    setEditingParticipant(null);
  };

  const deleteParticipant = (id: string) => {
    setParticipants(prev => prev.filter(p => p.id !== id));
  };

  return (
    <div className="min-h-screen bg-romantic-bg text-neutral-900 font-sans p-6 sm:p-12 flex flex-col relative overflow-hidden">
      {!isAuthenticated ? (
        <div className="fixed inset-0 z-[100] bg-romantic-bg flex items-center justify-center p-6">
          <motion.div 
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="w-full max-w-sm bg-white p-10 rounded-[2.5rem] shadow-2xl border border-romantic-accent/10 text-center"
          >
            <Logo className="h-6 w-auto mx-auto mb-8 text-neutral-900" />
            <h2 className="text-2xl font-serif italic mb-2">Secure Access</h2>
            <p className="text-sm text-neutral-500 mb-8">Please enter your access PIN to continue.</p>
            
            <form onSubmit={handlePinSubmit} className="space-y-4">
              <input
                type="password"
                value={pin}
                onChange={(e) => {
                  setPin(e.target.value);
                  setAuthError(false);
                }}
                placeholder="Enter PIN"
                className={cn(
                  "w-full px-6 py-4 rounded-2xl bg-romantic-bg border text-center text-2xl tracking-[0.5em] focus:outline-none transition-all",
                  authError ? "border-red-500 animate-shake" : "border-romantic-accent/20 focus:border-romantic-accent"
                )}
              />
              {authError && (
                <p className="text-xs text-red-500 font-bold uppercase tracking-widest">Invalid PIN. Access Denied.</p>
              )}
              <button
                type="submit"
                className="w-full bg-neutral-900 text-white py-4 rounded-2xl font-bold tracking-widest uppercase hover:bg-neutral-800 transition-all shadow-xl active:scale-95"
              >
                Authenticate
              </button>
            </form>
          </motion.div>
        </div>
      ) : null}

      {/* Soft Background Decor */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden opacity-40">
        <div className="absolute top-[-10%] right-[-5%] w-[50%] h-[50%] rounded-full bg-romantic-accent/20 blur-[120px]" />
        <div className="absolute bottom-[-10%] left-[-5%] w-[40%] h-[40%] rounded-full bg-romantic-silk blur-[100px]" />
      </div>

      {/* Absolute UI Elements (Editorial Style) */}
      <div className="absolute top-12 left-[5vw] z-30 pointer-events-none flex flex-col gap-2">
        <Logo className="h-7 w-auto text-neutral-900" />
      </div>

      <div className="absolute top-12 right-[5vw] z-30 pointer-events-none text-right">
        <h1 className="text-2xl sm:text-4xl font-serif italic text-neutral-900 leading-none">Honeymoon Romantis di Bali</h1>
      </div>

      <main className="flex-1 flex flex-col items-center justify-center relative z-10 w-full px-4">
        <AnimatePresence mode="wait">
          {state === 'idle' && (
            <motion.div 
              key="idle"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9 }}
              className="text-center max-w-md w-full"
            >
              <div 
                onClick={() => fileInputRef.current?.click()}
                className="group relative bg-white p-12 rounded-[2.5rem] shadow-xl shadow-romantic-accent/5 border border-romantic-accent/10 cursor-pointer transition-all hover:shadow-2xl hover:shadow-romantic-accent/10 hover:-translate-y-1"
              >
                <div className="w-20 h-20 mx-auto mb-6 bg-romantic-bg rounded-full flex items-center justify-center border border-romantic-accent/20 group-hover:scale-110 transition-transform">
                  <Upload className="w-8 h-8 text-romantic-accent" />
                </div>
                <h2 className="text-2xl font-serif italic mb-2">Import Your Guest List</h2>
                <p className="text-sm text-neutral-500">Select an Excel file to begin the magic.</p>
              </div>
              <input type="file" ref={fileInputRef} className="hidden" accept=".xlsx, .xls" onChange={handleFileUpload} />
              
              <div className="flex flex-col gap-4 mt-8">
                <button 
                  onClick={loadDemo}
                  className="text-romantic-accent text-sm font-medium hover:underline tracking-widest uppercase"
                >
                  Or try with sample data
                </button>
                <button 
                  onClick={downloadTemplate}
                  className="text-neutral-400 text-[10px] font-bold hover:text-romantic-accent tracking-tighter uppercase transition-colors"
                >
                  Download .xlsx Template
                </button>
              </div>

              {error && (
                <motion.p 
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="mt-6 text-sm text-red-500 font-medium px-4 py-2 bg-red-50 rounded-lg inline-block"
                >
                  {error}
                </motion.p>
              )}
            </motion.div>
          )}

          {state === 'ready' && (
            <motion.div 
              key="ready"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="w-full max-w-3xl text-center bg-white/60 backdrop-blur-md p-10 rounded-[3rem] border border-white shadow-2xl shadow-romantic-accent/10"
            >
              <div className="flex justify-between items-center mb-8 border-b border-romantic-accent/10 pb-6">
                <div>
                  <h2 className="text-3xl font-serif italic text-left">Entries Received</h2>
                  <p className="text-xs text-neutral-400 text-left uppercase tracking-widest mt-1">Ready for selection</p>
                </div>
                <div className="flex items-center gap-6">
                  <button 
                    onClick={() => setIsEditing(!isEditing)}
                    className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-romantic-accent hover:text-neutral-900 transition-colors"
                  >
                    <Edit2 className="w-3 h-3" />
                    {isEditing ? 'Close Editor' : 'Edit List'}
                  </button>
                  <div className="flex flex-col items-end">
                    <span className="text-5xl font-serif text-romantic-accent leading-none">{participants.length}</span>
                    <span className="text-[10px] uppercase font-bold opacity-30 tracking-tighter">Verified</span>
                  </div>
                </div>
              </div>
              
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-12 max-h-80 overflow-y-auto pr-3 custom-scrollbar">
                {participants.map((p, i) => (
                  <motion.div 
                    key={p.id} 
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0, transition: { delay: i * 0.01 } }}
                    className="group relative bg-white/80 border border-romantic-accent/5 p-3 rounded-2xl text-xs font-medium text-neutral-600 truncate shadow-sm flex items-center gap-2"
                  >
                    {p.foto ? (
                      <img src={p.foto} alt="" className="w-6 h-6 rounded-full object-cover border border-romantic-accent/10" />
                    ) : (
                      <div className="w-6 h-6 rounded-full bg-romantic-silk flex items-center justify-center text-[10px] text-romantic-accent font-bold">
                        {p.name.charAt(0)}
                      </div>
                    )}
                    <span className="flex-1 truncate">{p.name}</span>
                    {isEditing && (
                      <div className="flex gap-1">
                        <button 
                          onClick={() => setEditingParticipant(p)}
                          className="p-1 hover:text-romantic-accent transition-colors"
                        >
                          <Edit2 className="w-3 h-3" />
                        </button>
                        <button 
                          onClick={() => deleteParticipant(p.id)}
                          className="p-1 hover:text-red-500 transition-colors"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </div>
                    )}
                  </motion.div>
                ))}
              </div>

              {!isEditing && (
                <button 
                  onClick={startDraw}
                  className="relative group bg-neutral-900 text-white px-12 py-5 rounded-full text-xl font-medium tracking-widest uppercase shadow-2xl shadow-neutral-900/20 hover:scale-[1.03] active:scale-[0.98] transition-all"
                >
                  <div className="absolute inset-0 bg-romantic-accent rounded-full scale-0 group-hover:scale-100 transition-transform opacity-10" />
                  <span className="relative flex items-center gap-3">
                    <Play className="w-5 h-5 fill-current" />
                    Start Draw
                  </span>
                </button>
              )}
            </motion.div>
          )}

          {(state === 'drawing' || state === 'countdown') && (
            <motion.div 
              key="drawing-phase"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="text-center relative w-full h-full flex flex-col items-center justify-center p-4"
            >
              <div className="relative w-full max-w-2xl flex items-center justify-center min-h-[500px]">
                <AnimatePresence mode="popLayout" initial={false}>
                  {rollingParticipant && (
                    <motion.div
                      key={rollingParticipant.id}
                      initial={{ opacity: 0, scale: 0.95, y: 30, rotate: -2 }}
                      animate={{ 
                        opacity: 1, 
                        scale: 1, 
                        rotate: state === 'drawing' ? [0, 2, -2, 0] : 0, 
                        y: state === 'drawing' ? [0, -20, 0] : 0 
                      }}
                      exit={{ opacity: 0, scale: 1.05, y: -30, filter: 'blur(10px)' }}
                      transition={
                        state === 'drawing' 
                          ? { 
                              duration: 3, 
                              ease: "easeInOut",
                              times: [0, 0.5, 0.8, 1],
                              opacity: { duration: 1 }
                            }
                          : { duration: 0.15 }
                      }
                      className="absolute inset-0 flex flex-col items-center justify-center"
                    >
                      <div className="relative group">
                        <div className="absolute -inset-10 bg-romantic-accent/5 rounded-[4rem] blur-[60px]" />
                        <div className="relative w-64 h-72 sm:w-80 sm:h-96 bg-white p-4 pb-16 rounded-[2rem] shadow-2xl border border-romantic-accent/10 transform -rotate-1 ring-1 ring-romantic-accent/5">
                          {rollingParticipant.foto ? (
                            <img 
                              src={rollingParticipant.foto} 
                              alt="" 
                              className="w-full h-full object-cover rounded-[1.5rem]" 
                            />
                          ) : (
                            <div className="w-full h-full bg-romantic-silk/50 rounded-[1.5rem] flex items-center justify-center border border-romantic-accent/10">
                              <span className="text-8xl font-serif text-romantic-accent italic opacity-40">
                                {rollingParticipant.name.charAt(0)}
                              </span>
                            </div>
                          )}
                          <div className="absolute bottom-4 left-0 right-0 text-center px-4">
                            <span className="text-[10px] font-bold tracking-[0.1em] uppercase text-romantic-accent/60 truncate block px-2">
                              {rollingParticipant.name}
                            </span>
                          </div>
                        </div>
                      </div>
                      
                      {/* Name hidden during selection as per user request */}
                    </motion.div>
                  )}
                </AnimatePresence>

                {state === 'countdown' && (
                  <motion.div
                    key={countdown}
                    initial={{ scale: 3, opacity: 0, filter: 'blur(20px)' }}
                    animate={{ 
                      scale: 1, 
                      opacity: 0.1, 
                      filter: 'blur(10px)',
                      x: `${countdownPos.x}vw`,
                      y: `${countdownPos.y}vh`
                    }}
                    className="absolute inset-0 flex items-center justify-center pointer-events-none z-0"
                  >
                    <span className="text-[20rem] sm:text-[35rem] font-serif italic text-romantic-accent leading-none">
                      {countdown}
                    </span>
                  </motion.div>
                )}
              </div>

              {state === 'drawing' && (
                <motion.button
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  onClick={initiateCountdown}
                  className="mt-12 group relative bg-neutral-900 text-white px-12 py-5 rounded-full text-xl font-medium tracking-widest uppercase shadow-2xl hover:scale-105 active:scale-95 transition-all z-20 overflow-hidden"
                >
                  <div className="absolute inset-0 bg-romantic-accent opacity-0 group-hover:opacity-10 transition-opacity" />
                  Select Winner
                </motion.button>
              )}
            </motion.div>
          )}

          {state === 'winner' && winner && (
            <motion.div 
              key="winner"
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              className="text-center w-full px-4 relative z-10"
            >
              <div className="max-w-[70vw] mx-auto">
                <motion.div 
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{ type: "spring", delay: 0.2 }}
                  className="inline-flex items-center gap-3 px-6 py-2 rounded-full border border-romantic-accent bg-romantic-silk/30 text-romantic-accent text-sm font-bold tracking-[0.2em] uppercase mb-10"
                >
                  <Trophy className="w-4 h-4" />
                  Congratulations!
                </motion.div>
  
                <div className="relative mb-8 w-full flex flex-col items-center">
                  <motion.div 
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: 0.5 }}
                    className="absolute -inset-16 bg-romantic-accent/5 rounded-full blur-[60px]" 
                  />
                  
                  {winner.foto && (
                    <motion.div
                      initial={{ opacity: 0, scale: 0.5, rotate: -10 }}
                      animate={{ opacity: 1, scale: 1, rotate: 0 }}
                      transition={{ delay: 0.3, type: 'spring' }}
                      className="mb-8 relative"
                    >
                      <div className="absolute inset-0 bg-romantic-accent/20 rounded-[2rem] blur-xl" />
                      <img 
                        src={winner.foto} 
                        alt={winner.name} 
                        className="w-48 h-48 sm:w-64 sm:h-64 object-cover rounded-[2.5rem] border-4 border-white shadow-2xl relative z-10"
                      />
                    </motion.div>
                  )}

                  <h2 
                    style={{ 
                      fontSize: winner.name.length > 40 ? 'clamp(2rem, 5vw, 6rem)' : 
                                 winner.name.length > 25 ? 'clamp(2.5rem, 7vw, 9rem)' : 
                                 'clamp(3rem, 10vw, 14rem)' 
                    }}
                    className="relative font-serif italic text-neutral-900 leading-[1.1] pb-3 break-words w-full line-clamp-3 overflow-hidden text-center"
                  >
                    {winner.name}
                  </h2>
                </div>
              </div>
              
              <div className="max-w-4xl mx-auto mb-12 text-center">
                {winner.alamat && (
                  <div className="text-center">
                    <p className="text-[10px] uppercase tracking-widest text-romantic-accent font-bold mb-1">Address</p>
                    <p className="font-serif italic text-3xl text-neutral-700 leading-tight">{winner.alamat}</p>
                  </div>
                )}
              </div>
              

            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* Edit Participant Modal */}
      <AnimatePresence>
        {editingParticipant && (
          <div className="fixed inset-0 z-[110] flex items-center justify-center p-6 bg-neutral-900/40 backdrop-blur-sm">
            <motion.div 
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="w-full max-w-lg bg-white rounded-[2.5rem] shadow-2xl p-8 border border-romantic-accent/10"
            >
              <div className="flex justify-between items-center mb-8">
                <h3 className="text-2xl font-serif italic">Edit Participant</h3>
                <button onClick={() => setEditingParticipant(null)} className="p-2 hover:bg-romantic-bg rounded-full transition-colors">
                  <X className="w-5 h-5 text-neutral-400" />
                </button>
              </div>

              <div className="space-y-6">
                <div className="flex justify-center mb-8">
                  <div className="relative group">
                    <div className="w-24 h-24 rounded-[2rem] bg-romantic-bg border-2 border-dashed border-romantic-accent/20 flex items-center justify-center overflow-hidden">
                      {editingParticipant.foto ? (
                        <img src={editingParticipant.foto} alt="" className="w-full h-full object-cover" />
                      ) : (
                        <ImageIcon className="w-8 h-8 text-romantic-accent/30" />
                      )}
                    </div>
                    <label className="absolute inset-0 flex items-center justify-center bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer rounded-[2rem]">
                      <Plus className="w-6 h-6 text-white" />
                      <input 
                        type="text" 
                        placeholder="Image URL" 
                        onBlur={(e) => setEditingParticipant({ ...editingParticipant, foto: e.target.value })}
                        className="hidden" 
                      />
                    </label>
                  </div>
                </div>

                <div className="space-y-4">
                  <div>
                    <label className="text-[10px] uppercase font-bold tracking-widest text-romantic-accent ml-2">Display Name</label>
                    <input 
                      type="text" 
                      value={editingParticipant.name}
                      onChange={(e) => setEditingParticipant({ ...editingParticipant, name: e.target.value })}
                      className="w-full px-6 py-4 rounded-2xl bg-romantic-bg border border-romantic-accent/10 focus:border-romantic-accent focus:outline-none transition-all mt-1"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] uppercase font-bold tracking-widest text-romantic-accent ml-2">Address / Region</label>
                    <input 
                      type="text" 
                      value={editingParticipant.alamat || ''}
                      onChange={(e) => setEditingParticipant({ ...editingParticipant, alamat: e.target.value })}
                      className="w-full px-6 py-4 rounded-2xl bg-romantic-bg border border-romantic-accent/10 focus:border-romantic-accent focus:outline-none transition-all mt-1"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] uppercase font-bold tracking-widest text-romantic-accent ml-2">Photo URL</label>
                    <input 
                      type="text" 
                      value={editingParticipant.foto || ''}
                      onChange={(e) => setEditingParticipant({ ...editingParticipant, foto: e.target.value })}
                      placeholder="https://..."
                      className="w-full px-6 py-4 rounded-2xl bg-romantic-bg border border-romantic-accent/10 focus:border-romantic-accent focus:outline-none transition-all mt-1"
                    />
                  </div>
                </div>

                <div className="flex gap-4 pt-4">
                  <button 
                    onClick={() => updateParticipant(editingParticipant)}
                    className="flex-1 bg-neutral-900 text-white py-4 rounded-2xl font-bold tracking-widest uppercase hover:bg-neutral-800 transition-all flex items-center justify-center gap-2"
                  >
                    <Save className="w-4 h-4" />
                    Save Changes
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <footer className="relative z-10 grid grid-cols-1 sm:grid-cols-3 border-t border-romantic-accent/10 pt-12 mt-auto pb-12 px-[5vw] gap-8">
        <div className="text-center sm:text-left flex items-center gap-4">
          <div className="flex flex-col">
            <span className="text-xs font-semibold text-romantic-accent tracking-[0.2em] uppercase mb-1">FINALIST</span>
            <span className="text-4xl font-serif text-neutral-800 leading-none">{participants.length.toString().padStart(2, '0')}</span>
          </div>
          <div className="h-10 w-px bg-romantic-accent/20 hidden sm:block" />
        </div>
        <div className="flex flex-col items-center justify-center">
          <div className="flex gap-2">
            {[0, 1, 2, 3].map(i => (
              <div key={i} className={`w-12 h-1.5 rounded-full transition-all duration-700 ${state === 'winner' ? 'bg-romantic-accent' : 'bg-romantic-accent/10'}`} />
            ))}
          </div>
          <p className="text-[9px] font-bold text-neutral-400 tracking-[0.4em] uppercase mt-4">Selection Phase: {state === 'winner' ? 'Complete' : 'Active'}</p>
        </div>
        <div className="text-center sm:text-right flex flex-col justify-center">
          <p className="text-xs font-semibold text-neutral-900 tracking-widest uppercase mb-1">© 2026 SATULOVE UNTUK INDONESIA</p>
          <p className="text-[10px] font-medium text-neutral-400 italic">Undangan Digital Premium dan Elegan</p>
        </div>
      </footer>

      <style>{`
        .custom-scrollbar::-webkit-scrollbar {
          width: 4px;
        }
        .custom-scrollbar::-webkit-scrollbar-track {
          background: transparent;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb {
          background: #d4a37330;
          border-radius: 10px;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover {
          background: #d4a37370;
        }
      `}</style>
    </div>
  );
}
