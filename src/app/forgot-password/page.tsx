
'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, Mail } from 'lucide-react';

export default function ForgotPasswordPage() {
    const [email, setEmail] = useState('');
    const [status, setStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');
    const [message, setMessage] = useState('');

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setStatus('loading');
        setMessage('');

        try {
            const res = await fetch('/api/auth/forgot-password', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email }),
            });

            const data = await res.json();

            if (!res.ok) throw new Error(data.error || 'Request failed');

            setStatus('success');
            setMessage('Recovery signal transmitted. Check your secure inbox.');
        } catch (err: any) {
            setStatus('error');
            setMessage(err.message);
        }
    };

    return (
        <div className="min-h-screen bg-gradient-to-br from-gray-900 via-purple-900 to-black flex items-center justify-center p-4 font-body">
            <div className="w-full max-w-md bg-white/10 backdrop-blur-md border border-white/20 p-8 rounded-2xl shadow-2xl">
                <Link href="/" className="inline-flex items-center text-gray-400 hover:text-white transition-colors mb-6 text-sm">
                    <ArrowLeft className="w-4 h-4 mr-1" />
                    Return to Login
                </Link>

                <h1 className="text-2xl font-bold text-white font-heading mb-2">Account Recovery</h1>
                <p className="text-gray-400 text-sm mb-8">Enter your registered email to receive a password reset link.</p>

                {status === 'success' ? (
                    <div className="bg-green-500/10 border border-green-500/20 text-green-300 p-4 rounded-lg text-center animate-fadeIn">
                        <Mail className="w-8 h-8 mx-auto mb-2 opacity-80" />
                        <p>{message}</p>
                    </div>
                ) : (
                    <form onSubmit={handleSubmit} className="space-y-6">
                        <div>
                            <label className="block text-xs font-bold text-gray-400 uppercase tracking-widest mb-1">Email Address</label>
                            <input
                                type="email"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                className="w-full px-4 py-3 bg-black/40 border border-white/10 rounded-lg focus:border-purple-500 outline-none text-white placeholder-gray-600 transition-all"
                                placeholder="operative@jamps.ltd"
                                required
                            />
                        </div>

                        {status === 'error' && (
                            <div className="text-red-400 text-sm text-center">{message}</div>
                        )}

                        <button
                            type="submit"
                            disabled={status === 'loading'}
                            className="w-full py-3 bg-purple-600 hover:bg-purple-500 text-white font-bold rounded-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                            {status === 'loading' ? 'Transmitting...' : 'Send Recovery Link'}
                        </button>
                    </form>
                )}
            </div>
        </div>
    );
}
