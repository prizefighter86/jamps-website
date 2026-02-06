'use client';

import { useState, useEffect } from 'react';
import { Folder, Download, Search, Package } from 'lucide-react';

interface Product {
    id: number;
    name: string;
    originalName: string;
    description: string;
    url: string;
    stack: string;
    author?: string;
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
            // Fetch the file using the API
            const response = await fetch(`/api/products/download?repo=${repoName}`);

            if (!response.ok) {
                const errorData = await response.json();
                throw new Error(errorData.error || 'Failed to download product');
            }

            // Convert response to blob
            const blob = await response.blob();

            // Create a local URL for the blob
            const url = window.URL.createObjectURL(blob);

            // Create a temporary link and trigger download
            const link = document.createElement('a');
            link.href = url;
            link.download = `${repoName}.zip`; // Explicitly set the filename
            document.body.appendChild(link);
            link.click();

            // Cleanup
            document.body.removeChild(link);
            window.URL.revokeObjectURL(url);

            setDownloading(null);
        } catch (error: any) {
            console.error('Download failed', error);
            setDownloading(null);
            alert(error.message || 'Failed to initiate download');
        }
    };

    return (
        <div className="max-w-5xl mx-auto">
            <div className="mb-8 border-b-2 border-dashed border-gray-300 pb-4">
                <h2 className="text-3xl font-bold text-purple-900 font-heading tracking-tight uppercase">Chapter 1: Tools & Apps</h2>
                <p className="text-gray-500 font-body italic mt-2">Find and download all the tools you need.</p>
            </div>

            {loading ? (
                <div className="flex flex-col items-center justify-center py-20 opacity-50">
                    <div className="w-12 h-12 border-4 border-purple-200 border-t-purple-800 rounded-full animate-spin mb-4"></div>
                    <p className="font-heading text-sm text-purple-900">Fetching Index...</p>
                </div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {products.map((product) => (
                        <div key={product.id} className="group relative bg-white p-6 rounded-lg shadow-sm border border-gray-200 hover:shadow-md transition-all duration-300 hover:-translate-y-1">
                            {/* Decorative Tape effect */}
                            <div className="absolute -top-3 left-1/2 -translate-x-1/2 w-16 h-4 bg-purple-100/50 backdrop-blur-sm rotate-2 shadow-sm border border-white/50"></div>

                            <div className="flex items-start justify-between mb-4 mt-2">
                                <div className="p-2 bg-gray-50 rounded-md text-purple-700">
                                    <Package className="w-6 h-6" />
                                </div>
                                <span className="text-[10px] font-bold px-2 py-1 bg-gray-100 text-gray-600 rounded-sm uppercase tracking-widest font-heading border border-gray-200">
                                    {product.stack}
                                </span>
                            </div>

                            <h3 className="text-lg font-bold text-gray-900 mb-0.5 font-heading group-hover:text-purple-700 transition-colors">{product.name}</h3>
                            <div className="flex items-center gap-1.5 mb-3">
                                <span className="text-[10px] font-black text-purple-400 uppercase tracking-widest">Author:</span>
                                <span className="text-[10px] font-bold text-gray-500 uppercase tracking-widest">{product.author || 'JAMPS System'}</span>
                            </div>
                            <p className="text-gray-600 text-sm mb-6 font-body leading-relaxed line-clamp-3">{product.description || 'No description provided.'}</p>

                            <button
                                onClick={() => handleDownload(product.originalName)}
                                disabled={downloading === product.originalName}
                                className={`w-full py-2.5 rounded-md font-bold text-xs flex items-center justify-center gap-2 transition-all font-heading uppercase tracking-wide border ${downloading === product.originalName
                                    ? 'bg-gray-50 text-gray-400 border-gray-200'
                                    : 'bg-white text-purple-900 border-purple-200 hover:bg-purple-50 hover:border-purple-300'
                                    }`}
                            >
                                <Download className={`w-4 h-4 ${downloading === product.originalName ? 'animate-bounce' : ''}`} />
                                {downloading === product.originalName ? 'Retrieving...' : 'Download'}
                            </button>
                        </div>
                    ))}

                    {products.length === 0 && (
                        <div className="col-span-full flex flex-col items-center justify-center text-gray-400 py-12 border-2 border-dashed border-gray-200 rounded-xl bg-gray-50/50">
                            <Search className="w-10 h-10 mb-3 opacity-30" />
                            <p className="font-heading text-sm uppercase tracking-widest">No Records Found</p>
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}
