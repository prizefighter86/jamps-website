'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Folder, Mail, Plus, MessageSquare, ShoppingBag, Code, ChevronRight, ChevronLeft, User, Edit, Info, X, HelpCircle, CheckCircle2, Zap, Shield } from 'lucide-react';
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
    const [activeInstruction, setActiveInstruction] = useState<any>(null);

    const paginate = (newPage: number) => {
        setDirection(newPage > page ? 1 : -1);
        setPage(newPage);
    };

    const sections = [
        {
            title: "Tools & Apps",
            description: "Browse and find the tools you need.",
            icon: Folder,
            path: "/dashboard/products",
            color: "text-blue-900",
            page: 1,
            info: {
                title: "How to use Tools & Apps",
                icon: Folder,
                color: "bg-blue-600",
                steps: [
                    "Find and browse all the tools available to you in our hub.",
                    "Use the search bar to quickly find exactly what you're looking for.",
                    "Check out the details of any tool to see if it's right for your needs.",
                    "See who is in charge of each tool so you know who to contact."
                ]
            }
        },
        {
            title: "Ask for Tools",
            description: "Request a new tool or feature.",
            icon: Mail,
            path: "/dashboard/request",
            color: "text-emerald-900",
            page: 1,
            info: {
                title: "How to use Request System",
                icon: Mail,
                color: "bg-emerald-600",
                steps: [
                    "Ask for a new tool or feature if you can't find what you need.",
                    "Tell us what the tool should do and how soon you need it.",
                    "See when your request is picked up by our team.",
                    "Follow along with the progress of your request until it's ready."
                ]
            }
        },
        {
            title: "Upload Center",
            description: "Upload and share your projects.",
            icon: Plus,
            path: "/dashboard/upload",
            color: "text-purple-900",
            page: 1,
            info: {
                title: "How to use Upload Center",
                icon: Plus,
                color: "bg-purple-600",
                steps: [
                    "Upload your work or updates here to share them with the hub.",
                    "Pick the right place for your update from your list of projects.",
                    "Simply drag and drop your files to start the upload.",
                    "Double-check everything before you finish to make sure it is perfect."
                ]
            }
        },
        {
            title: "Manage Tools",
            description: "Change your tool's name or details.",
            icon: Edit,
            path: "/dashboard/edit-repo",
            color: "text-purple-900",
            page: 1,
            info: {
                title: "How to use Manage Tools",
                icon: Edit,
                color: "bg-indigo-600",
                steps: [
                    "Keep your project details fresh and up to date.",
                    "Give your tool a friendly name that everyone will recognize.",
                    "Write a clear description so others know how your tool helps them.",
                    "Organize and clean up the files in your project whenever you need."
                ]
            }
        },
        {
            title: "Developer Support",
            description: "Report issues and get help from our dev team.",
            icon: MessageSquare,
            path: "/dashboard/grievances",
            color: "text-red-900",
            page: 2,
            info: {
                title: "How to use Developer Support",
                icon: MessageSquare,
                color: "bg-red-600",
                steps: [
                    "Report any problems you find while using the tools in our hub.",
                    "See at a glance if a developer has responded to your report.",
                    "Send messages directly to our developers to get help with any bugs.",
                    "Track your issues until they are fully fixed by the team."
                ]
            }
        },
        {
            title: "Sakura Store",
            description: "Discover new apps and tools.",
            icon: ShoppingBag,
            path: "/dashboard/store",
            color: "text-blue-900",
            page: 2,
            info: {
                title: "How to use Products Store",
                icon: ShoppingBag,
                color: "bg-blue-600",
                steps: [
                    "Shop around for cool tools and modules you can use.",
                    "Use filters to narrow down your choices by category or style.",
                    "Take a peek at what is inside a tool before you decide to get it.",
                    "Wishlist the things you like or claim them for your own use."
                ]
            }
        },
        {
            title: "Developer Feedback",
            description: "Read technical reviews of your tools.",
            icon: Code,
            path: "/dashboard/review",
            color: "text-orange-900",
            page: 2,
            info: {
                title: "How to use Developer Feedback",
                icon: Code,
                color: "bg-orange-600",
                steps: [
                    "Read reviews from our developers about the tools you've uploaded.",
                    "Check if our developers have suggested any changes to improve your work.",
                    "See security and quality feedback to ensure your tools are safe for everyone.",
                    "Check for approval badges to see if your tool passed the review."
                ]
            }
        },
        {
            title: "Your Profile",
            description: "Update your info and bio.",
            icon: User,
            path: "/dashboard/profile",
            color: "text-purple-900",
            page: 2,
            info: {
                title: "How to use Your Profile",
                icon: User,
                color: "bg-purple-600",
                steps: [
                    "Make your profile your own with a bio and links.",
                    "Update how people can get in touch with you.",
                    "See your stats and all the great work you have contributed.",
                    "Keep your account safe and your settings just the way you like."
                ]
            }
        }
    ];

    const currentSections = sections.filter(s => s.page === page);

    return (
        <div className="max-w-4xl mx-auto py-12 px-4 shadow-sm perspective-1000">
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
                            <motion.div
                                key={idx}
                                variants={item}
                                whileHover={{ scale: 1.01, x: 5, boxShadow: "0 10px 30px -10px rgba(0,0,0,0.05)" }}
                                whileTap={{ scale: 0.98 }}
                                onClick={() => router.push(section.path)}
                                role="button"
                                tabIndex={0}
                                onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') router.push(section.path); }}
                                className="group relative flex items-start text-left gap-6 p-6 bg-white/40 border border-gray-900/5 rounded-xl transition-all hover:bg-white/90 hover:border-purple-900/10 cursor-pointer"
                            >
                                <div className={`p-4 rounded-xl bg-white shadow-sm ring-1 ring-gray-900/5 group-hover:ring-purple-500/30 transition-all ${section.color}`}>
                                    <section.icon className="w-8 h-8 opacity-80" />
                                </div>

                                <div className="flex-1">
                                    <h3 className="text-xl font-bold text-gray-800 font-heading mb-1 group-hover:text-purple-900 transition-colors">
                                        <span className="text-gray-300 mr-2 text-sm font-normal">{(page - 1) * 4 + idx + 1}.</span>
                                        {section.title}
                                    </h3>
                                    <p className="text-gray-600 font-body text-sm leading-relaxed group-hover:text-gray-800 transition-colors">
                                        {section.description}
                                    </p>

                                    {section.info && (
                                        <div className="mt-4 pt-4 border-t border-gray-100/50 flex justify-end">
                                            <button
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    setActiveInstruction(section.info);
                                                }}
                                                className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-gray-900/5 hover:bg-purple-600 hover:text-white text-[10px] font-black uppercase tracking-widest transition-all group/btn"
                                            >
                                                <HelpCircle size={14} className="group-hover/btn:rotate-12 transition-transform" />
                                                See Instructions
                                            </button>
                                        </div>
                                    )}
                                </div>
                            </motion.div>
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

            {/* Instruction Modal */}
            <AnimatePresence>
                {activeInstruction && (
                    <div className="fixed inset-0 z-[100] flex items-center justify-center p-6 bg-gray-900/40 backdrop-blur-md">
                        <motion.div
                            initial={{ scale: 0.9, opacity: 0, y: 20 }}
                            animate={{ scale: 1, opacity: 1, y: 0 }}
                            exit={{ scale: 0.9, opacity: 0, y: 20 }}
                            className="bg-white rounded-[2rem] w-full max-w-lg shadow-2xl border border-white/20 overflow-hidden"
                        >
                            <div className={`${activeInstruction.color} p-8 text-white relative h-48 flex items-end justify-between`}>
                                <div className="absolute top-8 right-8">
                                    <button
                                        onClick={() => setActiveInstruction(null)}
                                        className="p-2 bg-black/10 hover:bg-black/20 rounded-xl transition-colors"
                                    >
                                        <X size={20} />
                                    </button>
                                </div>

                                <div className="absolute top-[-20%] left-[-5%] opacity-10 pointer-events-none">
                                    <activeInstruction.icon size={250} />
                                </div>

                                <div className="relative z-10">
                                    <div className="mb-2 p-3 bg-white/20 backdrop-blur-sm rounded-2xl w-fit">
                                        <activeInstruction.icon size={32} />
                                    </div>
                                    <h2 className="text-3xl font-black uppercase tracking-tighter">{activeInstruction.title}</h2>
                                </div>
                            </div>

                            <div className="p-8 space-y-6">
                                <div className="space-y-4">
                                    {activeInstruction.steps.map((step: string, i: number) => (
                                        <div key={i} className="flex gap-4 items-start group">
                                            <div className="mt-1 w-6 h-6 rounded-full bg-gray-50 flex items-center justify-center text-[10px] font-black text-gray-400 group-hover:bg-purple-100 group-hover:text-purple-600 transition-colors shrink-0">
                                                {i + 1}
                                            </div>
                                            <p className="text-sm font-medium text-gray-600 leading-relaxed group-hover:text-gray-900 transition-colors italic">
                                                {step}
                                            </p>
                                        </div>
                                    ))}
                                </div>

                                <div className="pt-6 border-t border-gray-100">
                                    <button
                                        onClick={() => setActiveInstruction(null)}
                                        className="w-full py-4 bg-gray-900 text-white rounded-2xl text-xs font-black uppercase tracking-widest hover:bg-purple-600 hover:shadow-xl hover:shadow-purple-200 transition-all flex items-center justify-center gap-2"
                                    >
                                        <CheckCircle2 size={16} />
                                        I Understand
                                    </button>
                                </div>
                            </div>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>
        </div>
    );
}
