import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase-server';
import { supabaseAdmin } from '@/lib/supabase';
import { decryptFile, decryptDocumentKey } from '@/lib/encryption';

export async function GET(
    req: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const { id } = await params;
        const supabase = await createClient();

        // 1. Check Auth
        const { data: { user }, error: authError } = await supabase.auth.getUser();
        if (authError || !user) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        // 2. Fetch Document Metadata
        const { data: doc, error: docError } = await supabaseAdmin
            .from('documents')
            .select('*')
            .eq('id', id)
            .single();

        if (docError || !doc) {
            return NextResponse.json({ error: 'Document not found' }, { status: 404 });
        }

        // 3. Check Access - Allow owner, sender, receiver, or explicit access grant
        let hasAccess = false;

        // Check if user is owner, sender, or receiver
        console.log(`[Stream] Checking access for User: ${user.id}`);
        console.log(`[Stream] Doc Owner: ${doc.owner_id}, Sender: ${doc.sender_id}, Receiver: ${doc.receiver_id}`);

        if (doc.owner_id === user.id || doc.sender_id === user.id || doc.receiver_id === user.id) {
            hasAccess = true;
            console.log(`[Stream] Access granted: user is ${doc.owner_id === user.id ? 'owner' : doc.sender_id === user.id ? 'sender' : 'receiver'}`);
        } else {
            // Check document_access table for explicit grants
            const { data: access } = await supabaseAdmin
                .from('document_access')
                .select('*')
                .eq('document_id', id)
                .eq('user_id', user.id)
                .eq('revoked', false)
                .maybeSingle();

            if (access) {
                // Check expiry
                if (!access.expires_at || new Date(access.expires_at) > new Date()) {
                    hasAccess = true;
                    console.log('[Stream] Access granted via document_access table');
                }
            }
        }

        if (!hasAccess) {
            console.error(`[Stream] Access denied for user ${user.id} to document ${id}`);
            return NextResponse.json({ error: 'Access denied' }, { status: 403 });
        }

        // 4. Log View (Async, don't await to speed up response)
        supabaseAdmin.from('document_views_log').insert({
            document_id: id,
            user_id: user.id,
            ip_address: req.headers.get('x-forwarded-for') || 'unknown',
            user_agent: req.headers.get('user-agent') || 'unknown'
        }).then(({ error }) => {
            if (error) console.error('Log Error:', error);
        });

        // 5. Fetch Encrypted File
        const { data: fileData, error: downloadError } = await supabaseAdmin.storage
            .from('secure_documents')
            .download(doc.storage_path);

        if (downloadError || !fileData) {
            console.error('Download Error:', downloadError);
            return NextResponse.json({ error: 'File retrieval failed' }, { status: 500 });
        }

        // 6. Decrypt
        const encryptedBuffer = Buffer.from(await fileData.arrayBuffer());

        // Extract IV (first 16 bytes) and authTag (next 16 bytes) from encrypted file
        const ivFromFile = encryptedBuffer.subarray(0, 16);
        const authTagFromFile = encryptedBuffer.subarray(16, 32);
        const actualEncryptedData = encryptedBuffer.subarray(32);

        // Decrypt the document key
        const documentKey = decryptDocumentKey(doc.encrypted_key);

        // Decrypt the file
        const decryptedCompressedBuffer = decryptFile(
            actualEncryptedData,
            documentKey,
            ivFromFile.toString('hex'),
            authTagFromFile.toString('hex')
        );

        // 7. Decompress (files are gzip compressed before encryption)
        const zlib = await import('zlib');
        const { promisify } = await import('util');
        const gunzip = promisify(zlib.gunzip);

        let decryptedBuffer: Buffer;
        try {
            decryptedBuffer = await gunzip(decryptedCompressedBuffer);
            console.log(`[Stream] Decompressed file: ${doc.title}`);
        } catch (decompressError) {
            // If decompression fails, file might not be compressed (old format)
            console.log(`[Stream] File not compressed, using as-is: ${doc.title}`);
            decryptedBuffer = decryptedCompressedBuffer;
        }

        // Determine Mime Type
        const ext = doc.title.split('.').pop()?.toLowerCase();
        let contentType = 'application/octet-stream';
        if (ext === 'pdf') contentType = 'application/pdf';
        else if (['jpg', 'jpeg'].includes(ext || '')) contentType = 'image/jpeg';
        else if (ext === 'png') contentType = 'image/png';
        else if (ext === 'gif') contentType = 'image/gif';
        else if (ext === 'webp') contentType = 'image/webp';
        else if (ext === 'txt') contentType = 'text/plain';
        else if (ext === 'csv') contentType = 'text/csv';

        const range = req.headers.get('range');
        const fileSize = decryptedBuffer.length;

        if (range) {
            const parts = range.replace(/bytes=/, "").split("-");
            const start = parseInt(parts[0], 10);
            const end = parts[1] ? parseInt(parts[1], 10) : fileSize - 1;
            const chunksize = (end - start) + 1;
            const fileChunk = decryptedBuffer.subarray(start, end + 1);

            return new NextResponse(Uint8Array.from(fileChunk), {
                status: 206,
                headers: {
                    'Content-Range': `bytes ${start}-${end}/${fileSize}`,
                    'Accept-Ranges': 'bytes',
                    'Content-Length': chunksize.toString(),
                    'Content-Type': contentType,
                    'Cache-Control': 'no-store, no-cache, must-revalidate, proxy-revalidate',
                    'Pragma': 'no-cache',
                    'Expires': '0',
                    'X-Content-Type-Options': 'nosniff',
                    'Content-Disposition': 'inline',
                },
            });
        } else {
            return new NextResponse(Uint8Array.from(decryptedBuffer), {
                status: 200,
                headers: {
                    'Content-Length': fileSize.toString(),
                    'Content-Type': contentType,
                    'Cache-Control': 'no-store, no-cache, must-revalidate, proxy-revalidate',
                    'Pragma': 'no-cache',
                    'Expires': '0',
                    'X-Content-Type-Options': 'nosniff',
                    'Content-Disposition': 'inline',
                },
            });
        }

    } catch (error) {
        console.error('Stream Error:', error);
        return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
    }
}
