import { createContext, useEffect, useState, useContext } from 'react';
import { io } from 'socket.io-client';
import { useAuth } from './AuthContext';

const SocketContext = createContext();

export const useSocket = () => useContext(SocketContext);

export const SocketProvider = ({ children }) => {
  const [socket, setSocket] = useState(null);
  const { user } = useAuth();

  useEffect(() => {
    // Start with polling to prevent initial connection errors, it will upgrade to websocket automatically
    const newSocket = io('/', {
      auth: { token: localStorage.getItem('token') },
      transports: ['polling', 'websocket'],
    });

    newSocket.on('connect', () => {
      console.log('[Socket] Connected:', newSocket.id);
    });

    newSocket.on('connect_error', (err) => {
      console.error('[Socket] Connection error:', err.message);
    });

    setSocket(newSocket);
    return () => newSocket.close();
  }, []);

  // Dynamically update auth token on socket whenever user state changes
  useEffect(() => {
    if (socket) {
      socket.auth = { token: localStorage.getItem('token') };
      socket.disconnect().connect();
    }
  }, [user, socket]);

  return (
    <SocketContext.Provider value={socket}>
      {children}
    </SocketContext.Provider>
  );
};
