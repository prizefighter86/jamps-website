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
        <div className="max-w-2xl mx-auto">
            <div className="mb-8 border-b-2 border-dashed border-gray-300 pb-4">
                <h2 className="text-3xl font-bold text-purple-900 font-heading tracking-tight uppercase">Chapter 2: Request Form</h2>
                <p className="text-gray-500 font-body italic mt-2">Submit a requisition order for new tooling.</p>
            </div>

            <div className="relative bg-white p-8 md:p-12 shadow-sm border border-gray-200 rotate-1 mx-auto max-w-xl">
                {/* Paper Clip Visual */}
                <div className="absolute -top-4 left-8 w-4 h-12 border-2 border-gray-400 rounded-full z-10 bg-transparent opacity-80"></div>

                <div className="flex items-center gap-3 mb-8 text-purple-900 border-b-2 border-purple-900/10 pb-4">
                    <Mail className="w-6 h-6 opacity-60" />
                    <h3 className="text-xl font-bold font-heading uppercase tracking-wider">Requisition Slip</h3>
                </div>

                {status === 'success' ? (
                    <div className="text-center py-10 flex flex-col items-center">
                        <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mb-4 text-green-600">
                            <Send className="w-8 h-8" />
                        </div>
                        <h4 className="font-heading text-lg text-gray-800 uppercase tracking-wide">Request Filed</h4>
                        <p className="text-gray-500 font-body mt-2">Your application has been submitted to the archives.</p>
                        <button
                            onClick={() => setStatus('idle')}
                            className="mt-6 text-xs font-bold underline text-purple-900 uppercase tracking-widest hover:text-purple-700"
                        >
                            Submit Another
                        </button>
                    </div>
                ) : (
                    <form onSubmit={handleSubmit} className="space-y-6 font-body">
                        <div>
                            <label className="block text-gray-500 text-xs font-bold uppercase tracking-widest mb-1">Product Designation</label>
                            <input
                                type="text"
                                value={productName}
                                onChange={(e) => setProductName(e.target.value)}
                                className="w-full px-0 py-2 border-b-2 border-gray-200 focus:border-purple-600 outline-none bg-transparent transition-colors font-bold text-gray-800 placeholder-gray-300"
                                placeholder="E.g. Neural Link Interface"
                            />
                        </div>
                        <div>
                            <label className="block text-gray-500 text-xs font-bold uppercase tracking-widest mb-1">Detailed Specification</label>
                            <textarea
                                value={description}
                                onChange={(e) => setDescription(e.target.value)}
                                rows={4}
                                className="w-full px-4 py-3 bg-gray-50 rounded-sm border border-gray-200 outline-none focus:border-purple-500 resize-none text-sm text-gray-700 leading-relaxed custom-scrollbar"
                                placeholder="Describe the functional requirements..."
                            />
                        </div>

                        <div className="pt-4 flex items-center justify-end">
                            <button
                                type="submit"
                                disabled={status === 'loading'}
                                className="px-6 py-2 bg-purple-900 text-white font-heading font-bold text-xs uppercase tracking-widest hover:bg-purple-800 transition-colors shadow-lg shadow-purple-900/20 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
                            >
                                {status === 'loading' ? (
                                    <>Processing...</>
                                ) : (
                                    <>
                                        <div className="w-2 h-2 bg-green-400 rounded-full animate-pulse"></div>
                                        Stamp & Send
                                    </>
                                )}
                            </button>
                        </div>
                    </form>
                )}
            </div>
        </div>
    );
}
