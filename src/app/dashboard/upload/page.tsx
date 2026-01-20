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

            const data = await res.json();

            if (!res.ok) {
                throw new Error(data.error || 'Creation failed');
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
        <div className="h-full flex items-center justify-center p-4 overflow-y-auto">
            <div className="bg-white/80 backdrop-blur-md rounded-2xl p-8 max-w-md w-full shadow-lg my-10">
                <div className="flex items-center gap-3 mb-6 text-purple-800">
                    <Plus className="w-6 h-6" />
                    <h2 className="text-2xl font-bold">Upload to GitHub</h2>
                </div>

                {status === 'success' && (
                    <div className="mb-4 p-3 bg-green-100 text-green-700 rounded-lg text-sm">
                        Repository processed and files uploaded successfully!
                    </div>
                )}

                {status === 'error' && (
                    <div className="mb-4 p-3 bg-red-100 text-red-700 rounded-lg text-sm flex items-start gap-2">
                        <AlertCircle className="w-5 h-5 flex-shrink-0" />
                        <span>{errorMessage}</span>
                    </div>
                )}

                <form onSubmit={handleSubmit} className="space-y-4">
                    <div>
                        <label className="block text-purple-700 font-semibold mb-2">Target Repository</label>
                        <input
                            type="text"
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            className="w-full px-4 py-3 rounded-xl border border-purple-200 outline-none focus:border-purple-500"
                            placeholder="repo-name"
                        />
                    </div>
                    <div>
                        <label className="block text-purple-700 font-semibold mb-2">Commit Description</label>
                        <textarea
                            value={description}
                            onChange={(e) => setDescription(e.target.value)}
                            rows={3}
                            className="w-full px-4 py-3 rounded-xl border border-purple-200 outline-none focus:border-purple-500 resize-none"
                            placeholder="Description of changes..."
                        />
                    </div>

                    <div>
                        <label className="block text-purple-700 font-semibold mb-2">Select Files</label>
                        <div className="relative border-2 border-dashed border-purple-200 rounded-xl p-4 hover:bg-purple-50 transition-colors text-center cursor-pointer">
                            <input
                                type="file"
                                multiple
                                onChange={handleFileChange}
                                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                            />
                            <div className="flex flex-col items-center gap-2 text-purple-600">
                                <FileUp className="w-8 h-8" />
                                <span className="text-sm font-medium">Click to browse files</span>
                            </div>
                        </div>

                        {files.length > 0 && (
                            <div className="mt-3 space-y-2 max-h-32 overflow-y-auto custom-scrollbar">
                                {files.map((file, idx) => (
                                    <div key={idx} className="flex items-center justify-between bg-white p-2 rounded-lg border border-purple-100 text-sm">
                                        <span className="truncate max-w-[80%] text-gray-700">{file.name}</span>
                                        <button
                                            type="button"
                                            onClick={() => removeFile(idx)}
                                            className="text-red-400 hover:text-red-600"
                                        >
                                            <X className="w-4 h-4" />
                                        </button>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>

                    <button
                        type="submit"
                        disabled={status === 'loading'}
                        className={`w-full py-3 text-white rounded-xl font-bold transition-all flex items-center justify-center gap-2 ${status === 'loading' ? 'bg-gray-400 cursor-not-allowed' : 'bg-blue-500 hover:bg-blue-600'
                            }`}
                    >
                        <Github className="w-5 h-5" />
                        {status === 'loading' ? 'Uploading...' : 'Submit to GitHub'}
                    </button>
                </form>
            </div>
        </div>
    );
}
