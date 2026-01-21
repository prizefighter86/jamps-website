'use client';

import { useState } from 'react';
import { signIn } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Folder, ArrowRight } from 'lucide-react';
import { motion } from 'framer-motion';

export default function Home() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    const res = await signIn('credentials', {
      email,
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
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full px-4 py-3 bg-white/5 border border-white/10 rounded-lg focus:border-cyan-500 focus:bg-white/10 outline-none transition-all text-white placeholder-gray-600"
                    placeholder="admin@jamps.ltd"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-bold text-gray-500 uppercase tracking-widest pl-1">Passkey</label>
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full px-4 py-3 bg-white/5 border border-white/10 rounded-lg focus:border-purple-500 focus:bg-white/10 outline-none transition-all text-white placeholder-gray-600"
                    placeholder="••••••••"
                  />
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
