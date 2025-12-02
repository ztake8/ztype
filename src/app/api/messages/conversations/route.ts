import { createClient } from '@/lib/supabase-server';
import { NextResponse } from 'next/server';

export async function GET(request: Request) {
    try {
        const supabase = await createClient();
        const { data: { user } } = await supabase.auth.getUser();

        if (!user) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        // Get all messages for the user
        const { data: messages, error } = await supabase
            .from('messages')
            .select('*')
            .or(`sender_id.eq.${user.id},receiver_id.eq.${user.id}`)
            .order('created_at', { ascending: false });

        if (error) {
            console.error('Error fetching conversations:', error);
            return NextResponse.json({ error: 'Failed to fetch conversations' }, { status: 500 });
        }

        // Get unique partner IDs
        const partnerIds = new Set<string>();
        messages?.forEach((msg: any) => {
            const partnerId = msg.sender_id === user.id ? msg.receiver_id : msg.sender_id;
            partnerIds.add(partnerId);
        });

        // Fetch all partner profiles
        const { data: profiles } = await supabase
            .from('profiles')
            .select('*')
            .in('id', Array.from(partnerIds));

        const profilesMap = new Map(profiles?.map(p => [p.id, p]) || []);

        // Group messages by conversation partner
        const conversationsMap = new Map();

        messages?.forEach((msg: any) => {
            const partnerId = msg.sender_id === user.id ? msg.receiver_id : msg.sender_id;
            const partner = profilesMap.get(partnerId);

            if (!conversationsMap.has(partnerId) && partner) {
                conversationsMap.set(partnerId, {
                    user: partner,
                    lastMessage: msg,
                    unreadCount: 0,
                });
            }

            // Count unread messages
            if (msg.receiver_id === user.id && !msg.read_at) {
                const conv = conversationsMap.get(partnerId);
                if (conv) conv.unreadCount++;
            }
        });

        const conversations = Array.from(conversationsMap.values());

        console.log('[API /messages/conversations] Found', conversations.length, 'conversations for user:', user.id);
        return NextResponse.json({ conversations }, { status: 200 });
    } catch (error) {
        console.error('Error in conversations API:', error);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}
