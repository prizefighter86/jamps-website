'use client';

import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
    Terminal,
    GitBranch,
    Database,
    Server,
    ShieldCheck,
    LogOut,
    Search,
    Plus,
    Settings,
    Cpu,
    Globe,
    Lock,
    RefreshCw,
    ExternalLink,
    X,
    Folder,
    FileText,
    ChevronRight,
    Trash2,
    Eye,
    ShieldAlert,
    Shield,
    Activity,
    Zap,
    Upload,
    Users,
    Package,
    MessageSquare,
    CheckCircle2,
    User as UserIcon
} from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

interface Repo {
    name: string;
    status: string;
    branch: string;
    commits: number;
    tech: string;
    updated_at: string;
    description: string;
    url: string;
}

interface User {
    id: string;
    email: string;
    username: string;
    password: string;
    name: string | null;
    createdAt: string;
    updatedAt: string;
    _count: {
        requests: number;
    }
}

interface Developer {
    id: string;
    email: string;
    username: string;
    name: string | null;
    role: string;
    accessLevel: number;
    createdAt: string;
    lastActive: string | null;
}

type SecurityRecord = User & Developer;

interface SecurityLog {
    id: string;
    event: string;
    origin: string;
    username?: string; // Resolved identity
    type?: string;
    level: string;
    details: string | null;
    createdAt: string;
}

// STRICT CONSTANTS FOR ACCURATE AUDIT FILTERING
const DEV_EVENTS = [
    'dev login', 'dev logout',
    'code review sent',
    'product status update',
    'grievance resolved',
    'repository addition',
    'repository deletion',
    'repository edit'
];

const USER_EVENTS = [
    'user login', 'user logout',
    'product download',
    'product request',
    'grievance submission',
    'repository addition',
    'repository deletion',
    'repository edit'
];

const getLogType = (log: SecurityLog) => {
    const evt = log.event.toLowerCase();

    // 1. Trust explicit backend Type if strictly valid
    if (log.type === 'Developer') return 'Developer';
    if (log.type === 'User') return 'User';

    // 2. Strict Event Matching (Fallback for System/Unknown types)
    if (DEV_EVENTS.includes(evt)) return 'Developer';
    if (USER_EVENTS.includes(evt)) return 'User';

    return 'System'; // Default
};

