'use client';

import { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useAppStore, type Note } from '@/lib/store';
import { encrypt, decrypt, checkPasswordStrength, ALGORITHMS, type AlgorithmId } from '@/lib/crypto';
import AuthModal from '@/components/AuthModal';
import dynamic from 'next/dynamic';
import {
  Lock, Unlock, Eye, EyeOff, Copy, Trash2, Save, Plus, RefreshCw,
  Shield, Key, FileText, Zap, ChevronDown, Menu, X, LogOut, User,
  CheckCircle, AlertCircle, ArrowRight, ExternalLink, Github, Heart,
  Search, Pin, Archive, Sparkles
} from 'lucide-react';

const SpiderWebGraph = dynamic(() => import('@/components/SpiderWebGraph'), { ssr: false });

// Animated counter component
function AnimatedCounter({ target, label, suffix = '' }: { target: number; label: string; suffix?: string }) {
  const [count, setCount] = useState(0);
  useEffect(() => {
    let start = 0;
    const step = Math.ceil(target / 40);
    const timer = setInterval(() => {
      start += step;
      if (start >= target) {
        setCount(target);
        clearInterval(timer);
      } else {
        setCount(start);
      }
    }, 30);
    return () => clearInterval(timer);
  }, [target]);
  return (
    <div className="text-center">
      <div className="text-3xl md:text-4xl font-bold text-[#7ab896] font-mono">
        {count}{suffix}
      </div>
      <div className="text-xs text-[#a0a09a] mt-1">{label}</div>
    </div>
  );
}

// Password strength dots
function PasswordStrength({ password }: { password: string }) {
  const strength = checkPasswordStrength(password);
  const colors = ['bg-red-500', 'bg-orange-500', 'bg-yellow-500', 'bg-[#7ab896]'];
  return (
    <div className="flex gap-1.5 mt-1">
      {[0, 1, 2, 3].map((i) => (
        <div
          key={i}
          className={`h-1.5 w-6 rounded-full transition-all duration-300 ${
            i < strength ? colors[Math.min(strength - 1, 3)] : 'bg-[#222]'
          }`}
        />
      ))}
      <span className="text-[10px] text-[#a0a09a] ml-2">
        {strength === 0 ? '' : strength < 2 ? 'Слабый' : strength < 3 ? 'Средний' : strength < 4 ? 'Хороший' : 'Отличный'}
      </span>
    </div>
  );
}

