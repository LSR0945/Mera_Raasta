import { formatMinutesLabel } from '../../utils/phase2Helpers';

const ACTIVITY_COLORS = {
  theory: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  practice: 'bg-amber-50 text-amber-700 border-amber-200',
  revision: 'bg-teal-50 text-teal-700 border-teal-200',
  quiz: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  project: 'bg-orange-50 text-orange-700 border-orange-200',
};

export default function StudyTimetableView({ timetable = [] }) {
  if (!timetable || timetable.length === 0) {
    return (
      <div className="bg-white rounded-2xl border border-zinc-200 p-8 text-center text-sm text-zinc-500">
        No study timetable generated yet. Use &quot;Update via Wizard&quot; and set your daily study hours.
      </div>
    );
  }

  return (
    <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
      {timetable.map((dayItem) => (
        <div
          key={dayItem.day}
          className="bg-white rounded-2xl border border-zinc-200 p-4 shadow-xs space-y-3"
        >
          <div className="flex items-center justify-between border-b border-zinc-100 pb-2">
            <h3 className="text-sm font-extrabold text-zinc-900">{dayItem.day}</h3>
            <span className="text-[11px] font-semibold text-zinc-500">
              {formatMinutesLabel(
                (dayItem.slots || []).reduce((acc, s) => acc + (Number(s.durationMin) || 0), 0)
              )}
            </span>
          </div>
          <div className="space-y-2">
            {(dayItem.slots || []).map((slot, idx) => (
              <div
                key={idx}
                className="bg-zinc-50 border border-zinc-200/80 rounded-xl p-2.5 space-y-1"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-bold text-zinc-500">{slot.timeLabel}</span>
                  <span
                    className={`text-[10px] font-bold px-2 py-0.5 rounded-full border capitalize ${
                      ACTIVITY_COLORS[slot.activityType] || ACTIVITY_COLORS.theory
                    }`}
                  >
                    {slot.activityType}
                  </span>
                </div>
                <p className="text-xs font-bold text-zinc-900">{slot.subject}</p>
                <p className="text-[10px] text-zinc-500">{formatMinutesLabel(slot.durationMin)}</p>
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
