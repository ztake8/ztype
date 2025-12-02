import { createClient } from '@/lib/supabase-server';
import { NextResponse } from 'next/server';
import { encryptText } from '@/lib/encryption';

export async function POST(request: Request) {
    try {
        const supabase = await createClient();
        const { data: { user } } = await supabase.auth.getUser();

        if (!user) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const body = await request.json();
        const { receiver_id, type, content, encrypted_file_path } = body;

        if (!receiver_id || !type) {
            return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
        }

        // Encrypt content if it's text
        const contentToSave = type === 'text' && content ? encryptText(content) : content;

        // Insert message
        console.log('[API /messages/send] Inserting message:', { sender_id: user.id, receiver_id, type, content: type === 'text' ? 'ENCRYPTED' : 'file' });
        const { data: message, error } = await supabase
            .from('messages')
            .insert({
                sender_id: user.id,
                receiver_id,
                type,
                content: contentToSave,
                encrypted_file_path,
            })
            .select()
            .single();

        if (error) {
            console.error('[API /messages/send] Database error:', error);
            return NextResponse.json({ error: 'Failed to send message', details: error.message }, { status: 500 });
        }

        console.log('[API /messages/send] Message inserted successfully, ID:', message.id);

        // Return message with ORIGINAL (decrypted) content for immediate display
        return NextResponse.json({
            message: {
                ...message,
                content: content // Return original content, not encrypted
            }
        }, { status: 200 });
    } catch (error) {
        console.error('Error in send message API:', error);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}
