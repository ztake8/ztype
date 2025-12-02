
import fs from 'fs';
import path from 'path';
import postgres from 'postgres';

// 1. Read .env.local to find DATABASE_URL
const envPath = path.resolve(process.cwd(), '.env.local');
let databaseUrl = process.env.DATABASE_URL;

if (fs.existsSync(envPath)) {
    const envContent = fs.readFileSync(envPath, 'utf-8');
    const match = envContent.match(/^DATABASE_URL=(.*)$/m);
    if (match) {
        databaseUrl = match[1].trim().replace(/^["']|["']$/g, '');
    }
}

if (!databaseUrl) {
    console.error('DATABASE_URL not found in .env.local or environment');
    process.exit(1);
}

// 2. Read the migration file
const migrationPath = path.resolve(process.cwd(), 'supabase/migrations/20251201_fix_recursion.sql');
if (!fs.existsSync(migrationPath)) {
    console.error('Migration file not found:', migrationPath);
    process.exit(1);
}

const sqlContent = fs.readFileSync(migrationPath, 'utf-8');

// 3. Connect and Execute
async function applyMigration() {
    console.log('Connecting to database...');
    const sql = postgres(databaseUrl!, { ssl: 'require' });

    try {
        console.log('Applying migration...');
        // Split by semicolon to run statements individually if needed, 
        // but postgres.js might handle the block. 
        // Let's try running it as a single block first.
        await sql.unsafe(sqlContent);
        console.log('Migration applied successfully!');
    } catch (error) {
        console.error('Migration failed:', error);
    } finally {
        await sql.end();
    }
}

applyMigration();
