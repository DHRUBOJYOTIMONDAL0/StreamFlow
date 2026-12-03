import { io } from 'socket.io-client';
const configuredSocketUrl = import.meta.env.VITE_SOCKET_URL || import.meta.env.VITE_API_URL;
const SOCKET_URL = (configuredSocketUrl || 'https://streamflow-9ixc.onrender.com').replace(/\/$/, '');
export const socket = io(SOCKET_URL, {
  autoConnect: false,
  transports: ['websocket', 'polling'],
  reconnection: true,
  reconnectionAttempts: Infinity,
  reconnectionDelayMax: 5000,
  timeout: 10000
});

socket.on('connect_error', error => {
  console.error(`StreamFlow Socket.IO connection failed at ${SOCKET_URL}:`, error.message);
});
