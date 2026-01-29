'use client';

import { motion } from 'framer-motion';
import { ShieldAlert, Info, Ghost, Camera, Mic, Disc, Zap, AlertTriangle, Home } from 'lucide-react';
import Link from 'next/link';

export default function SecurityPolicyPage() {
    return (
        <div className="min-h-screen bg-[#ff00ff] bg-[radial-gradient(circle_at_center,_#ffff00_0%,_#ff00ff_100%)] p-4 md:p-8 font-serif overflow-x-hidden">
            {/* Chaotic Background Elements */}
            <div className="fixed inset-0 pointer-events-none overflow-hidden select-none">
                {Array.from({ length: 20 }).map((_, i) => (
                    <motion.div
                        key={i}
                        initial={{
                            x: Math.random() * 100 + '%',
                            y: Math.random() * 100 + '%',
                            rotate: 0
                        }}
                        animate={{
                            x: [Math.random() * 100 + '%', Math.random() * 100 + '%'],
                            y: [Math.random() * 100 + '%', Math.random() * 100 + '%'],
                            rotate: 360
                        }}
                        transition={{
                            duration: 5 + Math.random() * 10,
                            repeat: Infinity,
                            ease: "linear"
                        }}
                        className="absolute text-6xl opacity-20"
                    >
                        {['🤡', '🍭', '🎪', '🎈', '🎭', '🤹', '🍿'][Math.floor(Math.random() * 7)]}
                    </motion.div>
                ))}
            </div>

            <motion.div
                initial={{ scale: 0.5, rotate: -20, opacity: 0 }}
                animate={{ scale: 1, rotate: 0, opacity: 1 }}
                className="max-w-4xl mx-auto relative z-10"
            >
                {/* Header */}
                <div className="bg-[#00ffff] border-[10px] border-dashed border-[#ff0000] p-8 rounded-[4rem] shadow-[20px_20px_0px_#000] mb-12 transform hover:rotate-2 transition-transform cursor-help">
                    <div className="flex flex-col items-center gap-6 text-center">
                        <motion.div
                            animate={{ scale: [1, 1.2, 1], rotate: [0, 10, -10, 0] }}
                            transition={{ repeat: Infinity, duration: 1 }}
                            className="w-24 h-24 bg-[#ff0000] rounded-full flex items-center justify-center border-4 border-black"
                        >
                            <ShieldAlert className="w-12 h-12 text-white" />
                        </motion.div>
                        <h1 className="text-4xl md:text-6xl font-black text-black tracking-tighter uppercase leading-none">
                            🚨 UNREASONABLY AGGRESSIVE SECURITY NOTICE 🚨
                        </h1>
                        <p className="text-2xl font-bold bg-[#ffff00] px-4 py-2 border-2 border-black rotate-2 shadow-lg">
                            ATTENTION, HUMAN (OR HIGHLY ADVANCED TOASTER):
                        </p>
                    </div>
                </div>

                {/* Main Content Sections */}
                <div className="grid gap-8">
                    {/* The Warning */}
                    <motion.div
                        whileHover={{ scale: 1.02, rotate: -1 }}
                        className="bg-white border-4 border-black p-8 rounded-3xl shadow-[10px_10px_0px_#ff00ff] relative overflow-hidden"
                    >
                        <div className="absolute top-0 right-0 p-4 text-[#ff00ff] opacity-10 rotate-12">
                            <Ghost className="w-32 h-32" />
                        </div>
                        <p className="text-xl md:text-2xl font-black mb-4">
                            By even thinking about touching this terminal, you have agreed to let JAMPS-Ltd record your keystrokes, your facial expressions, your questionable fashion choices, and that one time you forgot the "i" before "e" except after "c."
                        </p>
                        <p className="text-3xl font-black text-[#ff0000] animate-pulse">
                            We see you. We see everything. Mostly we see that you haven't had a haircut in six weeks. Yikes.
                        </p>
                    </motion.div>

                    {/* The Protocols */}
                    <div className="grid md:grid-cols-2 gap-8">
                        <motion.div
                            whileHover={{ rotate: 2 }}
                            className="bg-[#ffff00] border-4 border-black p-6 rounded-3xl shadow-[8px_8px_0px_#000]"
                        >
                            <h2 className="text-2xl font-black mb-4 flex items-center gap-3">
                                <Camera className="w-8 h-8" /> 🛡️ THE "WE ARE WATCHING" PROTOCOLS
                            </h2>
                            <ul className="space-y-4 font-bold text-lg">
                                <li className="flex gap-3">
                                    <Disc className="w-6 h-6 shrink-0 mt-1" />
                                    <span>Total Surveillance: All terminal operations are being recorded. If you type a password, we store it. If you type a typo, we laugh at it in the breakroom. It’s a "byte-sized" comedy show for our IT team.</span>
                                </li>
                                <li className="flex gap-3">
                                    <Mic className="w-6 h-6 shrink-0 mt-1" />
                                    <span>Audio Monitoring: Our microphones are so sensitive they can hear your hair growing and your conscience whispering, "Should I really be looking at memes right now?"</span>
                                </li>
                                <li className="flex gap-3">
                                    <Zap className="w-6 h-6 shrink-0 mt-1 text-[#ff00ff]" />
                                    <span>The "Dad" Defense System: Any attempt to bypass our firewall will result in the system playing a 10-hour loop of unbearable puns until your spirit breaks.</span>
                                </li>
                            </ul>
                        </motion.div>

                        <div className="bg-[#ff0000] text-white border-4 border-black p-6 rounded-3xl shadow-[8px_8px_0px_#ffff00] flex flex-col justify-center gap-6">
                            <div className="bg-white/20 p-4 rounded-xl border-2 border-white/30 backdrop-blur-sm">
                                <p className="font-mono text-xl">"Why did the computer show up late to work? It had a hard drive!"</p>
                            </div>
                            <div className="bg-white/20 p-4 rounded-xl border-2 border-white/30 backdrop-blur-sm">
                                <p className="font-mono text-xl">"Why was the cell phone wearing glasses? It lost its contacts!"</p>
                            </div>
                            <p className="font-black text-center text-xl uppercase tracking-widest">(You don't want to hear the rest. Trust us.)</p>
                        </div>
                    </div>

                    {/* Rules of Engagement */}
                    <motion.div
                        initial={{ x: -100, opacity: 0 }}
                        animate={{ x: 0, opacity: 1 }}
                        className="bg-[#00ff00] border-4 border-black p-8 rounded-3xl shadow-[12px_12px_0px_#000]"
                    >
                        <h2 className="text-3xl font-black mb-6 flex items-center gap-3">
                            <AlertTriangle className="w-10 h-10" /> 🛑 RULES OF ENGAGEMENT
                        </h2>
                        <div className="space-y-6 text-xl font-bold">
                            <blockquote className="border-l-8 border-black pl-4 italic text-2xl">
                                "I'm not saying I'm Batman, but have you ever seen me and a highly invasive security algorithm in the same room?" — Our Lead Developer, probably.
                            </blockquote>
                            <p>Don't Hack Us: Seriously. If you try to breach our security, we will find your parents and tell them you’re still not using a coaster on the coffee table.</p>
                            <p>Password Strength: Your password should be longer than a CVS receipt and more complex than a Christopher Nolan movie. If it's "Password123," we are legally allowed to replace your wallpaper with a high-res photo of a wet pug.</p>
                            <p>Data Integrity: If you delete a file you weren't supposed to, don't worry! We won't get mad. We'll just be disappointed. And honestly, that's much worse.</p>
                        </div>
                    </motion.div>

                    {/* The Sarcasm Clause */}
                    <div className="bg-white border-4 border-black p-8 rounded-[4rem] shadow-[15px_15px_0px_#ffff00] relative overflow-hidden">
                        <div className="absolute top-0 right-0 w-32 h-32 bg-[#ff00ff] -mr-16 -mt-16 rotate-45"></div>
                        <h2 className="text-3xl font-black mb-4">📜 THE SARCASM CLAUSE</h2>
                        <div className="space-y-4 text-xl font-bold text-gray-800">
                            <p>JAMPS-Ltd reserves the right to judge your search history. If you search for "how to cook a 3-minute egg in 2 minutes," we will automatically revoke your "Smart Human" certification.</p>
                            <p className="bg-black text-white p-4 rounded-xl">Remember: A terminal is like a refrigerator. You keep checking it every five minutes even though you know there’s nothing new or satisfying inside.</p>
                        </div>
                    </div>

                    {/* The Page Warning */}
                    <div className="text-center py-12 space-y-8 bg-[#ffff00] border-8 border-black rounded-[5rem] shadow-[20px_20px_0px_#ff0000]">
                        <h3 className="text-4xl md:text-5xl font-black leading-tight">
                            WOULD YOU LIKE TO VIEW THE POLICY?<br />
                            <span className="text-2xl text-[#ff00ff] font-serif">(Warning: The policy is 4,000 pages long and written entirely in Wingdings. It basically says "Gotcha!")</span>
                        </h3>
                        <p className="text-3xl font-black text-red-600 animate-bounce">
                            Proceed with caution, or I'll have to give you the "boot"... and I don't mean the startup kind!
                        </p>
                        <div className="flex justify-center gap-6">
                            <Link href="/developer/dashboard" className="px-10 py-5 bg-[#ff0000] text-white border-4 border-black rounded-full font-black text-2xl shadow-[8px_8px_0px_#000] hover:translate-y-1 hover:shadow-none transition-all active:scale-95 flex items-center gap-3">
                                <Home className="w-8 h-8" /> Get Me Out of Here!
                            </Link>
                            <button onClick={() => alert('Nice try, but your mouse is now property of JAMPS-Ltd.')} className="px-10 py-5 bg-[#00ffff] text-black border-4 border-black rounded-full font-black text-2xl shadow-[8px_8px_0px_#000] hover:translate-y-1 hover:shadow-none transition-all active:scale-95">
                                I Accept My Fate
                            </button>
                        </div>
                    </div>
                </div>

                <footer className="mt-12 text-center text-black font-black uppercase tracking-widest text-lg pb-12">
                    © {new Date().getFullYear()} JAMPS-LTD (Totalitarian Clowns Division)
                </footer>
            </motion.div>

            {/* Confetti (CSS Only fallback) */}
            <style jsx>{`
                @keyframes fall {
                    to { transform: translateY(100vh) rotate(360deg); }
                }
                .confetti {
                    position: fixed;
                    width: 10px;
                    height: 10px;
                    animation: fall 3s linear infinite;
                }
            `}</style>
        </div>
    );
}
