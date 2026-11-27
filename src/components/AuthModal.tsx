'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useAppStore } from '@/lib/store';
import { X, Lock, UserPlus, Mail, Eye, EyeOff } from 'lucide-react';

export default function AuthModal() {
  const { authModalOpen, authModalTab, closeAuthModal, login } = useAppStore();
  const [tab, setTab] = useState<'login' | 'register'>(authModalTab);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [username, setUsername] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  // Sync tab from store
  const currentTab = authModalTab;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      if (currentTab === 'register') {
        const res = await fetch('/api/auth/register', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ username, email, password }),
        });
        const data = await res.json();
        if (!res.ok) {
          setError(data.error || 'Ошибка регистрации');
          return;
        }
        login({ id: data.id, username: data.username, email: data.email });
      } else {
        const res = await fetch('/api/auth/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email, password }),
        });
        const data = await res.json();
        if (!res.ok) {
          setError(data.error || 'Ошибка входа');
          return;
        }
        login({ id: data.id, username: data.username, email: data.email });
      }
      closeAuthModal();
    } catch {
      setError('Ошибка соединения');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AnimatePresence>
      {authModalOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          onClick={closeAuthModal}
        >
          {/* Backdrop */}
          <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" />

          {/* Modal */}
          <motion.div
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.9, opacity: 0 }}
            transition={{ type: 'spring', damping: 25, stiffness: 300 }}
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-md rounded-2xl border border-[#222] bg-[#0f0f0f] p-6 shadow-2xl"
          >
            {/* Close button */}
            <button
              onClick={closeAuthModal}
              className="absolute top-4 right-4 text-[#a0a09a] hover:text-[#f0ede8] transition-colors"
            >
              <X size={20} />
            </button>

            {/* Header */}
            <div className="text-center mb-6">
              <div className="w-12 h-12 rounded-full bg-[#7ab896]/20 flex items-center justify-center mx-auto mb-3">
                <Lock className="text-[#7ab896]" size={24} />
              </div>
              <h2 className="text-xl font-bold text-[#f0ede8]">
                {currentTab === 'login' ? 'Вход в CipherNote' : 'Регистрация'}
              </h2>
              <p className="text-[#a0a09a] text-sm mt-1">
                {currentTab === 'login' ? 'Войдите для доступа к заметкам' : 'Создайте аккаунт'}
              </p>
            </div>

            {/* Tabs */}
            <div className="flex mb-6 bg-[#080808] rounded-lg p-1">
              <button
                onClick={() => useAppStore.setState({ authModalTab: 'login' })}
                className={`flex-1 py-2 px-4 rounded-md text-sm font-medium transition-all ${
                  currentTab === 'login'
                    ? 'bg-[#7ab896]/20 text-[#7ab896]'
                    : 'text-[#a0a09a] hover:text-[#f0ede8]'
                }`}
              >
                <Lock size={14} className="inline mr-2" />
                Вход
              </button>
              <button
                onClick={() => useAppStore.setState({ authModalTab: 'register' })}
                className={`flex-1 py-2 px-4 rounded-md text-sm font-medium transition-all ${
                  currentTab === 'register'
                    ? 'bg-[#7ab896]/20 text-[#7ab896]'
                    : 'text-[#a0a09a] hover:text-[#f0ede8]'
                }`}
              >
                <UserPlus size={14} className="inline mr-2" />
                Регистрация
              </button>
            </div>

            {/* Error */}
            {error && (
              <motion.div
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                className="mb-4 p-3 rounded-lg bg-red-500/10 border border-red-500/30 text-red-400 text-sm"
              >
                {error}
              </motion.div>
            )}

            {/* Form */}
            <form onSubmit={handleSubmit} className="space-y-4">
              {currentTab === 'register' && (
                <div>
                  <label className="block text-sm text-[#a0a09a] mb-1">Имя пользователя</label>
                  <input
                    type="text"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    className="w-full bg-[#080808] border border-[#222] rounded-lg px-4 py-2.5 text-[#f0ede8] placeholder-[#555] focus:outline-none focus:border-[#7ab896] transition-colors"
                    placeholder="crypto_user"
                    required
                  />
                </div>
              )}

              <div>
                <label className="block text-sm text-[#a0a09a] mb-1">
                  <Mail size={14} className="inline mr-1" />
                  Email
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full bg-[#080808] border border-[#222] rounded-lg px-4 py-2.5 text-[#f0ede8] placeholder-[#555] focus:outline-none focus:border-[#7ab896] transition-colors"
                  placeholder="you@example.com"
                  required
                />
              </div>

              <div>
                <label className="block text-sm text-[#a0a09a] mb-1">Пароль</label>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full bg-[#080808] border border-[#222] rounded-lg px-4 py-2.5 text-[#f0ede8] placeholder-[#555] focus:outline-none focus:border-[#7ab896] transition-colors pr-10"
                    placeholder="••••••••"
                    required
                    minLength={6}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-[#a0a09a] hover:text-[#f0ede8] transition-colors"
                  >
                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 rounded-lg bg-[#7ab896] text-[#080808] font-semibold hover:bg-[#6aa886] disabled:opacity-50 disabled:cursor-not-allowed transition-all"
              >
                {loading ? (
                  <span className="inline-flex items-center gap-2">
                    <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                    </svg>
                    {currentTab === 'login' ? 'Входим...' : 'Регистрируем...'}
                  </span>
                ) : (
                  currentTab === 'login' ? 'Войти' : 'Зарегистрироваться'
                )}
              </button>
            </form>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
