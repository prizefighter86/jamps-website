'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
    ShoppingBag, Tag, Info, Edit, Upload, X, Save,
    ExternalLink, Package, Search, Filter, User,
    BarChart2, Star, Clock, Heart, Bookmark, Check, Download
} from 'lucide-react';
import { useSession } from 'next-auth/react';
import Image from 'next/image';

// Types
interface Repository {
    name: string;
    originalName: string;
    description: string;
    url: string;
    updated_at: string;
    tech: string;
    isOwner?: boolean;
    hasOwner?: boolean;
    ownerId?: string;
    authorName?: string;
    imageUrl?: string | null;
}

interface ProductMetadata {
    imageUrl?: string;
    additionalInfo?: string;
    customName?: string;
    tags?: string[];
    owner?: string;
    authorName?: string;
    likeCount?: number;
    wishlistCount?: number;
}

interface UserInteractions {
    isLiked?: boolean;
    isWishlisted?: boolean;
}

interface Product extends Repository {
    metadata?: ProductMetadata;
    interactions?: UserInteractions;
}

export default function StorePage() {
    const { data: session } = useSession();
    const [allProducts, setAllProducts] = useState<Product[]>([]);
    const [loading, setLoading] = useState(true);
    const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
    const [isEditing, setIsEditing] = useState(false);

    // Filtering State
    const [searchQuery, setSearchQuery] = useState('');
    const [categorySearch, setCategorySearch] = useState('');
    const [activeTab, setActiveTab] = useState<'all' | 'my' | 'likes' | 'wishlist'>('all');
    const [selectedTag, setSelectedTag] = useState<string | null>(null);
    const [downloading, setDownloading] = useState<string | null>(null);

    // Edit Form State
    const [editForm, setEditForm] = useState<ProductMetadata>({});
    const [newTag, setNewTag] = useState('');
    const [isUploading, setIsUploading] = useState(false);

    // Fetch All Data
    const fetchData = async (silent = false) => {
        try {
            if (!silent) setLoading(true);
            // 1. Fetch GitHub Repos
            const repoRes = await fetch('/api/developer/repos');
            if (!repoRes.ok) throw new Error('Failed to fetch repositories');
            const repos: Repository[] = await repoRes.json();

            // 2. Fetch Server Metadata
            const metaRes = await fetch('/api/store/metadata');
            const metaData = metaRes.ok ? await metaRes.json() : { metadata: [], interactions: [] };

            // 3. Merge data
            const enriched = repos
                .map(repo => {
                    const meta = metaData.metadata?.find((m: any) =>
                        (m.repoName || '').toLowerCase() === (repo.originalName || '').toLowerCase()
                    ) || {};
                    const inter = metaData.interactions?.find((i: any) =>
                        (i.repoName || '').toLowerCase() === (repo.originalName || '').toLowerCase()
                    ) || {};

                    return {
                        ...repo,
                        metadata: {
                            ...meta,
                            tags: meta.tags || [],
                            imageUrl: meta.imageUrl || repo.imageUrl || null,
                            customName: meta.customName || repo.name,
                            additionalInfo: meta.additionalInfo || repo.description,
                            owner: meta.owner || repo.ownerId || null,
                            authorName: repo.authorName || 'JAMPS System',
                            likeCount: meta.likeCount || 0,
                            wishlistCount: meta.wishlistCount || 0
                        },
                        interactions: {
                            isLiked: Boolean(inter.isLiked),
                            isWishlisted: Boolean(inter.isWishlisted)
                        },
                        // Preserve server-side ownership flags
                        isOwner: repo.isOwner,
                        hasOwner: repo.hasOwner
                    };
                });

            setAllProducts(enriched);
        } catch (error) {
            console.error('Error fetching store data:', error);
        } finally {
            if (!silent) setLoading(false);
        }
    };

    useEffect(() => {
        fetchData();
    }, []);

    // Filter Logic - Memoized to prevent disappearing products
    const filteredProducts = useMemo(() => {
        return allProducts.filter(product => {
            const matchesSearch =
                (product.metadata?.customName || product.name || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
                (product.metadata?.additionalInfo || product.description || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
                (product.tech || '').toLowerCase().includes(searchQuery.toLowerCase());

            const matchesTag = selectedTag ? product.metadata?.tags?.includes(selectedTag) : true;

            let matchesTab = true;
            if (activeTab === 'my') {
                // Trust server-provided isOwner flag
                matchesTab = product.isOwner === true;
            } else if (activeTab === 'likes') {
                matchesTab = product.interactions?.isLiked === true;
            } else if (activeTab === 'wishlist') {
                matchesTab = product.interactions?.isWishlisted === true;
            }

            return matchesSearch && matchesTag && matchesTab;
        });
    }, [allProducts, searchQuery, selectedTag, activeTab]);

    const handleDownload = async (repoName: string) => {
        setDownloading(repoName);
        try {
            const response = await fetch(`/api/products/download?repo=${repoName}`);
            if (!response.ok) throw new Error('Failed to download product');
            const blob = await response.blob();
            const url = window.URL.createObjectURL(blob);
            const link = document.createElement('a');
            link.href = url;
            link.download = `${repoName}.zip`;
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            window.URL.revokeObjectURL(url);
        } catch (error) {
            console.error('Download failed', error);
            alert('Failed to initiate download');
        } finally {
            setDownloading(null);
        }
    };

    const allTags = useMemo(() => {
        const tags = new Set<string>();
        allProducts.forEach(p => {
            p.metadata?.tags?.forEach(t => tags.add(t));
        });
        return Array.from(tags).sort();
    }, [allProducts]);

    const filteredTags = useMemo(() => {
        if (!categorySearch) return allTags;
        return allTags.filter(tag =>
            tag.toLowerCase().includes(categorySearch.toLowerCase())
        );
    }, [allTags, categorySearch]);

    // Handle Interactions (Like/Wishlist)
    const handleInteraction = async (repoName: string, action: 'like' | 'wishlist') => {
        // Optimistic UI update for immediate feedback
        setAllProducts(prev => prev.map(p => {
            if (p.originalName !== repoName) return p;
            const newInter = { ...p.interactions };
            const newMeta = { ...p.metadata };

            if (action === 'like') {
                newInter.isLiked = !newInter.isLiked;
                newMeta.likeCount = (newMeta.likeCount || 0) + (newInter.isLiked ? 1 : -1);
            } else {
                newInter.isWishlisted = !newInter.isWishlisted;
                newMeta.wishlistCount = (newMeta.wishlistCount || 0) + (newInter.isWishlisted ? 1 : -1);
            }

            return { ...p, metadata: newMeta, interactions: newInter };
        }));

        try {
            const res = await fetch('/api/store/metadata', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ repoName, action })
            });

            if (res.ok) {
                const updated = await res.json();
                // Sync with server state to ensure precision
                setAllProducts(prev => prev.map(p =>
                    p.originalName === repoName
                        ? {
                            ...p,
                            metadata: { ...p.metadata, ...updated },
                            interactions: {
                                isLiked: updated.isLiked !== undefined ? Boolean(updated.isLiked) : p.interactions?.isLiked,
                                isWishlisted: updated.isWishlisted !== undefined ? Boolean(updated.isWishlisted) : p.interactions?.isWishlisted
                            }
                        }
                        : p
                ));
            } else {
                // Rollback on error
                fetchData(true);
            }
        } catch (err) {
            console.error('Interaction failed:', err);
            fetchData(true); // Rollback
        }
    };

    // Handle Image Upload
    const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        setIsUploading(true);
        const formData = new FormData();
        formData.append('file', file);

        try {
            const res = await fetch('/api/upload', {
                method: 'POST',
                body: formData
            });
            const data = await res.json();
            if (data.url) {
                setEditForm(prev => ({ ...prev, imageUrl: data.url }));
            }
        } catch (error) {
            console.error('Upload failed:', error);
            alert('Failed to upload image');
        } finally {
            setIsUploading(false);
        }
    };

    // Save Changes
    const handleSave = async () => {
        if (!selectedProduct) return;
        setIsUploading(true); // Re-use uploading or add new state for saving feedback

        try {
            const res = await fetch('/api/store/metadata', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    repoName: selectedProduct.originalName,
                    action: 'tag',
                    data: {
                        tags: editForm.tags,
                        customName: editForm.customName,
                        additionalInfo: editForm.additionalInfo,
                        imageUrl: editForm.imageUrl
                    }
                })
            });

            if (res.ok) {
                const updated = await res.json();
                // Refresh all products to reflect potential ownership change and new meta
                await fetchData(true);
                setIsEditing(false);
                setSelectedProduct(null);
            } else {
                const errData = await res.json();
                alert(`Save failed: ${errData.error || 'Server error'}${errData.details ? `\nDetails: ${errData.details}` : ''}`);
            }
        } catch (err) {
            console.error('Save failed:', err);
            alert('CRITICAL: Connection to server lost during synchronization.');
        } finally {
            setIsUploading(false);
        }
    };

    const handleAddTag = () => {
        const normalized = newTag.trim().toUpperCase();
        if (normalized && !editForm.tags?.includes(normalized)) {
            setEditForm(prev => ({
                ...prev,
                tags: [...(prev.tags || []), normalized]
            }));
            setNewTag('');
        }
    };

    const handleRemoveTag = (tagToRemove: string) => {
        setEditForm(prev => ({
            ...prev,
            tags: prev.tags?.filter(t => t !== tagToRemove)
        }));
    };

    const openEditModal = (product: Product) => {
        // Use server-provided isOwner flag
        if (product.hasOwner && !product.isOwner) {
            alert("Security Violation: Access Denied. You do not own this repository artifact.");
            return;
        }

        setSelectedProduct(product);
        setEditForm(product.metadata || {});
        setIsEditing(true);
    };

    // --- Animations ---
    const containerVariants = {
        hidden: { opacity: 0 },
        visible: {
            opacity: 1,
            transition: { staggerChildren: 0.02 } // Reduced from 0.05 for speed
        }
    };

    const itemVariants = {
        hidden: { y: 10, opacity: 0 }, // Reduced y distance
        visible: {
            y: 0,
            opacity: 1,
            transition: { type: "spring", stiffness: 200, damping: 20 }
        }
    };

    return (
        <div className="flex h-[calc(100vh-140px)] gap-6 font-sans text-[#3d3d3d] overflow-hidden">
            {/* Left Sidebar - Reoriented to match Dev Hub */}
            <motion.div
                initial={{ x: -20, opacity: 0 }}
                animate={{ x: 0, opacity: 1 }}
                className="w-80 flex-shrink-0 bg-white rounded-3xl shadow-xl border border-[#ffb7c5]/20 p-8 flex flex-col gap-8 overflow-y-auto custom-scrollbar"
            >
                {/* Logo Section */}
                <div>
                    <div className="flex items-center gap-3 mb-2">
                        <div className="p-2 bg-[#ff8da1]/10 rounded-xl shadow-inner">
                            <ShoppingBag className="w-8 h-8 text-[#ff8da1]" />
                        </div>
                        <h1 className="text-2xl font-black tracking-tight text-[#ff8da1]">
                            SAKURA<span className="text-[#808000]">STORE</span>
                        </h1>
                    </div>
                    <p className="text-[#808000]/60 text-[10px] font-black tracking-[0.2em] uppercase pl-13">
                        DISCOVER & SHARE
                    </p>
                </div>

                {/* Profile Section */}
                <div className="p-5 bg-gray-50 rounded-2xl border border-gray-100 ring-1 ring-[#ffb7c5]/10">
                    <div className="flex items-center gap-4 mb-3">
                        <div className="w-12 h-12 rounded-full border-2 border-white bg-[#ff8da1] shadow-sm flex items-center justify-center text-white ring-4 ring-[#ff8da1]/5">
                            <User size={20} />
                        </div>
                        <div>
                            <div className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-0.5">Your Hub</div>
                            <div className="text-sm font-black text-gray-800 leading-none">
                                {session?.user?.name || 'Developer'}
                            </div>
                        </div>
                    </div>
                    <div className="space-y-2 mt-4 pt-4 border-t border-gray-100">
                        <div className="flex justify-between items-center text-[11px] font-bold">
                            <span className="text-gray-400">Created</span>
                            <span className="text-[#808000]">{allProducts.filter(p => p.isOwner).length} Tools</span>
                        </div>
                        <div className="flex justify-between items-center text-[11px] font-bold">
                            <span className="text-gray-400">Popularity</span>
                            <span className="text-[#ff8da1] flex items-center gap-1">
                                <Heart size={10} fill="currentColor" /> {allProducts.filter(p => p.isOwner).reduce((acc, p) => acc + (p.metadata?.likeCount || 0), 0)}
                            </span>
                        </div>
                        <div className="flex justify-between items-center text-[11px] font-bold">
                            <span className="text-gray-400">Saved</span>
                            <span className="text-blue-500 flex items-center gap-1">
                                <Bookmark size={10} fill="currentColor" /> {allProducts.filter(p => p.interactions?.isWishlisted).length}
                            </span>
                        </div>
                    </div>
                </div>

                {/* Navigation / Display Mode */}
                <div className="space-y-2">
                    <div className="text-[10px] font-black text-gray-400 uppercase tracking-[0.2em] mb-4">View Mode</div>
                    <button
                        onClick={() => setActiveTab('all')}
                        className={`w-full flex items-center gap-4 px-5 py-4 rounded-2xl font-black text-xs uppercase tracking-widest transition-all ${activeTab === 'all' ? 'bg-[#ff8da1] text-white shadow-xl shadow-[#ff8da1]/20' : 'text-gray-400 hover:bg-gray-100'}`}
                    >
                        <ShoppingBag size={18} />
                        <span>All Tools</span>
                    </button>
                    <button
                        onClick={() => setActiveTab('my')}
                        className={`w-full flex items-center gap-4 px-5 py-4 rounded-2xl font-black text-xs uppercase tracking-widest transition-all ${activeTab === 'my' ? 'bg-[#808000] text-white shadow-xl shadow-[#808000]/20' : 'text-gray-400 hover:bg-gray-100'}`}
                    >
                        <User size={18} />
                        <span>My Tools</span>
                    </button>
                    <button
                        onClick={() => setActiveTab('likes')}
                        className={`w-full flex items-center gap-4 px-5 py-4 rounded-2xl font-black text-xs uppercase tracking-widest transition-all ${activeTab === 'likes' ? 'bg-red-500 text-white shadow-xl shadow-red-500/20' : 'text-gray-400 hover:bg-gray-100'}`}
                    >
                        <Heart size={18} />
                        <span>Liked</span>
                    </button>
                    <button
                        onClick={() => setActiveTab('wishlist')}
                        className={`w-full flex items-center gap-4 px-5 py-4 rounded-2xl font-black text-xs uppercase tracking-widest transition-all ${activeTab === 'wishlist' ? 'bg-blue-500 text-white shadow-xl shadow-blue-500/20' : 'text-gray-400 hover:bg-gray-100'}`}
                    >
                        <Bookmark size={18} />
                        <span>Wishlisted</span>
                    </button>
                </div>

                {/* Search & Categories */}
                <div className="mt-auto space-y-6">
                    <div className="space-y-4">
                        <div className="text-[10px] font-black text-gray-400 uppercase tracking-[0.2em] mb-2">Search Catalog</div>
                        <div className="relative">
                            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 w-4 h-4" />
                            <input
                                type="text"
                                placeholder="Find something..."
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                className="w-full pl-11 pr-4 py-4 bg-gray-50 border-none rounded-2xl text-xs font-bold focus:bg-white focus:ring-2 focus:ring-[#ffb7c5] transition-all outline-none"
                            />
                        </div>
                    </div>

                    <div className="space-y-4">
                        <div className="flex items-center justify-between">
                            <div className="text-[10px] font-black text-gray-400 uppercase tracking-[0.2em]">Categories</div>
                            {selectedTag && (
                                <button onClick={() => setSelectedTag(null)} className="text-[10px] font-bold text-[#ff8da1] hover:underline">Reset</button>
                            )}
                        </div>

                        {/* Category Search */}
                        <div className="relative group">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-300 w-3 h-3 group-focus-within:text-[#ffb7c5] transition-colors" />
                            <input
                                type="text"
                                placeholder="Filter categories..."
                                value={categorySearch}
                                onChange={(e) => setCategorySearch(e.target.value)}
                                className="w-full pl-8 pr-3 py-2.5 bg-gray-50 border-none rounded-xl text-[10px] font-black uppercase tracking-widest focus:bg-white focus:ring-2 focus:ring-[#ffb7c5]/30 transition-all outline-none placeholder:text-gray-300"
                            />
                        </div>

                        <div className="flex flex-wrap gap-2 max-h-[160px] overflow-y-auto custom-scrollbar p-0.5">
                            {filteredTags.length > 0 ? (
                                filteredTags.map(tag => (
                                    <button
                                        key={tag}
                                        onClick={() => setSelectedTag(selectedTag === tag ? null : tag)}
                                        className={`px-3 py-1.5 rounded-lg text-[9px] font-black uppercase tracking-widest transition-all ${selectedTag === tag ? 'bg-[#ff8da1] text-white shadow-lg shadow-[#ff8da1]/20' : 'bg-gray-50 text-gray-400 hover:bg-gray-100'}`}
                                    >
                                        #{tag}
                                    </button>
                                ))
                            ) : (
                                <div className="text-[9px] font-black text-gray-300 uppercase tracking-widest py-2 px-1">No matches</div>
                            )}
                        </div>
                    </div>
                </div>
            </motion.div>

            {/* Main Content Area */}
            <div className="flex-1 flex flex-col min-w-0">
                {loading ? (
                    <div className="flex-1 flex flex-col items-center justify-center p-20 opacity-30">
                        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#ffb7c5] mb-4"></div>
                        <span className="text-[10px] font-black uppercase tracking-[0.3em] text-[#ffb7c5]">Loading the Store</span>
                    </div>
                ) : (
                    <div className="flex-1 overflow-y-auto custom-scrollbar pr-4 pt-2">
                        <AnimatePresence mode="popLayout">
                            <motion.div
                                key={activeTab + searchQuery + selectedTag}
                                variants={containerVariants as any}
                                initial="hidden"
                                animate="visible"
                                className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 gap-6 pb-20"
                            >
                                {filteredProducts.map((product) => (
                                    <motion.div
                                        key={product.name}
                                        variants={itemVariants as any}
                                        whileHover={{ y: -5 }}
                                        className="group bg-white rounded-3xl overflow-hidden shadow-sm border border-gray-100 hover:border-[#ffb7c5] hover:shadow-xl transition-all duration-300 flex flex-col"
                                    >
                                        {/* Image Area */}
                                        <div className="h-44 bg-gray-50 relative overflow-hidden flex items-center justify-center">
                                            {product.metadata?.imageUrl ? (
                                                <img
                                                    src={product.metadata.imageUrl}
                                                    alt={product.name}
                                                    className="w-full h-full object-cover transform group-hover:scale-110 transition-transform duration-700"
                                                />
                                            ) : (
                                                <div className="text-center opacity-10 group-hover:opacity-20 transition-opacity">
                                                    <Package className="w-12 h-12 mx-auto text-[#808000] mb-2" />
                                                    <span className="text-[10px] font-black text-[#808000] tracking-widest uppercase">No Image</span>
                                                </div>
                                            )}

                                            {/* Actions Overlay */}
                                            <div className="absolute inset-0 bg-[#ff8da1]/20 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-4 backdrop-blur-[3px]">
                                                {activeTab === 'my' && product.isOwner && (
                                                    <button
                                                        onClick={(e) => { e.stopPropagation(); openEditModal(product); }}
                                                        className="p-4 bg-white text-[#808000] rounded-2xl shadow-xl hover:bg-[#808000] hover:text-white transition-all transform hover:scale-110"
                                                    >
                                                        <Edit size={22} />
                                                    </button>
                                                )}
                                                <a
                                                    href={product.url}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    className="p-4 bg-white text-[#ff8da1] rounded-2xl shadow-xl hover:bg-[#ff8da1] hover:text-white transition-all transform hover:scale-110"
                                                >
                                                    <ExternalLink size={22} />
                                                </a>
                                            </div>

                                            {/* Top-Right Interactions */}
                                            <div className="absolute top-4 right-4 flex flex-col gap-2 z-20">
                                                <button
                                                    onClick={(e) => { e.stopPropagation(); handleInteraction(product.originalName, 'like'); }}
                                                    className={`p-2.5 rounded-xl shadow-lg backdrop-blur-md transition-all scale-95 hover:scale-105 active:scale-90 ${product.interactions?.isLiked ? 'bg-[#ff8da1] text-white' : 'bg-white/90 text-gray-400 hover:text-[#ff8da1]'}`}
                                                >
                                                    <Heart size={18} fill={product.interactions?.isLiked ? "currentColor" : "none"} strokeWidth={2.5} />
                                                </button>
                                                <button
                                                    onClick={(e) => { e.stopPropagation(); handleInteraction(product.originalName, 'wishlist'); }}
                                                    className={`p-2.5 rounded-xl shadow-lg backdrop-blur-md transition-all scale-95 hover:scale-105 active:scale-90 ${product.interactions?.isWishlisted ? 'bg-blue-500 text-white' : 'bg-white/90 text-gray-400 hover:text-blue-500'}`}
                                                >
                                                    <Bookmark size={18} fill={product.interactions?.isWishlisted ? "currentColor" : "none"} strokeWidth={2.5} />
                                                </button>
                                            </div>
                                        </div>

                                        {/* Content Area */}
                                        <div className="p-6 flex-1 flex flex-col">
                                            <div className="flex justify-between items-start mb-1 gap-2">
                                                <h3 className="font-black text-gray-900 line-clamp-1 uppercase tracking-tight text-lg leading-tight uppercase">
                                                    {product.metadata?.customName || product.name}
                                                </h3>
                                            </div>

                                            <div className="flex items-center gap-1.5 mb-4">
                                                <User size={10} className="text-[#808000]" />
                                                <span className="text-[9px] font-black text-gray-400 uppercase tracking-widest leading-none">Author: <span className="text-[#808000]">{product.metadata?.authorName || 'JAMPS System'}</span></span>
                                            </div>

                                            <p className="text-xs text-gray-400 font-bold mb-5 line-clamp-2 min-h-[2.5rem] leading-relaxed">
                                                {product.metadata?.additionalInfo || product.description || 'System module awaiting further meta-data optimization.'}
                                            </p>

                                            <div className="mt-auto flex items-center justify-between pt-5 border-t border-gray-50 mb-5">
                                                <div className="flex gap-2 overflow-hidden">
                                                    {product.metadata?.tags?.slice(0, 2).map(tag => (
                                                        <span key={tag} className="px-2 py-1 bg-gray-50 text-gray-400 text-[8px] font-black uppercase tracking-widest rounded-md whitespace-nowrap">
                                                            {tag}
                                                        </span>
                                                    ))}
                                                    {(!product.metadata?.tags || product.metadata.tags.length === 0) && (
                                                        <span className="text-[8px] text-gray-200 font-black uppercase tracking-widest">General</span>
                                                    )}
                                                </div>

                                                <div className="flex items-center gap-3 text-gray-300 text-[10px] font-black">
                                                    <span className="flex items-center gap-1.5"><Heart size={12} fill={product.metadata?.likeCount ? "#ff8da1" : "none"} className={product.metadata?.likeCount ? "text-[#ff8da1]" : ""} /> {product.metadata?.likeCount || 0}</span>
                                                    <span className="flex items-center gap-1.5"><Bookmark size={12} fill={product.metadata?.wishlistCount ? "#3b82f6" : "none"} className={product.metadata?.wishlistCount ? "text-blue-500" : ""} /> {product.metadata?.wishlistCount || 0}</span>
                                                </div>
                                            </div>

                                            <button
                                                onClick={(e) => { e.stopPropagation(); handleDownload(product.originalName); }}
                                                disabled={downloading === product.originalName}
                                                className={`w-full py-3.5 rounded-2xl font-black text-[9px] uppercase tracking-widest flex items-center justify-center gap-2.5 transition-all shadow-lg ${downloading === product.originalName
                                                    ? 'bg-gray-50 text-gray-300 shadow-none'
                                                    : 'bg-white text-gray-900 border border-gray-100 hover:border-[#ffb7c5] hover:text-[#ff8da1] hover:shadow-[#ffb7c5]/20'}`}
                                            >
                                                <Download size={14} className={downloading === product.originalName ? 'animate-bounce' : ''} />
                                                {downloading === product.originalName ? 'Downloading...' : 'Get Tool'}
                                            </button>
                                        </div>
                                    </motion.div>
                                ))}
                            </motion.div>
                        </AnimatePresence>
                    </div>
                )}
            </div>

            {/* Edit Modal (Legacy) */}
            <AnimatePresence>
                {isEditing && selectedProduct && (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/40 backdrop-blur-md"
                    >
                        <motion.div
                            initial={{ scale: 0.95, opacity: 0, y: 20 }}
                            animate={{ scale: 1, opacity: 1, y: 0 }}
                            className="bg-white rounded-[2.5rem] w-full max-w-xl shadow-2xl border border-[#ffb7c5]/30 overflow-hidden"
                        >
                            <div className="p-10">
                                <div className="flex justify-between items-center mb-10">
                                    <div className="flex items-center gap-4">
                                        <div className="w-12 h-12 bg-[#fff0f5] rounded-2xl flex items-center justify-center text-[#ff8da1] shadow-inner">
                                            <Edit size={24} />
                                        </div>
                                        <h2 className="text-2xl font-black text-gray-900 uppercase tracking-tight">Update Details</h2>
                                    </div>
                                    <button
                                        onClick={() => setIsEditing(false)}
                                        className="p-3 hover:bg-gray-100 rounded-2xl transition-colors text-gray-400"
                                    >
                                        <X size={24} />
                                    </button>
                                </div>

                                <div className="space-y-8 max-h-[60vh] overflow-y-auto px-1 custom-scrollbar">
                                    <div className="space-y-2">
                                        <label className="text-[10px] font-black text-[#808000] uppercase tracking-widest ml-1">Friendly Name</label>
                                        <input
                                            type="text"
                                            value={editForm.customName || ''}
                                            onChange={(e) => setEditForm({ ...editForm, customName: e.target.value })}
                                            className="w-full px-6 py-4 bg-gray-50 border-none rounded-2xl text-sm font-bold focus:ring-2 focus:ring-[#ffb7c5] outline-none transition-all"
                                            placeholder="Example: My Awesome Tool"
                                        />
                                    </div>

                                    <div className="space-y-2">
                                        <label className="text-[10px] font-black text-[#808000] uppercase tracking-widest ml-1">Tags (Groups)</label>
                                        <div className="flex gap-2 mb-3 flex-wrap">
                                            {editForm.tags?.map(tag => (
                                                <span key={tag} className="px-3 py-1.5 bg-[#ffb7c5]/10 text-[#ff8da1] rounded-xl text-[10px] font-black uppercase flex items-center gap-2 border border-[#ffb7c5]/20">
                                                    {tag}
                                                    <button onClick={() => handleRemoveTag(tag)} className="hover:text-red-500"><X size={10} /></button>
                                                </span>
                                            ))}
                                        </div>
                                        <div className="flex gap-2">
                                            <input
                                                type="text"
                                                value={newTag}
                                                onChange={(e) => setNewTag(e.target.value)}
                                                onKeyPress={(e) => e.key === 'Enter' && handleAddTag()}
                                                className="flex-1 px-6 py-4 bg-gray-50 border-none rounded-2xl text-sm font-bold focus:ring-2 focus:ring-[#ffb7c5] outline-none"
                                                placeholder="Add a tag..."
                                            />
                                            <button
                                                onClick={handleAddTag}
                                                className="px-8 bg-gray-900 text-white rounded-2xl font-black text-[10px] uppercase hover:bg-black transition-all"
                                            >
                                                Add Tag
                                            </button>
                                        </div>
                                    </div>

                                    <div className="space-y-2">
                                        <label className="text-[10px] font-black text-[#808000] uppercase tracking-widest ml-1">Image Link (URL)</label>
                                        <div className="relative">
                                            <input
                                                type="text"
                                                value={editForm.imageUrl || ''}
                                                onChange={(e) => setEditForm({ ...editForm, imageUrl: e.target.value })}
                                                className="w-full px-6 py-4 bg-gray-50 border-none rounded-2xl text-xs font-mono focus:ring-2 focus:ring-[#ffb7c5] outline-none pr-20 transition-all"
                                                placeholder="https://..."
                                            />
                                            <label className="absolute right-2 top-1/2 -translate-y-1/2 p-2.5 bg-[#ffb7c5] text-white rounded-xl shadow-lg cursor-pointer hover:bg-[#ff8da1] transition-all">
                                                <Upload size={18} />
                                                <input type="file" className="hidden" onChange={handleImageUpload} accept="image/*" />
                                            </label>
                                        </div>
                                    </div>

                                    <div className="space-y-2">
                                        <label className="text-[10px] font-black text-[#808000] uppercase tracking-widest ml-1">Tool Description</label>
                                        <textarea
                                            value={editForm.additionalInfo || ''}
                                            onChange={(e) => setEditForm({ ...editForm, additionalInfo: e.target.value })}
                                            className="w-full px-6 py-4 bg-gray-50 border-none rounded-2xl text-sm font-bold focus:ring-2 focus:ring-[#ffb7c5] outline-none min-h-[140px] resize-none transition-all"
                                            placeholder="Tell us about this tool..."
                                        />
                                    </div>
                                </div>

                                <div className="mt-12 flex gap-4">
                                    <button
                                        onClick={() => setIsEditing(false)}
                                        className="flex-1 py-5 rounded-2xl font-black text-[11px] uppercase tracking-widest text-gray-400 hover:bg-gray-50 transition-colors"
                                    >
                                        Abort
                                    </button>
                                    <button
                                        onClick={handleSave}
                                        disabled={isUploading}
                                        className="flex-1 py-5 bg-[#ffb7c5] text-white rounded-2xl font-black text-[11px] uppercase tracking-widest hover:bg-[#ff8da1] transition-all shadow-xl shadow-[#ff8da1]/20 flex items-center justify-center gap-3 disabled:opacity-50"
                                    >
                                        <Save size={18} />
                                        {isUploading ? 'Saving...' : 'Save Changes'}
                                    </button>
                                </div>
                            </div>
                        </motion.div>
                    </motion.div>
                )}
            </AnimatePresence>
        </div >
    );
}
