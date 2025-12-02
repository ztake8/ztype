'use client';

import { useState, useEffect, useRef } from 'react';
import { createBrowserClient } from '@supabase/ssr';
import { Send, Paperclip, File as FileIcon, Image as ImageIcon, Loader2, Lock, Camera, X, ArrowLeft, MoreVertical, Phone, Video, Check, CheckCheck, PhoneOff, PhoneMissed, PhoneIncoming, PhoneOutgoing } from 'lucide-react';
import Link from 'next/link';
import { encryptFile, decryptFile, encryptDocumentKey, decryptDocumentKey } from '@/lib/encryption';
import { useCall } from '@/context/CallContext';

interface Message {
    id: string;
    sender_id: string;
    receiver_id: string;
    type: 'text' | 'file' | 'image' | 'call';
    content: string;
    encrypted_file_path?: string;
    document_id?: string;
    read_at?: string;
    delivered_at?: string;
    created_at: string;
    call_info?: {
        status: 'missed' | 'ended' | 'rejected' | 'cancelled';
        duration?: number;
        type: 'audio' | 'video';
    };
    sender?: any;
    receiver?: any;
}

interface ChatWindowProps {
    selectedUser: any;
    currentUserId: string;
    onBack?: () => void;
}

export default function ChatWindow({ selectedUser, currentUserId, onBack }: ChatWindowProps) {
    const [messages, setMessages] = useState<Message[]>([]);
    const [newMessage, setNewMessage] = useState('');
    const [loading, setLoading] = useState(true);
    const [loadingMore, setLoadingMore] = useState(false);
    const [hasMore, setHasMore] = useState(true);
    const [sending, setSending] = useState(false);
    const [uploading, setUploading] = useState(false);
    const [showCamera, setShowCamera] = useState(false);
    const [cameraStream, setCameraStream] = useState<MediaStream | null>(null);
    const messagesEndRef = useRef<HTMLDivElement>(null);
    const messagesContainerRef = useRef<HTMLDivElement>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);
    const videoRef = useRef<HTMLVideoElement>(null);
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const processedMessageIds = useRef<Set<string>>(new Set());

    const { startCall } = useCall();

    const supabase = createBrowserClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
    );

    useEffect(() => {
        if (selectedUser) {
            setMessages([]);
            setHasMore(true);
            processedMessageIds.current.clear();
            loadMessages(true);
            const unsubscribe = subscribeToMessages();
            return () => {
                unsubscribe();
            };
        }
    }, [selectedUser?.id]);

    useEffect(() => {
        if (!loadingMore) {
            scrollToBottom();
        }
    }, [messages.length]);

    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    };

    const handleScroll = () => {
        if (messagesContainerRef.current) {
            const { scrollTop } = messagesContainerRef.current;
            if (scrollTop === 0 && hasMore && !loadingMore && !loading) {
                loadMessages(false);
            }
        }
    };

    const loadMessages = async (initial = false) => {
        if (initial) {
            setLoading(true);
        } else {
            setLoadingMore(true);
        }

        try {
            const before = !initial && messages.length > 0 ? messages[0].created_at : '';
            const url = `/api/messages/list?userId=${selectedUser.id}&limit=50${before ? `&before=${before}` : ''}`;

            const response = await fetch(url);
            if (!response.ok) throw new Error('Failed to load messages');

            const data = await response.json();
            const newMessages = data.messages || [];

            if (newMessages.length < 50) {
                setHasMore(false);
            }

            // Filter out duplicates
            const uniqueNewMessages = newMessages.filter((msg: Message) => !processedMessageIds.current.has(msg.id));
            uniqueNewMessages.forEach((msg: Message) => processedMessageIds.current.add(msg.id));

            if (initial) {
                setMessages(uniqueNewMessages);
                // Mark loaded messages as read if they are from the other user
                const unreadIds = uniqueNewMessages
                    .filter((msg: Message) => msg.sender_id === selectedUser.id && !msg.read_at)
                    .map((msg: Message) => msg.id);

                if (unreadIds.length > 0) {
                    markMessagesAsRead(unreadIds);
                }
            } else {
                setMessages(prev => [...uniqueNewMessages.reverse(), ...prev]);
            }
        } catch (error) {
            console.error('Error loading messages:', error);
        } finally {
            setLoading(false);
            setLoadingMore(false);
        }
    };

    const markMessagesAsRead = async (messageIds: string[]) => {
        await supabase
            .from('messages')
            .update({
                read_at: new Date().toISOString(),
                delivered_at: new Date().toISOString() // If read, it must be delivered
            })
            .in('id', messageIds);
    };

    const markMessageAsDelivered = async (messageId: string) => {
        await supabase
            .from('messages')
            .update({ delivered_at: new Date().toISOString() })
            .eq('id', messageId);
    };

    const subscribeToMessages = () => {
        const channel = supabase
            .channel(`chat:${selectedUser.id}`)
            .on(
                'postgres_changes',
                {
                    event: '*', // Listen to ALL events (INSERT and UPDATE)
                    schema: 'public',
                    table: 'messages',
                    // Listen for any message where EITHER:
                    // - sender is me and receiver is them, OR
                    // - sender is them and receiver is me
                    // Note: Postgres filter syntax doesn't support complex OR conditions easily
                    // So we filter in the callback instead
                },
                async (payload) => {
                    const newMsg = payload.new as Message;

                    // Check if message belongs to this conversation
                    if (
                        (newMsg.sender_id === currentUserId && newMsg.receiver_id === selectedUser.id) ||
                        (newMsg.sender_id === selectedUser.id && newMsg.receiver_id === currentUserId)
                    ) {
                        if (payload.eventType === 'INSERT') {
                            if (!processedMessageIds.current.has(newMsg.id)) {
                                processedMessageIds.current.add(newMsg.id);

                                // Remove any temp messages that match this real message
                                // Check for same content within 5 seconds (temp message that's now persisted)
                                setMessages(prev => {
                                    const filtered = prev.filter(m => {
                                        // Keep this message (it's not a temp)
                                        if (m.id === newMsg.id) return true;

                                        // Remove temp messages that match this real message
                                        const isTemp = m.id.startsWith('temp-');
                                        if (!isTemp) return true; // Keep all non-temp messages

                                        // Check if this temp message matches the real one
                                        const isSameContent = m.content === newMsg.content;
                                        const timeDiff = Math.abs(
                                            new Date(m.created_at).getTime() - new Date(newMsg.created_at).getTime()
                                        );
                                        const isSameTime = timeDiff < 5000; // Within 5 seconds

                                        // Remove if it's a duplicate temp message
                                        return !(isSameContent && isSameTime && m.sender_id === newMsg.sender_id);
                                    });

                                    // Add the new real message
                                    return [...filtered, newMsg];
                                });

                                // If we are the receiver, mark as delivered and read (since window is open)
                                if (newMsg.receiver_id === currentUserId) {
                                    await markMessagesAsRead([newMsg.id]);
                                }
                            }
                        } else if (payload.eventType === 'UPDATE') {
                            // Update existing message in state (for read receipts)
                            setMessages(prev => prev.map(msg =>
                                msg.id === newMsg.id ? newMsg : msg
                            ));
                        }
                    }
                }
            )
            .subscribe();

        return () => {
            supabase.removeChannel(channel);
        };
    };

    const sendMessage = async (e?: React.FormEvent) => {
        e?.preventDefault();
        if (!newMessage.trim() || sending) return;

        const messageText = newMessage;
        setSending(true);
        setNewMessage(''); // Clear input immediately for better UX

        // Create optimistic message to display immediately
        const optimisticMessage: Message = {
            id: `temp-${Date.now()}`,
            sender_id: currentUserId,
            receiver_id: selectedUser.id,
            type: 'text',
            content: messageText,
            created_at: new Date().toISOString(),
            read_at: undefined,
            delivered_at: undefined,
        };

        // Add to UI immediately (optimistic update)
        setMessages(prev => [...prev, optimisticMessage]);

        try {
            const response = await fetch('/api/messages/send', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    receiver_id: selectedUser.id,
                    type: 'text',
                    content: messageText,
                }),
            });

            if (!response.ok) {
                // Remove optimistic message on error
                setMessages(prev => prev.filter(m => m.id !== optimisticMessage.id));
                throw new Error('Failed to send message');
            }

            // Don't replace optimistic message here
            // Let the Supabase subscription handle adding the real message
            // The subscription will trigger and add it with the real server ID

        } catch (error) {
            console.error('Error sending message:', error);
            alert('Failed to send message');
            setNewMessage(messageText); // Restore message on error
        } finally {
            setSending(false);
        }
    };

    const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        setUploading(true);
        try {
            const formData = new FormData();
            formData.append('file', file);
            formData.append('receiverId', selectedUser.id);

            console.log('[FileUpload] Uploading file:', file.name, file.type, file.size);

            const response = await fetch('/api/messages/upload', {
                method: 'POST',
                body: formData,
            });

            if (!response.ok) {
                const errorData = await response.json().catch(() => ({}));
                console.error('[FileUpload] Upload failed:', response.status, errorData);
                throw new Error(errorData.error || `Upload failed with status ${response.status}`);
            }

            console.log('[FileUpload] ✅ File uploaded successfully');
            // Success handled by subscription
        } catch (error: any) {
            console.error('[FileUpload] Error uploading file:', error);
            alert(`Failed to upload file: ${error.message || 'Unknown error'}`);
        } finally {
            setUploading(false);
            if (fileInputRef.current) fileInputRef.current.value = '';
        }
    };

    // Camera functions
    const startCamera = async () => {
        try {
            const stream = await navigator.mediaDevices.getUserMedia({ video: true });
            setCameraStream(stream);
            setShowCamera(true);
            if (videoRef.current) {
                videoRef.current.srcObject = stream;
            }
        } catch (err) {
            console.error("Error accessing camera:", err);
            alert("Could not access camera");
        }
    };

    const stopCamera = () => {
        if (cameraStream) {
            cameraStream.getTracks().forEach(track => track.stop());
            setCameraStream(null);
        }
        setShowCamera(false);
    };

    const capturePhoto = () => {
        if (videoRef.current && canvasRef.current) {
            const video = videoRef.current;
            const canvas = canvasRef.current;
            canvas.width = video.videoWidth;
            canvas.height = video.videoHeight;
            const context = canvas.getContext('2d');
            if (context) {
                context.drawImage(video, 0, 0, canvas.width, canvas.height);
                canvas.toBlob(async (blob) => {
                    if (blob) {
                        const file = new File([blob], `photo_${Date.now()}.jpg`, { type: 'image/jpeg' });

                        // Reuse existing upload logic
                        setUploading(true);
                        stopCamera(); // Close camera immediately

                        try {
                            const formData = new FormData();
                            formData.append('file', file);
                            formData.append('receiverId', selectedUser.id);

                            const response = await fetch('/api/messages/upload', {
                                method: 'POST',
                                body: formData,
                            });

                            if (!response.ok) throw new Error('Failed to upload photo');
                        } catch (error) {
                            console.error('Error uploading photo:', error);
                            alert('Failed to upload photo');
                        } finally {
                            setUploading(false);
                        }
                    }
                }, 'image/jpeg', 0.8);
            }
        }
    };

    useEffect(() => {
        return () => {
            if (cameraStream) {
                cameraStream.getTracks().forEach(track => track.stop());
            }
        };
    }, [cameraStream]);


    if (!selectedUser) {
        return (
            <div className="flex-1 flex items-center justify-center bg-black/20 backdrop-blur-xl h-full">
                <div className="text-center">
                    <div className="w-20 h-20 bg-white/5 rounded-full flex items-center justify-center mx-auto mb-6 animate-pulse">
                        <MessageSquare className="w-10 h-10 text-gray-600" />
                    </div>
                    <p className="text-gray-400 text-lg font-medium">Select a chat to start messaging</p>
                </div>
            </div>
        );
    }

    return (
        <div className="flex-1 flex flex-col h-full bg-black/20 backdrop-blur-xl border-l border-white/5 md:rounded-r-3xl overflow-hidden relative">
            {/* Chat Header */}
            <div className="p-4 border-b border-white/5 bg-white/5 backdrop-blur-xl flex items-center justify-between shrink-0 z-20">
                <div className="flex items-center gap-4">
                    {/* Mobile Back Button */}
                    <button
                        onClick={onBack}
                        className="md:hidden p-2 -ml-2 hover:bg-white/10 rounded-full transition-colors text-gray-400 hover:text-white"
                    >
                        <ArrowLeft className="w-5 h-5" />
                    </button>

                    <div className="relative">
                        <div className="w-10 h-10 rounded-full bg-zinc-800 flex items-center justify-center text-white font-bold border border-white/10 shadow-lg">
                            {selectedUser.username?.[0]?.toUpperCase() || selectedUser.email[0].toUpperCase()}
                        </div>
                        {selectedUser.status === 'online' && (
                            <div className="absolute bottom-0 right-0 w-3 h-3 bg-[#30D158] rounded-full border-2 border-[#121212]"></div>
                        )}
                    </div>

                    <div>
                        <h3 className="font-bold text-white flex items-center gap-2">
                            {selectedUser.full_name || selectedUser.username || selectedUser.email}
                        </h3>
                        <div className="flex items-center gap-2">
                            <span className="flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] bg-white/5 text-gray-300 border border-white/10 font-medium">
                                <Lock className="w-3 h-3" /> E2EE
                            </span>
                            <span className="text-xs text-gray-500">
                                {selectedUser.status === 'online' ? 'Online' : 'Offline'}
                            </span>
                        </div>
                    </div>
                </div>

                <div className="flex items-center gap-2">
                    <button
                        onClick={() => startCall(selectedUser.id, 'audio', selectedUser)}
                        className="p-2 hover:bg-white/10 rounded-full text-gray-400 hover:text-white transition-colors"
                    >
                        <Phone className="w-5 h-5" />
                    </button>
                    <button
                        onClick={() => startCall(selectedUser.id, 'video', selectedUser)}
                        className="p-2 hover:bg-white/10 rounded-full text-gray-400 hover:text-white transition-colors"
                    >
                        <Video className="w-5 h-5" />
                    </button>
                    <button className="p-2 hover:bg-white/10 rounded-full text-gray-400 hover:text-white transition-colors">
                        <MoreVertical className="w-5 h-5" />
                    </button>
                </div>
            </div>

            {/* Connection Status Indicator */}
            <div className="absolute top-[72px] left-0 right-0 z-10 flex justify-center pointer-events-none">
                {/* We can use a state here if we want to show 'Reconnecting...' */}
            </div>

            {/* Messages Area */}
            <div
                ref={messagesContainerRef}
                onScroll={handleScroll}
                className="flex-1 overflow-y-auto p-4 space-y-6 custom-scrollbar"
            >
                {loading && (
                    <div className="flex justify-center py-4">
                        <Loader2 className="w-6 h-6 text-white/50 animate-spin" />
                    </div>
                )}

                {loadingMore && (
                    <div className="flex justify-center py-2">
                        <Loader2 className="w-4 h-4 text-white/50 animate-spin" />
                    </div>
                )}

                {messages.map((msg, index) => {
                    const isOwn = msg.sender_id === currentUserId;
                    const showAvatar = !isOwn && (index === 0 || messages[index - 1].sender_id !== msg.sender_id);

                    return (
                        <div
                            key={msg.id}
                            className={`flex ${isOwn ? 'justify-end' : 'justify-start'} group animate-slide-in`}
                            style={{ animationDelay: `${index * 0.05}s` }}
                        >
                            <div className={`flex max-w-[80%] md:max-w-[60%] gap-3 ${isOwn ? 'flex-row-reverse' : 'flex-row'}`}>
                                {/* Avatar for received messages */}
                                {!isOwn && (
                                    <div className="w-8 h-8 flex-shrink-0 flex flex-col justify-end">
                                        {showAvatar ? (
                                            <div className="w-8 h-8 rounded-full bg-zinc-800 flex items-center justify-center text-xs text-white font-bold border border-white/10">
                                                {selectedUser.username?.[0]?.toUpperCase()}
                                            </div>
                                        ) : <div className="w-8" />}
                                    </div>
                                )}

                                <div
                                    className={`
                                            relative px-4 py-2.5 rounded-2xl text-sm leading-relaxed shadow-sm backdrop-blur-md
                                            ${isOwn
                                            ? 'bg-white/10 text-white rounded-br-sm border border-white/10'
                                            : 'bg-black/40 text-gray-200 rounded-bl-sm border border-white/5'
                                        }
                                        `}
                                >
                                    {msg.type === 'call' ? (
                                        <div className="flex items-center gap-3 min-w-[180px]">
                                            <div className={`p-2.5 rounded-full ${msg.call_info?.status === 'missed' || msg.call_info?.status === 'rejected'
                                                ? 'bg-red-500/20 text-red-500'
                                                : msg.call_info?.status === 'cancelled'
                                                    ? 'bg-gray-500/20 text-gray-400'
                                                    : 'bg-green-500/20 text-green-500'
                                                }`}>
                                                {msg.call_info?.status === 'missed' ? (
                                                    <PhoneMissed className="w-5 h-5" />
                                                ) : msg.call_info?.status === 'rejected' ? (
                                                    <PhoneMissed className="w-5 h-5" />
                                                ) : msg.call_info?.status === 'cancelled' ? (
                                                    <PhoneMissed className="w-5 h-5" />
                                                ) : msg.call_info?.type === 'video' ? (
                                                    <Video className="w-5 h-5" />
                                                ) : (
                                                    msg.sender_id === currentUserId ? <PhoneOutgoing className="w-5 h-5" /> : <PhoneIncoming className="w-5 h-5" />
                                                )}
                                            </div>
                                            <div>
                                                <p className={`font-medium ${msg.call_info?.status === 'missed' || msg.call_info?.status === 'rejected' ? 'text-red-400' : 'text-white'}`}>
                                                    {msg.call_info?.status === 'missed' ? 'Missed call' :
                                                        msg.call_info?.status === 'rejected' ? 'Call declined' :
                                                            msg.call_info?.status === 'cancelled' ? 'Canceled call' :
                                                                msg.call_info?.type === 'video' ? 'Video call' : 'Voice call'}
                                                </p>
                                                {msg.call_info?.duration !== undefined && msg.call_info.duration > 0 ? (
                                                    <p className="text-xs text-gray-400">
                                                        {Math.floor(msg.call_info.duration / 60)}:{String(msg.call_info.duration % 60).padStart(2, '0')}
                                                    </p>
                                                ) : (
                                                    <p className="text-xs text-gray-500">
                                                        {new Date(msg.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                                    </p>
                                                )}
                                            </div>
                                        </div>
                                    ) : msg.type === 'text' ? (
                                        <p className="whitespace-pre-wrap">{msg.content}</p>
                                    ) : msg.type === 'image' ? (
                                        <div className="space-y-2">
                                            {msg.document_id ? (
                                                <Link href={`/viewer/${msg.document_id}`} target="_blank" className="block relative group/img overflow-hidden rounded-lg">
                                                    <div className="absolute inset-0 bg-black/20 group-hover/img:bg-transparent transition-colors z-10" />
                                                    <div className="w-64 h-48 bg-zinc-900 flex items-center justify-center">
                                                        <ImageIcon className="w-8 h-8 text-gray-600" />
                                                        <span className="ml-2 text-xs text-gray-500">View Secure Image</span>
                                                    </div>
                                                </Link>
                                            ) : (
                                                <div className="text-red-400 text-xs flex items-center gap-1">
                                                    <X className="w-3 h-3" /> Image unavailable
                                                </div>
                                            )}
                                            {msg.content && <p className="text-xs opacity-80">{msg.content}</p>}
                                        </div>
                                    ) : (
                                        <div className="flex items-center gap-3 p-1">
                                            <div className="w-10 h-10 bg-white/5 rounded-lg flex items-center justify-center border border-white/10">
                                                <FileIcon className="w-5 h-5 text-gray-300" />
                                            </div>
                                            <div className="flex-1 min-w-0">
                                                <p className="font-medium truncate text-xs text-gray-200">{msg.content || 'Secure Document'}</p>
                                                {msg.document_id ? (
                                                    <Link
                                                        href={`/viewer/${msg.document_id}`}
                                                        target="_blank"
                                                        className="text-[10px] text-gray-400 hover:text-white underline decoration-gray-500 hover:decoration-white transition-all"
                                                    >
                                                        Open Secure Viewer
                                                    </Link>
                                                ) : (
                                                    <span className="text-[10px] text-red-400">File not available</span>
                                                )}
                                            </div>
                                        </div>
                                    )}
                                </div>

                                {/* Timestamp & Status */}
                                <div className="flex items-center gap-1 mt-1 px-1">
                                    <span className="text-[10px] text-gray-600">
                                        {new Date(msg.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                    </span>
                                    {isOwn && (
                                        <span className="text-[10px] font-medium">
                                            {msg.read_at ? (
                                                <span className="flex items-center gap-0.5 text-blue-500" title="Read">
                                                    <CheckCheck className="w-3.5 h-3.5" />
                                                </span>
                                            ) : msg.delivered_at ? (
                                                <span className="flex items-center gap-0.5 text-gray-500" title="Delivered">
                                                    <CheckCheck className="w-3.5 h-3.5" />
                                                </span>
                                            ) : (
                                                <span className="flex items-center gap-0.5 text-gray-600" title="Sent">
                                                    <Check className="w-3.5 h-3.5" />
                                                </span>
                                            )}
                                        </span>
                                    )}
                                </div>
                            </div>
                        </div>

                    );
                })}
                <div ref={messagesEndRef} />
            </div>

            {/* Input Area */}
            <div className="p-4 bg-black/40 backdrop-blur-xl border-t border-white/5 z-20">
                <form onSubmit={sendMessage} className="flex items-end gap-3 max-w-4xl mx-auto">
                    <div className="flex gap-2 pb-2">
                        <button
                            type="button"
                            onClick={() => fileInputRef.current?.click()}
                            className="p-2.5 bg-white/5 hover:bg-white/10 rounded-full text-gray-400 hover:text-white transition-all border border-transparent hover:border-white/10"
                            disabled={uploading}
                        >
                            <Paperclip className="w-5 h-5" />
                        </button>
                        <button
                            type="button"
                            onClick={startCamera}
                            className="p-2.5 bg-white/5 hover:bg-white/10 rounded-full text-gray-400 hover:text-white transition-all border border-transparent hover:border-white/10"
                            disabled={uploading}
                        >
                            <Camera className="w-5 h-5" />
                        </button>
                        <input
                            type="file"
                            ref={fileInputRef}
                            onChange={handleFileUpload}
                            className="hidden"
                            accept="image/*,.pdf,.doc,.docx,.txt"
                        />
                    </div>

                    <div className="flex-1 relative">
                        <textarea
                            value={newMessage}
                            onChange={(e) => setNewMessage(e.target.value)}
                            onKeyDown={(e) => {
                                if (e.key === 'Enter' && !e.shiftKey) {
                                    e.preventDefault();
                                    sendMessage();
                                }
                            }}
                            placeholder="Type a secure message..."
                            className="w-full bg-white/5 border border-white/10 rounded-2xl px-4 py-3 text-white placeholder-gray-500 focus:outline-none focus:border-white/20 focus:bg-white/10 transition-all resize-none min-h-[48px] max-h-32 custom-scrollbar"
                            rows={1}
                        />
                    </div>

                    <button
                        type="submit"
                        disabled={!newMessage.trim() || sending}
                        className="p-3 bg-white text-black rounded-full shadow-lg shadow-white/5 disabled:opacity-50 disabled:cursor-not-allowed transition-all hover:scale-105 active:scale-95 mb-1 hover:bg-gray-200"
                    >
                        {sending ? (
                            <Loader2 className="w-5 h-5 animate-spin" />
                        ) : (
                            <Send className="w-5 h-5 ml-0.5" />
                        )}
                    </button>
                </form>
            </div>

            {/* Camera Modal */}
            {
                showCamera && (
                    <div className="absolute inset-0 z-50 bg-black flex flex-col items-center justify-center">
                        <div className="relative w-full h-full flex flex-col">
                            <video
                                ref={videoRef}
                                autoPlay
                                playsInline
                                className="flex-1 object-cover w-full h-full"
                            />
                            <canvas ref={canvasRef} className="hidden" />

                            <div className="absolute bottom-0 left-0 right-0 p-8 bg-gradient-to-t from-black/80 to-transparent flex justify-between items-center">
                                <button
                                    onClick={stopCamera}
                                    className="p-4 bg-white/10 backdrop-blur-md rounded-full text-white hover:bg-white/20 transition-all"
                                >
                                    <X className="w-6 h-6" />
                                </button>

                                <button
                                    onClick={capturePhoto}
                                    className="w-20 h-20 rounded-full border-4 border-white flex items-center justify-center group"
                                >
                                    <div className="w-16 h-16 bg-white rounded-full group-active:scale-90 transition-transform" />
                                </button>

                                <div className="w-14" /> {/* Spacer for centering */}
                            </div>
                        </div>
                    </div>
                )
            }
        </div >
    );
}

function MessageSquare(props: any) {
    return (
        <svg
            {...props}
            xmlns="http://www.w3.org/2000/svg"
            width="24"
            height="24"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
        >
            <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
        </svg>
    )
}
