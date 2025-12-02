'use client';

import React from 'react';
import { Phone, PhoneOff, Video } from 'lucide-react';
import { useCall } from '@/context/CallContext';

export default function IncomingCall() {
    const { answerCall, endCall, callerInfo, callType } = useCall();

    return (
        <div className="fixed inset-0 z-[100] bg-black/80 backdrop-blur-sm flex items-center justify-center animate-in fade-in zoom-in duration-300">
            <div className="bg-[#111111] border border-white/10 p-8 rounded-3xl shadow-2xl w-full max-w-md flex flex-col items-center relative overflow-hidden">
                {/* Ambient Glow */}
                <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full h-32 bg-blue-500/20 blur-[60px] rounded-full pointer-events-none" />

                <div className="relative z-10 flex flex-col items-center">
                    <div className="w-24 h-24 rounded-full bg-zinc-800 flex items-center justify-center mb-6 border-4 border-zinc-900 shadow-xl relative">
                        <span className="text-4xl font-bold text-white">
                            {callerInfo?.username?.[0]?.toUpperCase() || 'U'}
                        </span>
                        <div className="absolute inset-0 rounded-full border border-white/10 animate-ping opacity-20" />
                    </div>

                    <h2 className="text-2xl font-bold text-white mb-2">
                        {callerInfo?.full_name || callerInfo?.username || 'Unknown User'}
                    </h2>
                    <p className="text-gray-400 mb-10 flex items-center gap-2">
                        Incoming {callType} call...
                    </p>

                    <div className="flex items-center gap-8 w-full justify-center">
                        <button
                            onClick={endCall}
                            className="flex flex-col items-center gap-2 group"
                        >
                            <div className="w-16 h-16 rounded-full bg-red-500/10 text-red-500 flex items-center justify-center border border-red-500/20 group-hover:bg-red-500 group-hover:text-white transition-all duration-300 shadow-lg shadow-red-900/20">
                                <PhoneOff className="w-6 h-6" />
                            </div>
                            <span className="text-sm text-gray-500 group-hover:text-red-400 transition-colors">Decline</span>
                        </button>

                        <button
                            onClick={answerCall}
                            className="flex flex-col items-center gap-2 group"
                        >
                            <div className="w-16 h-16 rounded-full bg-green-500 text-white flex items-center justify-center shadow-lg shadow-green-900/30 group-hover:scale-110 group-hover:shadow-green-500/40 transition-all duration-300 animate-pulse">
                                {callType === 'video' ? <Video className="w-6 h-6" /> : <Phone className="w-6 h-6" />}
                            </div>
                            <span className="text-sm text-gray-500 group-hover:text-green-400 transition-colors">Accept</span>
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}
