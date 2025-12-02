'use client';

import { useState } from 'react';
import { Trash2, CheckCircle, AlertTriangle, Loader2 } from 'lucide-react';

export default function AdminMaintenance() {
    const [loading, setLoading] = useState(false);
    const [result, setResult] = useState<any>(null);
    const [error, setError] = useState<string | null>(null);

    const handleCleanup = async () => {
        if (!confirm('Are you sure you want to delete all conversations inactive for more than 120 days? This cannot be undone.')) {
            return;
        }

        setLoading(true);
        setError(null);
        setResult(null);

        try {
            const response = await fetch('/api/cron/cleanup', {
                method: 'POST',
            });
            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.error || 'Cleanup failed');
            }

            setResult(data.result);
        } catch (err: any) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="bg-white/5 backdrop-blur-xl border border-white/10 rounded-2xl p-6">
            <h2 className="text-xl font-bold text-white mb-4 flex items-center gap-2">
                <Trash2 className="w-5 h-5 text-red-400" />
                System Maintenance
            </h2>

            <p className="text-gray-400 text-sm mb-6">
                Manage database storage and remove old data.
            </p>

            <div className="space-y-4">
                <div className="flex items-center justify-between p-4 bg-white/5 rounded-lg border border-white/5">
                    <div>
                        <h3 className="text-white font-medium">Auto-Delete Inactive Chats</h3>
                        <p className="text-xs text-gray-400 mt-1">
                            Removes messages from conversations with no activity for 120+ days.
                        </p>
                    </div>
                    <button
                        onClick={handleCleanup}
                        disabled={loading}
                        className="px-4 py-2 bg-red-600/80 text-white rounded-lg hover:bg-red-700 transition-colors flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                        {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Trash2 className="w-4 h-4" />}
                        Run Cleanup
                    </button>
                </div>

                {result && (
                    <div className="p-4 bg-green-500/10 border border-green-500/20 rounded-lg flex items-start gap-3">
                        <CheckCircle className="w-5 h-5 text-green-400 flex-shrink-0 mt-0.5" />
                        <div>
                            <p className="text-green-400 font-medium">Cleanup Successful</p>
                            <p className="text-xs text-green-300/80 mt-1">
                                Deleted {result.deleted_messages} messages older than {new Date(result.cutoff_date).toLocaleDateString()}.
                            </p>
                        </div>
                    </div>
                )}

                {error && (
                    <div className="p-4 bg-red-500/10 border border-red-500/20 rounded-lg flex items-start gap-3">
                        <AlertTriangle className="w-5 h-5 text-red-400 flex-shrink-0 mt-0.5" />
                        <div>
                            <p className="text-red-400 font-medium">Cleanup Failed</p>
                            <p className="text-xs text-red-300/80 mt-1">{error}</p>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}
