import { useEffect, useState } from 'react';
import { io } from 'socket.io-client';

const SOCKET_URL = import.meta.env.VITE_API_URL || "http://localhost:4000";

let socketInstance = null;

export const getSocket = () => {
    if (!socketInstance) {
        socketInstance = io(SOCKET_URL, {
            transports: ['websocket', 'polling'],
            autoConnect: true,
        });
        
        socketInstance.on('connect', () => {
            console.log('Socket connected:', socketInstance.id);
        });

        socketInstance.on('disconnect', () => {
            console.log('Socket disconnected');
        });
    }
    return socketInstance;
};

export default function useSocket() {
    const [socket, setSocket] = useState(null);

    useEffect(() => {
        const s = getSocket();
        setSocket(s);
        
        // We don't forcefully disconnect on unmount if we are sharing the instance,
        // but we can cleanup specific listeners inside the consuming components
        return () => {};
    }, []);

    return socket;
}
