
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

async function createAdminUser() {
    const email = 'admin@ztype.in';
    const password = 'Ztake@7218';
    const fullName = 'Super Admin';
    const username = 'admin';

    console.log(`Creating admin user: ${email}...`);

    // 1. Create User in Auth
    const { data: authData, error: authError } = await supabase.auth.admin.createUser({
        email,
        password,
        email_confirm: true,
        user_metadata: {
            full_name: fullName,
            username: username,
        }
    });

    let userId;

    if (authError) {
        // If user already exists, try to fetch them
        if (authError.message.includes('already been registered')) {
            console.log('User already exists. Fetching ID...');
            // We can't easily "fetch" by email with admin API without listing, 
            // but we can try to just update the profile if we assume they exist.
            // Alternatively, list users to find the ID.
            const { data: users, error: listError } = await supabase.auth.admin.listUsers();
            if (listError) {
                console.error('Failed to list users:', listError);
                return;
            }
            const existingUser = users.users.find(u => u.email === email);
            if (!existingUser) {
                console.error('Could not find existing user ID.');
                return;
            }
            userId = existingUser.id;
            console.log(`Found existing user ID: ${userId}`);
        } else {
            console.error('Failed to create user:', authError.message);
            return;
        }
    } else {
        userId = authData.user.id;
        console.log(`User created successfully! ID: ${userId}`);
    }

    // 2. Ensure Profile Exists (if auto-trigger didn't catch it or if we need to force it)
    // We'll try to insert/upsert the profile just in case.
    const { error: profileError } = await supabase
        .from('profiles')
        .upsert({
            id: userId,
            email,
            full_name: fullName,
            username: username,
            role: 'admin', // Set role directly here
            updated_at: new Date().toISOString(),
        });

    if (profileError) {
        console.error('Failed to update profile:', profileError.message);
        if (profileError.message.includes('column "role" of relation "profiles" does not exist')) {
            console.error('\nCRITICAL: The "role" column does not exist in the "profiles" table.');
            console.error('Please run the SQL in supabase/migrations/20251201_add_roles.sql in your Supabase Dashboard SQL Editor.');
        }
    } else {
        console.log(`Successfully assigned ADMIN role to ${email}`);
    }
}

createAdminUser();
