import { createClient } from '@/lib/supabase-server';
import { redirect } from 'next/navigation';
import { FileText, Clock, Shield, LogOut } from 'lucide-react';
import Link from 'next/link';
import Image from 'next/image';

export default async function DashboardPage() {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
        redirect('/login');
    }

    // Check if user is admin (owner of any documents OR matches ADMIN_EMAIL)
    const adminEmail = process.env.ADMIN_EMAIL;
    let isAdmin = false;

    if (adminEmail && user.email === adminEmail) {
        isAdmin = true;
    } else {
        const { data: ownedDocs } = await supabase
            .from('documents')
            .select('id')
            .eq('owner_id', user.id)
            .limit(1);

        isAdmin = !!(ownedDocs && ownedDocs.length > 0);
    }

    // Get documents user has access to
    const { data: accessRecords } = await supabase
        .from('document_access')
        .select(`
      *,
      documents (
        id,
        title,
        created_at
      )
    `)
        .eq('user_id', user.id)
        .eq('revoked', false);

    const documents = accessRecords?.map(record => ({
        ...record.documents,
        expires_at: record.expires_at,
        access_id: record.id
    })) || [];

    const handleSignOut = async () => {
        'use server';
        const supabase = await createClient();
        await supabase.auth.signOut();
        redirect('/login');
    };

    return (
        <div className="min-h-screen bg-gradient-to-br from-gray-900 to-black">
            {/* Header */}
            <div className="glass-panel border-x-0 border-t-0 rounded-none sticky top-0 z-50">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex justify-between items-center">
                    <div className="flex items-center gap-4">
                        <Link
                            href="/"
                            className="p-2 rounded hover:bg-white/10 transition-colors"
                            title="Back to Chat"
                        >
                            <LogOut className="w-5 h-5 text-white rotate-180" />
                        </Link>
                        <h1 className="text-xl font-bold text-white tracking-[0.3em]">ZTYPE</h1>
                    </div>
                    <form action={handleSignOut}>
                        <button
                            type="submit"
                            className="px-3 py-1.5 bg-white/5 border border-white/10 text-white text-sm rounded-lg hover:bg-white/10 transition-colors"
                        >
                            Sign Out
                        </button>
                    </form>
                </div>
            </div>

            {/* Main Content */}
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
                <div className="mb-8">
                    <h2 className="text-3xl font-bold text-white mb-2">My Documents</h2>
                    <p className="text-gray-400">Documents shared with you</p>
                </div>

                {
                    documents.length === 0 ? (
                        <div className="glass-card text-center py-16">
                            <FileText className="w-16 h-16 text-gray-500 mx-auto mb-4" />
                            <h3 className="text-xl font-semibold text-white mb-2">No Documents Yet</h3>
                            <p className="text-gray-400">
                                You don't have access to any documents yet. Contact your administrator to get access.
                            </p>
                        </div>
                    ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                            {documents.map((doc: any) => {
                                const isExpired = doc.expires_at && new Date(doc.expires_at) < new Date();
                                return (
                                    <div
                                        key={doc.id}
                                        className="glass-card hover:scale-[1.02] transition-all hover:shadow-2xl hover:shadow-blue-500/20 group"
                                    >
                                        <div className="flex items-start justify-between mb-4">
                                            <div className="p-3 bg-blue-500/20 rounded-lg group-hover:bg-blue-500/30 transition-colors">
                                                <FileText className="w-6 h-6 text-blue-400" />
                                            </div>
                                            {isExpired ? (
                                                <span className="px-2 py-1 bg-red-500/20 text-red-400 text-xs rounded-full">
                                                    Expired
                                                </span>
                                            ) : (
                                                <span className="px-2 py-1 bg-green-500/20 text-green-400 text-xs rounded-full">
                                                    Active
                                                </span>
                                            )}
                                        </div>

                                        <h3 className="text-lg font-semibold text-white mb-2 truncate">
                                            {doc.title || 'Untitled Document'}
                                        </h3>

                                        {doc.expires_at && (
                                            <p className="text-sm text-gray-400 flex items-center gap-2 mb-4">
                                                <Clock className="w-4 h-4" />
                                                Expires: {new Date(doc.expires_at).toLocaleDateString()}
                                            </p>
                                        )}

                                        {!isExpired ? (
                                            <Link
                                                href={`/viewer/${doc.id}`}
                                                className="block w-full mt-4 px-4 py-2 bg-gradient-to-r from-blue-600 to-blue-700 text-white rounded-lg hover:from-blue-700 hover:to-blue-800 transition-all text-center shadow-lg hover:shadow-blue-500/50"
                                            >
                                                View Document
                                            </Link>
                                        ) : (
                                            <button
                                                disabled
                                                className="block w-full mt-4 px-4 py-2 bg-gray-700/50 text-gray-500 rounded-lg cursor-not-allowed text-center"
                                            >
                                                Access Expired
                                            </button>
                                        )}
                                    </div>
                                );
                            })}
                        </div>
                    )
                }
            </div >
        </div >
    );
}
