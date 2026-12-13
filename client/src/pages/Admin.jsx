import { useEffect, useState } from 'react';
import PageShell from '../components/layout/PageShell';
import Spinner from '../components/common/Spinner';
import SettingsForm from '../components/admin/SettingsForm';
import AuditTable from '../components/admin/AuditTable';
import RevenueSummary from '../components/admin/RevenueSummary';
import api from '../api/axios';

export default function Admin() {
  const [tab, setTab] = useState('settings');
  const [settings, setSettings] = useState(null);
  const [audit, setAudit] = useState([]);
  const [revenue, setRevenue] = useState(null);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState('');

  const loadAll = async () => {
    setLoading(true);
    try {
      const [sRes, aRes, rRes] = await Promise.all([
        api.get('/admin/settings'),
        api.get('/admin/audit'),
        api.get('/admin/revenue'),
      ]);
      setSettings(sRes.data.settings);
      setAudit(aRes.data.items || []);
      setRevenue(rRes.data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const handleSaveSettings = async (payload) => {
    setMessage('');
    const { data } = await api.patch('/admin/settings', payload);
    setSettings(data.settings);
    setMessage('Settings updated and recorded in audit trail.');
    const aRes = await api.get('/admin/audit');
    setAudit(aRes.data.items || []);
  };

  return (
    <PageShell>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h1 className="text-2xl font-semibold text-charcoal">Admin Panel</h1>
          <div className="flex gap-2">
            {[
              { id: 'settings', label: 'Settings' },
              { id: 'audit', label: 'Audit trail' },
              { id: 'revenue', label: 'Revenue' },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`rounded-control px-4 py-2 text-sm font-semibold ${
                  tab === t.id
                    ? 'bg-charcoal text-offwhite'
                    : 'border border-charcoal/20 bg-offwhite text-charcoal'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        {message && <p className="text-sm font-semibold text-accent">{message}</p>}

        {loading ? (
          <div className="flex justify-center py-8">
            <Spinner />
          </div>
        ) : tab === 'settings' ? (
          <SettingsForm settings={settings} onSave={handleSaveSettings} />
        ) : tab === 'audit' ? (
          <AuditTable items={audit} />
        ) : (
          <RevenueSummary revenue={revenue} />
        )}
      </div>
    </PageShell>
  );
}
