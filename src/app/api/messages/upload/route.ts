import { createClient } from '@/lib/supabase-server';
import { supabaseAdmin } from '@/lib/supabase';
import { NextResponse } from 'next/server';
import crypto from 'crypto';
import { encryptDocumentKey } from '@/lib/encryption';
import zlib from 'zlib';
import { promisify } from 'util';

const gzip = promisify(zlib.gzip);
const ENCRYPTION_KEY = process.env.SERVER_SECRET_KEY || process.env.ENCRYPTION_KEY || 'your-32-character-secret-key!!';
const MAX_FILE_SIZE = 1024 * 1024 * 1024; // 1GB in bytes

export async function POST(request: Request) {
    try {
        const supabase = await createClient();
        const { data: { user } } = await supabase.auth.getUser();

        if (!user) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const formData = await request.formData();
        const file = formData.get('file') as File;
        const receiver_id = formData.get('receiver_id') as string;

        console.log(`[Upload] File: ${file.name}, Receiver ID: ${receiver_id}`);

        if (!file) {
            return NextResponse.json({ error: 'No file provided' }, { status: 400 });
        }

        // Check file size limit (1GB)
        if (file.size > MAX_FILE_SIZE) {
            return NextResponse.json({
                error: 'File size exceeds 1GB limit',
                maxSize: '1GB',
                fileSize: `${(file.size / (1024 * 1024 * 1024)).toFixed(2)}GB`
            }, { status: 413 });
        }

        console.log(`[Upload] Processing file: ${file.name}, size: ${(file.size / (1024 * 1024)).toFixed(2)}MB`);

        // Read file as buffer
        const arrayBuffer = await file.arrayBuffer();
        let buffer = Buffer.from(arrayBuffer);

        // Compress file to save storage space (especially for large files)
        console.log(`[Upload] Compressing file...`);
        const compressedBuffer = await gzip(buffer);
        const compressionRatio = ((1 - (compressedBuffer.length / buffer.length)) * 100).toFixed(2);
        console.log(`[Upload] Compression: ${(buffer.length / (1024 * 1024)).toFixed(2)}MB → ${(compressedBuffer.length / (1024 * 1024)).toFixed(2)}MB (${compressionRatio}% reduction)`);

        // Encrypt file
        const key = crypto.randomBytes(32);
        const iv = crypto.randomBytes(16);
        const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
        const encrypted = Buffer.concat([cipher.update(compressedBuffer), cipher.final()]);
        const authTag = cipher.getAuthTag();

        // Combine IV + authTag + encrypted data for storage
        const encryptedFile = Buffer.concat([iv, authTag, encrypted]);

        console.log(`[Upload] Final encrypted size: ${(encryptedFile.length / (1024 * 1024)).toFixed(2)}MB`);

        // Upload to Supabase Storage
        const fileName = `${user.id}/${Date.now()}-${file.name}`;
        const { data: uploadData, error: uploadError } = await supabaseAdmin.storage
            .from('secure_documents')
            .upload(fileName, encryptedFile, {
                contentType: 'application/octet-stream',
            });

        if (uploadError) {
            console.error('[Upload] Storage error:', uploadError);
            return NextResponse.json({ error: 'Failed to upload file' }, { status: 500 });
        }

        // Determine file type
        const fileType = file.type.startsWith('image/') ? 'image' : 'file';

        // Encrypt the document key for secure storage
        const encryptedDocKey = encryptDocumentKey(key.toString('hex'));

        // Create document record first
        const { data: document, error: docError } = await supabase
            .from('documents')
            .insert({
                title: file.name,
                storage_path: fileName,
                encrypted_key: encryptedDocKey, // Store encrypted document key
                iv: iv.toString('hex'), // Store IV for reference
                owner_id: user.id,
                sender_id: user.id,
                receiver_id,
                shared_in_chat: true,
            })
            .select()
            .single();

        if (docError) {
            console.error('[Upload] Document creation error:', docError);
            return NextResponse.json({ error: 'Failed to create document record' }, { status: 500 });
        }

        // Create message with file reference
        const { data: message, error: messageError } = await supabase
            .from('messages')
            .insert({
                sender_id: user.id,
                receiver_id,
                type: fileType,
                content: file.name,
                encrypted_file_path: fileName,
            })
            .select()
            .single();

        if (messageError) {
            console.error('[Upload] Message error:', messageError);
            return NextResponse.json({ error: 'Failed to create message' }, { status: 500 });
        }

        // Update document with message_id
        await supabase
            .from('documents')
            .update({ message_id: message.id })
            .eq('id', document.id);

        // Grant access to receiver
        await supabase.from('document_access').insert({
            document_id: document.id,
            user_id: receiver_id,
            granted_by: user.id,
        });

        console.log(`[Upload] Success! Document ID: ${document.id}, Message ID: ${message.id}`);

        return NextResponse.json({
            message: {
                ...message,
                document_id: document.id, // Include for client-side display
            },
            document
        }, { status: 200 });
    } catch (error) {
        console.error('[Upload] Error:', error);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}
