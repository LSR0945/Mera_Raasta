import { useState, useMemo, useEffect } from 'react';
import toast from 'react-hot-toast';
import api from '../../api/axios';
import { roadmapAPI } from '../../api/roadmap';
import {
  CAREER_GOAL_SUGGESTIONS,
  ESTIMATE_DISCLAIMER_TEXT,
  SCHOOL_EDUCATION_LEVEL_SET,
  SCHOOL_STREAM_PRESETS,
  SCHOOL_SUBJECT_CHIPS,
  WIZARD_EDUCATION_LEVELS,
  buildWizardPayload,
  validateWizardForm,
} from '../../utils/phase2Helpers';

export default function RoadmapWizard({
  profile = null,
  existingRoadmap = null,
  mode = 'create', // 'create' | 'regenerate'
  isModal = false,
  onSuccess,
  onCancel,
}) {
  const goalInput = existingRoadmap?.goalInput || {};
  const [step, setStep] = useState(1);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  // Academic fields (synced to StudentProfile only if student enters them)
  const [educationLevel, setEducationLevel] = useState(
    goalInput.educationLevel || profile?.educationLevel || ''
  );
  const [stream, setStream] = useState(
    goalInput.stream || profile?.stream || profile?.twelfthMarks?.stream || ''
  );
  const [focusSubjects, setFocusSubjects] = useState(
    Array.isArray(goalInput.focusSubjects) ? goalInput.focusSubjects : []
  );
  const [tenthPct, setTenthPct] = useState(profile?.tenthMarks?.percentage ?? '');
  const [twelfthPct, setTwelfthPct] = useState(profile?.twelfthMarks?.percentage ?? '');

  const isSchoolStudent = SCHOOL_EDUCATION_LEVEL_SET.has(educationLevel);
  const subjectChipOptions =
    educationLevel === '9th' || educationLevel === '10th'
      ? SCHOOL_SUBJECT_CHIPS.junior
      : SCHOOL_SUBJECT_CHIPS.senior;

  const toggleFocusSubject = (sub) => {
    setFocusSubjects((prev) =>
      prev.includes(sub) ? prev.filter((item) => item !== sub) : [...prev, sub]
    );
  };

  // Goal fields
  const [desiredCareer, setDesiredCareer] = useState(
    goalInput.desiredCareer || profile?.careerGoals?.dreamJob || ''
  );
  const [desiredCourse, setDesiredCourse] = useState(goalInput.desiredCourse || '');
  const [targetExams, setTargetExams] = useState(
    Array.isArray(goalInput.targetExams) ? goalInput.targetExams.join(', ') : ''
  );

  // Constraints & Preferences (all optional/skippable)
  const [dailyStudyHours, setDailyStudyHours] = useState(
    goalInput.dailyStudyHours ?? profile?.studyHoursPerDay ?? ''
  );
  const [budgetInr, setBudgetInr] = useState(
    goalInput.budgetInr !== undefined && goalInput.budgetInr !== null ? String(goalInput.budgetInr) : ''
  );
  const [district, setDistrict] = useState(goalInput.district || profile?.location?.district || '');
  const [stateName, setStateName] = useState(goalInput.state || profile?.location?.state || '');
  const [willingToRelocate, setWillingToRelocate] = useState(
    goalInput.willingToRelocate !== undefined ? goalInput.willingToRelocate : null
  );
  const [preferredLanguage, setPreferredLanguage] = useState(
    goalInput.preferredLanguage || profile?.preferredLanguage || 'en'
  );
  const [learningMode, setLearningMode] = useState(
    goalInput.learningMode || profile?.learningModePreference || 'hybrid'
  );
  const [deviceAvailability, setDeviceAvailability] = useState(
    goalInput.deviceAvailability || profile?.deviceAvailability || 'smartphone_only'
  );

  useEffect(() => {
    if (profile && !educationLevel && profile.educationLevel) {
      setEducationLevel(profile.educationLevel);
    }
  }, [profile, educationLevel]);

  const filteredGoals = useMemo(() => {
    const q = desiredCareer.trim().toLowerCase();
    if (!q) return CAREER_GOAL_SUGGESTIONS.slice(0, 8);
    return CAREER_GOAL_SUGGESTIONS.filter((c) => c.toLowerCase().includes(q)).slice(0, 8);
  }, [desiredCareer]);

  const buildProfileUpdates = () => {
    const updates = {};
    if (educationLevel) updates.educationLevel = educationLevel;
    if (stream.trim()) updates.stream = stream.trim();
    if (tenthPct !== '' && tenthPct !== null) {
      const n = Number(tenthPct);
      if (Number.isFinite(n) && n >= 0 && n <= 100) {
        updates.tenthMarks = { ...(profile?.tenthMarks || {}), percentage: n };
      }
    }
    if (twelfthPct !== '' && twelfthPct !== null) {
      const n = Number(twelfthPct);
      if (Number.isFinite(n) && n >= 0 && n <= 100) {
        updates.twelfthMarks = {
          ...(profile?.twelfthMarks || {}),
          percentage: n,
          ...(stream.trim() ? { stream: stream.trim() } : {}),
        };
      }
    }
    if (dailyStudyHours !== '' && dailyStudyHours !== null) {
      const h = Number(dailyStudyHours);
      if (Number.isFinite(h) && h >= 1 && h <= 16) updates.studyHoursPerDay = h;
    }
    if (preferredLanguage) updates.preferredLanguage = preferredLanguage;
    if (learningMode) updates.learningModePreference = learningMode;
    if (deviceAvailability) updates.deviceAvailability = deviceAvailability;
    if (district.trim() || stateName.trim()) {
      updates.location = {
        ...(profile?.location || {}),
        ...(district.trim() ? { district: district.trim() } : {}),
        ...(stateName.trim() ? { state: stateName.trim() } : {}),
        ...(willingToRelocate !== null ? { willingToRelocate } : {}),
      };
    }
    return updates;
  };

  const handleSubmit = async (e) => {
    e?.preventDefault();
    setErrorMsg('');

    const formObj = {
      desiredCareer,
      desiredCourse,
      educationLevel,
      stream,
      focusSubjects,
      targetExams,
      district,
      state: stateName,
      willingToRelocate,
      budgetInr,
      dailyStudyHours,
      preferredLanguage,
      learningMode,
      deviceAvailability,
    };

    const validationError = validateWizardForm(formObj);
    if (validationError) {
      setErrorMsg(validationError);
      toast.error(validationError);
      return;
    }

    if (tenthPct !== '' && (Number(tenthPct) < 0 || Number(tenthPct) > 100 || Number.isNaN(Number(tenthPct)))) {
      const msg = '10th marks percentage must be between 0 and 100.';
      setErrorMsg(msg);
      return;
    }
    if (twelfthPct !== '' && (Number(twelfthPct) < 0 || Number(twelfthPct) > 100 || Number.isNaN(Number(twelfthPct)))) {
      const msg = '12th marks percentage must be between 0 and 100.';
      setErrorMsg(msg);
      return;
    }

    setSubmitting(true);
    try {
      const profileUpdates = buildProfileUpdates();
      if (Object.keys(profileUpdates).length > 0) {
        await api.put('/profile', profileUpdates).catch(() => {});
      }

      const payload = buildWizardPayload(formObj);
      const res =
        mode === 'regenerate'
          ? await roadmapAPI.regenerate(payload)
          : await roadmapAPI.wizard(payload);
      const rm = res?.data?.data?.roadmap || res?.data?.roadmap;
      if (!rm) throw new Error('Roadmap response was empty');

      toast.success(
        mode === 'regenerate'
          ? 'Roadmap updated (existing progress preserved)!'
          : 'Personalized roadmap created!'
      );
      onSuccess?.(rm);
    } catch (err) {
      const msg = err.response?.data?.message || err.message || 'Failed to generate roadmap';
      setErrorMsg(msg);
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  const content = (
    <form onSubmit={handleSubmit} className="bg-white rounded-3xl border border-zinc-200 p-6 sm:p-8 space-y-6 shadow-xs">
      <div className="flex items-start justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded-full mb-2">
            {mode === 'regenerate' ? 'Update Roadmap (Progress Preserved)' : 'Create My Roadmap Wizard'}
          </span>
          <h2 className="text-xl sm:text-2xl font-extrabold text-zinc-900">
            {mode === 'regenerate' ? 'Update Goals & Constraints' : 'Build Your Personalized Roadmap'}
          </h2>
          <p className="text-xs sm:text-sm text-zinc-500 mt-1">
            Apni current class/education aur goal batayein. Optional ya sensitive fields aap skip kar sakte hain.
          </p>
        </div>
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="px-3 py-1.5 rounded-xl bg-zinc-100 text-zinc-700 hover:bg-zinc-200 text-xs font-bold"
          >
            ✕ Close
          </button>
        )}
      </div>

      {/* Stepper */}
      <div className="grid grid-cols-3 gap-2">
        {[
          { n: 1, label: '1. Academic Info' },
          { n: 2, label: '2. Career / Exam Goal' },
          { n: 3, label: '3. Study & Constraints' },
        ].map((s) => (
          <button
            key={s.n}
            type="button"
            onClick={() => setStep(s.n)}
            className={`px-3 py-2 rounded-xl text-xs font-bold border text-center transition-all ${
              step === s.n
                ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs'
                : 'bg-zinc-50 text-zinc-600 border-zinc-200 hover:bg-zinc-100'
            }`}
          >
            {s.label}
          </button>
        ))}
      </div>

      {errorMsg && (
        <div className="bg-red-50 border border-red-200 text-red-700 rounded-xl px-4 py-3 text-xs font-semibold">
          {errorMsg}
        </div>
      )}

      {/* STEP 1: Academic Info */}
      {step === 1 && (
        <div className="space-y-4">
          <div>
            <label className="text-xs font-bold text-zinc-700 block mb-2">
              Current Class / Education Stage <span className="text-zinc-400 font-normal">(Optional)</span>
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {WIZARD_EDUCATION_LEVELS.map((lvl) => (
                <button
                  key={lvl.value}
                  type="button"
                  onClick={() => setEducationLevel(educationLevel === lvl.value ? '' : lvl.value)}
                  className={`px-3 py-2 rounded-xl border text-xs font-semibold text-left transition-all ${
                    educationLevel === lvl.value
                      ? 'bg-emerald-50 border-emerald-600 text-emerald-900'
                      : 'bg-zinc-50 border-zinc-200 text-zinc-700 hover:border-zinc-300'
                  }`}
                >
                  {lvl.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid sm:grid-cols-3 gap-3">
            <div>
              <label className="text-xs font-bold text-zinc-700 block mb-1">Stream / Subjects (Optional)</label>
              <input
                type="text"
                value={stream}
                onChange={(e) => setStream(e.target.value)}
                placeholder="e.g. PCB, PCM, Commerce, Arts"
                className="w-full bg-zinc-50 focus:bg-white border border-zinc-200 rounded-xl px-3.5 py-2.5 text-sm text-zinc-900 focus:outline-none focus:border-emerald-500"
              />
            </div>
            <div>
              <label className="text-xs font-bold text-zinc-700 block mb-1">10th Marks % (Skippable)</label>
              <input
                type="number"
                min="0"
                max="100"
                step="0.1"
                value={tenthPct}
                onChange={(e) => setTenthPct(e.target.value)}
                placeholder="Leave blank to skip"
                className="w-full bg-zinc-50 focus:bg-white border border-zinc-200 rounded-xl px-3.5 py-2.5 text-sm text-zinc-900 focus:outline-none focus:border-emerald-500"
              />
            </div>
            <div>
              <label className="text-xs font-bold text-zinc-700 block mb-1">12th Marks % (Skippable)</label>
              <input
                type="number"
                min="0"
                max="100"
                step="0.1"
                value={twelfthPct}
                onChange={(e) => setTwelfthPct(e.target.value)}
                placeholder="Leave blank to skip"
                className="w-full bg-zinc-50 focus:bg-white border border-zinc-200 rounded-xl px-3.5 py-2.5 text-sm text-zinc-900 focus:outline-none focus:border-emerald-500"
              />
            </div>
          </div>

          {isSchoolStudent && (
            <div className="bg-emerald-50/70 border border-emerald-200 rounded-2xl p-4 space-y-3">
              {(educationLevel === '11th' || educationLevel === '12th') && (
                <div>
                  <label className="text-xs font-bold text-emerald-950 block mb-1.5">
                    Quick Stream Select <span className="font-normal text-emerald-800">(Class 11–12, Optional)</span>
                  </label>
                  <div className="flex flex-wrap gap-1.5">
                    {SCHOOL_STREAM_PRESETS.map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => setStream(stream === preset ? '' : preset)}
                        className={`px-2.5 py-1 rounded-lg text-xs font-semibold border transition-all ${
                          stream.toLowerCase() === preset.toLowerCase()
                            ? 'bg-emerald-600 text-white border-emerald-600'
                            : 'bg-white text-zinc-700 border-zinc-200 hover:border-emerald-400'
                        }`}
                      >
                        {preset}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div>
                <label className="text-xs font-bold text-emerald-950 block mb-1.5">
                  Subjects You Want to Study Now <span className="font-normal text-emerald-800">(Skippable — powers Class syllabus &amp; stage teacher matching)</span>
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {subjectChipOptions.map((sub) => {
                    const selected = focusSubjects.includes(sub);
                    return (
                      <button
                        key={sub}
                        type="button"
                        onClick={() => toggleFocusSubject(sub)}
                        className={`px-2.5 py-1 rounded-lg text-xs font-semibold border transition-all ${
                          selected
                            ? 'bg-teal-600 text-white border-teal-600'
                            : 'bg-white text-zinc-700 border-zinc-200 hover:border-teal-400'
                        }`}
                      >
                        {selected ? '✓ ' : '+ '}
                        {sub}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => setStep(2)}
              className="px-5 py-2.5 rounded-xl bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-700"
            >
              Next: Career &amp; Exam Goal →
            </button>
          </div>
        </div>
      )}

      {/* STEP 2: Career / Course / Exams */}
      {step === 2 && (
        <div className="space-y-4">
          <div>
            <label className="text-xs font-bold text-zinc-700 block mb-1">
              Desired Career / Dream Goal{' '}
              {isSchoolStudent && (focusSubjects.length > 0 || stream.trim()) ? (
                <span className="text-zinc-400 font-normal">(Optional — subjects/stream selected)</span>
              ) : (
                '*'
              )}
            </label>
            <input
              type="text"
              value={desiredCareer}
              onChange={(e) => setDesiredCareer(e.target.value)}
              placeholder="e.g. Software Engineer, Doctor, IAS Officer, CA..."
              className="w-full bg-zinc-50 focus:bg-white border border-zinc-200 rounded-xl px-3.5 py-2.5 text-sm text-zinc-900 focus:outline-none focus:border-emerald-500"
            />
            <div className="flex flex-wrap gap-1.5 mt-2">
              {filteredGoals.map((g) => (
                <button
                  key={g}
                  type="button"
                  onClick={() => setDesiredCareer(g)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition-all ${
                    desiredCareer === g
                      ? 'bg-emerald-600 text-white border-emerald-600'
                      : 'bg-zinc-100 text-zinc-700 border-zinc-200 hover:bg-zinc-200'
                  }`}
                >
                  {g}
                </button>
              ))}
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-bold text-zinc-700 block mb-1">
                Desired Course / Degree <span className="text-zinc-400 font-normal">(Optional if career given)</span>
              </label>
              <input
                type="text"
                value={desiredCourse}
                onChange={(e) => setDesiredCourse(e.target.value)}
                placeholder="e.g. B.Tech CSE, MBBS, BCA, LLB"
                className="w-full bg-zinc-50 focus:bg-white border border-zinc-200 rounded-xl px-3.5 py-2.5 text-sm text-zinc-900 focus:outline-none focus:border-emerald-500"
              />
            </div>
            <div>
              <label className="text-xs font-bold text-zinc-700 block mb-1">
                Target Exams <span className="text-zinc-400 font-normal">(Optional, comma-separated)</span>
              </label>
              <input
                type="text"
                value={targetExams}
                onChange={(e) => setTargetExams(e.target.value)}
                placeholder="e.g. JEE Main, NEET-UG, CUET"
                className="w-full bg-zinc-50 focus:bg-white border border-zinc-200 rounded-xl px-3.5 py-2.5 text-sm text-zinc-900 focus:outline-none focus:border-emerald-500"
              />
            </div>
          </div>

          <div className="flex justify-between">
            <button
              type="button"
              onClick={() => setStep(1)}
              className="px-4 py-2 rounded-xl bg-zinc-100 text-zinc-700 text-xs font-bold hover:bg-zinc-200"
            >
              ← Back
            </button>
            <button
              type="button"
              onClick={() => setStep(3)}
              className="px-5 py-2.5 rounded-xl bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-700"
            >
              Next: Study &amp; Constraints →
            </button>
          </div>
        </div>
      )}

      {/* STEP 3: Constraints & Preferences (Skippable) */}
      {step === 3 && (
        <div className="space-y-4">
          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-bold text-zinc-700 block mb-1">
                Daily Study Hours (1–16) <span className="text-zinc-400 font-normal">(Optional)</span>
              </label>
              <input
                type="number"
                min="1"
                max="16"
                step="0.5"
                value={dailyStudyHours}
                onChange={(e) => setDailyStudyHours(e.target.value)}
                placeholder="e.g. 3"
                className="w-full bg-zinc-50 focus:bg-white border border-zinc-200 rounded-xl px-3.5 py-2.5 text-sm text-zinc-900 focus:outline-none focus:border-emerald-500"
              />
            </div>
            <div>
              <label className="text-xs font-bold text-zinc-700 block mb-1">
                Annual Budget ₹ (INR) <span className="text-zinc-400 font-normal">(Skippable)</span>
              </label>
              <input
                type="number"
                min="0"
                value={budgetInr}
                onChange={(e) => setBudgetInr(e.target.value)}
                placeholder="Skip if you prefer not to share"
                className="w-full bg-zinc-50 focus:bg-white border border-zinc-200 rounded-xl px-3.5 py-2.5 text-sm text-zinc-900 focus:outline-none focus:border-emerald-500"
              />
            </div>
          </div>

          <div className="grid sm:grid-cols-3 gap-3">
            <div>
              <label className="text-xs font-bold text-zinc-700 block mb-1">District (Optional)</label>
              <input
                type="text"
                value={district}
                onChange={(e) => setDistrict(e.target.value)}
                placeholder="e.g. Kanpur, Patna"
                className="w-full bg-zinc-50 focus:bg-white border border-zinc-200 rounded-xl px-3.5 py-2.5 text-sm text-zinc-900 focus:outline-none focus:border-emerald-500"
              />
            </div>
            <div>
              <label className="text-xs font-bold text-zinc-700 block mb-1">State (Optional)</label>
              <input
                type="text"
                value={stateName}
                onChange={(e) => setStateName(e.target.value)}
                placeholder="e.g. Uttar Pradesh, Bihar"
                className="w-full bg-zinc-50 focus:bg-white border border-zinc-200 rounded-xl px-3.5 py-2.5 text-sm text-zinc-900 focus:outline-none focus:border-emerald-500"
              />
            </div>
            <div>
              <label className="text-xs font-bold text-zinc-700 block mb-1">Willing to Relocate?</label>
              <select
                value={willingToRelocate === null ? '' : String(willingToRelocate)}
                onChange={(e) =>
                  setWillingToRelocate(e.target.value === '' ? null : e.target.value === 'true')
                }
                className="w-full bg-zinc-50 border border-zinc-200 rounded-xl px-3 py-2.5 text-sm text-zinc-900 focus:outline-none focus:border-emerald-500"
              >
                <option value="">Prefer not to specify</option>
                <option value="true">Yes, open to relocate</option>
                <option value="false">No, stay near home district</option>
              </select>
            </div>
          </div>

          <div className="grid sm:grid-cols-3 gap-3">
            <div>
              <label className="text-xs font-bold text-zinc-700 block mb-1">Language</label>
              <select
                value={preferredLanguage}
                onChange={(e) => setPreferredLanguage(e.target.value)}
                className="w-full bg-zinc-50 border border-zinc-200 rounded-xl px-3 py-2.5 text-sm text-zinc-900 focus:outline-none"
              >
                <option value="en">English</option>
                <option value="hi">Hindi (हिन्दी)</option>
              </select>
            </div>
            <div>
              <label className="text-xs font-bold text-zinc-700 block mb-1">Learning Mode</label>
              <select
                value={learningMode}
                onChange={(e) => setLearningMode(e.target.value)}
                className="w-full bg-zinc-50 border border-zinc-200 rounded-xl px-3 py-2.5 text-sm text-zinc-900 focus:outline-none"
              >
                <option value="hybrid">Hybrid</option>
                <option value="online">Online</option>
                <option value="offline">Offline</option>
              </select>
            </div>
            <div>
              <label className="text-xs font-bold text-zinc-700 block mb-1">Device Access</label>
              <select
                value={deviceAvailability}
                onChange={(e) => setDeviceAvailability(e.target.value)}
                className="w-full bg-zinc-50 border border-zinc-200 rounded-xl px-3 py-2.5 text-sm text-zinc-900 focus:outline-none"
              >
                <option value="smartphone_only">Smartphone Only</option>
                <option value="laptop_pc">Laptop / PC</option>
                <option value="tablet">Tablet</option>
                <option value="shared_device">Shared Family Device</option>
              </select>
            </div>
          </div>

          <div className="bg-amber-50 border border-amber-200 rounded-xl px-4 py-2.5 text-[11px] text-amber-900">
            <strong>Transparency Note:</strong> {ESTIMATE_DISCLAIMER_TEXT}
          </div>

          <div className="flex justify-between gap-3 pt-1">
            <button
              type="button"
              onClick={() => setStep(2)}
              className="px-4 py-2.5 rounded-xl bg-zinc-100 text-zinc-700 text-xs font-bold hover:bg-zinc-200"
            >
              ← Back
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 text-white text-sm font-bold hover:from-emerald-700 hover:to-teal-700 disabled:opacity-50 shadow-xs"
            >
              {submitting
                ? 'Generating Roadmap...'
                : mode === 'regenerate'
                  ? 'Update My Roadmap'
                  : 'Create My Roadmap'}
            </button>
          </div>
        </div>
      )}
    </form>
  );

  if (!isModal) return content;

  return (
    <div className="fixed inset-0 z-50 bg-zinc-900/50 backdrop-blur-xs overflow-y-auto p-4 flex items-start sm:items-center justify-center">
      <div className="w-full max-w-3xl my-6">{content}</div>
    </div>
  );
}
