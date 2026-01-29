'use client';

import { useState, useEffect } from 'react';
import { AlertTriangle, Send, MessageSquare, CheckCircle2 } from 'lucide-react';
import { motion } from 'framer-motion';

export default function GrievancePage() {
    const [subject, setSubject] = useState('');
    const [message, setMessage] = useState('');
    const [urgency, setUrgency] = useState('NORMAL');
    const [status, setStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');
    const [history, setHistory] = useState<any[]>([]);

    const fetchHistory = async () => {
        try {
            const res = await fetch('/api/dashboard/grievances');
            if (res.ok) {
                const data = await res.json();
                setHistory(data);
            }
        } catch (err) {
            console.error('History fetch failed');
        }
    };

    useEffect(() => {
        fetchHistory();
    }, []);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setStatus('loading');

        try {
            const res = await fetch('/api/dashboard/grievances', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ subject, message, urgency }),
            });

            if (!res.ok) throw new Error('Failed to submit grievance');

            setStatus('success');
            setSubject('');
            setMessage('');
            fetchHistory(); // Refresh history
        } catch (err) {
            setStatus('error');
        }
    };

    return (
        <div className="max-w-4xl mx-auto space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
            <header className="flex justify-between items-center border-b border-gray-100 pb-6">
                <div>
                    <h1 className="text-4xl font-bold font-heading tracking-tight text-gray-900 mb-2 uppercase">Grievance Terminal</h1>
                    <p className="text-gray-500 text-sm">Official channel for reporting security concerns or operative disputes.</p>
                </div>
                <div className="px-4 py-2 bg-red-50 text-red-600 rounded-full text-[10px] font-black uppercase tracking-widest border border-red-100 flex items-center gap-2">
                    <AlertTriangle className="w-3 h-3" /> Secure Line Active
                </div>
            </header>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                <div className="md:col-span-1 space-y-6">
                    <div className="bg-white p-6 rounded-3xl border border-gray-100 shadow-sm">
                        <h3 className="font-black text-xs uppercase tracking-widest text-gray-400 mb-4">Protocol Notice</h3>
                        <p className="text-sm text-gray-600 leading-relaxed italic">
                            "All grievances are forensically recorded in the security ledger. False reports or unauthorized access attempts will be flagged for immediate review."
                        </p>
                    </div>
                    <div className="bg-red-600 p-6 rounded-3xl text-white shadow-xl shadow-red-100">
                        <MessageSquare className="w-8 h-8 mb-4 opacity-50" />
                        <h4 className="font-bold text-lg mb-1">Direct Review</h4>
                        <p className="text-xs text-red-100 leading-relaxed opacity-80">
                            Your message will be transmitted directly to the JAMPS Administration Hub for urgent assessment.
                        </p>
                    </div>
                </div>

                <div className="md:col-span-2">
                    <div className="bg-white p-8 md:p-10 rounded-[2.5rem] border border-gray-100 shadow-sm relative overflow-hidden">
                        <div className="absolute top-0 right-0 p-8 opacity-5">
                            <MessageSquare size={120} />
                        </div>

                        {status === 'success' ? (
                            <motion.div
                                initial={{ opacity: 0, scale: 0.9 }}
                                animate={{ opacity: 1, scale: 1 }}
                                className="text-center py-12 flex flex-col items-center"
                            >
                                <div className="w-20 h-20 bg-green-50 rounded-full flex items-center justify-center mb-6 text-green-500 shadow-lg shadow-green-100">
                                    <Send className="w-10 h-10" />
                                </div>
                                <h4 className="font-heading text-2xl text-gray-900 uppercase tracking-tighter font-black">Transmission Logged</h4>
                                <p className="text-gray-500 font-body mt-3 max-w-xs mx-auto">Your grievance has been forensically stamped and pushed to the security ledger.</p>
                                <button
                                    onClick={() => setStatus('idle')}
                                    className="mt-8 px-8 py-3 bg-gray-900 text-white rounded-full text-xs font-bold uppercase tracking-widest hover:bg-black transition-all shadow-lg"
                                >
                                    Log Another
                                </button>
                            </motion.div>
                        ) : (
                            <form onSubmit={handleSubmit} className="space-y-6 relative z-10">
                                <div className="space-y-4">
                                    <div>
                                        <label className="block text-gray-400 text-[10px] font-black uppercase tracking-[0.2em] mb-2 pl-1">Urgency Level</label>
                                        <div className="flex gap-2">
                                            {['NORMAL', 'URGENT', 'CRITICAL'].map(level => (
                                                <button
                                                    key={level}
                                                    type="button"
                                                    onClick={() => setUrgency(level)}
                                                    className={`flex-1 py-3 rounded-xl text-[10px] font-black transition-all border-2 ${urgency === level
                                                        ? 'bg-red-500 border-red-500 text-white shadow-lg shadow-red-100'
                                                        : 'bg-white border-gray-100 text-gray-400 hover:border-gray-200'
                                                        }`}
                                                >
                                                    {level}
                                                </button>
                                            ))}
                                        </div>
                                    </div>

                                    <div>
                                        <label className="block text-gray-400 text-[10px] font-black uppercase tracking-[0.2em] mb-2 pl-1">Subject Header</label>
                                        <input
                                            type="text"
                                            value={subject}
                                            onChange={(e) => setSubject(e.target.value)}
                                            className="w-full px-5 py-4 bg-gray-50 border border-gray-100 rounded-2xl focus:outline-none focus:border-red-500 focus:bg-white transition-all font-bold text-gray-900"
                                            placeholder="Nature of the grievance..."
                                            required
                                        />
                                    </div>

                                    <div>
                                        <label className="block text-gray-400 text-[10px] font-black uppercase tracking-[0.2em] mb-2 pl-1">Detailed Message</label>
                                        <textarea
                                            value={message}
                                            onChange={(e) => setMessage(e.target.value)}
                                            rows={6}
                                            className="w-full px-5 py-4 bg-gray-50 border border-gray-100 rounded-2xl focus:outline-none focus:border-red-500 focus:bg-white transition-all text-gray-700 leading-relaxed resize-none font-medium"
                                            placeholder="Provide a comprehensive breakdown of the incident..."
                                            required
                                        />
                                    </div>
                                </div>

                                <div className="pt-4">
                                    <button
                                        type="submit"
                                        disabled={status === 'loading'}
                                        className="w-full py-5 bg-red-600 hover:bg-red-700 text-white rounded-2xl font-black text-xs uppercase tracking-[0.3em] transition-all shadow-xl shadow-red-100 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-3 active:scale-[0.98]"
                                        id="submit-grievance"
                                    >
                                        {status === 'loading' ? (
                                            <>Encrypting Transmission...</>
                                        ) : (
                                            <>Transmit to Administration</>
                                        )}
                                    </button>
                                </div>
                            </form>
                        )}
                    </div>
                </div>
            </div>

            {/* Status Ledger */}
            <div className="space-y-4">
                <h3 className="font-black text-xs uppercase tracking-widest text-gray-400 pl-1">Forensic Status Ledger</h3>
                <div className="grid grid-cols-1 gap-4">
                    {history.length === 0 ? (
                        <div className="bg-white/50 border border-dashed border-gray-200 p-8 rounded-[2rem] text-center">
                            <p className="text-gray-400 text-sm font-medium">No previous transmissions detected on this account.</p>
                        </div>
                    ) : (
                        history.map((item, i) => (
                            <motion.div
                                key={item.id}
                                initial={{ opacity: 0, x: -20 }}
                                animate={{ opacity: 1, x: 0 }}
                                transition={{ delay: i * 0.1 }}
                                className={`bg-white p-6 rounded-3xl border ${item.status === 'resolved' ? 'border-green-100 shadow-sm' : 'border-gray-50 shadow-sm'} group relative overflow-hidden`}
                            >
                                <div className="flex justify-between items-start mb-2">
                                    <div className="flex items-center gap-3">
                                        <h4 className="font-bold text-gray-900">{item.subject}</h4>
                                        <span className={`px-2 py-0.5 rounded text-[8px] font-black uppercase tracking-widest ${item.urgency === 'URGENT' || item.urgency === 'CRITICAL' ? 'bg-red-500 text-white' : 'bg-gray-100 text-gray-400'}`}>
                                            {item.urgency}
                                        </span>
                                        <span className={`px-2 py-0.5 rounded text-[8px] font-black uppercase tracking-widest ${item.status === 'resolved' ? 'bg-green-500 text-white' :
                                                item.status === 'in-progress' ? 'bg-blue-500 text-white' :
                                                    'bg-amber-500 text-white'
                                            }`}>
                                            {item.status || 'pending'}
                                        </span>
                                    </div>
                                    <span className="text-[10px] text-gray-400 font-bold">{new Date(item.createdAt).toLocaleDateString()}</span>
                                </div>
                                <p className="text-xs text-gray-500 line-clamp-2 pr-12">{item.message}</p>

                                {item.status === 'resolved' && (
                                    <div className="mt-4 pt-4 border-t border-green-50 flex items-center gap-3 text-green-600 bg-green-50/50 -mx-6 -mb-6 p-6">
                                        <CheckCircle2 className="w-5 h-5 flex-shrink-0" />
                                        <div>
                                            <p className="font-black text-[10px] uppercase tracking-widest leading-none mb-1">Response Acknowledged</p>
                                            <p className="text-sm font-bold">Your grievances have been taken into account. Forensic resolution confirmed.</p>
                                        </div>
                                    </div>
                                )}
                            </motion.div>
                        ))
                    )}
                </div>
            </div>
        </div>
    );
}
