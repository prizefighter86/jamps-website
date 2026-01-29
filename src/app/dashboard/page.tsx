'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Folder, Mail, Plus, MessageSquare, ShoppingBag, Code, ChevronRight, ChevronLeft, User, Edit } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

const container = {
    hidden: { opacity: 0 },
    show: {
        opacity: 1,
        transition: {
            staggerChildren: 0.1
        }
    }
};

const item = {
    hidden: { y: 20, opacity: 0 },
    show: { y: 0, opacity: 1 }
};

const pageVariants = {
    initial: (direction: number) => ({
        rotateY: direction > 0 ? 90 : -90,
        opacity: 0,
        transformOrigin: direction > 0 ? "left center" : "right center"
    }),
    animate: {
        rotateY: 0,
        opacity: 1,
        transition: {
            duration: 0.6,
            ease: [0.16, 1, 0.3, 1]
        }
    },
    exit: (direction: number) => ({
        rotateY: direction > 0 ? -90 : 90,
        opacity: 0,
        transformOrigin: direction > 0 ? "left center" : "right center",
        transition: {
            duration: 0.5,
            ease: "easeIn"
        }
    })
};

export default function DashboardPage() {
    const router = useRouter();
    const [page, setPage] = useState(1);
    const [direction, setDirection] = useState(1);

    const paginate = (newPage: number) => {
        setDirection(newPage > page ? 1 : -1);
        setPage(newPage);
    };

    const sections = [
        {
            title: "Product Registry",
            description: "View and manage existing software products.",
            icon: Folder,
            path: "/dashboard/products",
            color: "text-blue-900",
            page: 1
        },
        {
            title: "Request System",
            description: "Submit formal requests for new tools.",
            icon: Mail,
            path: "/dashboard/request",
            color: "text-emerald-900",
            page: 1
        },
        {
            title: "Submission Portal",
            description: "Upload code to JAMPS repositories.",
            icon: Plus,
            path: "/dashboard/upload",
            color: "text-purple-900",
            page: 1
        },
        {
            title: "Edit Repository",
            description: "Update identifiers and manifest for your modules.",
            icon: Edit,
            path: "/dashboard/edit-repo",
            color: "text-purple-900",
            page: 1
        },
        {
            title: "Customer Grievances",
            description: "Review and respond to operative feedback.",
            icon: MessageSquare,
            path: "/dashboard/grievances",
            color: "text-red-900",
            page: 2
        },
        {
            title: "Visit Products Store",
            description: "Explore the internal library of verified tools.",
            icon: ShoppingBag,
            path: "/dashboard/store",
            color: "text-blue-900",
            page: 2
        },
        {
            title: "Module Review",
            description: "Deep-dive security analysis of repository code.",
            icon: Code,
            path: "/dashboard/review",
            color: "text-orange-900",
            page: 2
        },
        {
            title: "Identity Profile",
            description: "Manage your presence and contact details.",
            icon: User,
            path: "/dashboard/profile",
            color: "text-purple-900",
            page: 2
        }
    ];

    const currentSections = sections.filter(s => s.page === page);

    return (
        <div className="max-w-4xl mx-auto h-full flex flex-col justify-center perspective-1000">
            <AnimatePresence mode="wait" custom={direction}>
                <motion.div
                    key={page}
                    custom={direction}
                    variants={pageVariants as any}
                    initial="initial"
                    animate="animate"
                    exit="exit"
                    className="w-full"
                >
                    <div className="mb-12 text-center">
                        <h2 className="text-4xl font-bold mb-2 text-gray-900 font-heading tracking-tight">Index</h2>
                        <p className="text-gray-400 text-[10px] font-black uppercase tracking-[0.2em] mb-4 italic">Page {page} of 2</p>
                        <div className="h-1 w-24 bg-gray-900 mx-auto rounded-full opacity-20"></div>
                        <p className="mt-4 text-gray-500 font-body italic">Select a chapter to begin...</p>
                    </div>

                    <motion.div
                        variants={container}
                        initial="hidden"
                        animate="show"
                        className="grid gap-6 p-4"
                    >
                        {currentSections.map((section, idx) => (
                            <motion.button
                                key={idx}
                                variants={item}
                                whileHover={{ scale: 1.01, x: 5, boxShadow: "0 10px 30px -10px rgba(0,0,0,0.05)" }}
                                whileTap={{ scale: 0.98 }}
                                onClick={() => router.push(section.path)}
                                className="group flex items-start text-left gap-6 p-6 bg-white/40 border border-gray-900/5 rounded-xl transition-all hover:bg-white/90 hover:border-purple-900/10"
                            >
                                <div className={`p-4 rounded-xl bg-white shadow-sm ring-1 ring-gray-900/5 group-hover:ring-purple-500/30 transition-all ${section.color}`}>
                                    <section.icon className="w-8 h-8 opacity-80" />
                                </div>

                                <div>
                                    <h3 className="text-xl font-bold text-gray-800 font-heading mb-1 group-hover:text-purple-900 transition-colors">
                                        <span className="text-gray-300 mr-2 text-sm font-normal">{(page - 1) * 4 + idx + 1}.</span>
                                        {section.title}
                                    </h3>
                                    <p className="text-gray-600 font-body text-sm leading-relaxed group-hover:text-gray-800 transition-colors">
                                        {section.description}
                                    </p>
                                </div>
                            </motion.button>
                        ))}
                    </motion.div>

                    <div className="flex justify-center mt-12 gap-8">
                        {page === 1 ? (
                            <button
                                onClick={() => paginate(2)}
                                className="flex items-center gap-2 text-xs font-black uppercase tracking-widest text-orange-600 hover:gap-4 transition-all"
                            >
                                Next Chapter <ChevronRight size={16} />
                            </button>
                        ) : (
                            <button
                                onClick={() => paginate(1)}
                                className="flex items-center gap-2 text-xs font-black uppercase tracking-widest text-orange-600 hover:gap-4 transition-all"
                            >
                                <ChevronLeft size={16} /> Previous Chapter
                            </button>
                        )}
                    </div>
                </motion.div>
            </AnimatePresence>
        </div>
    );
}
