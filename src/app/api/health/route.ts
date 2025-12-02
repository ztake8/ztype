import { createClient } from '@/lib/supabase-server';
import { NextResponse } from 'next/server';

export async function GET(request: Request) {
    try {
        const supabase = await createClient();
        const { data: { user } } = await supabase.auth.getUser();

        // Check if user is authenticated
        if (!user) {
            return NextResponse.json({
                status: 'error',
                message: 'Not authenticated',
                authenticated: false
            }, { status: 401 });
        }

        // Check if messages table exists
        const { data: messagesTest, error: messagesError } = await supabase
            .from('messages')
            .select('id')
            .limit(1);

        // Check if profiles table has username column
        const { data: profileTest, error: profileError } = await supabase
            .from('profiles')
            .select('id, username, email')
            .eq('id', user.id)
            .single();

        return NextResponse.json({
            status: 'ok',
            authenticated: true,
            user: {
                id: user.id,
                email: user.email,
                has_profile: !!profileTest,
                has_username: !!profileTest?.username
            },
            database: {
                messages_table_exists: !messagesError,
                messages_error: messagesError?.message || null,
                profile_table_ok: !profileError,
                profile_error: profileError?.message || null,
            },
            instructions: messagesError
                ? 'Messages table does not exist! Please run the database migrations in Supabase SQL Editor.'
                : 'Database is configured correctly!'
        }, { status: 200 });

    } catch (error: any) {
        return NextResponse.json({
            status: 'error',
            message: error.message || 'Unknown error',
            error: String(error)
        }, { status: 500 });
    }
}
