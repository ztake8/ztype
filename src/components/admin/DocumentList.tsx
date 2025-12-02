'use client';

import { useState } from 'react';
import { Trash2, Users, Eye, Calendar } from 'lucide-react';
import Link from 'next/link';

interface Document {
    id: string;
    title: string;
    created_at: string;
    view_count?: number;
}

export default function DocumentList({ documents }: { documents: Document[] }) {
    const [filter, setFilter] = useState('');

    const filteredDocs = documents.filter(doc =>
        doc.title.toLowerCase().includes(filter.toLowerCase())
    );

    return (
        <div className="bg-white/5 backdrop-blur-xl border border-white/10 rounded-2xl p-6">
            <div className="flex justify-between items-center mb-6">
                <h2 className="text-2xl font-bold text-white">Your Documents</h2>
                <input
                    type="text"
                    placeholder="Search documents..."
                    value={filter}
                    onChange={(e) => setFilter(e.target.value)}
                    className="px-4 py-2 bg-gray-800/50 border border-gray-600 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
            </div>

            {filteredDocs.length === 0 ? (
                <div className="text-center py-12 text-gray-400">
                    <p>No documents found. Upload your first document above!</p>
                </div>
            ) : (
                <div className="space-y-3">
                    {filteredDocs.map((doc) => (
                        <div
                            key={doc.id}
                            className="bg-gray-800/50 border border-gray-700 rounded-lg p-4 hover:bg-gray-800 transition-all group"
                        >
                            <div className="flex items-start justify-between">
                                <div className="flex-1">
                                    <h3 className="text-lg font-semibold text-white mb-1">
                                        {doc.title}
                                    </h3>
                                    <div className="flex items-center gap-4 text-sm text-gray-400">
                                        <span className="flex items-center gap-1">
                                            <Calendar className="w-4 h-4" />
                                            {new Date(doc.created_at).toLocaleDateString()}
                                        </span>
                                        {doc.view_count !== undefined && (
                                            <span className="flex items-center gap-1">
                                                <Eye className="w-4 h-4" />
                                                {doc.view_count} views
                                            </span>
                                        )}
                                    </div>
                                </div>

                                <div className="flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                                    <Link
                                        href={`/admin/documents/${doc.id}/access`}
                                        className="px-3 py-1.5 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors flex items-center gap-1 text-sm"
                                    >
                                        <Users className="w-4 h-4" />
                                        Manage Access
                                    </Link>
                                    <Link
                                        href={`/viewer/${doc.id}`}
                                        className="px-3 py-1.5 bg-gray-700 text-white rounded-md hover:bg-gray-600 transition-colors flex items-center gap-1 text-sm"
                                    >
                                        <Eye className="w-4 h-4" />
                                        View
                                    </Link>
                                    <button
                                        onClick={() => {
                                            if (confirm('Are you sure you want to delete this document?')) {
                                                // TODO: Implement delete
                                                console.log('Delete', doc.id);
                                            }
                                        }}
                                        className="px-3 py-1.5 bg-red-600 text-white rounded-md hover:bg-red-700 transition-colors flex items-center gap-1 text-sm"
                                    >
                                        <Trash2 className="w-4 h-4" />
                                    </button>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}
