import { useState, useEffect } from 'react';
import api from '../../api/axios';
import BackButton from '../../components/common/BackButton';

export default function MentorReviewsPage() {
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/mentor/reviews')
      .then(({ data }) => setReviews(data.data.reviews || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="flex justify-center py-20"><div className="h-10 w-10 animate-spin rounded-full border-4 border-zinc-200 border-t-teal-600" /></div>;

  return (
    <div className="space-y-6 max-w-[1200px] mx-auto">
      <BackButton to="/dashboard" label="Back to Dashboard" />
      <h1 className="text-2xl font-extrabold text-zinc-900">Mentor Notes &amp; Reviews</h1>

      {reviews.length === 0 ? (
        <div className="bg-zinc-50 rounded-2xl border border-zinc-200 p-12 text-center">
          <h3 className="text-xl font-bold text-zinc-900 mb-2">No reviews or notes yet</h3>
          <p className="text-sm text-zinc-600">Feedback notes you leave for students will appear here.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {reviews.map((review, i) => (
            <div key={review._id || i} className="bg-white rounded-2xl border border-zinc-200 p-6 shadow-xs">
              <div className="flex items-center gap-3 mb-3">
                <div className="w-10 h-10 bg-gradient-to-br from-teal-600 to-emerald-600 rounded-full flex items-center justify-center text-white font-bold text-sm">
                  {review.studentName?.[0] || '?'}
                </div>
                <div>
                  <h3 className="font-bold text-sm text-zinc-900">{review.studentName}</h3>
                  <p className="text-xs text-zinc-500">{new Date(review.createdAt).toLocaleDateString()}</p>
                </div>
              </div>
              <p className="text-sm text-zinc-700">{review.comment || review.content}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
