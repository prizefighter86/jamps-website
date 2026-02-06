'use client';

import { useState, useEffect } from 'react';
import { Mail, Send, Package, Clock, CheckCircle2, ChevronRight } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

export default function RequestPage() {
    const [productName, setProductName] = useState('');
    const [description, setDescription] = useState('');
    const [status, setStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');
    const [requests, setRequests] = useState<any[]>([]);

    const fetchRequests = async () => {
        try {
            const res = await fetch('/api/requests');
            if (res.ok) {
                const data = await res.json();
                setRequests(data);
            }
        } catch (err) {
            console.error('Failed to fetch request history');
        }
    };

    useEffect(() => {
        fetchRequests();
    }, []);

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
            fetchRequests(); // Refresh list
        } catch (err) {
            setStatus('error');
        }
    };

    return (
        <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-3 gap-12 animate-in fade-in slide-in-from-bottom-4 duration-700">
            <div className="lg:col-span-2 space-y-8">
                <div className="border-b-2 border-dashed border-gray-300 pb-4">
                    <h2 className="text-3xl font-bold text-purple-900 font-heading tracking-tight uppercase">Chapter 2: Feature Request</h2>
                    <p className="text-gray-500 font-body italic mt-2">Let us know if you need a new tool or feature.</p>
                </div>

                <div className="relative bg-white p-8 md:p-12 shadow-sm border border-gray-200">
                    {/* Paper Clip Visual */}
                    <div className="absolute -top-4 left-8 w-4 h-12 border-2 border-gray-400 rounded-full z-10 bg-transparent opacity-80"></div>

                    <div className="flex items-center gap-3 mb-8 text-purple-900 border-b-2 border-purple-900/10 pb-4">
                        <Mail className="w-6 h-6 opacity-60" />
                        <h3 className="text-xl font-bold font-heading uppercase tracking-wider">Your Request</h3>
                    </div>

                    {status === 'success' ? (
                        <div className="text-center py-10 flex flex-col items-center">
                            <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mb-4 text-green-600">
                                <Send className="w-8 h-8" />
                            </div>
                            <h4 className="font-heading text-lg text-gray-800 uppercase tracking-wide">Request Filed</h4>
                            <p className="text-gray-500 font-body mt-2">Your request has been sent! We'll start looking at it soon.</p>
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
                                <label className="block text-gray-500 text-xs font-bold uppercase tracking-widest mb-1">Product Name</label>
                                <input
                                    type="text"
                                    value={productName}
                                    onChange={(e) => setProductName(e.target.value)}
                                    className="w-full px-0 py-2 border-b-2 border-gray-200 focus:border-purple-600 outline-none bg-transparent transition-colors font-black text-lg text-gray-800 placeholder-gray-300 caret-purple-900 font-mono"
                                    placeholder="E.g. Neural Link"
                                    required
                                />
                            </div>
                            <div>
                                <label className="block text-gray-500 text-xs font-bold uppercase tracking-widest mb-1">Detailed Specification</label>
                                <textarea
                                    value={description}
                                    onChange={(e) => setDescription(e.target.value)}
                                    rows={4}
                                    className="w-full px-4 py-3 bg-gray-50 rounded-sm border border-gray-200 outline-none focus:border-purple-500 resize-none text-base text-gray-700 leading-relaxed custom-scrollbar caret-purple-900 font-medium font-mono"
                                    placeholder="Describe the functional requirements..."
                                    required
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

            {/* Sidebar Status Tracker */}
            <div className="space-y-6">
                <div className="bg-purple-900 p-6 rounded-3xl text-white shadow-xl shadow-purple-100 relative overflow-hidden">
                    <div className="relative z-10">
                        <Package className="w-8 h-8 mb-4 opacity-50" />
                        <h3 className="text-xl font-bold font-heading uppercase tracking-tight">Active Requisitions</h3>
                        <p className="text-xs text-purple-100 opacity-70 mt-1">Real-time status updates from JAMPS Engineering.</p>
                    </div>
                    <div className="absolute top-0 right-0 p-8 opacity-10">
                        <ChevronRight size={100} />
                    </div>
                </div>

                <div className="space-y-4 max-h-[600px] overflow-y-auto pr-2 custom-scrollbar">
                    <AnimatePresence>
                        {requests.length === 0 ? (
                            <div className="bg-white border-2 border-dashed border-gray-100 p-8 rounded-3xl text-center">
                                <p className="text-gray-400 text-xs font-bold uppercase tracking-widest">No history detected</p>
                            </div>
                        ) : (
                            requests.map((req, i) => (
                                <motion.div
                                    key={req.id}
                                    initial={{ opacity: 0, x: 20 }}
                                    animate={{ opacity: 1, x: 0 }}
                                    transition={{ delay: i * 0.1 }}
                                    className="bg-white p-5 rounded-3xl border border-gray-100 shadow-sm hover:shadow-md transition-shadow"
                                >
                                    <div className="flex justify-between items-start mb-3">
                                        <h4 className="font-bold text-gray-900 text-sm line-clamp-1">{req.productName}</h4>
                                        <div className={`px-2 py-0.5 rounded text-[8px] font-black uppercase tracking-widest ${req.status === 'done' ? 'bg-green-100 text-green-700' :
                                            req.status === 'underdevelopment' ? 'bg-blue-100 text-blue-700' :
                                                'bg-gray-100 text-gray-500'
                                            }`}>
                                            {req.status}
                                        </div>
                                    </div>

                                    <div className="space-y-3">
                                        <div className={`p-3 rounded-2xl text-[10px] leading-relaxed ${req.status === 'done' ? 'bg-green-50 text-green-800 border border-green-100' :
                                            req.status === 'underdevelopment' ? 'bg-blue-50 text-blue-800 border border-blue-100' :
                                                'bg-gray-50 text-gray-600 border border-gray-100'
                                            }`}>
                                            {req.status === 'pending' && <p>Requisition logged into the central archive. Awaiting administrative review.</p>}
                                            {req.status === 'received' && <p className="font-bold flex items-center gap-2 text-gray-700"><Package className="w-3 h-3" /> Requisition acknowledged by administration.</p>}
                                            {req.status === 'underdevelopment' && <p className="font-bold flex items-center gap-2"><Clock className="w-3 h-3" /> Technical specifications under active development.</p>}
                                            {req.status === 'done' && <p className="font-bold flex items-center gap-2"><CheckCircle2 className="w-3 h-3" /> FULFILLED: Requisition processed and completed.</p>}
                                        </div>
                                        <div className="text-[9px] text-gray-400 font-bold uppercase tracking-widest text-right">
                                            {new Date(req.createdAt).toLocaleDateString()}
                                        </div>
                                    </div>
                                </motion.div>
                            ))
                        )}
                    </AnimatePresence>
                </div>
            </div>
        </div>
    );
}
