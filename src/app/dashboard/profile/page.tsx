'use client';

import { useState, useEffect } from 'react';
import { useSession } from 'next-auth/react';
import { motion } from 'framer-motion';
import { User, MapPin, Globe, Mail, Save, UserCircle, Camera, RefreshCw } from 'lucide-react';

export default function UserProfilePage() {
    const { data: session } = useSession();
    const [profile, setProfile] = useState<any>(null);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [message, setMessage] = useState({ type: '', text: '' });

    const [formData, setFormData] = useState({
        name: '',
        bio: '',
        location: '',
        website: '',
        avatarUrl: '',
        githubUrl: '',
        skills: '',
        phoneNumber: '',
    });

    const [uploading, setUploading] = useState(false);
    const [refreshing, setRefreshing] = useState(false);

    useEffect(() => {
        fetchProfile();
    }, []);

    // Auto-refresh every minute
    useEffect(() => {
        const interval = setInterval(() => {
            fetchProfile(true); // Silent refresh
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
                setMessage({ type: 'success', text: 'Image uploaded. Click save to persist change.' });
            } else {
                setMessage({ type: 'error', text: 'Failed to upload image.' });
            }
        } catch (error) {
            setMessage({ type: 'error', text: 'Error uploading image.' });
        } finally {
            setUploading(false);
        }
    };

    const fetchProfile = async (silent = false) => {
        if (!silent) setLoading(true);
        try {
            const res = await fetch('/api/user/profile');
            const data = await res.json();
            if (res.ok) {
                setProfile(data);
                setFormData({
                    name: data.name || '',
                    bio: data.bio || '',
                    location: data.location || '',
                    website: data.website || '',
                    avatarUrl: data.avatarUrl || '',
                    githubUrl: data.githubUrl || '',
                    skills: data.skills || '',
                    phoneNumber: data.phoneNumber || ''
                });
            }
        } catch (error) {
            console.error('Error fetching profile:', error);
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    };

    const handleManualRefresh = async () => {
        setRefreshing(true);
        await fetchProfile();
    };

    const handleSave = async (e: React.FormEvent) => {
        e.preventDefault();
        setSaving(true);
        setMessage({ type: '', text: '' });

        try {
            const res = await fetch('/api/user/profile', {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(formData),
            });

            if (res.ok) {
                setMessage({ type: 'success', text: 'Profile updated successfully!' });
                fetchProfile();
            } else {
                setMessage({ type: 'error', text: 'Failed to update profile.' });
            }
        } catch (error) {
            setMessage({ type: 'error', text: 'An error occurred.' });
        } finally {
            setSaving(false);
        }
    };

    if (loading) return (
        <div className="flex items-center justify-center h-full">
            <div className="w-12 h-12 border-4 border-purple-900/10 border-t-purple-900 rounded-full animate-spin"></div>
        </div>
    );

    // Access control: Only allow authenticated users to view their own profile
    if (!session?.user?.email) {
        return (
            <div className="flex items-center justify-center h-full">
                <div className="text-center">
                    <h2 className="text-2xl font-bold text-gray-900 mb-2">Access Denied</h2>
                    <p className="text-gray-600">You must be logged in to view this profile.</p>
                </div>
            </div>
        );
    }

    if (!profile) {
        return (
            <div className="flex items-center justify-center h-full">
                <div className="text-center">
                    <h2 className="text-2xl font-bold text-gray-900 mb-2">Profile Not Found</h2>
                    <p className="text-gray-600">Unable to load profile data.</p>
                </div>
            </div>
        );
    }

    return (
        <div className="max-w-4xl mx-auto py-8">
            <div className="grid md:grid-cols-3 gap-8">
                {/* Profile Card */}
                <div className="md:col-span-1 space-y-6">
                    <div className="bg-white/60 backdrop-blur-md border border-gray-900/5 p-8 rounded-3xl shadow-sm relative overflow-hidden text-center">
                        <div className="absolute top-0 left-0 w-full h-24 bg-purple-900/5"></div>

                        <div className="relative z-10 mx-auto w-32 h-32 mb-6 rounded-full border-4 border-white shadow-lg overflow-hidden bg-gray-100 flex items-center justify-center group">
                            {formData.avatarUrl ? (
                                <img src={formData.avatarUrl} alt="Avatar" className="w-full h-full object-cover" />
                            ) : (
                                <UserCircle className="w-20 h-20 text-gray-300" />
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

                        <h2 className="text-2xl font-bold text-gray-900 font-heading">{formData.name || profile.username}</h2>
                        <p className="text-gray-500 text-sm mb-4 font-body">@{profile.username}</p>

                        <div className="space-y-3 pt-6 border-t border-gray-100 mt-6">
                            <div className="flex items-center gap-3 text-gray-600 text-sm">
                                <Mail className="w-4 h-4 text-purple-600" />
                                <span>{profile.email}</span>
                            </div>
                            {formData.location && (
                                <div className="flex items-center gap-3 text-gray-600 text-sm">
                                    <MapPin className="w-4 h-4 text-purple-600" />
                                    <span>{formData.location}</span>
                                </div>
                            )}
                            {formData.website && (
                                <div className="flex items-center gap-3 text-gray-600 text-sm">
                                    <Globe className="w-4 h-4 text-purple-600" />
                                    <a href={formData.website} target="_blank" rel="noopener noreferrer" className="hover:text-purple-900 truncate">
                                        {formData.website.replace(/^https?:\/\//, '')}
                                    </a>
                                </div>
                            )}
                        </div>
                    </div>
                </div>

                {/* Edit Form */}
                <div className="md:col-span-2">
                    <div className="bg-white/60 backdrop-blur-md border border-gray-900/5 p-8 rounded-3xl shadow-sm">
                        <div className="mb-8 flex justify-between items-center">
                            <div>
                                <h2 className="text-2xl font-bold text-gray-900 font-heading">Your Profile</h2>
                                <p className="text-gray-500 text-sm">Update your information so others can find you.</p>
                            </div>
                            <button
                                onClick={handleManualRefresh}
                                disabled={refreshing}
                                className="p-3 bg-white border border-gray-200 text-gray-400 hover:text-purple-600 rounded-xl transition-all shadow-sm active:scale-95 disabled:opacity-50"
                                title="Refresh profile data"
                            >
                                <RefreshCw className={`w-5 h-5 ${refreshing ? 'animate-spin' : ''}`} />
                            </button>
                        </div>

                        <form onSubmit={handleSave} className="space-y-6">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                <div className="space-y-2">
                                    <label className="text-xs font-black text-gray-400 uppercase tracking-widest pl-1">Display Name</label>
                                    <input
                                        type="text"
                                        value={formData.name}
                                        onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                                        className="w-full px-4 py-3 bg-white/50 border border-gray-200 rounded-xl focus:border-purple-500 outline-none transition-all font-body"
                                        placeholder="Full Name"
                                    />
                                </div>
                                <div className="space-y-2">
                                    <label className="text-xs font-black text-gray-400 uppercase tracking-widest pl-1">Profile Photo (URL)</label>
                                    <input
                                        type="text"
                                        value={formData.avatarUrl}
                                        onChange={(e) => setFormData({ ...formData, avatarUrl: e.target.value })}
                                        className="w-full px-4 py-3 bg-white/50 border border-gray-200 rounded-xl focus:border-purple-500 outline-none transition-all font-body"
                                        placeholder="https://..."
                                    />
                                </div>
                            </div>

                            <div className="space-y-2">
                                <label className="text-xs font-black text-gray-400 uppercase tracking-widest pl-1">Bio</label>
                                <textarea
                                    value={formData.bio}
                                    onChange={(e) => setFormData({ ...formData, bio: e.target.value })}
                                    className="w-full px-4 py-3 bg-white/50 border border-gray-200 rounded-xl focus:border-purple-500 outline-none transition-all font-body h-32 resize-none"
                                    placeholder="Tell us about yourself..."
                                />
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                <div className="space-y-2">
                                    <label className="text-xs font-black text-gray-400 uppercase tracking-widest pl-1">Location</label>
                                    <input
                                        type="text"
                                        value={formData.location}
                                        onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                                        className="w-full px-4 py-3 bg-white/50 border border-gray-200 rounded-xl focus:border-purple-500 outline-none transition-all font-body"
                                        placeholder="San Francisco, CA"
                                    />
                                </div>
                                <div className="space-y-2">
                                    <label className="text-xs font-black text-gray-400 uppercase tracking-widest pl-1">Website</label>
                                    <input
                                        type="text"
                                        value={formData.website}
                                        onChange={(e) => setFormData({ ...formData, website: e.target.value })}
                                        className="w-full px-4 py-3 bg-white/50 border border-gray-200 rounded-xl focus:border-purple-500 outline-none transition-all font-body"
                                        placeholder="https://..."
                                    />
                                </div>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                <div className="space-y-2">
                                    <label className="text-xs font-black text-gray-400 uppercase tracking-widest pl-1">GitHub URL</label>
                                    <input
                                        type="text"
                                        value={formData.githubUrl}
                                        onChange={(e) => setFormData({ ...formData, githubUrl: e.target.value })}
                                        className="w-full px-4 py-3 bg-white/50 border border-gray-200 rounded-xl focus:border-purple-500 outline-none transition-all font-body"
                                        placeholder="github.com/username"
                                    />
                                </div>
                                <div className="space-y-2">
                                    <label className="text-xs font-black text-gray-400 uppercase tracking-widest pl-1">Skills</label>
                                    <input
                                        type="text"
                                        value={formData.skills}
                                        onChange={(e) => setFormData({ ...formData, skills: e.target.value })}
                                        className="w-full px-4 py-3 bg-white/50 border border-gray-200 rounded-xl focus:border-purple-500 outline-none transition-all font-body"
                                        placeholder="React, Node.js, Python"
                                    />
                                </div>
                            </div>

                            <div className="space-y-2">
                                <label className="text-xs font-black text-gray-400 uppercase tracking-widest pl-1">Phone Number (WhatsApp)</label>
                                <input
                                    type="text"
                                    value={formData.phoneNumber}
                                    onChange={(e) => setFormData({ ...formData, phoneNumber: e.target.value })}
                                    className="w-full px-4 py-3 bg-white/50 border border-gray-200 rounded-xl focus:border-purple-500 outline-none transition-all font-body"
                                    placeholder="+1234567890"
                                />
                                <p className="text-[10px] text-gray-400 italic pl-1">Include country code (e.g., +1 for USA) to receive important notifications.</p>
                            </div>

                            {message.text && (
                                <motion.div
                                    initial={{ opacity: 0, y: 10 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    className={`p-4 rounded-xl text-sm font-medium ${message.type === 'success' ? 'bg-emerald-50 text-emerald-700 border border-emerald-100' : 'bg-red-50 text-red-700 border border-red-100'}`}
                                >
                                    {message.text}
                                </motion.div>
                            )}
                            <button
                                type="submit"
                                disabled={saving}
                                className="w-full flex items-center justify-center gap-2 py-4 bg-purple-900 text-white rounded-2xl font-bold hover:bg-purple-800 transition-all shadow-lg shadow-purple-900/20 active:scale-[0.98] disabled:opacity-50"
                            >
                                {saving ? (
                                    <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                                ) : (
                                    <>
                                        <Save className="w-5 h-5" />
                                        <span>Save & Sync Identity</span>
                                    </>
                                )}
                            </button>
                        </form>
                    </div>
                </div>
            </div>
        </div >
    );
}
