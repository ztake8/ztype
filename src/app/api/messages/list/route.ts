import { createClient } from '@/lib/supabase-server';
import { supabaseAdmin } from '@/lib/supabase';
import { NextResponse } from 'next/server';
import { decryptText } from '@/lib/encryption';

export async function GET(request: Request) {
    try {
        const supabase = await createClient();
        const { data: { user } } = await supabase.auth.getUser();

        if (!user) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const { searchParams } = new URL(request.url);
        const otherUserId = searchParams.get('userId');

        if (!otherUserId) {
            return NextResponse.json({ error: 'Missing userId parameter' }, { status: 400 });
        }

        const limit = parseInt(searchParams.get('limit') || '50');
        const before = searchParams.get('before');

        let query = supabase
            .from('messages')
            .select('*')
            .or(`and(sender_id.eq.${user.id},receiver_id.eq.${otherUserId}),and(sender_id.eq.${otherUserId},receiver_id.eq.${user.id})`)
            .order('created_at', { ascending: false })
            .limit(limit);

        if (before) {
            query = query.lt('created_at', before);
        }

        const { data: messagesData, error } = await query;

        if (error) {
            console.error('Error fetching messages:', error);
            return NextResponse.json({ error: 'Failed to fetch messages' }, { status: 500 });
        }

        // For each file message, get the document_id
        const messagesWithDocs = await Promise.all(
            (messagesData || []).map(async (msg) => {
                let document_id = null;

                // If it's a file/image message, look up the document_id
                // Skip for call type messages as they don't have documents
                if ((msg.type === 'file' || msg.type === 'image') && msg.encrypted_file_path) {
                    // Use supabaseAdmin to bypass RLS for document lookup
                    // This is safe because we only return the ID and the user already has the file path from the message
                    const { data: doc } = await supabaseAdmin
                        .from('documents')
                        .select('id')
                        .eq('storage_path', msg.encrypted_file_path)
                        .maybeSingle();

                    if (doc) {
                        document_id = doc.id;
                    }
                }

                return {
                    ...msg,
                    document_id,
                    content: msg.type === 'text' && msg.content ? decryptText(msg.content) : msg.content,
                    call_info: msg.call_info || null // Ensure call_info is passed through
                };
            })
        );

        // Reverse to return in chronological order
        const messages = messagesWithDocs.reverse();

        // Mark messages as read
        await supabase
            .from('messages')
            .update({ read_at: new Date().toISOString() })
            .eq('receiver_id', user.id)
            .eq('sender_id', otherUserId)
            .is('read_at', null);

        return NextResponse.json({ messages }, { status: 200 });
    } catch (error) {
        console.error('Error in get messages API:', error);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}
