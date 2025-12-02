
import { createClient } from '@supabase/supabase-js';
import fs from 'fs';
import path from 'path';

// Read .env.local manually since we can't rely on dotenv being installed/configured
const envPath = path.resolve(process.cwd(), '.env.local');
const envContent = fs.readFileSync(envPath, 'utf-8');
const env: Record<string, string> = {};

envContent.split('\n').forEach(line => {
    const match = line.match(/^([^=]+)=(.*)$/);
    if (match) {
        const key = match[1].trim();
        const value = match[2].trim().replace(/^["']|["']$/g, ''); // Remove quotes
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

async function checkDocuments() {
    const { data: documents, error } = await supabase
        .from('documents')
        .select('id, title, owner_id, sender_id, receiver_id, created_at')
        .order('created_at', { ascending: false })
        .limit(5);

    if (error) {
        console.error('Error fetching documents:', error);
        return;
    }

    console.log('Latest 5 documents:');
    documents.forEach(doc => {
        console.log(`ID: ${doc.id}`);
        console.log(`Title: ${doc.title}`);
        console.log(`Owner: ${doc.owner_id}`);
        console.log(`Sender: ${doc.sender_id}`);
        console.log(`Receiver: ${doc.receiver_id}`);
        console.log('---');
    });
}

checkDocuments();
