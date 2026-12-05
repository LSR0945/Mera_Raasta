const STATUS_BADGE = {
  completed: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  in_progress: 'bg-amber-50 text-amber-700 border-amber-200',
  pending: 'bg-zinc-100 text-zinc-600 border-zinc-200',
};

export default function RoadmapStagesView({ stages = [] }) {
  if (!stages || stages.length === 0) {
    return (
      <div className="bg-white rounded-2xl border border-zinc-200 p-8 text-center text-sm text-zinc-500">
        No stage breakdown available yet for this roadmap. Regenerate via the Wizard to generate structured stages &amp; syllabus topics.
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {stages.map((stage) => (
        <div
          key={stage.stageIndex}
          className="bg-white rounded-2xl border border-zinc-200 p-5 sm:p-6 shadow-xs space-y-4"
        >
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-xs font-extrabold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-full">
                  Stage {stage.stageIndex}
                </span>
                <span
                  className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full border capitalize ${
                    STATUS_BADGE[stage.status] || STATUS_BADGE.pending
                  }`}
                >
                  {(stage.status || 'pending').replace('_', ' ')}
                </span>
                {stage.estimatedDurationMonths && (
                  <span className="text-[11px] font-semibold text-zinc-500">
                    ~{stage.estimatedDurationMonths} months (est.)
                  </span>
                )}
              </div>
              <h3 className="text-base sm:text-lg font-extrabold text-zinc-900 mt-1.5">
                {stage.title}
              </h3>
            </div>
            <div className="text-right">
              <span className="text-xl font-extrabold text-emerald-700">{stage.progress || 0}%</span>
              <p className="text-[10px] text-zinc-500 font-semibold">Stage Progress</p>
            </div>
          </div>

          <div className="w-full bg-zinc-100 rounded-full h-2 overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-emerald-500 to-teal-500 rounded-full transition-all duration-500"
              style={{ width: `${stage.progress || 0}%` }}
            />
          </div>

          {stage.subjects?.length > 0 && (
            <div>
              <p className="text-xs font-bold text-zinc-700 uppercase tracking-wider mb-2">
                Subjects &amp; Syllabus Topics
              </p>
              <div className="grid sm:grid-cols-2 gap-3">
                {stage.subjects.map((sub, idx) => (
                  <div
                    key={idx}
                    className="bg-zinc-50 border border-zinc-200 rounded-xl p-3.5 space-y-2"
                  >
                    <p className="text-sm font-bold text-zinc-900">{sub.name}</p>
                    {sub.topics?.length > 0 && (
                      <div className="flex flex-wrap gap-1.5">
                        {sub.topics.map((topic, tIdx) => (
                          <span
                            key={tIdx}
                            className="text-[11px] bg-white border border-zinc-200 text-zinc-700 px-2 py-0.5 rounded-md"
                          >
                            {topic}
                          </span>
                        ))}
                      </div>
                    )}
                    {sub.resources?.length > 0 && (
                      <div className="pt-1 flex flex-wrap gap-1.5">
                        {sub.resources.map((res, rIdx) => (
                          res.url ? (
                            <a
                              key={rIdx}
                              href={res.url}
                              target="_blank"
                              rel="noreferrer"
                              className="text-[11px] font-semibold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 px-2 py-0.5 rounded-md transition-colors"
                            >
                              📚 {res.title}
                            </a>
                          ) : (
                            <span
                              key={rIdx}
                              className="text-[11px] font-medium text-zinc-600 bg-white border border-zinc-200 px-2 py-0.5 rounded-md"
                            >
                              📚 {res.title}
                            </span>
                          )
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {stage.learningObjectives?.length > 0 && (
            <div>
              <p className="text-xs font-bold text-zinc-700 uppercase tracking-wider mb-1.5">
                Stage Objectives
              </p>
              <ul className="list-disc list-inside text-xs text-zinc-600 space-y-1">
                {stage.learningObjectives.map((obj, i) => (
                  <li key={i}>{obj}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      ))}
    </div>
  );
}
