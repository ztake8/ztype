# 🔐 Ztake-VaultX

**Maximum Protection Document Viewer** - A production-ready, fully secure document viewer with AES-256-GCM encryption, dynamic watermarking, and comprehensive anti-theft protection.

## 🎯 Features

### Core Security
- ✅ **AES-256-GCM Encryption** - Files encrypted server-side before storage
- ✅ **Dynamic Streaming** - No direct file URLs exposed to users
- ✅ **Live Watermarking** - Moving watermarks with user email, IP, and timestamp
- ✅ **Access Control** - User-based permissions with expiration and revocation
- ✅ **Complete Logging** - Every view tracked with user, IP, device, and timestamp

### Anti-Theft Protection
- 🚫 **No Download** - Files never exposed to client filesystem
- 🚫 **No Print** - Print dialog blocked (Ctrl+P, Cmd+P)
- 🚫 **No Copy** - Context menu and selection disabled
- 🚫 **No DevTools** - F12 and Ctrl+Shift+I blocked
- 🚫 **No Shortcuts** - Save shortcuts (Ctrl+S) disabled
- 🔒 **Blur on Focus Loss** - Content blurs when window loses focus
- 🔒 **Canvas Rendering** - PDF rendered to canvas, not native viewer

## 🛠️ Tech Stack

- **Frontend**: Next.js 15 (App Router), React, TailwindCSS
- **Backend**: Next.js API Routes (TypeScript)
- **Database**: Supabase (PostgreSQL + Auth)
- **Storage**: Supabase Storage (Private Bucket)
- **Encryption**: Node.js Crypto (AES-256-GCM)
- **PDF Rendering**: pdf.js
- **Icons**: Lucide React

## 📦 Installation

### 1. Clone & Install
```bash
cd ztake-vaultx
npm install
```

### 2. Supabase Setup

