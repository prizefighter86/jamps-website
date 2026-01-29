
'use client';

import { useState, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Lock, ArrowRight } from 'lucide-react';

function ResetPasswordForm() {
    const router = useRouter();
    const searchParams = useSearchParams();
    const token = searchParams.get('token');

    const [password, setPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [status, setStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');
    const [message, setMessage] = useState('');

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();

        if (password !== confirmPassword) {
            setStatus('error');
            setMessage("Passwords do not match");
            return;
        }

        if (!token) {
            setStatus('error');
            setMessage("Invalid or missing token");
            return;
        }

        setStatus('loading');
        setMessage('');

        try {
            const res = await fetch('/api/auth/reset-password', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ token, password }),
            });

            const data = await res.json();

            if (!res.ok) throw new Error(data.error || 'Reset failed');

            setStatus('success');
            setMessage('Credentials successfully updated. Redirecting to portal...');
            setTimeout(() => router.push('/'), 2000);
        } catch (err: any) {
            setStatus('error');
            setMessage(err.message);
        }
    };

    if (!token) {
        return (
            <div className="text-center text-red-400">
                <p>Error: Missing reset token.</p>
                <p className="text-sm text-gray-400 mt-2">Please return to the recovery email and try the link again.</p>
            </div>
        );
    }

    return (
        <>
            <h1 className="text-2xl font-bold text-white font-heading mb-2">Set New Credentials</h1>
            <p className="text-gray-400 text-sm mb-8">Establish a new secure passkey for your account.</p>

            {status === 'success' ? (
                <div className="bg-green-500/10 border border-green-500/20 text-green-300 p-4 rounded-lg text-center animate-fadeIn">
                    <Lock className="w-8 h-8 mx-auto mb-2 opacity-80" />
                    <p>{message}</p>
                </div>
            ) : (
                <form onSubmit={handleSubmit} className="space-y-6">
                    <div>
                        <label className="block text-xs font-bold text-gray-400 uppercase tracking-widest mb-1">New Password</label>
                        <input
                            type="password"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            className="w-full px-4 py-3 bg-black/40 border border-white/10 rounded-lg focus:border-purple-500 outline-none text-white placeholder-gray-600 transition-all font-mono"
                            placeholder="••••••••"
                            required
                            minLength={6}
                        />
                    </div>
                    <div>
                        <label className="block text-xs font-bold text-gray-400 uppercase tracking-widest mb-1">Confirm Password</label>
                        <input
                            type="password"
                            value={confirmPassword}
                            onChange={(e) => setConfirmPassword(e.target.value)}
                            className="w-full px-4 py-3 bg-black/40 border border-white/10 rounded-lg focus:border-purple-500 outline-none text-white placeholder-gray-600 transition-all font-mono"
                            placeholder="••••••••"
                            required
                        />
                    </div>

                    {status === 'error' && (
                        <div className="text-red-400 text-sm text-center">{message}</div>
                    )}

                    <button
                        type="submit"
                        disabled={status === 'loading'}
                        className="w-full py-3 bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-500 hover:to-pink-500 text-white font-bold rounded-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                    >
                        {status === 'loading' ? 'Encrypting...' : 'Update Credentials'}
                        <ArrowRight className="w-4 h-4" />
                    </button>
                </form>
            )}
        </>
    );
}

export default function ResetPasswordPage() {
    return (
        <div className="min-h-screen bg-gradient-to-br from-gray-900 via-purple-900 to-black flex items-center justify-center p-4 font-body">
            <div className="w-full max-w-md bg-white/10 backdrop-blur-md border border-white/20 p-8 rounded-2xl shadow-2xl">
                <Suspense fallback={<div className="text-white text-center">Loading interface...</div>}>
                    <ResetPasswordForm />
                </Suspense>
            </div>
        </div>
    );
}
