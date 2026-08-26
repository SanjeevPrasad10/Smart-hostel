import { useEffect } from 'react';
import { getSocket } from '../api/socket';

// Usage: useSocketEvent('complaint:update', (data) => { ... })
// Subscribes on mount, unsubscribes on unmount -- keeps components from
// leaking listeners when they re-render or unmount.
export function useSocketEvent(eventName, handler) {
  useEffect(() => {
    const socket = getSocket();
    socket.on(eventName, handler);
    return () => socket.off(eventName, handler);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [eventName]);
}
