# ZTYPE - Vercel Deployment Instructions

## ✅ Pre-Deployment Checklist

Your project is ready to deploy! All fixes applied:
- ✅ Call logs working via RPC function
- ✅ Mobile error handling added
- ✅ File upload error logging improved
- ✅ Build passing

---

## 🚀 Quick Deploy to Vercel

### Option 1: Vercel CLI (Recommended)

```bash
# 1. Install Vercel CLI
npm install -g vercel

# 2. Navigate to project
cd /Users/karthik/Downloads/ztake-vaultx

# 3. Login to Vercel
vercel login

# 4. Deploy
vercel
```

### Option 2: GitHub + Vercel Dashboard

1. Push code to GitHub
2. Go to https://vercel.com
3. Click "New Project"
4. Import your GitHub repo
5. Add environment variables (see below)
6. Click "Deploy"

---

## 🔐 Required Environment Variables

Add these in Vercel Dashboard → Settings → Environment Variables:

```env
NEXT_PUBLIC_SUPABASE_URL=your_supabase_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_service_role_key
ADMIN_EMAIL=your_admin_email
SERVER_SECRET=your_32_character_secret
NEXT_PUBLIC_APP_URL=https://your-app.vercel.app
```

**Important:** 
- Don't upload `.env.local` to Vercel
- Set environment variables in Vercel Dashboard instead
- Update `NEXT_PUBLIC_APP_URL` after first deployment

---

## 📋 Post-Deployment Steps

### 1. Apply Database Migration

Once deployed, visit:
```
https://your-app.vercel.app/admin/db-setup
```

Click "Apply Migration" to set up:
- Call info column
- RLS policies
- RPC function for call logs

### 2. Test on Mobile

Your app will now have HTTPS! Test:
- Open `https://your-app.vercel.app` on iPhone/Android
- Camera/microphone will now work
- Make a test call
- Verify call logs appear

### 3. Verify Features

- [ ] Login works
- [ ] Messages send/receive
- [ ] File uploads work
- [ ] Camera capture works
- [ ] Audio calls work
- [ ] Video calls work
- [ ] Call logs appear in chat
- [ ] Real-time updates work

---

## 🐛 Troubleshooting

### Build Fails

Check build logs for specific errors. Common issues:
- Missing environment variables
- TypeScript errors (run `npm run build` locally first)

### Call Logs Not Appearing

1. Visit `/admin/db-setup` and apply migration
2. Check browser console for `[logCall]` messages
3. Refresh page after making a call

### Calls Don't Work

- Verify HTTPS is working (check URL has lock icon)
- Check browser console for permission errors
- Ensure Supabase Realtime is enabled

---

## 📱 Convert to Mobile App (Optional)

See `mobile_deployment_guide.md` for:
- Capacitor setup for iOS/Android
- App Store submission
- Play Store submission

---

## 🎉 You're Done!

Your secure messaging app is now live with:
- ✅ End-to-end encrypted messages
- ✅ Audio/Video calls
- ✅ File sharing
- ✅ Real-time updates
- ✅ Call history
- ✅ Professional UI

**Need help?** Check console logs and database migration status.
