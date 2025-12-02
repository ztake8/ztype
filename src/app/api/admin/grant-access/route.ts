import { createClient } from '@/lib/supabase-server';
import { supabaseAdmin } from '@/lib/supabase';
import { NextResponse } from 'next/server';

export async function POST(request: Request) {
    try {
        const supabase = await createClient();
        const {
            data: { user },
        } = await supabase.auth.getUser();

        if (!user) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const { documentId, email, days } = await request.json();

        if (!documentId || !email || !days) {
            return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
        }

        // 1. Verify ownership
        const { data: doc, error: docError } = await supabase
            .from('documents')
            .select('id, owner_id')
            .eq('id', documentId)
            .single();

        if (docError || !doc) {
            return NextResponse.json({ error: 'Document not found' }, { status: 404 });
        }

        // Check if user is super admin
        const adminEmail = process.env.ADMIN_EMAIL;
        const isSuperAdmin = adminEmail && user.email === adminEmail;

        if (!isSuperAdmin && doc.owner_id !== user.id) {
            return NextResponse.json({ error: 'Unauthorized: You do not own this document' }, { status: 403 });
        }

        // 2. Find target user by email (using admin client)
        // Note: Supabase Auth doesn't expose a simple "get user by email" for security, 
        // but we can search profiles if we have them, or use listUsers (expensive).
        // Better approach: Just store the email. If they sign up later, we can link it.
        // However, if we want to link to an existing user immediately:

        // We'll try to find the user in the profiles table if it exists and is populated,
        // OR we can just use the email. The schema has user_id as optional.
        // Let's try to get the user_id from the profiles table if possible, or just proceed with email.

        // Actually, supabaseAdmin.auth.admin.listUsers() can filter by email.
        const { data: { users }, error: userError } = await supabaseAdmin.auth.admin.listUsers();
        // listUsers doesn't support server-side filtering by email in all versions easily without fetching all.
        // But for a small app, fetching all might be okay, or we just rely on email.

        // Let's try to find the user efficiently.
        const targetUser = users?.find(u => u.email?.toLowerCase() === email.toLowerCase());
        const targetUserId = targetUser?.id || null;

        // 3. Calculate expiry
        const expiresAt = new Date();
        expiresAt.setDate(expiresAt.getDate() + parseInt(days));

        // 4. Insert access record
        const { data: access, error: accessError } = await supabase
            .from('document_access')
            .insert({
                document_id: documentId,
                user_email: email,
                user_id: targetUserId,
                granted_by: user.id,
                expires_at: expiresAt.toISOString(),
                revoked: false
            })
            .select()
            .single();

        if (accessError) {
            console.error('Access grant error:', accessError);
            return NextResponse.json({ error: 'Failed to grant access' }, { status: 500 });
        }

        return NextResponse.json({ success: true, access });

    } catch (err) {
        console.error('Grant access error:', err);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}
