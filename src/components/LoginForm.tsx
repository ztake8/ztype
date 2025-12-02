'use client';

import { useState } from 'react';
import { supabase } from '@/lib/supabase';
import { useRouter } from 'next/navigation';
import { Lock, Mail, User, Eye, EyeOff } from 'lucide-react';
import { toast } from 'sonner';
import Image from 'next/image';

export default function LoginForm() {
    const [mode, setMode] = useState<'signin' | 'signup'>('signin');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [fullName, setFullName] = useState('');
    const [username, setUsername] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [message, setMessage] = useState<string | null>(null);
    const router = useRouter();

    const handleSignIn = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        setError(null);

        try {
            const { error } = await supabase.auth.signInWithPassword({ email, password });
            if (error) {
                setError(error.message);
                toast.error(error.message);
            } else {
                toast.success('Signed in successfully');
                router.push('/');
                router.refresh();
            }
        } catch (err) {
            setError('An unexpected error occurred');
            toast.error('An unexpected error occurred');
        } finally {
            setLoading(false);
        }
    };

    const handleSignUp = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        setError(null);
        setMessage(null);

        if (!username || username.length < 3) {
            setError('Username must be at least 3 characters');
            return;
        }
        if (!/^[a-zA-Z0-9_]+$/.test(username)) {
            setError('Username can only contain letters, numbers, and underscores');
            return;
        }

        try {
            const { data, error } = await supabase.auth.signUp({
                email,
                password,
                options: {
                    data: {
                        full_name: fullName,
                        username: username.toLowerCase(),
                    },
                },
            });

            if (error) {
                setError(error.message);
                toast.error(error.message);
            } else if (data.user) {
                const { error: profileError } = await supabase
                    .from('profiles')
                    .insert({
                        id: data.user.id,
                        email: data.user.email,
                        full_name: fullName,
                        username: username.toLowerCase(),
                    });

                if (profileError) {
                    setError('Username already taken');
                    toast.error('Username already taken');
                } else {
                    toast.success('Account created successfully! Redirecting...');
                    setTimeout(() => router.push('/'), 1500);
                }
            }
        } catch (err) {
            setError('An unexpected error occurred');
            toast.error('An unexpected error occurred');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="relative w-full max-w-md">
            {/* Animated background glow */}
            <div className="absolute -inset-1 bg-gradient-to-r from-gray-600 via-gray-800 to-gray-600 rounded-2xl blur-xl opacity-30 animate-pulse"></div>

            <div className="relative bg-black/80 backdrop-blur-2xl border border-white/10 rounded-2xl p-8 shadow-2xl">
                {/* Logo and Title */}
                <div className="text-center mb-8">
                    <div className="flex justify-center mb-6">
                        <Image
                            src="/ztype-logo-pro.svg"
                            alt="ZTYPE"
                            width={80}
                            height={80}
                            className="drop-shadow-2xl"
                            priority
                        />
                    </div>
                    <h1 className="text-3xl font-bold text-white tracking-[0.3em] mb-2">ZTYPE</h1>
                    <p className="text-gray-400 text-sm">Secure Encrypted Messaging</p>
                </div>

                {/* Mode Switcher */}
                <div className="flex gap-2 mb-6 p-1 bg-white/5 rounded-xl border border-white/10">
                    <button
                        onClick={() => setMode('signin')}
                        className={`flex-1 py-2.5 px-4 rounded-lg font-medium transition-all duration-300 ${mode === 'signin'
                            ? 'bg-gradient-to-r from-gray-700 to-gray-800 text-white shadow-lg'
                            : 'text-gray-400 hover:text-white'
                            }`}
                    >
                        Sign In
                    </button>
                    <button
                        onClick={() => setMode('signup')}
                        className={`flex-1 py-2.5 px-4 rounded-lg font-medium transition-all duration-300 ${mode === 'signup'
                            ? 'bg-gradient-to-r from-gray-700 to-gray-800 text-white shadow-lg'
                            : 'text-gray-400 hover:text-white'
                            }`}
                    >
                        Sign Up
                    </button>
                </div>

                <form onSubmit={mode === 'signin' ? handleSignIn : handleSignUp} className="space-y-4">
                    {mode === 'signup' && (
                        <>
                            <div>
                                <label className="block text-sm font-medium text-gray-300 mb-2">Full Name</label>
                                <div className="relative">
                                    <User className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-500 w-5 h-5" />
                                    <input
                                        type="text"
                                        value={fullName}
                                        onChange={(e) => setFullName(e.target.value)}
                                        className="w-full pl-11 pr-4 py-3 bg-white/5 border border-white/10 rounded-xl text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-white/20 transition-all"
                                        placeholder="John Doe"
                                        required
                                    />
                                </div>
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-300 mb-2">Username</label>
                                <div className="relative">
                                    <span className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-500 font-bold">@</span>
                                    <input
                                        type="text"
                                        value={username}
                                        onChange={(e) => setUsername(e.target.value.toLowerCase())}
                                        className="w-full pl-11 pr-4 py-3 bg-white/5 border border-white/10 rounded-xl text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-white/20 transition-all"
                                        placeholder="johndoe"
                                        pattern="[a-zA-Z0-9_]+"
                                        minLength={3}
                                        required
                                    />
                                </div>
                                <p className="text-xs text-gray-500 mt-1.5">Letters, numbers, and underscores only</p>
                            </div>
                        </>
                    )}

                    <div>
                        <label className="block text-sm font-medium text-gray-300 mb-2">Email</label>
                        <div className="relative">
                            <Mail className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-500 w-5 h-5" />
                            <input
                                type="email"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                className="w-full pl-11 pr-4 py-3 bg-white/5 border border-white/10 rounded-xl text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-white/20 transition-all"
                                placeholder="you@example.com"
                                required
                            />
                        </div>
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-gray-300 mb-2">Password</label>
                        <div className="relative">
                            <Lock className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-500 w-5 h-5" />
                            <input
                                type={showPassword ? 'text' : 'password'}
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                className="w-full pl-11 pr-12 py-3 bg-white/5 border border-white/10 rounded-xl text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-white/20 transition-all"
                                placeholder="••••••••"
                                required
                                minLength={6}
                            />
                            <button
                                type="button"
                                onClick={() => setShowPassword(!showPassword)}
                                className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-500 hover:text-gray-300 transition-colors"
                            >
                                {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                            </button>
                        </div>
                    </div>

                    {error && (
                        <div className="bg-red-500/10 border border-red-500/20 rounded-xl p-3 text-red-400 text-sm text-center">
                            {error}
                        </div>
                    )}

                    <button
                        type="submit"
                        disabled={loading}
                        className="w-full bg-gradient-to-r from-gray-700 to-gray-900 text-white py-3.5 px-4 rounded-xl font-medium hover:from-gray-600 hover:to-gray-800 disabled:opacity-50 transition-all shadow-lg hover:shadow-xl disabled:cursor-not-allowed"
                    >
                        {loading ? (
                            <span className="flex items-center justify-center gap-2">
                                <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                                {mode === 'signin' ? 'Signing in...' : 'Creating account...'}
                            </span>
                        ) : (
                            mode === 'signin' ? 'Sign In' : 'Create Account'
                        )}
                    </button>
                </form>

                {/* Security Badge */}
                <div className="mt-6 pt-6 border-t border-white/10">
                    <div className="flex items-center justify-center gap-2 text-gray-400 text-xs">
                        <Lock className="w-3 h-3" />
                        <span>End-to-end encrypted • Military-grade security</span>
                    </div>
                </div>
            </div>
        </div>
    );
}
