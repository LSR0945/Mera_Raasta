import { useState, useEffect } from 'react';
import toast from 'react-hot-toast';
import { teacherAPI } from '../../api/teacher';
import BackButton from '../../components/common/BackButton';

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

export default function TeacherProfilePage() {
  const [loading, setLoading] = useState(true);
  const [savingProfile, setSavingProfile] = useState(false);
  const [savingAvail, setSavingAvail] = useState(false);
  const [submittingVerif, setSubmittingVerif] = useState(false);
  const [verificationStatus, setVerificationStatus] = useState('unverified');
  const [verificationRemarks, setVerificationRemarks] = useState('');

  // Public Profile fields
  const [displayName, setDisplayName] = useState('');
  const [photoUrl, setPhotoUrl] = useState('');
  const [intro, setIntro] = useState('');
  const [highestQualification, setHighestQualification] = useState('');
  const [yearsOfExperience, setYearsOfExperience] = useState(0);
  const [teachingStyle, setTeachingStyle] = useState('');
  const [languagesText, setLanguagesText] = useState('');
  const [teachingModes, setTeachingModes] = useState(['online']);
  const [city, setCity] = useState('');
  const [district, setDistrict] = useState('');
  const [stateName, setStateName] = useState('');
  const [perHourInr, setPerHourInr] = useState('');
  const [monthlyInr, setMonthlyInr] = useState('');
  const [demoClassFeeInr, setDemoClassFeeInr] = useState('0');
  const [isFreeDemo, setIsFreeDemo] = useState(true);

  const [degrees, setDegrees] = useState([]);
  const [pastInstitutions, setPastInstitutions] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [demoVideos, setDemoVideos] = useState([]);

  // Availability
  const [isAcceptingStudents, setIsAcceptingStudents] = useState(true);
  const [weeklySlots, setWeeklySlots] = useState([]);

  // Private verification vault
  const [personalPhone, setPersonalPhone] = useState('');
  const [personalEmail, setPersonalEmail] = useState('');
  const [residentialAddress, setResidentialAddress] = useState('');
  const [idProofType, setIdProofType] = useState('aadhaar_masked');
  const [idProofLast4, setIdProofLast4] = useState('');
  const [idProofDocumentUrl, setIdProofDocumentUrl] = useState('');
  const [degreeUrlsText, setDegreeUrlsText] = useState('');

  useEffect(() => {
    teacherAPI
      .getMyProfile()
      .then(({ data }) => {
        const p = data?.data?.profile;
        const v = data?.data?.verification;
        const a = data?.data?.availability;
        if (p) {
          setVerificationStatus(p.verificationStatus || 'unverified');
          setVerificationRemarks(p.verificationRemarks || '');
          setDisplayName(p.displayName || '');
          setPhotoUrl(p.photoUrl || '');
          setIntro(p.intro || '');
          setHighestQualification(p.highestQualification || '');
          setYearsOfExperience(p.yearsOfExperience ?? 0);
          setTeachingStyle(p.teachingStyle || '');
          setLanguagesText((p.languages || []).join(', '));
          setTeachingModes(p.teachingModes?.length ? p.teachingModes : ['online']);
          setCity(p.location?.city || '');
          setDistrict(p.location?.district || '');
          setStateName(p.location?.state || '');
          setPerHourInr(p.feeStructure?.perHourInr ?? '');
          setMonthlyInr(p.feeStructure?.monthlyInr ?? '');
          setDemoClassFeeInr(p.feeStructure?.demoClassFeeInr ?? 0);
          setIsFreeDemo(p.feeStructure?.isFreeDemo ?? true);
          setDegrees(p.degreesAndCertificates || []);
          setPastInstitutions(p.pastInstitutions || []);
          setSubjects(p.subjects || []);
          setDemoVideos(p.demoVideos || []);
        }
        if (a) {
          setIsAcceptingStudents(a.isAcceptingStudents ?? true);
          setWeeklySlots(a.weeklySlots || []);
        }
        if (v) {
          setPersonalPhone(v.personalPhone || '');
          setPersonalEmail(v.personalEmail || '');
          setResidentialAddress(v.residentialAddress || '');
          setIdProofType(v.idProofType || 'aadhaar_masked');
          setIdProofLast4(v.idProofLast4 || '');
          setIdProofDocumentUrl(v.idProofDocumentUrl || '');
          setDegreeUrlsText((v.degreeCertificateUrls || []).join(', '));
        }
      })
      .catch(() => toast.error('Failed to load teacher profile'))
      .finally(() => setLoading(false));
  }, []);

  const toggleMode = (m) => {
    setTeachingModes((prev) =>
      prev.includes(m) ? (prev.length > 1 ? prev.filter((x) => x !== m) : prev) : [...prev, m]
    );
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      await teacherAPI.updateMyProfile({
        displayName,
        photoUrl,
        intro,
        highestQualification,
        yearsOfExperience: Number(yearsOfExperience) || 0,
        teachingStyle,
        languages: languagesText.split(',').map((s) => s.trim()).filter(Boolean),
        teachingModes,
        location: { city, district, state: stateName },
        degreesAndCertificates: degrees.filter((d) => d.title?.trim()),
        pastInstitutions: pastInstitutions.filter((inst) => inst.name?.trim()),
        subjects: subjects.filter((s) => s.subjectName?.trim()),
        demoVideos: demoVideos.filter((v) => v.title?.trim() && v.url?.trim()),
        feeStructure: {
          perHourInr: perHourInr === '' ? null : Number(perHourInr),
          monthlyInr: monthlyInr === '' ? null : Number(monthlyInr),
          demoClassFeeInr: isFreeDemo ? 0 : Number(demoClassFeeInr) || 0,
          isFreeDemo,
        },
      });
      toast.success('Teacher profile saved!');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save profile');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleSaveAvailability = async () => {
    setSavingAvail(true);
    try {
      await teacherAPI.updateMyAvailability({ isAcceptingStudents, weeklySlots });
      toast.success('Availability updated!');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save availability');
    } finally {
      setSavingAvail(false);
    }
  };

  const handleSubmitVerification = async (e) => {
    e.preventDefault();
    setSubmittingVerif(true);
    try {
      const { data } = await teacherAPI.submitVerification({
        personalPhone,
        personalEmail,
        residentialAddress,
        idProofType,
        idProofLast4,
        idProofDocumentUrl,
        degreeCertificateUrls: degreeUrlsText.split(',').map((u) => u.trim()).filter(Boolean),
      });
      setVerificationStatus(data?.data?.verificationStatus || 'pending_review');
      toast.success('Verification documents submitted for Super Admin review!');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Verification submission failed');
    } finally {
      setSubmittingVerif(false);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center py-20">
        <div className="w-10 h-10 border-4 border-zinc-200 border-t-emerald-600 rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <BackButton to="/dashboard" label="Back to Teacher Dashboard" />

      <div className="bg-white border border-zinc-200 rounded-3xl p-6 shadow-xs flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-zinc-900">Teacher Profile &amp; Verification</h1>
          <p className="text-xs text-zinc-500 mt-0.5">
            Verification status: <strong className="uppercase text-emerald-700">{verificationStatus.replace('_', ' ')}</strong>
          </p>
          {verificationRemarks && (
            <p className="text-xs text-amber-800 mt-1">Admin note: {verificationRemarks}</p>
          )}
        </div>
      </div>

      {/* Public Profile Form */}
      <form onSubmit={handleSaveProfile} className="bg-white border border-zinc-200 rounded-3xl p-6 sm:p-8 space-y-5 shadow-xs">
        <h2 className="text-lg font-extrabold text-zinc-900">1. Public Teaching Profile &amp; Expertise</h2>

        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="text-xs font-bold text-zinc-700 block mb-1">Display Name *</label>
            <input value={displayName} onChange={(e) => setDisplayName(e.target.value)} required
              className="w-full bg-zinc-50 border border-zinc-200 rounded-xl px-3.5 py-2.5 text-sm" />
          </div>
          <div>
            <label className="text-xs font-bold text-zinc-700 block mb-1">Photo URL</label>
            <input value={photoUrl} onChange={(e) => setPhotoUrl(e.target.value)} placeholder="https://..."
              className="w-full bg-zinc-50 border border-zinc-200 rounded-xl px-3.5 py-2.5 text-sm" />
          </div>
        </div>

        <div>
          <label className="text-xs font-bold text-zinc-700 block mb-1">Introduction &amp; Teaching Approach</label>
          <textarea value={intro} onChange={(e) => setIntro(e.target.value)} rows={3}
            className="w-full bg-zinc-50 border border-zinc-200 rounded-xl px-3.5 py-2.5 text-sm" />
        </div>

        <div className="grid sm:grid-cols-3 gap-4">
          <div>
            <label className="text-xs font-bold text-zinc-700 block mb-1">Highest Qualification</label>
            <input value={highestQualification} onChange={(e) => setHighestQualification(e.target.value)} placeholder="e.g. M.Sc Physics, B.Ed"
              className="w-full bg-zinc-50 border border-zinc-200 rounded-xl px-3.5 py-2.5 text-sm" />
          </div>
          <div>
            <label className="text-xs font-bold text-zinc-700 block mb-1">Years of Experience</label>
            <input type="number" min="0" max="70" value={yearsOfExperience} onChange={(e) => setYearsOfExperience(e.target.value)}
              className="w-full bg-zinc-50 border border-zinc-200 rounded-xl px-3.5 py-2.5 text-sm" />
          </div>
          <div>
            <label className="text-xs font-bold text-zinc-700 block mb-1">Languages (comma-separated)</label>
            <input value={languagesText} onChange={(e) => setLanguagesText(e.target.value)} placeholder="English, Hindi"
              className="w-full bg-zinc-50 border border-zinc-200 rounded-xl px-3.5 py-2.5 text-sm" />
          </div>
        </div>

        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="text-xs font-bold text-zinc-700 block mb-1">Teaching Style</label>
            <input value={teachingStyle} onChange={(e) => setTeachingStyle(e.target.value)} placeholder="e.g. Concept-first + PYQ drills"
              className="w-full bg-zinc-50 border border-zinc-200 rounded-xl px-3.5 py-2.5 text-sm" />
          </div>
          <div>
            <label className="text-xs font-bold text-zinc-700 block mb-1">Teaching Modes</label>
            <div className="flex gap-2">
              {['online', 'offline', 'hybrid'].map((m) => (
                <button key={m} type="button" onClick={() => toggleMode(m)}
                  className={`px-3 py-2 rounded-xl text-xs font-bold border capitalize ${
                    teachingModes.includes(m) ? 'bg-emerald-600 text-white border-emerald-600' : 'bg-zinc-50 text-zinc-700 border-zinc-200'
                  }`}>
                  {m}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="grid sm:grid-cols-3 gap-4">
          <input value={city} onChange={(e) => setCity(e.target.value)} placeholder="City"
            className="bg-zinc-50 border border-zinc-200 rounded-xl px-3.5 py-2.5 text-sm" />
          <input value={district} onChange={(e) => setDistrict(e.target.value)} placeholder="District"
            className="bg-zinc-50 border border-zinc-200 rounded-xl px-3.5 py-2.5 text-sm" />
          <input value={stateName} onChange={(e) => setStateName(e.target.value)} placeholder="State"
            className="bg-zinc-50 border border-zinc-200 rounded-xl px-3.5 py-2.5 text-sm" />
        </div>

        {/* Subjects & Syllabus */}
        <div className="space-y-3 border-t border-zinc-100 pt-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-extrabold text-zinc-900">Subjects, Chapters &amp; Syllabus</h3>
            <button type="button"
              onClick={() => setSubjects([...subjects, { subjectName: '', chapters: [], syllabusNotes: '', targetClasses: [], targetExams: [] }])}
              className="text-xs font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-3 py-1.5 rounded-xl">
              + Add Subject
            </button>
          </div>
          {subjects.map((sub, idx) => (
            <div key={idx} className="bg-zinc-50 border border-zinc-200 rounded-2xl p-4 space-y-2.5">
              <div className="flex gap-2">
                <input
                  value={sub.subjectName}
                  onChange={(e) => {
                    const next = [...subjects];
                    next[idx] = { ...next[idx], subjectName: e.target.value };
                    setSubjects(next);
                  }}
                  placeholder="Subject Name (e.g. Physics)"
                  className="flex-1 bg-white border border-zinc-200 rounded-xl px-3 py-2 text-xs font-bold"
                />
                <button type="button" onClick={() => setSubjects(subjects.filter((_, i) => i !== idx))}
                  className="px-2.5 py-1 rounded-lg bg-red-50 text-red-600 text-xs font-bold">✕</button>
              </div>
              <div className="grid sm:grid-cols-2 gap-2">
                <input
                  value={(sub.targetClasses || []).join(', ')}
                  onChange={(e) => {
                    const next = [...subjects];
                    next[idx] = { ...next[idx], targetClasses: e.target.value.split(',').map((s) => s.trim()).filter(Boolean) };
                    setSubjects(next);
                  }}
                  placeholder="Target Classes (e.g. 11th, 12th)"
                  className="bg-white border border-zinc-200 rounded-xl px-3 py-2 text-xs"
                />
                <input
                  value={(sub.targetExams || []).join(', ')}
                  onChange={(e) => {
                    const next = [...subjects];
                    next[idx] = { ...next[idx], targetExams: e.target.value.split(',').map((s) => s.trim()).filter(Boolean) };
                    setSubjects(next);
                  }}
                  placeholder="Target Exams (e.g. NEET-UG, JEE Main)"
                  className="bg-white border border-zinc-200 rounded-xl px-3 py-2 text-xs"
                />
              </div>
              <input
                value={(sub.chapters || []).join(', ')}
                onChange={(e) => {
                  const next = [...subjects];
                  next[idx] = { ...next[idx], chapters: e.target.value.split(',').map((s) => s.trim()).filter(Boolean) };
                  setSubjects(next);
                }}
                placeholder="Chapters / Topics (comma-separated)"
                className="w-full bg-white border border-zinc-200 rounded-xl px-3 py-2 text-xs"
              />
              <input
                value={sub.syllabusNotes || ''}
                onChange={(e) => {
                  const next = [...subjects];
                  next[idx] = { ...next[idx], syllabusNotes: e.target.value };
                  setSubjects(next);
                }}
                placeholder="Syllabus coverage notes"
                className="w-full bg-white border border-zinc-200 rounded-xl px-3 py-2 text-xs"
              />
            </div>
          ))}
        </div>

        {/* Degrees & Past Institutions */}
        <div className="grid sm:grid-cols-2 gap-4 border-t border-zinc-100 pt-4">
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-extrabold text-zinc-800">Degrees &amp; Certificates</span>
              <button type="button" onClick={() => setDegrees([...degrees, { title: '', institution: '', year: '' }])}
                className="text-[11px] font-bold text-emerald-700">+ Add</button>
            </div>
            {degrees.map((d, idx) => (
              <div key={idx} className="bg-zinc-50 border border-zinc-200 rounded-xl p-2.5 space-y-1.5">
                <input value={d.title} onChange={(e) => { const n = [...degrees]; n[idx] = { ...n[idx], title: e.target.value }; setDegrees(n); }}
                  placeholder="Degree / Certificate title" className="w-full bg-white border border-zinc-200 rounded-lg px-2.5 py-1.5 text-xs" />
                <input value={d.institution || ''} onChange={(e) => { const n = [...degrees]; n[idx] = { ...n[idx], institution: e.target.value }; setDegrees(n); }}
                  placeholder="University / Board" className="w-full bg-white border border-zinc-200 rounded-lg px-2.5 py-1.5 text-xs" />
              </div>
            ))}
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-extrabold text-zinc-800">Past Institutions</span>
              <button type="button" onClick={() => setPastInstitutions([...pastInstitutions, { name: '', role: '' }])}
                className="text-[11px] font-bold text-emerald-700">+ Add</button>
            </div>
            {pastInstitutions.map((inst, idx) => (
              <div key={idx} className="bg-zinc-50 border border-zinc-200 rounded-xl p-2.5 space-y-1.5">
                <input value={inst.name} onChange={(e) => { const n = [...pastInstitutions]; n[idx] = { ...n[idx], name: e.target.value }; setPastInstitutions(n); }}
                  placeholder="School / Coaching / College" className="w-full bg-white border border-zinc-200 rounded-lg px-2.5 py-1.5 text-xs" />
                <input value={inst.role || ''} onChange={(e) => { const n = [...pastInstitutions]; n[idx] = { ...n[idx], role: e.target.value }; setPastInstitutions(n); }}
                  placeholder="Role (e.g. Senior Faculty)" className="w-full bg-white border border-zinc-200 rounded-lg px-2.5 py-1.5 text-xs" />
              </div>
            ))}
          </div>
        </div>

        {/* Fees & Demo Videos */}
        <div className="grid sm:grid-cols-3 gap-3 border-t border-zinc-100 pt-4">
          <div>
            <label className="text-xs font-bold text-zinc-700 block mb-1">Per Hour Fee (₹)</label>
            <input type="number" min="0" value={perHourInr} onChange={(e) => setPerHourInr(e.target.value)}
              placeholder="Optional" className="w-full bg-zinc-50 border border-zinc-200 rounded-xl px-3 py-2 text-sm" />
          </div>
          <div>
            <label className="text-xs font-bold text-zinc-700 block mb-1">Monthly Batch Fee (₹)</label>
            <input type="number" min="0" value={monthlyInr} onChange={(e) => setMonthlyInr(e.target.value)}
              placeholder="Optional" className="w-full bg-zinc-50 border border-zinc-200 rounded-xl px-3 py-2 text-sm" />
          </div>
          <div>
            <label className="text-xs font-bold text-zinc-700 block mb-1">Demo Class Fee</label>
            <div className="flex items-center gap-2">
              <label className="flex items-center gap-1.5 text-xs font-semibold">
                <input type="checkbox" checked={isFreeDemo} onChange={(e) => setIsFreeDemo(e.target.checked)} />
                Free Demo
              </label>
              {!isFreeDemo && (
                <input type="number" min="0" value={demoClassFeeInr} onChange={(e) => setDemoClassFeeInr(e.target.value)}
                  className="w-24 bg-zinc-50 border border-zinc-200 rounded-lg px-2 py-1 text-xs" />
              )}
            </div>
          </div>
        </div>

        <button type="submit" disabled={savingProfile}
          className="px-6 py-3 rounded-xl bg-emerald-600 text-white text-sm font-bold hover:bg-emerald-700 disabled:opacity-50">
          {savingProfile ? 'Saving Profile...' : 'Save Public Profile'}
        </button>
      </form>

      {/* Weekly Availability */}
      <div className="bg-white border border-zinc-200 rounded-3xl p-6 sm:p-8 space-y-4 shadow-xs">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <div>
            <h2 className="text-lg font-extrabold text-zinc-900">2. Weekly Availability Slots</h2>
            <p className="text-xs text-zinc-500">Set real time slots (24-hour HH:MM format).</p>
          </div>
          <div className="flex items-center gap-3">
            <label className="text-xs font-semibold flex items-center gap-1.5">
              <input type="checkbox" checked={isAcceptingStudents} onChange={(e) => setIsAcceptingStudents(e.target.checked)} />
              Accepting Students
            </label>
            <button type="button"
              onClick={() => setWeeklySlots([...weeklySlots, { day: 'Monday', startTime: '17:00', endTime: '18:00', mode: 'online' }])}
              className="text-xs font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-3 py-1.5 rounded-xl">
              + Add Slot
            </button>
          </div>
        </div>

        {weeklySlots.map((slot, idx) => (
          <div key={idx} className="grid grid-cols-2 sm:grid-cols-5 gap-2 items-center bg-zinc-50 border border-zinc-200 rounded-xl p-3">
            <select value={slot.day} onChange={(e) => { const n = [...weeklySlots]; n[idx] = { ...n[idx], day: e.target.value }; setWeeklySlots(n); }}
              className="bg-white border border-zinc-200 rounded-lg px-2 py-1.5 text-xs">
              {DAYS.map((d) => <option key={d} value={d}>{d}</option>)}
            </select>
            <input value={slot.startTime} onChange={(e) => { const n = [...weeklySlots]; n[idx] = { ...n[idx], startTime: e.target.value }; setWeeklySlots(n); }}
              placeholder="17:00" className="bg-white border border-zinc-200 rounded-lg px-2 py-1.5 text-xs" />
            <input value={slot.endTime} onChange={(e) => { const n = [...weeklySlots]; n[idx] = { ...n[idx], endTime: e.target.value }; setWeeklySlots(n); }}
              placeholder="18:00" className="bg-white border border-zinc-200 rounded-lg px-2 py-1.5 text-xs" />
            <select value={slot.mode} onChange={(e) => { const n = [...weeklySlots]; n[idx] = { ...n[idx], mode: e.target.value }; setWeeklySlots(n); }}
              className="bg-white border border-zinc-200 rounded-lg px-2 py-1.5 text-xs">
              <option value="online">Online</option><option value="offline">Offline</option><option value="hybrid">Hybrid</option>
            </select>
            <button type="button" onClick={() => setWeeklySlots(weeklySlots.filter((_, i) => i !== idx))}
              className="px-2 py-1.5 rounded-lg bg-red-50 text-red-600 text-xs font-bold">Remove</button>
          </div>
        ))}

        <button type="button" onClick={handleSaveAvailability} disabled={savingAvail}
          className="px-5 py-2.5 rounded-xl bg-teal-600 text-white text-xs font-bold hover:bg-teal-700 disabled:opacity-50">
          {savingAvail ? 'Saving...' : 'Save Availability'}
        </button>
      </div>

      {/* Private Verification Vault */}
      <form onSubmit={handleSubmitVerification} className="bg-white border border-zinc-200 rounded-3xl p-6 sm:p-8 space-y-4 shadow-xs">
        <div>
          <span className="text-[10px] font-bold uppercase tracking-wider bg-amber-50 text-amber-800 border border-amber-200 px-2.5 py-0.5 rounded-full">
            Private Vault — Admin Review Only
          </span>
          <h2 className="text-lg font-extrabold text-zinc-900 mt-1.5">3. Submit Verification Documents</h2>
          <p className="text-xs text-zinc-500">
            Personal contacts and ID documents are NEVER shown publicly or to students.
          </p>
        </div>

        <div className="grid sm:grid-cols-3 gap-3">
          <input value={personalPhone} onChange={(e) => setPersonalPhone(e.target.value)} placeholder="Personal Phone (Private)"
            className="bg-zinc-50 border border-zinc-200 rounded-xl px-3.5 py-2.5 text-sm" />
          <input type="email" value={personalEmail} onChange={(e) => setPersonalEmail(e.target.value)} placeholder="Personal Email (Private)"
            className="bg-zinc-50 border border-zinc-200 rounded-xl px-3.5 py-2.5 text-sm" />
          <input value={residentialAddress} onChange={(e) => setResidentialAddress(e.target.value)} placeholder="Residential Address (Private)"
            className="bg-zinc-50 border border-zinc-200 rounded-xl px-3.5 py-2.5 text-sm" />
        </div>

        <div className="grid sm:grid-cols-3 gap-3">
          <select value={idProofType} onChange={(e) => setIdProofType(e.target.value)}
            className="bg-zinc-50 border border-zinc-200 rounded-xl px-3.5 py-2.5 text-sm">
            <option value="aadhaar_masked">Masked Aadhaar</option>
            <option value="pan">PAN Card</option>
            <option value="passport">Passport</option>
            <option value="driving_license">Driving License</option>
            <option value="other">Other Govt ID</option>
          </select>
          <input value={idProofLast4} onChange={(e) => setIdProofLast4(e.target.value)} maxLength={4} placeholder="ID Last 4 chars"
            className="bg-zinc-50 border border-zinc-200 rounded-xl px-3.5 py-2.5 text-sm" />
          <input value={idProofDocumentUrl} onChange={(e) => setIdProofDocumentUrl(e.target.value)} placeholder="ID Document URL *"
            className="bg-zinc-50 border border-zinc-200 rounded-xl px-3.5 py-2.5 text-sm" />
        </div>

        <input value={degreeUrlsText} onChange={(e) => setDegreeUrlsText(e.target.value)}
          placeholder="Degree Certificate URLs (comma-separated)"
          className="w-full bg-zinc-50 border border-zinc-200 rounded-xl px-3.5 py-2.5 text-sm" />

        <button type="submit" disabled={submittingVerif}
          className="px-6 py-2.5 rounded-xl bg-zinc-900 text-white text-xs font-bold hover:bg-zinc-800 disabled:opacity-50">
          {submittingVerif ? 'Submitting...' : 'Submit for Super Admin Verification'}
        </button>
      </form>
    </div>
  );
}
