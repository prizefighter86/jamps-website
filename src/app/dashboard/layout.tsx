'use client';

import { useSession, signOut } from 'next-auth/react';
import { useRouter, usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { LogOut, ArrowLeft } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
    const { status, data: session } = useSession();
    const router = useRouter();
    const pathname = usePathname();
    const [direction, setDirection] = useState(1);
    const [prevDepth, setPrevDepth] = useState(0);

    // Calculate depth to determine animation direction
    // /dashboard -> 2 segments (split gives ['', 'dashboard']) -> let's map to simpler numbers
    // /dashboard = 0
    // /dashboard/xyz = 1
    const getDepth = (path: string) => {
        const parts = path.split('/').filter(p => p);
        // parts: ['dashboard'] -> length 1 -> depth 0
        // parts: ['dashboard', 'products'] -> length 2 -> depth 1
        return parts.length - 1;
    };

    useEffect(() => {
        const currentDepth = getDepth(pathname);
        if (currentDepth > prevDepth) {
            setDirection(1); // Forward (Open book)
        } else if (currentDepth < prevDepth) {
            setDirection(-1); // Backward (Close book/Previous page)
        }
        setPrevDepth(currentDepth);
    }, [pathname]); // we need prevDepth in dependency? No, refs are better for this usually but effect runs after render.
    // For proper comparison I'll stick to state but might drag slightly.
    // Actually, setting state in effect triggers re-render, which is fine for animation direction before the exit? 
    // Wait, AnimatePresence needs the custom prop *during* the transition.

    // Better logic: immediate calculation if possible, but prev path is history.
    // I will assume if I am at root dashboard, I am depth 0.

    useEffect(() => {
        if (status === 'unauthenticated') {
            router.push('/');
        }
    }, [status, router]);

    if (status === 'loading') return null;

    // Variants for Page Turn
    const variants = {
        enter: (d: number) => ({
            rotateY: d > 0 ? 180 : -180, // Start almost folded
            x: 0,
            opacity: 0,
            transformOrigin: d > 0 ? "right center" : "left center", // Flip origin
            // Actually for book:
            // Forward: New page comes from RIGHT, turning LEFT?
            // "Open page": The cover flips OPEN to the left, revealing the content.
            // Or the content flips UP from the right.

            // Let's do:
            // Forward (Going Deep): Page appears from Right (rotateY: 90) -> 0. origin: left.
            // Back (Going Up): Page appears from Left (rotateY: -90) -> 0. origin: right.

            rotateY: d > 0 ? 90 : -90,
            transformOrigin: d > 0 ? "left center" : "right center",
            zIndex: 10
        }),
        center: {
            rotateY: 0,
            x: 0,
            opacity: 1,
            zIndex: 10,
            transition: {
                duration: 0.6,
                ease: [0.16, 1, 0.3, 1], // easeOutExpo-ish
            }
        },
        exit: (d: number) => ({
            rotateY: d > 0 ? -90 : 90, // Leave to the opposite side
            transformOrigin: d > 0 ? "left center" : "right center",
            opacity: 0,
            zIndex: 0,
            transition: {
                duration: 0.4,
                ease: "easeIn"
            }
        })
    };

    const isDashboardRoot = pathname === '/dashboard';

    return (
        <div className="min-h-screen bg-[#e3ded1] flex items-center justify-center p-4 md:p-8 perspective-1000 overflow-hidden font-body">
            {/* Desk Surface Details */}
            <div className="absolute inset-0 opacity-10 pointer-events-none bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-black via-transparent to-transparent"></div>

            {/* Book Container */}
            <div className="relative w-full max-w-6xl h-[90vh] md:h-[85vh] bg-[#fdfbf7] rounded-l-md rounded-r-2xl shadow-2xl flex book-shadow transform-style-3d">

                {/* Book Spine (Visual) */}
                <div className="w-4 md:w-6 h-full bg-[#3c2a4d] rounded-l-md bg-opacity-90 flex-shrink-0 z-20 shadow-inner"></div>

                {/* Main Page Area */}
                <div className="flex-1 relative flex flex-col overflow-hidden paper-texture book-spine-border rounded-r-2xl">

                    {/* Header / Top Margin */}
                    <header className="h-16 flex items-center justify-between px-8 border-b border-gray-900/5 bg-white/40 backdrop-blur-sm z-30 flex-shrink-0">
                        <div className="flex items-center gap-3">
                            {!isDashboardRoot && (
                                <button
                                    onClick={() => router.back()}
                                    className="p-2 -ml-2 hover:bg-black/5 rounded-full transition-colors text-purple-900"
                                >
                                    <ArrowLeft size={20} />
                                </button>
                            )}
                            <h1 className="text-xl font-bold tracking-tight text-purple-900/80 uppercase font-heading">
                                {isDashboardRoot ? 'JAMPS • Index' : pathname.split('/').pop()}
                            </h1>
                        </div>

                        <div className="flex items-center gap-4 text-sm text-gray-600 font-heading">
                            <span>{new Date().toLocaleDateString()}</span>
                            <div className="w-px h-4 bg-gray-300"></div>
                            <button
                                onClick={() => signOut({ callbackUrl: '/' })}
                                className="hover:text-red-600 transition-colors flex items-center gap-2"
                            >
                                <LogOut className="w-4 h-4" />
                            </button>
                        </div>
                    </header>

                    {/* Content Pages with Transition */}
                    <div className="flex-1 relative perspective-1000">
                        <AnimatePresence mode="wait" custom={direction}>
                            <motion.div
                                key={pathname}
                                custom={direction}
                                variants={variants}
                                initial="enter"
                                animate="center"
                                exit="exit"
                                className="absolute inset-0 w-full h-full overflow-y-auto px-8 py-8"
                            >
                                {children}
                            </motion.div>
                        </AnimatePresence>
                    </div>

                    {/* Footer / Page Number */}
                    <div className="h-12 flex items-center justify-center border-t border-gray-900/5 text-gray-400 font-heading text-xs z-30 bg-white/40">
                        Page {isDashboardRoot ? '1' : getDepth(pathname) + 1}
                    </div>
                </div>

                {/* Decorative Pages Stack on Right */}
                <div className="absolute top-2 right-0 w-2 h-[98%] bg-white border-l border-gray-200 rounded-r-md shadow-sm z-0 transform translate-x-1"></div>
                <div className="absolute top-3 right-0 w-2 h-[96%] bg-white border-l border-gray-200 rounded-r-md shadow-sm z-0 transform translate-x-2"></div>
            </div>
        </div>
    );
}
