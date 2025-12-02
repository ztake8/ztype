import { createBrowserClient } from '@supabase/ssr';
import { createClient } from '@supabase/supabase-js';

import { config } from '@/config/env';

const supabaseUrl = config.supabase.url;
const supabaseAnonKey = config.supabase.anonKey;
const supabaseServiceKey = config.supabase.serviceRoleKey || '';

// Client for client-side usage (respects RLS and handles cookies)
export const supabase = createBrowserClient(
    supabaseUrl || 'https://placeholder.supabase.co',
    supabaseAnonKey || 'placeholder-key'
);

// Admin client for server-side usage (bypasses RLS) - USE WITH CAUTION
// Note: For server-side operations, prefer using the client from @/lib/supabase-server.ts
// This one is for specific edge cases or scripts where cookies aren't available/needed
export const supabaseAdmin = createClient(
    supabaseUrl || 'https://placeholder.supabase.co',
    supabaseServiceKey || supabaseAnonKey || 'placeholder-key'
);
