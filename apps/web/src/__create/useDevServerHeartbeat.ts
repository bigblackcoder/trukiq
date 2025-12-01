'use client';

import { useEffect, useRef } from 'react';

export function useDevServerHeartbeat() {
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    // Only run in development/browser environment
    if (typeof window === 'undefined') return;
    if (process.env.NODE_ENV === 'production') return;

    // Simple interval-based heartbeat as a replacement for react-idle-timer
    // This keeps the dev server alive when the user is active
    const heartbeat = () => {
      fetch('/', {
        method: 'GET',
      }).catch(() => {
        // this is a no-op, we just want to keep the dev server alive
      });
    };

    // Send heartbeat every 3 minutes
    intervalRef.current = setInterval(heartbeat, 60_000 * 3);

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    };
  }, []);
}
