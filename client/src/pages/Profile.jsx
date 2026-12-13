import { useEffect, useState } from 'react';
import PageShell from '../components/layout/PageShell';
import Button from '../components/common/Button';
import Input from '../components/common/Input';
import EmptyState from '../components/common/EmptyState';
import SkillCard from '../components/skills/SkillCard';
import SkillForm from '../components/skills/SkillForm';
import SkillTag from '../components/skills/SkillTag';
import api from '../api/axios';
import useAuth from '../hooks/useAuth';

export default function Profile() {
  const { refresh } = useAuth();
  const [skills, setSkills] = useState([]);
  const [learnTags, setLearnTags] = useState([]);
  const [tagInput, setTagInput] = useState('');
  const [tagError, setTagError] = useState('');
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingSkill, setEditingSkill] = useState(null);

  const loadProfile = async () => {
    try {
      const { data } = await api.get('/users/me');
      setSkills(data.skills || []);
      setLearnTags(data.learnTags || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProfile();
  }, []);

  const handleSaveSkill = async (payload) => {
    if (editingSkill) {
      const { data } = await api.patch(`/skills/${editingSkill._id}`, payload);
      setSkills((prev) => prev.map((s) => (s._id === editingSkill._id ? data.skill : s)));
      setEditingSkill(null);
    } else {
      const { data } = await api.post('/skills', payload);
      setSkills((prev) => [data.skill, ...prev]);
      setShowForm(false);
    }
  };

  const handleDeactivate = async (skill) => {
    const { data } = await api.delete(`/skills/${skill._id}`);
    setSkills((prev) => prev.map((s) => (s._id === skill._id ? data.skill : s)));
  };

  const saveTags = async (nextTags) => {
    const { data } = await api.patch('/users/me', { learnTags: nextTags });
    setLearnTags(data.user.learnTags || []);
    await refresh();
  };

  const handleAddTag = async (e) => {
    e.preventDefault();
    const clean = tagInput.trim().toLowerCase();
    if (!clean) {
      setTagError('Enter a tag');
      return;
    }
    if (learnTags.includes(clean)) {
      setTagInput('');
      return;
    }
    setTagError('');
    await saveTags([...learnTags, clean]);
    setTagInput('');
  };

  const handleRemoveTag = async (tag) => {
    await saveTags(learnTags.filter((t) => t !== tag));
  };

  return (
    <PageShell>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-semibold text-charcoal">Your Profile</h1>
        </div>

        {loading ? (
          <p className="text-sm text-charcoal/70">Loading profile...</p>
        ) : (
          <div className="grid gap-8 lg:grid-cols-3">
            <div className="space-y-4 lg:col-span-2">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-semibold text-charcoal">Skills you teach</h2>
                {!showForm && !editingSkill && (
                  <Button onClick={() => setShowForm(true)}>Add skill</Button>
                )}
              </div>

              {(showForm || editingSkill) && (
                <SkillForm
                  initial={editingSkill}
                  onSubmit={handleSaveSkill}
                  onCancel={() => {
                    setShowForm(false);
                    setEditingSkill(null);
                  }}
                />
              )}

              {skills.length === 0 ? (
                <EmptyState
                  message="No skills yet"
                  actionLabel="Add skill"
                  onAction={() => setShowForm(true)}
                />
              ) : (
                <div className="space-y-3">
                  {skills.map((skill) => (
                    <SkillCard
                      key={skill._id}
                      skill={skill}
                      onEdit={(s) => {
                        setShowForm(false);
                        setEditingSkill(s);
                      }}
                      onDeactivate={handleDeactivate}
                    />
                  ))}
                </div>
              )}
            </div>

            <div className="space-y-4">
              <h2 className="text-lg font-semibold text-charcoal">Skills you want to learn</h2>
              <form onSubmit={handleAddTag} className="flex items-start gap-2">
                <div className="flex-1">
                  <Input
                    id="learn-tag"
                    value={tagInput}
                    onChange={(e) => {
                      setTagInput(e.target.value);
                      setTagError('');
                    }}
                    error={tagError}
                    placeholder="e.g. figma"
                  />
                </div>
                <Button type="submit">Add</Button>
              </form>

              {learnTags.length === 0 ? (
                <p className="text-sm text-charcoal/60">No learn tags yet.</p>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {learnTags.map((tag) => (
                    <SkillTag key={tag} tag={tag} onRemove={handleRemoveTag} />
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </PageShell>
  );
}
