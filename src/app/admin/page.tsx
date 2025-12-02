
import { createClient } from '@/lib/supabase-server';
import { redirect } from 'next/navigation';
import { supabaseAdmin } from '@/lib/supabase';
import AdminUpload from '@/components/AdminUpload';
import AdminStats from '@/components/admin/AdminStats';
import DocumentList from '@/components/admin/DocumentList';
import AccessLogs from '@/components/admin/AccessLogs';
import AdminMaintenance from '@/components/admin/AdminMaintenance';
import { Shield, LogOut, MessageSquare } from 'lucide-react';
import Link from 'next/link';
import Image from 'next/image';

export default async function AdminPage() {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
        redirect('/login');
    }

    // Strict Super Admin Check
    const adminEmail = process.env.ADMIN_EMAIL;
    if (!adminEmail || user.email !== adminEmail) {
        redirect('/');
    }

    // Fetch ALL documents (Super Admin View)
    const { data: documents } = await supabaseAdmin
        .from('documents')
        .select(`
    *,
    owner: owner_id(email, username)
        `)
        .order('created_at', { ascending: false });

    // Fetch ALL view logs
    const { data: viewLogs } = await supabaseAdmin
        .from('document_views_log')
        .select(`
        *,
        user: user_id(email, username),
            document: document_id(title)
                `)
        .order('viewed_at', { ascending: false })
        .limit(50);

    // Calculate stats
    const totalDocuments = documents?.length || 0;
    const totalViews = viewLogs?.length || 0;

    // Get unique users who viewed
    const uniqueUsers = new Set(viewLogs?.map(log => log.user_id) || []);
    const activeUsers = uniqueUsers.size;

    // Views in last 24 hours
    const oneDayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
    const recentViews = viewLogs?.filter(log => new Date(log.viewed_at) > oneDayAgo).length || 0;

    // Get view count per document
    // Note: This is a rough estimate based on the limited logs fetched. 
    // For accurate counts, we should use a separate query or aggregation.
    // For now, we'll just use what we have or 0.

    const documentsWithViews = documents?.map(doc => ({
        ...doc,
        view_count: 0 // Placeholder or implement aggregation
    })) || [];

    const handleSignOut = async () => {
        'use server';
        const supabase = await createClient();
        await supabase.auth.signOut();
        redirect('/login');
    };

    return (
        <div className="min-h-screen bg-gradient-to-br from-[#0075FF] via-[#00BAFF] to-[#0075FF]">
            {/* Header */}
            <div className="bg-gray-800/50 backdrop-blur-xl border-b border-gray-700">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex justify-between items-center">
                    <div>
                        <div className="flex items-center gap-3">
                            <Image src="/ztype-logo-pro.svg" alt="ZTYPE" width={40} height={40} />
                            <div>
                                <h1 className="text-2xl font-bold text-white">ZTYPE Super Admin</h1>
                                <p className="text-xs text-cyan-100">by ZTYPE</p>
                            </div>
                        </div>
                        <p className="text-gray-400 text-sm mt-1">{user.email}</p>
                    </div>
                    <div className="flex items-center gap-3">
                        <Link
                            href="/"
                            className="px-4 py-2 bg-gray-700 text-white rounded-lg hover:bg-gray-600 transition-colors flex items-center gap-2"
                        >
                            <MessageSquare className="w-4 h-4" />
                            Messages
                        </Link>
                        <form action={handleSignOut}>
                            <button
                                type="submit"
                                className="px-4 py-2 bg-gray-700 text-white rounded-lg hover:bg-gray-600 transition-colors flex items-center gap-2"
                            >
                                <LogOut className="w-4 h-4" />
                                Sign Out
                            </button>
                        </form>
                    </div>
                </div>
            </div>

            {/* Main Content */}
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
                {/* Stats */}
                <AdminStats
                    totalDocuments={totalDocuments}
                    totalViews={totalViews}
                    activeUsers={activeUsers}
                    recentViews={recentViews}
                />

                {/* Upload Section */}
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                    <div className="lg:col-span-1 space-y-8">
                        <AdminUpload />
                        <AdminMaintenance />
                    </div>

                    <div className="lg:col-span-2">
                        <AccessLogs logs={viewLogs || []} />
                    </div>
                </div>

                {/* Document List */}
                <DocumentList documents={documentsWithViews} />
            </div>
        </div>
    );
}
