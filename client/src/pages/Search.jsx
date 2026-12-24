import { useCallback, useEffect, useState } from 'react';
import PageShell from '../components/layout/PageShell';
import Input from '../components/common/Input';
import Select from '../components/common/Select';
import Spinner from '../components/common/Spinner';
import EmptyState from '../components/common/EmptyState';
import SkillCard from '../components/skills/SkillCard';
import api from '../api/axios';
import useApi from '../hooks/useApi';

const CATEGORY_OPTIONS = [
  { value: '', label: 'All categories' },
  { value: 'Programming', label: 'Programming' },
  { value: 'Design', label: 'Design' },
  { value: 'Languages', label: 'Languages' },
  { value: 'Music', label: 'Music' },
  { value: 'Academics', label: 'Academics' },
];

export default function Search() {
  const [q, setQ] = useState('');
  const [category, setCategory] = useState('');
  const [debouncedQ, setDebouncedQ] = useState('');

  const fetchSearch = useCallback(async (query, cat) => {
    const { data } = await api.get('/skills', { params: { q: query, category: cat } });
    return data;
  }, []);

  const fetchMatches = useCallback(async () => {
    const { data } = await api.get('/skills/matches');
    return data;
  }, []);

  const searchApi = useApi(fetchSearch);
  const matchesApi = useApi(fetchMatches);

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedQ(q), 250);
    return () => clearTimeout(timer);
  }, [q]);

  useEffect(() => {
    searchApi.run(debouncedQ, category);
  }, [debouncedQ, category]);

  useEffect(() => {
    matchesApi.run();
  }, []);

  const matches = matchesApi.data?.items || [];
  const results = searchApi.data?.items || [];

  return (
    <PageShell>
      <div className="space-y-8">
        <div>
          <h1 className="text-2xl font-semibold text-charcoal">Find a skill</h1>
          <p className="mt-1 text-sm text-charcoal/70">
            Browse active peer-taught skills or jump into your personalised matches.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <div className="sm:col-span-2">
            <Input
              id="search-q"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search by skill name or category (e.g. python)"
            />
          </div>
          <Select
            id="search-category"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            options={CATEGORY_OPTIONS}
          />
        </div>

        {matches.length > 0 && (
          <section className="space-y-3">
            <h2 className="text-lg font-semibold text-charcoal">Matches you</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              {matches.map((item) => (
                <SkillCard
                  key={item.skill._id}
                  skill={item.skill}
                  teacher={item.teacher}
                  price={item.price}
                  to={item.teacher ? `/teachers/${item.teacher._id || item.teacher.id}` : `/book/${item.skill._id}`}
                />
              ))}
            </div>
          </section>
        )}

        <section className="space-y-3">
          <h2 className="text-lg font-semibold text-charcoal">All skills</h2>

          {searchApi.loading ? (
            <div className="flex justify-center py-8">
              <Spinner />
            </div>
          ) : searchApi.error ? (
            <p className="text-sm font-semibold text-charcoal">{searchApi.error}</p>
          ) : results.length === 0 ? (
            <EmptyState message="No matching skills found." />
          ) : (
            <div className="grid gap-4 sm:grid-cols-2">
              {results.map((item) => (
                <SkillCard
                  key={item.skill._id}
                  skill={item.skill}
                  teacher={item.teacher}
                  price={item.price}
                  to={item.teacher ? `/teachers/${item.teacher._id || item.teacher.id}` : `/book/${item.skill._id}`}
                />
              ))}
            </div>
          )}
        </section>
      </div>
    </PageShell>
  );
}
