import { useEffect, useState } from 'react';
import PageShell from '../components/layout/PageShell';
import Button from '../components/common/Button';
import Input from '../components/common/Input';
import EmptyState from '../components/common/EmptyState';
import SkillCard from '../components/skills/SkillCard';
import SkillForm from '../components/skills/SkillForm';
import SkillTag from '../components/skills/SkillTag';
import ProfileDetailsForm from '../components/profile/ProfileDetailsForm';
import WeeklyAvailabilityPlanner, {
  DEFAULT_WEEKLY_AVAILABILITY,
  normalizeAvailabilityForPlanner,
} from '../components/profile/WeeklyAvailabilityPlanner';
import api from '../api/axios';
import useAuth from '../hooks/useAuth';

export default function Profile() {
  const { refresh } = useAuth();
  const [profile, setProfile] = useState(null);
  const [skills, setSkills] = useState([]);
  const [learnTags, setLearnTags] = useState([]);
  const [availability, setAvailability] = useState(DEFAULT_WEEKLY_AVAILABILITY);
  const [savingAvailability, setSavingAvailability] = useState(false);
  const [availabilityMsg, setAvailabilityMsg] = useState({ type: '', text: '' });
  const [tagInput, setTagInput] = useState('');
  const [tagError, setTagError] = useState('');
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingSkill, setEditingSkill] = useState(null);
  const [skillMsg, setSkillMsg] = useState({ type: '', text: '' });

  const loadProfile = async () => {
    try {
      const { data } = await api.get('/users/me');
      setProfile(data.user);
      setSkills(data.skills || []);
      setLearnTags(data.learnTags || []);
      setAvailability(normalizeAvailabilityForPlanner(data.user?.availability));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProfile();
  }, []);

  useEffect(() => {
    if (!editingSkill) return undefined;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        setEditingSkill(null);
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [editingSkill]);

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
    setSkillMsg({ type: '', text: '' });
    try {
      const { data } = await api.delete(`/skills/${skill._id}`);
      setSkills((prev) => prev.map((s) => (s._id === skill._id ? data.skill : s)));
      setSkillMsg({ type: 'success', text: `"${skill.name}" deactivated.` });
    } catch (err) {
      setSkillMsg({ type: 'error', text: err.response?.data?.error?.message || 'Could not deactivate skill.' });
    }
  };

  const handleActivate = async (skill) => {
    setSkillMsg({ type: '', text: '' });
    try {
      const { data } = await api.patch(`/skills/${skill._id}`, { isActive: true });
      setSkills((prev) => prev.map((s) => (s._id === skill._id ? data.skill : s)));
      setSkillMsg({ type: 'success', text: `"${skill.name}" activated.` });
    } catch (err) {
      setSkillMsg({ type: 'error', text: err.response?.data?.error?.message || 'Could not activate skill.' });
    }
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

  const handleSaveAvailability = async (scheduleToSave) => {
    setAvailabilityMsg({ type: '', text: '' });
    setSavingAvailability(true);
    try {
      const { data } = await api.patch('/users/me', { availability: scheduleToSave });
      setAvailability(normalizeAvailabilityForPlanner(data.user?.availability));
      await refresh();
      setAvailabilityMsg({ type: 'success', text: 'Availability saved.' });
    } catch (err) {
      setAvailabilityMsg({
        type: 'error',
        text: err.response?.data?.error?.message || err.response?.data?.message || 'Failed to save availability.',
      });
    } finally {
      setSavingAvailability(false);
    }
  };

  return (
    <PageShell>
      <div className="page space-y-6">
        <div className="flex items-center justify-between">
          <h1>Your Profile</h1>
        </div>

        {profile && !loading && (
          <ProfileDetailsForm
            user={profile}
            onSaved={async (next) => {
              setProfile(next);
              await refresh();
            }}
          />
        )}

        {loading ? (
          <p className="text-sm text-muted">Loading profile...</p>
        ) : (
          <div className="grid gap-8 lg:grid-cols-3">
            <div className="space-y-4 lg:col-span-2">
              <div className="flex items-center justify-between">
                <h2>Skills you teach</h2>
                {!showForm && !editingSkill && (
                  <Button onClick={() => setShowForm(true)}>Add skill</Button>
                )}
              </div>

              {showForm && (
                <SkillForm
                  onSubmit={handleSaveSkill}
                  onCancel={() => {
                    setShowForm(false);
                  }}
                />
              )}

              {skillMsg.text && (
                <p
                  className="text-xs font-semibold"
                  style={{ color: skillMsg.type === 'error' ? 'var(--accent)' : 'var(--ink)' }}
                >
                  {skillMsg.text}
                </p>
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
                      onActivate={handleActivate}
                    />
                  ))}
                </div>
              )}
            </div>

            <div className="space-y-4">
              <h2 className="text-lg font-semibold text-ink">Skills you want to learn</h2>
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
                <p className="text-sm text-muted">No learn tags yet.</p>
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

        {!loading && (
          <WeeklyAvailabilityPlanner
            availability={availability}
            onChange={setAvailability}
            onSave={handleSaveAvailability}
            saving={savingAvailability}
            message={availabilityMsg}
            onClearMessage={() => setAvailabilityMsg({ type: '', text: '' })}
          />
        )}

        {editingSkill && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
            role="dialog"
            aria-modal="true"
            aria-labelledby="edit-skill-modal-title"
            onClick={(e) => {
              if (e.target === e.currentTarget) setEditingSkill(null);
            }}
          >
            <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-card bg-card shadow-xl">
              <div className="flex items-center justify-between border-b border-line px-6 py-4">
                <h2 id="edit-skill-modal-title" className="text-lg font-semibold text-ink">
                  Edit course
                </h2>
                <button
                  type="button"
                  onClick={() => setEditingSkill(null)}
                  aria-label="Close modal"
                  className="rounded-md px-2 py-1 text-sm text-muted hover:text-ink"
                >
                  ✕
                </button>
              </div>
              <div className="p-2">
                <SkillForm
                  initial={editingSkill}
                  onSubmit={handleSaveSkill}
                  onCancel={() => setEditingSkill(null)}
                />
              </div>
            </div>
          </div>
        )}
      </div>
    </PageShell>
  );
}
