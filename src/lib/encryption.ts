import crypto from 'crypto';

const ALGORITHM = 'aes-256-gcm';

// Master key for encrypting document keys (must be 32 bytes hex string or similar)
// In production, this should be a long random string in env vars.
// For now, we'll derive it or expect it to be provided.
const SERVER_SECRET = process.env.SERVER_SECRET_KEY || 'default-insecure-secret-key-change-me-now-123';

// Ensure key is 32 bytes
const getMasterKey = () => {
    return crypto.createHash('sha256').update(SERVER_SECRET).digest();
};

export interface EncryptedFile {
    encryptedBuffer: Buffer;
    key: string; // Hex
    iv: string; // Hex
    authTag: string; // Hex
}

/**
 * Encrypts a file buffer with a generated random key.
 */
export const encryptFile = (buffer: Buffer): EncryptedFile => {
    const key = crypto.randomBytes(32);
    const iv = crypto.randomBytes(16);
    const cipher = crypto.createCipheriv(ALGORITHM, key, iv);

    const encrypted = Buffer.concat([cipher.update(buffer), cipher.final()]);
    const authTag = cipher.getAuthTag();

    return {
        encryptedBuffer: encrypted,
        key: key.toString('hex'),
        iv: iv.toString('hex'),
        authTag: authTag.toString('hex'),
    };
};

/**
 * Decrypts a file buffer using the provided key and IV.
 */
export const decryptFile = (
    encryptedBuffer: Buffer,
    keyHex: string,
    ivHex: string,
    authTagHex?: string
): Buffer => {
    const key = Buffer.from(keyHex, 'hex');
    const iv = Buffer.from(ivHex, 'hex');
    const decipher = crypto.createDecipheriv(ALGORITHM, key, iv);

    if (authTagHex) {
        decipher.setAuthTag(Buffer.from(authTagHex, 'hex'));
    }

    return Buffer.concat([decipher.update(encryptedBuffer), decipher.final()]);
};

/**
 * Encrypts the document key using the server master key.
 * This allows us to store the document key in the DB securely.
 */
export const encryptDocumentKey = (documentKeyHex: string): string => {
    const masterKey = getMasterKey();
    const iv = crypto.randomBytes(16);
    const cipher = crypto.createCipheriv(ALGORITHM, masterKey, iv);

    const encrypted = Buffer.concat([
        cipher.update(Buffer.from(documentKeyHex, 'hex')),
        cipher.final()
    ]);
    const authTag = cipher.getAuthTag();

    // Return format: iv:authTag:encryptedKey
    return `${iv.toString('hex')}:${authTag.toString('hex')}:${encrypted.toString('hex')}`;
};

/**
 * Decrypts the document key using the server master key.
 */
export const decryptDocumentKey = (encryptedString: string): string => {
    const parts = encryptedString.split(':');
    if (parts.length !== 3) {
        throw new Error('Invalid encrypted key format');
    }

    const [ivHex, authTagHex, encryptedKeyHex] = parts;
    const masterKey = getMasterKey();
    const iv = Buffer.from(ivHex, 'hex');
    const authTag = Buffer.from(authTagHex, 'hex');

    const decipher = crypto.createDecipheriv(ALGORITHM, masterKey, iv);
    decipher.setAuthTag(authTag);

    const decrypted = Buffer.concat([
        decipher.update(Buffer.from(encryptedKeyHex, 'hex')),
        decipher.final()
    ]);

    return decrypted.toString('hex');
};

/**
 * Encrypts a text string using the server master key.
 * Format: iv:authTag:encryptedString
 */
export const encryptText = (text: string): string => {
    const masterKey = getMasterKey();
    const iv = crypto.randomBytes(16);
    const cipher = crypto.createCipheriv(ALGORITHM, masterKey, iv);

    const encrypted = Buffer.concat([
        cipher.update(Buffer.from(text, 'utf8')),
        cipher.final()
    ]);
    const authTag = cipher.getAuthTag();

    return `${iv.toString('hex')}:${authTag.toString('hex')}:${encrypted.toString('hex')}`;
};

/**
 * Decrypts a text string using the server master key.
 */
export const decryptText = (encryptedString: string): string => {
    try {
        const parts = encryptedString.split(':');
        if (parts.length !== 3) {
            // Assume it's plain text if format doesn't match (backward compatibility)
            return encryptedString;
        }

        const [ivHex, authTagHex, encryptedKeyHex] = parts;
        const masterKey = getMasterKey();
        const iv = Buffer.from(ivHex, 'hex');
        const authTag = Buffer.from(authTagHex, 'hex');

        const decipher = crypto.createDecipheriv(ALGORITHM, masterKey, iv);
        decipher.setAuthTag(authTag);

        const decrypted = Buffer.concat([
            decipher.update(Buffer.from(encryptedKeyHex, 'hex')),
            decipher.final()
        ]);

        return decrypted.toString('utf8');
    } catch (error) {
        console.error('Decryption failed:', error);
        return 'Error: Could not decrypt message';
    }
};
