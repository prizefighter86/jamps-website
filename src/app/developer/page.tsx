'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { Shield, ArrowLeft, Key } from 'lucide-react';
import Link from 'next/link';

export default function DeveloperLogin() {
    const router = useRouter();
    const [username, setUsername] = useState('');
    const [name, setName] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);

    const handleLogin = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        setError('');

        if (!password.startsWith('#')) {
            setError('Secret key must begin with a hashtag (#)');
            setLoading(false);
            return;
        }

        try {
            const res = await fetch('/api/developer/login', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ username, name, password }),
            });

            const data = await res.json();

            if (!res.ok) {
                throw new Error(data.error || 'Authentication failed');
            }

            // Success - Store identity for subsequent actions
            sessionStorage.setItem('jamps_developer', JSON.stringify(data.developer));
            router.push('/developer/dashboard');
        } catch (err: any) {
            setError(err.message);
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen bg-white text-gray-900 font-body flex flex-col items-center justify-center p-6 selection:bg-orange-200 relative">

            {/* Light Background with Subtle Pattern */}
            <div className="absolute inset-0 z-0 opacity-[0.03] pointer-events-none">
                <div className="absolute inset-0" style={{ backgroundImage: 'radial-gradient(#000 1px, transparent 1px)', backgroundSize: '40px 40px' }}></div>
            </div>

            <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.5 }}
                className="relative z-10 w-full max-w-md"
            >
                <div className="mb-8 flex items-center justify-between">
                    <Link href="/" className="flex items-center gap-2 text-gray-500 hover:text-orange-600 transition-colors font-medium">
                        <ArrowLeft className="w-4 h-4" />
                        <span>Return to User Portal</span>
                    </Link>
                    <div className="px-3 py-1 bg-orange-100 text-orange-700 rounded-full text-xs font-bold tracking-widest uppercase">
                        Dev Mode
                    </div>
                </div>

                <div className="bg-white border-2 border-gray-100 p-8 rounded-3xl shadow-[0_20px_50px_rgba(0,0,0,0.05)] relative overflow-hidden">
                    {/* Decorative Accent */}
                    <div className="absolute top-0 right-0 w-32 h-32 bg-orange-50 rounded-full -mr-16 -mt-16 blur-3xl opacity-50"></div>

                    <div className="mb-10 text-center">
                        <div className="w-16 h-16 bg-orange-600 rounded-2xl flex items-center justify-center mx-auto mb-6 shadow-lg shadow-orange-200">
                            <Shield className="w-8 h-8 text-white" />
                        </div>
                        <h1 className="text-3xl font-bold font-heading tracking-tight mb-2 text-gray-900">Developer Nexus</h1>
                        <p className="text-gray-500 text-sm">Elevated access for system maintenance & repository management.</p>
                    </div>

                    <form onSubmit={handleLogin} className="space-y-6">
                        <div className="space-y-2">
                            <label className="text-xs font-black text-gray-400 uppercase tracking-[0.2em] pl-1 flex items-center gap-2">
                                Username
                            </label>
                            <input
                                type="text"
                                value={username}
                                onChange={(e) => setUsername(e.target.value)}
                                className="w-full px-6 py-4 bg-gray-50 border-2 border-gray-100 rounded-2xl focus:border-orange-500 focus:bg-white outline-none transition-all text-gray-900"
                                placeholder="jamps_operative"
                                required
                            />
                        </div>

                        <div className="space-y-2">
                            <label className="text-xs font-black text-gray-400 uppercase tracking-[0.2em] pl-1 flex items-center gap-2">
                                Full Name
                            </label>
                            <input
                                type="text"
                                value={name}
                                onChange={(e) => setName(e.target.value)}
                                className="w-full px-6 py-4 bg-gray-50 border-2 border-gray-100 rounded-2xl focus:border-orange-500 focus:bg-white outline-none transition-all text-gray-900"
                                placeholder="Sarah PS"
                                required
                            />
                        </div>

                        <div className="space-y-2">
                            <label className="text-xs font-black text-gray-400 uppercase tracking-[0.2em] pl-1 flex items-center gap-2">
                                <Key className="w-3 h-3 text-orange-500" />
                                Developer Secret
                            </label>
                            <div className="relative group">
                                <input
                                    type="password"
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    className="w-full px-6 py-4 bg-gray-50 border-2 border-gray-100 rounded-2xl focus:border-orange-500 focus:bg-white outline-none transition-all text-gray-900 placeholder-gray-300 font-mono tracking-widest"
                                    placeholder="#•••••••"
                                    required
                                />
                            </div>
                            {error && (
                                <motion.p
                                    initial={{ opacity: 0, y: -10 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    className="text-red-500 text-xs font-medium pl-1"
                                >
                                    {error}
                                </motion.p>
                            )}
                        </div>

                        <button
                            type="submit"
                            disabled={loading}
                            className="w-full py-4 bg-orange-600 hover:bg-orange-700 text-white rounded-2xl font-bold transition-all shadow-xl shadow-orange-200 flex items-center justify-center gap-3 group active:scale-[0.98]"
                        >
                            {loading ? (
                                <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                            ) : (
                                <>
                                    <span>Unlock Dev Hub</span>
                                    <motion.div
                                        animate={{ x: [0, 4, 0] }}
                                        transition={{ repeat: Infinity, duration: 1.5 }}
                                    >
                                        <ArrowLeft className="w-4 h-4 rotate-180" />
                                    </motion.div>
                                </>
                            )}
                        </button>
                    </form>

                    <div className="mt-10 pt-8 border-t border-gray-100 text-center">
                        <div className="inline-flex items-center gap-2 px-4 py-2 bg-gray-50 rounded-xl">
                            <div className="w-2 h-2 rounded-full bg-orange-400"></div>
                            <p className="text-gray-400 text-[10px] font-bold uppercase tracking-widest">
                                System Status: All Systems Operational
                            </p>
                        </div>
                    </div>
                </div>

                <p className="mt-8 text-center text-gray-400 text-xs">
                    Unauthorized access is logged and reported. <br />
                    JAMPS Distributed Ledger Technology &copy; 2026
                </p>
            </motion.div>
        </div>
    );
}
