'use client';

import { useState } from 'react';
import { Plus, Github, AlertCircle, FileUp, X } from 'lucide-react';

export default function UploadPage() {
    const [name, setName] = useState('');
    const [description, setDescription] = useState('');
    const [files, setFiles] = useState<File[]>([]);
    const [status, setStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');
    const [errorMessage, setErrorMessage] = useState('');

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files) {
            setFiles(Array.from(e.target.files));
        }
    };

    const removeFile = (index: number) => {
        setFiles(files.filter((_, i) => i !== index));
    };

    const fileToBase64 = (file: File): Promise<string> => {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.readAsDataURL(file);
            reader.onload = () => {
                const result = reader.result as string;
                // Remove the data URL prefix (e.g. "data:image/png;base64,")
                const base64 = result.split(',')[1];
                resolve(base64);
            };
            reader.onerror = error => reject(error);
        });
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setStatus('loading');
        setErrorMessage('');

        try {
            // Process files
            const encodedFiles = await Promise.all(files.map(async (file) => ({
                path: file.name,
                content: await fileToBase64(file),
                encoding: 'base64'
            })));

            const res = await fetch('/api/upload', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    name,
                    description,
                    files: encodedFiles // Send selected files
                }),
            });

            // Handle non-JSON responses (like 413 Payload Too Large)
            const contentType = res.headers.get('content-type');
            let data: any = {};

            if (contentType && contentType.includes('application/json')) {
                data = await res.json();
            }

            if (!res.ok) {
                const error = data.error || (res.status === 413 ? 'The upload is too large for the system. Try smaller files.' : `Upload failed with status ${res.status}`);
                throw new Error(error);
            }

            setStatus('success');
            setName('');
            setDescription('');
            setFiles([]);
        } catch (error: any) {
            setStatus('error');
            setErrorMessage(error.message || 'Something went wrong');
        }
    };

    return (
        <div className="max-w-2xl mx-auto">
            <div className="mb-8 border-b-2 border-dashed border-gray-300 pb-4">
                <h2 className="text-3xl font-bold text-purple-900 font-heading tracking-tight uppercase">Chapter 3: Upload Center</h2>
                <p className="text-gray-500 font-body italic mt-2">Upload your project files to share them with the hub.</p>
            </div>

            <div className="relative bg-white p-8 md:p-12 shadow-md border border-gray-200 mx-auto max-w-xl">
                {/* Tape Visual */}
                <div className="absolute -top-3 left-1/2 -translate-x-1/2 w-24 h-6 bg-yellow-100/60 backdrop-blur-sm rotate-1 shadow-sm border border-white/50 z-10"></div>

                <div className="flex items-center gap-3 mb-8 text-purple-900 border-b-2 border-purple-900/10 pb-4">
                    <Plus className="w-6 h-6 opacity-60" />
                    <h3 className="text-xl font-bold font-heading uppercase tracking-wider">Your Upload Details</h3>
                </div>

                {status === 'success' && (
                    <div className="mb-6 p-4 bg-green-50 border border-green-100 text-green-800 text-sm font-body italic rounded-sm flex items-center gap-3">
                        <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
                        Upload complete! Your files are safely stored.
                    </div>
                )}

                {status === 'error' && (
                    <div className="mb-6 p-4 bg-red-50 border border-red-100 text-red-800 text-sm font-body rounded-sm flex items-start gap-3">
                        <AlertCircle className="w-5 h-5 flex-shrink-0 opacity-70" />
                        <span>{errorMessage}</span>
                    </div>
                )}

                <form onSubmit={handleSubmit} className="space-y-6 font-body">
                    <div>
                        <label className="block text-gray-500 text-xs font-bold uppercase tracking-widest mb-1">Project Name</label>
                        <input
                            type="text"
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            className="w-full px-0 py-2 border-b-2 border-gray-200 focus:border-purple-600 outline-none bg-transparent transition-colors font-black text-lg text-gray-800 placeholder-gray-300 font-mono caret-purple-900"
                            placeholder="project-alpha-v1"
                        />
                    </div>
                    <div>
                        <label className="block text-gray-500 text-xs font-bold uppercase tracking-widest mb-1">What's in this upload?</label>
                        <textarea
                            value={description}
                            onChange={(e) => setDescription(e.target.value)}
                            rows={3}
                            className="w-full px-4 py-3 bg-gray-50 rounded-sm border border-gray-200 outline-none focus:border-purple-500 resize-none text-base text-gray-700 leading-relaxed custom-scrollbar caret-purple-900 font-medium"
                            placeholder="Document your changes here..."
                        />
                    </div>

                    <div>
                        <label className="block text-gray-500 text-xs font-bold uppercase tracking-widest mb-3">Add Your Files</label>
                        <div className="relative border-2 border-dashed border-gray-300 rounded-lg p-8 hover:bg-purple-50/50 hover:border-purple-300 transition-all text-center cursor-pointer group">
                            <input
                                type="file"
                                multiple
                                onChange={handleFileChange}
                                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-20"
                            />
                            <div className="flex flex-col items-center gap-3 text-gray-400 group-hover:text-purple-600 transition-colors">
                                <FileUp className="w-8 h-8 opacity-50" />
                                <span className="text-xs font-bold uppercase tracking-widest">Drop Files or Click to Browse</span>
                            </div>
                        </div>

                        {files.length > 0 && (
                            <div className="mt-4 space-y-2">
                                {files.map((file, idx) => (
                                    <div key={idx} className="flex items-center justify-between bg-gray-50 p-3 rounded-sm border border-gray-200 text-xs font-mono">
                                        <span className="truncate max-w-[80%] text-gray-700">{file.name}</span>
                                        <button
                                            type="button"
                                            onClick={() => removeFile(idx)}
                                            className="text-red-400 hover:text-red-600 p-1"
                                        >
                                            <X className="w-3 h-3" />
                                        </button>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>

                    <div className="pt-6 border-t border-gray-200 mt-8">
                        <button
                            type="submit"
                            disabled={status === 'loading'}
                            className={`w-full py-3 text-white font-heading font-bold text-sm uppercase tracking-widest transition-all flex items-center justify-center gap-2 shadow-lg ${status === 'loading' ? 'bg-gray-400 cursor-not-allowed' : 'bg-gray-900 hover:bg-purple-900 hover:shadow-purple-900/20'
                                }`}
                        >
                            <Github className="w-4 h-4" />
                            {status === 'loading' ? 'Uploading...' : 'Upload Now'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}
