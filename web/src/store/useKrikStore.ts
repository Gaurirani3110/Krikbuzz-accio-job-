'use client';

import { create } from 'zustand';
import { apiRequest, clearToken, getToken, setToken, wsUrl } from '@/lib/api';
import type {
  AskEntry, Ball, ChatMessage, InningsSummary, LeaderboardRow, Match, Prediction,
  ScorecardInnings, User,
} from '@/lib/types';
import { useUiStore } from './useUiStore';

type WsStatus = 'idle' | 'connecting' | 'live' | 'reconnecting';

export interface Prefs {
  chatEnabled: boolean;
  aiEnabled: boolean;
  reduceMotion: boolean;
  readAloud: boolean;
}

export interface LastBallEvent {
  ball: Ball;
  key: number;
  animate: boolean;
}

interface KrikState {
  user: User | null;
  token: string | null;
  authReady: boolean;
  authLoading: boolean;

  prefs: Prefs;
  prefsReady: boolean;

  match: Match | null;
  balls: Ball[];
  scorecard: ScorecardInnings[];
  chat: ChatMessage[];
  leaderboard: LeaderboardRow[];
  summaries: InningsSummary[];
  myPredictions: Prediction[];
  loading: boolean;
  error: string;
  wsStatus: WsStatus;
  lastSeq: number;
  lastBallEvent: LastBallEvent | null;
  lastUpdated: number | null;
  offline: boolean;
  resetNotice: { show: boolean; ts: number };
  askHistory: AskEntry[];

  pushStatus: { configured: boolean; publicKey: string | null };
  pushEnabled: boolean;
  pushPromptDismissed: boolean;

  initAuth: () => Promise<void>;
  login: (email: string, password: string) => Promise<User>;
  signup: (name: string, email: string, password: string) => Promise<User>;
  joinDemo: () => Promise<User>;
  loginAdminDemo: () => Promise<User>;
  logout: () => void;
  initPrefs: () => void;
  setPref: <K extends keyof Prefs>(key: K, value: Prefs[K]) => void;

  startLive: (matchId?: string) => void;
  stopLive: () => void;
  reconnectNow: () => void;
  loadInitial: (matchId: string) => Promise<void>;
  refreshAux: () => Promise<void>;
  fetchScorecard: () => Promise<void>;
  fetchLeaderboard: () => Promise<void>;
  fetchMyPredictions: () => Promise<void>;
  fetchSummaries: () => Promise<void>;
  fetchPushStatus: () => Promise<void>;
  setOffline: (offline: boolean) => void;
  hideResetNotice: () => void;
  dismissPushPrompt: () => void;
  setPushEnabled: (enabled: boolean) => void;

  mergeBall: (ball: Ball, animate: boolean) => void;
  applyMatchUpdate: (match: Match) => void;
  handleReset: (msg: { cycle?: number | null; resetAt?: string }) => void;

  submitPrediction: (bucket: '0-5' | '6-10' | '11+') => Promise<Prediction>;
  sendChat: (text: string) => Promise<ChatMessage>;
  askQuestion: (question: string) => Promise<void>;
  resetDemo: () => Promise<void>;
  simulate: () => Promise<void>;
}

const DEFAULT_PREFS: Prefs = { chatEnabled: true, aiEnabled: true, reduceMotion: false, readAloud: false };
const MATCH_ID = 'demo';

let socket: WebSocket | null = null;
let reconnectTimer: ReturnType<typeof setTimeout> | null = null;
let pollTimer: ReturnType<typeof setInterval> | null = null;
let suppressTimer: ReturnType<typeof setTimeout> | null = null;
let reconnectAttempt = 0;
let generation = 0;
let activeMatchId: string | null = null;
let suppressAnimation = true;
let eventKey = 0;
let askSeq = 0;
let wicketPromptShown = false;

