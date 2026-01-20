'use client';

import { useState } from 'react';
import { Mail, Send } from 'lucide-react';

export default function RequestPage() {
    const [productName, setProductName] = useState('');
    const [description, setDescription] = useState('');
    const [status, setStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setStatus('loading');

        try {
            const res = await fetch('/api/requests', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ productName, description }),
            });

            if (!res.ok) throw new Error('Failed to submit request');

            setStatus('success');
            setProductName('');
            setDescription('');
        } catch (err) {
            setStatus('error');
        }
    };

    return (
        <div className="h-full flex items-center justify-center p-4">
            <div className="bg-white/80 backdrop-blur-md rounded-2xl p-8 max-w-md w-full shadow-lg">
                <div className="flex items-center gap-3 mb-6 text-purple-800">
                    <Mail className="w-6 h-6" />
                    <h2 className="text-2xl font-bold">Request Product</h2>
                </div>

                {status === 'success' ? (
                    <div className="text-center py-10 text-green-600 font-bold">
                        Request Sent Successfully!
                    </div>
                ) : (
                    <form onSubmit={handleSubmit} className="space-y-4">
                        <div>
                            <label className="block text-purple-700 font-semibold mb-2">Product Name</label>
                            <input
                                type="text"
                                value={productName}
                                onChange={(e) => setProductName(e.target.value)}
                                className="w-full px-4 py-3 rounded-xl border border-purple-200 outline-none focus:border-purple-500"
                                placeholder="Enter product name"
                            />
                        </div>
                        <div>
                            <label className="block text-purple-700 font-semibold mb-2">Message</label>
                            <textarea
                                value={description}
                                onChange={(e) => setDescription(e.target.value)}
                                rows={4}
                                className="w-full px-4 py-3 rounded-xl border border-purple-200 outline-none focus:border-purple-500 resize-none"
                                placeholder="Describe what you need..."
                            />
                        </div>
                        <button
                            type="submit"
                            disabled={status === 'loading'}
                            className="w-full py-3 bg-green-500 hover:bg-green-600 text-white rounded-xl font-bold transition-all flex items-center justify-center gap-2"
                        >
                            <Send className="w-5 h-5" />
                            {status === 'loading' ? 'Sending...' : 'Send Request'}
                        </button>
                    </form>
                )}
            </div>
        </div>
    );
}
