import { createClient } from '@/lib/supabase-server';
import { supabaseAdmin } from '@/lib/supabase';
import { redirect } from 'next/navigation';
import { headers } from 'next/headers';
import SecureViewer from '@/components/SecureViewer';

export default async function ViewerPage({ params }: { params: Promise<{ id: string }> }) {
    const { id } = await params;
    const supabase = await createClient();

    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
        redirect('/login'); // Assuming we have a login page, or redirect to home
    }

    // Get IP for watermark
    const headersList = await headers();
    const ip = headersList.get('x-forwarded-for') || 'Unknown IP';

    // Fetch document metadata to determine type
    const { data: doc } = await supabaseAdmin
        .from('documents')
        .select('title')
        .eq('id', id)
        .single();

    return (
        <SecureViewer
            documentId={id}
            userEmail={user.email || 'Unknown User'}
            userIp={ip}
            filename={doc?.title || 'document.pdf'}
        />
    );
}
