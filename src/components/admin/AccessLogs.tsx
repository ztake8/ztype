'use client';

import { Eye, Clock, Monitor } from 'lucide-react';

interface ViewLog {
    id: string;
    viewed_at: string;
    ip_address: string | null;
    user_agent: string | null;
    user: {
        email: string;
    } | null;
}

export default function AccessLogs({ logs }: { logs: ViewLog[] }) {
    return (
        <div className="bg-white/5 backdrop-blur-xl border border-white/10 rounded-2xl p-6">
            <div className="flex items-center gap-2 mb-6">
                <Eye className="w-6 h-6 text-blue-400" />
                <h2 className="text-2xl font-bold text-white">Recent Access Logs</h2>
            </div>

            {logs.length === 0 ? (
                <div className="text-center py-12 text-gray-400">
                    <p>No access logs yet.</p>
                </div>
            ) : (
                <div className="space-y-3 max-h-96 overflow-y-auto">
                    {logs.map((log) => (
                        <div
                            key={log.id}
                            className="bg-gray-800/50 border border-gray-700 rounded-lg p-4 hover:bg-gray-800 transition-colors"
                        >
                            <div className="flex items-start justify-between">
                                <div className="flex-1">
                                    <p className="text-white font-medium mb-1">
                                        {log.user?.email || 'Unknown User'}
                                    </p>
                                    <div className="space-y-1 text-sm text-gray-400">
                                        <p className="flex items-center gap-2">
                                            <Clock className="w-4 h-4" />
                                            {new Date(log.viewed_at).toLocaleString()}
                                        </p>
                                        {log.ip_address && (
                                            <p className="flex items-center gap-2">
                                                <Monitor className="w-4 h-4" />
                                                IP: {log.ip_address}
                                            </p>
                                        )}
                                        {log.user_agent && (
                                            <p className="text-xs text-gray-500 truncate max-w-md">
                                                {log.user_agent}
                                            </p>
                                        )}
                                    </div>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}