export default function DeveloperDashboard() {
    const router = useRouter();
    const [repos, setRepos] = useState<Repo[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [searchTerm, setSearchTerm] = useState('');
    const [activeTab, setActiveTab] = useState('Repositories');

    // Database Monitor State
    const [users, setUsers] = useState<SecurityRecord[]>([]);
    const [loadingUsers, setLoadingUsers] = useState(false);
    const [dbStats, setDbStats] = useState({
        connections: '128',
        latency: '14ms',
        storage: '4.2 GB',
        uptime: '99.99%'
    });
    const [activeQueries, setActiveQueries] = useState<any[]>([]);
    const [dbSearchTerm, setDbSearchTerm] = useState('');
    const [dbViewMode, setDbViewMode] = useState<'users' | 'developers'>('users');

    // Security Audits State
    const [auditLogs, setAuditLogs] = useState<SecurityLog[]>([]);
    const [loadingLogs, setLoadingLogs] = useState(false);
    const [securityViewMode, setSecurityViewMode] = useState<'dev' | 'user'>('dev');
    const [devActivityFilter, setDevActivityFilter] = useState<'all' | 'login' | 'logout' | 'review' | 'status_update' | 'grievance_update' | 'module_create' | 'module_delete' | 'module_edit'>('all');
    const [userActivityFilter, setUserActivityFilter] = useState<'all' | 'login' | 'logout' | 'module_create' | 'module_edit' | 'module_delete' | 'module_download' | 'product_request' | 'grievance_filed'>('all');
    const [expandedLogId, setExpandedLogId] = useState<string | null>(null);

    // User Grievances State
    const [grievances, setGrievances] = useState<any[]>([]);
    const [loadingGrievances, setLoadingGrievances] = useState(false);
    const [grievanceFilter, setGrievanceFilter] = useState<'all' | 'pending' | 'normal' | 'urgent' | 'critical' | 'done'>('all');

    // Product Requests State
    const [productRequests, setProductRequests] = useState<any[]>([]);
    const [loadingProductRequests, setLoadingProductRequests] = useState(false);
    const [requestFilter, setRequestFilter] = useState<'all' | 'pending' | 'received' | 'underdevelopment' | 'done'>('all');

    // Global Metrics State
    const [metrics, setMetrics] = useState<any>(null);
    const [loadingMetrics, setLoadingMetrics] = useState(false);

    // Modals State
    const [showNewModal, setShowNewModal] = useState(false);
    const [showEditModal, setShowEditModal] = useState(false);
    const [showFileModal, setShowFileModal] = useState(false);
    const [showConfirmDelete, setShowConfirmDelete] = useState(false);
    const [selectedRepo, setSelectedRepo] = useState<Repo | null>(null);
    const [selectedLog, setSelectedLog] = useState<SecurityLog | null>(null);
    const [deletingRepo, setDeletingRepo] = useState<string | null>(null);
    const [notification, setNotification] = useState<{ message: string, type: 'success' | 'error' | 'info' } | null>(null);

    // Security Scan State
    const [isScanning, setIsScanning] = useState(false);
    const [scanReport, setScanReport] = useState<any>(null);

    // Identity State
    const [currentDeveloper, setCurrentDeveloper] = useState<Developer | null>(null);

    // Load developer identity, Auto-clear notifications, and Sync logout across tabs
    useEffect(() => {
        const stored = sessionStorage.getItem('jamps_developer');
        if (stored) {
            try { setCurrentDeveloper(JSON.parse(stored)); } catch (e) { console.error('Failed to parse dev identity'); }
        }

        // Cross-tab logout synchronization
        const handleStorageChange = (e: StorageEvent) => {
            if (e.key === 'jamps_dev_logout') {
                sessionStorage.removeItem('jamps_developer');
                router.push('/developer');
            }
        };

        window.addEventListener('storage', handleStorageChange);

        if (notification) {
            const timer = setTimeout(() => setNotification(null), 5000);
            return () => clearTimeout(timer);
        }

        return () => {
            window.removeEventListener('storage', handleStorageChange);
        };
    }, [notification, router]);

    const getHeaders = (base: any = {}) => {
        const headers: any = { ...base };
        if (currentDeveloper?.email) {
            headers['x-developer-email'] = currentDeveloper.email;
        }
        return headers;
    };

    const fetchGrievances = async () => {
        if (!currentDeveloper?.email) return;
        setLoadingGrievances(true);
        try {
            const response = await fetch('/api/developer/grievances', {
                headers: getHeaders()
            });
            if (response.ok) {
                const data = await response.json();
                setGrievances(data);
            } else if (response.status === 401) {
                console.warn('Grievance fetch unauthorized - identity sync pending');
            }
        } catch (err) {
            console.error('Failed to fetch grievances:', err);
        } finally {
            setLoadingGrievances(false);
        }
    };

    // Consolidating redundant useEffect below into main one


    const fetchRepos = async () => {
        setLoading(true);
        setError(null);
        try {
            const response = await fetch('/api/developer/repos', {
                headers: getHeaders()
            });
            if (!response.ok) {
                const errData = await response.json().catch(() => ({}));
                throw new Error(errData.error || errData.details || 'Failed to fetch repositories');
            }
            const data = await response.json();
            setRepos(data);
        } catch (err: any) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    const fetchUsers = async (typeOverride?: 'users' | 'developers') => {
        setLoadingUsers(true);
        const type = typeOverride || dbViewMode;
        try {
            const response = await fetch(`/api/developer/database/users?type=${type}`, {
                headers: getHeaders()
            });
            if (!response.ok) throw new Error(`Failed to fetch ${type}`);
            const data = await response.json();

            // Guard against stale requests overwriting current view mode
            if (data.type !== dbViewMode && !typeOverride) return;

            // Centralized data from backend
            setUsers(data.records || []);

            if (data.stats) {
                setDbStats({
                    connections: data.stats.active_connections?.value || '128',
                    latency: (data.stats.latency?.value || '14') + 'ms',
                    storage: (data.stats.storage_used?.value || '4.2') + ' GB',
                    uptime: '99.99%'
                });
            }

            if (data.activeQueries) {
                setActiveQueries(data.activeQueries);
            }
        } catch (err: any) {
            console.error(err);
        } finally {
            setLoadingUsers(false);
        }
    };

    const runSecurityScan = async () => {
        setIsScanning(true);
        setScanReport(null);
        try {
            const response = await fetch('/api/developer/security/scan', {
                method: 'POST',
                headers: getHeaders()
            });
            if (!response.ok) throw new Error('Scan failed');
            const data = await response.json();

            // Artificial delay for forensic impact
            await new Promise(r => setTimeout(r, 3000));
            setScanReport(data);
        } catch (err: any) {
            setNotification({ message: 'Forensic scan failed to initialize', type: 'error' });
        } finally {
            setIsScanning(false);
        }
    };

    const fetchLogs = async () => {
        setLoadingLogs(true);
        try {
            const res = await fetch('/api/developer/audit/logs', {
                headers: getHeaders()
            });
            if (res.ok) {
                const data = await res.json();
                setAuditLogs(data);
            }
        } catch (err) {
            console.error('Failed to fetch logs:', err);
        } finally {
            setLoadingLogs(false);
        }
    };

    const fetchProductRequests = async () => {
        if (!currentDeveloper?.email) return;
        setLoadingProductRequests(true);
        try {
            const res = await fetch('/api/developer/requests', {
                headers: getHeaders()
            });
            if (res.ok) {
                const data = await res.json();
                setProductRequests(data);
            }
        } catch (err) {
            console.error('Failed to fetch product requests:', err);
        } finally {
            setLoadingProductRequests(false);
        }
    };

    const handleRequestStatusUpdate = async (id: string, status: string) => {
        try {
            const response = await fetch(`/api/developer/requests/${id}/status`, {
                method: 'POST',
                headers: { ...getHeaders(), 'Content-Type': 'application/json' },
                body: JSON.stringify({ status })
            });
            if (response.ok) {
                setNotification({ message: `Requisition state: ${status.toUpperCase()}`, type: 'success' });
                fetchProductRequests();
            }
        } catch (err) {
            console.error('Status update failed:', err);
        }
    };

    const handleResolveGrievance = async (id: string) => {
        try {
            const response = await fetch(`/api/developer/grievances/${id}/resolve`, {
                method: 'POST',
                headers: getHeaders()
            });
            if (response.ok) {
                setNotification({ message: 'Grievance resolved and operative notified', type: 'success' });
                fetchGrievances(); // Refresh list
            } else {
                setNotification({ message: 'Failed to resolve grievance', type: 'error' });
            }
        } catch (err) {
            console.error('Resolution failed:', err);
        }
    };

    const handleDismissGrievance = async (id: string) => {
        try {
            const response = await fetch(`/api/developer/grievances/${id}`, {
                method: 'DELETE',
                headers: getHeaders()
            });
            if (response.ok) {
                setNotification({ message: 'Grievance scrubbed from ledger', type: 'success' });
                fetchGrievances(); // Refresh list
            } else {
                setNotification({ message: 'Failed to dismiss grievance', type: 'error' });
            }
        } catch (err) {
            console.error('Dismissal failed:', err);
        }
    };

    const handleExportLogs = async () => {
        try {
            const response = await fetch('/api/developer/audit/export', {
                headers: getHeaders()
            });
            if (response.ok) {
                const blob = await response.blob();
                const excelBlob = new Blob([blob], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
                const url = window.URL.createObjectURL(excelBlob);
                const a = document.createElement('a');
                a.href = url;
                a.download = `JAMPS_Security_Audit_${new Date().toISOString().split('T')[0]}.xlsx`;
                document.body.appendChild(a);
                a.click();
                a.remove();
                setNotification({ message: 'Audit report downloaded successfully', type: 'success' });
            } else {
                setNotification({ message: 'Failed to generate export', type: 'error' });
            }
        } catch (err) {
            console.error('Export failed:', err);
            alert('Export failed');
        }
    };

    const fetchMetrics = async () => {
        setLoadingMetrics(true);
        try {
            let url = '/api/developer/metrics';
            // Accurately track memory usage by the browser tab
            if (typeof window !== 'undefined' && (performance as any).memory) {
                const memory = (performance as any).memory.usedJSHeapSize;
                url += `?browserMemory=${memory}`;
            }
            const response = await fetch(url, {
                headers: getHeaders()
            });
            if (response.ok) {
                const data = await response.json();
                setMetrics(data);
            }
        } catch (err) {
            console.error('Failed to fetch metrics:', err);
        } finally {
            setLoadingMetrics(false);
        }
    };

    useEffect(() => {
        if (!currentDeveloper) return;

        const sendHeartbeat = async () => {
            try {
                await fetch('/api/developer/heartbeat', {
                    method: 'POST',
                    headers: { ...getHeaders(), 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        username: currentDeveloper.username,
                        email: currentDeveloper.email
                    })
                });
            } catch (e: any) {
                console.warn('Dev Heartbeat Sync Delayed:', e.message);
            }
        };

        // Initial heartbeat
        sendHeartbeat();
        const heartbeatInterval = setInterval(sendHeartbeat, 15000); // Increased frequency to 15s for "Accurate AF" tracking

        // Tab Closure Detection (Beacon)
        const handleTabClose = () => {
            // Send final heartbeat before closing
            const data = JSON.stringify({
                username: currentDeveloper.username,
                email: currentDeveloper.email,
                leaving: true
            });
            const blob = new Blob([data], { type: 'application/json' });
            navigator.sendBeacon('/api/developer/heartbeat', blob);
        };

        window.addEventListener('beforeunload', handleTabClose);

        return () => {
            clearInterval(heartbeatInterval);
            window.removeEventListener('beforeunload', handleTabClose);
        };
    }, [currentDeveloper]);

    useEffect(() => {
        if (!currentDeveloper) return; // Wait for identity to load
        if (activeTab === 'Repositories') fetchRepos();
        if (activeTab === 'Database Monitor') fetchUsers();
        if (activeTab === 'Security Audits') fetchLogs();
        if (activeTab === 'Product Requests') fetchProductRequests();
        if (activeTab === 'User Grievances') fetchGrievances();
        if (['Infrastructure', 'Compute Ops', 'CDN & Edge'].includes(activeTab)) fetchMetrics();
    }, [activeTab, dbViewMode, currentDeveloper]);

    useEffect(() => {
        // Refined Polling Frequencies
        const interval = setInterval(() => {
            if (activeTab === 'Database Monitor') {
                fetchUsers();
            } else if (['Infrastructure', 'Compute Ops', 'CDN & Edge'].includes(activeTab)) {
                // Determine polling frequency based on tab
                // User requirement: Graph (Compute Ops) updates Every 1 Minute
                if (activeTab === 'Compute Ops') {
                    fetchMetrics();
                } else {
                    fetchMetrics();
                }
            }
        }, 60000); // Set global polling to 1 minute as requested for graph

        // Accurate real-time polling specifically for Active Users & Session Metrics
        const userPolling = setInterval(() => {
            if (activeTab === 'Compute Ops' || activeTab === 'Infrastructure' || activeTab === 'CDN & Edge') {
                fetchMetrics(); // Fetching metrics also updates active users & infrastructure telemetry
            }
        }, 15000); // Synchronized to 15s AF

        return () => {
            clearInterval(interval);
            clearInterval(userPolling);
        };
    }, [activeTab]);

    const handleDelete = async (repoName: string) => {
        setDeletingRepo(repoName);
        setShowConfirmDelete(true);
    };

    const handleDeleteConfirm = async () => {
        if (!deletingRepo) return;
        try {
            const res = await fetch(`/api/developer/repos/${deletingRepo}`, {
                method: 'DELETE',
                headers: getHeaders()
            });
            if (!res.ok) throw new Error('Failed to delete repository');
            setNotification({ message: `Successfully deleted ${deletingRepo}`, type: 'success' });
            fetchRepos();
            setShowConfirmDelete(false);
            setShowEditModal(false);
            setDeletingRepo(null);
        } catch (err: any) {
            setNotification({ message: err.message, type: 'error' });
        }
    };

    const filteredRepos = repos.filter(repo =>
        repo.name !== 'identity-assets' && (
            repo.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
            repo.tech.toLowerCase().includes(searchTerm.toLowerCase())
        )
    );

    return (
        <div className="min-h-screen bg-[#f8f9fa] text-gray-900 font-body flex transition-all">

            {/* Sidebar */}
            <aside className="w-72 bg-white border-r border-gray-100 flex flex-col p-6 sticky top-0 h-screen z-20">
                <div className="flex items-center gap-3 mb-12">
                    <div className="w-10 h-10 bg-orange-600 rounded-xl flex items-center justify-center shadow-lg shadow-orange-100">
                        <Terminal className="w-6 h-6 text-white" />
                    </div>
                    <span className="font-bold text-xl tracking-tight text-gray-900">DEV HUB</span>
                    <button
                        onClick={() => window.location.reload()}
                        className="ml-auto p-2 hover:bg-gray-100 rounded-lg transition-colors text-gray-400 hover:text-orange-600"
                        title="Refresh page"
                    >
                        <RefreshCw size={16} />
                    </button>
                </div>

                <nav className="flex-1 space-y-2">
                    <NavItem icon={<GitBranch className="w-5 h-5" />} label="Repositories" active={activeTab === 'Repositories'} onClick={() => setActiveTab('Repositories')} />
                    <NavItem icon={<Database className="w-5 h-5" />} label="Database Monitor" active={activeTab === 'Database Monitor'} onClick={() => setActiveTab('Database Monitor')} />
                    <NavItem icon={<Server className="w-5 h-5" />} label="Infrastructure" active={activeTab === 'Infrastructure'} onClick={() => setActiveTab('Infrastructure')} />
                    <NavItem icon={<ShieldCheck className="w-5 h-5" />} label="Security Audits" active={activeTab === 'Security Audits'} onClick={() => setActiveTab('Security Audits')} />
                    <NavItem icon={<Cpu className="w-5 h-5" />} label="Compute Ops" active={activeTab === 'Compute Ops'} onClick={() => setActiveTab('Compute Ops')} />
                    <NavItem icon={<Globe className="w-5 h-5" />} label="CDN & Edge" active={activeTab === 'CDN & Edge'} onClick={() => setActiveTab('CDN & Edge')} />
                    <div className="h-px bg-gray-50 my-4 mx-2"></div>
                    <NavItem icon={<Package className="w-5 h-5" />} label="Product Requests" active={activeTab === 'Product Requests'} onClick={() => setActiveTab('Product Requests')} />
                    <NavItem icon={<MessageSquare className="w-5 h-5" />} label="User Grievances" active={activeTab === 'User Grievances'} onClick={() => setActiveTab('User Grievances')} />
                    <div className="h-px bg-gray-50 my-4 mx-2"></div>
                    <Link href="/developer/dashboard/profile" className="w-full flex items-center gap-3 text-gray-400 hover:text-orange-600 transition-colors px-4 py-3 rounded-xl hover:bg-orange-50">
                        <UserIcon className="w-5 h-5" />
                        <span className="font-bold text-sm">My Profile</span>
                    </Link>
                </nav>

                <div className="mt-auto pt-6 border-t border-gray-50">
                    <button
                        onClick={async () => {
                            if (currentDeveloper) {
                                await fetch('/api/developer/logout', {
                                    method: 'POST',
                                    headers: { ...getHeaders(), 'Content-Type': 'application/json' },
                                    body: JSON.stringify({
                                        email: currentDeveloper.email,
                                        username: currentDeveloper.username
                                    })
                                });
                            }
                            sessionStorage.removeItem('jamps_developer');
                            localStorage.setItem('jamps_dev_logout', Date.now().toString());
                            router.push('/developer');
                        }}
                        className="w-full flex items-center gap-3 text-gray-400 hover:text-red-500 transition-colors px-4 py-3 rounded-xl hover:bg-red-50"
                    >
                        <LogOut className="w-5 h-5" />
                        <span className="font-bold text-sm">Terminate Session</span>
                    </button>
                </div>
            </aside>

            {/* Main Content */}
            <main className="flex-1 p-8 overflow-y-auto relative">
                {activeTab === 'Repositories' && (
                    <>
                        {/* Top Header */}
                        <header className="flex justify-between items-center mb-12">
                            <div>
                                <div className="flex items-center gap-3 mb-2">
                                    <h1 className="text-4xl font-bold font-heading tracking-tight text-gray-900">Organization Modules</h1>
                                    <div className="px-3 py-1 bg-green-100 text-green-700 rounded-full text-[10px] font-black uppercase tracking-widest border border-green-200">
                                        GitHub Connected: JAMPS-Ltd
                                    </div>
                                </div>
                                <p className="text-gray-500 text-sm">Real-time repository access and deployment monitoring.</p>
                            </div>

                            <div className="flex items-center gap-4">
                                <div className="relative">
                                    <Search className="w-4 h-4 absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
                                    <input
                                        type="text"
                                        placeholder="Search modules..."
                                        value={searchTerm}
                                        onChange={(e) => setSearchTerm(e.target.value)}
                                        className="pl-11 pr-4 py-3 bg-white border border-gray-100 rounded-2xl w-64 focus:outline-none focus:border-orange-500 transition-all text-sm shadow-sm"
                                    />
                                </div>
                                <button
                                    onClick={fetchRepos}
                                    disabled={loading}
                                    className="p-3 bg-white border border-gray-100 text-gray-400 hover:text-orange-600 rounded-2xl transition-all shadow-sm active:scale-95 disabled:opacity-50"
                                >
                                    <RefreshCw className={`w-5 h-5 ${loading ? 'animate-spin' : ''}`} />
                                </button>
                                <button
                                    onClick={() => setShowNewModal(true)}
                                    className="flex items-center gap-2 bg-orange-600 hover:bg-orange-700 text-white px-6 py-3 rounded-2xl font-bold shadow-lg shadow-orange-100 transition-all active:scale-95 text-sm"
                                >
                                    <Plus className="w-4 h-4" />
                                    New Module
                                </button>
                            </div>
                        </header>

                        {/* Stats Grid */}
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-12">
                            <StatCard label="Total Modules" value={repos.filter(r => r.name !== 'identity-assets').length.toString()} status="online" />
                            <StatCard label="Organization" value="JAMPS-Ltd" status="secure" />
                            <StatCard label="Access Level" value="Administrator" status="normal" />
                        </div>

                        {/* Repository Grid */}
                        <div className="bg-white rounded-[2.5rem] border border-gray-100 shadow-sm overflow-hidden p-4">
                            {loading && repos.length === 0 ? (
                                <div className="py-20 flex flex-col items-center justify-center text-gray-400 gap-4">
                                    <RefreshCw className="w-8 h-8 animate-spin text-orange-500" />
                                    <p className="font-bold text-sm uppercase tracking-widest">Synchronizing with GitHub...</p>
                                </div>
                            ) : error ? (
                                <div className="py-20 flex flex-col items-center justify-center text-red-500 gap-4">
                                    <div className="w-12 h-12 bg-red-50 rounded-2xl flex items-center justify-center">
                                        <Lock className="w-6 h-6" />
                                    </div>
                                    <p className="font-bold text-sm uppercase tracking-widest text-center">
                                        Connection Error<br />
                                        <span className="text-[10px] text-gray-400">{error}</span>
                                    </p>
                                    <button onClick={fetchRepos} className="text-xs font-bold underline underline-offset-4">Retry Connection</button>
                                </div>
                            ) : (
                                <div className="overflow-x-auto">
                                    <table className="w-full text-left">
                                        <thead>
                                            <tr className="border-b border-gray-50 font-bold text-gray-400 text-xs uppercase tracking-widest">
                                                <th className="px-6 py-4">Module Name</th>
                                                <th className="px-6 py-4">Security Status</th>
                                                <th className="px-6 py-4">Primary Branch</th>
                                                <th className="px-6 py-4">Main Language</th>
                                                <th className="px-6 py-4">Action</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-gray-50">
                                            {filteredRepos.map((repo, i) => (
                                                <tr key={i} className="hover:bg-gray-50/50 transition-colors group">
                                                    <td className="px-6 py-6 font-bold text-gray-800 flex items-center gap-3">
                                                        <div className="w-8 h-8 bg-black/5 rounded flex items-center justify-center text-[10px] text-gray-500 uppercase font-black">
                                                            {(repo.tech || '???').substring(0, 3)}
                                                        </div>
                                                        <div>
                                                            <span className="block">{repo.name}</span>
                                                            <span className="text-[10px] text-gray-400 font-normal">{repo.description || 'No description provided'}</span>
                                                        </div>
                                                    </td>
                                                    <td className="px-6 py-4">
                                                        <span className={`px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-tighter ${repo.status === 'Healthy' ? 'bg-green-100 text-green-700' :
                                                            repo.status === 'Archived' ? 'bg-gray-100 text-gray-500' :
                                                                'bg-blue-100 text-blue-700'
                                                            }`}>
                                                            {repo.status}
                                                        </span>
                                                    </td>
                                                    <td className="px-6 py-4 font-mono text-xs text-gray-500 flex items-center gap-2">
                                                        <GitBranch className="w-3 h-3" /> {repo.branch}
                                                    </td>
                                                    <td className="px-6 py-4 text-sm font-bold text-gray-600">{repo.tech}</td>
                                                    <td className="px-6 py-4">
                                                        <div className="flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                                                            <button
                                                                onClick={() => { setSelectedRepo(repo); setShowFileModal(true); }}
                                                                className="p-2 hover:bg-blue-50 text-blue-400 hover:text-blue-600 rounded-lg transition-all"
                                                                title="Review Files"
                                                            >
                                                                <Eye className="w-5 h-5" />
                                                            </button>
                                                            <a href={repo.url} target="_blank" rel="noopener noreferrer" className="p-2 hover:bg-orange-50 text-gray-400 hover:text-orange-600 rounded-lg transition-all" title="View on GitHub">
                                                                <ExternalLink className="w-5 h-5" />
                                                            </a>
                                                            <button
                                                                onClick={() => { setSelectedRepo(repo); setShowEditModal(true); }}
                                                                className="p-2 hover:bg-gray-100 text-gray-400 hover:text-gray-900 rounded-lg transition-all"
                                                                title="Settings"
                                                            >
                                                                <Settings className="w-5 h-5" />
                                                            </button>
                                                        </div>
                                                    </td>
                                                </tr>
                                            ))}
                                            {filteredRepos.length === 0 && !loading && (
                                                <tr>
                                                    <td colSpan={5} className="text-center py-20 text-gray-400 font-bold uppercase tracking-widest text-xs">
                                                        No modules found matching your search.
                                                    </td>
                                                </tr>
                                            )}
                                        </tbody>
                                    </table>
                                </div>
                            )}
                        </div>
                    </>
                )}

                {activeTab === 'Database Monitor' && (
                    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
                        <header className="flex justify-between items-center">
                            <div>
                                <h1 className="text-4xl font-bold font-heading tracking-tight text-gray-900 mb-2">Database Monitor</h1>
                                <p className="text-gray-500 text-sm">Real-time telemetry and record access from the primary SQL clusters.</p>
                            </div>
                            <button
                                onClick={() => fetchUsers()}
                                disabled={loadingUsers}
                                className="p-3 bg-white border border-gray-100 text-gray-400 hover:text-orange-600 rounded-2xl transition-all shadow-sm active:scale-95 disabled:opacity-50"
                            >
                                <RefreshCw className={`w-5 h-5 ${loadingUsers ? 'animate-spin' : ''}`} />
                            </button>
                        </header>

                        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                            <StatCard label="Live Connections" value={dbStats.connections} status="online" />
                            <StatCard label="P99 Latency" value={dbStats.latency} status="normal" />
                            <StatCard label="Global Storage" value={dbStats.storage} status="normal" />
                            <StatCard label="System Uptime" value={dbStats.uptime} status="online" />
                        </div>

                        <div className="bg-orange-600/5 border border-orange-500/20 p-4 rounded-2xl flex items-center justify-between mb-8">
                            <div className="flex items-center gap-3">
                                <div className="w-2 h-2 rounded-full bg-orange-500 animate-pulse"></div>
                                <p className="text-xs font-bold text-orange-900 uppercase tracking-widest">Centralized Data Collection Active</p>
                            </div>
                            <span className="text-[10px] text-orange-600 font-black uppercase">Persisting to SystemMetric Store</span>
                        </div>

                        <div className="bg-white rounded-[2.5rem] border border-gray-100 shadow-sm overflow-hidden">
                            <div className="p-8 border-b border-gray-50 bg-gray-50/30 flex flex-col md:flex-row justify-between items-center gap-6">
                                <div className="flex flex-col md:flex-row items-center gap-4">
                                    <div className="flex items-center gap-3">
                                        <Database className="w-5 h-5 text-orange-500" />
                                        <h3 className="font-bold text-gray-900 font-heading">{dbViewMode === 'users' ? 'User Security Records' : 'Developer Identity Records'}</h3>
                                    </div>
                                    <div className="bg-white border border-gray-100 p-1 rounded-xl flex gap-1 shadow-sm">
                                        <button
                                            onClick={() => { setDbViewMode('users'); setUsers([]); }}
                                            className={`px-4 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-widest transition-all ${dbViewMode === 'users' ? 'bg-orange-600 text-white shadow-md' : 'text-gray-400 hover:text-gray-600'}`}
                                        >
                                            Users
                                        </button>
                                        <button
                                            onClick={() => { setDbViewMode('developers'); setUsers([]); }}
                                            className={`px-4 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-widest transition-all ${dbViewMode === 'developers' ? 'bg-orange-600 text-white shadow-md' : 'text-gray-400 hover:text-gray-600'}`}
                                        >
                                            Developers
                                        </button>
                                    </div>
                                    <span className="px-2 py-0.5 bg-gray-100 text-gray-500 rounded-md text-[8px] font-black uppercase tracking-widest">Total Records: {users.length}</span>
                                </div>
                                <div className="relative w-full md:w-96 group">
                                    <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 group-focus-within:text-orange-500 transition-colors" />
                                    <input
                                        type="text"
                                        placeholder="Search Identity, Email or Name..."
                                        value={dbSearchTerm}
                                        onChange={(e) => setDbSearchTerm(e.target.value)}
                                        className="w-full bg-white border border-gray-100 rounded-2xl py-3 pl-11 pr-4 text-sm focus:outline-none focus:border-orange-500 transition-all shadow-sm group-hover:border-gray-200"
                                    />
                                </div>
                            </div>

                            {loadingUsers && users.length === 0 ? (
                                <div className="py-20 flex flex-col items-center justify-center text-gray-400 gap-4">
                                    <RefreshCw className="w-8 h-8 animate-spin text-orange-500" />
                                    <p className="font-bold text-sm uppercase tracking-widest">Querying SQL Cluster...</p>
                                </div>
                            ) : (
                                <div className="overflow-x-auto">
                                    <table className="w-full text-left">
                                        <thead>
                                            <tr className="border-b border-gray-50 font-bold text-gray-400 text-xs uppercase tracking-widest">
                                                <th className="px-6 py-4">Identity / Name</th>
                                                <th className="px-6 py-4">{dbViewMode === 'users' ? 'Credentials (Hashed)' : 'Privileged Role'}</th>
                                                <th className="px-6 py-4">{dbViewMode === 'users' ? 'Requests' : 'Access Level'}</th>
                                                <th className="px-6 py-4">{dbViewMode === 'users' ? 'Creation Date' : 'Last Active'}</th>
                                                <th className="px-6 py-4">Status</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-gray-50">
                                            {users.filter(user => {
                                                const search = dbSearchTerm.toLowerCase();
                                                return user.username.toLowerCase().includes(search) ||
                                                    user.email.toLowerCase().includes(search) ||
                                                    (user.name?.toLowerCase().includes(search));
                                            }).map((user: any, i) => (
                                                <tr key={i} className="hover:bg-gray-50/50 transition-colors group">
                                                    <td className="px-6 py-6 font-bold text-gray-800">
                                                        <div className="flex items-center gap-3">
                                                            <div className={`w-10 h-10 rounded-xl flex items-center justify-center font-bold text-xs uppercase border ${dbViewMode === 'users' ? 'bg-orange-50 text-orange-600 border-orange-100' : 'bg-blue-50 text-blue-600 border-blue-100'}`}>
                                                                {user.username.substring(0, 2)}
                                                            </div>
                                                            <div>
                                                                <span className="block text-sm">{user.username}</span>
                                                                {user.name && <span className={`block text-[10px] font-black uppercase tracking-tighter -mt-0.5 ${dbViewMode === 'users' ? 'text-orange-600' : 'text-blue-600'}`}>{user.name}</span>}
                                                                <span className="text-[10px] text-gray-400 font-normal">{user.email}</span>
                                                            </div>
                                                        </div>
                                                    </td>
                                                    <td className="px-6 py-4">
                                                        {dbViewMode === 'users' ? (
                                                            <div className="flex items-center gap-2">
                                                                <Lock className="w-3 h-3 text-gray-300" />
                                                                <code className="text-[10px] text-gray-400 bg-gray-50 px-2 py-1 rounded-lg font-mono truncate max-w-[200px]" title={user.password || 'ENCRYPTED'}>
                                                                    {(user.password || '').substring(0, 32)}...
                                                                </code>
                                                            </div>
                                                        ) : (
                                                            <div className="flex items-center gap-2">
                                                                <Shield className="w-3 h-3 text-blue-500" />
                                                                <span className="text-[10px] font-black text-blue-700 bg-blue-50 px-2 py-1 rounded-lg uppercase tracking-widest">{user.role}</span>
                                                            </div>
                                                        )}
                                                    </td>
                                                    <td className="px-6 py-4">
                                                        {dbViewMode === 'users' ? (
                                                            <span className="text-sm font-bold text-gray-600">{user._count?.requests || 0} Products</span>
                                                        ) : (
                                                            <div className="flex items-center gap-1">
                                                                {Array.from({ length: 5 }).map((_, idx) => (
                                                                    <div key={idx} className={`w-1.5 h-1.5 rounded-full ${idx < (user.accessLevel / 2) ? 'bg-blue-500' : 'bg-gray-200'}`}></div>
                                                                ))}
                                                                <span className="text-[10px] font-black text-gray-400 ml-1">L{user.accessLevel}</span>
                                                            </div>
                                                        )}
                                                    </td>
                                                    <td className="px-6 py-4 text-xs text-gray-500 font-mono">
                                                        {new Date(dbViewMode === 'users' ? user.createdAt : (user.lastActive || user.createdAt)).toLocaleDateString()}
                                                    </td>
                                                    <td className="px-6 py-4">
                                                        <span className={`px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-tighter ${dbViewMode === 'users' ? 'bg-green-100 text-green-700' : 'bg-blue-100 text-blue-700'}`}>
                                                            {dbViewMode === 'users' ? 'Active' : 'Verified'}
                                                        </span>
                                                    </td>
                                                </tr>
                                            ))}
                                            {users.filter(user => {
                                                const search = dbSearchTerm.toLowerCase();
                                                return user.username.toLowerCase().includes(search) ||
                                                    user.email.toLowerCase().includes(search) ||
                                                    (user.name?.toLowerCase().includes(search));
                                            }).length === 0 && !loadingUsers && (
                                                    <tr>
                                                        <td colSpan={5} className="text-center py-20 text-gray-400 font-bold uppercase tracking-widest text-xs">
                                                            No database records found matching "{dbSearchTerm}".
                                                        </td>
                                                    </tr>
                                                )}
                                        </tbody>
                                    </table>
                                </div>
                            )}
                        </div>

                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                            <div className="bg-white p-8 rounded-[2.5rem] border border-gray-100 shadow-sm">
                                <h3 className="font-bold text-gray-900 mb-6 flex items-center gap-2">
                                    <Activity className="w-5 h-5 text-orange-500" /> Recent Centralized Queries
                                </h3>
                                <div className="space-y-4">
                                    {(activeQueries.length > 0 ? activeQueries : [
                                        { query: 'SELECT * FROM "User" LIMIT 50', latency: '2.1ms' },
                                        { query: 'UPDATE "Session" SET "expires" = $1', latency: '4.5ms' },
                                        { query: 'INSERT INTO "SecurityLog" ($1, $2, $3)', latency: '8.2ms' }
                                    ]).map((q, i) => (
                                        <div key={i} className="flex items-center justify-between p-4 bg-gray-50 rounded-2xl border border-gray-100">
                                            <div className="flex items-center gap-3">
                                                <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse"></div>
                                                <code className="text-[11px] text-gray-600 font-mono truncate max-w-[300px]">{q.query}</code>
                                            </div>
                                            <span className="text-[10px] font-bold text-gray-400">{q.latency}</span>
                                        </div>
                                    ))}
                                </div>
                            </div>
                            <div className="bg-white p-8 rounded-[2.5rem] border border-gray-100 shadow-sm">
                                <h3 className="font-bold text-gray-900 mb-6 flex items-center gap-2">
                                    <Database className="w-5 h-5 text-blue-500" /> Storage Distribution
                                </h3>
                                <div className="space-y-6">
                                    <div className="space-y-2">
                                        <div className="flex justify-between text-xs font-bold uppercase tracking-widest text-gray-400">
                                            <span>User Identity Data</span>
                                            <span>~{(users.length * 0.5).toFixed(1)} MB</span>
                                        </div>
                                        <div className="h-2 w-full bg-gray-100 rounded-full overflow-hidden">
                                            <div className="h-full bg-orange-500 transition-all duration-1000" style={{ width: '60%' }}></div>
                                        </div>
                                    </div>
                                    <div className="space-y-2">
                                        <div className="flex justify-between text-xs font-bold uppercase tracking-widest text-gray-400">
                                            <span>Encrypted Asset Blobs</span>
                                            <span>1.8 GB</span>
                                        </div>
                                        <div className="h-2 w-full bg-gray-100 rounded-full overflow-hidden">
                                            <div className="h-full bg-blue-500 transition-all duration-1000" style={{ width: '40%' }}></div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div >
                )
                }

                {
                    activeTab === 'Infrastructure' && (
                        <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
                            <header className="flex justify-between items-center">
                                <div>
                                    <h1 className="text-4xl font-bold font-heading tracking-tight text-gray-900 mb-2">Infrastructure</h1>
                                    <p className="text-gray-500 text-sm">Global node distribution and resource allocation.</p>
                                </div>
                                <button
                                    onClick={fetchMetrics}
                                    disabled={loadingMetrics}
                                    className="p-3 bg-white border border-gray-100 text-gray-400 hover:text-orange-600 rounded-2xl transition-all shadow-sm"
                                >
                                    <RefreshCw className={`w-5 h-5 ${loadingMetrics ? 'animate-spin' : ''}`} />
                                </button>
                            </header>

                            <div className="bg-gray-900 p-8 rounded-[3rem] text-white relative overflow-hidden h-[400px]">
                                <div className="absolute inset-0 opacity-20">
                                    <Globe className="w-full h-full -right-1/4 -bottom-1/4 absolute" />
                                </div>
                                <div className="relative z-10 flex flex-col h-full">
                                    <div className="flex justify-between items-start mb-12">
                                        <div>
                                            <h3 className="text-2xl font-bold mb-1">Global Mesh Network</h3>
                                            <p className="text-gray-400 text-sm">JAMPS Distributed Nodes (JDN)</p>
                                        </div>
                                        <div className="px-4 py-2 bg-green-500/20 text-green-400 rounded-xl text-xs font-bold uppercase tracking-widest border border-green-500/30">Network Healthy</div>
                                    </div>

                                    <div className="mt-auto grid grid-cols-1 md:grid-cols-4 gap-8">
                                        {(metrics?.infrastructure || [
                                            { loc: 'US-EAST', lat: '...', status: 'Syncing' },
                                            { loc: 'EU-WEST', lat: '...', status: 'Syncing' },
                                            { loc: 'ASIA-PACIFIC', lat: '...', status: 'Syncing' },
                                            { loc: 'SOUTH-AMERICA', lat: '...', status: 'Syncing' }
                                        ]).map((node: any, i: number) => (
                                            <div key={i} className="bg-white/5 backdrop-blur-md border border-white/10 p-5 rounded-2xl">
                                                <p className="text-[10px] font-black uppercase text-gray-500 mb-2">{node.loc}</p>
                                                <p className="text-xl font-bold mb-1">{node.lat}{typeof node.lat === 'number' ? 'ms' : ''}</p>
                                                <p className={`text-[10px] font-bold ${node.status === 'Healthy' ? 'text-green-400' : 'text-orange-400'}`}>{node.status}</p>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                                <div className="bg-white p-8 rounded-[2.5rem] border border-gray-100 shadow-sm">
                                    <h3 className="font-bold text-gray-900 mb-6 flex items-center gap-2">
                                        <Server className="w-5 h-5 text-purple-500" /> Provisioned Resources
                                    </h3>
                                    <div className="space-y-4">
                                        <div className="flex justify-between items-center p-4 bg-gray-50 rounded-2xl">
                                            <span className="text-sm font-bold text-gray-600">Total Compute Units</span>
                                            <span className="text-sm font-black text-gray-900">1,024 vCPU</span>
                                        </div>
                                        <div className="flex justify-between items-center p-4 bg-gray-50 rounded-2xl">
                                            <span className="text-sm font-bold text-gray-600">Active Storage Clusters</span>
                                            <span className="text-sm font-black text-gray-900">12 Primary</span>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    )
                }

                {
                    activeTab === 'Security Audits' && (
                        <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
                            <header className="flex justify-between items-center">
                                <div>
                                    <div className="flex items-center gap-4">
                                        <h1 className="text-4xl font-bold font-heading tracking-tight text-gray-900">Security Audits</h1>
                                        <div className="px-3 py-1 bg-blue-100 text-blue-700 rounded-full text-[10px] font-black uppercase tracking-widest border border-blue-200 mt-2">Activity Logs</div>
                                    </div>
                                    <p className="text-gray-500 mt-2">Monitor developer and user activity across the platform.</p>
                                </div>
                                <div className="flex items-center gap-4">
                                    <div className="bg-gray-100 p-1 rounded-xl flex items-center">
                                        <button
                                            onClick={() => setSecurityViewMode('dev')}
                                            className={`px-4 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-widest transition-all ${securityViewMode === 'dev' ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-400 hover:text-gray-600'}`}
                                        >
                                            Dev Activity
                                        </button>
                                        <button
                                            onClick={() => setSecurityViewMode('user')}
                                            className={`px-4 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-widest transition-all ${securityViewMode === 'user' ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-400 hover:text-gray-600'}`}
                                        >
                                            User Activity
                                        </button>
                                    </div>
                                    <button
                                        onClick={fetchLogs}
                                        disabled={loadingLogs}
                                        className="p-3 bg-white border border-gray-100 text-gray-400 hover:text-orange-600 rounded-2xl transition-all shadow-sm"
                                    >
                                        <RefreshCw className={`w-5 h-5 ${loadingLogs ? 'animate-spin' : ''}`} />
                                    </button>
                                </div>
                            </header>

                            {/* Dev Activity Section */}
                            {securityViewMode === 'dev' && (
                                <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-700">
                                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                                        <button onClick={() => setDevActivityFilter('all')}>
                                            <StatCard label="All Actions" value={auditLogs.filter(l => getLogType(l) === 'Developer').length.toString()} status={devActivityFilter === 'all' ? 'online' : 'normal'} />
                                        </button>
                                        <button onClick={() => setDevActivityFilter('login')}>
                                            <StatCard label="Dev Login" value={auditLogs.filter(l => getLogType(l) === 'Developer' && l.event.toLowerCase() === 'dev login').length.toString()} status={devActivityFilter === 'login' ? 'online' : 'normal'} />
                                        </button>
                                        <button onClick={() => setDevActivityFilter('logout')}>
                                            <StatCard label="Dev Logout" value={auditLogs.filter(l => getLogType(l) === 'Developer' && l.event.toLowerCase() === 'dev logout').length.toString()} status={devActivityFilter === 'logout' ? 'online' : 'normal'} />
                                        </button>
                                        <button onClick={() => setDevActivityFilter('review')}>
                                            <StatCard label="Code Reviews" value={auditLogs.filter(l => getLogType(l) === 'Developer' && l.event.toLowerCase() === 'code review sent').length.toString()} status={devActivityFilter === 'review' ? 'online' : 'normal'} />
                                        </button>
                                        <button onClick={() => setDevActivityFilter('status_update')}>
                                            <StatCard label="Status Updates" value={auditLogs.filter(l => getLogType(l) === 'Developer' && l.event.toLowerCase() === 'product status update').length.toString()} status={devActivityFilter === 'status_update' ? 'online' : 'normal'} />
                                        </button>
                                        <button onClick={() => setDevActivityFilter('grievance_update')}>
                                            <StatCard label="Grievance Updates" value={auditLogs.filter(l => {
                                                if (getLogType(l) !== 'Developer') return false;
                                                const evt = l.event.toLowerCase();
                                                return evt === 'grievance resolved' || evt === 'grievance dismissed';
                                            }).length.toString()} status={devActivityFilter === 'grievance_update' ? 'online' : 'normal'} />
                                        </button>
                                        <button onClick={() => setDevActivityFilter('module_create')}>
                                            <StatCard label="Module Created" value={auditLogs.filter(l => getLogType(l) === 'Developer' && l.event.toLowerCase() === 'repository addition').length.toString()} status={devActivityFilter === 'module_create' ? 'online' : 'normal'} />
                                        </button>
                                        <button onClick={() => setDevActivityFilter('module_edit')}>
                                            <StatCard label="Module Edited" value={auditLogs.filter(l => getLogType(l) === 'Developer' && l.event.toLowerCase() === 'repository edit').length.toString()} status={devActivityFilter === 'module_edit' ? 'online' : 'normal'} />
                                        </button>
                                        <button onClick={() => setDevActivityFilter('module_delete')}>
                                            <StatCard label="Module Deleted" value={auditLogs.filter(l => getLogType(l) === 'Developer' && l.event.toLowerCase() === 'repository deletion').length.toString()} status={devActivityFilter === 'module_delete' ? 'online' : 'normal'} />
                                        </button>
                                    </div>

                                    <div className="bg-gray-900 rounded-[2.5rem] border border-gray-800 shadow-2xl overflow-hidden flex flex-col h-[600px]">
                                        <div className="p-6 border-b border-gray-800 bg-gray-900/50 flex justify-between items-center shrink-0">
                                            <h3 className="font-bold text-white flex items-center gap-2">
                                                <Activity className="w-5 h-5 text-orange-500" />
                                                {devActivityFilter === 'all' ? 'All Developer Activity' : `${devActivityFilter.replace('_', ' ').replace(/\b\w/g, c => c.toUpperCase())}`}
                                            </h3>
                                            {devActivityFilter !== 'all' && (
                                                <button
                                                    onClick={() => setDevActivityFilter('all')}
                                                    className="text-[10px] font-black uppercase tracking-widest text-orange-500 hover:underline"
                                                >
                                                    Clear Filter
                                                </button>
                                            )}
                                        </div>
                                        <div className="divide-y divide-gray-800 overflow-y-auto flex-1 custom-scrollbar dark-scrollbar">
                                            {loadingLogs && auditLogs.length === 0 ? (
                                                <div className="py-20 flex flex-col items-center justify-center text-gray-500 gap-4">
                                                    <RefreshCw className="w-8 h-8 animate-spin text-orange-500" />
                                                    <p className="font-bold text-sm uppercase tracking-widest">Loading Activity Logs...</p>
                                                </div>
                                            ) : auditLogs.filter(l => {
                                                if (getLogType(l) !== 'Developer') return false;
                                                const evt = l.event.toLowerCase();
                                                if (devActivityFilter === 'all') return true;
                                                if (devActivityFilter === 'login') return evt === 'dev login';
                                                if (devActivityFilter === 'logout') return evt === 'dev logout';
                                                if (devActivityFilter === 'review') return evt === 'code review sent';
                                                if (devActivityFilter === 'status_update') return evt === 'product status update';
                                                if (devActivityFilter === 'grievance_update') return evt === 'grievance resolved' || evt === 'grievance dismissed';
                                                if (devActivityFilter === 'module_create') return evt === 'repository addition';
                                                if (devActivityFilter === 'module_edit') return evt === 'repository edit';
                                                if (devActivityFilter === 'module_delete') return evt === 'repository deletion';
                                                return true;
                                            }).length === 0 ? (
                                                <div className="py-20 text-center text-gray-500 font-bold uppercase tracking-widest text-xs">
                                                    No {devActivityFilter === 'all' ? 'developer activity' : devActivityFilter.replace('_', ' ')} records found.
                                                </div>
                                            ) : (
                                                auditLogs.filter(l => {
                                                    if (getLogType(l) !== 'Developer') return false;
                                                    const evt = l.event.toLowerCase();
                                                    if (devActivityFilter === 'all') return true;
                                                    if (devActivityFilter === 'login') return evt === 'dev login';
                                                    if (devActivityFilter === 'logout') return evt === 'dev logout';
                                                    if (devActivityFilter === 'review') return evt === 'code review sent';
                                                    if (devActivityFilter === 'status_update') return evt === 'product status update';
                                                    if (devActivityFilter === 'grievance_update') return evt === 'grievance resolved' || evt === 'grievance dismissed';
                                                    if (devActivityFilter === 'module_create') return evt === 'repository addition';
                                                    if (devActivityFilter === 'module_edit') return evt === 'repository edit';
                                                    if (devActivityFilter === 'module_delete') return evt === 'repository deletion';
                                                    return true;
                                                }).map((log, i) => {
                                                    let details: any = {};
                                                    try {
                                                        details = JSON.parse(log.details || '{}');
                                                        console.log('Log Event:', log.event, 'Details:', details, 'Raw:', log.details);
                                                    } catch (e) {
                                                        console.log('Failed to parse details for log:', log.id, 'Raw:', log.details);
                                                    }

                                                    const isExpanded = expandedLogId === log.id;

                                                    return (
                                                        <div key={i} className="border-b border-gray-800 last:border-0">
                                                            <div className="px-6 py-5 flex items-center justify-between hover:bg-gray-800/50 transition-colors">
                                                                <div className="flex items-center gap-4 flex-1 min-w-0">
                                                                    <div className={`w-2.5 h-2.5 rounded-full shrink-0 shadow-lg ${log.level === 'CRITICAL' ? 'bg-red-500 shadow-red-500/50' : log.level === 'WARNING' ? 'bg-orange-500 shadow-orange-500/50' : 'bg-blue-500 shadow-blue-500/50'}`}></div>
                                                                    <div className="min-w-0 flex-1">
                                                                        <div className="flex items-center gap-2 flex-wrap mb-1">
                                                                            <p className="font-bold text-sm text-white">{log.event}</p>
                                                                            {log.username && (
                                                                                <span className="px-2 py-1 bg-orange-500/10 border border-orange-500/20 rounded text-[9px] font-black text-orange-400 uppercase tracking-widest">
                                                                                    DEV: {log.username}
                                                                                </span>
                                                                            )}
                                                                        </div>

                                                                        {/* Second line: User and Module info for module actions and code review */}
                                                                        {(['Code Review Sent', 'Repository Addition', 'Repository Edit', 'Repository Deletion'].includes(log.event)) && (
                                                                            <div className="flex items-center gap-2 flex-wrap mb-1">
                                                                                {details.affectedUser && (
                                                                                    <span className="px-2 py-1 bg-blue-500/10 border border-blue-500/20 rounded text-[9px] font-black text-blue-400 uppercase tracking-widest">
                                                                                        USER: {details.affectedUser}
                                                                                    </span>
                                                                                )}
                                                                                {details.moduleName && (
                                                                                    <span className="px-2 py-1 bg-purple-500/10 border border-purple-500/20 rounded text-[9px] font-black text-purple-400 uppercase tracking-widest">
                                                                                        MODULE: {details.moduleName}
                                                                                    </span>
                                                                                )}
                                                                            </div>
                                                                        )}

                                                                        {/* For Product Status Update and Grievance Resolved, show affected user */}
                                                                        {(['Product Status Update', 'Grievance Resolved'].includes(log.event)) && details.affectedUser && (
                                                                            <div className="flex items-center gap-2 flex-wrap mb-1">
                                                                                <span className="px-2 py-1 bg-blue-500/10 border border-blue-500/20 rounded text-[9px] font-black text-blue-400 uppercase tracking-widest">
                                                                                    USER: {details.affectedUser}
                                                                                </span>
                                                                            </div>
                                                                        )}

                                                                        <p className="text-[10px] text-gray-500 font-bold uppercase tracking-[0.1em] opacity-80 mt-1">{log.origin}</p>
                                                                    </div>
                                                                </div>
                                                                <div className="flex items-center gap-3 shrink-0">
                                                                    <div className="flex flex-col items-end gap-2">
                                                                        <p className="text-[10px] font-mono text-gray-500 opacity-60 font-bold">{new Date(log.createdAt).toLocaleTimeString()}</p>
                                                                        <span className={`text-[8px] uppercase font-black px-2 py-1 rounded ${log.level === 'CRITICAL' ? 'bg-red-500/20 text-red-400 border border-red-500/20' : log.level === 'WARNING' ? 'bg-orange-500/20 text-orange-400 border border-orange-500/20' : 'bg-blue-500/20 text-blue-400 border border-blue-500/20'}`}>
                                                                            {log.level}
                                                                        </span>
                                                                    </div>
                                                                    <button
                                                                        onClick={() => setExpandedLogId(isExpanded ? null : log.id)}
                                                                        className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white text-[10px] font-black uppercase tracking-widest rounded transition-colors"
                                                                    >
                                                                        INFO
                                                                    </button>
                                                                </div>
                                                            </div>

                                                            {/* Expandable Info Section */}
                                                            {isExpanded && (
                                                                <div className="px-6 pb-5 animate-in fade-in slide-in-from-top-2 duration-300">
                                                                    <div className="ml-10 p-4 bg-gray-800/50 border border-gray-700/50 rounded-lg">
                                                                        <h4 className="text-[11px] font-black uppercase tracking-widest text-orange-400 mb-3">Detailed Information</h4>
                                                                        <div className="space-y-2">
                                                                            <div className="flex items-start gap-2">
                                                                                <span className="text-[10px] font-bold text-gray-400 min-w-[80px]">Event ID:</span>
                                                                                <span className="text-[10px] text-gray-300 font-mono">{log.id}</span>
                                                                            </div>
                                                                            <div className="flex items-start gap-2">
                                                                                <span className="text-[10px] font-bold text-gray-400 min-w-[80px]">Timestamp:</span>
                                                                                <span className="text-[10px] text-gray-300 font-mono">{new Date(log.createdAt).toLocaleString()}</span>
                                                                            </div>
                                                                            {log.username && (
                                                                                <div className="flex items-start gap-2">
                                                                                    <span className="text-[10px] font-bold text-gray-400 min-w-[80px]">Developer:</span>
                                                                                    <span className="text-[10px] text-orange-400 font-bold">{log.username}</span>
                                                                                </div>
                                                                            )}
                                                                            {details.affectedUser && (
                                                                                <div className="flex items-start gap-2">
                                                                                    <span className="text-[10px] font-bold text-gray-400 min-w-[80px]">Author:</span>
                                                                                    <span className="text-[10px] text-blue-400 font-bold">{details.affectedUser}</span>
                                                                                </div>
                                                                            )}

                                                                            {/* Action field - content varies by event type */}
                                                                            <div className="flex items-start gap-2 mt-3 pt-3 border-t border-gray-700/50">
                                                                                <span className="text-[10px] font-bold text-gray-400 min-w-[80px]">Action:</span>
                                                                                <div className="flex-1">
                                                                                    {/* Module Creation */}
                                                                                    {log.event === 'Repository Addition' && (
                                                                                        <div className="space-y-1">
                                                                                            <p className="text-[10px] text-gray-300 font-mono">
                                                                                                Module Created: {details.moduleName ? <span className="text-purple-400 font-bold">{details.moduleName}</span> : <span className="text-gray-500">N/A</span>}
                                                                                            </p>
                                                                                            {details.changes && (
                                                                                                <p className="text-[10px] text-gray-400 font-mono leading-relaxed">{details.changes}</p>
                                                                                            )}
                                                                                        </div>
                                                                                    )}

                                                                                    {/* Module Deletion */}
                                                                                    {log.event === 'Repository Deletion' && (
                                                                                        <div className="space-y-1">
                                                                                            <p className="text-[10px] text-gray-300 font-mono">
                                                                                                Module Deleted: {details.moduleName ? <span className="text-red-400 font-bold">{details.moduleName}</span> : <span className="text-gray-500">N/A</span>}
                                                                                            </p>
                                                                                            {details.deleterName && (
                                                                                                <p className="text-[10px] text-gray-400 font-mono">
                                                                                                    Deleted by: <span className="text-orange-400">{details.deleterName}</span>
                                                                                                </p>
                                                                                            )}
                                                                                            {details.changes && (
                                                                                                <p className="text-[10px] text-gray-400 font-mono leading-relaxed">{details.changes}</p>
                                                                                            )}
                                                                                        </div>
                                                                                    )}

                                                                                    {/* Module Edit */}
                                                                                    {log.event === 'Repository Edit' && (
                                                                                        <div className="space-y-3">
                                                                                            {details.changes && (
                                                                                                <p className="text-[10px] text-gray-500 font-mono italic border-b border-gray-100 pb-2 mb-2">{details.changes}</p>
                                                                                            )}

                                                                                            {/* JAMPS Store Metadata Changes */}
                                                                                            {details.newCustomName && (
                                                                                                <div className="flex items-center gap-2 text-[10px] font-mono border-t border-white/5 pt-1 mt-1">
                                                                                                    <span className="text-orange-400/70 w-16 text-right font-bold uppercase tracking-wider">Display:</span>
                                                                                                    <span className="text-red-400/50 line-through">{details.oldCustomName || 'None'}</span>
                                                                                                    <span className="text-gray-500">→</span>
                                                                                                    <span className="text-orange-400 font-bold">{details.newCustomName}</span>
                                                                                                </div>
                                                                                            )}
                                                                                            {details.newAdditionalInfo && (
                                                                                                <div className="flex items-start gap-2 text-[10px] font-mono">
                                                                                                    <span className="text-orange-400/70 w-16 text-right font-bold uppercase tracking-wider shrink-0">Info:</span>
                                                                                                    <div className="flex-1">
                                                                                                        <div className="text-red-400/40 line-through decoration-red-400/30 mb-0.5">{details.oldAdditionalInfo ? (details.oldAdditionalInfo.substring(0, 40) + '...') : 'None'}</div>
                                                                                                        <div className="text-orange-400/90 font-medium">{details.newAdditionalInfo}</div>
                                                                                                    </div>
                                                                                                </div>
                                                                                            )}

                                                                                            <div className="space-y-2">
                                                                                                {/* Name / Desc Changes */}
                                                                                                {details.oldName && details.newName && (
                                                                                                    <div className="flex items-center gap-2 text-[10px] font-mono">
                                                                                                        <span className="text-gray-400 w-16 text-right font-bold uppercase tracking-wider">Renamed:</span>
                                                                                                        <span className="text-red-400 line-through decoration-red-400">{details.oldName}</span>
                                                                                                        <span className="text-gray-300">→</span>
                                                                                                        <span className="text-green-500 font-bold">{details.newName}</span>
                                                                                                    </div>
                                                                                                )}
                                                                                                {details.oldDescription && details.newDescription && (
                                                                                                    <div className="flex items-start gap-2 text-[10px] font-mono">
                                                                                                        <span className="text-gray-400 w-16 text-right font-bold uppercase tracking-wider shrink-0">Desc:</span>
                                                                                                        <div className="flex-1">
                                                                                                            <div className="text-red-400/70 line-through decoration-red-400/50 mb-0.5">{details.oldDescription.substring(0, 50)}{details.oldDescription.length > 50 && '...'}</div>
                                                                                                            <div className="text-green-500">{details.newDescription}</div>
                                                                                                        </div>
                                                                                                    </div>
                                                                                                )}

                                                                                                {/* File Lists */}
                                                                                                {[
                                                                                                    { label: 'Added', key: 'fileAdded', color: 'text-green-500', bg: 'bg-green-500/10' },
                                                                                                    { label: 'Updated', key: 'fileUpdated', color: 'text-blue-500', bg: 'bg-blue-500/10' },
                                                                                                    { label: 'Removed', key: 'fileRemoved', color: 'text-red-500', bg: 'bg-red-500/10' }
                                                                                                ].map(type => {
                                                                                                    const content = details[type.key];
                                                                                                    if (!content) return null;
                                                                                                    const files = content.split(',').map((s: string) => s.trim());
                                                                                                    return (
                                                                                                        <div key={type.key} className="flex items-start gap-2 text-[10px] font-mono">
                                                                                                            <span className={`w-16 text-right font-bold uppercase tracking-wider shrink-0 ${type.color}`}>{type.label}:</span>
                                                                                                            <div className="flex flex-wrap gap-1 flex-1">
                                                                                                                {files.map((f: string, idx: number) => (
                                                                                                                    <span key={idx} className={`px-1.5 py-0.5 rounded ${type.bg} ${type.color} border border-${type.color.split('-')[1]}-200`}>
                                                                                                                        {f}
                                                                                                                    </span>
                                                                                                                ))}
                                                                                                            </div>
                                                                                                        </div>
                                                                                                    );
                                                                                                })}
                                                                                            </div>
                                                                                        </div>
                                                                                    )}

                                                                                    {/* Code Review */}
                                                                                    {log.event === 'Code Review Sent' && (
                                                                                        <div className="space-y-1">
                                                                                            <p className="text-[10px] text-gray-300 font-mono mb-2">
                                                                                                Code Review for: {details.moduleName ? <span className="text-purple-400 font-bold">{details.moduleName}</span> : <span className="text-gray-500">N/A</span>}
                                                                                            </p>
                                                                                            {details.reviewContent && (
                                                                                                <div className="pl-3 border-l-2 border-blue-500/50 bg-gray-800/30 p-2 rounded">
                                                                                                    <p className="text-[10px] text-gray-300 font-mono leading-relaxed italic">{details.reviewContent}</p>
                                                                                                </div>
                                                                                            )}
                                                                                            {details.changes && !details.reviewContent && (
                                                                                                <div className="pl-3 border-l-2 border-blue-500/50 bg-gray-800/30 p-2 rounded">
                                                                                                    <p className="text-[10px] text-gray-300 font-mono leading-relaxed italic">{details.changes}</p>
                                                                                                </div>
                                                                                            )}
                                                                                        </div>
                                                                                    )}

                                                                                    {/* Fallback for all other actions */}
                                                                                    {!['Repository Addition', 'Repository Deletion', 'Repository Edit', 'Code Review Sent'].includes(log.event) && (
                                                                                        details.changes ? (
                                                                                            <p className="text-[10px] text-gray-300 font-mono leading-relaxed">{details.changes}</p>
                                                                                        ) : log.details && typeof log.details === 'string' ? (
                                                                                            <p className="text-[10px] text-gray-300 font-mono leading-relaxed">{log.details}</p>
                                                                                        ) : (
                                                                                            <p className="text-[10px] text-gray-500 italic">No additional details available</p>
                                                                                        )
                                                                                    )}
                                                                                </div>
                                                                            </div>
                                                                        </div>
                                                                    </div>
                                                                </div>
                                                            )}
                                                        </div>
                                                    );
                                                })
                                            )}
                                        </div>
                                    </div>
                                </div>
                            )}

                            {/* User Activity Section */}
                            {securityViewMode === 'user' && (
                                <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-700">
                                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                                        <button onClick={() => setUserActivityFilter('all')}>
                                            <StatCard label="All Actions" value={auditLogs.filter(l => getLogType(l) === 'User').length.toString()} status={userActivityFilter === 'all' ? 'online' : 'normal'} />
                                        </button>
                                        <button onClick={() => setUserActivityFilter('login')}>
                                            <StatCard label="User Login" value={auditLogs.filter(l => getLogType(l) === 'User' && l.event.toLowerCase() === 'user login').length.toString()} status={userActivityFilter === 'login' ? 'online' : 'normal'} />
                                        </button>
                                        <button onClick={() => setUserActivityFilter('logout')}>
                                            <StatCard label="User Logout" value={auditLogs.filter(l => getLogType(l) === 'User' && l.event.toLowerCase() === 'user logout').length.toString()} status={userActivityFilter === 'logout' ? 'online' : 'normal'} />
                                        </button>
                                        <button onClick={() => setUserActivityFilter('module_download')}>
                                            <StatCard label="Downloads" value={auditLogs.filter(l => getLogType(l) === 'User' && l.event.toLowerCase() === 'product download').length.toString()} status={userActivityFilter === 'module_download' ? 'online' : 'normal'} />
                                        </button>
                                        <button onClick={() => setUserActivityFilter('product_request')}>
                                            <StatCard label="Requests Made" value={auditLogs.filter(l => getLogType(l) === 'User' && l.event.toLowerCase() === 'product request').length.toString()} status={userActivityFilter === 'product_request' ? 'online' : 'normal'} />
                                        </button>
                                        <button onClick={() => setUserActivityFilter('grievance_filed')}>
                                            <StatCard label="Grievances Filed" value={auditLogs.filter(l => getLogType(l) === 'User' && l.event.toLowerCase() === 'grievance submission').length.toString()} status={userActivityFilter === 'grievance_filed' ? 'online' : 'normal'} />
                                        </button>
                                        <button onClick={() => setUserActivityFilter('module_create')}>
                                            <StatCard label="Module Addition" value={auditLogs.filter(l => getLogType(l) === 'User' && l.event.toLowerCase() === 'repository addition').length.toString()} status={userActivityFilter === 'module_create' ? 'online' : 'normal'} />
                                        </button>
                                        <button onClick={() => setUserActivityFilter('module_edit')}>
                                            <StatCard label="Module Edits" value={auditLogs.filter(l => getLogType(l) === 'User' && l.event.toLowerCase() === 'repository edit').length.toString()} status={userActivityFilter === 'module_edit' ? 'online' : 'normal'} />
                                        </button>
                                        <button onClick={() => setUserActivityFilter('module_delete')}>
                                            <StatCard label="Modules Deleted" value={auditLogs.filter(l => getLogType(l) === 'User' && l.event.toLowerCase() === 'repository deletion').length.toString()} status={userActivityFilter === 'module_delete' ? 'online' : 'normal'} />
                                        </button>
                                    </div>

                                    <div className="bg-white rounded-[2.5rem] border border-gray-100 shadow-sm overflow-hidden flex flex-col h-[600px]">
                                        <div className="p-6 border-b border-gray-50 bg-gray-50/50 flex justify-between items-center shrink-0">
                                            <h3 className="font-bold text-gray-700 flex items-center gap-2">
                                                <Users className="w-5 h-5 text-purple-600" />
                                                {userActivityFilter === 'all' ? 'All User Activity' : `${userActivityFilter.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase())}`}
                                            </h3>
                                            {userActivityFilter !== 'all' && (
                                                <button
                                                    onClick={() => setUserActivityFilter('all')}
                                                    className="text-[10px] font-black uppercase tracking-widest text-purple-600 hover:underline"
                                                >
                                                    Clear Filter
                                                </button>
                                            )}
                                        </div>
                                        <div className="divide-y divide-gray-50 overflow-y-auto flex-1 custom-scrollbar">
                                            {loadingLogs && auditLogs.length === 0 ? (
                                                <div className="py-20 flex flex-col items-center justify-center text-gray-400 gap-4">
                                                    <RefreshCw className="w-8 h-8 animate-spin text-purple-600" />
                                                    <p className="font-bold text-sm uppercase tracking-widest">Loading User Activity...</p>
                                                </div>
                                            ) : auditLogs.filter(l => {
                                                if (getLogType(l) !== 'User') return false;
                                                const evt = l.event.toLowerCase();
                                                if (userActivityFilter === 'all') return true;
                                                if (userActivityFilter === 'login') return evt === 'user login';
                                                if (userActivityFilter === 'logout') return evt === 'user logout';
                                                if (userActivityFilter === 'module_download') return evt === 'product download';
                                                if (userActivityFilter === 'product_request') return evt === 'product request';
                                                if (userActivityFilter === 'grievance_filed') return evt === 'grievance submission';
                                                if (userActivityFilter === 'module_create') return evt === 'repository addition';
                                                if (userActivityFilter === 'module_edit') return evt === 'repository edit';
                                                if (userActivityFilter === 'module_delete') return evt === 'repository deletion';
                                                return true;
                                            }).length === 0 ? (
                                                <div className="py-20 text-center text-gray-400 font-bold uppercase tracking-widest text-xs">
                                                    No {userActivityFilter === 'all' ? 'user activity' : userActivityFilter.replace(/_/g, ' ')} records found.
                                                </div>
                                            ) : (
                                                auditLogs.filter(l => {
                                                    if (getLogType(l) !== 'User') return false;
                                                    const evt = l.event.toLowerCase();
                                                    if (userActivityFilter === 'all') return true;
                                                    if (userActivityFilter === 'login') return evt === 'user login';
                                                    if (userActivityFilter === 'logout') return evt === 'user logout';
                                                    if (userActivityFilter === 'module_download') return evt === 'product download';
                                                    if (userActivityFilter === 'product_request') return evt === 'product request';
                                                    if (userActivityFilter === 'grievance_filed') return evt === 'grievance submission';
                                                    if (userActivityFilter === 'module_create') return evt === 'repository addition';
                                                    if (userActivityFilter === 'module_edit') return evt === 'repository edit';
                                                    if (userActivityFilter === 'module_delete') return evt === 'repository deletion';
                                                    return true;
                                                }).map((log, i) => {
                                                    let details: any = {};
                                                    try {
                                                        details = JSON.parse(log.details || '{}');
                                                    } catch (e) { }

                                                    const isExpanded = expandedLogId === log.id;

                                                    return (
                                                        <div key={i} className="border-b border-gray-50 last:border-0">
                                                            <div className="px-6 py-5 flex items-center justify-between hover:bg-gray-50 transition-colors">
                                                                <div className="flex items-center gap-4 flex-1 min-w-0">
                                                                    <div className={`w-2 h-2 rounded-full shrink-0 ${log.level === 'CRITICAL' ? 'bg-red-500' : log.level === 'WARNING' ? 'bg-orange-500' : 'bg-purple-500'}`}></div>
                                                                    <div className="min-w-0 flex-1">
                                                                        <div className="flex items-center gap-2 flex-wrap">
                                                                            <p className="font-bold text-sm text-gray-800">{log.event}</p>
                                                                            {log.username && (
                                                                                <span className="px-1.5 py-0.5 rounded text-[8px] font-black uppercase tracking-widest border bg-purple-50 text-purple-600 border-purple-200">
                                                                                    {log.username}
                                                                                </span>
                                                                            )}
                                                                        </div>
                                                                        <p className="text-[10px] text-gray-400 uppercase font-black truncate">
                                                                            {log.origin}
                                                                        </p>
                                                                    </div>
                                                                </div>
                                                                <div className="flex items-center gap-3 shrink-0">
                                                                    <div className="text-right">
                                                                        <p className="text-[9px] font-bold text-gray-400">
                                                                            {new Date(log.createdAt).toLocaleTimeString()}
                                                                        </p>
                                                                        <span className={`text-[8px] uppercase font-black px-1.5 py-0.5 rounded-md ${log.level === 'CRITICAL' ? 'bg-red-50 text-red-600' : log.level === 'WARNING' ? 'bg-orange-50 text-orange-600' : 'bg-purple-50 text-purple-600'}`}>
                                                                            {log.level}
                                                                        </span>
                                                                    </div>
                                                                    <button
                                                                        onClick={() => setExpandedLogId(isExpanded ? null : log.id)}
                                                                        className="px-3 py-1.5 bg-purple-600 hover:bg-purple-700 text-white text-[10px] font-black uppercase tracking-widest rounded transition-colors"
                                                                    >
                                                                        INFO
                                                                    </button>
                                                                </div>
                                                            </div>

                                                            {/* Expandable Info Section */}
                                                            {isExpanded && (
                                                                <div className="px-6 pb-5 animate-in fade-in slide-in-from-top-2 duration-300">
                                                                    <div className="ml-10 p-4 bg-purple-50 border border-purple-200 rounded-lg">
                                                                        <h4 className="text-[11px] font-black uppercase tracking-widest text-purple-600 mb-3">Detailed Information</h4>
                                                                        <div className="space-y-2">
                                                                            <div className="flex items-start gap-2">
                                                                                <span className="text-[10px] font-bold text-gray-500 min-w-[80px]">Event ID:</span>
                                                                                <span className="text-[10px] text-gray-700 font-mono">{log.id}</span>
                                                                            </div>
                                                                            <div className="flex items-start gap-2">
                                                                                <span className="text-[10px] font-bold text-gray-500 min-w-[80px]">Timestamp:</span>
                                                                                <span className="text-[10px] text-gray-700 font-mono">{new Date(log.createdAt).toLocaleString()}</span>
                                                                            </div>
                                                                            {log.username && (
                                                                                <div className="flex items-start gap-2">
                                                                                    <span className="text-[10px] font-bold text-gray-500 min-w-[80px]">User:</span>
                                                                                    <span className="text-[10px] text-purple-600 font-bold">{log.username}</span>
                                                                                </div>
                                                                            )}
                                                                            {details.moduleName && (
                                                                                <div className="flex items-start gap-2">
                                                                                    <span className="text-[10px] font-bold text-gray-500 min-w-[80px]">Module:</span>
                                                                                    <span className="text-[10px] text-purple-600 font-bold">{details.moduleName}</span>
                                                                                </div>
                                                                            )}
                                                                            {details.productName && (
                                                                                <div className="flex items-start gap-2">
                                                                                    <span className="text-[10px] font-bold text-gray-500 min-w-[80px]">Product:</span>
                                                                                    <span className="text-[10px] text-purple-600 font-bold">{details.productName}</span>
                                                                                </div>
                                                                            )}
                                                                            {/* Rich Details for Repository Edit */}
                                                                            {log.event === 'Repository Edit' && (
                                                                                <div className="mt-3 pt-3 border-t border-purple-200 space-y-3">
                                                                                    {details.changes && (
                                                                                        <div className="flex items-start gap-2">
                                                                                            <span className="text-[10px] font-bold text-gray-500 min-w-[80px]">Summary:</span>
                                                                                            <span className="text-[10px] text-gray-700 font-mono italic flex-1">{details.changes}</span>
                                                                                        </div>
                                                                                    )}

                                                                                    {/* Name / Desc Changes */}
                                                                                    {details.oldName && details.newName && (
                                                                                        <div className="flex items-center gap-2 text-[10px] font-mono ml-[88px]">
                                                                                            <span className="text-gray-400 font-bold uppercase tracking-wider">Renamed:</span>
                                                                                            <span className="text-red-400 line-through decoration-red-400">{details.oldName}</span>
                                                                                            <span className="text-gray-300">→</span>
                                                                                            <span className="text-green-600 font-bold">{details.newName}</span>
                                                                                        </div>
                                                                                    )}
                                                                                    {details.oldDescription && details.newDescription && (
                                                                                        <div className="flex items-start gap-2 text-[10px] font-mono ml-[88px]">
                                                                                            <span className="text-gray-400 font-bold uppercase tracking-wider shrink-0">Desc:</span>
                                                                                            <div className="flex-1">
                                                                                                <div className="text-red-400/70 line-through decoration-red-400/50 mb-0.5">{details.oldDescription.substring(0, 50)}{details.oldDescription.length > 50 && '...'}</div>
                                                                                                <div className="text-green-600">{details.newDescription}</div>
                                                                                            </div>
                                                                                        </div>
                                                                                    )}

                                                                                    {/* File Lists */}
                                                                                    {[
                                                                                        { label: 'Added', key: 'fileAdded', color: 'text-green-600', bg: 'bg-green-100' },
                                                                                        { label: 'Updated', key: 'fileUpdated', color: 'text-blue-600', bg: 'bg-blue-100' },
                                                                                        { label: 'Removed', key: 'fileRemoved', color: 'text-red-600', bg: 'bg-red-100' }
                                                                                    ].map(type => {
                                                                                        const content = details[type.key];
                                                                                        if (!content) return null;
                                                                                        const files = content.split(',').map((s: string) => s.trim());
                                                                                        return (
                                                                                            <div key={type.key} className="flex items-start gap-2 text-[10px] font-mono ml-[88px]">
                                                                                                <span className={`font-bold uppercase tracking-wider shrink-0 ${type.color}`}>{type.label}:</span>
                                                                                                <div className="flex flex-wrap gap-1 flex-1">
                                                                                                    {files.map((f: string, idx: number) => (
                                                                                                        <span key={idx} className={`px-1.5 py-0.5 rounded ${type.bg} ${type.color} border border-${type.color.split('-')[1]}-200`}>
                                                                                                            {f}
                                                                                                        </span>
                                                                                                    ))}
                                                                                                </div>
                                                                                            </div>
                                                                                        );
                                                                                    })}
                                                                                </div>
                                                                            )}

                                                                            {/* Generic Fallback */}
                                                                            {log.event !== 'Repository Edit' && details.changes && (
                                                                                <div className="flex items-start gap-2 mt-3 pt-3 border-t border-purple-200">
                                                                                    <span className="text-[10px] font-bold text-gray-500 min-w-[80px]">Details:</span>
                                                                                    <span className="text-[10px] text-gray-700 font-mono leading-relaxed flex-1">{details.changes}</span>
                                                                                </div>
                                                                            )}
                                                                            {log.details && !details.changes && (
                                                                                <div className="flex items-start gap-2 mt-3 pt-3 border-t border-purple-200">
                                                                                    <span className="text-[10px] font-bold text-gray-500 min-w-[80px]">Details:</span>
                                                                                    <span className="text-[10px] text-gray-700 font-mono leading-relaxed flex-1">{log.details}</span>
                                                                                </div>
                                                                            )}
                                                                        </div>
                                                                    </div>
                                                                </div>
                                                            )}
                                                        </div>
                                                    );
                                                })
                                            )}
                                        </div>
                                    </div>
                                </div>
                            )}
                        </div>
                    )
                }

                {
                    activeTab === 'Compute Ops' && (
                        <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
                            <header className="flex justify-between items-center">
                                <div>
                                    <h1 className="text-4xl font-bold font-heading tracking-tight text-gray-900 mb-2">Compute Ops</h1>
                                    <p className="text-gray-500 text-sm">Resource allocation and process monitoring.</p>
                                </div>
                                <button
                                    onClick={fetchMetrics}
                                    disabled={loadingMetrics}
                                    className="p-3 bg-white border border-gray-100 text-gray-400 hover:text-orange-600 rounded-2xl transition-all shadow-sm"
                                >
                                    <RefreshCw className={`w-5 h-5 ${loadingMetrics ? 'animate-spin' : ''}`} />
                                </button>
                            </header>

                            <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                                <StatCard label="Avg CPU Load" value={(metrics?.compute?.cpuUsage || '0') + '%'} status="online" />
                                <StatCard label="Memory Usage" value={metrics?.compute?.memoryUsed || '...'} status="normal" />
                                <StatCard label="Network Latency" value={metrics?.compute?.dbLatency || '...'} status="online" />
                                <StatCard label="Repo Storage" value={metrics?.compute?.repoSize || '...'} status="normal" />
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                                <div className="bg-white p-6 rounded-[2rem] border border-gray-100 shadow-sm flex items-center gap-4">
                                    <div className="w-12 h-12 bg-blue-50 rounded-2xl flex items-center justify-center">
                                        <Globe className="w-6 h-6 text-blue-600" />
                                    </div>
                                    <div>
                                        <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Platform</p>
                                        <p className="font-bold text-gray-900">{metrics?.compute?.platform || '...'} ({metrics?.compute?.arch || '...'})</p>
                                    </div>
                                </div>
                                <div className="bg-white p-6 rounded-[2rem] border border-gray-100 shadow-sm flex items-center gap-4">
                                    <div className="w-12 h-12 bg-orange-50 rounded-2xl flex items-center justify-center">
                                        <Activity className="w-6 h-6 text-orange-600" />
                                    </div>
                                    <div>
                                        <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Load Average (1m)</p>
                                        <p className="font-bold text-gray-900">{metrics?.compute?.loadAvg || '0.00'}</p>
                                    </div>
                                </div>
                                <div className="bg-white p-6 rounded-[2rem] border border-gray-100 shadow-sm flex items-center gap-4">
                                    <div className="w-12 h-12 bg-green-50 rounded-2xl flex items-center justify-center">
                                        <RefreshCw className="w-6 h-6 text-green-600" />
                                    </div>
                                    <div>
                                        <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest">System Uptime</p>
                                        <p className="font-bold text-gray-900">{metrics?.compute?.uptime || '...'}</p>
                                    </div>
                                </div>
                            </div>

                            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                                <div className="lg:col-span-2 space-y-6">
                                    <div className="bg-white p-8 rounded-[2.5rem] border border-gray-100 shadow-sm h-[400px] flex flex-col">
                                        <div className="flex justify-between items-center mb-8">
                                            <h3 className="font-bold text-gray-900">CPU Usage Profile</h3>
                                            <div className="flex gap-2">
                                                <span className="w-3 h-3 bg-orange-500 rounded-full"></span>
                                                <span className="text-[10px] font-black uppercase text-gray-400">Current Load: {metrics?.compute?.cpuUsage || '0'}%</span>
                                            </div>
                                        </div>
                                        <div className="flex-1 flex items-end gap-2 pb-4">
                                            {(metrics?.compute?.cpuHistory || Array.from({ length: 20 }, () => 0)).map((h: number, i: number) => (
                                                <div key={i} className="flex-1 bg-orange-100 rounded-t-lg transition-all duration-500 hover:bg-orange-500 cursor-help group relative" style={{ height: `${h}%` }}>
                                                    <div className="absolute bottom-full mb-2 left-1/2 -translate-x-1/2 bg-gray-900 text-white text-[8px] py-1 px-2 rounded opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none">{h}%</div>
                                                </div>
                                            ))}
                                        </div>
                                    </div>

                                    {/* Active Users & Screen Time Section */}
                                    <div className="bg-white p-8 rounded-[2.5rem] border border-gray-100 shadow-sm">
                                        <div className="flex justify-between items-center mb-8">
                                            <h3 className="font-bold text-gray-900 flex items-center gap-2">
                                                <Globe className="w-5 h-5 text-blue-500" /> Active Users & Session Metrics
                                            </h3>
                                            <span className="text-[10px] font-black uppercase text-gray-400">Realtime Tracking Enabled</span>
                                        </div>
                                        <div className="space-y-10">
                                            {/* Active Developers Subsection */}
                                            <div className="space-y-4">
                                                <div className="flex items-center gap-2 px-1">
                                                    <Shield className="w-3 h-3 text-orange-600" />
                                                    <h4 className="text-[10px] font-black text-orange-600 uppercase tracking-widest">Verified Developer Sessions</h4>
                                                </div>
                                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                                    {(metrics?.activeUsers || []).filter((u: any) => u.type === 'Developer').map((user: any, i: number) => (
                                                        <div key={i} className="flex items-center justify-between p-4 bg-orange-50/30 rounded-2xl border border-orange-100 hover:border-orange-200 transition-all group">
                                                            <div className="flex items-center gap-3">
                                                                <div className="w-10 h-10 bg-orange-600 text-white rounded-xl flex items-center justify-center border border-orange-500 font-bold group-hover:scale-105 transition-all shadow-sm shadow-orange-200">
                                                                    {user.username.substring(0, 2).toUpperCase()}
                                                                </div>
                                                                <div>
                                                                    <div className="flex items-center gap-2">
                                                                        <p className="text-sm font-bold text-gray-900">{user.username}</p>
                                                                        <span className="px-1.5 py-0.5 bg-orange-600 text-white text-[8px] font-black uppercase rounded shadow-sm">Admin</span>
                                                                    </div>
                                                                    <div className="flex items-center gap-1.5">
                                                                        <div className={`w-1.5 h-1.5 rounded-full ${user.status === 'Online' ? 'bg-green-500 animate-pulse' : 'bg-orange-400'}`}></div>
                                                                        <p className="text-[10px] text-gray-400 font-bold uppercase">{user.status}</p>
                                                                    </div>
                                                                </div>
                                                            </div>
                                                            <div className="text-right">
                                                                <p className="text-[10px] font-black text-orange-600 uppercase tracking-widest">Active Ops</p>
                                                                <p className="text-xs font-bold text-gray-900">{user.screenTime === 'N/A' ? 'Dashboard' : user.screenTime}</p>
                                                            </div>
                                                        </div>
                                                    ))}
                                                    {(metrics?.activeUsers || []).filter((u: any) => u.type === 'Developer').length === 0 && (
                                                        <div className="col-span-2 py-6 text-center text-gray-400 text-[10px] font-black uppercase tracking-widest bg-gray-50/50 rounded-2xl border border-dashed border-gray-200">
                                                            No active developer sessions
                                                        </div>
                                                    )}
                                                </div>
                                            </div>

                                            {/* Active Users Subsection */}
                                            <div className="space-y-4">
                                                <div className="flex items-center gap-2 px-1">
                                                    <Users className="w-3 h-3 text-blue-600" />
                                                    <h4 className="text-[10px] font-black text-blue-600 uppercase tracking-widest">Standard Operative Sessions</h4>
                                                </div>
                                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                                    {(metrics?.activeUsers || []).filter((u: any) => u.type === 'User').map((user: any, i: number) => (
                                                        <div key={i} className="flex items-center justify-between p-4 bg-gray-50 rounded-2xl border border-gray-100 hover:border-blue-200 transition-all group">
                                                            <div className="flex items-center gap-3">
                                                                <div className="w-10 h-10 bg-white text-gray-400 rounded-xl flex items-center justify-center border border-gray-100 font-bold group-hover:scale-105 transition-all">
                                                                    {user.username.substring(0, 2).toUpperCase()}
                                                                </div>
                                                                <div>
                                                                    <p className="text-sm font-bold text-gray-900">{user.username}</p>
                                                                    <div className="flex items-center gap-1.5">
                                                                        <div className={`w-1.5 h-1.5 rounded-full ${user.status === 'Online' ? 'bg-green-500 animate-pulse' : 'bg-orange-400'}`}></div>
                                                                        <p className="text-[10px] text-gray-400 font-bold uppercase">{user.status}</p>
                                                                    </div>
                                                                </div>
                                                            </div>
                                                            <div className="text-right">
                                                                <p className="text-[10px] font-black text-blue-600 uppercase tracking-widest">Screen Time</p>
                                                                <p className="text-xs font-bold text-gray-900">{user.screenTime}</p>
                                                            </div>
                                                        </div>
                                                    ))}
                                                    {(metrics?.activeUsers || []).filter((u: any) => u.type === 'User').length === 0 && (
                                                        <div className="col-span-2 py-6 text-center text-gray-400 text-[10px] font-black uppercase tracking-widest bg-gray-50/50 rounded-2xl border border-dashed border-gray-200">
                                                            No active user sessions
                                                        </div>
                                                    )}
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                                <div className="space-y-6">
                                    <div className="bg-white p-8 rounded-[2.5rem] border border-gray-100 shadow-sm">
                                        <h3 className="font-bold text-gray-900 mb-6 font-heading">Running Sub-processes</h3>
                                        <div className="space-y-4">
                                            {(metrics?.compute?.processes || [
                                                { name: 'Loading...', cpu: '0.0%' },
                                                { name: 'Loading...', cpu: '0.0%' },
                                                { name: 'Loading...', cpu: '0.0%' },
                                                { name: 'Loading...', cpu: '0.0%' },
                                                { name: 'Loading...', cpu: '0.0%' }
                                            ]).map((proc: any, i: number) => (
                                                <div key={i} className="flex items-center justify-between p-3 border-b border-gray-50 last:border-0">
                                                    <span className="text-xs font-bold text-gray-600">{proc.name}</span>
                                                    <span className="text-[10px] font-black text-orange-600 bg-orange-50 px-2 py-1 rounded-lg">{proc.cpu}</span>
                                                </div>
                                            ))}
                                        </div>
                                    </div>

                                    <div className="bg-gray-900 p-8 rounded-[2.5rem] text-white">
                                        <h4 className="font-bold text-sm mb-4 flex items-center gap-2">
                                            <ShieldCheck className="w-4 h-4 text-green-400" /> Compliance Status
                                        </h4>
                                        <div className="space-y-4">
                                            <div className="flex justify-between items-center text-xs">
                                                <span className="text-gray-400">Architecture</span>
                                                <span className="font-mono">{metrics?.compute?.arch || '...'}</span>
                                            </div>
                                            <div className="flex justify-between items-center text-xs">
                                                <span className="text-gray-400">OS Kernel</span>
                                                <span className="font-mono">{metrics?.compute?.platform || '...'}</span>
                                            </div>
                                            <div className="mt-4 pt-4 border-t border-white/10">
                                                <p className="text-[10px] text-gray-500 leading-relaxed uppercase font-black">
                                                    Node ID: {Math.random().toString(36).substring(7).toUpperCase()}
                                                    <br />
                                                    Cluster: ALPHA-7G
                                                </p>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    )
                }

                {
                    activeTab === 'CDN & Edge' && (
                        <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
                            <header className="flex justify-between items-center">
                                <div>
                                    <h1 className="text-4xl font-bold font-heading tracking-tight text-gray-900 mb-2">Security & Health Shield</h1>
                                    <p className="text-gray-500 text-sm">Deep forensics and malicious activity detection terminal.</p>
                                </div>
                                <div className="flex gap-3">
                                    <div className="px-4 py-2 bg-orange-50 text-orange-600 rounded-xl text-[10px] font-black uppercase tracking-widest border border-orange-100 flex items-center gap-2">
                                        <ShieldCheck className="w-3 h-3" /> System Shield v4.2
                                    </div>
                                </div>
                            </header>

                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                                <StatCard label="Live Threat Index" value={scanReport?.threats?.length || '0'} status={scanReport?.threats?.length > 0 ? 'warning' : 'online'} />
                                <StatCard label="Security Baseline" value={scanReport?.securityBaseline || "98.2%"} status="online" />
                                <StatCard label="Node Integrity" value={scanReport?.nodeIntegrity || "VAL-OK"} status={scanReport?.nodeIntegrity === 'VAL-STRESSED' ? 'warning' : 'online'} />
                                <StatCard label="Active Guard" value="ENABLED" status="online" />
                            </div>

                            <div className="bg-gray-900 p-10 rounded-[3rem] border border-gray-800 shadow-2xl relative overflow-hidden group">
                                <div className="absolute top-0 right-0 p-12 opacity-5 scale-150 rotate-12 group-hover:rotate-0 transition-all duration-1000">
                                    <ShieldAlert className="w-64 h-64 text-white" />
                                </div>
                                <div className="relative z-10 flex flex-col md:flex-row items-center justify-between gap-12">
                                    <div className="max-w-xl">
                                        <h3 className="text-3xl font-bold text-white mb-4">Forensic Intelligence Engine</h3>
                                        <p className="text-gray-400 mb-8 leading-relaxed">Initialize a comprehensive scan of the SQL clusters, edge nodes, and authentication origins. This system identifies genuine real-time threats, unauthorized access patterns, and resource anomalies across the JAMPS mesh.</p>
                                        <button
                                            onClick={runSecurityScan}
                                            disabled={isScanning}
                                            className="px-10 py-5 bg-orange-600 text-white rounded-[2rem] font-bold shadow-2xl shadow-orange-900/40 hover:bg-orange-500 transition-all active:scale-95 disabled:opacity-50 flex items-center gap-4"
                                        >
                                            {isScanning ? <RefreshCw className="w-6 h-6 animate-spin" /> : <Zap className="w-6 h-6" />}
                                            {isScanning ? 'Executing Deep Forensic Scan...' : 'Initialize Deep System Scan'}
                                        </button>
                                    </div>
                                    <div className="relative">
                                        <div className={`w-64 h-64 ${isScanning ? 'bg-orange-500/20 animate-ping' : 'bg-green-500/10'} rounded-full flex items-center justify-center transition-all duration-700`}>
                                            <div className={`w-48 h-48 ${isScanning ? 'bg-orange-500/30' : 'bg-green-500/20'} rounded-full flex items-center justify-center transition-all duration-700`}>
                                                <div className={`w-32 h-32 ${isScanning ? 'bg-orange-500 animate-pulse shadow-[0_0_50px_rgba(249,115,22,0.6)]' : 'bg-green-500 shadow-[0_0_30px_rgba(34,197,94,0.3)]'} rounded-full flex items-center justify-center transition-all duration-700`}>
                                                    <ShieldCheck className="w-16 h-16 text-white" />
                                                </div>
                                            </div>
                                        </div>
                                        <div className={`absolute -top-2 -right-2 w-10 h-10 ${isScanning ? 'bg-orange-500' : 'bg-green-500'} border-4 border-gray-900 rounded-full flex items-center justify-center text-white font-bold transition-all duration-700`}>
                                            {isScanning ? '!' : '✓'}
                                        </div>
                                    </div>
                                </div>

                                {isScanning && (
                                    <div className="mt-12 pt-8 border-t border-white/5 space-y-4 animate-in fade-in slide-in-from-bottom-4">
                                        <div className="flex items-center gap-3">
                                            <div className="w-1.5 h-1.5 bg-orange-500 rounded-full animate-pulse"></div>
                                            <p className="text-[10px] font-mono text-orange-500 uppercase tracking-widest font-black">Interrogating Secondary Clusters...</p>
                                        </div>
                                        <div className="h-1 w-full bg-white/5 rounded-full overflow-hidden">
                                            <div className="h-full bg-orange-600 animate-[loading_3s_ease-in-out_infinite]" style={{ width: '40%' }}></div>
                                        </div>
                                    </div>
                                )}
                            </div>

                            {scanReport && (
                                <div className="animate-in fade-in slide-in-from-top-4 duration-700 space-y-8">
                                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                                        {scanReport.diagnostics.map((diag: any, i: number) => (
                                            <div key={i} className="bg-white p-8 rounded-[2.5rem] border border-gray-100 shadow-sm relative overflow-hidden">
                                                <div className={`absolute top-0 right-0 w-2 h-full ${diag.status === 'Secure' || diag.status === 'Healthy' ? 'bg-green-500' : 'bg-orange-500'}`}></div>
                                                <div className="flex items-center gap-3 mb-6">
                                                    <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${diag.status === 'Secure' || diag.status === 'Healthy' ? 'bg-green-50' : 'bg-orange-50'}`}>
                                                        {diag.category.includes('Auth') ? <Lock className="w-5 h-5 text-orange-600" /> : diag.category.includes('Perform') ? <Activity className="w-5 h-5 text-blue-600" /> : <Database className="w-5 h-5 text-purple-600" />}
                                                    </div>
                                                    <div>
                                                        <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest leading-none mb-1">{diag.category}</p>
                                                        <p className="font-bold text-gray-900">{diag.status}</p>
                                                    </div>
                                                </div>
                                                <p className="text-sm font-bold text-gray-700 mb-4">{diag.finding}</p>
                                                <p className="text-[11px] text-gray-400 leading-relaxed"><span className="font-black text-gray-500 uppercase">Recommendation:</span> {diag.recommendation}</p>
                                            </div>
                                        ))}
                                    </div>

                                    {scanReport.threats.length > 0 && (
                                        <div className="bg-red-50 p-8 rounded-[2.5rem] border border-red-100">
                                            <div className="flex items-center gap-3 mb-6">
                                                <ShieldAlert className="w-6 h-6 text-red-600" />
                                                <h3 className="font-bold text-red-900">Real-time Threat Interception Table</h3>
                                            </div>
                                            <div className="space-y-4">
                                                {scanReport.threats.map((threat: any, i: number) => (
                                                    <div key={i} className="bg-white p-4 rounded-2xl border border-red-100 flex items-center justify-between">
                                                        <div className="flex items-center gap-4">
                                                            <div className="w-2 h-2 rounded-full bg-red-500 animate-pulse"></div>
                                                            <div>
                                                                <p className="text-sm font-bold text-gray-900">{threat.event}</p>
                                                                <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Origin: {threat.origin}</p>
                                                            </div>
                                                        </div>
                                                        <div className="text-right">
                                                            <span className="px-3 py-1 bg-red-50 text-red-600 rounded-md text-[10px] font-black uppercase">{threat.level}</span>
                                                            <p className="text-[10px] text-gray-400 font-bold mt-1">{new Date(threat.time).toLocaleTimeString()}</p>
                                                        </div>
                                                    </div>
                                                ))}
                                            </div>
                                        </div>
                                    )}

                                    <div className="bg-gray-900 p-8 rounded-[2.5rem] text-center">
                                        <p className="text-gray-500 text-[10px] font-black uppercase tracking-[0.3em] mb-4">Forensic Certificate of Scan</p>
                                        <div className="flex items-center justify-center gap-12">
                                            <div>
                                                <p className="text-gray-400 text-[10px] font-bold uppercase mb-1">Scan ID</p>
                                                <p className="text-white font-mono text-sm">#{scanReport.scanId}</p>
                                            </div>
                                            <div>
                                                <p className="text-gray-400 text-[10px] font-bold uppercase mb-1">Final Verdict</p>
                                                <p className={`text-sm font-black uppercase ${scanReport.status === 'Healthy' ? 'text-green-400' : 'text-orange-500'}`}>{scanReport.status}</p>
                                            </div>
                                            <div>
                                                <p className="text-gray-400 text-[10px] font-bold uppercase mb-1">Duration</p>
                                                <p className="text-white font-mono text-sm">{scanReport.duration}</p>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            )}
                        </div>
                    )
                }

                {
                    activeTab === 'Product Requests' && (
                        <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
                            <header className="flex justify-between items-center">
                                <div>
                                    <h1 className="text-4xl font-bold font-heading tracking-tight text-gray-900 mb-2">Product Requests</h1>
                                    <p className="text-gray-500 text-sm">Review and manage feature upgrades and hardware requests.</p>
                                </div>
                                <div className="flex gap-3">
                                    <div className="px-4 py-2 bg-purple-50 text-purple-600 rounded-xl text-[10px] font-black uppercase tracking-widest border border-purple-100 flex items-center gap-2">
                                        <Package className="w-3 h-3" /> Queue Sync: Active
                                    </div>
                                </div>
                            </header>

                            <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                                <button onClick={() => setRequestFilter('pending')}>
                                    <StatCard
                                        label="Pending Approval"
                                        value={productRequests.filter(r => r.status === 'pending').length.toString()}
                                        status={requestFilter === 'pending' ? 'online' : 'normal'}
                                    />
                                </button>
                                <button onClick={() => setRequestFilter('received')}>
                                    <StatCard
                                        label="Received"
                                        value={productRequests.filter(r => r.status === 'received').length.toString()}
                                        status={requestFilter === 'received' ? 'online' : 'normal'}
                                    />
                                </button>
                                <button onClick={() => setRequestFilter('underdevelopment')}>
                                    <StatCard
                                        label="In Development"
                                        value={productRequests.filter(r => r.status === 'underdevelopment').length.toString()}
                                        status={requestFilter === 'underdevelopment' ? 'online' : 'normal'}
                                    />
                                </button>
                                <button onClick={() => setRequestFilter('done')}>
                                    <StatCard
                                        label="Fulfilled"
                                        value={productRequests.filter(r => r.status === 'done').length.toString()}
                                        status={requestFilter === 'done' ? 'online' : 'normal'}
                                    />
                                </button>
                            </div>

                            <div className="bg-white rounded-[2.5rem] border border-gray-100 shadow-sm overflow-hidden min-h-[400px]">
                                <div className="p-8 border-b border-gray-50 bg-gray-50/30 flex justify-between items-center">
                                    <h3 className="font-bold text-gray-900 flex items-center gap-2">
                                        <Package className="w-5 h-5 text-purple-500" />
                                        {requestFilter === 'all' ? 'Full Requisition Queue' : `${requestFilter.charAt(0).toUpperCase() + requestFilter.slice(1)} Requests`}
                                    </h3>
                                    <div className="flex gap-4 items-center">
                                        {requestFilter !== 'all' && (
                                            <button
                                                onClick={() => setRequestFilter('all')}
                                                className="text-[10px] font-black uppercase tracking-widest text-purple-600 hover:underline"
                                            >
                                                Clear Filter
                                            </button>
                                        )}
                                        <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest">
                                            {productRequests.filter(r => requestFilter === 'all' || r.status === requestFilter).length} Active Lines
                                        </span>
                                    </div>
                                </div>

                                {loadingProductRequests && productRequests.length === 0 ? (
                                    <div className="py-20 flex flex-col items-center justify-center text-gray-400 gap-4">
                                        <RefreshCw className="w-8 h-8 animate-spin text-purple-500" />
                                        <p className="font-bold text-sm uppercase tracking-widest">Polling Development Sync...</p>
                                    </div>
                                ) : productRequests.filter(r => requestFilter === 'all' || r.status === requestFilter).length === 0 ? (
                                    <div className="p-20 flex flex-col items-center justify-center text-center">
                                        <div className="w-20 h-20 bg-purple-50 rounded-3xl flex items-center justify-center mb-6">
                                            <Package className="w-10 h-10 text-purple-500" />
                                        </div>
                                        <h3 className="text-xl font-bold text-gray-900 mb-2">No Requests Found</h3>
                                        <p className="text-gray-500 max-w-sm mb-8">There are no requisitions currently in the '{requestFilter}' state.</p>
                                    </div>
                                ) : (
                                    <div className="divide-y divide-gray-50">
                                        {productRequests
                                            .filter(r => requestFilter === 'all' || r.status === requestFilter)
                                            .map((req, i) => (
                                                <div key={i} className="p-8 hover:bg-gray-50/50 transition-colors group">
                                                    <div className="flex justify-between items-start mb-4">
                                                        <div className="flex items-center gap-4">
                                                            <div className="w-12 h-12 bg-purple-100 text-purple-600 rounded-2xl flex items-center justify-center font-bold text-lg">
                                                                {req.productName.substring(0, 1).toUpperCase()}
                                                            </div>
                                                            <div>
                                                                <div className="flex items-center gap-2">
                                                                    <h4 className="font-bold text-gray-900">{req.productName}</h4>
                                                                    <span className={`px-2 py-0.5 rounded text-[8px] font-black uppercase tracking-widest ${req.status === 'done' ? 'bg-green-500 text-white' :
                                                                        req.status === 'underdevelopment' ? 'bg-blue-500 text-white' :
                                                                            req.status === 'received' ? 'bg-purple-500 text-white' :
                                                                                'bg-gray-200 text-gray-500'
                                                                        }`}>
                                                                        {req.status}
                                                                    </span>
                                                                </div>
                                                                <p className="text-xs text-gray-500 flex items-center gap-2 mt-1">
                                                                    <span className="font-bold">{req.user?.name || req.user?.username || 'Unknown'}</span>
                                                                    <span className="opacity-40">/</span>
                                                                    <span>{req.user?.email}</span>
                                                                </p>
                                                            </div>
                                                        </div>
                                                        <span className="text-[10px] text-gray-400 font-bold">{new Date(req.createdAt).toLocaleString()}</span>
                                                    </div>
                                                    <div className="pl-16">
                                                        <p className="text-sm text-gray-700 leading-relaxed bg-white border border-gray-100 p-4 rounded-2xl">
                                                            {req.description}
                                                        </p>
                                                        <div className="mt-4 flex gap-3">
                                                            <button
                                                                onClick={() => handleRequestStatusUpdate(req.id, 'received')}
                                                                className={`px-4 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-widest transition-all ${req.status === 'received' ? 'bg-gray-900 text-white' : 'bg-white border border-gray-100 text-gray-400 hover:text-gray-900 shadow-sm'}`}
                                                            >
                                                                Received
                                                            </button>
                                                            <button
                                                                onClick={() => handleRequestStatusUpdate(req.id, 'underdevelopment')}
                                                                className={`px-4 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-widest transition-all ${req.status === 'underdevelopment' ? 'bg-blue-600 text-white' : 'bg-white border border-gray-100 text-gray-400 hover:text-blue-600 shadow-sm'}`}
                                                            >
                                                                Under Development
                                                            </button>
                                                            <button
                                                                onClick={() => handleRequestStatusUpdate(req.id, 'done')}
                                                                className={`px-4 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-widest transition-all ${req.status === 'done' ? 'bg-green-600 text-white' : 'bg-white border border-gray-100 text-gray-400 hover:text-green-600 shadow-sm'}`}
                                                            >
                                                                Done
                                                            </button>
                                                        </div>
                                                    </div>
                                                </div>
                                            ))}
                                    </div>
                                )}
                            </div>
                        </div>
                    )
                }

                {
                    activeTab === 'User Grievances' && (
                        <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
                            <header className="flex justify-between items-center">
                                <div>
                                    <h1 className="text-4xl font-bold font-heading tracking-tight text-gray-900 mb-2">User Grievances</h1>
                                    <p className="text-gray-500 text-sm">Support tickets and security reports from standard operatives.</p>
                                </div>
                            </header>

                            <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
                                <button onClick={() => setGrievanceFilter('pending')}>
                                    <StatCard
                                        label="Pending"
                                        value={grievances.filter(g => g.status === 'pending').length.toString()}
                                        status={grievanceFilter === 'pending' ? 'online' : 'normal'}
                                    />
                                </button>
                                <button onClick={() => setGrievanceFilter('normal')}>
                                    <StatCard
                                        label="Normal Ops"
                                        value={grievances.filter(g => g.status === 'pending' && g.urgency === 'NORMAL').length.toString()}
                                        status={grievanceFilter === 'normal' ? 'online' : 'normal'}
                                    />
                                </button>
                                <button onClick={() => setGrievanceFilter('urgent')}>
                                    <StatCard
                                        label="Urgent"
                                        value={grievances.filter(g => g.status === 'pending' && g.urgency === 'URGENT').length.toString()}
                                        status={grievanceFilter === 'urgent' ? 'online' : 'normal'}
                                    />
                                </button>
                                <button onClick={() => setGrievanceFilter('critical')}>
                                    <StatCard
                                        label="Critical"
                                        value={grievances.filter(g => g.status === 'pending' && (g.urgency === 'CRITICAL' || g.urgency === 'HIGH')).length.toString()}
                                        status={grievanceFilter === 'critical' ? 'online' : 'normal'}
                                    />
                                </button>
                                <button onClick={() => setGrievanceFilter('done')}>
                                    <StatCard
                                        label="Resolved"
                                        value={grievances.filter(g => g.status === 'resolved').length.toString()}
                                        status={grievanceFilter === 'done' ? 'online' : 'normal'}
                                    />
                                </button>
                            </div>

                            <div className="bg-white rounded-[2.5rem] border border-gray-100 shadow-sm overflow-hidden min-h-[400px]">
                                <div className="p-8 border-b border-gray-50 bg-gray-50/30 flex justify-between items-center">
                                    <h3 className="font-bold text-gray-900 flex items-center gap-2">
                                        <Shield className="w-5 h-5 text-red-500" />
                                        {grievanceFilter === 'all' ? 'Full Support Terminal' : `${grievanceFilter.charAt(0).toUpperCase() + grievanceFilter.slice(1)} Tickets`}
                                    </h3>
                                    <div className="flex gap-4 items-center">
                                        {grievanceFilter !== 'all' && (
                                            <button
                                                onClick={() => setGrievanceFilter('all')}
                                                className="text-[10px] font-black uppercase tracking-widest text-red-600 hover:underline"
                                            >
                                                Clear Filter
                                            </button>
                                        )}
                                        <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest">
                                            {grievances.filter(g => {
                                                if (grievanceFilter === 'all') return true;
                                                if (grievanceFilter === 'done') return g.status === 'resolved';
                                                if (grievanceFilter === 'pending') return g.status === 'pending';
                                                if (grievanceFilter === 'normal') return g.status === 'pending' && g.urgency === 'NORMAL';
                                                if (grievanceFilter === 'urgent') return g.status === 'pending' && g.urgency === 'URGENT';
                                                if (grievanceFilter === 'critical') return g.status === 'pending' && (g.urgency === 'CRITICAL' || g.urgency === 'HIGH');
                                                return true;
                                            }).length} Open Tickets
                                        </span>
                                    </div>
                                </div>

                                {loadingGrievances && grievances.length === 0 ? (
                                    <div className="py-20 flex flex-col items-center justify-center text-gray-400 gap-4">
                                        <RefreshCw className="w-8 h-8 animate-spin text-red-500" />
                                        <p className="font-bold text-sm uppercase tracking-widest">Polling Support Channels...</p>
                                    </div>
                                ) : grievances.filter(g => {
                                    if (grievanceFilter === 'all') return true;
                                    if (grievanceFilter === 'done') return g.status === 'resolved';
                                    if (grievanceFilter === 'pending') return g.status === 'pending';
                                    if (grievanceFilter === 'normal') return g.status === 'pending' && g.urgency === 'NORMAL';
                                    if (grievanceFilter === 'urgent') return g.status === 'pending' && g.urgency === 'URGENT';
                                    if (grievanceFilter === 'critical') return g.status === 'pending' && (g.urgency === 'CRITICAL' || g.urgency === 'HIGH');
                                    return true;
                                }).length === 0 ? (
                                    <div className="p-20 flex flex-col items-center justify-center text-center">
                                        <div className="w-20 h-20 bg-red-50 rounded-3xl flex items-center justify-center mb-6">
                                            <MessageSquare className="w-10 h-10 text-red-500" />
                                        </div>
                                        <h3 className="text-xl font-bold text-gray-900 mb-2">Neural Interface All Clear</h3>
                                        <p className="text-gray-500 max-w-sm">No tickets found in the '{grievanceFilter}' bucket. Standard operative satisfaction levels are within baseline parameters.</p>
                                    </div>
                                ) : (
                                    <div className="divide-y divide-gray-50">
                                        {grievances
                                            .filter(g => {
                                                if (grievanceFilter === 'all') return true;
                                                if (grievanceFilter === 'done') return g.status === 'resolved';
                                                if (grievanceFilter === 'pending') return g.status === 'pending';
                                                if (grievanceFilter === 'normal') return g.status === 'pending' && g.urgency === 'NORMAL';
                                                if (grievanceFilter === 'urgent') return g.status === 'pending' && g.urgency === 'URGENT';
                                                if (grievanceFilter === 'critical') return g.status === 'pending' && (g.urgency === 'CRITICAL' || g.urgency === 'HIGH');
                                                return true;
                                            })
                                            .map((grievance, i) => (
                                                <div key={i} className="p-8 hover:bg-gray-50/50 transition-colors group">
                                                    <div className="flex justify-between items-start mb-4">
                                                        <div className="flex items-center gap-4">
                                                            <div className={`w-12 h-12 rounded-2xl flex items-center justify-center font-bold text-sm ${grievance.urgency === 'URGENT' ? 'bg-red-100 text-red-600' : 'bg-gray-100 text-gray-600'}`}>
                                                                {grievance.user?.username?.substring(0, 2).toUpperCase() || '??'}
                                                            </div>
                                                            <div>
                                                                <div className="flex items-center gap-2">
                                                                    <h4 className="font-bold text-gray-900">{grievance.subject}</h4>
                                                                    <span className={`px-2 py-0.5 rounded text-[8px] font-black uppercase tracking-widest ${grievance.urgency === 'URGENT' ? 'bg-red-500 text-white' : 'bg-gray-200 text-gray-500'}`}>
                                                                        {grievance.urgency}
                                                                    </span>
                                                                </div>
                                                                <p className="text-xs text-gray-500 flex items-center gap-2 mt-1">
                                                                    <span className="font-bold">{grievance.user?.name || grievance.user?.username || 'Unknown Operative'}</span>
                                                                    <span className="opacity-40">/</span>
                                                                    <span>{grievance.user?.email}</span>
                                                                </p>
                                                            </div>
                                                        </div>
                                                        <span className="text-[10px] text-gray-400 font-bold">{new Date(grievance.createdAt).toLocaleString()}</span>
                                                    </div>
                                                    <div className="pl-16">
                                                        <p className="text-sm text-gray-700 leading-relaxed bg-white border border-gray-100 p-4 rounded-2xl">
                                                            {grievance.message}
                                                        </p>
                                                        <div className="mt-4 flex gap-3">
                                                            {grievance.status === 'resolved' ? (
                                                                <div className="flex items-center gap-2 text-green-600 bg-green-50 px-4 py-2 rounded-xl border border-green-100">
                                                                    <CheckCircle2 className="w-4 h-4" />
                                                                    <span className="text-[10px] font-black uppercase tracking-widest">Resolution Confirmed</span>
                                                                </div>
                                                            ) : (
                                                                <button
                                                                    onClick={() => handleResolveGrievance(grievance.id)}
                                                                    className="px-4 py-1.5 bg-gray-900 text-white rounded-lg text-[10px] font-black uppercase tracking-widest hover:bg-red-600 transition-all active:scale-95 shadow-lg shadow-gray-200"
                                                                >
                                                                    Resolve Account
                                                                </button>
                                                            )}
                                                        </div>
                                                    </div>
                                                </div>
                                            ))}
                                    </div>
                                )}
                            </div>
                        </div>
                    )}

                {/* System Messages Banner - Only for CDN & Edge */}
                {
                    activeTab === 'CDN & Edge' && (
                        <div className="mt-12 bg-white p-6 rounded-[2rem] border-2 border-red-50 flex items-center justify-between shadow-sm animate-bounce hover:pause">
                            <div className="flex items-center gap-4">
                                <div className="w-12 h-12 bg-red-100 rounded-2xl flex items-center justify-center border-2 border-red-500">
                                    <ShieldAlert className="w-6 h-6 text-red-600" />
                                </div>
                                <div>
                                    <h4 className="font-black text-[#ff00ff] uppercase tracking-[0.2em] italic">🚨 UNREASONABLY AGGRESSIVE SECURITY NOTICE 🚨</h4>
                                    <p className="text-gray-500 text-sm font-bold">Total surveillance initialized. Your fashion choices are currently being judged by our IT team. Yikes.</p>
                                </div>
                            </div>
                            <Link href="/security-policy" className="px-6 py-2 bg-black text-[#ffff00] font-black text-xs rounded-full hover:bg-red-600 transition-all border-2 border-black hover:border-red-600">
                                View Policy
                            </Link>
                        </div>
                    )
                }
            </main >

            {/* Modals */}
            < AnimatePresence mode="wait" >
                {showNewModal && (
                    <NewRepoModal
                        key="new-repo-modal"
                        onClose={() => setShowNewModal(false)}
                        onSuccess={() => { setShowNewModal(false); fetchRepos(); }}
                    />
                )}
                {
                    showEditModal && selectedRepo && (
                        <EditRepoModal
                            key="edit-repo-modal"
                            repo={selectedRepo}
                            onClose={() => setShowEditModal(false)}
                            onSuccess={() => { setShowEditModal(false); fetchRepos(); }}
                            onDelete={() => handleDelete(selectedRepo.name)}
                        />
                    )
                }
                {
                    showFileModal && selectedRepo && (
                        <FileExplorerModal
                            key="file-explorer-modal"
                            repo={selectedRepo}
                            currentDeveloper={currentDeveloper}
                            onClose={() => setShowFileModal(false)}
                        />
                    )
                }
                {
                    showConfirmDelete && (
                        <ConfirmationModal
                            key="confirm-delete-modal"
                            title="Delete Module"
                            message={`Are you sure you want to permanently delete "${deletingRepo}"? This action is irreversible and all linked resources will be decommissioned.`}
                            onConfirm={handleDeleteConfirm}
                            onCancel={() => setShowConfirmDelete(false)}
                        />
                    )
                }
                {
                    selectedLog && (
                        <LogDetailModal
                            key="log-detail-modal"
                            log={selectedLog}
                            onClose={() => setSelectedLog(null)}
                        />
                    )
                }
            </AnimatePresence >

            {/* Notifications Toast */}
            <AnimatePresence>
                {
                    notification && (
                        <motion.div
                            initial={{ opacity: 0, y: 50, x: '-50%' }}
                            animate={{ opacity: 1, y: 0, x: '-50%' }}
                            exit={{ opacity: 0, y: 20, x: '-50%' }}
                            className={`fixed bottom-8 left-1/2 -translate-x-1/2 z-[100] px-6 py-4 rounded-2xl shadow-2xl flex items-center gap-3 backdrop-blur-md border ${notification.type === 'error'
                                ? 'bg-red-500/90 text-white border-red-400'
                                : notification.type === 'success'
                                    ? 'bg-green-600/90 text-white border-green-400'
                                    : 'bg-gray-900/90 text-white border-gray-700'
                                }`}
                        >
                            {notification.type === 'error' ? <Shield className="w-5 h-5" /> : <RefreshCw className={`w-5 h-5 ${notification.message.includes('download') ? '' : 'animate-spin'}`} />}
                            <span className="font-bold text-sm tracking-wide">{notification.message}</span>
                        </motion.div>
                    )
                }
            </AnimatePresence >
        </div >
    );
}

function ConfirmationModal({ title, message, onConfirm, onCancel }: { title: string, message: string, onConfirm: () => void, onCancel: () => void }) {
    return (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
            <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={onCancel}
                className="absolute inset-0 bg-black/60 backdrop-blur-md"
            />
            <motion.div
                initial={{ scale: 0.9, opacity: 0, y: 20 }}
                animate={{ scale: 1, opacity: 1, y: 0 }}
                exit={{ scale: 0.9, opacity: 0, y: 20 }}
                className="bg-white rounded-[2.5rem] w-full max-w-md shadow-2xl relative z-10 overflow-hidden border border-gray-100"
            >
                <div className="p-8 text-center">
                    <div className="w-20 h-20 bg-red-50 rounded-3xl flex items-center justify-center mx-auto mb-6">
                        <Trash2 className="w-10 h-10 text-red-600" />
                    </div>
                    <h2 className="text-2xl font-bold text-gray-900 mb-3">{title}</h2>
                    <p className="text-gray-500 text-sm leading-relaxed mb-8">
                        {message}
                    </p>
                    <div className="flex flex-col gap-3">
                        <button
                            onClick={onConfirm}
                            className="w-full py-4 bg-red-600 hover:bg-red-700 text-white rounded-2xl font-bold transition-all shadow-xl shadow-red-100 active:scale-95"
                        >
                            Decommission Module
                        </button>
                        <button
                            onClick={onCancel}
                            className="w-full py-4 bg-gray-50 hover:bg-gray-100 text-gray-600 rounded-2xl font-bold transition-all active:scale-95"
                        >
                            Cancel Operation
                        </button>
                    </div>
                </div>
            </motion.div>
        </div>
    );
}

function NavItem({ icon, label, active = false, onClick }: { icon: any, label: string, active?: boolean, onClick?: () => void }) {
    return (
        <div
            onClick={onClick}
            className={`flex items-center gap-3 px-4 py-3 rounded-2xl cursor-pointer transition-all group ${active ? 'bg-orange-600 text-white shadow-lg shadow-orange-100' : 'text-gray-500 hover:bg-gray-50 hover:text-orange-600'
                }`}>
            {icon}
            <span className="font-bold text-sm">{label}</span>
        </div>
    );
}

function StatCard({ label, value, status }: { label: string, value: string, status: string }) {
    return (
        <div className="bg-white p-6 rounded-[2rem] border border-gray-100 shadow-sm">
            <p className="text-gray-400 text-xs font-bold uppercase tracking-widest mb-1">{label}</p>
            <div className="flex items-end justify-between">
                <h3 className="text-2xl font-bold text-gray-900">{value}</h3>
                <div className="flex items-center gap-1.5 mb-1">
                    <div className={`w-2 h-2 rounded-full ${status === 'online' ? 'bg-green-500' :
                        status === 'normal' ? 'bg-blue-500' :
                            'bg-orange-500'
                        }`}></div>
                    <span className="text-[10px] text-gray-400 font-bold uppercase">{status}</span>
                </div>
            </div>
        </div>
    );
}

/* Modal Components */

function ModalWrapper({ children, title, onClose }: { children: React.ReactNode, title: string, onClose: () => void }) {
    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={onClose}
                className="absolute inset-0 bg-black/40 backdrop-blur-sm"
            />
            <motion.div
                initial={{ scale: 0.9, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.9, opacity: 0 }}
                className="bg-white rounded-[2rem] w-full max-w-xl shadow-2xl relative z-10 overflow-hidden flex flex-col max-h-[90vh]"
            >
                <div className="p-6 border-b border-gray-50 flex justify-between items-center shrink-0">
                    <h2 className="text-xl font-bold tracking-tight">{title}</h2>
                    <button onClick={onClose} className="p-2 hover:bg-gray-100 rounded-full transition-colors"><X className="w-5 h-5" /></button>
                </div>
                <div className="p-8 overflow-y-auto">{children}</div>
            </motion.div>
        </div>
    );
}

function NewRepoModal({ onClose, onSuccess }: { onClose: () => void, onSuccess: () => void }) {
    const [name, setName] = useState('');
    const [desc, setDesc] = useState('');
    const [isPrivate, setIsPrivate] = useState(false);
    const [loading, setLoading] = useState(false);
    const [selectedFiles, setSelectedFiles] = useState<{ path: string, content: string }[]>([]);
    const fileInputRef = useRef<HTMLInputElement>(null);

    const getHeaders = (base: any = {}) => {
        const stored = sessionStorage.getItem('jamps_developer');
        let currentDeveloper = null;
        if (stored) {
            try { currentDeveloper = JSON.parse(stored); } catch (e) { console.error('Failed to parse dev identity'); }
        }
        const headers: any = { ...base };
        if (currentDeveloper?.email) {
            headers['x-developer-email'] = currentDeveloper.email;
        }
        return headers;
    };

    const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const files = e.target.files;
        if (!files) return;

        const newFiles: { path: string, content: string }[] = [];
        for (let i = 0; i < files.length; i++) {
            const file = files[i];
            const reader = new FileReader();

            const promise = new Promise<void>((resolve) => {
                reader.onload = (event) => {
                    const result = event.target?.result as string;
                    // Remove the data URL prefix (e.g., "data:image/png;base64,")
                    const base64Content = result.split(',')[1];
                    newFiles.push({
                        path: file.name,
                        content: base64Content
                    });
                    resolve();
                };
                reader.readAsDataURL(file);
            });
            await promise;
        }
        setSelectedFiles(prev => [...prev, ...newFiles]);
    };

    const removeFile = (index: number) => {
        setSelectedFiles(prev => prev.filter((_, i) => i !== index));
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        try {
            const res = await fetch('/api/developer/repos', {
                method: 'POST',
                headers: { ...getHeaders(), 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    name,
                    description: desc,
                    isPrivate,
                    files: selectedFiles
                })
            });
            if (!res.ok) throw new Error('Failed to create module');
            onSuccess();
        } catch (err: any) {
            alert(err.message);
        } finally {
            setLoading(false);
        }
    };

    return (
        <ModalWrapper title="Create New Module" onClose={onClose}>
            <form onSubmit={handleSubmit} className="space-y-6">
                <div className="space-y-2">
                    <label className="text-xs font-black text-gray-400 uppercase tracking-widest">Module Name</label>
                    <input
                        type="text" value={name} onChange={e => setName(e.target.value)} required
                        className="w-full px-4 py-3 bg-gray-50 border border-gray-100 rounded-xl focus:outline-none focus:border-orange-500"
                        placeholder="e.g. jamps-core-extension"
                    />
                </div>
                <div className="space-y-2">
                    <label className="text-xs font-black text-gray-400 uppercase tracking-widest">Description</label>
                    <textarea
                        value={desc} onChange={e => setDesc(e.target.value)}
                        className="w-full px-4 py-3 bg-gray-50 border border-gray-100 rounded-xl focus:outline-none focus:border-orange-500 h-24"
                    />
                </div>

                <div className="space-y-3">
                    <label className="text-xs font-black text-gray-400 uppercase tracking-widest block">Initialize Codebase</label>
                    <div
                        onClick={() => fileInputRef.current?.click()}
                        className="border-2 border-dashed border-gray-200 rounded-2xl p-6 text-center hover:border-orange-300 transition-all cursor-pointer group bg-gray-50/50"
                    >
                        <input
                            type="file"
                            multiple
                            ref={fileInputRef}
                            onChange={handleFileChange}
                            className="hidden"
                        />
                        <div className="w-12 h-12 bg-white rounded-xl flex items-center justify-center mx-auto mb-3 shadow-sm group-hover:scale-110 transition-transform">
                            <Upload className="w-6 h-6 text-orange-600" />
                        </div>
                        <p className="text-sm font-bold text-gray-700">Drop files or click to upload</p>
                        <p className="text-[10px] text-gray-400 uppercase font-black mt-1">Ready for repository injection</p>
                    </div>

                    {selectedFiles.length > 0 && (
                        <div className="grid grid-cols-2 gap-2 mt-4">
                            {selectedFiles.map((file, i) => (
                                <div key={i} className="flex items-center justify-between p-2 bg-white border border-gray-100 rounded-xl text-[11px] font-bold text-gray-600">
                                    <div className="flex items-center gap-2 truncate">
                                        <FileText className="w-3 h-3 text-gray-400" />
                                        <span className="truncate">{file.path}</span>
                                    </div>
                                    <button
                                        type="button"
                                        onClick={() => removeFile(i)}
                                        className="text-gray-400 hover:text-red-500 p-1"
                                    >
                                        <X className="w-3 h-3" />
                                    </button>
                                </div>
                            ))}
                        </div>
                    )}
                </div>

                <div className="flex items-center gap-3">
                    <input
                        type="checkbox" checked={isPrivate} onChange={e => setIsPrivate(e.target.checked)}
                        id="private" className="w-4 h-4 text-orange-600 rounded"
                    />
                    <label htmlFor="private" className="text-sm font-medium text-gray-700">Make this module private</label>
                </div>
                <button
                    disabled={loading}
                    className="w-full py-4 bg-orange-600 hover:bg-orange-700 text-white rounded-2xl font-bold transition-all shadow-lg shadow-orange-100 flex items-center justify-center gap-3"
                >
                    {loading ? <RefreshCw className="w-5 h-5 animate-spin" /> : <ShieldCheck className="w-5 h-5" />}
                    {loading ? 'Injecting Codebase...' : 'Provision Module'}
                </button>
            </form>
        </ModalWrapper>
    );
}

function EditRepoModal({ repo, onClose, onSuccess, onDelete }: { repo: Repo, onClose: () => void, onSuccess: () => void, onDelete: () => void }) {
    const [name, setName] = useState(repo.name);
    const [desc, setDesc] = useState(repo.description || '');
    const [loading, setLoading] = useState(false);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        try {
            const res = await fetch(`/api/developer/repos/${repo.name}`, {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ name, description: desc })
            });
            if (!res.ok) {
                const errorData = await res.json();
                throw new Error(errorData.details || errorData.error || 'Failed to update module');
            }
            onSuccess();
        } catch (err: any) {
            alert(`Update Error: ${err.message}`);
        } finally {
            setLoading(false);
        }
    };

    return (
        <ModalWrapper title="Module Settings" onClose={onClose}>
            <form onSubmit={handleSubmit} className="space-y-6">
                <div className="space-y-2">
                    <label className="text-xs font-black text-gray-400 uppercase tracking-widest">Module Name</label>
                    <input
                        type="text" value={name} onChange={e => setName(e.target.value)} required
                        className="w-full px-4 py-3 bg-gray-50 border border-gray-100 rounded-xl focus:outline-none focus:border-orange-500"
                    />
                </div>
                <div className="space-y-2">
                    <label className="text-xs font-black text-gray-400 uppercase tracking-widest">Description</label>
                    <textarea
                        value={desc} onChange={e => setDesc(e.target.value)}
                        className="w-full px-4 py-3 bg-gray-50 border border-gray-100 rounded-xl focus:outline-none focus:border-orange-500 h-24"
                    />
                </div>
                <div className="flex gap-4">
                    <button
                        type="button" onClick={onDelete}
                        className="px-6 py-4 bg-red-50 text-red-600 hover:bg-red-100 rounded-2xl font-bold flex items-center justify-center gap-2"
                    >
                        <Trash2 className="w-5 h-5" />
                    </button>
                    <button
                        disabled={loading}
                        className="flex-1 py-4 bg-orange-600 hover:bg-orange-700 text-white rounded-2xl font-bold transition-all shadow-lg shadow-orange-100"
                    >
                        {loading ? 'Saving...' : 'Update Module'}
                    </button>
                </div>
            </form>
        </ModalWrapper>
    );
}

function FileExplorerModal({ repo, currentDeveloper, onClose }: { repo: Repo, currentDeveloper: Developer | null, onClose: () => void }) {
    const [path, setPath] = useState('');
    const [items, setItems] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [metaLoading, setMetaLoading] = useState(true);
    const [metadata, setMetadata] = useState<{ username: string, email: string, fileCount: number } | null>(null);

    // Review State
    const [markedFiles, setMarkedFiles] = useState<Set<string>>(new Set());
    const [reviewText, setReviewText] = useState('');
    const [sendingReview, setSendingReview] = useState(false);

    const getHeaders = (base: any = {}) => {
        const headers: any = { ...base };
        if (currentDeveloper?.email) {
            headers['x-developer-email'] = currentDeveloper.email;
        }
        return headers;
    };

    const fetchMetadata = async () => {
        setMetaLoading(true);
        try {
            const res = await fetch(`/api/developer/repos/${repo.name}/review`, {
                headers: getHeaders()
            });
            if (!res.ok) throw new Error('Failed to fetch metadata');
            const data = await res.json();
            setMetadata(data);
        } catch (err) {
            console.error(err);
        } finally {
            setMetaLoading(false);
        }
    };

    const fetchItems = async (p: string) => {
        setLoading(true);
        try {
            const res = await fetch(`/api/developer/repos/${repo.name}/contents?path=${p}`, {
                headers: getHeaders()
            });
            if (!res.ok) throw new Error('Failed to fetch files');
            const data = await res.json();
            setItems(Array.isArray(data) ? data : [data]);
        } catch (err) {
            console.error(err);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchMetadata();
    }, []);

    useEffect(() => {
        fetchItems(path);
    }, [path]);

    const toggleFile = (filePath: string) => {
        const next = new Set(markedFiles);
        if (next.has(filePath)) next.delete(filePath);
        else next.add(filePath);
        setMarkedFiles(next);
    };

    const handleSendReview = async () => {
        if (!reviewText) return alert('Please write a review comment first.');
        if (markedFiles.size === 0) return alert('Please mark at least one file for review.');
        if (!metadata) return alert('Author data not loaded yet.');

        setSendingReview(true);
        try {
            const res = await fetch(`/api/developer/repos/${repo.name}/review`, {
                method: 'POST',
                headers: getHeaders({ 'Content-Type': 'application/json' }),
                body: JSON.stringify({
                    reviewerEmail: currentDeveloper?.email,
                    reviewerName: currentDeveloper?.username,
                    authorEmail: metadata.email,
                    authorName: metadata.username,
                    reviewText,
                    markedFiles: Array.from(markedFiles)
                })
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.error || 'Failed to send review');
            alert(data.message);
            onClose();
        } catch (err: any) {
            alert(err.message);
        } finally {
            setSendingReview(false);
        }
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} onClick={onClose} className="absolute inset-0 bg-black/40 backdrop-blur-sm" />
            <motion.div initial={{ scale: 0.95, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="bg-white rounded-[2.5rem] w-full max-w-5xl h-[85vh] shadow-2xl relative z-10 overflow-hidden flex flex-col">

                {/* Header with Meta */}
                <div className="p-8 border-b border-gray-50 flex justify-between items-start shrink-0 bg-gray-50/50">
                    <div className="flex-1">
                        <div className="flex items-center gap-3 mb-1">
                            <h2 className="text-2xl font-bold tracking-tight text-gray-900">Security Review: {repo.name}</h2>
                            <span className="px-2 py-1 bg-orange-100 text-orange-600 rounded-lg text-[10px] font-black uppercase tracking-widest">
                                {metadata?.fileCount || '...'} Files Total
                            </span>
                        </div>

                        <div className="flex items-center gap-6 mt-4">
                            {metaLoading ? (
                                <div className="flex gap-4 animate-pulse">
                                    <div className="h-4 w-32 bg-gray-200 rounded"></div>
                                    <div className="h-4 w-48 bg-gray-200 rounded"></div>
                                </div>
                            ) : (
                                <>
                                    <div className="flex items-center gap-2">
                                        <div className="w-8 h-8 rounded-full bg-orange-600 flex items-center justify-center text-white font-bold text-xs uppercase">
                                            {metadata?.username.substring(0, 2)}
                                        </div>
                                        <div>
                                            <p className="text-[10px] font-black uppercase text-gray-400 leading-none mb-1">Lead Author</p>
                                            <p className="text-sm font-bold text-gray-800">{metadata?.username}</p>
                                        </div>
                                    </div>
                                    <div className="h-8 w-px bg-gray-200"></div>
                                    <div>
                                        <p className="text-[10px] font-black uppercase text-gray-400 leading-none mb-1">Sync End-point</p>
                                        <p className="text-sm font-bold text-gray-800">{metadata?.email}</p>
                                    </div>
                                </>
                            )}
                        </div>

                        {/* Breadcrumbs */}
                        <div className="flex items-center gap-2 text-xs text-gray-400 mt-6 bg-white w-fit px-3 py-1.5 rounded-full border border-gray-100 shadow-sm">
                            <button onClick={() => setPath('')} className="hover:text-orange-600 font-bold transition-colors">root</button>
                            {path.split('/').filter(Boolean).map((p, i) => (
                                <span key={i} className="flex items-center gap-1">
                                    <ChevronRight className="w-3 h-3" />
                                    <button
                                        onClick={() => setPath(path.split('/').slice(0, i + 1).join('/'))}
                                        className="hover:text-orange-600 font-bold transition-colors"
                                    >
                                        {p}
                                    </button>
                                </span>
                            ))}
                        </div>
                    </div>
                    <button onClick={onClose} className="p-3 hover:bg-white hover:shadow-md rounded-2xl transition-all text-gray-400 hover:text-red-500"><X className="w-6 h-6" /></button>
                </div>

                {/* Content Area */}
                <div className="flex-1 overflow-hidden flex">
                    {/* File List */}
                    <div className="flex-1 overflow-y-auto p-6 scrollbar-hide">
                        {loading ? (
                            <div className="h-full flex flex-col items-center justify-center gap-4 text-gray-400">
                                <RefreshCw className="w-10 h-10 animate-spin text-orange-500" />
                                <p className="font-bold uppercase text-xs tracking-[0.2em]">Accessing Distributed Files...</p>
                            </div>
                        ) : (
                            <div className="space-y-1">
                                {items.map((item, i) => (
                                    <div
                                        key={i}
                                        className={`group flex items-center justify-between p-3 rounded-2xl transition-all border border-transparent hover:bg-white hover:border-gray-100 hover:shadow-sm ${markedFiles.has(item.path) ? 'bg-orange-50/50 border-orange-100' : ''}`}
                                    >
                                        <div className="flex items-center gap-4 flex-1">
                                            {item.type === 'file' ? (
                                                <div
                                                    onClick={() => toggleFile(item.path)}
                                                    className={`w-6 h-6 rounded-lg border-2 flex items-center justify-center cursor-pointer transition-all ${markedFiles.has(item.path) ? 'bg-orange-600 border-orange-600' : 'border-gray-200 group-hover:border-orange-200 bg-white'}`}
                                                >
                                                    {markedFiles.has(item.path) && <ShieldCheck className="w-4 h-4 text-white" />}
                                                </div>
                                            ) : (
                                                <div className="w-6 h-6" /> // Spacer for directories
                                            )}

                                            <div className="flex items-center gap-3">
                                                {item.type === 'dir' ? <Folder className="w-5 h-5 text-orange-400 fill-orange-50" /> : <FileText className="w-5 h-5 text-gray-400" />}
                                                <div>
                                                    <button
                                                        onClick={() => item.type === 'dir' ? setPath(item.path) : toggleFile(item.path)}
                                                        className={`font-bold text-sm text-left ${item.type === 'dir' ? 'text-orange-600 hover:underline' : 'text-gray-700'}`}
                                                    >
                                                        {item.name}
                                                    </button>
                                                    {item.type === 'file' && <p className="text-[10px] text-gray-400 font-mono mt-0.5">{(item.size / 1024).toFixed(1)} KB • LATEST SEC-SCAN: CLEAR</p>}
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>

                    {/* Review Sidebar */}
                    <div className="w-96 bg-gray-50/80 border-l border-gray-100 flex flex-col p-8">
                        <div className="flex items-center gap-2 mb-6 text-orange-600">
                            <ShieldAlert className="w-5 h-5" />
                            <h3 className="font-bold uppercase tracking-widest text-xs">Compliance Verdict</h3>
                        </div>

                        <div className="flex-1 space-y-6 overflow-y-auto pr-2 scrollbar-hide">
                            <div className="space-y-4">
                                <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest block">Marked Modules ({markedFiles.size})</label>
                                {markedFiles.size === 0 ? (
                                    <div className="px-4 py-8 bg-dashed border-2 border-gray-100 rounded-3xl text-center">
                                        <p className="text-gray-400 text-xs italic">No files selected for review</p>
                                    </div>
                                ) : (
                                    <div className="space-y-2">
                                        {Array.from(markedFiles).slice(0, 5).map((f, i) => (
                                            <div key={i} className="flex items-center justify-between text-xs bg-white p-3 rounded-xl border border-gray-100 shadow-sm">
                                                <span className="truncate font-mono text-gray-600 font-bold max-w-[180px]">{f.split('/').pop()}</span>
                                                <button onClick={() => toggleFile(f)} className="text-red-400 hover:text-red-600"><X className="w-3 h-3" /></button>
                                            </div>
                                        ))}
                                        {markedFiles.size > 5 && <p className="text-[10px] text-gray-400 text-center">+ {markedFiles.size - 5} more files</p>}
                                    </div>
                                )}
                            </div>

                            <div className="space-y-2">
                                <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest block">Review Memorandum</label>
                                <textarea
                                    value={reviewText}
                                    onChange={e => setReviewText(e.target.value)}
                                    placeholder="Execute code review verdict here..."
                                    className="w-full h-48 bg-white border border-gray-100 rounded-3xl p-5 text-sm focus:outline-none focus:border-orange-500 transition-all resize-none shadow-inner"
                                />
                            </div>
                        </div>

                        <div className="mt-8 pt-6 border-t border-gray-200 space-y-3">
                            <button
                                onClick={handleSendReview}
                                disabled={sendingReview || !metadata}
                                className="w-full py-4 bg-orange-600 hover:bg-orange-700 text-white rounded-2xl font-bold flex items-center justify-center gap-3 transition-all shadow-xl shadow-orange-100 disabled:opacity-50 active:scale-95"
                            >
                                {sendingReview ? (
                                    <RefreshCw className="w-5 h-5 animate-spin" />
                                ) : (
                                    <Server className="w-5 h-5" />
                                )}
                                {sendingReview ? 'Transmitting Data...' : 'Finalize & Send Review'}
                            </button>
                            <p className="text-[10px] text-gray-400 text-center">Upon execution, an automated encrypted email will be dispatched to the repository author.</p>
                        </div>
                    </div>
                </div>
            </motion.div>
        </div>
    );
}

function LogDetailModal({ log, onClose }: { log: SecurityLog, onClose: () => void }) {
    let detailsObj = null;
    try {
        if (log.details) {
            detailsObj = JSON.parse(log.details);
        }
    } catch (e) {
        detailsObj = log.details;
    }

    return (
        <ModalWrapper title="Event Forensics" onClose={onClose}>
            <div className="space-y-6">
                <div className="flex items-center justify-between p-4 bg-gray-50 rounded-2xl border border-gray-100">
                    <div className="flex items-center gap-3">
                        <div className={`w-3 h-3 rounded-full ${log.level === 'CRITICAL' ? 'bg-red-500' : log.level === 'WARNING' ? 'bg-orange-500' : 'bg-blue-500'}`}></div>
                        <div>
                            <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest leading-none mb-1">Severity Level</p>
                            <p className="text-sm font-bold text-gray-900">{log.level}</p>
                        </div>
                    </div>
                    <div className="text-right">
                        <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest leading-none mb-1">Timestamp</p>
                        <p className="text-sm font-bold text-gray-900">{new Date(log.createdAt).toLocaleString()}</p>
                    </div>
                </div>

                <div className="space-y-4">
                    <div className="p-4 bg-white border border-gray-100 rounded-2xl shadow-sm">
                        <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest block mb-1">Event Identifier</label>
                        <p className="text-lg font-bold text-gray-900">{log.event}</p>
                    </div>

                    <div className="p-4 bg-white border border-gray-100 rounded-2xl shadow-sm">
                        <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest block mb-1">Origin Endpoint</label>
                        <div className="flex flex-col gap-3">
                            <div className="flex items-center gap-2">
                                <Globe className="w-4 h-4 text-orange-500" />
                                <code className="text-sm font-mono text-orange-600 font-bold">{log.origin}</code>
                            </div>
                            {log.username && (
                                <div className="flex items-center gap-2 pt-2 border-t border-gray-50">
                                    <Users className="w-3.5 h-3.5 text-blue-500" />
                                    <span className="text-sm font-bold text-gray-700">Identity: <span className="text-blue-600">{log.username}</span></span>
                                </div>
                            )}
                        </div>
                    </div>

                    <div className="p-4 bg-gray-900 rounded-2xl shadow-2xl relative overflow-hidden group">
                        <div className="absolute top-0 right-0 p-3 opacity-20 group-hover:opacity-100 transition-opacity">
                            <ShieldAlert className="w-8 h-8 text-white" />
                        </div>
                        <label className="text-[10px] font-black text-gray-500 uppercase tracking-widest block mb-3">Encrypted Metadata / Details</label>
                        {detailsObj ? (
                            <pre className="text-xs font-mono text-green-400 overflow-x-auto p-2 bg-black/40 rounded-xl leading-relaxed">
                                {typeof detailsObj === 'object'
                                    ? JSON.stringify(detailsObj, null, 4)
                                    : detailsObj}
                            </pre>
                        ) : (
                            <p className="text-xs italic text-gray-500">No additional metadata provided for this event.</p>
                        )}
                    </div>
                </div>

                <div className="pt-4 flex gap-3">
                    <button
                        onClick={onClose}
                        className="flex-1 py-4 bg-orange-600 hover:bg-orange-700 text-white rounded-2xl font-bold transition-all shadow-xl shadow-orange-100 active:scale-95"
                    >
                        Acknowledge Event
                    </button>
                </div>
            </div>
        </ModalWrapper>
    );
}
