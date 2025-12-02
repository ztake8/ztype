'use client';

import { useState, useEffect } from 'react';
import { createBrowserClient } from '@supabase/ssr';
import { Search, Loader2 } from 'lucide-react';

interface User {
    id: string;
    email: string;
    username: string;
    avatar_url?: string;
    full_name?: string;
    status?: string;
}

interface ConversationListProps {
    onSelectUser: (user: User) => void;
    selectedUserId?: string;
}

export default function ConversationList({ onSelectUser, selectedUserId }: ConversationListProps) {
    const [conversations, setConversations] = useState<any[]>([]);
    const [searchQuery, setSearchQuery] = useState('');
    const [searchResults, setSearchResults] = useState<User[]>([]);
    const [loading, setLoading] = useState(true);
    const [searching, setSearching] = useState(false);

    const supabase = createBrowserClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
    );

    useEffect(() => {
        loadConversations();
    }, []);

    useEffect(() => {
        if (searchQuery.length >= 2) {
            searchUsers();
        } else {
            setSearchResults([]);
        }
    }, [searchQuery]);

    const loadConversations = async () => {
        try {
            console.log('[ConversationList] Loading conversations...');
            const response = await fetch('/api/messages/conversations');
            console.log('[ConversationList] Response status:', response.status);

            if (!response.ok) {
                const errorText = await response.text();
                console.error('[ConversationList] Error response:', errorText);
                throw new Error(`Failed to load conversations: ${response.status}`);
            }

            const data = await response.json();
            console.log('[ConversationList] Received data:', data);
            console.log('[ConversationList] Number of conversations:', data.conversations?.length || 0);

            setConversations(data.conversations || []);
        } catch (error) {
            console.error('[ConversationList] Error loading conversations:', error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        // Subscribe to new messages to update conversation list
        const channel = supabase
            .channel('conversation_list_updates')
            .on(
                'postgres_changes',
                {
                    event: '*',
                    schema: 'public',
                    table: 'messages',
                },
                (payload) => {
                    // Reload conversations when a new message arrives
                    // Optimization: We could manually update the state, but reloading ensures accuracy with unread counts
                    loadConversations();
                }
            )
            .subscribe();

        return () => {
            supabase.removeChannel(channel);
        };
    }, []);

    const searchUsers = async () => {
        setSearching(true);
        try {
            const response = await fetch(`/api/users/search?q=${encodeURIComponent(searchQuery)}`);
            const data = await response.json();
            setSearchResults(data.users || []);
        } catch (error) {
            console.error('Error searching users:', error);
        } finally {
            setSearching(false);
        }
    };

    const getDisplayName = (user: any) => {
        return user.full_name || user.username || user.email;
    };

    const formatTime = (timestamp: string) => {
        const date = new Date(timestamp);
        const now = new Date();
        const diff = now.getTime() - date.getTime();
        const hours = diff / (1000 * 60 * 60);

        if (hours < 24) {
            return date.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
        } else {
            return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
        }
    };

    return (
        <div className="flex flex-col h-full border-r border-white/5 bg-black/20 backdrop-blur-xl md:rounded-l-3xl overflow-hidden">
            {/* Header */}
            <div className="p-6 pb-4">
                <h2 className="text-2xl font-bold text-white mb-6 tracking-tight">Chats</h2>

                {/* Search Bar */}
                <div className="relative group">
                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-500 w-5 h-5 transition-colors group-focus-within:text-blue-500" />
                    <input
                        type="text"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="Search users..."
                        className="w-full pl-10 pr-4 py-3 bg-white/5 border border-white/10 rounded-xl text-white placeholder-gray-500 focus:outline-none focus:bg-white/10 focus:border-blue-500/50 transition-all"
                    />
                    {searching && (
                        <Loader2 className="absolute right-3 top-1/2 transform -translate-y-1/2 text-blue-500 w-4 h-4 animate-spin" />
                    )}
                </div>
            </div>

            {/* List */}
            <div className="flex-1 overflow-y-auto px-3 pb-4 space-y-1 custom-scrollbar">
                {searchQuery.length >= 2 ? (
                    // Search Results
                    <>
                        <p className="text-xs font-medium text-gray-500 px-4 py-2 uppercase tracking-wider">Search Results</p>
                        {searchResults.length === 0 && !searching && (
                            <div className="text-center py-8">
                                <p className="text-gray-500">No users found</p>
                            </div>
                        )}
                        {searchResults.map((user) => (
                            <button
                                key={user.id}
                                onClick={() => {
                                    onSelectUser(user);
                                    setSearchQuery('');
                                }}
                                className="w-full p-3 hover:bg-white/10 rounded-xl transition-all duration-200 text-left flex items-center gap-4 group"
                            >
                                <div className="w-12 h-12 rounded-full bg-gradient-to-br from-gray-800 to-gray-900 flex items-center justify-center text-white font-medium border border-white/10 group-hover:border-white/20 transition-colors shadow-lg">
                                    {user.username?.[0]?.toUpperCase() || user.email[0].toUpperCase()}
                                </div>
                                <div className="flex-1 min-w-0">
                                    <p className="font-medium text-white truncate group-hover:text-blue-400 transition-colors">@{user.username}</p>
                                    <p className="text-sm text-gray-500 truncate">{user.full_name || user.email}</p>
                                </div>
                            </button>
                        ))}
                    </>
                ) : (
                    // Conversations List
                    <>
                        {loading ? (
                            <div className="flex justify-center items-center py-12">
                                <Loader2 className="w-6 h-6 text-blue-500 animate-spin" />
                            </div>
                        ) : conversations.length === 0 ? (
                            <div className="text-center py-12 px-6">
                                <div className="w-16 h-16 bg-white/5 rounded-full flex items-center justify-center mx-auto mb-4">
                                    <Search className="w-8 h-8 text-gray-600" />
                                </div>
                                <p className="text-gray-400 font-medium mb-1">No messages yet</p>
                                <p className="text-sm text-gray-600">Search for a user to start chatting</p>
                            </div>
                        ) : (
                            conversations.map((conv) => (
                                <button
                                    key={conv.user.id}
                                    onClick={() => onSelectUser(conv.user)}
                                    className={`w-full p-3 rounded-xl transition-all duration-300 text-left flex items-center gap-4 group relative overflow-hidden ${selectedUserId === conv.user.id
                                        ? 'bg-white/10 border border-white/10 shadow-lg'
                                        : 'hover:bg-white/5 border border-transparent'
                                        }`}
                                >
                                    {selectedUserId === conv.user.id && (
                                        <div className="absolute left-0 top-0 bottom-0 w-1 bg-white shadow-[0_0_10px_rgba(255,255,255,0.5)]" />
                                    )}

                                    <div className="relative">
                                        <div className={`w-12 h-12 rounded-full flex items-center justify-center text-white font-medium border transition-all duration-300 ${selectedUserId === conv.user.id
                                            ? 'bg-zinc-800 border-white/20 shadow-inner'
                                            : 'bg-zinc-900 border-white/5 group-hover:border-white/10'
                                            }`}
                                        >
                                            {conv.user.username?.[0]?.toUpperCase() || conv.user.email[0].toUpperCase()}
                                        </div>
                                        {conv.user.status === 'online' && (
                                            <div className="absolute bottom-0 right-0 w-3 h-3 bg-[#30D158] rounded-full border-2 border-[#000000] shadow-sm"></div>
                                        )}
                                    </div>

                                    <div className="flex-1 min-w-0 z-10">
                                        <div className="flex justify-between items-baseline mb-0.5">
                                            <p className={`font-medium truncate transition-colors ${selectedUserId === conv.user.id ? 'text-white' : 'text-gray-300 group-hover:text-white'
                                                }`}>
                                                @{conv.user.username}
                                            </p>
                                            {conv.last_message && (
                                                <span className={`text-[10px] transition-colors ${selectedUserId === conv.user.id ? 'text-gray-400' : 'text-gray-600 group-hover:text-gray-500'
                                                    }`}>
                                                    {new Date(conv.last_message.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                                </span>
                                            )}
                                        </div>
                                        <div className="flex justify-between items-center">
                                            <p className={`text-sm truncate max-w-[160px] transition-colors ${selectedUserId === conv.user.id ? 'text-gray-400' : 'text-gray-600 group-hover:text-gray-500'
                                                }`}>
                                                {conv.last_message?.content || 'No messages'}
                                            </p>
                                            {conv.unread_count > 0 && (
                                                <span className="flex items-center justify-center min-w-[18px] h-[18px] px-1 bg-white text-black text-[10px] font-bold rounded-full shadow-lg shadow-white/10">
                                                    {conv.unread_count}
                                                </span>
                                            )}
                                        </div>
                                    </div>
                                </button>
                            ))
                        )}
                    </>
                )}
            </div>
        </div>
    );
}
