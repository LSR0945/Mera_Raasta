import { useState } from 'react';
import toast from 'react-hot-toast';
import { nbaAPI } from '../../api/roadmap';

const PRIORITY_BADGE = {
  high: 'bg-rose-50 text-rose-700 border-rose-200',
  medium: 'bg-amber-50 text-amber-700 border-amber-200',
  low: 'bg-zinc-100 text-zinc-700 border-zinc-200',
};

const STATUS_BADGE = {
  pending: 'bg-zinc-100 text-zinc-700 border-zinc-200',
  in_progress: 'bg-amber-50 text-amber-800 border-amber-200',
  completed: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  dismissed: 'bg-zinc-100 text-zinc-400 border-zinc-200',
};

export default function NextBestActionPanel({ nba, onUpdate }) {
  const [busyIdx, setBusyIdx] = useState(null);
  const [refreshing, setRefreshing] = useState(false);

  const actions = nba?.actions || [];
  const visibleActions = actions
    .map((a, index) => ({ ...a, _index: index }))
    .filter((a) => a.status !== 'dismissed');

  const handleStatusChange = async (actionIndex, status) => {
    setBusyIdx(actionIndex);
    try {
      await nbaAPI.updateStatus(actionIndex, status);
      const { data } = await nbaAPI.get();
      onUpdate?.(data?.data?.nextBestAction || null);
      toast.success(`Action marked as ${status.replace('_', ' ')}`);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update action status');
    } finally {
      setBusyIdx(null);
    }
  };

  const handleDismiss = async (actionIndex) => {
    setBusyIdx(actionIndex);
    try {
      await nbaAPI.dismiss(actionIndex);
      const { data } = await nbaAPI.get();
      onUpdate?.(data?.data?.nextBestAction || null);
      toast.success('Action dismissed');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to dismiss action');
    } finally {
      setBusyIdx(null);
    }
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      const { data } = await nbaAPI.refresh();
      onUpdate?.(data?.data?.nextBestAction || null);
      toast.success('Next Best Actions refreshed!');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to refresh actions');
    } finally {
      setRefreshing(false);
    }
  };

  return (
    <div className="bg-white rounded-3xl border border-zinc-200/90 p-6 sm:p-7 shadow-xs space-y-4">
      <div className="flex items-start justify-between gap-3 flex-wrap">
        <div>
          <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-full">
            Next Best Action Engine
          </span>
          <h2 className="text-lg font-extrabold text-zinc-900 mt-1.5">Your Recommended Next Steps</h2>
          <p className="text-xs text-zinc-500">
            Based on profile completeness ({nba?.profileCompleteness ?? 0}%) &amp; roadmap progress ({nba?.roadmapProgress ?? 0}%).
          </p>
        </div>
        <button
          type="button"
          onClick={handleRefresh}
          disabled={refreshing}
          className="px-3.5 py-2 rounded-xl bg-zinc-50 hover:bg-zinc-100 border border-zinc-200 text-xs font-bold text-zinc-700 disabled:opacity-50"
        >
          {refreshing ? 'Refreshing...' : '↻ Refresh'}
        </button>
      </div>

      {visibleActions.length === 0 ? (
        <div className="bg-zinc-50 border border-zinc-200 rounded-2xl p-6 text-center text-xs text-zinc-500">
          All current recommended actions are complete or dismissed. Click Refresh to re-analyze your current state.
        </div>
      ) : (
        <div className="space-y-3">
          {visibleActions.map((act) => {
            const isBusy = busyIdx === act._index;
            return (
              <div
                key={act._index}
                className="rounded-2xl border border-zinc-200 bg-zinc-50/60 p-4 space-y-2.5"
              >
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span
                      className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full border ${
                        PRIORITY_BADGE[act.priority] || PRIORITY_BADGE.medium
                      }`}
                    >
                      {act.priority || 'medium'} priority
                    </span>
                    <span
                      className={`text-[10px] font-bold capitalize px-2 py-0.5 rounded-full border ${
                        STATUS_BADGE[act.status] || STATUS_BADGE.pending
                      }`}
                    >
                      {(act.status || 'pending').replace('_', ' ')}
                    </span>
                  </div>
                  <span className="text-[10px] font-semibold uppercase text-zinc-400">{act.type}</span>
                </div>

                <div>
                  <h3 className="text-sm font-extrabold text-zinc-900">{act.title}</h3>
                  {act.description && <p className="text-xs text-zinc-600 mt-0.5">{act.description}</p>}
                  {act.reason && (
                    <p className="text-[11px] text-emerald-800 bg-emerald-50/70 border border-emerald-200/70 rounded-lg px-2.5 py-1.5 mt-2">
                      <strong>Why Recommended:</strong> {act.reason}
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap gap-2 pt-1">
                  {act.status !== 'in_progress' && act.status !== 'completed' && (
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => handleStatusChange(act._index, 'in_progress')}
                      className="px-3 py-1.5 rounded-lg bg-amber-50 text-amber-800 border border-amber-200 text-xs font-bold hover:bg-amber-100 disabled:opacity-50"
                    >
                      ▶ Start
                    </button>
                  )}
                  {act.status !== 'completed' && (
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => handleStatusChange(act._index, 'completed')}
                      className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-700 disabled:opacity-50"
                    >
                      ✓ Complete
                    </button>
                  )}
                  {act.status === 'completed' && (
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => handleStatusChange(act._index, 'pending')}
                      className="px-3 py-1.5 rounded-lg bg-white text-zinc-700 border border-zinc-200 text-xs font-bold hover:bg-zinc-100 disabled:opacity-50"
                    >
                      ↺ Reopen
                    </button>
                  )}
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => handleDismiss(act._index)}
                    className="px-3 py-1.5 rounded-lg bg-white text-zinc-500 border border-zinc-200 text-xs font-semibold hover:text-zinc-800 disabled:opacity-50"
                  >
                    Dismiss
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
