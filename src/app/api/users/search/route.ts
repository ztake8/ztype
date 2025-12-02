import { createClient } from '@/lib/supabase-server';
import { NextResponse } from 'next/server';

export async function GET(request: Request) {
    try {
        const supabase = await createClient();
        const { data: { user } } = await supabase.auth.getUser();

        if (!user) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const { searchParams } = new URL(request.url);
        const query = searchParams.get('q');

        if (!query || query.length < 2) {
            return NextResponse.json({ users: [] }, { status: 200 });
        }

        // Search users by username or email
        const { data: users, error } = await supabase
            .from('profiles')
            .select('id, email, username, avatar_url, full_name, status, last_seen')
            .or(`username.ilike.%${query}%,email.ilike.%${query}%`)
            .neq('id', user.id)
            .limit(10);

        if (error) {
            console.error('Error searching users:', error);
            return NextResponse.json({ error: 'Failed to search users' }, { status: 500 });
        }

        return NextResponse.json({ users }, { status: 200 });
    } catch (error) {
        console.error('Error in search users API:', error);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}
