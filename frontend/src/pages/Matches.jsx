import React, { useEffect, useState } from 'react';
import { apiRequest } from '../lib/api';
import { PageHeader, Spinner, ErrorState, EmptyState } from '../components/ui';
import { MatchCard } from '../components/MatchCard';

const tabs = [
  { key: 'live', label: 'Live' },
  { key: 'upcoming', label: 'Upcoming' },
  { key: 'completed', label: 'Completed' },
  { key: 'all', label: 'All Matches' },
];

export default function Matches() {
  const [matches, setMatches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [tab, setTab] = useState('live');

  const load = async () => {
    setLoading(true); setError('');
    try {
      const data = await apiRequest('/api/matches');
      setMatches(data);
    } catch (e) { setError(e.message || 'Failed to load matches'); }
    finally { setLoading(false); }
  };

  useEffect(() => { load(); }, []);

  const filtered = matches.filter(m => tab === 'all' ? true : m.status === tab);
  const counts = {
    live: matches.filter(m => m.status === 'live').length,
    upcoming: matches.filter(m => m.status === 'upcoming').length,
    completed: matches.filter(m => m.status === 'completed').length,
    all: matches.length,
  };

  return (
    <div>
      <PageHeader
        eyebrow="Cricket schedule"
        title="Live Matches"
        description="Follow the live demo match or browse upcoming and completed fixtures. Demo data is clearly labeled."
        action={<button onClick={load} className="btn-outline-dark">Refresh</button>}
      />

      <div className="mb-6 flex flex-wrap gap-2">
        {tabs.map(t => (
          <button key={t.key} onClick={() => setTab(t.key)}
            className={`rounded-full px-4 py-2 text-sm font-medium transition ${tab === t.key ? 'bg-pitch-900 text-lime-400' : 'bg-white border border-pitch-900/10 text-slate-700 hover:bg-slate-50'}`}>
            {t.label} <span className={`ml-1 text-xs ${tab === t.key ? 'text-lime-400/70' : 'text-slate-400'}`}>{counts[t.key]}</span>
          </button>
        ))}
      </div>

      {loading ? <Spinner label="Loading matches..." /> : error ? <ErrorState message={error} onRetry={load} /> : (
        filtered.length ? (
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {filtered.map(m => <MatchCard key={m.matchId} match={m} />)}
          </div>
        ) : (
          <EmptyState title={`No ${tab === 'all' ? '' : tab} matches`} description={tab === 'live' ? 'Start the backend to see the live demo match (demo).' : 'There are no matches in this category right now.'} />
        )
      )}
    </div>
  );
}
