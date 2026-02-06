'use client';

import { motion, useScroll, useTransform, useSpring, AnimatePresence } from 'framer-motion';
import { Terminal, ArrowLeft, Shield, Award, Sparkles, BookOpen, User } from 'lucide-react';
import Link from 'next/link';
import { useRef, useState, useEffect } from 'react';

export default function JampsLtdPage() {
    const containerRef = useRef<HTMLDivElement>(null);
    const { scrollYProgress } = useScroll({
        target: containerRef,
        offset: ["start start", "end end"]
    });

    const springScroll = useSpring(scrollYProgress, { stiffness: 100, damping: 30, restDelta: 0.001 });

    // Parallax Transforms
    const bgY = useTransform(springScroll, [0, 1], ["0%", "20%"]);
    const bgScale = useTransform(springScroll, [0, 1], [1, 1.1]);
    const opacityHero = useTransform(springScroll, [0, 0.2], [1, 0]);
    const yHero = useTransform(springScroll, [0, 0.2], [0, -100]);

    const [mousePos, setMousePos] = useState({ x: 0, y: 0 });

    useEffect(() => {
        const handleMouseMove = (e: MouseEvent) => {
            setMousePos({ x: e.clientX, y: e.clientY });
        };
        window.addEventListener('mousemove', handleMouseMove);
        return () => window.removeEventListener('mousemove', handleMouseMove);
    }, []);

    return (
        <div ref={containerRef} className="min-h-[300vh] bg-black text-white font-body selection:bg-orange-600/30 relative">

            {/* Custom Cursor Glow */}
            <motion.div
                className="fixed top-0 left-0 w-[500px] h-[500px] rounded-full bg-orange-600/10 blur-[120px] pointer-events-none z-50 mix-blend-screen"
                animate={{
                    x: mousePos.x - 250,
                    y: mousePos.y - 250,
                }}
                transition={{ type: 'spring', damping: 30, stiffness: 200, mass: 0.5 }}
            />

            {/* Background Layers */}
            <div className="fixed inset-0 z-0 overflow-hidden">
                <motion.div
                    style={{ y: bgY, scale: bgScale }}
                    className="absolute inset-0 w-full h-full"
                >
                    <img
                        src="/jamps-hero-bg.jpg"
                        alt="JAMPS Future"
                        className="w-full h-full object-cover opacity-60 mix-blend-screen"
                    />
                    <div className="absolute inset-0 bg-gradient-to-b from-black via-transparent to-black"></div>
                </motion.div>

                {/* Floating Particles / Grid */}
                <div className="absolute inset-0 bg-[url('https://grainy-gradients.vercel.app/noise.svg')] opacity-20 mix-blend-overlay"></div>
                <div className="absolute inset-0" style={{ backgroundImage: 'linear-gradient(rgba(255,255,255,0.05) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.05) 1px, transparent 1px)', backgroundSize: '50px 50px' }}></div>
            </div>

            {/* Hero Section */}
            <section className="relative h-screen flex flex-col items-center justify-center p-6 z-10">
                <motion.div
                    style={{ opacity: opacityHero, y: yHero }}
                    className="text-center space-y-12 max-w-4xl"
                >
                    <motion.div
                        initial={{ rotateY: 90, opacity: 0 }}
                        animate={{ rotateY: 0, opacity: 1 }}
                        transition={{ duration: 1.2, ease: "circOut" }}
                        className="relative"
                    >
                        <div className="absolute -inset-8 bg-orange-600/20 blur-3xl rounded-full animate-pulse"></div>
                        <h1 className="text-8xl md:text-[12rem] font-black tracking-tighter leading-none italic">
                            <span className="text-transparent bg-clip-text bg-gradient-to-b from-white via-white to-gray-800">JAMPS</span>
                            <br />
                            <span className="text-orange-600 drop-shadow-[0_0_30px_rgba(234,88,12,0.5)]">LTD</span>
                        </h1>
                    </motion.div>

                    <motion.div
                        initial={{ y: 50, opacity: 0 }}
                        animate={{ y: 0, opacity: 1 }}
                        transition={{ delay: 0.5, duration: 0.8 }}
                        className="flex flex-col items-center gap-6"
                    >
                        <p className="text-orange-500 font-black tracking-[0.8em] uppercase text-sm animate-pulse">
                            Nexus Core Evolution v2.0
                        </p>
                        <div className="h-0.5 w-64 bg-gradient-to-r from-transparent via-orange-600 to-transparent"></div>
                    </motion.div>

                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        transition={{ delay: 1, duration: 1 }}
                        className="flex items-center justify-center gap-12 pt-12"
                    >
                        <ScrollIndicator label="Scroll for CEO Vision" />
                    </motion.div>
                </motion.div>
            </section>

            {/* CEO Section */}
            <section className="relative py-32 px-6 z-10 flex items-center justify-center">
                <div className="max-w-5xl w-full grid md:grid-cols-2 gap-20 items-center">
                    <motion.div
                        initial={{ x: -100, opacity: 0 }}
                        whileInView={{ x: 0, opacity: 1 }}
                        viewport={{ once: true, margin: "-100px" }}
                        className="space-y-8"
                    >
                        <div className="inline-flex items-center gap-3 px-4 py-2 bg-orange-600/10 border border-orange-600/20 rounded-full text-orange-500 text-xs font-bold uppercase tracking-widest">
                            <Shield className="w-4 h-4" /> Executive Transmission
                        </div>
                        <h2 className="text-5xl md:text-7xl font-black tracking-tight leading-tight">
                            From the <br />
                            <span className="text-orange-600">CEO of JAMPS</span>
                        </h2>

                        <div className="space-y-6">
                            <div className="grid grid-cols-2 gap-4">
                                <div className="p-6 bg-white/5 backdrop-blur-xl rounded-2xl border border-white/5">
                                    <p className="text-[10px] font-black text-gray-500 uppercase tracking-tighter mb-1">Development Phase</p>
                                    <p className="text-xl font-bold text-white">Jan 18 - Jan 25</p>
                                </div>
                                <div className="p-6 bg-white/5 backdrop-blur-xl rounded-2xl border border-white/5">
                                    <p className="text-[10px] font-black text-gray-500 uppercase tracking-tighter mb-1">Developed By</p>
                                    <p className="text-xl font-bold text-orange-600">Aadil JM</p>
                                </div>
                            </div>
                        </div>
                    </motion.div>

                    <div className="relative group">
                        <motion.div
                            initial={{ scale: 0.8, opacity: 0, x: 50 }}
                            whileInView={{ scale: 1, opacity: 1, x: 0 }}
                            viewport={{ once: true }}
                            className="flex flex-col items-center gap-8"
                        >
                            {/* Manga Speech Bubble */}
                            <motion.div
                                animate={{ y: [0, -10, 0] }}
                                transition={{ repeat: Infinity, duration: 3, ease: "easeInOut" }}
                                className="relative p-8 bg-white border-[6px] border-black rounded-[2.5rem] shadow-[12px_12px_0px_0px_rgba(0,0,0,1)] max-w-md"
                            >
                                <p className="text-black font-black italic text-base leading-tight uppercase tracking-tight text-center">
                                    "This website is a simple and user-friendly platform designed to make product sharing easy and accessible. It allows users to post products, download available resources, and request new products all in one place! The platform focuses on smooth navigation, efficiency, and a seamless user experience!"
                                </p>
                                {/* Bubble Tail */}
                                <div className="absolute -bottom-8 left-1/2 -translate-x-1/2 w-0 h-0 border-l-[20px] border-l-transparent border-r-[20px] border-r-transparent border-t-[40px] border-t-black"></div>
                                <div className="absolute -bottom-5 left-1/2 -translate-x-1/2 w-0 h-0 border-l-[15px] border-l-transparent border-r-[15px] border-r-transparent border-t-[25px] border-t-white"></div>
                            </motion.div>

                            {/* Talking Bear Container */}
                            <motion.div
                                animate={{
                                    scaleY: [1, 1.02, 1],
                                    rotate: [-0.5, 0.5, -0.5]
                                }}
                                transition={{ repeat: Infinity, duration: 0.15, ease: "linear" }}
                                className="relative w-64 h-80 group-hover:drop-shadow-[0_0_30px_rgba(234,88,12,0.3)] transition-all"
                            >
                                <div className="absolute inset-0 bg-orange-600/20 blur-2xl rounded-full opacity-0 group-hover:opacity-100 transition-opacity"></div>
                                <img
                                    src="/talking-bear.jpg"
                                    alt="Talking CEO Bear"
                                    className="w-full h-full object-cover rounded-[3rem] border-4 border-white shadow-2xl relative z-10"
                                />
                                {/* Manga Action Lines (Subtle) */}
                                <div className="absolute -inset-8 pointer-events-none opacity-20 group-hover:opacity-40 transition-opacity">
                                    <div className="absolute top-0 left-1/2 w-px h-full bg-white -translate-x-1/2 rotate-45"></div>
                                    <div className="absolute top-0 left-1/2 w-px h-full bg-white -translate-x-1/2 -rotate-45"></div>
                                </div>
                            </motion.div>
                        </motion.div>
                    </div>
                </div>
            </section>

            {/* Developer & CO-CEO Section */}
            <section className="relative py-32 px-6 z-10 flex items-center justify-center">
                <div className="max-w-6xl w-full grid md:grid-cols-2 gap-20 items-center">
                    <div className="order-2 md:order-1 relative">
                        <motion.div
                            initial={{ scale: 0.8, opacity: 0, rotate: 5 }}
                            whileInView={{ scale: 1, opacity: 1, rotate: 0 }}
                            viewport={{ once: true }}
                            className="relative group"
                        >
                            <div className="absolute -inset-4 bg-orange-600/20 blur-2xl rounded-[3rem] group-hover:bg-orange-600/40 transition-all duration-700"></div>
                            <img
                                src="/ceo-vision.jpg"
                                alt="Developer and CO-CEO"
                                className="relative rounded-[3rem] border border-white/10 shadow-2xl transition-all duration-700 group-hover:scale-[1.02]"
                            />
                        </motion.div>
                    </div>

                    <motion.div
                        initial={{ x: 100, opacity: 0 }}
                        whileInView={{ x: 0, opacity: 1 }}
                        viewport={{ once: true }}
                        className="order-1 md:order-2 space-y-8"
                    >
                        <div className="inline-flex items-center gap-3 px-4 py-2 bg-orange-600/10 border border-orange-600/20 rounded-full text-orange-500 text-xs font-bold uppercase tracking-widest">
                            <User className="w-4 h-4" /> System Core Leadership
                        </div>
                        <h2 className="text-4xl md:text-6xl font-black tracking-tight leading-tight">
                            From the Developer and <br />
                            <span className="text-orange-600">CO-CEO of JAMPS LTD</span>
                        </h2>

                        <div className="p-8 bg-white/5 backdrop-blur-3xl rounded-[2rem] border border-white/10 hover:border-orange-600/50 transition-colors group">
                            <h3 className="text-sm font-black text-orange-500 uppercase tracking-widest mb-4 flex items-center gap-2">
                                <Terminal className="w-4 h-4" /> System Message
                            </h3>
                            <div className="min-h-[150px] flex items-center justify-center p-6 border-2 border-orange-600/20 bg-orange-600/5 rounded-xl">
                                <p className="text-gray-300 italic text-sm md:text-base leading-relaxed text-center font-medium">
                                    "One of the most ambitious projects ive ever undertaken. The struggles and lengths ive went to make this dream become true, was a lot.
                                    I know the reason Why i undertook this project and now making you even read this and making you use my product that i made, ive won, and i feel like i finally accomplished something"
                                </p>
                            </div>
                        </div>
                    </motion.div>
                </div>
            </section>
            {/* Employee Section */}
            <section className="relative py-32 px-6 z-10 overflow-hidden">
                <motion.div
                    initial={{ y: 100, opacity: 0 }}
                    whileInView={{ y: 0, opacity: 1 }}
                    viewport={{ once: true }}
                    className="max-w-7xl mx-auto flex flex-col items-center"
                >
                    <div className="text-center mb-16 space-y-4">
                        <motion.div
                            animate={{ rotate: [0, 10, -10, 0] }}
                            transition={{ repeat: Infinity, duration: 3 }}
                            className="w-16 h-16 bg-yellow-500/20 rounded-2xl flex items-center justify-center mx-auto mb-4 border border-yellow-500/30 shadow-[0_0_20px_rgba(234,179,8,0.2)]"
                        >
                            <Award className="w-8 h-8 text-yellow-500" />
                        </motion.div>
                        <h2 className="text-4xl md:text-6xl font-black uppercase tracking-tight italic">
                            From The members of <br />
                            <span className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-purple-600">DEV_HUB</span>
                        </h2>

                        <div className="max-w-2xl mx-auto mt-8 p-6 bg-white/5 backdrop-blur-3xl rounded-2xl border border-white/10 shadow-2xl relative overflow-hidden group/msg">
                            <div className="absolute inset-0 bg-gradient-to-r from-cyan-500/10 to-purple-500/10 opacity-0 group-hover/msg:opacity-100 transition-opacity"></div>
                            <p className="text-gray-300 text-sm md:text-base leading-relaxed font-medium relative z-10 italic">
                                "Some of the most sophisticated levels of raw creativity have been expressed by our team at <span className="text-white font-bold">JAMPS LTD</span> to bring you guys the best of the best. Now dont do anything stupid or you will face the <span className="text-red-500 font-bold animate-pulse">wrath of pixel bear</span>."
                            </p>
                        </div>
                    </div>

                    <div className="relative group cursor-none">
                        <motion.div
                            whileHover={{ scale: 1.05, rotateY: 10, rotateX: 10 }}
                            className="relative z-10 transition-transform duration-500"
                        >
                            <div className="absolute -inset-10 bg-purple-600/30 blur-[100px] rounded-full opacity-0 group-hover:opacity-100 transition-opacity duration-700"></div>
                            <div className="p-8 bg-white/5 backdrop-blur-3xl rounded-[4rem] border border-white/10 shadow-2xl relative overflow-hidden group">
                                {/* Scanner Effect */}
                                <div className="absolute top-0 left-0 w-full h-[2px] bg-gradient-to-r from-transparent via-cyan-400 to-transparent animate-[scanner_4s_linear_infinite] opacity-0 group-hover:opacity-100"></div>

                                <img
                                    src="/pixel-bear-new.jpg"
                                    alt="Pixel Bear"
                                    className="w-full max-w-md rounded-[2.5rem] shadow-2xl relative z-10 group-hover:shadow-[0_0_50px_rgba(34,211,238,0.3)] transition-all duration-700"
                                />

                                <div className="mt-8 text-center space-y-2">
                                    <h3 className="text-3xl font-black text-white italic group-hover:text-orange-500 transition-colors">PIXEL BEAR</h3>
                                    <p className="text-gray-400 font-bold uppercase text-xs tracking-[0.2em]">Dept: Sweet Treats & Savings</p>
                                </div>
                            </div>
                        </motion.div>

                        {/* Custom Label for hover */}
                        <motion.div
                            className="fixed w-32 h-32 rounded-full bg-white flex items-center justify-center text-black font-black text-[10px] uppercase tracking-widest text-center mix-blend-difference pointer-events-none z-[100] opacity-0 group-hover:opacity-100"
                            animate={{
                                x: mousePos.x - 64,
                                y: mousePos.y - 64,
                            }}
                            transition={{ type: 'spring', damping: 20, stiffness: 200 }}
                        >
                            Incredible <br /> Performance
                        </motion.div>
                    </div>
                </motion.div>
            </section>

            {/* CTA / Footer */}
            <section className="relative py-32 px-6 z-10 text-center">
                <motion.div
                    initial={{ scale: 0.9, opacity: 0 }}
                    whileInView={{ scale: 1, opacity: 1 }}
                    className="max-w-3xl mx-auto space-y-12 bg-gradient-to-b from-white/[0.03] to-transparent p-20 rounded-[4rem] border border-white/5"
                >
                    <div className="space-y-4">
                        <Sparkles className="w-12 h-12 text-orange-600 mx-auto animate-bounce" />
                        <h2 className="text-5xl font-black uppercase tracking-tighter">Ready to proceed?</h2>
                        <p className="text-gray-400 text-lg">The hub is waiting for your initialization commands.</p>
                    </div>

                    <Link
                        href="/"
                        className="inline-flex items-center gap-4 px-12 py-6 bg-orange-600 hover:bg-orange-500 text-white rounded-full font-black uppercase tracking-widest transition-all active:scale-95 shadow-2xl shadow-orange-900/40 group overflow-hidden relative"
                    >
                        <div className="absolute inset-0 bg-white/20 translate-x-[-100%] group-hover:translate-x-[100%] transition-transform duration-700"></div>
                        <ArrowLeft className="w-6 h-6" />
                        Return to Hub
                    </Link>

                    <div className="pt-20">
                        <p className="text-[10px] font-black text-white/30 uppercase tracking-[1em]">
                            © 2026 JAMPS LTD PROPRIETARY
                        </p>
                    </div>
                </motion.div>
            </section>

            <style jsx global>{`
                @keyframes scanner {
                    0% { top: 0%; }
                    50% { top: 100%; }
                    100% { top: 0%; }
                }

                @keyframes flicker {
                    0%, 19.999%, 22%, 62.999%, 64%, 64.999%, 70%, 100% { opacity: 1; }
                    20%, 21.999%, 63%, 63.999%, 65%, 69.999% { opacity: 0.4; }
                }

                ::-webkit-scrollbar {
                    width: 5px;
                }
                ::-webkit-scrollbar-track {
                    background: #000;
                }
                ::-webkit-scrollbar-thumb {
                    background: #222;
                    border-radius: 10px;
                }
                ::-webkit-scrollbar-thumb:hover {
                    background: #ff5e00;
                }
            `}</style>
        </div>
    );
}

function ScrollIndicator({ label }: { label: string }) {
    return (
        <div className="flex flex-col items-center gap-4">
            <span className="text-[10px] font-black uppercase tracking-[0.5em] text-gray-500">{label}</span>
            <div className="w-px h-16 bg-gradient-to-b from-orange-600 to-transparent"></div>
            <motion.div
                animate={{ y: [0, 10, 0] }}
                transition={{ repeat: Infinity, duration: 2 }}
                className="w-1.5 h-1.5 bg-orange-600 rounded-full"
            />
        </div>
    );
}
