'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { UserPlus, Trash2, Clock, CheckCircle, XCircle, AlertCircle, Shield } from 'lucide-react';
import { supabase } from '@/lib/supabase';

interface AccessRecord {
    id: string;
    user_email: string;
    expires_at: string;
    revoked: boolean;
    created_at: string;
}

interface AccessManagerProps {
    documentId: string;
    documentTitle: string;
    initialRecords: AccessRecord[];
}

export default function AccessManager({ documentId, documentTitle, initialRecords }: AccessManagerProps) {
    const [records, setRecords] = useState<AccessRecord[]>(initialRecords);
    const [email, setEmail] = useState('');
    const [days, setDays] = useState('30');
    const [loading, setLoading] = useState(false);
    const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
    const router = useRouter();

    const handleGrant = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        setMessage(null);

        try {
            const res = await fetch('/api/admin/grant-access', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ documentId, email, days }),
            });

            const data = await res.json();

            if (res.ok) {
                setMessage({ type: 'success', text: 'Access granted successfully!' });
                setRecords([data.access, ...records]);
                setEmail('');
                router.refresh();
            } else {
                setMessage({ type: 'error', text: data.error || 'Failed to grant access' });
            }
        } catch (err) {
            setMessage({ type: 'error', text: 'An unexpected error occurred' });
        } finally {
            setLoading(false);
        }
    };

    const handleRevoke = async (accessId: string) => {
        if (!confirm('Are you sure you want to revoke access for this user?')) return;

        try {
            const { error } = await supabase
                .from('document_access')
                .update({ revoked: true })
                .eq('id', accessId);

            if (error) throw error;

            setRecords(records.map(r =>
                r.id === accessId ? { ...r, revoked: true } : r
            ));
            router.refresh();
        } catch (err) {
            console.error('Error revoking access:', err);
            alert('Failed to revoke access');
        }
    };

    return (
        <div className="space-y-8">
            {/* Grant Access Form */}
            <div className="bg-white/5 backdrop-blur-xl border border-white/10 rounded-2xl p-6">
                <h2 className="text-xl font-bold text-white mb-4 flex items-center gap-2">
                    <UserPlus className="w-5 h-5 text-blue-400" />
                    Grant Access
                </h2>

                <form onSubmit={handleGrant} className="space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <div className="md:col-span-2">
                            <label className="block text-sm font-medium text-gray-300 mb-1">User Email</label>
                            <input
                                type="email"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                placeholder="user@example.com"
                                required
                                className="w-full px-4 py-2 bg-gray-800/50 border border-gray-600 rounded-lg text-white focus:ring-2 focus:ring-blue-500 focus:outline-none"
                            />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-gray-300 mb-1">Duration (Days)</label>
                            <select
                                value={days}
                                onChange={(e) => setDays(e.target.value)}
                                className="w-full px-4 py-2 bg-gray-800/50 border border-gray-600 rounded-lg text-white focus:ring-2 focus:ring-blue-500 focus:outline-none"
                            >
                                <option value="1">1 Day</option>
                                <option value="7">7 Days</option>
                                <option value="30">30 Days</option>
                                <option value="90">90 Days</option>
                                <option value="365">1 Year</option>
                            </select>
                        </div>
                    </div>

                    <button
                        type="submit"
                        disabled={loading}
                        className="w-full bg-blue-600 hover:bg-blue-700 text-white font-medium py-2 px-4 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                    >
                        {loading ? 'Granting...' : 'Grant Access'}
                    </button>

                    {message && (
                        <div className={`p-3 rounded-lg flex items-center gap-2 text-sm ${message.type === 'success' ? 'bg-green-500/10 text-green-400 border border-green-500/20' : 'bg-red-500/10 text-red-400 border border-red-500/20'
                            }`}>
                            {message.type === 'success' ? <CheckCircle className="w-4 h-4" /> : <AlertCircle className="w-4 h-4" />}
                            {message.text}
                        </div>
                    )}
                </form>
            </div>

            {/* Access List */}
            <div className="bg-white/5 backdrop-blur-xl border border-white/10 rounded-2xl p-6">
                <h2 className="text-xl font-bold text-white mb-6 flex items-center gap-2">
                    <Shield className="w-5 h-5 text-purple-400" />
                    Active Permissions
                </h2>

                <div className="space-y-4">
                    {records.length === 0 ? (
                        <p className="text-gray-400 text-center py-8">No access records found.</p>
                    ) : (
                        records.map((record) => {
                            const isExpired = new Date(record.expires_at) < new Date();
                            const isActive = !record.revoked && !isExpired;

                            return (
                                <div key={record.id} className="bg-gray-800/30 border border-gray-700 rounded-xl p-4 flex items-center justify-between group hover:bg-gray-800/50 transition-colors">
                                    <div>
                                        <p className="text-white font-medium">{record.user_email}</p>
                                        <div className="flex items-center gap-4 text-sm mt-1">
                                            <span className={`flex items-center gap-1 ${isActive ? 'text-green-400' : 'text-red-400'}`}>
                                                {isActive ? <CheckCircle className="w-3 h-3" /> : <XCircle className="w-3 h-3" />}
                                                {record.revoked ? 'Revoked' : isExpired ? 'Expired' : 'Active'}
                                            </span>
                                            <span className="text-gray-400 flex items-center gap-1">
                                                <Clock className="w-3 h-3" />
                                                Expires: {new Date(record.expires_at).toLocaleDateString()}
                                            </span>
                                        </div>
                                    </div>

                                    {!record.revoked && (
                                        <button
                                            onClick={() => handleRevoke(record.id)}
                                            className="p-2 text-gray-400 hover:text-red-400 hover:bg-red-500/10 rounded-lg transition-colors"
                                            title="Revoke Access"
                                        >
                                            <Trash2 className="w-5 h-5" />
                                        </button>
                                    )}
                                </div>
                            );
                        })
                    )}
                </div>
            </div>
        </div>
    );
}
