'use client';

import { useState, useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { createBrowserClient } from '@supabase/ssr';
import ConversationList from './ConversationList';
import ChatWindow from './ChatWindow';

interface MessagingInterfaceProps {
    currentUserId: string;
}

export default function MessagingInterface({ currentUserId }: MessagingInterfaceProps) {
    const [selectedUser, setSelectedUser] = useState<any>(null);
    const router = useRouter();
    const searchParams = useSearchParams();

    // Create Supabase client for client-side usage
    const supabase = createBrowserClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
    );

    // Load user from URL on mount
    useEffect(() => {
        const chatId = searchParams.get('chat');
        if (chatId && (!selectedUser || selectedUser.id !== chatId)) {
            const fetchUser = async () => {
                const { data } = await supabase
                    .from('profiles')
                    .select('*')
                    .eq('id', chatId)
                    .single();
                if (data) {
                    setSelectedUser(data);
                }
            };
            fetchUser();
        }
    }, [searchParams]);

    const handleSelectUser = (user: any) => {
        setSelectedUser(user);
        // Update URL without full reload
        router.push(`/?chat=${user.id}`);
    };

    const handleBack = () => {
        setSelectedUser(null);
        router.push('/');
    };

    return (
        <div className="flex h-full relative overflow-hidden bg-black/50 backdrop-blur-sm">
            {/* Left Sidebar - Conversations */}
            <div className={`
                w-full md:w-[380px] flex-shrink-0 transition-transform duration-500 cubic-bezier(0.25, 1, 0.5, 1) absolute md:relative h-full z-20
                ${selectedUser ? '-translate-x-full md:translate-x-0' : 'translate-x-0'}
            `}>
                <ConversationList
                    onSelectUser={handleSelectUser}
                    selectedUserId={selectedUser?.id}
                />
            </div>

            {/* Main Chat Window */}
            <div className={`
                flex-1 h-full transition-transform duration-500 cubic-bezier(0.25, 1, 0.5, 1) absolute md:relative w-full z-10
                ${selectedUser ? 'translate-x-0' : 'translate-x-full md:translate-x-0'}
            `}>
                <ChatWindow
                    selectedUser={selectedUser}
                    currentUserId={currentUserId}
                    onBack={handleBack}
                />
            </div>
        </div>
    );
}
