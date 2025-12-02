import { createClient } from '@/lib/supabase-server';
import { redirect } from 'next/navigation';
import AccessManager from '@/components/admin/AccessManager';
import { ChevronLeft, Shield } from 'lucide-react';
import Link from 'next/link';

interface PageProps {
    params: {
        id: string;
    };
}

export default async function DocumentAccessPage({ params }: PageProps) {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
        redirect('/login');
    }

    // Fetch document details and verify ownership
    const { data: document, error: docError } = await supabase
        .from('documents')
        .select('id, title, owner_id')
        .eq('id', params.id)
        .single();

    if (docError || !document) {
        return (
            <div className="min-h-screen bg-gray-900 flex items-center justify-center text-white">
                Document not found
            </div>
        );
    }

    if (document.owner_id !== user.id) {
        redirect('/admin');
    }

    // Fetch current access records
    const { data: records } = await supabase
        .from('document_access')
        .select('*')
        .eq('document_id', params.id)
        .order('created_at', { ascending: false });

    return (
        <div className="min-h-screen bg-gradient-to-br from-gray-900 via-blue-900 to-gray-900">
            {/* Header */}
            <div className="bg-gray-800/50 backdrop-blur-xl border-b border-gray-700">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
                    <div className="flex items-center gap-4">
                        <Link
                            href="/admin"
                            className="p-2 hover:bg-gray-700 rounded-lg transition-colors text-gray-400 hover:text-white"
                        >
                            <ChevronLeft className="w-6 h-6" />
                        </Link>
                        <div>
                            <h1 className="text-2xl font-bold text-white flex items-center gap-2">
                                <Shield className="w-6 h-6 text-blue-400" />
                                Manage Access
                            </h1>
                            <p className="text-gray-400 text-sm mt-1">
                                {document.title}
                            </p>
                        </div>
                    </div>
                </div>
            </div>

            {/* Main Content */}
            <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
                <AccessManager
                    documentId={document.id}
                    documentTitle={document.title}
                    initialRecords={records || []}
                />
            </div>
        </div>
    );
}
