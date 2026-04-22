import { io } from "socket.io-client";
let socket = null;
const URL = import.meta.env.VITE_API_URL || (typeof window !== "undefined" ? window.location.origin : undefined);
export function connectSocket() {
  if (socket && socket.connected) return socket;
  socket = io(URL, { transports: ["websocket", "polling"], autoConnect: true });
  socket.on("connect_error", (err) => {
    console.error("[socket] connect_error:", err?.message || err);
  });
  socket.on("reconnect_error", (err) => {
    console.error("[socket] reconnect_error:", err?.message || err);
  });
  return socket;
}
export function disconnectSocket() {
  if (socket) {
    socket.disconnect();
    socket = null;
  }
}