import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import PageShell from '../components/layout/PageShell';
import Badge from '../components/common/Badge';
import Spinner from '../components/common/Spinner';
import SkillCard from '../components/skills/SkillCard';
import RatingList from '../components/ratings/RatingList';
import api from '../api/axios';

export default function TeacherProfile() {
  const { id } = useParams();
  const [data, setData] = useState(null);
  const [ratings, setRatings] = useState({ items: [], ratingAvg: 0, ratingCount: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    Promise.all([api.get(`/users/${id}/public`), api.get(`/users/${id}/ratings`)])
      .then(([pubRes, ratRes]) => {
        if (active) {
          setData(pubRes.data);
          setRatings(ratRes.data);
        }
      })
      .catch((err) => {
        if (active) setError(err.response?.data?.error?.message || 'Teacher not found');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id]);

  return (
    <PageShell>
      {loading ? (
        <div className="flex justify-center py-12">
          <Spinner />
        </div>
      ) : error ? (
        <p className="text-sm font-semibold text-charcoal">{error}</p>
      ) : (
        <div className="space-y-8">
          <section className="rounded-card bg-charcoal px-6 py-8 text-offwhite">
            <div className="flex flex-wrap items-center gap-3">
              <h1 className="text-2xl font-semibold">{data.user.name}</h1>
              {data.priceSummary?.isNewTeacher && <Badge variant="accent">New teacher</Badge>}
            </div>
            <p className="mt-2 text-sm text-offwhite/80">
              Rating: {data.user.ratingAvg ? data.user.ratingAvg.toFixed(1) : 'No ratings yet'} ({data.user.ratingCount} reviews)
            </p>
            {data.priceSummary?.isNewTeacher && (
              <p className="mt-1 text-xs text-offwhite/75">
                Introductory price: reduced by 20% while this teacher is new, and the teacher keeps the full amount.
              </p>
            )}
            {data.user.bio && <p className="mt-3 max-w-2xl text-sm text-offwhite/90">{data.user.bio}</p>}
          </section>

          <section className="space-y-4">
            <h2 className="text-lg font-semibold text-charcoal">Skills offered</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              {data.skills.map((item) => (
                <div key={item.skill._id} className="space-y-2">
                  <SkillCard skill={item.skill} teacher={data.user} price={item.price} />
                  <Link
                    to={`/book/${item.skill._id}`}
                    className="inline-block rounded-control bg-accent px-4 py-2 text-xs font-semibold text-offwhite hover:opacity-90"
                  >
                    Book a session
                  </Link>
                </div>
              ))}
            </div>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-semibold text-charcoal">Ratings</h2>
            <RatingList
              items={ratings.items}
              ratingAvg={ratings.ratingAvg}
              ratingCount={ratings.ratingCount}
            />
          </section>
        </div>
      )}
    </PageShell>
  );
}
