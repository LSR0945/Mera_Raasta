import { ESTIMATE_DISCLAIMER_TEXT, formatCurrencyInr } from '../../utils/phase2Helpers';

export default function PlanAlternativesPanel({ planAlternatives = null, disclaimer }) {
  const plans = [
    { key: 'planA', label: 'Plan A — Primary', data: planAlternatives?.planA, badge: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
    { key: 'planB', label: 'Plan B — Alternative', data: planAlternatives?.planB, badge: 'bg-amber-50 text-amber-700 border-amber-200' },
    { key: 'planC', label: 'Plan C — Fast-Track Backup', data: planAlternatives?.planC, badge: 'bg-teal-50 text-teal-700 border-teal-200' },
  ].filter((p) => p.data);

  if (!plans.length) {
    return (
      <div className="bg-white rounded-2xl border border-zinc-200 p-8 text-center text-sm text-zinc-500">
        No Plan A / B / C comparison generated yet. Use &quot;Update via Wizard&quot; to generate alternative paths.
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="bg-amber-50 border border-amber-200 rounded-2xl px-4 py-3 text-xs text-amber-900">
        <strong>Estimate Disclaimer:</strong> {disclaimer || ESTIMATE_DISCLAIMER_TEXT}
      </div>
      <div className="grid md:grid-cols-3 gap-4">
        {plans.map((p) => (
          <div
            key={p.key}
            className="bg-white rounded-2xl border border-zinc-200 p-5 shadow-xs flex flex-col justify-between space-y-4"
          >
            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <span className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full border ${p.badge}`}>
                  {p.label}
                </span>
                <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-500 bg-zinc-100 px-2 py-0.5 rounded-full">
                  {p.data.eligibilityStatus || 'estimated'}
                </span>
              </div>
              <h3 className="text-base font-extrabold text-zinc-900">{p.data.title}</h3>
              <p className="text-xs text-zinc-600 leading-relaxed">{p.data.summary}</p>
              {p.data.whyRecommended && (
                <div className="bg-emerald-50/70 border border-emerald-200/80 rounded-xl p-3">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-800 mb-0.5">
                    Why Recommended
                  </p>
                  <p className="text-xs text-emerald-950">{p.data.whyRecommended}</p>
                </div>
              )}
            </div>
            <div className="pt-3 border-t border-zinc-100 grid grid-cols-2 gap-2 text-xs">
              <div>
                <span className="text-zinc-400 block text-[10px]">Est. Cost</span>
                <span className="font-bold text-zinc-900">{formatCurrencyInr(p.data.estimatedCostInr)}</span>
              </div>
              <div>
                <span className="text-zinc-400 block text-[10px]">Est. Timeline</span>
                <span className="font-bold text-zinc-900">
                  {p.data.timelineMonths ? `~${p.data.timelineMonths} months` : 'Not specified'}
                </span>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
