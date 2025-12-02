'use client';

import { useState } from 'react';
import { supabase } from '@/lib/supabase';
import { useRouter } from 'next/navigation';
import { Shield, Lock, Mail, Eye, EyeOff } from 'lucide-react';
import Image from 'next/image';

export default function AdminLoginForm() {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const router = useRouter();

    const handleLogin = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        setError(null);

        try {
            // 1. Sign in
            const { data: authData, error: authError } = await supabase.auth.signInWithPassword({
                email,
                password,
            });

            if (authError) throw authError;
            if (!authData.user) throw new Error('No user found');

            // 2. Check Role
            const { data: profile, error: profileError } = await supabase
                .from('profiles')
                .select('role')
                .eq('id', authData.user.id)
                .single();

            if (profileError) throw profileError;

            if (profile?.role !== 'admin') {
                await supabase.auth.signOut();
                throw new Error('Access denied: Admin privileges required');
            }

            // 3. Redirect
            router.push('/admin/dashboard');
            router.refresh();

        } catch (err: any) {
            console.error('Admin login error:', err);
            setError(err.message || 'Login failed');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="w-full max-w-md">
            <div className="relative bg-black/90 backdrop-blur-2xl border border-red-500/30 rounded-2xl p-8 shadow-2xl shadow-red-900/20">
                {/* Header */}
                <div className="text-center mb-8">
                    <div className="flex justify-center mb-6">
                        <Image
                            src="/ztype-logo-pro.svg"
                            alt="ZTYPE Admin"
                            width={80}
                            height={80}
                            className="drop-shadow-2xl"
                        />
                    </div>
                    <h1 className="text-3xl font-bold text-white tracking-[0.2em] mb-2">SUPER ADMIN</h1>
                    <p className="text-red-400 text-sm font-mono">RESTRICTED ACCESS ONLY</p>
                </div>

                <form onSubmit={handleLogin} className="space-y-6">
                    <div>
                        <label className="block text-xs font-mono text-red-400/80 mb-2 uppercase tracking-wider">Admin Email</label>
                        <div className="relative">
                            <Mail className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-500 w-5 h-5" />
                            <input
                                type="email"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                className="w-full pl-11 pr-4 py-3 bg-white/5 border border-white/10 rounded-xl text-white placeholder-gray-600 focus:outline-none focus:ring-2 focus:ring-red-500/50 transition-all font-mono"
                                placeholder="admin@ztake.com"
                                required
                            />
                        </div>
                    </div>

                    <div>
                        <label className="block text-xs font-mono text-red-400/80 mb-2 uppercase tracking-wider">Passcode</label>
                        <div className="relative">
                            <Lock className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-500 w-5 h-5" />
                            <input
                                type={showPassword ? 'text' : 'password'}
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                className="w-full pl-11 pr-12 py-3 bg-white/5 border border-white/10 rounded-xl text-white placeholder-gray-600 focus:outline-none focus:ring-2 focus:ring-red-500/50 transition-all font-mono"
                                placeholder="••••••••••••"
                                required
                            />
                            <button
                                type="button"
                                onClick={() => setShowPassword(!showPassword)}
                                className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-500 hover:text-white transition-colors"
                            >
                                {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                            </button>
                        </div>
                    </div>

                    {error && (
                        <div className="bg-red-950/50 border border-red-500/50 rounded-xl p-3 flex items-center gap-3">
                            <Shield className="w-5 h-5 text-red-500 shrink-0" />
                            <p className="text-red-200 text-xs font-mono">{error}</p>
                        </div>
                    )}

                    <button
                        type="submit"
                        disabled={loading}
                        className="w-full bg-gradient-to-r from-red-700 to-red-900 text-white py-3.5 px-4 rounded-xl font-bold tracking-wider hover:from-red-600 hover:to-red-800 disabled:opacity-50 transition-all shadow-lg hover:shadow-red-900/40 disabled:cursor-not-allowed uppercase font-mono"
                    >
                        {loading ? 'Authenticating...' : 'Access Dashboard'}
                    </button>
                </form>
            </div>
        </div>
    );
}
