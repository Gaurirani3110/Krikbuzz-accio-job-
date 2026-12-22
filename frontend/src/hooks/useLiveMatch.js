import { useEffect, useRef, useState, useCallback } from 'react';
import { apiRequest, wsUrl } from '../lib/api';

export function useLiveMatch(matchId) {
  const [match, setMatch] = useState(null);
  const [balls, setBalls] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [wsStatus, setWsStatus] = useState('connecting');
  const lastSeqRef = useRef(0);
  const wsRef = useRef(null);
  const retryRef = useRef(0);
  const mountedRef = useRef(true);

  const mergeBall = useCallback((ball) => {
    if (!ball || ball.type !== 'ball' || typeof ball.seq !== 'number') return;
    setBalls((prev) => {
      if (prev.some((b) => b.seq === ball.seq)) return prev;
      const next = [...prev, ball].sort((a, b) => a.seq - b.seq);
      return next;
    });
    if (ball.seq > lastSeqRef.current) lastSeqRef.current = ball.seq;
    // update match score snapshot from ball
    setMatch((prev) => {
      if (!prev) return prev;
      const next = { ...prev };
      if (ball.scoreAfter) {
        const bt = ball.scoreAfter.battingTeam || ball.battingTeam;
        next.score = { ...(prev.score || {}), [bt]: {
          ...(prev.score?.[bt] || {}),
          runs: ball.scoreAfter.runs,
          wickets: ball.scoreAfter.wickets,
          overs: ball.scoreAfter.overs,
          runRate: ball.scoreAfter.runRate,
        }};
        next.battingTeam = ball.battingTeam;
        next.bowlingTeam = ball.bowlingTeam;
        next.innings = ball.innings;
        next.currentOver = ball.over;
        next.currentBallInOver = (ball.scoreAfter.overs || '0.0').split('.').map(Number)[1] || 0;
      }
      return next;
    });
  }, []);

  const loadInitial = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [m, b] = await Promise.all([
        apiRequest(`/api/matches/${matchId}`),
        apiRequest(`/api/matches/${matchId}/balls?since=0`),
      ]);
      if (!mountedRef.current) return;
      setMatch(m);
      const list = (b.balls || []).sort((a, c) => a.seq - c.seq);
      setBalls(list);
      lastSeqRef.current = list.length ? list[list.length - 1].seq : 0;
    } catch (e) {
      if (!mountedRef.current) return;
      setError(e.message || 'Failed to load match');
    } finally {
      if (mountedRef.current) setLoading(false);
    }
  }, [matchId]);

  useEffect(() => {
    mountedRef.current = true;
    loadInitial();
    return () => { mountedRef.current = false; };
  }, [loadInitial]);

  useEffect(() => {
    if (!matchId) return;
    let closedByUs = false;

    function connect() {
      setWsStatus(retryRef.current > 0 ? 'reconnecting' : 'connecting');
      const ws = new WebSocket(wsUrl(matchId, lastSeqRef.current));
      wsRef.current = ws;

      ws.onopen = () => {
        if (!mountedRef.current) return;
        setWsStatus('live');
        retryRef.current = 0;
      };

      ws.onmessage = (evt) => {
        try {
          const msg = JSON.parse(evt.data);
          if (msg?.type === 'ball') {
            mergeBall(msg);
          } else if (msg?.type === 'ai_commentary') {
            setBalls((prev) => prev.map((b) => b.seq === msg.seq ? { ...b, aiCommentary: msg.aiCommentary } : b));
          } else if (msg?.type === 'chat') {
            // handled by fan zone page if needed
          }
        } catch {
          // ignore bad messages
        }
      };

      ws.onclose = () => {
        if (closedByUs || !mountedRef.current) return;
        setWsStatus('reconnecting');
        const delay = Math.min(1000 * Math.pow(2, retryRef.current), 8000);
        retryRef.current += 1;
        setTimeout(() => { if (mountedRef.current && !closedByUs) connect(); }, delay);
      };

      ws.onerror = () => {
        try { ws.close(); } catch {}
      };
    }

    connect();
    return () => {
      closedByUs = true;
      try { wsRef.current?.close(); } catch {}
    };
  }, [matchId, mergeBall]);

  // Refresh match meta occasionally (status/innings/target)
  useEffect(() => {
    const t = setInterval(async () => {
      try {
        const m = await apiRequest(`/api/matches/${matchId}`);
        if (mountedRef.current) setMatch(m);
      } catch {}
    }, 10000);
    return () => clearInterval(t);
  }, [matchId]);

  return { match, balls, loading, error, wsStatus, reload: loadInitial, lastSeq: lastSeqRef.current };
}
