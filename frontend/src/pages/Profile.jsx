import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../lib/api';
import { PageHeader, Card, Spinner, Badge } from '../components/ui';
import { initials } from '../lib/format';

export default function Profile() {
  const { user, refreshUser } = useAuth();
  const [rank, setRank] = useState(null);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
    async function load() {
      try {
        await refreshUser();
        const lb = await apiRequest('/api/matches/demo/leaderboard').catch(() => []);
        if (!mounted) return;
        const idx = (lb || []).findIndex(r => r.userId === user?.id || r.name === user?.name);
        setRank(idx >= 0 ? lb[idx] : null);
        setStats(idx >= 0 ? lb[idx] : null);
      } finally {
        if (mounted) setLoading(false);
      }
    }
    load();
    return () => { mounted = false; };
  }, []);

  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Your account" title="Profile" description="Your fan profile, points, and match prediction performance." />

      <div className="grid gap-6 lg:grid-cols-[.9fr_1.1fr]">
        <Card className="p-6">
          <div className="flex items-center gap-4">
            <div className="h-16 w-16 rounded-2xl bg-pitch-900 text-lime-400 flex items-center justify-center text-xl font-bold">
              {initials(user?.name)}
            </div>
            <div>
              <h2 className="text-2xl font-semibold text-pitch-950">{user?.name}</h2>
              <p className="text-slate-600">{user?.email}</p>
              <div className="mt-2 flex gap-2">
                <Badge tone="lime">{user?.role}</Badge>
                <Badge tone="default">{user?.points ?? 0} points</Badge>
              </div>
            </div>
          </div>

          <dl className="mt-6 space-y-3 text-sm">
            <Row label="Name" value={user?.name} />
            <Row label="Email" value={user?.email} />
            <Row label="Role" value={user?.role} />
            <Row label="Total points" value={user?.points ?? 0} />
            <Row label="Demo leaderboard rank" value={rank ? `#${rank.rank}` : 'Not ranked yet'} />
          </dl>
        </Card>

        <Card className="p-6">
          <h3 className="text-lg font-semibold text-pitch-950">Prediction performance</h3>
          <p className="text-sm text-slate-500 mt-1">Based on your demo match prediction records.</p>
          {loading ? <Spinner label="Loading stats..." /> : (
            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <Metric label="Leaderboard rank" value={rank ? `#${rank.rank}` : '—'} />
              <Metric label="Points (match)" value={rank?.points ?? 0} />
              <Metric label="Predictions" value={rank?.predictions ?? 0} />
              <Metric label="Accuracy" value={rank ? `${rank.accuracy}%` : '—'} />
              <Metric label="Exact buckets" value={rank?.exact ?? 0} />
              <Metric label="Adjacent buckets" value={rank?.adjacent ?? 0} />
            </div>
          )}
          <div className="mt-6 rounded-xl bg-slate-50 border border-pitch-900/10 p-4 text-sm text-slate-600">
            <p className="font-medium text-pitch-950">How points work</p>
            <p className="mt-1">Predict the next over's run bucket before it starts. Exact bucket earns 10 points. An adjacent bucket earns 3 points.</p>
          </div>
        </Card>
      </div>
    </div>
  );
}

function Row({ label, value }) {
  return (
    <div className="flex items-center justify-between gap-4 border-b border-pitch-900/8 pb-3 last:border-0 last:pb-0">
      <dt className="text-slate-500">{label}</dt>
      <dd className="font-medium text-pitch-950 text-right">{value}</dd>
    </div>
  );
}

function Metric({ label, value }) {
  return (
    <div className="rounded-xl border border-pitch-900/10 bg-white p-4">
      <p className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-500">{label}</p>
      <p className="mt-2 font-display text-3xl leading-none text-pitch-950">{value}</p>
    </div>
  );
}
