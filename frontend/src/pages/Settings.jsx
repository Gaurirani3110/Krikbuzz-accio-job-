import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { PageHeader, Card } from '../components/ui';
import { useTheme } from '../context/ThemeContext';

const PREF_KEY = 'kb_prefs';
function loadPrefs() { try { return JSON.parse(localStorage.getItem(PREF_KEY)) || {}; } catch { return {}; } }
function savePrefs(p) { localStorage.setItem(PREF_KEY, JSON.stringify(p)); }

export default function Settings() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const { theme, setTheme } = useTheme();
  const [prefs, setPrefs] = useState({ matchAlerts: true, milestonePopups: true, chatSounds: false, compactMode: false });
  const [saved, setSaved] = useState('');

  useEffect(() => { setPrefs(prev => ({ ...prev, ...loadPrefs() })); }, []);
  const update = (key, value) => { const next = { ...prefs, [key]: value }; setPrefs(next); savePrefs(next); setSaved('Preferences saved.'); setTimeout(() => setSaved(''), 1500); };
  const handleLogout = () => { logout(); navigate('/'); };

  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Preferences" title="Settings" description="Manage your account preferences and session." />
      <div className="grid gap-6 lg:grid-cols-[1fr_.8fr]">
        <Card className="p-6">
          <h2 className="text-lg font-semibold text-pitch-950 dark:text-white">Appearance & notifications</h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">These preferences are saved on this device.</p>

          <div className="mt-5 space-y-4">
            <div className="rounded-xl border border-pitch-900/10 dark:border-white/10 p-4">
              <p className="text-sm font-medium text-pitch-950 dark:text-white">Theme</p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">Choose light or dark mode.</p>
              <div className="mt-3 flex gap-2">
                <button onClick={() => setTheme('light')} className={`px-4 py-2 rounded-lg text-sm font-medium border ${theme==='light' ? 'bg-lime-500 text-white border-lime-500' : 'border-pitch-900/10 dark:border-white/10 text-slate-700 dark:text-slate-200'}`}>Light</button>
                <button onClick={() => setTheme('dark')} className={`px-4 py-2 rounded-lg text-sm font-medium border ${theme==='dark' ? 'bg-lime-500 text-white border-lime-500' : 'border-pitch-900/10 dark:border-white/10 text-slate-700 dark:text-slate-200'}`}>Dark</button>
              </div>
            </div>
            <Toggle label="Match alerts" desc="Show live status indicators for active matches." checked={prefs.matchAlerts} onChange={v => update('matchAlerts', v)} />
            <Toggle label="Milestone popups" desc="Show popup notifications for wickets, 50s, and 100s." checked={prefs.milestonePopups} onChange={v => update('milestonePopups', v)} />
            <Toggle label="Chat sounds" desc="Play a subtle sound for new chat messages (when supported)." checked={prefs.chatSounds} onChange={v => update('chatSounds', v)} />
            <Toggle label="Compact mode" desc="Use tighter spacing in feed lists." checked={prefs.compactMode} onChange={v => update('compactMode', v)} />
          </div>
          {saved && <p className="mt-4 text-sm text-emerald-700 dark:text-emerald-300">{saved}</p>}
        </Card>

        <div className="space-y-6">
          <Card className="p-6">
            <h2 className="text-lg font-semibold text-pitch-950 dark:text-white">Account</h2>
            <div className="mt-4 space-y-3 text-sm">
              <div className="flex justify-between gap-4"><span className="text-slate-500 dark:text-slate-400">Signed in as</span><span className="font-medium text-pitch-950 dark:text-white">{user?.name}</span></div>
              <div className="flex justify-between gap-4"><span className="text-slate-500 dark:text-slate-400">Email</span><span className="font-medium text-pitch-950 dark:text-white">{user?.email}</span></div>
              <div className="flex justify-between gap-4"><span className="text-slate-500 dark:text-slate-400">Role</span><span className="font-medium text-pitch-950 dark:text-white capitalize">{user?.role}</span></div>
            </div>
            <button onClick={handleLogout} className="mt-6 w-full btn-outline-dark !border-red-200 !text-red-700 hover:!bg-red-50 dark:!border-red-500/30 dark:!text-red-300 dark:hover:!bg-red-500/10">Sign out</button>
          </Card>
          <Card className="p-6">
            <h2 className="text-lg font-semibold text-pitch-950 dark:text-white">About this demo</h2>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">Krikbuzz Live uses a continuously running demo match simulator when no live provider is connected. Demo data is labeled and never presented as real match results.</p>
          </Card>
        </div>
      </div>
    </div>
  );
}

function Toggle({ label, desc, checked, onChange }) {
  return (
    <label className="flex items-start justify-between gap-4 rounded-xl border border-pitch-900/10 dark:border-white/10 p-4 cursor-pointer">
      <div>
        <p className="text-sm font-medium text-pitch-950 dark:text-white">{label}</p>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">{desc}</p>
      </div>
      <button type="button" role="switch" aria-checked={checked} onClick={() => onChange(!checked)}
        className={`relative mt-0.5 inline-flex h-6 w-11 shrink-0 rounded-full transition ${checked ? 'bg-lime-500' : 'bg-slate-300 dark:bg-slate-600'}`}>
        <span className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition mt-0.5 ${checked ? 'translate-x-5' : 'translate-x-0.5'}`} />
      </button>
    </label>
  );
}