#### Create Project
1. Go to [supabase.com](https://supabase.com) and create a new project
2. Wait for project to be ready

#### Run SQL Schema
1. Go to **SQL Editor** in your Supabase dashboard
2. Copy the contents of `supabase/schema.sql`
3. Run the SQL to create tables and policies

#### Create Storage Bucket
1. Go to **Storage** in Supabase dashboard
2. Click **New Bucket**
3. Name: `secure_documents`
4. **Public**: OFF (Must be Private!)
5. Click **Create Bucket**

#### Get API Keys
1. Go to **Project Settings** → **API**
2. Copy:
   - **Project URL** (e.g., `https://xxx.supabase.co`)
   - **anon public** key
   - **service_role** secret key (⚠️ Keep this secret!)

### 3. Configure Environment

Create `.env.local` in the project root:

```bash
cp .env.local.example .env.local
```

Edit `.env.local`:

```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key-here
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key-here
SERVER_SECRET_KEY=your-random-32-char-secret-here
```

**Generate a secure `SERVER_SECRET_KEY`:**
```bash
openssl rand -hex 32
```

### 4. Run Development Server

```bash
npm run dev
```

Visit: `http://localhost:3000`

## 🚀 Usage

### First Time Setup
1. Open `http://localhost:3000/login`
2. Sign up with your email (Supabase Auth will handle it)
3. Check your email for confirmation link
4. Login after confirmation

### Upload Documents
1. Go to `/admin`
2. Enter document title (optional)
3. Select PDF or PPT file
4. Click **Upload & Encrypt**
5. Copy the document ID from the success message

### Share Securely
Share the viewer link with authorized users:
```
https://your-domain.com/viewer/{document-id}
```

### Grant Access (Optional)
To grant access to other users, you can:
1. Add entries to the `document_access` table in Supabase
2. Implement an admin interface (future enhancement)

Example SQL to grant access:
```sql
INSERT INTO document_access (document_id, user_email, user_id, granted_by, expires_at)
VALUES (
  'document-uuid-here',
  'user@example.com',
  'user-uuid-here',
  'your-admin-uuid',
  NOW() + INTERVAL '7 days'
);
```

### View Logs
Check `document_views_log` table in Supabase to see:
- Who viewed the document
- When they viewed it
- Their IP address
- Their device/browser

## 🔒 Security Features Deep Dive

### 1. Encryption Flow
```
Upload → AES-256-GCM Encryption → Encrypted Storage
                ↓
        Store encrypted key in DB
        (key is encrypted with SERVER_SECRET)
```

### 2. Streaming Flow
```
User Request → Auth Check → Access Check → Decrypt → Stream
                                          ↓
                                      Log View
```

### 3. Watermarking
- **Dynamic Position**: Moves every 5 seconds
- **Contains**: Email, IP, Timestamp, DRM notice
- **Position**: Overlay on canvas (cannot be removed)
- **Background**: Grid of "CONFIDENTIAL" text

### 4. Anti-Theft Techniques
- Event listeners block keyboard shortcuts
- `beforeprint` event prevented
- Context menu disabled
- Canvas overlay blocks drag-and-drop
- Window blur triggers content blur
- No native PDF viewer (canvas rendering only)

## 📁 Project Structure

```
ztake-vaultx/
├── src/
│   ├── app/
│   │   ├── admin/              # Admin dashboard
│   │   ├── login/              # Auth pages
│   │   ├── viewer/[id]/        # Secure viewer
│   │   └── api/
│   │       ├── admin/upload/   # Upload endpoint
│   │       └── document/[id]/stream/  # Stream endpoint
│   ├── components/
│   │   ├── AdminUpload.tsx     # Upload form
│   │   ├── LoginForm.tsx       # Login form
│   │   └── SecureViewer.tsx    # Main viewer component
│   ├── lib/
│   │   ├── supabase.ts         # Supabase client
│   │   ├── supabase-server.ts  # Server-side client
│   │   └── encryption.ts       # Encryption utilities
│   └── middleware.ts           # Auth middleware
├── supabase/
│   └── schema.sql              # Database schema
├── .env.local.example          # Environment template
└── README.md
```

## 🔐 Production Deployment

### Security Checklist
- [ ] Use HTTPS only
- [ ] Verify Supabase RLS policies are active
- [ ] Confirm `secure_documents` bucket is **Private**
- [ ] Use strong `SERVER_SECRET_KEY` (32+ chars)
- [ ] Never commit `.env.local` to git
- [ ] Enable Supabase Auth Email Confirmation
- [ ] Add rate limiting (optional)
- [ ] Configure CSP headers (optional)
- [ ] Monitor `document_views_log` regularly

### Deploy to Vercel
```bash
npm run build
vercel deploy
```

Add environment variables in Vercel dashboard:
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY`
- `SERVER_SECRET_KEY`

## 🧪 Testing

### Manual Testing Steps
1. **Upload**: Upload a PDF via `/admin`
2. **View**: Open viewer link
3. **Watermark**: Verify watermark is visible and moving
4. **Print**: Try Ctrl+P → Should be blocked
5. **Right-Click**: Try context menu → Should be blocked
6. **DevTools**: Try F12 → Should be blocked
7. **Access**: Revoke access and refresh → Should see "Access Denied"

## 🤝 Contributing

This is a production-ready template. Feel free to:
- Add document listing on admin page
- Implement access management UI
- Add document analytics dashboard
- Support more file types (PPTX conversion)
- Add download logs
- Implement screenshot detection (advanced)

## 📝 License

MIT License - Feel free to use in your projects.

## ⚠️ Limitations

- Cannot prevent external device screenshots (phone camera, etc.)
- Browser extensions may bypass some protections
- Advanced users can still capture via screen recording software
- Focus loss blur can be disabled by savvy users

**These are inherent web limitations. For maximum security, consider native applications or DRM solutions.**

## 🆘 Support

For issues or questions, check:
- Supabase documentation: https://supabase.com/docs
- pdf.js documentation: https://mozilla.github.io/pdf.js/
- Next.js documentation: https://nextjs.org/docs

---

**Built with maximum security in mind. 🔐**
