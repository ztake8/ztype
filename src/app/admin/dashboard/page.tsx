import UserTable from '@/components/admin/UserTable';
import { Shield, Users, Activity, Settings, LogOut } from 'lucide-react';
import Link from 'next/link';
import { createClient } from '@/lib/supabase-server';
import { redirect } from 'next/navigation';

export default async function AdminDashboardPage() {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
        redirect('/admin/login');
    }

    // Verify Admin Role
    const { data: profile } = await supabase
        .from('profiles')
        .select('role')
        .eq('id', user.id)
        .single();

    if (profile?.role !== 'admin') {
        redirect('/');
    }

    return (
        <div className="min-h-screen bg-black text-white font-sans">
            {/* Top Navigation */}
            <header className="border-b border-white/10 bg-black/50 backdrop-blur-xl sticky top-0 z-50">
                <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                        <div className="w-8 h-8 bg-red-600 rounded-lg flex items-center justify-center shadow-lg shadow-red-900/50">
                            <Shield className="w-5 h-5 text-white" />
                        </div>
                        <span className="font-bold tracking-wider text-lg">ZTYPE <span className="text-red-500">ADMIN</span></span>
                    </div>
                    <div className="flex items-center gap-4">
                        <div className="text-sm text-gray-400">
                            Logged in as <span className="text-white font-medium">{user.email}</span>
                        </div>
                        <form action="/auth/signout" method="post">
                            <button className="p-2 hover:bg-white/10 rounded-lg transition-colors text-gray-400 hover:text-white">
                                <LogOut className="w-5 h-5" />
                            </button>
                        </form>
                    </div>
                </div>
            </header>

            <main className="max-w-7xl mx-auto px-6 py-8">
                {/* Stats Grid */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
                    <div className="bg-white/5 border border-white/10 rounded-2xl p-6 backdrop-blur-sm">
                        <div className="flex items-center justify-between mb-4">
                            <h3 className="text-gray-400 text-sm font-mono uppercase tracking-wider">Total Users</h3>
                            <Users className="w-5 h-5 text-blue-400" />
                        </div>
                        <div className="text-3xl font-bold">--</div>
                        <div className="text-xs text-green-400 mt-2 flex items-center gap-1">
                            <Activity className="w-3 h-3" /> Live Data
                        </div>
                    </div>
                    <div className="bg-white/5 border border-white/10 rounded-2xl p-6 backdrop-blur-sm">
                        <div className="flex items-center justify-between mb-4">
                            <h3 className="text-gray-400 text-sm font-mono uppercase tracking-wider">System Status</h3>
                            <Activity className="w-5 h-5 text-green-400" />
                        </div>
                        <div className="text-3xl font-bold text-green-400">OPERATIONAL</div>
                        <div className="text-xs text-gray-500 mt-2">All systems normal</div>
                    </div>
                    <div className="bg-white/5 border border-white/10 rounded-2xl p-6 backdrop-blur-sm">
                        <div className="flex items-center justify-between mb-4">
                            <h3 className="text-gray-400 text-sm font-mono uppercase tracking-wider">Security Level</h3>
                            <Shield className="w-5 h-5 text-red-400" />
                        </div>
                        <div className="text-3xl font-bold text-red-400">MAXIMUM</div>
                        <div className="text-xs text-gray-500 mt-2">Encryption Active</div>
                    </div>
                </div>

                {/* User Management */}
                <div className="space-y-6">
                    <div className="flex items-center justify-between">
                        <h2 className="text-xl font-bold">User Management</h2>
                        <button className="px-4 py-2 bg-white/10 hover:bg-white/20 rounded-lg text-sm font-medium transition-colors border border-white/10">
                            Export Data
                        </button>
                    </div>

                    <UserTable />
                </div>
            </main>
        </div>
    );
}
