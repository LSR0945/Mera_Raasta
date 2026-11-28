import { useState, useEffect } from 'react';
import toast from 'react-hot-toast';
import api from '../../api/axios';
import BackButton from '../../components/common/BackButton';

export default function ResumeInterviewPage() {
  const [quizzes, setQuizzes] = useState([]);
  const [selectedQuiz, setSelectedQuiz] = useState(null);
  const [questions, setQuestions] = useState([]);
  const [currentQ, setCurrentQ] = useState(0);
  const [answers, setAnswers] = useState({});
  const [submitted, setSubmitted] = useState(false);
  const [score, setScore] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/quizzes')
      .then(({ data }) => setQuizzes(data.data.quizzes || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const startQuiz = async (quiz) => {
    try {
      const { data } = await api.get(`/quizzes/${quiz.slug}`);
      const loadedQuiz = data.data.quiz;
      const qs = loadedQuiz?.questions || data.data.questions || [];
      if (!qs.length) return toast.error('No questions available in this quiz yet.');
      setQuestions(qs);
      setSelectedQuiz(loadedQuiz?.title || quiz.title);
      setCurrentQ(0);
      setAnswers({});
      setSubmitted(false);
      setScore(0);
    } catch {
      toast.error('Failed to load quiz');
    }
  };

  const selectAnswer = (qIdx, aIdx) => setAnswers((prev) => ({ ...prev, [qIdx]: aIdx }));

  const submitQuiz = () => {
    let s = 0;
    questions.forEach((q, i) => {
      if (answers[i] === q.correctAnswerIndex) s++;
    });
    setScore(s);
    setSubmitted(true);
  };

  if (selectedQuiz && questions.length > 0) {
    const q = questions[currentQ];
    return (
      <div className="max-w-3xl mx-auto space-y-6">
        <button
          onClick={() => { setSelectedQuiz(null); setQuestions([]); }}
          className="inline-flex items-center gap-2 text-sm font-semibold text-zinc-700 hover:text-zinc-900 px-3.5 py-2 rounded-xl bg-white hover:bg-zinc-50 border border-zinc-200 shadow-xs"
        >
          ← Back to Quizzes
        </button>

        <div className="flex items-center justify-between">
          <h2 className="text-xl font-bold text-zinc-900">{selectedQuiz}</h2>
          <span className="text-xs font-semibold text-zinc-500">Question {currentQ + 1} of {questions.length}</span>
        </div>

        <div className="w-full h-2 bg-zinc-100 rounded-full overflow-hidden">
          <div className="h-full bg-emerald-600 rounded-full transition-all" style={{ width: `${((currentQ + 1) / questions.length) * 100}%` }} />
        </div>

        {!submitted ? (
          <div className="bg-white border border-zinc-200 rounded-2xl p-6 shadow-xs">
            <p className="text-base font-semibold text-zinc-900 mb-5">{q.question}</p>
            <div className="space-y-2.5">
              {(q.options || []).map((opt, i) => (
                <button key={i} onClick={() => selectAnswer(currentQ, i)}
                  className={`w-full text-left p-3.5 rounded-xl text-sm border transition-all ${answers[currentQ] === i ? 'border-emerald-500 bg-emerald-50 text-emerald-900 font-semibold' : 'border-zinc-200 bg-white hover:bg-zinc-50 text-zinc-700'}`}>
                  {String.fromCharCode(65 + i)}. {opt}
                </button>
              ))}
            </div>
            <div className="flex justify-between mt-6">
              <button onClick={() => setCurrentQ(Math.max(0, currentQ - 1))} disabled={currentQ === 0}
                className="px-4 py-2 text-sm text-zinc-500 hover:text-zinc-900 disabled:opacity-30">Previous</button>
              {currentQ < questions.length - 1 ? (
                <button onClick={() => setCurrentQ(currentQ + 1)} className="px-6 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold rounded-xl">Next</button>
              ) : (
                <button onClick={submitQuiz} className="px-6 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold rounded-xl">Submit</button>
              )}
            </div>
          </div>
        ) : (
          <div className="bg-white border border-zinc-200 rounded-2xl p-8 text-center shadow-xs">
            <h3 className="text-3xl font-extrabold text-zinc-900 mb-2">{score} / {questions.length}</h3>
            <p className="text-sm text-zinc-600 mb-6">
              {score >= questions.length * 0.8 ? 'Strong performance!' : score >= questions.length * 0.5 ? 'Solid effort — keep practicing.' : 'Review the core concepts and try again.'}
            </p>
            <button onClick={() => { setSelectedQuiz(null); setQuestions([]); }}
              className="px-6 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold rounded-xl">Back to Quizzes</button>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <BackButton to="/dashboard" label="Back to Dashboard" />
      <h1 className="text-2xl font-bold text-zinc-900">Resume &amp; Interview Prep</h1>

      <div className="bg-white border border-zinc-200 rounded-2xl p-6 shadow-xs">
        <h2 className="text-xs font-bold text-zinc-500 uppercase tracking-wider mb-4">Interview Quizzes</h2>
        {loading ? (
          <p className="text-sm text-zinc-500">Loading quizzes...</p>
        ) : quizzes.length === 0 ? (
          <p className="text-sm text-zinc-500">No quizzes available yet.</p>
        ) : (
          <div className="grid sm:grid-cols-2 gap-4">
            {quizzes.map((q) => (
              <button key={q._id || q.slug} type="button" onClick={() => startQuiz(q)}
                className="text-left bg-zinc-50/70 hover:bg-white rounded-xl p-4 border border-zinc-200 hover:border-emerald-400 hover:shadow-sm transition-all group">
                <h3 className="font-bold text-sm text-zinc-900 group-hover:text-emerald-700 transition-colors">{q.title}</h3>
                <p className="text-xs text-zinc-600 mt-1">{q.description}</p>
                <div className="flex items-center justify-between mt-3">
                  <div className="flex gap-2 text-[11px] font-medium">
                    <span className="bg-emerald-50 text-emerald-700 border border-emerald-200 px-2.5 py-0.5 rounded-full">{q.category}</span>
                    <span className="bg-zinc-100 text-zinc-700 border border-zinc-200 px-2.5 py-0.5 rounded-full capitalize">{q.difficulty}</span>
                  </div>
                  <span className="text-xs text-emerald-700 font-semibold">Start →</span>
                </div>
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="bg-white border border-zinc-200 rounded-2xl p-6 shadow-xs">
        <h2 className="text-xs font-bold text-zinc-500 uppercase tracking-wider mb-4">Resume Guidelines</h2>
        <div className="grid sm:grid-cols-2 gap-3">
          {[
            { tip: 'Keep it concise (1 page)', desc: 'Highlight recent projects, skills, and measurable impact first.' },
            { tip: 'Start bullets with action verbs', desc: 'Use Built, Designed, Implemented, Optimized instead of Responsible for.' },
            { tip: 'Quantify outcomes', desc: 'Show numbers such as latency improved, users served, or score achieved.' },
            { tip: 'Tailor to the role', desc: 'Mirror key tools and terminology from the job description.' },
          ].map((r, i) => (
            <div key={i} className="p-4 bg-zinc-50 border border-zinc-200/80 rounded-xl">
              <p className="text-sm font-semibold text-zinc-900">{r.tip}</p>
              <p className="text-xs text-zinc-600 mt-1">{r.desc}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
