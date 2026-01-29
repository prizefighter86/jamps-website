'use client';

import { useRef, useEffect } from 'react';
import { useSession, signOut } from 'next-auth/react';
import { useRouter, usePathname } from 'next/navigation';
import { LogOut, ArrowLeft, RefreshCw } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
    const { status, data: session } = useSession();
    const router = useRouter();
    const pathname = usePathname();

    // Store previous path to calculate direction immediately during render
    const previousPathname = useRef(pathname);

    // Calculate depth to determine animation direction
    // /dashboard -> 0
    // /dashboard/xyz -> 1
    const getDepth = (path: string) => {
        const parts = path.split('/').filter(p => p);
        return parts.length - 1;
    };

    const currentDepth = getDepth(pathname);
    const prevDepth = getDepth(previousPathname.current);

    // Calculate direction: 1 for forward (deeper), -1 for backward (shallower)
    let direction = 1;
    if (currentDepth < prevDepth) {
        direction = -1;
    } else if (currentDepth > prevDepth) {
        direction = 1;
    }
    // Else (equal), maintain default or infer? Default 1 is fine for initial load.

    useEffect(() => {
        previousPathname.current = pathname;
    }, [pathname]);

    useEffect(() => {
        if (status === 'unauthenticated') {
            router.push('/');
        }
    }, [status, router]);

    if (status === 'loading') return null;

    // Variants for Page Turn
    // Using absolute positioning, pages can overlap.
    const variants = {
        enter: (d: number) => ({
            rotateY: d > 0 ? 15 : -90,
            opacity: 0,
            x: d > 0 ? 20 : 0,
            scale: 0.98,
            transformOrigin: "left center",
            zIndex: d > 0 ? 5 : 20
        }),
        center: {
            rotateY: 0,
            opacity: 1,
            x: 0,
            scale: 1,
            transformOrigin: "left center",
            zIndex: 10,
            transition: {
                duration: 0.7,
                ease: [0.16, 1, 0.3, 1],
            }
        },
        exit: (d: number) => ({
            rotateY: d > 0 ? -110 : 30,
            opacity: 0,
            x: d > 0 ? 0 : 40,
            scale: d > 0 ? 1 : 0.95,
            transformOrigin: "left center",
            zIndex: d > 0 ? 20 : 5,
            transition: {
                duration: 0.6,
                ease: [0.4, 0, 0.2, 1]
            }
        })
    };

    const isDashboardRoot = pathname === '/dashboard';

    return (
        <div className="min-h-screen bg-[#e3ded1] flex items-center justify-center p-4 md:p-8 perspective-1000 overflow-hidden font-body">
            {/* Desk Surface Details */}
            <div className="absolute inset-0 opacity-10 pointer-events-none bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-black via-transparent to-transparent"></div>

            {/* Book Container */}
            <div className="relative w-full h-[95vh] bg-[#fdfbf7] rounded-l-md rounded-r-2xl shadow-2xl flex book-shadow transform-style-3d overflow-hidden mx-4">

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
                            <button
                                onClick={() => window.location.reload()}
                                className="p-2 hover:bg-black/5 rounded-full transition-colors text-purple-600 hover:text-purple-900"
                                title="Refresh page"
                            >
                                <RefreshCw size={16} />
                            </button>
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
                        <AnimatePresence custom={direction}>
                            <motion.div
                                key={pathname}
                                custom={direction}
                                variants={variants as any}
                                initial="enter"
                                animate="center"
                                exit="exit"
                                className="absolute inset-0 w-full h-full overflow-y-auto px-8 py-8 origin-left"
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
