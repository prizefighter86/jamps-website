'use client';

import { useRouter } from 'next/navigation';
import { Folder, Mail, Plus } from 'lucide-react';

export default function DashboardPage() {
    const router = useRouter();

    return (
        <div className="p-8 h-full">
            <h2 className="text-2xl font-bold mb-6 text-purple-800">Dashboard</h2>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-6 max-w-4xl mx-auto mt-10">
                <button
                    className="flex flex-col items-center gap-3 p-6 bg-white/50 rounded-2xl hover:bg-white/70 transition-all shadow-sm"
                    onClick={() => router.push('/dashboard/products')}
                >
                    <Folder className="w-16 h-16 text-purple-600" />
                    <span className="text-purple-800 font-bold text-lg">Products</span>
                </button>

                <button
                    onClick={() => router.push('/dashboard/request')}
                    className="flex flex-col items-center gap-3 p-6 bg-white/50 rounded-2xl hover:bg-white/70 transition-all shadow-sm"
                >
                    <Mail className="w-16 h-16 text-purple-600" />
                    <span className="text-purple-800 font-bold text-lg">Request</span>
                </button>

                <button
                    onClick={() => router.push('/dashboard/upload')}
                    className="flex flex-col items-center gap-3 p-6 bg-white/50 rounded-2xl hover:bg-white/70 transition-all shadow-sm"
                >
                    <Plus className="w-16 h-16 text-purple-600" />
                    <span className="text-purple-800 font-bold text-lg">Submit</span>
                </button>


            </div>
        </div>
    );
}
