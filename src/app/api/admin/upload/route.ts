import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase-server';
import { supabaseAdmin } from '@/lib/supabase';
import { encryptFile, encryptDocumentKey } from '@/lib/encryption';

export async function POST(req: NextRequest) {
    try {
        const supabase = await createClient();

        // 1. Check Auth
        const { data: { user }, error: authError } = await supabase.auth.getUser();
        if (authError || !user) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        // Check if user is admin
        const adminEmail = process.env.ADMIN_EMAIL;
        let isAdmin = false;

        if (adminEmail && user.email === adminEmail) {
            isAdmin = true;
        } else {
            const { data: ownedDocs } = await supabase
                .from('documents')
                .select('id')
                .eq('owner_id', user.id)
                .limit(1);
            isAdmin = !!(ownedDocs && ownedDocs.length > 0);
        }

        if (!isAdmin) {
            return NextResponse.json({ error: 'Forbidden: Admin access required' }, { status: 403 });
        }

        // 2. Parse Form Data
        const formData = await req.formData();
        const file = formData.get('file') as File;
        const title = formData.get('title') as string || file.name;

        if (!file) {
            return NextResponse.json({ error: 'No file provided' }, { status: 400 });
        }

        // 3. Encrypt File
        const arrayBuffer = await file.arrayBuffer();
        const buffer = Buffer.from(arrayBuffer);
        const { encryptedBuffer, key, iv } = encryptFile(buffer);

        // 4. Upload to Supabase Storage (using Admin client to bypass RLS if needed, or ensure bucket is private)
        // We use a random path to avoid guessing
        const storagePath = `${user.id}/${Date.now()}_${crypto.randomUUID()}.enc`;

        const { error: uploadError } = await supabaseAdmin.storage
            .from('secure_documents')
            .upload(storagePath, encryptedBuffer, {
                contentType: 'application/octet-stream',
                upsert: false
            });

        if (uploadError) {
            console.error('Upload Error:', uploadError);
            return NextResponse.json({ error: 'Storage upload failed' }, { status: 500 });
        }

        // 5. Encrypt the Document Key
        const encryptedKey = encryptDocumentKey(key);

        // 6. Save Metadata to DB
        const { data: doc, error: dbError } = await supabaseAdmin
            .from('documents')
            .insert({
                title,
                storage_path: storagePath,
                encrypted_key: encryptedKey,
                iv,
                owner_id: user.id
            })
            .select()
            .single();

        if (dbError) {
            console.error('DB Error:', dbError);
            // Cleanup storage if DB fails? (Optional but good practice)
            await supabaseAdmin.storage.from('secure_documents').remove([storagePath]);
            return NextResponse.json({ error: 'Database insert failed' }, { status: 500 });
        }

        return NextResponse.json({ success: true, document: doc });

    } catch (error) {
        console.error('Unexpected Error:', error);
        return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
    }
}
