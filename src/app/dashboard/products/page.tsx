'use client';

import { useState, useEffect } from 'react';
import { Folder, Download, Search, Package } from 'lucide-react';

interface Product {
    id: number;
    name: string;
    description: string;
    url: string;
    stack: string;
}

export default function ProductsPage() {
    const [products, setProducts] = useState<Product[]>([]);
    const [loading, setLoading] = useState(true);
    const [downloading, setDownloading] = useState<string | null>(null);

    useEffect(() => {
        const fetchProducts = async () => {
            try {
                const res = await fetch('/api/products');
                const data = await res.json();
                setProducts(data);
            } catch (error) {
                console.error('Failed to load products', error);
            } finally {
                setLoading(false);
            }
        };

        fetchProducts();
    }, []);

    const handleDownload = async (repoName: string) => {
        setDownloading(repoName);
        try {
            // Initiate download by navigating to the API endpoint
            // This triggers the browser's native download behavior
            window.location.href = `/api/products/download?repo=${repoName}`;

            // Allow some time for the download to start before resetting state
            setTimeout(() => setDownloading(null), 2000);
        } catch (error) {
            console.error('Download init failed', error);
            setDownloading(null);
            alert('Failed to start download');
        }
    };

    return (
        <div className="h-full flex flex-col p-6">
            <div className="flex items-center gap-4 mb-8 text-purple-800">
                <Folder className="w-10 h-10" />
                <h2 className="text-3xl font-bold">Product Repository</h2>
            </div>

            {loading ? (
                <div className="flex-1 flex items-center justify-center">
                    <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-800"></div>
                </div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 overflow-y-auto pr-2 pb-4">
                    {products.map((product) => (
                        <div key={product.id} className="bg-white/80 backdrop-blur-sm p-6 rounded-2xl shadow-lg border border-purple-100 flex flex-col hover:scale-[1.02] transition-transform duration-300">
                            <div className="flex items-start justify-between mb-4">
                                <div className="p-3 bg-purple-100 rounded-xl text-purple-600">
                                    <Package className="w-8 h-8" />
                                </div>
                                <span className="text-xs font-bold px-3 py-1 bg-blue-100 text-blue-700 rounded-full uppercase tracking-wider">
                                    {product.stack}
                                </span>
                            </div>

                            <h3 className="text-xl font-bold text-gray-800 mb-2">{product.name}</h3>
                            <p className="text-gray-600 text-sm mb-6 flex-grow">{product.description || 'No description provided.'}</p>

                            <button
                                onClick={() => handleDownload(product.name)}
                                disabled={downloading === product.name}
                                className={`w-full py-3 rounded-xl font-bold flex items-center justify-center gap-2 transition-all ${downloading === product.name
                                        ? 'bg-gray-200 text-gray-500 cursor-wait'
                                        : 'bg-purple-600 text-white hover:bg-purple-700 shadow-md hover:shadow-xl'
                                    }`}
                            >
                                <Download className={`w-5 h-5 ${downloading === product.name ? 'animate-bounce' : ''}`} />
                                {downloading === product.name ? 'Zipping...' : 'Download Files'}
                            </button>
                        </div>
                    ))}

                    {products.length === 0 && (
                        <div className="col-span-full flex flex-col items-center justify-center text-gray-500 py-12">
                            <Search className="w-12 h-12 mb-4 opacity-50" />
                            <p className="text-lg">No repositories found in JAMPS-Ltd.</p>
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}
