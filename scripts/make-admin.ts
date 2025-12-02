
import { createClient } from '@supabase/supabase-js';
import fs from 'fs';
import path from 'path';

// Read .env.local manually
const envPath = path.resolve(process.cwd(), '.env.local');
const envContent = fs.readFileSync(envPath, 'utf-8');
const env: Record<string, string> = {};

envContent.split('\n').forEach(line => {
    const match = line.match(/^([^=]+)=(.*)$/);
    if (match) {
        const key = match[1].trim();
        const value = match[2].trim().replace(/^["']|["']$/g, '');
        env[key] = value;
    }
});

const supabaseUrl = env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey = env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseKey) {
    console.error('Missing Supabase credentials in .env.local');
    process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

async function makeAdmin(email: string) {
    console.log(`Promoting ${email} to admin...`);

    // 1. Get user ID
    const { data: users, error: userError } = await supabase
        .from('profiles')
        .select('id')
        .eq('email', email)
        .single();

    if (userError || !users) {
        console.error('User not found:', userError?.message);
        return;
    }

    const userId = users.id;

    // 2. Update role
    const { error: updateError } = await supabase
        .from('profiles')
        .update({ role: 'admin' })
        .eq('id', userId);

    if (updateError) {
        console.error('Failed to update role:', updateError.message);
        // If column doesn't exist, this will fail.
        if (updateError.message.includes('column "role" of relation "profiles" does not exist')) {
            console.error('\nCRITICAL: The "role" column does not exist in the "profiles" table.');
            console.error('Please run the SQL in supabase/migrations/20251201_add_roles.sql in your Supabase Dashboard SQL Editor.');
        }
    } else {
        console.log(`Successfully promoted ${email} to admin!`);
    }
}

const email = process.argv[2];
if (!email) {
    console.log('Usage: npx ts-node scripts/make-admin.ts <email>');
    process.exit(1);
}

makeAdmin(email);
