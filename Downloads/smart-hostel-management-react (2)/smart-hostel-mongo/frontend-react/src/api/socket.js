import { io } from 'socket.io-client';

// One shared socket connection for the whole app (created lazily, reused
// across every component that calls this). Avoids each dashboard opening
// its own separate WebSocket connection.
let socket = null;

export function getSocket() {
  if (!socket) {
    socket = io({ autoConnect: true });
  }
  return socket;
}
