import React, { createContext, useContext, useEffect } from 'react';
import { Client } from '@stomp/stompjs';
import SockJS from 'sockjs-client';
import { API_BASE_URL } from '../lib/config';
import { useAuth } from './AuthContext';

interface PresenceContextValue {
  connected: boolean;
}

const PresenceContext = createContext<PresenceContextValue>({ connected: false });

export function PresenceProvider({ children }: { children: React.ReactNode }) {
  const { isLoaded, isSignedIn, backendUser, getToken } = useAuth();
  const [connected, setConnected] = React.useState(false);

  useEffect(() => {
    if (!isLoaded || !isSignedIn || !backendUser) {
      setConnected(false);
      return;
    }

    let cancelled = false;
    let client: Client | null = null;

    async function connect() {
      const token = await getToken();
      if (!token || cancelled) return;

      client = new Client({
        webSocketFactory: () => new SockJS(`${API_BASE_URL}/ws`),
        connectHeaders: { Authorization: `Bearer ${token}` },
        heartbeatIncoming: 10000,
        heartbeatOutgoing: 10000,
        reconnectDelay: 5000,
        onConnect: () => {
          if (!cancelled) setConnected(true);
        },
        onDisconnect: () => {
          if (!cancelled) setConnected(false);
        },
        onWebSocketClose: () => {
          if (!cancelled) setConnected(false);
        },
      });
      client.activate();
    }

    connect();

    const handlePageHide = () => {
      try {
        client?.deactivate();
      } catch {
        // ignore
      }
    };
    window.addEventListener('pagehide', handlePageHide);

    return () => {
      cancelled = true;
      window.removeEventListener('pagehide', handlePageHide);
      try {
        client?.deactivate();
      } catch {
        // ignore
      }
      setConnected(false);
    };
  }, [isLoaded, isSignedIn, backendUser, getToken]);

  return <PresenceContext.Provider value={{ connected }}>{children}</PresenceContext.Provider>;
}

export function usePresence(): PresenceContextValue {
  return useContext(PresenceContext);
}
