'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import { useKrikStore } from '@/store/useKrikStore';
import { useUiStore } from '@/store/useUiStore';
import { IconCheck } from '@/components/icons';
import { cx } from '@/lib/format';

const BUCKETS: { value: '0-5' | '6-10' | '11+'; hint: string }[] = [
  { value: '0-5', hint: '0 to 5 runs' },
  { value: '6-10', hint: '6 to 10 runs' },
  { value: '11+', hint: '11 runs or more' },
];

export default function PredictionCard() {
  const match = useKrikStore(s => s.match);
  const token = useKrikStore(s => s.token);
  const myPredictions = useKrikStore(s => s.myPredictions);
  const submitPrediction = useKrikStore(s => s.submitPrediction);
  const openAuth = useUiStore(s => s.openAuth);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState('');

  if (!match) return null;
  const openOver = match.predictionsOpen ? match.nextOver : null;
  const currentPick = openOver !== null
    ? myPredictions.find(p => p.innings === match.innings && p.over === openOver)
    : undefined;
  const lastScored = [...myPredictions]
    .filter(p => p.status === 'scored')
    .sort((a, b) => b.innings - a.innings || b.over - a.over)[0];

  async function pick(bucket: '0-5' | '6-10' | '11+') {
    if (currentPick || busy) return;
    if (!token) {
      openAuth('Sign in to predict the next over.');
      return;
    }
    setError('');
    setBusy(bucket);
    try {
      await submitPrediction(bucket);
    } catch (e) {
      setError((e as Error).message || 'Could not save your prediction.');
    } finally {
      setBusy(null);
    }
  }

  return (
    <section aria-labelledby="prediction-title" className="surface p-4 sm:p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[11px] font-medium text-ink/45">Prediction</p>
          <h2 id="prediction-title" className="mt-1 text-[17px] font-semibold tracking-[-0.02em] text-ink">
            {openOver !== null ? `Predict over ${openOver + 1}` : 'Predictions closed'}
          </h2>
        </div>
        <span className="shrink-0 rounded-full bg-[#f5f7f6] px-2.5 py-1 text-[10px] font-medium text-ink/50">10 / 3 / 0 pts</span>
      </div>

      {openOver === null || match.status !== 'live' ? (
        <p className="mt-3 text-[12px] leading-relaxed text-ink/55">
          {match.status === 'completed'
            ? 'This innings is complete. A new prediction window opens when the next over starts.'
            : 'The next prediction window opens before the next over starts.'}
        </p>
      ) : (
        <>
          <p className="mt-1.5 text-[12px] leading-relaxed text-ink/55">
            Pick the run range for the next over. One pick per fan. Locks when the over starts.
          </p>
          <div className="mt-3.5 grid grid-cols-3 gap-2" role="group" aria-label="Choose runs bucket for the next over">
            {BUCKETS.map((b) => {
              const selected = currentPick?.bucket === b.value;
              const disabled = Boolean(currentPick) || Boolean(busy);
              return (
                <motion.button
                  key={b.value}
                  type="button"
                  onClick={() => void pick(b.value)}
                  disabled={disabled}
                  whileTap={disabled ? undefined : { scale: 0.98 }}
                  aria-pressed={selected}
                  className={cx(
                    'relative min-h-[72px] rounded-xl border px-2 py-3 text-center transition-colors',
                    selected
                      ? 'border-turf bg-turf text-white'
                      : 'border-ink/10 bg-white text-ink hover:border-turf/35 hover:bg-[#f8fbfa]',
                    disabled && !selected && 'opacity-45'
                  )}
                >
                  <span className="number-tab block text-[20px] font-semibold leading-none tracking-tight">{b.value}</span>
                  <span className={cx('mt-1.5 block text-[10px]', selected ? 'text-white/80' : 'text-ink/45')}>{b.hint}</span>
                  {selected && (
                    <span className="absolute right-1.5 top-1.5 flex h-4 w-4 items-center justify-center rounded-full bg-white/20">
                      <IconCheck className="h-2.5 w-2.5" />
                    </span>
                  )}
                </motion.button>
              );
            })}
          </div>

          {currentPick ? (
            <p className="mt-3 rounded-xl bg-[#eef5f1] px-3 py-2.5 text-[11px] leading-relaxed text-turf" role="status">
              <span className="font-semibold">Locked:</span> {currentPick.bucket} for over {currentPick.over + 1}. Points are added when the over ends.
            </p>
          ) : (
            <p className="mt-3 text-[11px] text-ink/45">
              {token ? 'Tap a range to lock your pick.' : 'Sign in as a demo fan to make a prediction.'}
            </p>
          )}
        </>
      )}

      {error && <p role="alert" className="mt-2 rounded-xl bg-[#fbefed] px-3 py-2 text-[11px] text-[#a94438]">{error}</p>}

      {lastScored && (
        <div className="mt-3 border-t border-ink/[0.07] pt-3 text-[11px] text-ink/55">
          Last scored: over {lastScored.over + 1} · picked {lastScored.bucket} · actual {lastScored.actualRuns} ({lastScored.actualBucket}) ·{' '}
          <span className={lastScored.pointsAwarded > 0 ? 'font-semibold text-turf' : 'font-medium text-ink/65'}>
            +{lastScored.pointsAwarded} pts
          </span>
        </div>
      )}
    </section>
  );
}
