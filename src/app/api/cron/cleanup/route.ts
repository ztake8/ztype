import { createClient } from '@/lib/supabase-server';
import { NextResponse } from 'next/server';

export async function POST(request: Request) {
    try {
        const supabase = await createClient();
        const { data: { user } } = await supabase.auth.getUser();

        // Check if admin or has secret (for external cron services)
        const authHeader = request.headers.get('authorization');
        const isCron = process.env.CRON_SECRET && authHeader === `Bearer ${process.env.CRON_SECRET}`;
        const isAdmin = user?.email === process.env.ADMIN_EMAIL;

        if (!isCron && !isAdmin) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        // Call the database function
        const { data, error } = await supabase.rpc('delete_inactive_conversations');

        if (error) {
            console.error('Cleanup error:', error);
            return NextResponse.json({ error: error.message }, { status: 500 });
        }

        return NextResponse.json({ result: data }, { status: 200 });
    } catch (error) {
        console.error('Internal cleanup error:', error);
        return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
    }
}
