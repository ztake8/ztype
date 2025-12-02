'use client';

import { useState } from 'react';
import { Loader2, CheckCircle, XCircle } from 'lucide-react';

export default function DBSetupPage() {
    const [loading, setLoading] = useState(false);
    const [result, setResult] = useState<{ success: boolean; message: string } | null>(null);

    const applyMigration = async () => {
        setLoading(true);
        setResult(null);

        try {
            const response = await fetch('/api/admin/setup-db', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
            });

            const data = await response.json();

            if (response.ok) {
                setResult({ success: true, message: data.message || 'Migration applied successfully!' });
            } else {
                setResult({ success: false, message: data.error || 'Migration failed' });
            }
        } catch (error: any) {
            setResult({ success: false, message: error.message || 'Network error' });
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen flex items-center justify-center bg-black p-4">
            <div className="max-w-md w-full glass-panel p-8">
                <h1 className="text-2xl font-bold text-white mb-4">Database Setup</h1>
                <p className="text-gray-400 mb-6">
                    Click the button below to apply the database migration. This will:
                </p>
                <ul className="list-disc list-inside text-gray-400 mb-6 space-y-2 text-sm">
                    <li>Add call_info column to messages table</li>
                    <li>Create proper RLS (Row Level Security) policies</li>
                    <li>Fix message visibility between sender and receiver</li>
                </ul>

                <button
                    onClick={applyMigration}
                    disabled={loading}
                    className="w-full px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-medium disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                >
                    {loading ? (
                        <>
                            <Loader2 className="w-5 h-5 animate-spin" />
                            Applying Migration...
                        </>
                    ) : (
                        'Apply Migration'
                    )}
                </button>

                {result && (
                    <div className={`mt-6 p-4 rounded-lg flex items-start gap-3 ${result.success
                            ? 'bg-green-500/10 border border-green-500/20'
                            : 'bg-red-500/10 border border-red-500/20'
                        }`}>
                        {result.success ? (
                            <CheckCircle className="w-5 h-5 text-green-500 flex-shrink-0 mt-0.5" />
                        ) : (
                            <XCircle className="w-5 h-5 text-red-500 flex-shrink-0 mt-0.5" />
                        )}
                        <div>
                            <p className={`text-sm font-medium ${result.success ? 'text-green-500' : 'text-red-500'}`}>
                                {result.success ? 'Success!' : 'Error'}
                            </p>
                            <p className="text-sm text-gray-400 mt-1">{result.message}</p>
                        </div>
                    </div>
                )}

                <p className="text-xs text-gray-600 mt-6">
                    Note: You must be logged in as an admin to run this migration.
                </p>
            </div>
        </div>
    );
}
