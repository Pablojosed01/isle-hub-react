import { useEffect, useRef, useState } from "react";

export interface PlayerDino {
  species: string;
  growth: number;
  health: number;
  healthMax: number;
  stamina: number;
  hunger: number;
  water: number;
  mutations: {
    primary:   string[];
    inherited: string[];
    breeding:  string[];
  };
  isPrime:       boolean;
  primeEligible: boolean;
}

export interface TrackerPlayer {
  name: string;
  steamId: string;
  dino?: PlayerDino | null;
}

export interface TrackerState {
  rconConnected: boolean;
  playerCount: number;
  maxPlayers: number;
  players: TrackerPlayer[];
  serverName: string;
  timestamp: number;
}

const DEFAULT_STATE: TrackerState = {
  rconConnected: false,
  playerCount:   0,
  maxPlayers:    100,
  players:       [],
  serverName:    "The Pit",
  timestamp:     0,
};

const WS_URL = (() => {
  const api = import.meta.env.VITE_API_URL ?? "http://localhost:4000";
  return api.replace(/^http/, "ws") + "/tracker";
})();

const RECONNECT_DELAY_MS = 5000;

export function useTrackerSocket() {
  const [state, setState]       = useState<TrackerState>(DEFAULT_STATE);
  const [wsOnline, setWsOnline] = useState(false);
  const [isConnecting, setIsConnecting] = useState(true);
  const wsRef    = useRef<WebSocket | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const mounted  = useRef(true);
  const firstConnect = useRef(true);

  function connect() {
    if (!mounted.current) return;

    const ws = new WebSocket(WS_URL);
    wsRef.current = ws;

    ws.onopen = () => {
      if (!mounted.current) { ws.close(); return; }
      setWsOnline(true);
      setIsConnecting(false);
      firstConnect.current = false;
      if (timerRef.current) { clearTimeout(timerRef.current); timerRef.current = null; }
    };

    ws.onmessage = (evt) => {
      try {
        const msg = JSON.parse(evt.data as string);
        if (msg.type === "tracker:update") {
          const { type: _t, ...data } = msg;
          setState(data as TrackerState);
        }
      } catch { /* ignore malformed messages */ }
    };

    ws.onclose = () => {
      setWsOnline(false);
      if (firstConnect.current) { setIsConnecting(false); firstConnect.current = false; }
      if (mounted.current) {
        timerRef.current = setTimeout(connect, RECONNECT_DELAY_MS);
      }
    };

    ws.onerror = () => {
      ws.close();
    };
  }

  useEffect(() => {
    mounted.current = true;
    connect();
    return () => {
      mounted.current = false;
      if (timerRef.current) clearTimeout(timerRef.current);
      wsRef.current?.close();
    };
  }, []);

  return { state, wsOnline, isConnecting };
}
