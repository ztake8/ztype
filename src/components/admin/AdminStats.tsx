'use client';

import { FileText, Users, Eye, TrendingUp } from 'lucide-react';

interface StatsProps {
    totalDocuments: number;
    totalViews: number;
    activeUsers: number;
    recentViews: number;
}

export default function AdminStats({ totalDocuments, totalViews, activeUsers, recentViews }: StatsProps) {
    const stats = [
        {
            name: 'Total Documents',
            value: totalDocuments,
            icon: FileText,
            color: 'from-blue-500 to-blue-600',
            bgColor: 'bg-blue-500/20',
        },
        {
            name: 'Total Views',
            value: totalViews,
            icon: Eye,
            color: 'from-purple-500 to-purple-600',
            bgColor: 'bg-purple-500/20',
        },
        {
            name: 'Active Users',
            value: activeUsers,
            icon: Users,
            color: 'from-green-500 to-green-600',
            bgColor: 'bg-green-500/20',
        },
        {
            name: 'Views (24h)',
            value: recentViews,
            icon: TrendingUp,
            color: 'from-orange-500 to-orange-600',
            bgColor: 'bg-orange-500/20',
        },
    ];

    return (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {stats.map((stat) => {
                const Icon = stat.icon;
                return (
                    <div
                        key={stat.name}
                        className="bg-white/5 backdrop-blur-xl border border-white/10 rounded-2xl p-6 hover:bg-white/10 transition-all hover:shadow-2xl hover:shadow-blue-500/20 group"
                    >
                        <div className="flex items-center justify-between mb-4">
                            <div className={`p-3 ${stat.bgColor} rounded-lg group-hover:scale-110 transition-transform`}>
                                <Icon className={`w-6 h-6 bg-gradient-to-r ${stat.color} bg-clip-text text-transparent`} style={{ WebkitTextFillColor: 'transparent', WebkitBackgroundClip: 'text' }} />
                            </div>
                        </div>
                        <p className="text-3xl font-bold text-white mb-1">{stat.value}</p>
                        <p className="text-gray-400 text-sm">{stat.name}</p>
                    </div>
                );
            })}
        </div>
    );
}
