import { useCallback, useEffect, useRef, useState } from 'react';
import type { AuctionSnapshot, AuthSession, PublicBootstrapInfo, RoleType } from '../types/auction';

const SESSION_STORAGE_KEY = 'zbsm_auction_session_v1';

export type ConnectionState = 'connected' | 'reconnecting' | 'disconnected';

export function useAuctionSync() {
  const [bootstrap, setBootstrap] = useState<PublicBootstrapInfo | null>(null);
  const [session, setSession] = useState<AuthSession | null>(() => {
    try {
      const raw = sessionStorage.getItem(SESSION_STORAGE_KEY);
      return raw ? (JSON.parse(raw) as AuthSession) : null;
    } catch {
      return null;
    }
  });
  const [snapshot, setSnapshot] = useState<AuctionSnapshot | null>(null);
  const [connectionState, setConnectionState] = useState<ConnectionState>('disconnected');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isLoggingIn, setIsLoggingIn] = useState(false);

  const wsRef = useRef<WebSocket | null>(null);
  const reconnectTimerRef = useRef<number | null>(null);
  const reconnectAttemptRef = useRef(0);

  const fetchBootstrap = useCallback(async () => {
    try {
      const res = await fetch('/api/bootstrap');
      if (res.ok) {
        const data = (await res.json()) as PublicBootstrapInfo;
        setBootstrap(data);
      }
    } catch {
      // Ignore transient network errors during boot
    }
  }, []);

  useEffect(() => {
    void fetchBootstrap();
  }, [fetchBootstrap]);

  const logout = useCallback(() => {
    if (reconnectTimerRef.current !== null) {
      window.clearTimeout(reconnectTimerRef.current);
      reconnectTimerRef.current = null;
    }
    if (wsRef.current) {
      wsRef.current.close(1000, 'Logout');
      wsRef.current = null;
    }
    sessionStorage.removeItem(SESSION_STORAGE_KEY);
    setSession(null);
    setSnapshot(null);
    setConnectionState('disconnected');
    setErrorMessage(null);
    void fetchBootstrap();
  }, [fetchBootstrap]);

  const login = useCallback(
    async (role: RoleType, pin: string, teamId?: string): Promise<boolean> => {
      setIsLoggingIn(true);
      setErrorMessage(null);
      try {
        const res = await fetch('/api/auth/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ role, pin, teamId }),
        });
        const data = (await res.json()) as AuthSession & { error?: string };
        if (!res.ok) {
          setErrorMessage(data.error || 'Authentication failed.');
          return false;
        }
        sessionStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(data));
        setSession(data);
        return true;
      } catch {
        setErrorMessage('Unable to reach auction server. Please try again.');
        return false;
      } finally {
        setIsLoggingIn(false);
      }
    },
    [],
  );

  // Verify stored session & maintain live WebSocket connection
  useEffect(() => {
    if (!session?.token) return;

    let cancelled = false;

    const connect = () => {
      if (cancelled) return;
      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const wsUrl = `${protocol}//${window.location.host}/ws?token=${encodeURIComponent(session.token)}`;
      const ws = new WebSocket(wsUrl);
      wsRef.current = ws;

      ws.onopen = () => {
        if (cancelled) {
          ws.close();
          return;
        }
        reconnectAttemptRef.current = 0;
        setConnectionState('connected');
      };

      ws.onmessage = (event) => {
        try {
          const msg = JSON.parse(event.data as string) as {
            type: string;
            payload?: AuctionSnapshot;
            timerSeconds?: number;
            message?: string;
          };
          if (msg.type === 'state:sync' && msg.payload) {
            setSnapshot(msg.payload);
          } else if (msg.type === 'timer:tick' && typeof msg.timerSeconds === 'number') {
            setSnapshot((prev) =>
              prev
                ? {
                    ...prev,
                    auction: {
                      ...prev.auction,
                      timerSeconds: msg.timerSeconds!,
                    },
                  }
                : prev,
            );
          } else if (msg.type === 'action:error' && msg.message) {
            setErrorMessage(msg.message);
          }
        } catch {
          // Ignore malformed frame
        }
      };

      ws.onclose = (event) => {
        if (cancelled) return;
        if (event.code === 4001) {
          // Token expired or invalidated after server secret change
          logout();
          setErrorMessage('Session expired or PIN invalidated. Please sign in again.');
          return;
        }
        setConnectionState('reconnecting');
        const delay = Math.min(5000, 1000 * 2 ** reconnectAttemptRef.current);
        reconnectAttemptRef.current += 1;
        reconnectTimerRef.current = window.setTimeout(connect, delay);
      };
    };

    // Immediate initial REST fetch so UI renders without waiting for WS handshake
    fetch('/api/state', {
      headers: { Authorization: `Bearer ${session.token}` },
    })
      .then(async (res) => {
        if (res.status === 401) {
          logout();
          return;
        }
        if (res.ok) {
          const data = (await res.json()) as AuctionSnapshot;
          if (!cancelled) setSnapshot(data);
        }
      })
      .catch(() => {
        // WS will retry
      });

    connect();

    return () => {
      cancelled = true;
      if (reconnectTimerRef.current !== null) {
        window.clearTimeout(reconnectTimerRef.current);
        reconnectTimerRef.current = null;
      }
      if (wsRef.current) {
        wsRef.current.close(1000, 'Cleanup');
        wsRef.current = null;
      }
    };
  }, [session?.token, logout]);

  const sendAction = useCallback(
    async (type: string, payload: Record<string, unknown> = {}): Promise<boolean> => {
      if (!session?.token) return false;
      setErrorMessage(null);

      try {
        const res = await fetch('/api/action', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${session.token}`,
          },
          body: JSON.stringify({ type, payload }),
        });
        if (res.status === 401) {
          logout();
          setErrorMessage('Session expired or PIN updated. Please sign in again.');
          return false;
        }
        const data = (await res.json()) as {
          ok?: boolean;
          error?: string;
          snapshot?: AuctionSnapshot;
        };
        if (!res.ok) {
          setErrorMessage(data.error || 'Action rejected by server.');
          return false;
        }
        if (data.snapshot) {
          setSnapshot(data.snapshot);
        }
        return true;
      } catch {
        setErrorMessage('Connection lost while sending command.');
        return false;
      }
    },
    [session?.token, logout],
  );

  const clearError = useCallback(() => setErrorMessage(null), []);

  return {
    bootstrap,
    session,
    snapshot,
    connectionState,
    errorMessage,
    isLoggingIn,
    login,
    logout,
    sendAction,
    clearError,
  };
}
