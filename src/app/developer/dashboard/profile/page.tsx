'use client';

import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Terminal, Github, Briefcase, Camera, Save, ArrowLeft, Shield, RefreshCw } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

export default function DeveloperProfilePage() {
    const router = useRouter();
    const [currentDeveloper, setCurrentDeveloper] = useState<any>(null);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [message, setMessage] = useState({ type: '', text: '' });

    const [formData, setFormData] = useState({
        name: '',
        bio: '',
        avatarUrl: '',
        githubUrl: '',
        skills: '',
        location: '',
        website: '',
        phoneNumber: ''
    });

    const [uploading, setUploading] = useState(false);
    const [refreshing, setRefreshing] = useState(false);
    const [testingWA, setTestingWA] = useState(false);

    useEffect(() => {
        const stored = sessionStorage.getItem('jamps_developer');
        if (stored) {
            const dev = JSON.parse(stored);
            setCurrentDeveloper(dev);
            fetchProfile(dev.email);
        } else {
            router.push('/developer');
        }

        // Cross-tab logout synchronization
        const handleStorageChange = (e: StorageEvent) => {
            if (e.key === 'jamps_dev_logout') {
                sessionStorage.removeItem('jamps_developer');
                router.push('/developer');
            }
        };

        window.addEventListener('storage', handleStorageChange);
        return () => window.removeEventListener('storage', handleStorageChange);
    }, [router]);

    // Auto-refresh every minute
    useEffect(() => {
        const interval = setInterval(() => {
            const stored = sessionStorage.getItem('jamps_developer');
            if (stored) {
                const dev = JSON.parse(stored);
                fetchProfile(dev.email, true); // Silent refresh
            }
        }, 60000); // 60 seconds

        return () => clearInterval(interval);
    }, []);

    const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        setUploading(true);
        const uploadFormData = new FormData();
        uploadFormData.append('file', file);

        try {
            const res = await fetch('/api/upload', {
                method: 'POST',
                body: uploadFormData,
            });

            if (res.ok) {
                const data = await res.json();
                setFormData(prev => ({ ...prev, avatarUrl: data.url }));
                setMessage({ type: 'success', text: 'Visual hash updated. Sync to persist.' });
            } else {
                setMessage({ type: 'error', text: 'Failed to upload hash.' });
            }
        } catch (error) {
            setMessage({ type: 'error', text: 'System error during upload.' });
        } finally {
            setUploading(false);
        }
    };

    const fetchProfile = async (email: string, silent = false) => {
        if (!silent) setLoading(true);
        try {
            const res = await fetch(`/api/developer/profile?email=${email}`);
            const data = await res.json();
            if (res.ok) {
                setFormData({
                    name: data.name || '',
                    bio: data.bio || '',
                    avatarUrl: data.avatarUrl || '',
                    githubUrl: data.githubUrl || '',
                    skills: data.skills || '',
                    location: data.location || '',
                    website: data.website || '',
                    phoneNumber: data.phoneNumber || ''
                });
            }
        } catch (error) {
            console.error('Error fetching developer profile:', error);
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    };

    const handleManualRefresh = async () => {
        if (currentDeveloper) {
            setRefreshing(true);
            await fetchProfile(currentDeveloper.email);
        }
    };

    const handleSave = async (e: React.FormEvent) => {
        e.preventDefault();
        setSaving(true);
        setMessage({ type: '', text: '' });

        try {
            const res = await fetch('/api/developer/profile', {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ ...formData, email: currentDeveloper.email }),
            });

            if (res.ok) {
                setMessage({ type: 'success', text: 'Identity logs updated successfully.' });
                // Update session storage if name changed
                const updatedDev = { ...currentDeveloper, name: formData.name };
                sessionStorage.setItem('jamps_developer', JSON.stringify(updatedDev));
            } else {
                setMessage({ type: 'error', text: 'Failed to synchronize identity.' });
            }
        } catch (error) {
            setMessage({ type: 'error', text: 'A system error occurred.' });
        } finally {
            setSaving(false);
        }
    };

    const handleTestWhatsApp = async () => {
        if (!formData.phoneNumber) {
            setMessage({ type: 'error', text: 'Enter a phone number first.' });
            return;
        }
        setTestingWA(true);
        setMessage({ type: '', text: '' });

        try {
            const res = await fetch('/api/developer/test-wa', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ phoneNumber: formData.phoneNumber }),
            });

            const data = await res.json();
            if (res.ok) {
                setMessage({ type: 'success', text: 'Test message dispatched!' });
            } else {
                setMessage({ type: 'error', text: data.error || 'Failed to dispatch test.' });
            }
        } catch (error) {
            setMessage({ type: 'error', text: 'Network error during test.' });
        } finally {
            setTestingWA(false);
        }
    };

    if (loading) return (
        <div className="min-h-screen bg-[#f8f9fa] flex items-center justify-center">
            <div className="w-12 h-12 border-4 border-orange-600/10 border-t-orange-600 rounded-full animate-spin"></div>
        </div>
    );

    // Access control: Only allow authenticated developers to view their own profile
    if (!currentDeveloper) {
        return (
            <div className="min-h-screen bg-[#f8f9fa] flex items-center justify-center">
                <div className="text-center">
                    <h2 className="text-2xl font-bold text-gray-900 mb-2">Access Denied</h2>
                    <p className="text-gray-600">You must be logged in as a developer to view this profile.</p>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-[#f8f9fa] p-8 font-body">
            <div className="max-w-4xl mx-auto">
                <div className="mb-12 flex items-center justify-between">
                    <div>
                        <Link href="/developer/dashboard" className="flex items-center gap-2 text-gray-500 hover:text-orange-600 transition-colors font-bold text-sm uppercase tracking-widest mb-4">
                            <ArrowLeft className="w-4 h-4" />
                            Return to Command Center
                        </Link>
                        <h1 className="text-4xl font-black font-heading tracking-tight text-gray-900">Developer Identity</h1>
                    </div>
                    <div className="flex items-center gap-3">
                        <button
                            onClick={handleManualRefresh}
                            disabled={refreshing}
                            className="p-4 bg-white border border-gray-100 text-gray-400 hover:text-orange-600 rounded-2xl transition-all shadow-sm active:scale-95 disabled:opacity-50"
                            title="Refresh profile data"
                        >
                            <RefreshCw className={`w-5 h-5 ${refreshing ? 'animate-spin' : ''}`} />
                        </button>
                        <div className="w-16 h-16 bg-orange-600 rounded-2xl flex items-center justify-center shadow-lg shadow-orange-100">
                            <Terminal className="w-8 h-8 text-white" />
                        </div>
                    </div>
                </div>

                <div className="grid md:grid-cols-3 gap-8">
                    {/* Dev Stats Sidebar */}
                    <div className="md:col-span-1 space-y-6">
                        <div className="bg-white border border-gray-100 p-8 rounded-[2.5rem] shadow-sm relative overflow-hidden flex flex-col items-center">
                            <div className="absolute top-0 right-0 w-24 h-24 bg-orange-50 rounded-full -mr-12 -mt-12 opacity-50"></div>

                            <div className="relative w-32 h-32 mb-6 rounded-[2rem] bg-gray-50 border-2 border-gray-100 flex items-center justify-center overflow-hidden group">
                                {formData.avatarUrl ? (
                                    <img src={formData.avatarUrl} alt="Dev Avatar" className="w-full h-full object-cover" />
                                ) : (
                                    <Shield className="w-16 h-16 text-gray-200" />
                                )}
                                <label className="absolute inset-0 bg-black/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer">
                                    {uploading ? (
                                        <div className="w-6 h-6 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                                    ) : (
                                        <Camera className="w-8 h-8 text-white" />
                                    )}
                                    <input type="file" className="hidden" accept="image/*" onChange={handleAvatarUpload} />
                                </label>
                            </div>

                            <h2 className="text-xl font-black text-gray-900 font-heading mb-1">{formData.name || currentDeveloper.username}</h2>
                            <span className="px-3 py-1 bg-orange-600 text-white rounded-full text-[10px] font-black uppercase tracking-widest mb-6 shadow-md shadow-orange-100">
                                {currentDeveloper.role} Access
                            </span>

                            <div className="w-full space-y-4 pt-6 border-t border-gray-50 mt-2">
                                <div className="flex justify-between items-center text-xs">
                                    <span className="font-bold text-gray-400 uppercase tracking-widest">System ID</span>
                                    <span className="font-mono text-gray-600">{currentDeveloper.username}</span>
                                </div>
                                <div className="flex justify-between items-center text-xs">
                                    <span className="font-bold text-gray-400 uppercase tracking-widest">Email</span>
                                    <span className="font-mono text-gray-600 text-[10px]">{currentDeveloper.email}</span>
                                </div>
                                <div className="flex justify-between items-center text-xs">
                                    <span className="font-bold text-gray-400 uppercase tracking-widest">Trust Level</span>
                                    <span className="text-orange-600 font-black">LEV-{currentDeveloper.accessLevel || '??'}</span>
                                </div>
                            </div>
                        </div>

                        <div className="bg-gray-900 p-8 rounded-[2.5rem] text-white">
                            <h3 className="text-xs font-black uppercase tracking-[0.2em] text-gray-500 mb-4">Core Competencies</h3>
                            <div className="flex flex-wrap gap-2">
                                {formData.skills ? formData.skills.split(',').map((skill: string, i: number) => (
                                    <span key={i} className="px-3 py-1 bg-white/10 rounded-lg text-[10px] font-bold border border-white/5">
                                        {skill.trim()}
                                    </span>
                                )) : <span className="text-gray-600 text-xs italic">No tech-stack defined</span>}
                            </div>
                        </div>
                    </div>

                    {/* Editor Area */}
                    <div className="md:col-span-2">
                        <div className="bg-white border border-gray-100 p-8 rounded-[2.5rem] shadow-sm">
                            <form onSubmit={handleSave} className="space-y-6">
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                    <div className="space-y-2">
                                        <label className="text-[10px] font-black text-gray-400 uppercase tracking-[0.2em] pl-1">Full Identity</label>
                                        <input
                                            type="text"
                                            value={formData.name}
                                            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                                            className="w-full px-5 py-4 bg-gray-50 border border-gray-100 rounded-2xl focus:border-orange-500 outline-none transition-all font-bold text-sm"
                                            placeholder="Operator Name"
                                        />
                                    </div>
                                    <div className="space-y-2">
                                        <label className="text-[10px] font-black text-gray-400 uppercase tracking-[0.2em] pl-1">Visual Hash (Avatar URL)</label>
                                        <div className="relative">
                                            <Camera className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                                            <input
                                                type="text"
                                                value={formData.avatarUrl}
                                                onChange={(e) => setFormData({ ...formData, avatarUrl: e.target.value })}
                                                className="w-full px-12 py-4 bg-gray-50 border border-gray-100 rounded-2xl focus:border-orange-500 outline-none transition-all font-bold text-sm"
                                                placeholder="https://images.jamps.ltd/..."
                                            />
                                        </div>
                                    </div>
                                </div>

                                <div className="space-y-2">
                                    <label className="text-[10px] font-black text-gray-400 uppercase tracking-[0.2em] pl-1">Operational Bio</label>
                                    <textarea
                                        value={formData.bio}
                                        onChange={(e) => setFormData({ ...formData, bio: e.target.value })}
                                        className="w-full px-5 py-4 bg-gray-50 border border-gray-100 rounded-2xl focus:border-orange-500 outline-none transition-all font-body text-sm h-32 resize-none"
                                        placeholder="Technical specialties and project focus..."
                                    />
                                </div>

                                <div className="space-y-2">
                                    <label className="text-[10px] font-black text-gray-400 uppercase tracking-[0.2em] pl-1">GitHub Nexus</label>
                                    <div className="relative">
                                        <Github className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                                        <input
                                            type="text"
                                            value={formData.githubUrl}
                                            onChange={(e) => setFormData({ ...formData, githubUrl: e.target.value })}
                                            className="w-full px-12 py-4 bg-gray-50 border border-gray-100 rounded-2xl focus:border-orange-500 outline-none transition-all font-bold text-sm"
                                            placeholder="github.com/username"
                                        />
                                    </div>
                                </div>

                                <div className="space-y-2">
                                    <label className="text-[10px] font-black text-gray-400 uppercase tracking-[0.2em] pl-1">Tech Stack (Comma Separated)</label>
                                    <div className="relative">
                                        <Briefcase className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                                        <input
                                            type="text"
                                            value={formData.skills}
                                            onChange={(e) => setFormData({ ...formData, skills: e.target.value })}
                                            className="w-full px-12 py-4 bg-gray-50 border border-gray-100 rounded-2xl focus:border-orange-500 outline-none transition-all font-bold text-sm"
                                            placeholder="React, Prisma, Rust, Cybersecurity"
                                        />
                                    </div>
                                </div>

                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                    <div className="space-y-2">
                                        <label className="text-[10px] font-black text-gray-400 uppercase tracking-[0.2em] pl-1">Location</label>
                                        <input
                                            type="text"
                                            value={formData.location}
                                            onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                                            className="w-full px-5 py-4 bg-gray-50 border border-gray-100 rounded-2xl focus:border-orange-500 outline-none transition-all font-bold text-sm"
                                            placeholder="San Francisco, CA"
                                        />
                                    </div>
                                    <div className="space-y-2">
                                        <label className="text-[10px] font-black text-gray-400 uppercase tracking-[0.2em] pl-1">Website</label>
                                        <input
                                            type="text"
                                            value={formData.website}
                                            onChange={(e) => setFormData({ ...formData, website: e.target.value })}
                                            className="w-full px-5 py-4 bg-gray-50 border border-gray-100 rounded-2xl focus:border-orange-500 outline-none transition-all font-bold text-sm"
                                            placeholder="https://..."
                                        />
                                    </div>
                                </div>

                                <div className="space-y-2">
                                    <label className="text-[10px] font-black text-gray-400 uppercase tracking-[0.2em] pl-1">WhatsApp Number</label>
                                    <div className="relative">
                                        <Terminal className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                                        <input
                                            type="text"
                                            value={formData.phoneNumber}
                                            onChange={(e) => setFormData({ ...formData, phoneNumber: e.target.value })}
                                            className="w-full px-12 py-4 bg-gray-50 border border-gray-100 rounded-2xl focus:border-orange-500 outline-none transition-all font-bold text-sm"
                                            placeholder="+1234567890 (Include Country Code)"
                                        />
                                    </div>
                                    <p className="text-[10px] text-gray-400 italic pl-1">Used for code review alerts and system security notifications.</p>
                                </div>

                                {message.text && (
                                    <motion.div
                                        initial={{ opacity: 0, x: -10 }}
                                        animate={{ opacity: 1, x: 0 }}
                                        className={`p-4 rounded-2xl text-[10px] font-black uppercase tracking-widest border ${message.type === 'success' ? 'bg-green-50 text-green-700 border-green-100' : 'bg-red-50 text-red-700 border-red-100'}`}
                                    >
                                        {message.text}
                                    </motion.div>
                                )}

                                <div className="flex gap-4">
                                    <button
                                        type="button"
                                        onClick={handleTestWhatsApp}
                                        disabled={testingWA || !formData.phoneNumber}
                                        className="flex-1 flex items-center justify-center gap-3 py-4 bg-white border-2 border-orange-100 text-orange-600 rounded-2xl font-black uppercase tracking-widest hover:bg-orange-50 transition-all active:scale-[0.98] disabled:opacity-50"
                                    >
                                        {testingWA ? (
                                            <div className="w-5 h-5 border-2 border-orange-600/30 border-t-orange-600 rounded-full animate-spin"></div>
                                        ) : (
                                            <>
                                                <RefreshCw className="w-4 h-4" />
                                                <span>Test WA</span>
                                            </>
                                        )}
                                    </button>

                                    <button
                                        type="submit"
                                        disabled={saving}
                                        className="flex-[2] flex items-center justify-center gap-3 py-4 bg-orange-600 text-white rounded-2xl font-black uppercase tracking-widest hover:bg-orange-700 transition-all shadow-xl shadow-orange-100 active:scale-[0.98] disabled:opacity-50"
                                    >
                                        {saving ? (
                                            <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                                        ) : (
                                            <>
                                                <Save className="w-4 h-4" />
                                                <span>Save & Sync Identity</span>
                                            </>
                                        )}
                                    </button>
                                </div>
                            </form>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
