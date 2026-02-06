'use client';

import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Code, User, Calendar, FileText, ChevronRight, MessageSquare, ShieldCheck, Search, RefreshCw } from 'lucide-react';

interface CodeReview {
    id: string;
    repoName: string;
    reviewer: string;
    reviewerName?: string;
    reviewerEmail?: string;
    recipient: string;
    reviewText: string;
    markedFiles: string;
    createdAt: string;
}

export default function ModuleReviewPage() {
    const [reviews, setReviews] = useState<CodeReview[]>([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');

    const fetchReviews = async () => {
        setLoading(true);
        try {
            const response = await fetch('/api/dashboard/reviews');
            if (response.ok) {
                const data = await response.json();
                setReviews(data);
            }
        } catch (error) {
            console.error('Failed to fetch reviews:', error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchReviews();
        // Set up polling for real-time updates (every 10s for this specific feed)
        const interval = setInterval(fetchReviews, 10000);
        return () => clearInterval(interval);
    }, []);

    const filteredReviews = reviews.filter(r =>
        r.repoName.toLowerCase().includes(searchTerm.toLowerCase()) ||
        r.reviewer.toLowerCase().includes(searchTerm.toLowerCase()) ||
        r.reviewText.toLowerCase().includes(searchTerm.toLowerCase())
    );

    return (
        <div className="max-w-5xl mx-auto space-y-8 animate-in fade-in duration-700">
            <header className="flex justify-between items-center">
                <div>
                    <h1 className="text-4xl font-bold font-heading tracking-tight text-gray-900 mb-2">Developer Feedback</h1>
                    <p className="text-gray-500 text-sm">See technical reviews and suggestions from our developers on the tools you've shared.</p>
                </div>
                <div className="flex items-center gap-4">
                    <div className="relative">
                        <Search className="w-4 h-4 absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
                        <input
                            type="text"
                            placeholder="Search reviews..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="pl-11 pr-4 py-2 bg-white border border-gray-100 rounded-xl w-64 focus:outline-none focus:border-orange-500 transition-all text-sm shadow-sm"
                        />
                    </div>
                    <button
                        onClick={fetchReviews}
                        className="p-2.5 bg-white border border-gray-100 text-gray-400 hover:text-orange-600 rounded-xl transition-all shadow-sm active:scale-95"
                    >
                        <RefreshCw className={`w-5 h-5 ${loading ? 'animate-spin' : ''}`} />
                    </button>
                </div>
            </header>

            <div className="grid grid-cols-1 gap-6">
                {loading && reviews.length === 0 ? (
                    <div className="h-64 bg-white/40 rounded-3xl border border-dashed border-gray-200 flex flex-col items-center justify-center gap-4">
                        <RefreshCw className="w-8 h-8 text-orange-500 animate-spin" />
                        <p className="text-sm font-bold text-gray-400 uppercase tracking-widest">Awaiting Developer Assessments...</p>
                    </div>
                ) : filteredReviews.length === 0 ? (
                    <div className="h-96 bg-white/40 rounded-3xl border border-dashed border-gray-200 flex flex-col items-center justify-center text-center p-8">
                        <div className="w-20 h-20 bg-orange-50 rounded-3xl flex items-center justify-center mb-6">
                            <Code className="w-10 h-10 text-orange-500" />
                        </div>
                        <h3 className="text-xl font-bold text-gray-900 mb-2">No Reviews Detected</h3>
                        <p className="text-gray-500 max-w-sm">When our developers perform a code audit or review on your tools, their detailed feedback will appear here.</p>
                    </div>
                ) : (
                    <AnimatePresence mode="popLayout">
                        {filteredReviews.map((review, idx) => (
                            <motion.div
                                key={review.id}
                                layout
                                initial={{ opacity: 0, x: -20 }}
                                animate={{ opacity: 1, x: 0 }}
                                exit={{ opacity: 0, scale: 0.95 }}
                                className="group relative bg-white border border-gray-100 rounded-[2rem] p-8 shadow-sm hover:shadow-xl hover:shadow-orange-900/5 transition-all"
                            >
                                <div className="absolute top-0 right-0 p-6 opacity-0 group-hover:opacity-100 transition-opacity">
                                    <ShieldCheck className="w-8 h-8 text-green-500/20" />
                                </div>

                                <div className="flex flex-col md:flex-row gap-8">
                                    {/* Sidebar Info */}
                                    <div className="md:w-64 space-y-4 shrink-0">
                                        <div className="flex items-center gap-3">
                                            <div className="w-10 h-10 bg-orange-600 rounded-xl flex items-center justify-center shadow-lg shadow-orange-100">
                                                <Code className="w-5 h-5 text-white" />
                                            </div>
                                            <div>
                                                <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest leading-none mb-1">Tool Name</p>
                                                <p className="font-bold text-gray-900">{review.repoName}</p>
                                            </div>
                                        </div>

                                        <div className="space-y-3 pt-4 border-t border-gray-50">
                                            <div className="flex items-start gap-2">
                                                <User className="w-3.5 h-3.5 text-orange-500 mt-1" />
                                                <div className="min-w-0">
                                                    <p className="text-[10px] font-black text-orange-600 uppercase tracking-[0.2em] mb-0.5 italic">Reviewer: {review.reviewerName || 'System'}</p>
                                                    <p className="text-[10px] font-medium text-gray-500 truncate">{review.reviewerEmail || review.reviewer}</p>
                                                </div>
                                            </div>
                                            <div className="flex items-center gap-2">
                                                <Calendar className="w-3.5 h-3.5 text-gray-400" />
                                                <span className="text-[11px] font-medium text-gray-500">{new Date(review.createdAt).toLocaleString()}</span>
                                            </div>
                                        </div>
                                    </div>

                                    {/* Review content */}
                                    <div className="flex-1 space-y-6">
                                        <div className="relative">
                                            <MessageSquare className="absolute -left-2 -top-2 w-8 h-8 text-orange-500/5" />
                                            <p className="text-gray-700 leading-relaxed font-body italic text-lg quote-marks">
                                                "{review.reviewText}"
                                            </p>
                                        </div>

                                        {review.markedFiles && JSON.parse(review.markedFiles).length > 0 && (
                                            <div className="space-y-3">
                                                <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Developer's Improvement Plan</p>
                                                <div className="flex flex-wrap gap-2">
                                                    {JSON.parse(review.markedFiles).map((file: string, fIdx: number) => (
                                                        <span key={fIdx} className="px-3 py-1 bg-red-50 text-red-600 rounded-lg text-[10px] font-mono font-bold border border-red-100 flex items-center gap-2">
                                                            <FileText className="w-3 h-3" /> {file}
                                                        </span>
                                                    ))}
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                </div>

                                <div className="mt-8 pt-6 border-t border-gray-50 flex items-center justify-between">
                                    <div className="flex items-center gap-2">
                                        <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse"></div>
                                        <span className="text-[10px] font-black text-gray-400 uppercase tracking-tight">Review Verified</span>
                                    </div>
                                    <button className="flex items-center gap-2 text-[10px] font-black uppercase text-orange-600 hover:gap-3 transition-all">
                                        Accept Suggestions <ChevronRight size={14} />
                                    </button>
                                </div>
                            </motion.div>
                        ))}
                    </AnimatePresence>
                )}
            </div>

            <style jsx>{`
                .quote-marks::before {
                    content: '“';
                    position: absolute;
                    left: -20px;
                    top: -10px;
                    font-size: 60px;
                    opacity: 0.1;
                    font-family: serif;
                    color: #ea580c;
                }
            `}</style>
        </div>
    );
}
