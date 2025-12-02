'use client';

import { useState } from 'react';
import { Upload, Loader2, CheckCircle, XCircle } from 'lucide-react';

export default function AdminUpload() {
    const [file, setFile] = useState<File | null>(null);
    const [title, setTitle] = useState('');
    const [uploading, setUploading] = useState(false);
    const [status, setStatus] = useState<'idle' | 'success' | 'error'>('idle');
    const [message, setMessage] = useState('');

    const handleUpload = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!file) return;

        setUploading(true);
        setStatus('idle');
        setMessage('');

        const formData = new FormData();
        formData.append('file', file);
        formData.append('title', title || file.name);

        try {
            const res = await fetch('/api/admin/upload', {
                method: 'POST',
                body: formData,
            });

            const data = await res.json();

            if (res.ok) {
                setStatus('success');
                setMessage(`Document uploaded successfully!`);
                setFile(null);
                setTitle('');
                // Refresh the page to show new document
                setTimeout(() => window.location.reload(), 1500);
            } else {
                setStatus('error');
                setMessage(data.error || 'Upload failed');
            }
        } catch (err) {
            console.error(err);
            setStatus('error');
            setMessage('An unexpected error occurred');
        } finally {
            setUploading(false);
        }
    };

    return (
        <div className="bg-white/5 backdrop-blur-xl border border-white/10 rounded-2xl p-6 h-fit">
            <h2 className="text-xl font-bold mb-4 flex items-center text-white">
                <Upload className="w-5 h-5 mr-2 text-blue-400" />
                Upload Secure Document
            </h2>

            <form onSubmit={handleUpload} className="space-y-4">
                <div>
                    <label className="block text-sm font-medium text-gray-300 mb-1">
                        Document Title
                    </label>
                    <input
                        type="text"
                        value={title}
                        onChange={(e) => setTitle(e.target.value)}
                        placeholder="Enter title (optional)"
                        className="w-full px-3 py-2 bg-gray-800/50 border border-gray-600 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 text-white placeholder-gray-500"
                    />
                </div>

                <div>
                    <label className="block text-sm font-medium text-gray-300 mb-1">
                        File (PDF/PPT)
                    </label>
                    <div className="border-2 border-dashed border-gray-600 rounded-md p-4 text-center hover:bg-gray-800/30 transition-colors">
                        <input
                            type="file"
                            accept=".pdf,.ppt,.pptx"
                            onChange={(e) => setFile(e.target.files?.[0] || null)}
                            className="hidden"
                            id="file-upload"
                        />
                        <label htmlFor="file-upload" className="cursor-pointer flex flex-col items-center">
                            {file ? (
                                <span className="text-blue-400 font-medium truncate max-w-xs">{file.name}</span>
                            ) : (
                                <span className="text-gray-400">Click to select file</span>
                            )}
                        </label>
                    </div>
                </div>

                <button
                    type="submit"
                    disabled={!file || uploading}
                    className="w-full bg-gradient-to-r from-blue-600 to-blue-700 text-white py-2 px-4 rounded-md hover:from-blue-700 hover:to-blue-800 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center transition-all shadow-lg hover:shadow-blue-500/50"
                >
                    {uploading ? (
                        <>
                            <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                            Encrypting & Uploading...
                        </>
                    ) : (
                        'Upload & Encrypt'
                    )}
                </button>

                {status === 'success' && (
                    <div className="p-3 bg-green-500/10 border border-green-500/20 text-green-400 rounded-md flex items-center text-sm">
                        <CheckCircle className="w-4 h-4 mr-2" />
                        {message}
                    </div>
                )}

                {status === 'error' && (
                    <div className="p-3 bg-red-500/10 border border-red-500/20 text-red-400 rounded-md flex items-center text-sm">
                        <XCircle className="w-4 h-4 mr-2" />
                        {message}
                    </div>
                )}
            </form>
        </div>
    );
}
