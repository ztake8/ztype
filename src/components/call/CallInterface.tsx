'use client';

import React, { useEffect, useRef } from 'react';
import { Mic, MicOff, Video, VideoOff, PhoneOff, User as UserIcon } from 'lucide-react';
import { useCall } from '@/context/CallContext';

export default function CallInterface() {
    const {
        localStream,
        remoteStream,
        endCall,
        toggleAudio,
        toggleVideo,
        isAudioEnabled,
        isVideoEnabled,
        callType,
        callerInfo,
        callDuration,
        callStatus
    } = useCall();

    const localVideoRef = useRef<HTMLVideoElement>(null);
    const remoteVideoRef = useRef<HTMLVideoElement>(null);

    useEffect(() => {
        if (localVideoRef.current && localStream) {
            localVideoRef.current.srcObject = localStream;
        }
    }, [localStream, isVideoEnabled]);

    useEffect(() => {
        if (remoteVideoRef.current && remoteStream) {
            remoteVideoRef.current.srcObject = remoteStream;
        }
    }, [remoteStream]);

    const formatDuration = (seconds: number) => {
        const mins = Math.floor(seconds / 60);
        const secs = seconds % 60;
        return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
    };

    return (
        <div className="fixed inset-0 z-[100] bg-black flex flex-col items-center justify-center overflow-hidden animate-in fade-in duration-300">
            {/* Background Effects */}
            <div className="absolute inset-0 pointer-events-none overflow-hidden">
                <div className="absolute top-[-20%] left-[-20%] w-[60%] h-[60%] bg-purple-900/20 rounded-full blur-[120px] animate-pulse" />
                <div className="absolute bottom-[-20%] right-[-20%] w-[60%] h-[60%] bg-blue-900/20 rounded-full blur-[120px] animate-pulse" style={{ animationDelay: '2s' }} />
            </div>

            {/* Main Content Area */}
            <div className="absolute inset-0 w-full h-full flex items-center justify-center">
                {callType === 'video' ? (
                    // Video Call Layout
                    remoteStream && callStatus === 'connected' ? (
                        <video
                            ref={remoteVideoRef}
                            autoPlay
                            playsInline
                            className="w-full h-full object-cover"
                        />
                    ) : (
                        <div className="flex flex-col items-center justify-center">
                            <div className="w-32 h-32 rounded-full bg-zinc-800 flex items-center justify-center mb-6 animate-pulse border-4 border-zinc-900 shadow-2xl">
                                <span className="text-4xl font-bold text-white">
                                    {callerInfo?.username?.[0]?.toUpperCase() || 'U'}
                                </span>
                            </div>
                            <p className="text-gray-400 text-lg font-medium tracking-wide">
                                {callStatus === 'outgoing' ? 'Calling...' :
                                    callStatus === 'ringing' ? 'Ringing...' :
                                        'Connecting...'}
                            </p>
                        </div>
                    )
                ) : (
                    // Audio Call Layout (Avatar / Waveform)
                    <div className="flex flex-col items-center justify-center z-10">
                        <div className="relative">
                            {/* Pulsing Rings */}
                            <div className="absolute inset-0 rounded-full bg-blue-500/20 animate-ping" style={{ animationDuration: '2s' }} />
                            <div className="absolute inset-0 rounded-full bg-purple-500/20 animate-ping" style={{ animationDuration: '3s', animationDelay: '0.5s' }} />

                            {/* Avatar */}
                            <div className="w-40 h-40 rounded-full bg-gradient-to-br from-zinc-800 to-zinc-900 flex items-center justify-center border-4 border-white/5 shadow-2xl relative z-10">
                                {callerInfo?.avatar_url ? (
                                    <img src={callerInfo.avatar_url} alt="User" className="w-full h-full rounded-full object-cover" />
                                ) : (
                                    <span className="text-5xl font-bold text-white">
                                        {callerInfo?.username?.[0]?.toUpperCase() || <UserIcon className="w-16 h-16 text-gray-400" />}
                                    </span>
                                )}
                            </div>
                        </div>

                        <h2 className="mt-8 text-3xl font-bold text-white tracking-tight">
                            {callerInfo?.full_name || callerInfo?.username || 'Unknown User'}
                        </h2>

                        <p className="mt-2 text-blue-400 font-medium text-lg">
                            {callStatus === 'connected' ? formatDuration(callDuration) :
                                callStatus === 'ringing' ? 'Ringing...' :
                                    callStatus === 'outgoing' ? 'Calling...' : 'Connecting...'}
                        </p>
                    </div>
                )}
            </div>

            {/* Local Video (PiP) - Only for Video Calls */}
            {callType === 'video' && (
                <div className="absolute top-6 right-6 w-32 h-48 md:w-48 md:h-72 bg-black rounded-2xl overflow-hidden shadow-2xl border border-white/10 z-20 transition-all hover:scale-105">
                    <video
                        ref={localVideoRef}
                        autoPlay
                        playsInline
                        muted
                        className={`w-full h-full object-cover ${!isVideoEnabled ? 'hidden' : ''}`}
                    />
                    {!isVideoEnabled && (
                        <div className="w-full h-full flex items-center justify-center bg-zinc-800">
                            <VideoOff className="w-8 h-8 text-gray-500" />
                        </div>
                    )}
                </div>
            )}

            {/* Controls Overlay */}
            <div className="absolute bottom-12 left-0 right-0 flex justify-center items-center gap-6 z-30">
                <div className="flex items-center gap-6 p-6 bg-black/40 backdrop-blur-xl rounded-full border border-white/10 shadow-2xl">
                    <button
                        onClick={toggleAudio}
                        className={`p-4 rounded-full transition-all duration-200 ${isAudioEnabled
                            ? 'bg-white/10 hover:bg-white/20 text-white'
                            : 'bg-red-500/20 text-red-500 hover:bg-red-500/30'
                            }`}
                    >
                        {isAudioEnabled ? <Mic className="w-6 h-6" /> : <MicOff className="w-6 h-6" />}
                    </button>

                    <button
                        onClick={endCall}
                        className="p-6 bg-red-500 hover:bg-red-600 rounded-full text-white shadow-lg shadow-red-900/50 transform hover:scale-110 transition-all duration-200"
                    >
                        <PhoneOff className="w-8 h-8" />
                    </button>

                    {callType === 'video' && (
                        <button
                            onClick={toggleVideo}
                            className={`p-4 rounded-full transition-all duration-200 ${isVideoEnabled
                                ? 'bg-white/10 hover:bg-white/20 text-white'
                                : 'bg-red-500/20 text-red-500 hover:bg-red-500/30'
                                }`}
                        >
                            {isVideoEnabled ? <Video className="w-6 h-6" /> : <VideoOff className="w-6 h-6" />}
                        </button>
                    )}
                </div>
            </div>
        </div>
    );
}
