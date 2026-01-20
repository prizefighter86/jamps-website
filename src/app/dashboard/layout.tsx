'use client';

import { useSession, signOut } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { LogOut, Folder } from 'lucide-react';

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
    const { status, data: session } = useSession();
    const router = useRouter();

    useEffect(() => {
        if (status === 'unauthenticated') {
            router.push('/');
        }
    }, [status, router]);

    if (status === 'loading') return null;

    return (
        <div className="min-h-screen bg-gray-50 relative overflow-hidden flex flex-col">
            {/* Top Bar */}
            <div className="bg-white border-b border-gray-200 px-6 py-4 shadow-sm flex-shrink-0">
                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-4">
                        <Folder className="w-8 h-8 text-purple-600" />
                        <h1 className="text-2xl font-bold text-gray-800">JAMPS WORKSPACE</h1>
                    </div>
                    <div className="flex items-center gap-4">
                        <span className="text-gray-600 font-semibold hidden sm:block">Welcome, {session?.user?.name || session?.user?.email?.split('@')[0]}!</span>
                        <button
                            onClick={() => signOut({ callbackUrl: '/' })}
                            className="px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-lg font-bold border border-gray-300 transition-all flex items-center gap-2"
                        >
                            <LogOut className="w-4 h-4" />
                            Logout
                        </button>
                    </div>
                </div>
            </div>

            {/* Main Content Area */}
            <main className="relative z-10 flex-1 overflow-y-auto">
                {children}
            </main>
        </div>
    );
}
