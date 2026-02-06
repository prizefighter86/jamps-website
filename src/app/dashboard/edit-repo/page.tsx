'use client';

import { useState, useEffect } from 'react';
import { Search, Settings, Package, X, Upload, Lock, Trash2, FileText, CheckCircle2, AlertTriangle, RefreshCw } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useSession } from 'next-auth/react';

interface Repository {
    name: string;
    originalName: string; // The real GitHub repo name
    description: string;
    url: string;
    updated_at: string;
    tech: string;
    isOwner: boolean;
    hasOwner: boolean;
    ownerId?: string;
    metadata?: {
        owner?: string;
        customName?: string;
        additionalInfo?: string;
        imageUrl?: string;
        tags?: string[];
    };
}

interface RepoFile {
    name: string;
    path: string;
    sha: string;
    size: number;
    type: 'file' | 'dir';
}

export default function EditRepoPage() {
    const { data: session } = useSession();
    const [repos, setRepos] = useState<Repository[]>([]);
    const [loading, setLoading] = useState(true);
    const [searchQuery, setSearchQuery] = useState('');
    const [selectedRepo, setSelectedRepo] = useState<Repository | null>(null);
    const [isEditing, setIsEditing] = useState(false);

    // Edit Form State
    const [editForm, setEditForm] = useState({
        customName: '',
        description: '', // Maps to GitHub description + additionalInfo
    });

    // File Management State
    const [repoFiles, setRepoFiles] = useState<RepoFile[]>([]);
    const [loadingFiles, setLoadingFiles] = useState(false);
    const [uploadingFile, setUploadingFile] = useState(false);
    const [pendingUploads, setPendingUploads] = useState<{ path: string, content: string }[]>([]);
    const [pendingDeletes, setPendingDeletes] = useState<{ path: string, sha: string }[]>([]);

    // Operation State
    const [isSaving, setIsSaving] = useState(false);
    const [isDeleting, setIsDeleting] = useState(false);
    const [confirmDelete, setConfirmDelete] = useState(false);

    // Fetch Data
    const fetchData = async () => {
        try {
            setLoading(true);
            const timestamp = new Date().getTime();
            const repoRes = await fetch(`/api/developer/repos?t=${timestamp}`);

            if (!repoRes.ok) {
                const errorData = await repoRes.json().catch(() => ({}));
                console.error('API Error:', repoRes.status, errorData);
                if (repoRes.status === 401) {
                    alert('Session expired or invalid. Please log out and log back in.');
                }
                throw new Error(errorData.error || `Failed to fetch repositories (${repoRes.status})`);
            }

            const repoData: Repository[] = await repoRes.json();
            setRepos(repoData);
        } catch (error) {
            console.error('Error fetching data:', error);
        } finally {
            setLoading(false);
        }
    };

    const fetchFiles = async (repoName: string) => {
        setLoadingFiles(true);
        try {
            const res = await fetch(`/api/developer/repos/${repoName}/contents?t=${new Date().getTime()}`);
            if (res.ok) {
                const data = await res.json();
                if (Array.isArray(data)) {
                    setRepoFiles(data);
                } else if (data && data.items) {
                    setRepoFiles(data.items);
                }
            }
        } catch (e) {
            console.error('Failed to fetch files', e);
        } finally {
            setLoadingFiles(false);
        }
    };

    useEffect(() => {
        if (session) fetchData();
    }, [session]);

    const handleEdit = (repo: Repository) => {
        // [User Request] Rebranding non-owned modules as "Unclaimed" for collaborative visibility
        // If it's owned by someone else but we want it to "show as unclaimed", we allow the edit interface
        setSelectedRepo(repo);
        setEditForm({
            customName: repo.name, // The backend now provides the display name in the 'name' field
            description: repo.description || '',
        });
        setPendingUploads([]);
        setPendingDeletes([]);
        setConfirmDelete(false);
        fetchFiles(repo.originalName); // Pass original GitHub name
        setIsEditing(true);
    };

    const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (!selectedRepo || !e.target.files?.[0]) return;
        setUploadingFile(true);
        const file = e.target.files[0];

        try {
            const reader = new FileReader();
            reader.readAsDataURL(file);
            reader.onload = async () => {
                const base64 = (reader.result as string).split(',')[1];

                // Add to Pending Uploads
                setPendingUploads(prev => [...prev.filter(u => u.path !== file.name), { path: file.name, content: base64 }]);

                // Update Local UI List
                setRepoFiles(prev => [
                    ...prev.filter(f => f.name !== file.name),
                    {
                        name: file.name,
                        path: file.name,
                        sha: 'PENDING',
                        size: file.size,
                        type: 'file'
                    }
                ]);

                setUploadingFile(false);
            };
        } catch (e) {
            setUploadingFile(false);
        }
    };

    const handleFileDelete = async (file: RepoFile) => {
        if (!selectedRepo) return;

        // Update Local UI
        setRepoFiles(prev => prev.filter(f => f.path !== file.path));

        if (file.sha === 'PENDING') {
            // Just remove from pending uploads
            setPendingUploads(prev => prev.filter(u => u.path !== file.path));
        } else {
            // Mark for deletion
            setPendingDeletes(prev => [...prev, { path: file.path, sha: file.sha }]);
        }
    };

    const removePendingUpload = (index: number) => {
        setPendingUploads(prev => prev.filter((_, i) => i !== index));
        // Also remove from repoFiles if it was added there as a PENDING file
        setRepoFiles(prev => prev.filter(f => f.sha !== 'PENDING' || f.path !== pendingUploads[index].path));
    };


    const handleSave = async () => {
        if (!selectedRepo) return;
        setIsSaving(true);
        try {
            const res = await fetch(`/api/developer/repos/${selectedRepo.originalName}`, {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    customName: editForm.customName,
                    additionalInfo: editForm.description,
                    files: pendingUploads,
                    deletions: pendingDeletes
                })
            });

            if (res.ok) {
                setIsEditing(false);
                setSelectedRepo(null);
                setPendingUploads([]);
                setPendingDeletes([]);
                await fetchData();
            } else {
                const data = await res.json();
                alert(data.error || 'Failed to update tool.');
            }
        } catch (e) {
            console.error('Save failed', e);
            alert('An error occurred during save.');
        } finally {
            setIsSaving(false);
        }
    };

    const handleRepoDelete = async () => {
        if (!selectedRepo) return;
        setIsDeleting(true);
        try {
            const res = await fetch(`/api/developer/repos/${selectedRepo.originalName}`, {
                method: 'DELETE'
            });
            if (res.ok) {
                setIsEditing(false);
                setSelectedRepo(null);
                await fetchData();
            } else {
                alert('Failed to delete repository.');
            }
        } catch (e) {
            console.error('Repo delete failed', e);
        } finally {
            setIsDeleting(false);
        }
    };

    const filteredRepos = repos.filter(repo => {
        // [User Request] Allow visibility of all modules in Management, but distinguish ownership visually
        // if (!repo.isOwner && repo.hasOwner) return false;

        const lowQuery = searchQuery.toLowerCase();
        return (
            repo.name.toLowerCase().includes(lowQuery) ||
            repo.originalName.toLowerCase().includes(lowQuery) ||
            (repo.description || '').toLowerCase().includes(lowQuery)
        );
    });

    return (
        <div className="max-w-6xl mx-auto min-h-screen">
            <div className="mb-8 border-b-2 border-dashed border-gray-300 pb-4 flex justify-between items-end">
                <div>
                    <h2 className="text-3xl font-bold text-purple-900 font-heading tracking-tight uppercase">Manage Your Tools</h2>
                    <p className="text-gray-500 font-body italic mt-2">Update your tool's settings or remove them from the hub.</p>
                </div>
                <button
                    onClick={fetchData}
                    disabled={loading}
                    className="p-3 bg-purple-50 text-purple-600 rounded-xl hover:bg-purple-100 transition-all flex items-center gap-2 text-xs font-black uppercase tracking-widest disabled:opacity-50"
                >
                    <RefreshCw size={16} className={loading ? 'animate-spin' : ''} />
                    Refresh List
                </button>
            </div>

            {/* Search Bar */}
            <div className="relative mb-12 max-w-2xl">
                <Search className="absolute left-6 top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5" />
                <input
                    type="text"
                    placeholder="Search your tools..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full pl-14 pr-6 py-5 bg-white border border-gray-200 rounded-2xl text-sm font-bold focus:ring-4 focus:ring-purple-100 focus:border-purple-300 transition-all outline-none shadow-sm"
                />
            </div>

            {/* Content Area */}
            {loading ? (
                <div className="flex flex-col items-center justify-center py-20 opacity-50">
                    <div className="w-12 h-12 border-4 border-purple-200 border-t-purple-800 rounded-full animate-spin mb-4"></div>
                    <p className="font-heading text-sm text-purple-900">Loading Index...</p>
                </div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {filteredRepos.map(repo => {
                        const canEdit = true; // [User Request] Allow interaction with all modules in this view
                        return (
                            <div key={repo.originalName} className={`group bg-white p-6 rounded-2xl shadow-sm border border-gray-100 transition-all duration-300 flex flex-col items-start ${canEdit ? 'hover:border-purple-200 hover:shadow-lg cursor-pointer' : 'opacity-70 cursor-not-allowed'}`}>
                                <div className="flex items-center gap-4 mb-4 w-full">
                                    <div className={`p-3 rounded-xl transition-colors ${canEdit ? 'bg-purple-50 text-purple-600 group-hover:bg-purple-600 group-hover:text-white' : 'bg-gray-100 text-gray-400'}`}>
                                        <Package size={24} />
                                    </div>
                                    <div className="flex-1 min-w-0">
                                        <h3 className={`text-lg font-black truncate transition-colors ${canEdit ? 'text-gray-800 group-hover:text-purple-900' : 'text-gray-500'}`}>
                                            {repo.name}
                                        </h3>
                                        <div className="flex items-center gap-2 text-xs font-bold text-gray-400 uppercase tracking-widest mt-1">
                                            <span>{repo.tech}</span>
                                            <span className="w-1 h-1 bg-gray-300 rounded-full"></span>
                                            {repo.hasOwner ? (repo.isOwner ? <span className="text-green-600">Owned by You</span> : <span className="text-blue-500">Unclaimed</span>) : <span className="text-blue-500">Unclaimed</span>}
                                            {repo.hasOwner && <span className="text-[8px] opacity-30 select-none">({repo.ownerId?.substring(0, 5)}...)</span>}
                                        </div>
                                    </div>
                                    <button
                                        onClick={(e) => { e.stopPropagation(); canEdit && handleEdit(repo); }}
                                        disabled={!canEdit}
                                        className={`p-2 transition-colors ${canEdit ? 'text-gray-400 hover:text-purple-600' : 'text-gray-300'}`}
                                    >
                                        {canEdit ? <Settings size={18} /> : <Lock size={18} />}
                                    </button>
                                </div>
                                <p className="text-sm text-gray-600 leading-relaxed line-clamp-2 mb-4">
                                    {repo.description}
                                </p>
                            </div>
                        );
                    })}

                    {filteredRepos.length === 0 && !loading && (
                        <div className="col-span-full py-20 text-center opacity-40">
                            <Package size={48} className="mx-auto mb-4 text-gray-300" />
                            <p className="font-heading text-sm uppercase tracking-widest text-gray-400">No Modules Found</p>
                        </div>
                    )}
                </div>
            )}

            {/* Edit Modal */}
            <AnimatePresence>
                {isEditing && selectedRepo && (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/40 backdrop-blur-md"
                    >
                        <motion.div
                            initial={{ scale: 0.95, opacity: 0, y: 20 }}
                            animate={{ scale: 1, opacity: 1, y: 0 }}
                            className="bg-white rounded-[2.5rem] w-full max-w-2xl shadow-2xl border border-purple-200 overflow-hidden max-h-[90vh] flex flex-col"
                        >
                            {/* Header */}
                            <div className="p-8 pb-4 border-b border-gray-100 flex justify-between items-center">
                                <div className="flex items-center gap-4">
                                    <div className="w-12 h-12 bg-purple-50 rounded-2xl flex items-center justify-center text-purple-600 shadow-inner">
                                        <Settings size={24} />
                                    </div>
                                    <div>
                                        <h2 className="text-2xl font-black text-gray-900 uppercase tracking-tight">Tool Settings</h2>
                                        <p className="text-xs font-bold text-gray-400 uppercase tracking-widest">ID: {selectedRepo.originalName}</p>
                                    </div>
                                </div>
                                <button
                                    onClick={() => setIsEditing(false)}
                                    className="p-3 hover:bg-gray-100 rounded-2xl transition-colors text-gray-400"
                                >
                                    <X size={24} />
                                </button>
                            </div>

                            <div className="p-8 overflow-y-auto custom-scrollbar space-y-8 flex-1">
                                {/* Section 1: Core Metadata */}
                                <section className="space-y-4">
                                    <h3 className="text-xs font-black text-purple-900 uppercase tracking-widest border-b border-purple-100 pb-2">Tool Details</h3>

                                    <div className="space-y-2">
                                        <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Tool Name</label>
                                        <input
                                            type="text"
                                            value={editForm.customName}
                                            onChange={(e) => setEditForm(prev => ({ ...prev, customName: e.target.value }))}
                                            className="w-full px-5 py-3 bg-white border border-gray-200 rounded-xl text-sm font-bold focus:ring-2 focus:ring-purple-100 focus:border-purple-300 outline-none transition-all"
                                            placeholder="Public Module Name..."
                                        />
                                    </div>

                                    <div className="space-y-2">
                                        <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Description</label>
                                        <textarea
                                            value={editForm.description}
                                            onChange={(e) => setEditForm(prev => ({ ...prev, description: e.target.value }))}
                                            className="w-full px-5 py-3 bg-white border border-gray-200 rounded-xl text-sm font-medium focus:ring-2 focus:ring-purple-100 focus:border-purple-300 outline-none min-h-[100px] resize-none transition-all"
                                            placeholder="What does this module do?"
                                        />
                                    </div>
                                </section>

                                {/* Section 2: File Management */}
                                <section className="space-y-4">
                                    <div className="flex justify-between items-end border-b border-purple-100 pb-2">
                                        <h3 className="text-xs font-black text-purple-900 uppercase tracking-widest">Repository Artifacts</h3>
                                        <label className="flex items-center gap-2 px-3 py-1.5 bg-purple-600 text-white rounded-lg text-[10px] font-black uppercase tracking-widest cursor-pointer hover:bg-purple-700 transition-all shadow-sm">
                                            <Upload size={12} /> Add File
                                            <input type="file" className="hidden" onChange={handleFileUpload} disabled={uploadingFile} />
                                        </label>
                                    </div>

                                    <div className="space-y-2 max-h-[300px] overflow-y-auto px-1 custom-scrollbar">
                                        {loadingFiles ? (
                                            <div className="py-8 flex flex-col items-center justify-center opacity-30">
                                                <RefreshCw size={24} className="animate-spin text-purple-600 mb-2" />
                                                <p className="text-[10px] font-bold uppercase tracking-widest">Accessing Remote Files...</p>
                                            </div>
                                        ) : repoFiles.length === 0 ? (
                                            <div className="py-8 text-center bg-gray-50 rounded-xl border border-dashed border-gray-200">
                                                <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">No artifacts found</p>
                                            </div>
                                        ) : (
                                            repoFiles.map((file, i) => (
                                                <div key={i} className="flex items-center justify-between p-3 bg-white border border-gray-100 rounded-xl hover:border-purple-200 transition-all group">
                                                    <div className="flex items-center gap-3 min-w-0">
                                                        {file.type === 'dir' ? <Package size={16} className="text-purple-400" /> : <FileText size={16} className="text-gray-400" />}
                                                        <div className="min-w-0">
                                                            <p className={`text-xs font-bold truncate ${file.sha === 'PENDING' ? 'text-green-600' : 'text-gray-700'}`}>
                                                                {file.name}
                                                                {file.sha === 'PENDING' && <span className="ml-2 text-[8px] italic opacity-70">(New)</span>}
                                                            </p>
                                                            <p className="text-[8px] font-bold text-gray-400 uppercase tracking-widest">{(file.size / 1024).toFixed(1)} KB</p>
                                                        </div>
                                                    </div>
                                                    <button
                                                        onClick={() => handleFileDelete(file)}
                                                        className="p-2 text-gray-300 hover:text-red-500 transition-colors"
                                                    >
                                                        <Trash2 size={14} />
                                                    </button>
                                                </div>
                                            ))
                                        )}
                                    </div>
                                </section>


                                {/* Section 3: Danger Zone */}
                                <section className="pt-6 border-t border-gray-100">
                                    {!confirmDelete ? (
                                        <button
                                            onClick={() => setConfirmDelete(true)}
                                            className="w-full py-3 bg-red-50 text-red-600 font-black text-xs uppercase tracking-widest rounded-xl hover:bg-red-100 transition-colors flex items-center justify-center gap-2"
                                        >
                                            <Trash2 size={16} /> Remove Tool
                                        </button>
                                    ) : (
                                        <div className="bg-red-50 p-4 rounded-xl text-center space-y-3">
                                            <div className="flex items-center justify-center text-red-600 gap-2 font-bold uppercase text-xs">
                                                <AlertTriangle size={16} /> Confirm Deletion?
                                            </div>
                                            <p className="text-xs text-red-800">This action is irreversible. All files and metadata will be destroyed.</p>
                                            <div className="flex gap-3 justify-center">
                                                <button
                                                    onClick={() => setConfirmDelete(false)}
                                                    className="px-4 py-2 bg-white text-gray-600 text-xs font-bold rounded-lg shadow-sm hover:bg-gray-50"
                                                >
                                                    Cancel
                                                </button>
                                                <button
                                                    onClick={handleRepoDelete}
                                                    disabled={isDeleting}
                                                    className="px-4 py-2 bg-red-600 text-white text-xs font-bold rounded-lg shadow-sm hover:bg-red-700 flex items-center gap-2"
                                                >
                                                    {isDeleting && <div className="w-3 h-3 border-2 border-white border-t-transparent rounded-full animate-spin"></div>}
                                                    Yes, Delete It
                                                </button>
                                            </div>
                                        </div>
                                    )}
                                </section>
                            </div>

                            {/* Footer */}
                            <div className="p-6 border-t border-gray-100 bg-gray-50/50 flex gap-4">
                                <button
                                    onClick={() => setConfirmDelete(true)}
                                    className="p-4 bg-red-50 text-red-600 rounded-2xl hover:bg-red-100 transition-all flex items-center justify-center shadow-sm"
                                    title="Remove Tool"
                                >
                                    <Trash2 size={24} />
                                </button>
                                <button
                                    onClick={handleSave}
                                    disabled={isSaving}
                                    className="flex-1 py-4 bg-purple-600 hover:bg-purple-700 text-white rounded-2xl font-black text-sm uppercase tracking-widest shadow-lg shadow-purple-100 transition-all active:scale-95 disabled:opacity-50 flex items-center justify-center gap-2"
                                >
                                    {isSaving ? (
                                        <>
                                            <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                                            <span>Saving Changes...</span>
                                        </>
                                    ) : (
                                        <>
                                            <CheckCircle2 size={20} />
                                            <span>Commit Changes</span>
                                        </>
                                    )}
                                </button>
                            </div>
                        </motion.div>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
}