// Status indicator
function StatusBadge({ status }: { status: string }) {
  const configs: Record<string, { color: string; icon: React.ReactNode; text: string }> = {
    idle: { color: 'bg-[#222] text-[#a0a09a]', icon: <Shield size={12} />, text: 'Готов' },
    encrypting: { color: 'bg-[#7ab896]/20 text-[#7ab896]', icon: <Zap size={12} className="animate-pulse" />, text: 'Шифрование...' },
    decrypting: { color: 'bg-[#8aa7ff]/20 text-[#8aa7ff]', icon: <Unlock size={12} className="animate-pulse" />, text: 'Расшифровка...' },
    saved: { color: 'bg-[#7ab896]/20 text-[#7ab896]', icon: <CheckCircle size={12} />, text: 'Сохранено' },
    error: { color: 'bg-red-500/20 text-red-400', icon: <AlertCircle size={12} />, text: 'Ошибка' },
  };
  const cfg = configs[status] || configs.idle;
  return (
    <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-mono ${cfg.color}`}>
      {cfg.icon}
      {cfg.text}
    </span>
  );
}

export default function Home() {
  const {
    currentUser, notes, activeNoteId,
    login, logout, setNotes, addNote, updateNote, removeNote, selectNote,
    openAuthModal, closeAuthModal, toggleSidebar, sidebarOpen, toggleGraph, graphOpen,
  } = useAppStore();

  // Encryption tool state
  const [inputText, setInputText] = useState('');
  const [outputText, setOutputText] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [algorithm, setAlgorithm] = useState<AlgorithmId>('aes-gcm');
  const [noteTitle, setNoteTitle] = useState('');
  const [status, setStatus] = useState('idle');
  const [isSaving, setIsSaving] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  // Check auth on mount
  useEffect(() => {
    const checkAuth = async () => {
      try {
        const res = await fetch('/api/auth/me');
        if (res.ok) {
          const data = await res.json();
          login({ id: data.id, username: data.username, email: data.email });
        }
      } catch { /* not logged in */ }
    };
    checkAuth();
  }, [login]);

  // Load notes when logged in
  useEffect(() => {
    if (!currentUser) return;
    const loadNotes = async () => {
      try {
        const res = await fetch('/api/notes');
        if (res.ok) {
          const data = await res.json();
          setNotes(data);
        }
      } catch { /* error loading notes */ }
    };
    loadNotes();
  }, [currentUser, setNotes]);

  // Load active note into editor
  useEffect(() => {
    if (!activeNoteId) return;
    const note = notes.find((n) => n.id === activeNoteId);
    if (note) {
      setNoteTitle(note.title);
      setOutputText(note.ciphertext);
      setInputText('');
    }
  }, [activeNoteId, notes]);

  // Encrypt
  const handleEncrypt = useCallback(async () => {
    if (!inputText || !password) return;
    setStatus('encrypting');
    try {
      const result = await encrypt(inputText, password, algorithm);
      setOutputText(result);
      setStatus('idle');
    } catch (err) {
      console.error(err);
      setStatus('error');
    }
  }, [inputText, password, algorithm]);

  // Decrypt
  const handleDecrypt = useCallback(async () => {
    const cipher = outputText || inputText;
    if (!cipher || !password) return;
    setStatus('decrypting');
    try {
      const result = await decrypt(cipher, password);
      setInputText(result);
      setStatus('idle');
    } catch (err) {
      console.error(err);
      setStatus('error');
    }
  }, [inputText, outputText, password]);

  // Save (update existing)
  const handleSave = useCallback(async () => {
    if (!currentUser || !outputText) return;
    setIsSaving(true);
    try {
      const body: Record<string, unknown> = {
        ciphertext: outputText,
        title: noteTitle || 'Без названия',
      };
      if (activeNoteId) body.id = activeNoteId;
      const res = await fetch('/api/notes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      if (res.ok) {
        const saved = await res.json();
        if (activeNoteId) {
          updateNote(saved);
        } else {
          addNote(saved);
          selectNote(saved.id);
        }
        setStatus('saved');
        setTimeout(() => setStatus('idle'), 2000);
      }
    } catch (err) {
      console.error(err);
      setStatus('error');
    } finally {
      setIsSaving(false);
    }
  }, [currentUser, outputText, noteTitle, activeNoteId, updateNote, addNote, selectNote]);

  // Save new
  const handleSaveNew = useCallback(async () => {
    if (!currentUser || !outputText) return;
    setIsSaving(true);
    try {
      const res = await fetch('/api/notes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ciphertext: outputText,
          title: noteTitle || 'Без названия',
        }),
      });
      if (res.ok) {
        const saved = await res.json();
        addNote(saved);
        selectNote(saved.id);
        setStatus('saved');
        setTimeout(() => setStatus('idle'), 2000);
      }
    } catch (err) {
      console.error(err);
      setStatus('error');
    } finally {
      setIsSaving(false);
    }
  }, [currentUser, outputText, noteTitle, addNote, selectNote]);

  // Copy
  const handleCopy = useCallback(async () => {
    if (!outputText) return;
    try {
      await navigator.clipboard.writeText(outputText);
      setStatus('saved');
      setTimeout(() => setStatus('idle'), 1500);
    } catch { /* clipboard not available */ }
  }, [outputText]);

  // Clear
  const handleClear = useCallback(() => {
    setInputText('');
    setOutputText('');
    setPassword('');
    setNoteTitle('');
    selectNote(null);
    setStatus('idle');
  }, [selectNote]);

  // Delete note
  const handleDeleteNote = useCallback(async (id: string) => {
    try {
      const res = await fetch(`/api/notes?id=${id}`, { method: 'DELETE' });
      if (res.ok) {
        removeNote(id);
      }
    } catch { /* error */ }
  }, [removeNote]);

  // Refresh notes
  const handleRefresh = useCallback(async () => {
    if (!currentUser) return;
    try {
      const res = await fetch('/api/notes');
      if (res.ok) {
        const data = await res.json();
        setNotes(data);
      }
    } catch { /* error */ }
  }, [currentUser, setNotes]);

  // Logout
  const handleLogout = useCallback(async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    logout();
  }, [logout]);

  // Filter notes
  const filteredNotes = notes.filter((n) =>
    n.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
    n.ciphertext.substring(0, 50).toLowerCase().includes(searchQuery.toLowerCase())
  );

  const activeNote = notes.find((n) => n.id === activeNoteId);

  return (
    <div className="min-h-screen flex flex-col bg-[#080808] text-[#f0ede8]">
      {/* Background orbs */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden z-0">
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-[#7ab896]/5 rounded-full blur-[120px] animate-pulse" />
        <div className="absolute bottom-1/3 right-1/4 w-80 h-80 bg-[#8aa7ff]/5 rounded-full blur-[100px] animate-pulse" style={{ animationDelay: '2s' }} />
        <div className="absolute top-2/3 left-1/2 w-72 h-72 bg-[#a682ff]/5 rounded-full blur-[100px] animate-pulse" style={{ animationDelay: '4s' }} />
      </div>

      {/* NAVBAR */}
      <nav className="fixed top-0 left-0 right-0 z-40 backdrop-blur-xl bg-[#080808]/80 border-b border-[#222]">
        <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button
              onClick={toggleSidebar}
              className="p-2 rounded-lg hover:bg-[#222] transition-colors lg:hidden"
            >
              <Menu size={20} />
            </button>
            <div className="flex items-center gap-2">
              <Lock className="text-[#7ab896]" size={24} />
              <span className="font-bold text-lg tracking-tight">CipherNote</span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {currentUser ? (
              <>
                <div className="hidden sm:flex items-center gap-2 text-sm text-[#a0a09a]">
                  <User size={14} />
                  <span>{currentUser.username}</span>
                </div>
                <button
                  onClick={handleLogout}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm hover:bg-[#222] text-[#a0a09a] hover:text-[#f0ede8] transition-colors"
                >
                  <LogOut size={14} />
                  <span className="hidden sm:inline">Выход</span>
                </button>
              </>
            ) : (
              <button
                onClick={() => openAuthModal('login')}
                className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#7ab896] text-[#080808] font-semibold text-sm hover:bg-[#6aa886] transition-colors"
              >
                <Lock size={14} />
                Войти
              </button>
            )}
          </div>
        </div>
      </nav>

      {/* SIDEBAR PANEL */}
      <AnimatePresence>
        {sidebarOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black/50 z-40 lg:hidden"
              onClick={toggleSidebar}
            />
            <motion.div
              initial={{ x: -320 }}
              animate={{ x: 0 }}
              exit={{ x: -320 }}
              transition={{ type: 'spring', damping: 25, stiffness: 300 }}
              className="fixed left-0 top-0 bottom-0 w-80 z-50 bg-[#0f0f0f] border-r border-[#222] flex flex-col"
            >
              <div className="p-4 border-b border-[#222] flex items-center justify-between">
                <h3 className="font-semibold flex items-center gap-2">
                  <FileText size={16} className="text-[#7ab896]" />
                  Заметки ({notes.length})
                </h3>
                <button onClick={toggleSidebar} className="p-1 hover:bg-[#222] rounded">
                  <X size={18} />
                </button>
              </div>

              {/* Search */}
              <div className="p-3">
                <div className="relative">
                  <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#a0a09a]" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Поиск заметок..."
                    className="w-full bg-[#080808] border border-[#222] rounded-lg pl-9 pr-3 py-2 text-sm text-[#f0ede8] placeholder-[#555] focus:outline-none focus:border-[#7ab896]"
                  />
                </div>
              </div>

              {/* Notes list */}
              <div className="flex-1 overflow-y-auto px-3 pb-3 space-y-2 max-h-96 overflow-y-auto">
                {filteredNotes.length === 0 ? (
                  <div className="text-center text-[#a0a09a] text-sm py-8">
                    {notes.length === 0 ? 'Нет сохранённых заметок' : 'Ничего не найдено'}
                  </div>
                ) : (
                  filteredNotes.map((note) => (
                    <div
                      key={note.id}
                      onClick={() => { selectNote(note.id); }}
                      className={`p-3 rounded-lg cursor-pointer transition-all border ${
                        activeNoteId === note.id
                          ? 'bg-[#7ab896]/10 border-[#7ab896]/30'
                          : 'bg-[#080808] border-[#222] hover:border-[#333]'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-1.5">
                            {note.isPinned && <Pin size={10} className="text-[#7ab896]" />}
                            <span className="text-sm font-medium truncate">{note.title}</span>
                          </div>
                          <p className="text-xs text-[#a0a09a] mt-1 truncate font-mono">
                            {note.ciphertext.substring(0, 40)}...
                          </p>
                          <p className="text-[10px] text-[#555] mt-1">
                            {new Date(note.updatedAt).toLocaleDateString('ru-RU')}
                          </p>
                        </div>
                        <button
                          onClick={(e) => { e.stopPropagation(); handleDeleteNote(note.id); }}
                          className="p-1 hover:bg-red-500/20 rounded text-[#a0a09a] hover:text-red-400 transition-colors flex-shrink-0"
                        >
                          <Trash2 size={12} />
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>

              {/* Sidebar actions */}
              <div className="p-3 border-t border-[#222] space-y-2">
                <button
                  onClick={() => { handleClear(); }}
                  className="w-full flex items-center gap-2 px-3 py-2 rounded-lg bg-[#7ab896]/10 text-[#7ab896] text-sm hover:bg-[#7ab896]/20 transition-colors"
                >
                  <Plus size={14} />
                  Новая заметка
                </button>
                <button
                  onClick={handleRefresh}
                  className="w-full flex items-center gap-2 px-3 py-2 rounded-lg bg-[#222] text-[#a0a09a] text-sm hover:text-[#f0ede8] transition-colors"
                >
                  <RefreshCw size={14} />
                  Обновить
                </button>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* MAIN CONTENT */}
      <main className="relative z-10 pt-16">
        {/* HERO SECTION */}
        <section className="relative py-20 md:py-32 px-4">
          <div className="max-w-4xl mx-auto text-center">
            <motion.div
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8 }}
            >
              {/* Logo */}
              <div className="flex items-center justify-center gap-3 mb-6">
                <div className="relative">
                  <Lock size={48} className="text-[#7ab896]" />
                  <Sparkles size={16} className="absolute -top-1 -right-1 text-[#a682ff] animate-pulse" />
                </div>
              </div>

              <h1 className="text-5xl md:text-7xl font-bold tracking-tight mb-4">
                <span className="bg-gradient-to-r from-[#7ab896] via-[#8aa7ff] to-[#a682ff] bg-clip-text text-transparent">
                  CipherNote
                </span>
              </h1>

              <p className="text-xl md:text-2xl text-[#f0ede8] mb-2 font-light">
                Твои заметки. Только твои.
              </p>

              <p className="text-[#a0a09a] text-sm md:text-base max-w-xl mx-auto mb-10">
                Шифрование AES-256-GCM прямо в браузере. Ваши данные никогда не покидают устройство в открытом виде.
              </p>

              {/* Stats */}
              <div className="flex justify-center gap-8 md:gap-12 mb-10">
                <AnimatedCounter target={256} label="бит ключ" />
                <AnimatedCounter target={100} label="итераций PBKDF2" suffix="k" />
                <AnimatedCounter target={1} label="аккаунт для заметок" />
              </div>

              {/* Hero image */}
              <div className="relative mt-8 mb-8 rounded-2xl overflow-hidden border border-[#222] shadow-2xl shadow-[#7ab896]/10">
                <img src="/hero.png" alt="CipherNote — шифрование заметок" className="w-full h-auto opacity-80" />
                <div className="absolute inset-0 bg-gradient-to-t from-[#080808] via-transparent to-transparent" />
              </div>

              {/* CTA */}
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={() => {
                  const el = document.getElementById('encrypt-section');
                  el?.scrollIntoView({ behavior: 'smooth' });
                }}
                className="inline-flex items-center gap-2 px-8 py-3.5 rounded-xl bg-[#7ab896] text-[#080808] font-semibold text-lg hover:bg-[#6aa886] transition-all shadow-lg shadow-[#7ab896]/20"
              >
                Начать шифрование
                <ArrowRight size={20} />
              </motion.button>
            </motion.div>

            {/* Scroll indicator */}
            <motion.div
              animate={{ y: [0, 8, 0] }}
              transition={{ repeat: Infinity, duration: 2 }}
              className="mt-12 text-[#a0a09a]"
            >
              <ChevronDown size={24} className="mx-auto" />
            </motion.div>
          </div>
        </section>

        {/* ENCRYPTION TOOL SECTION */}
        <section id="encrypt-section" className="py-16 px-4">
          <div className="max-w-6xl mx-auto">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              className="text-center mb-10"
            >
              <h2 className="text-3xl md:text-4xl font-bold mb-3">
                <Shield className="inline mr-2 text-[#7ab896]" size={32} />
                Инструмент шифрования
              </h2>
              <p className="text-[#a0a09a]">Шифруйте и расшифровывайте текст прямо в браузере</p>
            </motion.div>

            {/* Status bar */}
            <div className="flex items-center justify-between mb-4 px-2">
              <StatusBadge status={status} />
              {activeNote && (
                <span className="text-xs text-[#a0a09a]">
                  Редактирование: <span className="text-[#7ab896]">{activeNote.title}</span>
                </span>
              )}
            </div>

            <div className="grid md:grid-cols-2 gap-4 md:gap-6">
              {/* Left panel - Input */}
              <div className="rounded-2xl border border-[#222] bg-[#0f0f0f]/80 backdrop-blur-sm p-4 md:p-6">
                <div className="flex items-center justify-between mb-3">
                  <h3 className="text-sm font-semibold text-[#a0a09a] uppercase tracking-wider flex items-center gap-2">
                    <FileText size={14} />
                    Исходный текст
                  </h3>
                </div>
                <textarea
                  value={inputText}
                  onChange={(e) => setInputText(e.target.value)}
                  placeholder="Введите текст для шифрования или результат расшифровки..."
                  className="w-full h-48 md:h-64 bg-[#080808] border border-[#222] rounded-xl px-4 py-3 text-[#f0ede8] placeholder-[#444] focus:outline-none focus:border-[#7ab896] transition-colors resize-none font-mono text-sm"
                />
              </div>

              {/* Right panel - Output */}
              <div className="rounded-2xl border border-[#222] bg-[#0f0f0f]/80 backdrop-blur-sm p-4 md:p-6">
                <div className="flex items-center justify-between mb-3">
                  <h3 className="text-sm font-semibold text-[#a0a09a] uppercase tracking-wider flex items-center gap-2">
                    <Lock size={14} />
                    Зашифрованный текст
                  </h3>
                </div>
                <textarea
                  value={outputText}
                  onChange={(e) => setOutputText(e.target.value)}
                  placeholder="Результат шифрования или вставьте зашифрованный текст..."
                  className="w-full h-48 md:h-64 bg-[#080808] border border-[#222] rounded-xl px-4 py-3 text-[#7ab896] placeholder-[#444] focus:outline-none focus:border-[#7ab896] transition-colors resize-none font-mono text-xs break-all"
                />
              </div>
            </div>

            {/* Controls */}
            <div className="mt-6 rounded-2xl border border-[#222] bg-[#0f0f0f]/80 backdrop-blur-sm p-4 md:p-6 space-y-4">
              {/* Title + Password row */}
              <div className="grid md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs text-[#a0a09a] mb-1.5 uppercase tracking-wider">Заголовок</label>
                  <input
                    type="text"
                    value={noteTitle}
                    onChange={(e) => setNoteTitle(e.target.value)}
                    placeholder="Без названия"
                    className="w-full bg-[#080808] border border-[#222] rounded-lg px-4 py-2.5 text-[#f0ede8] placeholder-[#444] focus:outline-none focus:border-[#7ab896] transition-colors text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs text-[#a0a09a] mb-1.5 uppercase tracking-wider flex items-center gap-1">
                    <Key size={12} /> Пароль
                  </label>
                  <div className="relative">
                    <input
                      type={showPassword ? 'text' : 'password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Введите пароль..."
                      className="w-full bg-[#080808] border border-[#222] rounded-lg px-4 py-2.5 text-[#f0ede8] placeholder-[#444] focus:outline-none focus:border-[#7ab896] transition-colors pr-10 text-sm"
                    />
                    <button
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-[#a0a09a] hover:text-[#f0ede8] transition-colors"
                    >
                      {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>
                  <PasswordStrength password={password} />
                </div>
              </div>

              {/* Algorithm selector */}
              <div>
                <label className="block text-xs text-[#a0a09a] mb-1.5 uppercase tracking-wider">Алгоритм</label>
                <select
                  value={algorithm}
                  onChange={(e) => setAlgorithm(e.target.value as AlgorithmId)}
                  className="w-full bg-[#080808] border border-[#222] rounded-lg px-4 py-2.5 text-[#f0ede8] focus:outline-none focus:border-[#7ab896] transition-colors text-sm appearance-none cursor-pointer"
                >
                  {Object.entries(ALGORITHMS).map(([id, cfg]) => (
                    <option key={id} value={id} className="bg-[#080808]">
                      {cfg.name} [{cfg.marker}]
                    </option>
                  ))}
                </select>
              </div>

              {/* Buttons */}
              <div className="flex flex-wrap gap-2">
                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={handleEncrypt}
                  disabled={!inputText || !password}
                  className="flex-1 min-w-[120px] flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#7ab896] text-[#080808] font-semibold text-sm hover:bg-[#6aa886] disabled:opacity-40 disabled:cursor-not-allowed transition-all"
                >
                  <Lock size={14} />
                  ЗАШИФРОВАТЬ
                </motion.button>

                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={handleDecrypt}
                  disabled={!outputText || !password}
                  className="flex-1 min-w-[120px] flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#8aa7ff]/20 text-[#8aa7ff] font-semibold text-sm hover:bg-[#8aa7ff]/30 disabled:opacity-40 disabled:cursor-not-allowed transition-all"
                >
                  <Unlock size={14} />
                  РАСШИФРОВАТЬ
                </motion.button>

                {currentUser && (
                  <>
                    <motion.button
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                      onClick={handleSave}
                      disabled={!outputText || isSaving}
                      className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#a682ff]/20 text-[#a682ff] font-semibold text-sm hover:bg-[#a682ff]/30 disabled:opacity-40 disabled:cursor-not-allowed transition-all"
                    >
                      <Save size={14} />
                      СОХРАНИТЬ
                    </motion.button>

                    <motion.button
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                      onClick={handleSaveNew}
                      disabled={!outputText || isSaving}
                      className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#a682ff]/10 text-[#a682ff] text-sm hover:bg-[#a682ff]/20 disabled:opacity-40 disabled:cursor-not-allowed transition-all"
                    >
                      <Plus size={14} />
                      НОВАЯ
                    </motion.button>
                  </>
                )}

                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={handleCopy}
                  disabled={!outputText}
                  className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#222] text-[#a0a09a] text-sm hover:text-[#f0ede8] disabled:opacity-40 disabled:cursor-not-allowed transition-all"
                >
                  <Copy size={14} />
                  КОПИРОВАТЬ
                </motion.button>

                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={handleClear}
                  className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#222] text-[#a0a09a] text-sm hover:text-red-400 transition-all"
                >
                  <Trash2 size={14} />
                  ОЧИСТИТЬ
                </motion.button>
              </div>
            </div>
          </div>
        </section>

        {/* NOTES LIST SECTION */}
        <section className="py-16 px-4">
          <div className="max-w-6xl mx-auto">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              className="flex items-center justify-between mb-6"
            >
              <h2 className="text-2xl md:text-3xl font-bold flex items-center gap-2">
                <FileText className="text-[#7ab896]" size={28} />
                Сохранённые заметки
              </h2>
              <div className="flex gap-2">
                {currentUser && (
                  <button
                    onClick={toggleSidebar}
                    className="p-2 rounded-lg border border-[#222] hover:bg-[#222] transition-colors text-[#a0a09a]"
                    title="Боковая панель"
                  >
                    <Menu size={16} />
                  </button>
                )}
                {currentUser && (
                  <button
                    onClick={handleRefresh}
                    className="p-2 rounded-lg border border-[#222] hover:bg-[#222] transition-colors text-[#a0a09a]"
                    title="Обновить"
                  >
                    <RefreshCw size={16} />
                  </button>
                )}
              </div>
            </motion.div>

            {!currentUser ? (
              <div className="text-center py-16 rounded-2xl border border-[#222] bg-[#0f0f0f]/50">
                <Lock size={40} className="mx-auto text-[#a0a09a] mb-4" />
                <p className="text-[#a0a09a] mb-4">Войдите для доступа к заметкам</p>
                <button
                  onClick={() => openAuthModal('login')}
                  className="px-6 py-2.5 rounded-lg bg-[#7ab896] text-[#080808] font-semibold hover:bg-[#6aa886] transition-colors"
                >
                  Войти
                </button>
              </div>
            ) : notes.length === 0 ? (
              <div className="text-center py-16 rounded-2xl border border-[#222] bg-[#0f0f0f]/50">
                <FileText size={40} className="mx-auto text-[#a0a09a] mb-4" />
                <p className="text-[#a0a09a] mb-2">У вас пока нет заметок</p>
                <p className="text-[#555] text-sm">Зашифруйте текст и сохраните его</p>
              </div>
            ) : (
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {notes.map((note, i) => (
                  <motion.div
                    key={note.id}
                    initial={{ opacity: 0, y: 10 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true }}
                    transition={{ delay: i * 0.05 }}
                    onClick={() => selectNote(note.id)}
                    className={`p-4 rounded-xl border cursor-pointer transition-all hover:border-[#333] ${
                      activeNoteId === note.id
                        ? 'bg-[#7ab896]/10 border-[#7ab896]/30'
                        : 'bg-[#0f0f0f]/50 border-[#222]'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-1.5 mb-1">
                          {note.isPinned && <Pin size={10} className="text-[#7ab896] flex-shrink-0" />}
                          <h4 className="font-medium text-sm truncate">{note.title}</h4>
                        </div>
                        <p className="text-[10px] text-[#7ab896] font-mono truncate mb-2">
                          {note.ciphertext.substring(0, 50)}...
                        </p>
                        <div className="flex items-center gap-2">
                          <span className="text-[10px] text-[#555]">
                            {new Date(note.updatedAt).toLocaleDateString('ru-RU')}
                          </span>
                          {note.colorTag !== 'default' && (
                            <span className="text-[10px] px-1.5 py-0.5 rounded bg-[#222] text-[#a0a09a]">
                              {note.colorTag}
                            </span>
                          )}
                        </div>
                      </div>
                      <button
                        onClick={(e) => { e.stopPropagation(); handleDeleteNote(note.id); }}
                        className="p-1.5 hover:bg-red-500/20 rounded text-[#555] hover:text-red-400 transition-colors flex-shrink-0"
                      >
                        <Trash2 size={12} />
                      </button>
                    </div>
                  </motion.div>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* AR SPIDER WEB SECTION */}
        <section className="py-16 px-4 relative">
          <div className="max-w-7xl mx-auto">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              className="mb-8"
            >
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-[#7ab896]/10 border border-[#7ab896]/20 flex items-center justify-center">
                    <span className="text-lg">🕷️</span>
                  </div>
                  <div>
                    <h2 className="text-2xl md:text-3xl font-bold">
                      AR Паутина заметок
                    </h2>
                    <p className="text-[#a0a09a] text-sm mt-0.5">
                      Интерактивная 3D визуализация с управлением руками через вебкамеру
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <div className={`px-2.5 py-1 rounded-full text-[10px] font-mono ${
                    graphOpen ? 'bg-[#7ab896]/20 text-[#7ab896]' : 'bg-[#222] text-[#555]'
                  }`}>
                    {notes.length} узлов
                  </div>
                  <motion.button
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={toggleGraph}
                    className={`px-5 py-2.5 rounded-xl text-sm font-semibold transition-all flex items-center gap-2 ${
                      graphOpen
                        ? 'bg-[#7ab896]/20 text-[#7ab896] border border-[#7ab896]/30'
                        : 'bg-[#7ab896] text-[#080808] hover:bg-[#6aa886] shadow-lg shadow-[#7ab896]/20'
                    }`}
                  >
                    {graphOpen ? (
                      <>
                        <EyeOff size={14} />
                        Скрыть паутину
                      </>
                    ) : (
                      <>
                        <Eye size={14} />
                        Открыть паутину
                      </>
                    )}
                  </motion.button>
                </div>
              </div>
            </motion.div>

            <AnimatePresence>
              {graphOpen && (
                <motion.div
                  initial={{ opacity: 0, scale: 0.98, y: 10 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.98, y: 10 }}
                  transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
                >
                  <SpiderWebGraph onNoteSelect={(noteId) => selectNote(noteId)} />

                  {/* Info bar */}
                  <div className="mt-4 grid grid-cols-2 md:grid-cols-6 gap-3">
                    {[
                      { icon: '🤚', label: 'AR Режим', desc: 'Кнопка 📷 в паутине', highlight: true },
                      { icon: '🖐️', label: 'Управление', desc: 'Паук следует за рукой' },
                      { icon: '🤏', label: 'Выбор', desc: 'Щипок — выбор заметки' },
                      { icon: '🖱️', label: 'Вращение', desc: 'Перетаскивание мышью' },
                      { icon: '🔍', label: 'Масштаб', desc: 'Прокрутка колесом' },
                      { icon: '🕷️', label: 'Паук', desc: 'Патрулирует паутину' },
                    ].map((item, i) => (
                      <motion.div
                        key={i}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: i * 0.08 + 0.3 }}
                        className={`flex items-center gap-2.5 px-3 py-2.5 rounded-lg border ${
                          item.highlight
                            ? 'bg-[#7ab896]/10 border-[#7ab896]/30'
                            : 'bg-[#0f0f0f]/60 border-[#222]/50'
                        }`}
                      >
                        <span className="text-base">{item.icon}</span>
                        <div>
                          <div className="text-[11px] font-semibold text-[#f0ede8]">{item.label}</div>
                          <div className="text-[10px] text-[#555]">{item.desc}</div>
                        </div>
                      </motion.div>
                    ))}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </section>

        {/* FEATURES SECTION */}
        <section className="py-16 px-4">
          <div className="max-w-6xl mx-auto">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              className="text-center mb-10"
            >
              <h2 className="text-3xl md:text-4xl font-bold mb-3">Как это работает</h2>
              <p className="text-[#a0a09a]">Три уровня защиты ваших данных</p>
            </motion.div>

            <div className="grid md:grid-cols-3 gap-6">
              {[
                {
                  icon: <Lock size={28} />,
                  color: '#7ab896',
                  title: 'Шифрование в браузере',
                  desc: 'AES-256-GCM с PBKDF2 ключом — всё работает через Web Crypto API. Данные шифруются до отправки на сервер.',
                },
                {
                  icon: <Shield size={28} />,
                  color: '#8aa7ff',
                  title: 'Нулевое разглашение',
                  desc: 'Сервер хранит только зашифрованный текст. Мы не знаем ваш пароль и не можем прочитать ваши заметки.',
                },
                {
                  icon: <Key size={28} />,
                  color: '#a682ff',
                  title: '7 алгоритмов',
                  desc: 'AES-GCM, AES-CBC, AES-CTR, ChaCha20-Poly1305, XChaCha20-Poly1305 — выберите подходящий уровень защиты.',
                },
              ].map((feature, i) => (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: i * 0.1 }}
                  className="rounded-2xl border border-[#222] bg-[#0f0f0f]/80 backdrop-blur-sm p-6 hover:border-[#333] transition-colors group"
                >
                  <div
                    className="w-14 h-14 rounded-xl flex items-center justify-center mb-4 transition-transform group-hover:scale-110"
                    style={{ backgroundColor: feature.color + '20', color: feature.color }}
                  >
                    {feature.icon}
                  </div>
                  <h3 className="text-lg font-bold mb-2">{feature.title}</h3>
                  <p className="text-[#a0a09a] text-sm leading-relaxed">{feature.desc}</p>
                </motion.div>
              ))}
            </div>
          </div>
        </section>

        {/* CTA SECTION */}
        <section className="py-20 px-4">
          <div className="max-w-2xl mx-auto text-center">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
            >
              <h2 className="text-3xl md:text-4xl font-bold mb-4">
                Начните защищать свои мысли
              </h2>
              <p className="text-[#a0a09a] mb-8">
                Бесплатно. Без ограничений. Без доступа третьих лиц.
              </p>
              <div className="flex flex-col sm:flex-row gap-3 justify-center">
                {!currentUser && (
                  <motion.button
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={() => openAuthModal('register')}
                    className="px-8 py-3.5 rounded-xl bg-[#7ab896] text-[#080808] font-semibold text-lg hover:bg-[#6aa886] transition-all"
                  >
                    Создать аккаунт
                  </motion.button>
                )}
                <motion.button
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={() => {
                    const el = document.getElementById('encrypt-section');
                    el?.scrollIntoView({ behavior: 'smooth' });
                  }}
                  className="px-8 py-3.5 rounded-xl border border-[#222] text-[#f0ede8] font-semibold text-lg hover:bg-[#222] transition-all"
                >
                  Попробовать
                </motion.button>
              </div>
            </motion.div>
          </div>
        </section>
      </main>

      {/* FOOTER */}
      <footer className="relative z-10 mt-auto border-t border-[#222] py-8 px-4">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2 text-sm text-[#a0a09a]">
            <Lock size={14} className="text-[#7ab896]" />
            <span>© 2025 CipherNote. Все права защищены.</span>
          </div>
          <div className="flex items-center gap-4 text-sm text-[#a0a09a]">
            <span className="flex items-center gap-1">
              Сделано с <Heart size={12} className="text-red-400" /> и шифрованием
            </span>
          </div>
        </div>
      </footer>

      {/* AUTH MODAL */}
      <AuthModal />
    </div>
  );
}
