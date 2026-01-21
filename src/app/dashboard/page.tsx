'use client';

import { useRouter } from 'next/navigation';
import { Folder, Mail, Plus } from 'lucide-react';
import { motion } from 'framer-motion';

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

export default function DashboardPage() {
    const router = useRouter();

    const sections = [
        {
            title: "Product Registry",
            description: "View and manage existing software products.",
            icon: Folder,
            path: "/dashboard/products",
            color: "text-blue-900"
        },
        {
            title: "Request System",
            description: "Submit formal requests for new tools.",
            icon: Mail,
            path: "/dashboard/request",
            color: "text-emerald-900"
        },
        {
            title: "Submission Portal",
            description: "Upload code to JAMPS repositories.",
            icon: Plus,
            path: "/dashboard/upload",
            color: "text-purple-900"
        }
    ];

    return (
        <div className="max-w-4xl mx-auto h-full flex flex-col justify-center">

            <div className="mb-12 text-center">
                <h2 className="text-4xl font-bold mb-4 text-gray-900 font-heading tracking-tight">Index</h2>
                <div className="h-1 w-24 bg-gray-900 mx-auto rounded-full opacity-20"></div>
                <p className="mt-4 text-gray-500 font-body italic">Select a chapter to begin...</p>
            </div>

            <motion.div
                variants={container}
                initial="hidden"
                animate="show"
                className="grid gap-8 p-4"
            >
                {sections.map((section, idx) => (
                    <motion.button
                        key={idx}
                        variants={item}
                        whileHover={{ scale: 1.01, y: -2, boxShadow: "0 10px 30px -10px rgba(0,0,0,0.1)" }}
                        whileTap={{ scale: 0.98 }}
                        onClick={() => router.push(section.path)}
                        className="group flex items-start text-left gap-6 p-8 bg-white/60 border border-gray-900/5 rounded-xl transition-colors hover:bg-white/90 hover:border-purple-900/20"
                    >
                        <div className={`p-4 rounded-xl bg-white shadow-sm ring-1 ring-gray-900/5 group-hover:ring-purple-500/30 transition-all ${section.color}`}>
                            <section.icon className="w-8 h-8 opacity-80" />
                        </div>

                        <div>
                            <h3 className="text-xl font-bold text-gray-800 font-heading mb-2 group-hover:text-purple-900 transition-colors">
                                <span className="text-gray-300 mr-2 text-sm font-normal">0{idx + 1}.</span>
                                {section.title}
                            </h3>
                            <p className="text-gray-600 font-body leading-relaxed group-hover:text-gray-800 transition-colors">
                                {section.description}
                            </p>
                        </div>
                    </motion.button>
                ))}
            </motion.div>
        </div>
    );
}
