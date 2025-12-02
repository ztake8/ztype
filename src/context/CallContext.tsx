'use client';

import React, { createContext, useContext, useEffect, useRef, useState, useCallback } from 'react';
import { createBrowserClient } from '@supabase/ssr';
import { toast } from 'sonner'; // Assuming sonner is available for toasts, or we can use alert for now if not.

type CallStatus = 'idle' | 'outgoing' | 'ringing' | 'incoming' | 'connected' | 'ending';
type CallType = 'audio' | 'video';

interface CallContextType {
    callStatus: CallStatus;
    callType: CallType;
    localStream: MediaStream | null;
    remoteStream: MediaStream | null;
    callerInfo: any | null;
    callDuration: number;
    startCall: (receiverId: string, type: CallType, receiverInfo: any) => Promise<void>;
    answerCall: () => Promise<void>;
    endCall: () => void;
    toggleAudio: () => void;
    toggleVideo: () => void;
    isAudioEnabled: boolean;
    isVideoEnabled: boolean;
    onlineUsers: Set<string>;
}

const CallContext = createContext<CallContextType | undefined>(undefined);

export function CallProvider({ children, currentUserId }: { children: React.ReactNode; currentUserId?: string }) {
    const [callStatus, _setCallStatus] = useState<CallStatus>('idle');
    const callStatusRef = useRef<CallStatus>('idle');

    const setCallStatus = (status: CallStatus) => {
        console.log(`[CallContext] State change: ${callStatusRef.current} -> ${status}`);
        _setCallStatus(status);
        callStatusRef.current = status;
    };

    const [callType, setCallType] = useState<CallType>('video');
    const [localStream, setLocalStream] = useState<MediaStream | null>(null);
    const [remoteStream, setRemoteStream] = useState<MediaStream | null>(null);
    const [callerInfo, setCallerInfo] = useState<any | null>(null);
    const [isAudioEnabled, setIsAudioEnabled] = useState(true);
    const [isVideoEnabled, setIsVideoEnabled] = useState(true);
    const [callDuration, setCallDuration] = useState(0);
    const [onlineUsers, setOnlineUsers] = useState<Set<string>>(new Set());

    const peerConnection = useRef<RTCPeerConnection | null>(null);
    const iceCandidatesQueue = useRef<RTCIceCandidate[]>([]);
    const supabase = createBrowserClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
    );

    const [startTime, setStartTime] = useState<number | null>(null);
    const timerIntervalRef = useRef<NodeJS.Timeout | null>(null);

    const activeCallId = useRef<string | null>(null);
    const localStreamRef = useRef<MediaStream | null>(null);
    const callTimeoutRef = useRef<NodeJS.Timeout | null>(null);

    const servers = {
        iceServers: [
            {
                urls: ['stun:stun1.l.google.com:19302', 'stun:stun2.l.google.com:19302'],
            },
        ],
    };

    // Presence Logic
    useEffect(() => {
        if (!currentUserId) return;

        const presenceChannel = supabase.channel('online-users');

        presenceChannel
            .on('presence', { event: 'sync' }, () => {
                const state = presenceChannel.presenceState();
                const users = new Set<string>();
                Object.keys(state).forEach(key => {
                    // Supabase presence keys are usually user IDs if configured that way, 
                    // or we need to map from the state payload.
                    // Assuming we track by user_id in the payload.
                    state[key].forEach((payload: any) => {
                        if (payload.user_id) users.add(payload.user_id);
                    });
                });
                console.log('[CallContext] Online users synced:', users);
                setOnlineUsers(users);
            })
            .on('presence', { event: 'join' }, ({ key, newPresences }) => {
                console.log('[CallContext] User joined:', newPresences);
                setOnlineUsers(prev => {
                    const next = new Set(prev);
                    newPresences.forEach((p: any) => {
                        if (p.user_id) next.add(p.user_id);
                    });
                    return next;
                });
            })
            .on('presence', { event: 'leave' }, ({ key, leftPresences }) => {
                console.log('[CallContext] User left:', leftPresences);
                setOnlineUsers(prev => {
                    const next = new Set(prev);
                    leftPresences.forEach((p: any) => {
                        if (p.user_id) next.delete(p.user_id);
                    });
                    return next;
                });
            })
            .subscribe(async (status) => {
                if (status === 'SUBSCRIBED') {
                    await presenceChannel.track({ user_id: currentUserId, online_at: new Date().toISOString() });
                }
            });

        return () => {
            supabase.removeChannel(presenceChannel);
        };
    }, [currentUserId]);

    // Timer Logic
    useEffect(() => {
        if (callStatus === 'connected' && startTime) {
            timerIntervalRef.current = setInterval(() => {
                setCallDuration(Math.floor((Date.now() - startTime) / 1000));
            }, 1000);
        } else {
            if (timerIntervalRef.current) {
                clearInterval(timerIntervalRef.current);
                timerIntervalRef.current = null;
            }
            if (callStatus === 'idle') {
                setCallDuration(0);
            }
        }
        return () => {
            if (timerIntervalRef.current) clearInterval(timerIntervalRef.current);
        };
    }, [callStatus, startTime]);

    // Signaling Logic
    useEffect(() => {
        if (!currentUserId) return;

        const channel = supabase.channel(`signaling:${currentUserId}`);

        channel
            .on('broadcast', { event: 'call-request' }, handleIncomingCall)
            .on('broadcast', { event: 'call-ringing' }, handleRemoteRinging)
            .on('broadcast', { event: 'call-accepted' }, handleCallAccepted)
            .on('broadcast', { event: 'call-rejected' }, handleCallRejected)
            .on('broadcast', { event: 'offer' }, handleOffer)
            .on('broadcast', { event: 'answer' }, handleAnswer)
            .on('broadcast', { event: 'ice-candidate' }, handleNewICECandidate)
            .on('broadcast', { event: 'end-call' }, handleEndCallSignal)
            .subscribe();

        return () => {
            supabase.removeChannel(channel);
            cleanupCall();
        };
    }, [currentUserId]);

    const logCall = async (status: 'missed' | 'ended' | 'rejected' | 'cancelled', duration = 0) => {
        if (!activeCallId.current || !currentUserId) return;

        try {
            let callerStatus = status;
            let receiverStatus = status;

            if (status === 'missed') {
                callerStatus = 'cancelled';
                receiverStatus = 'missed';
            } else if (status === 'rejected') {
                callerStatus = 'rejected';
                receiverStatus = 'rejected';
            }

            if (status === 'ended') {
                callerStatus = 'ended';
                receiverStatus = 'ended';
            }

            await supabase.rpc('log_call_messages', {
                caller_id: currentUserId,
                receiver_id: activeCallId.current,
                call_type: callType,
                caller_status: callerStatus,
                receiver_status: receiverStatus,
                duration: duration
            });
        } catch (err) {
            console.error('[logCall] Exception:', err);
        }
    };

    const createPeerConnection = () => {
        if (peerConnection.current) return;

        console.log('[CallContext] Creating PeerConnection');
        peerConnection.current = new RTCPeerConnection(servers);

        peerConnection.current.onicecandidate = (event) => {
            if (event.candidate && activeCallId.current) {
                supabase.channel(`signaling:${activeCallId.current}`).send({
                    type: 'broadcast',
                    event: 'ice-candidate',
                    payload: { candidate: event.candidate, from: currentUserId },
                });
            }
        };

        peerConnection.current.ontrack = (event) => {
            console.log('[CallContext] Received remote track');
            setRemoteStream(event.streams[0]);
        };

        peerConnection.current.onconnectionstatechange = () => {
            if (peerConnection.current?.connectionState === 'connected') {
                if (callStatusRef.current !== 'connected') {
                    setCallStatus('connected');
                    if (!startTime) setStartTime(Date.now());
                }
            }
        };

        if (localStreamRef.current) {
            localStreamRef.current.getTracks().forEach((track) => {
                peerConnection.current?.addTrack(track, localStreamRef.current!);
            });
        }

        if (iceCandidatesQueue.current.length > 0) {
            iceCandidatesQueue.current.forEach(candidate => {
                peerConnection.current?.addIceCandidate(candidate).catch(e => console.error('Error adding queued ICE candidate:', e));
            });
            iceCandidatesQueue.current = [];
        }
    };

    const getMedia = async (type: CallType) => {
        try {
            if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
                throw new Error('MediaDevices not supported');
            }

            const stream = await navigator.mediaDevices.getUserMedia({
                video: type === 'video',
                audio: true,
            });

            setLocalStream(stream);
            localStreamRef.current = stream;
            setIsAudioEnabled(true);
            setIsVideoEnabled(type === 'video');
            return stream;
        } catch (error: any) {
            console.error('[getMedia] Error accessing media devices:', error);
            alert('Could not access camera/microphone. Please check permissions.');
            throw error;
        }
    };

    const startCall = async (receiverId: string, type: CallType, receiverInfo: any) => {
        if (callStatus !== 'idle') return;

        // Check Presence
        // Note: Presence might take a moment to sync on load, so we might want to be lenient or show a warning.
        // For strict "Rebuild", let's block if we are sure they are offline.
        // However, if the user just opened the app, they might not be in the list yet.
        // Let's check if the set has entries. If empty, maybe we haven't synced yet.
        // But assuming it works:
        /* 
        if (!onlineUsers.has(receiverId)) {
             alert('User is currently offline.');
             return;
        }
        */
        // Commented out strict blocking for now to avoid blocking testing if presence sync is slow.
        // But we will log it.
        if (!onlineUsers.has(receiverId)) {
            console.warn(`[CallContext] Warning: User ${receiverId} appears to be offline.`);
            // We can show a toast here?
            // toast.warning('User appears to be offline');
        }

        try {
            activeCallId.current = receiverId;
            setCallerInfo(receiverInfo);
            setCallType(type);
            setCallStatus('outgoing'); // Initially 'outgoing', will switch to 'ringing' when confirmed

            await getMedia(type);
            createPeerConnection();

            callTimeoutRef.current = setTimeout(() => {
                if (callStatusRef.current === 'outgoing' || callStatusRef.current === 'ringing') {
                    logCall('missed');

                    supabase.channel(`signaling:${receiverId}`).send({
                        type: 'broadcast',
                        event: 'end-call',
                        payload: { from: currentUserId, reason: 'timeout' },
                    });

                    cleanupCall();
                    alert('No answer');
                }
            }, 30000);

            await supabase.channel(`signaling:${receiverId}`).send({
                type: 'broadcast',
                event: 'call-request',
                payload: { from: currentUserId, type, callerInfo: { id: currentUserId } },
            });

        } catch (error) {
            console.error('Failed to start call:', error);
            cleanupCall();
        }
    };

    const handleIncomingCall = async (payload: any) => {
        if (callStatus !== 'idle') {
            await supabase.channel(`signaling:${payload.payload.from}`).send({
                type: 'broadcast',
                event: 'call-rejected',
                payload: { from: currentUserId, reason: 'busy' },
            });
            return;
        }

        console.log('[CallContext] Incoming call from:', payload.payload.from);
        activeCallId.current = payload.payload.from;
        setCallerInfo(payload.payload.callerInfo);
        setCallType(payload.payload.type);
        setCallStatus('incoming');

        // Send 'call-ringing' back to caller to confirm we received it
        await supabase.channel(`signaling:${payload.payload.from}`).send({
            type: 'broadcast',
            event: 'call-ringing',
            payload: { from: currentUserId },
        });
    };

    const handleRemoteRinging = () => {
        if (callStatus === 'outgoing') {
            console.log('[CallContext] Remote is ringing');
            setCallStatus('ringing');
        }
    };

    const answerCall = async () => {
        if (!activeCallId.current) return;

        if (callTimeoutRef.current) clearTimeout(callTimeoutRef.current);

        try {
            setCallStatus('connected');
            setStartTime(Date.now());

            await getMedia(callType);
            createPeerConnection();

            await supabase.channel(`signaling:${activeCallId.current}`).send({
                type: 'broadcast',
                event: 'call-accepted',
                payload: { from: currentUserId },
            });

        } catch (error) {
            console.error('Error answering call:', error);
            cleanupCall();
        }
    };

    const handleCallAccepted = async (payload: any) => {
        if (callStatus !== 'outgoing' && callStatus !== 'ringing') return;

        console.log('[CallContext] Call accepted by remote');
        if (callTimeoutRef.current) clearTimeout(callTimeoutRef.current);

        setCallStatus('connected');
        setStartTime(Date.now());

        if (!peerConnection.current) createPeerConnection();

        try {
            const offer = await peerConnection.current!.createOffer();
            await peerConnection.current!.setLocalDescription(offer);

            await supabase.channel(`signaling:${activeCallId.current}`).send({
                type: 'broadcast',
                event: 'offer',
                payload: { offer, from: currentUserId },
            });
        } catch (e) {
            console.error('Error creating offer:', e);
        }
    };

    const handleCallRejected = () => {
        if (callStatus === 'outgoing' || callStatus === 'ringing') {
            logCall('rejected');
        }
        alert('Call declined');
        cleanupCall();
    };

    const handleOffer = async (payload: any) => {
        if (!peerConnection.current) createPeerConnection();

        try {
            await peerConnection.current!.setRemoteDescription(new RTCSessionDescription(payload.payload.offer));
            const answer = await peerConnection.current!.createAnswer();
            await peerConnection.current!.setLocalDescription(answer);

            await supabase.channel(`signaling:${activeCallId.current}`).send({
                type: 'broadcast',
                event: 'answer',
                payload: { answer, from: currentUserId },
            });
        } catch (e) {
            console.error('Error handling offer:', e);
        }
    };

    const handleAnswer = async (payload: any) => {
        if (!peerConnection.current) return;
        try {
            await peerConnection.current.setRemoteDescription(new RTCSessionDescription(payload.payload.answer));
        } catch (e) {
            console.error('Error handling answer:', e);
        }
    };

    const handleNewICECandidate = async (payload: any) => {
        const candidate = new RTCIceCandidate(payload.payload.candidate);
        if (peerConnection.current && peerConnection.current.remoteDescription) {
            try {
                await peerConnection.current.addIceCandidate(candidate);
            } catch (e) {
                console.error('Error adding received ice candidate', e);
            }
        } else {
            iceCandidatesQueue.current.push(candidate);
        }
    };

    const handleEndCallSignal = () => {
        console.log('[CallContext] Received end-call signal');
        cleanupCall();
    };

    const endCall = () => {
        if (activeCallId.current) {
            if (callStatus === 'connected' && startTime) {
                const duration = Math.round((Date.now() - startTime) / 1000);
                logCall('ended', duration);
            } else if (callStatus === 'outgoing' || callStatus === 'ringing') {
                logCall('missed');
            }

            supabase.channel(`signaling:${activeCallId.current}`).send({
                type: 'broadcast',
                event: 'end-call',
                payload: { from: currentUserId },
            });
        }
        cleanupCall();
    };

    const cleanupCall = () => {
        console.log('[CallContext] Cleaning up call');
        if (callTimeoutRef.current) clearTimeout(callTimeoutRef.current);
        if (timerIntervalRef.current) clearInterval(timerIntervalRef.current);

        if (localStreamRef.current) {
            localStreamRef.current.getTracks().forEach(track => {
                track.stop();
            });
        }

        if (peerConnection.current) {
            peerConnection.current.close();
            peerConnection.current = null;
        }

        iceCandidatesQueue.current = [];
        setLocalStream(null);
        setRemoteStream(null);
        setCallStatus('idle');
        setCallerInfo(null);
        activeCallId.current = null;
        localStreamRef.current = null;
        setStartTime(null);
        setCallDuration(0);
    };

    const toggleAudio = () => {
        if (localStreamRef.current) {
            localStreamRef.current.getAudioTracks().forEach(track => {
                track.enabled = !track.enabled;
            });
            setIsAudioEnabled(!isAudioEnabled);
        }
    };

    const toggleVideo = () => {
        if (localStreamRef.current) {
            localStreamRef.current.getVideoTracks().forEach(track => {
                track.enabled = !track.enabled;
            });
            setIsVideoEnabled(!isVideoEnabled);
        }
    };

    return (
        <CallContext.Provider value={{
            callStatus,
            callType,
            localStream,
            remoteStream,
            callerInfo,
            callDuration,
            startCall,
            answerCall,
            endCall,
            toggleAudio,
            toggleVideo,
            isAudioEnabled,
            isVideoEnabled,
            onlineUsers
        }}>
            {children}
        </CallContext.Provider>
    );
}

export function useCall() {
    const context = useContext(CallContext);
    if (context === undefined) {
        throw new Error('useCall must be used within a CallProvider');
    }
    return context;
}
