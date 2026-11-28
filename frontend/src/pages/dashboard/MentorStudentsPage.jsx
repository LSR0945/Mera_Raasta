import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../../api/axios';
import BackButton from '../../components/common/BackButton';

export default function MentorStudentsPage() {
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  useEffect(() => {
    api.get('/mentor/students').then(({ data }) => setStudents(data.data.students || [])).catch(() => {}).finally(() => setLoading(false));
  }, []);

  const filtered = students.filter((s) => s.name?.toLowerCase().includes(search.toLowerCase()) || s.email?.toLowerCase().includes(search.toLowerCase()));

  if (loading) return <div className="flex justify-center py-20"><div className="h-10 w-10 animate-spin rounded-full border-4 border-zinc-200 border-t-teal-600" /></div>;

  return (
    <div className="space-y-6 max-w-[1200px] mx-auto">
      <BackButton to="/dashboard" label="Back to Dashboard" />
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-extrabold text-zinc-900">My Students</h1>
        <div className="text-sm text-zinc-500">{students.length} student{students.length !== 1 ? 's' : ''}</div>
      </div>

      <div className="bg-white rounded-2xl border border-zinc-200 p-4 shadow-xs">
        <input type="text" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search students..."
          className="w-full px-4 py-3 border border-zinc-200 rounded-xl text-sm text-zinc-900 bg-zinc-50/70 focus:bg-white focus:border-teal-500 outline-none placeholder:text-zinc-400" />
      </div>

      {filtered.length === 0 ? (
        <div className="bg-zinc-50 rounded-2xl border border-zinc-200 p-12 text-center">
          <h3 className="text-xl font-bold text-zinc-900 mb-2">{search ? 'No students found' : 'No students assigned yet'}</h3>
          <p className="text-sm text-zinc-600">{search ? 'Try a different search' : 'Students will appear here once assigned to you'}</p>
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((student) => (
            <Link key={student._id} to={`/dashboard/students/${student._id}`} className="bg-white rounded-2xl border border-zinc-200 p-6 shadow-xs hover:border-teal-400 hover:shadow-md transition-all">
              <div className="flex items-center gap-4 mb-4">
                <div className="w-12 h-12 bg-gradient-to-br from-teal-600 to-emerald-600 rounded-full flex items-center justify-center text-white font-bold text-lg">
                  {student.name?.[0] || '?'}
                </div>
                <div className="min-w-0">
                  <h3 className="font-bold text-zinc-900 truncate">{student.name}</h3>
                  <p className="text-xs text-zinc-500 truncate">{student.email}</p>
                </div>
              </div>
              <div className="space-y-2 text-xs">
                <div className="flex justify-between">
                  <span className="text-zinc-500">Class</span>
                  <span className="font-semibold text-zinc-800">{student.class || 'Not set'}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-zinc-500">Interest</span>
                  <span className="font-semibold text-zinc-800">{student.interest || 'Not set'}</span>
                </div>
                <div>
                  <div className="flex justify-between mb-1">
                    <span className="text-zinc-500">Progress</span>
                    <span className="font-bold text-teal-700">{student.progress || 0}%</span>
                  </div>
                  <div className="h-2 bg-zinc-100 rounded-full overflow-hidden">
                    <div className="h-full bg-teal-600 rounded-full" style={{ width: `${student.progress || 0}%` }} />
                  </div>
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