function safeGet(key: string) {
  if (typeof window === 'undefined') return null;
  try { return window.localStorage.getItem(key); } catch { return null; }
}

function safeSet(key: string, value: string) {
  if (typeof window === 'undefined') return;
  try { window.localStorage.setItem(key, value); } catch { /* ignore */ }
}

function cacheScorecard(scorecard: ScorecardInnings[], match: Match | null) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem('kb_last_scorecard', JSON.stringify({ scorecard, matchId: match?.matchId || MATCH_ID, savedAt: Date.now(), match }));
    window.localStorage.setItem('kb_last_updated', String(Date.now()));
  } catch { /* ignore */ }
}

function addUniqueBall(prev: Ball[], ball: Ball) {
  if (!ball || ball.type !== 'ball' || typeof ball.seq !== 'number') return prev;
  if (prev.some(b => b.seq === ball.seq)) {
    return prev.map(b => (b.seq === ball.seq ? { ...b, ...ball } : b));
  }
  return [...prev, ball].sort((a, b) => a.seq - b.seq);
}

function addUniqueChat(prev: ChatMessage[], msg: ChatMessage) {
  if (!msg || !msg.id) return prev;
  if (prev.some(m => m.id === msg.id)) return prev;
  return [...prev, msg].sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()).slice(-200);
}

function applyReduceMotionAttr(value: boolean) {
  if (typeof document === 'undefined') return;
  document.documentElement.dataset.reduceMotion = value ? 'true' : 'false';
}

