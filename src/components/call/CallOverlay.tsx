'use client';

import React from 'react';
import { useCall } from '@/context/CallContext';
import CallInterface from './CallInterface';
import IncomingCall from './IncomingCall';

export default function CallOverlay() {
    const { callStatus } = useCall();

    if (callStatus === 'idle') return null;

    if (callStatus === 'incoming') {
        return <IncomingCall />;
    }

    if (callStatus === 'outgoing' || callStatus === 'connected') {
        return <CallInterface />;
    }

    return null;
}
