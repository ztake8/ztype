import React from 'react';
import { createClient } from '@/lib/supabase-server';
import { redirect } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import { MessageSquare, LogOut, Shield } from 'lucide-react';
import ConversationList from '@/components/chat/ConversationList';
import MessagingInterface from '@/components/chat/MessagingInterface';
import SignOutButton from '@/components/auth/SignOutButton';

export default async function Home() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  // ------------------------------------------------------------------
  // LOGGED IN VIEW (Messaging App)
  // ------------------------------------------------------------------
  if (user) {
    // Check if super admin
    const adminEmail = process.env.ADMIN_EMAIL;
    const isSuperAdmin = adminEmail && user.email === adminEmail;

    // Get profile
    const { data: profile } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', user.id)
      .single();

    // ...

    return (
      <div className="min-h-screen">
        {/* Header */}
        <div className="glass-panel border-x-0 border-t-0 rounded-none sticky top-0 z-50">
          <div className="max-w-[1800px] mx-auto px-4 sm:px-6 lg:px-8 py-4 flex justify-between items-center">
            <div className="flex items-center gap-4">
              <h1 className="text-xl font-bold text-white tracking-[0.3em]">ZTYPE</h1>
              <span className="text-sm text-gray-400">@{profile?.username || user.email?.split('@')[0] || 'user'}</span>
            </div>
            <div className="flex items-center gap-3">
              {isSuperAdmin && (
                <Link
                  href="/admin"
                  className="px-3 py-1.5 bg-white/5 border border-white/10 text-white text-sm rounded-lg hover:bg-white/10 transition-colors"
                >
                  Admin
                </Link>
              )}
              <SignOutButton />
            </div>
          </div>
        </div>

        {/* Main Chat Interface */}
        <div className="max-w-[1800px] mx-auto h-[calc(100vh-80px)]">
          <React.Suspense fallback={<div className="flex items-center justify-center h-full"><div className="w-8 h-8 border-2 border-white/30 border-t-white rounded-full animate-spin" /></div>}>
            <MessagingInterface currentUserId={user.id} />
          </React.Suspense>
        </div>
      </div>
    );
  }

  // ------------------------------------------------------------------
  // LANDING PAGE VIEW (Logged Out)
  // ------------------------------------------------------------------
  return (
    <div className="min-h-screen flex flex-col items-center justify-center text-white p-4 relative overflow-hidden">
      {/* Ambient Background Effects */}
      <div className="absolute top-[-20%] left-[-10%] w-[50%] h-[50%] bg-blue-900/20 rounded-full blur-[120px] animate-pulse" />
      <div className="absolute bottom-[-20%] right-[-10%] w-[50%] h-[50%] bg-purple-900/20 rounded-full blur-[120px] animate-pulse" style={{ animationDelay: '2s' }} />

      <div className="text-center max-w-3xl glass-panel relative z-10 p-12 md:p-16 animate-slide-in">
        <div className="flex justify-center mb-10">
          <div className="w-24 h-24 bg-gradient-to-br from-blue-500 to-purple-600 rounded-3xl flex items-center justify-center shadow-2xl shadow-blue-900/50">
            <MessageSquare className="w-12 h-12 text-white" />
          </div>
        </div>

        <h1 className="text-5xl md:text-7xl font-bold mb-6 tracking-tight text-gradient">
          ZTYPE
        </h1>
        <p className="text-xl md:text-2xl text-gray-400 mb-12 font-light leading-relaxed">
          The world's most secure messaging platform.<br />
          <span className="text-blue-400 font-normal">Zero Trust. Zero Compromise.</span>
        </p>

        <div className="flex flex-col sm:flex-row gap-6 justify-center items-center">
          <Link
            href="/login"
            className="px-10 py-4 bg-[#0071e3] hover:bg-[#0077ed] text-white rounded-full font-medium text-lg transition-all shadow-lg shadow-blue-900/30 hover:scale-105 active:scale-95"
          >
            Get Started
          </Link>
          <Link
            href="/about"
            className="px-10 py-4 glass-button rounded-full font-medium text-lg hover:bg-white/10"
          >
            Learn More
          </Link>
        </div>

        <div className="mt-16 grid grid-cols-3 gap-8 border-t border-white/10 pt-8">
          <div className="text-center">
            <Shield className="w-6 h-6 text-green-400 mx-auto mb-2" />
            <p className="text-xs text-gray-500 uppercase tracking-wider">E2E Encrypted</p>
          </div>
          <div className="text-center">
            <div className="w-6 h-6 mx-auto mb-2 flex items-center justify-center">
              <span className="text-xl">⚡</span>
            </div>
            <p className="text-xs text-gray-500 uppercase tracking-wider">Real-time</p>
          </div>
          <div className="text-center">
            <div className="w-6 h-6 mx-auto mb-2 flex items-center justify-center">
              <span className="text-xl">🔒</span>
            </div>
            <p className="text-xs text-gray-500 uppercase tracking-wider">No Logs</p>
          </div>
        </div>
      </div>

      <footer className="absolute bottom-8 text-gray-500 text-xs font-medium tracking-wide">
        &copy; {new Date().getFullYear()} ZTYPE INC. DESIGNED IN CALIFORNIA.
      </footer>
    </div>
  );
}