export const useKrikStore = create<KrikState>((set, get) => {
  function clearSocketTimers() {
    if (reconnectTimer) { clearTimeout(reconnectTimer); reconnectTimer = null; }
    if (suppressTimer) { clearTimeout(suppressTimer); suppressTimer = null; }
  }

  function stopPolling() {
    if (pollTimer) { clearInterval(pollTimer); pollTimer = null; }
  }

  function closeSocket() {
    clearSocketTimers();
    stopPolling();
    generation += 1;
    if (socket) {
      try { socket.onclose = null; socket.onerror = null; socket.onmessage = null; socket.onopen = null; socket.close(); } catch { /* ignore */ }
      socket = null;
    }
  }

  function startPolling(matchId: string, gen: number) {
    if (pollTimer) return;
    pollTimer = setInterval(async () => {
      if (gen !== generation) return;
      try {
        const state = get();
        const since = state.lastSeq;
        const [m, b] = await Promise.all([
          apiRequest<Match>(`/api/matches/${matchId}`),
          apiRequest<{ balls: Ball[] }>(`/api/matches/${matchId}/balls?since=${since}`),
        ]);
        if (gen !== generation) return;
        const prev = get().match;
        if (prev && m.cycle !== prev.cycle) {
          get().handleReset({ cycle: m.cycle });
        } else if (b.balls?.length) {
          for (const ball of b.balls) get().mergeBall(ball, false);
        }
        get().applyMatchUpdate(m);
      } catch { /* offline or server waking */ }
    }, 5000);
  }

  async function refreshAuxInternal() {
    const state = get();
    const id = state.match?.matchId || activeMatchId || MATCH_ID;
    const tasks: Promise<void>[] = [
      state.fetchScorecard(),
      state.fetchLeaderboard(),
      state.fetchSummaries(),
    ];
    if (state.token) tasks.push(state.fetchMyPredictions());
    const chatRes = apiRequest<ChatMessage[]>(`/api/matches/${id}/chat?limit=80`).then((msgs) => {
      set({ chat: Array.isArray(msgs) ? msgs : [] });
    }).catch(() => {});
    await Promise.allSettled([...tasks, chatRes]);
  }

  function connectSocket(matchId: string, gen: number) {
    if (gen !== generation) return;
    clearSocketTimers();
    stopPolling();
    const since = get().lastSeq;
    set({ wsStatus: reconnectAttempt > 0 ? 'reconnecting' : 'connecting' });
    let ws: WebSocket;
    try {
      ws = new WebSocket(wsUrl(matchId, since));
    } catch {
      set({ wsStatus: 'reconnecting' });
      reconnectTimer = setTimeout(() => {
        if (gen === generation) {
          reconnectAttempt += 1;
          connectSocket(matchId, gen);
        }
      }, 1500);
      return;
    }
    socket = ws;

    ws.onopen = () => {
      if (gen !== generation) return;
      reconnectAttempt = 0;
      stopPolling();
      set({ wsStatus: 'live', offline: false });
      suppressAnimation = true;
      suppressTimer = setTimeout(() => { suppressAnimation = false; }, 650);
    };

    ws.onmessage = (evt) => {
      if (gen !== generation) return;
      let msg: Record<string, unknown>;
      try { msg = JSON.parse(String(evt.data)); } catch { return; }
      switch (msg.type) {
        case 'ball':
          get().mergeBall(msg as unknown as Ball, !suppressAnimation);
          break;
        case 'ai_commentary': {
          const seq = Number(msg.seq);
          const note = String(msg.aiCommentary || '');
          set(state => ({
            balls: state.balls.map(b => (b.seq === seq ? { ...b, aiCommentary: note } : b)),
            lastBallEvent: state.lastBallEvent && state.lastBallEvent.ball.seq === seq
              ? { ...state.lastBallEvent, ball: { ...state.lastBallEvent.ball, aiCommentary: note } }
              : state.lastBallEvent,
          }));
          break;
        }
        case 'chat':
          if (msg.message) set(state => ({ chat: addUniqueChat(state.chat, msg.message as ChatMessage) }));
          break;
        case 'match_update':
          if (msg.match) get().applyMatchUpdate(msg.match as Match);
          break;
        case 'match_reset':
          get().handleReset({ cycle: msg.cycle as number | null | undefined, resetAt: msg.resetAt as string | undefined });
          break;
        case 'innings_summary': {
          const summary = {
            matchId: String(msg.matchId || matchId),
            innings: Number(msg.innings || 1),
            summary: String(msg.summary || ''),
            highlights: Array.isArray(msg.highlights) ? (msg.highlights as string[]) : [],
            source: (msg.source as 'rules' | 'gemini') || 'rules',
          } as InningsSummary;
          set(state => ({
            summaries: [...state.summaries.filter(s => s.innings !== summary.innings), summary].sort((a, b) => a.innings - b.innings),
          }));
          break;
        }
        default:
          break;
      }
    };

    ws.onclose = () => {
      if (gen !== generation) return;
      socket = null;
      set({ wsStatus: 'reconnecting' });
      startPolling(matchId, gen);
      const delay = Math.min(1000 * 2 ** reconnectAttempt, 8000);
      reconnectAttempt += 1;
      reconnectTimer = setTimeout(() => {
        if (gen === generation) connectSocket(matchId, gen);
      }, delay);
    };

    ws.onerror = () => {
      try { ws.close(); } catch { /* ignore */ }
    };
  }

  return {
    user: null,
    token: null,
    authReady: false,
    authLoading: false,
    prefs: DEFAULT_PREFS,
    prefsReady: false,
    match: null,
    balls: [],
    scorecard: [],
    chat: [],
    leaderboard: [],
    summaries: [],
    myPredictions: [],
    loading: true,
    error: '',
    wsStatus: 'idle',
    lastSeq: 0,
    lastBallEvent: null,
    lastUpdated: null,
    offline: false,
    resetNotice: { show: false, ts: 0 },
    askHistory: [],
    pushStatus: { configured: false, publicKey: null },
    pushEnabled: false,
    pushPromptDismissed: false,

    initAuth: async () => {
      const token = getToken();
      if (!token) {
        set({ authReady: true, authLoading: false });
        return;
      }
      let cached: User | null = null;
      try { cached = JSON.parse(safeGet('kb_user') || 'null') as User | null; } catch { cached = null; }
      set({ token, user: cached, authLoading: true });
      try {
        const user = await apiRequest<User>('/api/auth/me', { token });
        set({ user, authReady: true, authLoading: false });
        safeSet('kb_user', JSON.stringify(user));
        void get().fetchMyPredictions();
      } catch (e) {
        const status = (e as { status?: number })?.status;
        if (status === 401) {
          clearToken();
          try { window.localStorage.removeItem('kb_user'); } catch { /* ignore */ }
          set({ token: null, user: null, myPredictions: [], authReady: true, authLoading: false });
        } else {
          // Offline or server waking up: keep the cached session.
          set({ authReady: true, authLoading: false });
        }
      }
    },

    login: async (email, password) => {
      set({ authLoading: true });
      try {
        const data = await apiRequest<{ token: string; user: User }>('/api/auth/login', {
          method: 'POST', body: { email, password }, token: null,
        });
        setToken(data.token);
        safeSet('kb_user', JSON.stringify(data.user));
        set({ token: data.token, user: data.user, authLoading: false, authReady: true });
        void get().fetchMyPredictions();
        void get().fetchLeaderboard();
        return data.user;
      } catch (e) {
        set({ authLoading: false });
        throw e;
      }
    },

    signup: async (name, email, password) => {
      set({ authLoading: true });
      try {
        const data = await apiRequest<{ token: string; user: User }>('/api/auth/signup', {
          method: 'POST', body: { name, email, password }, token: null,
        });
        setToken(data.token);
        safeSet('kb_user', JSON.stringify(data.user));
        set({ token: data.token, user: data.user, authLoading: false, authReady: true });
        void get().fetchMyPredictions();
        void get().fetchLeaderboard();
        return data.user;
      } catch (e) {
        set({ authLoading: false });
        throw e;
      }
    },

    joinDemo: async () => {
      set({ authLoading: true });
      try {
        const data = await apiRequest<{ token: string; user: User }>('/api/auth/demo', {
          method: 'POST', token: null,
        });
        setToken(data.token);
        safeSet('kb_user', JSON.stringify(data.user));
        set({ token: data.token, user: data.user, authLoading: false, authReady: true, myPredictions: [] });
        void get().fetchMyPredictions();
        void get().fetchLeaderboard();
        return data.user;
      } catch (e) {
        set({ authLoading: false });
        throw e;
      }
    },

    loginAdminDemo: async () => {
      set({ authLoading: true });
      try {
        const data = await apiRequest<{ token: string; user: User }>('/api/auth/admin-demo', {
          method: 'POST', token: null,
        });
        setToken(data.token);
        safeSet('kb_user', JSON.stringify(data.user));
        set({ token: data.token, user: data.user, authLoading: false, authReady: true, myPredictions: [] });
        return data.user;
      } catch (e) {
        set({ authLoading: false });
        throw e;
      }
    },

    logout: () => {
      clearToken();
      try { window.localStorage.removeItem('kb_user'); } catch { /* ignore */ }
      set({ user: null, token: null, myPredictions: [] });
    },

    initPrefs: () => {
      let saved: Partial<Prefs> = {};
      try { saved = JSON.parse(safeGet('kb_prefs') || '{}') as Partial<Prefs>; } catch { saved = {}; }
      const prefs: Prefs = { ...DEFAULT_PREFS, ...saved };
      const dismissed = safeGet('kb_push_dismissed') === '1';
      const pushEnabled = safeGet('kb_push') === 'on';
      set({ prefs, prefsReady: true, pushPromptDismissed: dismissed, pushEnabled });
      applyReduceMotionAttr(prefs.reduceMotion);
    },

    setPref: (key, value) => {
      const prefs = { ...get().prefs, [key]: value };
      set({ prefs });
      safeSet('kb_prefs', JSON.stringify(prefs));
      if (key === 'reduceMotion') applyReduceMotionAttr(Boolean(value));
    },

    startLive: (matchId = MATCH_ID) => {
      if (activeMatchId === matchId && (socket || get().loading)) return;
      activeMatchId = matchId;
      reconnectAttempt = 0;
      const gen = ++generation;
      set({ loading: true, error: '', wsStatus: 'connecting' });
      void (async () => {
        await get().loadInitial(matchId);
        if (gen === generation) connectSocket(matchId, gen);
      })();
    },

    stopLive: () => {
      activeMatchId = null;
      closeSocket();
    },

    reconnectNow: () => {
      const matchId = activeMatchId || MATCH_ID;
      if (reconnectTimer) { clearTimeout(reconnectTimer); reconnectTimer = null; }
      if (socket && socket.readyState <= 1) return;
      const gen = ++generation;
      connectSocket(matchId, gen);
    },

    loadInitial: async (matchId) => {
      set({ loading: true, error: '' });
      try {
        const [m, bRes] = await Promise.all([
          apiRequest<Match>(`/api/matches/${matchId}`),
          apiRequest<{ balls: Ball[] }>(`/api/matches/${matchId}/balls?since=0`),
        ]);
        const balls = [...(bRes.balls || [])].sort((a, c) => a.seq - c.seq);
        const lastBall = balls.length ? balls[balls.length - 1] : null;
        const lastSeq = Math.max(Number(m.lastSeq || 0), lastBall?.seq || 0);
        eventKey += 1;
        set({
          match: m,
          balls,
          lastSeq,
          loading: false,
          error: '',
          lastUpdated: Date.now(),
          lastBallEvent: lastBall ? { ball: lastBall, key: eventKey, animate: false } : null,
          resetNotice: { show: false, ts: 0 },
        });
        safeSet('kb_last_match', JSON.stringify(m));
        const [scorecard, chat, leaderboard, summaries] = await Promise.all([
          apiRequest<{ innings: ScorecardInnings[] }>(`/api/matches/${matchId}/scorecard`).then(r => r.innings || []).catch(() => [] as ScorecardInnings[]),
          apiRequest<ChatMessage[]>(`/api/matches/${matchId}/chat?limit=80`).catch(() => [] as ChatMessage[]),
          apiRequest<LeaderboardRow[]>(`/api/matches/${matchId}/leaderboard`).catch(() => [] as LeaderboardRow[]),
          apiRequest<{ summaries: InningsSummary[] }>(`/api/matches/${matchId}/summary`).then(r => r.summaries || []).catch(() => [] as InningsSummary[]),
        ]);
        set({ scorecard, chat: Array.isArray(chat) ? chat : [], leaderboard: Array.isArray(leaderboard) ? leaderboard : [], summaries });
        cacheScorecard(scorecard, m);
        if (get().token) void get().fetchMyPredictions();
      } catch (e) {
        set({ loading: false, error: (e as Error).message || 'Could not load the match.' });
      }
    },

    refreshAux: async () => {
      await refreshAuxInternal();
    },

    fetchScorecard: async () => {
      const id = get().match?.matchId || activeMatchId || MATCH_ID;
      try {
        const res = await apiRequest<{ innings: ScorecardInnings[] }>(`/api/matches/${id}/scorecard`);
        const innings = res.innings || [];
        set({ scorecard: innings, lastUpdated: Date.now() });
        cacheScorecard(innings, get().match);
      } catch { /* keep last copy */ }
    },

    fetchLeaderboard: async () => {
      const id = get().match?.matchId || activeMatchId || MATCH_ID;
      try {
        const rows = await apiRequest<LeaderboardRow[]>(`/api/matches/${id}/leaderboard`);
        set({ leaderboard: Array.isArray(rows) ? rows : [] });
      } catch { /* keep last copy */ }
    },

    fetchMyPredictions: async () => {
      const token = get().token;
      if (!token) { set({ myPredictions: [] }); return; }
      const id = get().match?.matchId || activeMatchId || MATCH_ID;
      try {
        const res = await apiRequest<{ predictions: Prediction[] }>(`/api/matches/${id}/predictions/me`, { token });
        set({ myPredictions: res.predictions || [] });
      } catch (e) {
        if ((e as { status?: number })?.status === 401) {
          clearToken();
          set({ token: null, user: null, myPredictions: [] });
        }
      }
    },

    fetchSummaries: async () => {
      const id = get().match?.matchId || activeMatchId || MATCH_ID;
      try {
        const res = await apiRequest<{ summaries: InningsSummary[] }>(`/api/matches/${id}/summary`);
        set({ summaries: res.summaries || [] });
      } catch { /* keep last copy */ }
    },

    fetchPushStatus: async () => {
      try {
        const res = await apiRequest<{ configured: boolean; publicKey: string | null }>('/api/push/status', { token: null });
        set({ pushStatus: res });
      } catch { /* optional */ }
    },

    setOffline: (offline) => {
      set({ offline });
      if (!offline) get().reconnectNow();
    },

    hideResetNotice: () => set({ resetNotice: { show: false, ts: get().resetNotice.ts } }),

    dismissPushPrompt: () => {
      safeSet('kb_push_dismissed', '1');
      set({ pushPromptDismissed: true });
      useUiStore.getState().setPushPromptOpen(false);
    },

    setPushEnabled: (enabled) => {
      set({ pushEnabled: enabled });
      safeSet('kb_push', enabled ? 'on' : 'off');
      if (enabled) safeSet('kb_push_dismissed', '1');
    },

    mergeBall: (incoming, animate) => {
      const state = get();
      if (!incoming || typeof incoming.seq !== 'number') return;
      const ball = { ...incoming, type: 'ball' as const };
      const isNew = !state.balls.some(b => b.seq === ball.seq);
      const balls = addUniqueBall(state.balls, ball);

      let match = state.match;
      if (match && ball.scoreAfter && ball.innings === match.innings) {
        const bt = ball.scoreAfter.battingTeam || ball.battingTeam;
        match = {
          ...match,
          battingTeam: ball.battingTeam,
          bowlingTeam: ball.bowlingTeam,
          score: {
            ...match.score,
            [bt]: {
              runs: ball.scoreAfter.runs,
              wickets: ball.scoreAfter.wickets,
              overs: ball.scoreAfter.overs,
              runRate: ball.scoreAfter.runRate,
            },
          },
        };
      }

      let lastBallEvent = state.lastBallEvent;
      if (animate && isNew) {
        eventKey += 1;
        lastBallEvent = { ball, key: eventKey, animate: true };
      } else if (!lastBallEvent || ball.seq >= lastBallEvent.ball.seq) {
        eventKey += 1;
        lastBallEvent = { ball, key: eventKey, animate: false };
      }

      const lastSeq = Math.max(state.lastSeq, ball.seq);
      set({ balls, match, lastBallEvent, lastSeq });

      if (animate && isNew && ball.isWicket && !wicketPromptShown
        && !state.pushPromptDismissed && state.pushStatus.configured
        && typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'default') {
        wicketPromptShown = true;
        useUiStore.getState().setPushPromptOpen(true);
      }
    },

    applyMatchUpdate: (incoming) => {
      const prev = get().match;
      if (prev && Number(incoming.cycle || 0) !== Number(prev.cycle || 0)) {
        get().handleReset({ cycle: incoming.cycle, resetAt: incoming.lastResetAt || undefined });
      }
      const lastSeq = Math.max(get().lastSeq, Number(incoming.lastSeq || 0));
      set({ match: incoming, lastSeq, lastUpdated: Date.now() });
      safeSet('kb_last_match', JSON.stringify(incoming));
      if (prev) {
        const overEnded = incoming.currentOver !== prev.currentOver;
        const inningsChanged = incoming.innings !== prev.innings;
        const statusChanged = incoming.status !== prev.status;
        if (overEnded || inningsChanged || statusChanged) {
          void get().refreshAux();
        }
      }
    },

    handleReset: (msg) => {
      const prev = get().match;
      set({
        balls: [],
        scorecard: [],
        chat: [],
        leaderboard: [],
        summaries: [],
        myPredictions: [],
        lastBallEvent: null,
        resetNotice: { show: true, ts: Date.now() },
        match: prev ? { ...prev, cycle: msg.cycle ?? prev.cycle, lastResetAt: msg.resetAt ?? prev.lastResetAt } : prev,
      });
      try { window.localStorage.removeItem('kb_last_scorecard'); } catch { /* ignore */ }
      const gen = generation;
      setTimeout(() => {
        if (gen !== generation) return;
        void get().refreshAux();
      }, 500);
    },

    submitPrediction: async (bucket) => {
      const state = get();
      if (!state.token) throw new Error('Sign in to make a prediction.');
      if (!state.match) throw new Error('Match is not loaded yet.');
      if (state.match.nextOver === null || state.match.nextOver === undefined) throw new Error('No over is open for predictions right now.');
      const body = { innings: state.match.innings, over: state.match.nextOver, bucket };
      const pred = await apiRequest<Prediction>(`/api/matches/${MATCH_ID}/predictions`, {
        method: 'POST', token: state.token, body,
      });
      set(s => ({ myPredictions: [...s.myPredictions.filter(p => p.id !== pred.id), pred] }));
      return pred;
    },

    sendChat: async (text) => {
      const state = get();
      if (!state.token) throw new Error('Sign in to send a chat message.');
      const msg = await apiRequest<ChatMessage>(`/api/matches/${MATCH_ID}/chat`, {
        method: 'POST', token: state.token, body: { text },
      });
      set(s => ({ chat: addUniqueChat(s.chat, msg) }));
      return msg;
    },

    askQuestion: async (question) => {
      const clean = question.trim();
      if (!clean) return;
      const id = `ask_${Date.now()}_${++askSeq}`;
      set(s => ({ askHistory: [...s.askHistory, { id, question: clean, pending: true }].slice(-20) }));
      try {
        const res = await apiRequest<{ answer: string }>(`/api/matches/${MATCH_ID}/ask`, {
          method: 'POST', body: { question: clean },
        });
        set(s => ({
          askHistory: s.askHistory.map(a => (a.id === id ? { ...a, pending: false, answer: res.answer } : a)),
        }));
        if (get().prefs.readAloud && typeof window !== 'undefined' && 'speechSynthesis' in window) {
          try {
            window.speechSynthesis.cancel();
            window.speechSynthesis.speak(new SpeechSynthesisUtterance(res.answer));
          } catch { /* ignore */ }
        }
      } catch (e) {
        set(s => ({
          askHistory: s.askHistory.map(a => (a.id === id ? { ...a, pending: false, error: (e as Error).message || 'Could not answer right now.' } : a)),
        }));
      }
    },

    resetDemo: async () => {
      const state = get();
      if (!state.token) throw new Error('Admin demo login is needed to reset.');
      if (state.user?.role !== 'admin') throw new Error('Only an admin can reset the demo match.');
      await apiRequest(`/api/matches/${MATCH_ID}/reset`, { method: 'POST', token: state.token });
    },

    simulate: async () => {
      const state = get();
      if (!state.token) throw new Error('Admin demo login is needed to simulate.');
      if (state.user?.role !== 'admin') throw new Error('Only an admin can simulate a ball.');
      await apiRequest(`/api/matches/${MATCH_ID}/simulate`, { method: 'POST', token: state.token });
    },
  };
});

export function resetWicketPromptFlagForTests() {
  wicketPromptShown = false;
}
