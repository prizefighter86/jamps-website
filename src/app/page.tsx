'use client';

import { useState } from 'react';
import { signIn } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Folder, ArrowRight, Settings, HelpCircle, Users, Shield, BookOpen, Eye, EyeOff } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

export default function Home() {
  const router = useRouter();
  const [identity, setIdentity] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [showSettings, setShowSettings] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    const res = await signIn('credentials', {
      identity,
      password,
      redirect: false,
    });
    setLoading(false);
    if (!res?.error) {
      router.push('/dashboard');
    } else {
      alert('Invalid credentials');
    }
  };

  return (
    <div className="relative min-h-screen text-white overflow-hidden font-body flex flex-col items-center justify-center p-6">

      {/* JAMPS LTD Tag Top Center */}
      <div className="absolute top-8 left-1/2 -translate-x-1/2 z-50">
        <Link
          href="/jamps-ltd"
          className="group relative px-6 py-2 bg-black/20 hover:bg-black/40 backdrop-blur-xl border border-white/10 rounded-full transition-all active:scale-95 flex items-center gap-3"
        >
          <div className="w-2 h-2 rounded-full bg-orange-500 animate-pulse shadow-[0_0_10px_rgba(249,115,22,0.5)]"></div>
          <span className="text-[10px] font-black uppercase tracking-[0.4em] text-white/50 group-hover:text-white transition-colors">JAMPS LTD</span>
          <div className="absolute -inset-px rounded-full bg-gradient-to-r from-transparent via-white/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity"></div>
        </Link>
      </div>

      {/* Settings Menu Top Right */}
      <div className="absolute top-8 right-8 z-50">
        <button
          onClick={() => setShowSettings(!showSettings)}
          className="p-3 bg-white/5 hover:bg-white/10 border border-white/10 rounded-full backdrop-blur-md transition-all active:scale-95 text-white/70 hover:text-white"
        >
          <Settings className={`w-6 h-6 transition-transform duration-500 ${showSettings ? 'rotate-90' : ''}`} />
        </button>

        <AnimatePresence>
          {showSettings && (
            <motion.div
              initial={{ opacity: 0, y: 10, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 10, scale: 0.95 }}
              className="absolute right-0 mt-4 w-64 bg-black/60 backdrop-blur-2xl border border-white/10 rounded-2xl shadow-2xl overflow-hidden p-2 origin-top-right text-left"
            >
              <div className="px-4 py-3 border-b border-white/5 mb-2">
                <p className="text-[10px] font-bold text-gray-500 uppercase tracking-[0.2em]">Platform Tools</p>
              </div>

              <button className="w-full flex items-center gap-3 px-4 py-3 rounded-xl hover:bg-white/5 text-gray-300 hover:text-white transition-all text-sm font-medium">
                <BookOpen className="w-4 h-4" /> Documentation
              </button>
              <button className="w-full flex items-center gap-3 px-4 py-3 rounded-xl hover:bg-white/5 text-gray-300 hover:text-white transition-all text-sm font-medium">
                <HelpCircle className="w-4 h-4" /> Support Center
              </button>
              <button className="w-full flex items-center gap-3 px-4 py-3 rounded-xl hover:bg-white/5 text-gray-300 hover:text-white transition-all text-sm font-medium">
                <Users className="w-4 h-4" /> Community Hub
              </button>

              <div className="h-px bg-white/5 my-2"></div>

              <Link
                href="/developer"
                className="flex items-center gap-3 px-4 py-3 rounded-xl hover:bg-orange-500/20 group transition-all"
              >
                <div className="w-8 h-8 rounded-lg bg-orange-500/10 flex items-center justify-center text-orange-500 group-hover:bg-orange-500 group-hover:text-white transition-all">
                  <Shield className="w-4 h-4" />
                </div>
                <div className="flex flex-col">
                  <span className="text-sm font-bold text-white">Developer Login</span>
                  <span className="text-[10px] text-gray-400 group-hover:text-orange-200">System Level</span>
                </div>
              </Link>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Background Image with Overlay */}
      <div className="absolute inset-0 z-0">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/hero-bg.png" alt="Background" className="w-full h-full object-cover" />
        <div className="absolute inset-0 bg-black/40 backdrop-blur-[2px]"></div>
        <div className="absolute inset-0 bg-gradient-to-t from-[#0f0c29]/90 to-transparent"></div>
      </div>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8 }}
        className="relative z-10 w-full max-w-6xl grid md:grid-cols-2 gap-12 items-center"
      >
        {/* Left Side: Branding */}
        <div className="text-center md:text-left space-y-6">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-white/20 bg-white/10 backdrop-blur-md text-sm font-medium tracking-wide">
            <span className="w-2 h-2 rounded-full bg-cyan-400 animate-pulse"></span>
            <span>Nexus 2.0 Live</span>
          </div>

          <h1 className="text-5xl md:text-7xl font-bold font-heading tracking-tight leading-tight">
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-purple-400">JAMPS</span> <br />
            HUB
          </h1>

          <p className="text-lg text-gray-300 max-w-lg mx-auto md:mx-0 font-light leading-relaxed">
            The central nervous system for your digital operations. Manage products, submit requests, and secure specific artifacts in one unified workspace.
          </p>

          <div className="hidden md:flex items-center gap-8 pt-4">
            <div className="flex -space-x-4">
              {[1, 2, 3].map(i => (
                <div key={i} className="w-10 h-10 rounded-full border-2 border-white/10 bg-gradient-to-br from-gray-700 to-gray-900 flex items-center justify-center text-xs font-bold shadow-lg">
                  U{i}
                </div>
              ))}
            </div>
            <div className="text-sm text-gray-400">
              Trusted by <span className="text-white font-bold">JAMPS Ltd.</span> teams.
            </div>
          </div>
        </div>

        {/* Right Side: Glass Login Card */}
        <div className="w-full max-w-md mx-auto">
          <div className="relative group">
            <div className="absolute -inset-1 bg-gradient-to-r from-cyan-400 to-purple-600 rounded-2xl blur opacity-25 group-hover:opacity-50 transition duration-1000 group-hover:duration-200"></div>
            <div className="relative bg-black/30 backdrop-blur-xl border border-white/10 p-8 rounded-2xl shadow-2xl">
              <div className="mb-8 text-center">
                <h2 className="text-2xl font-bold font-heading tracking-wide mb-2">Access Portal</h2>
                <p className="text-gray-400 text-sm">Enter your credentials to proceed.</p>
              </div>

              <form onSubmit={handleLogin} className="space-y-5">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-gray-500 uppercase tracking-widest pl-1">Identity</label>
                  <input
                    type="text"
                    value={identity}
                    onChange={(e) => setIdentity(e.target.value)}
                    className="w-full px-4 py-3 bg-white/5 border border-white/10 rounded-lg focus:border-cyan-500 focus:bg-white/10 outline-none transition-all text-white placeholder-gray-600"
                    placeholder="Username or Email"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-bold text-gray-500 uppercase tracking-widest pl-1">Passkey</label>
                  <div className="relative">
                    <input
                      type={showPassword ? "text" : "password"}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="w-full px-4 py-3 bg-white/5 border border-white/10 rounded-lg focus:border-purple-500 focus:bg-white/10 outline-none transition-all text-white placeholder-gray-600 pr-10"
                      placeholder="••••••••"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-white transition-colors p-1"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <div className="flex justify-end">
                  <Link href="/forgot-password" className="text-xs text-purple-400 hover:text-purple-300 transition-colors">
                    Forgot Password?
                  </Link>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-4 bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-500 hover:to-purple-500 text-white rounded-lg font-bold transition-all shadow-lg shadow-purple-900/40 flex items-center justify-center gap-2 group/btn"
                >
                  {loading ? 'Authenticating...' : 'Initialize Session'}
                  <ArrowRight className="w-4 h-4 group-hover/btn:translate-x-1 transition-transform" />
                </button>
              </form>

              <div className="mt-8 pt-6 border-t border-white/5 text-center">
                <p className="text-gray-400 text-sm">
                  New operative?{' '}
                  <Link href="/signup" className="text-cyan-400 font-bold hover:text-cyan-300 transition-colors">
                    Register Credentials
                  </Link>
                </p>
              </div>
            </div>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
