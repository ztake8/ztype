import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';
import { createClient } from '@/lib/supabase-server';
import { config } from '@/config/env';

export async function GET(request: Request) {
    try {
        // Check if user is admin
        const supabase = await createClient();
        const { data: { user } } = await supabase.auth.getUser();

        if (!user || user.email !== config.admin.email) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });
        }

        // Check if call_info column exists
        const { data: columns, error: columnsError } = await supabaseAdmin
            .from('messages')
            .select('call_info')
            .limit(1);

        const hasCallInfoColumn = !columnsError;

        // Check RLS policies
        const { data: policies, error: policiesError } = await supabaseAdmin.rpc('get_policies', {
            table_name: 'messages'
        });

        return NextResponse.json({
            hasCallInfoColumn,
            columnsError: columnsError?.message || null,
            policies: policies || [],
            policiesError: policiesError?.message || null,
        });

    } catch (error: any) {
        console.error('Check DB error:', error);
        return NextResponse.json({
            error: 'Internal server error',
            details: error.message
        }, { status: 500 });
    }
}
