import { useState, type FormEvent } from 'react';
import { Button, Modal } from '../../components/ui/Primitives';
import { apiRequest } from '../../lib/api';
import type { ScheduleItem } from '../../types/wedding';

interface ScheduleTabProps {
  token: string;
  items: ScheduleItem[];
  onRefresh: () => Promise<void>;
  onStatus: (msg: string, isError?: boolean) => void;
}

const KHMER_WEDDING_PRESETS = [
  { event_time: '06:30 AM', title_km: 'ជួបជុំភ្ញៀវកិត្តិយស', title_en: 'Guests Gathering' },
  { event_time: '07:30 AM', title_km: 'ពិធីហែជំនូន (ហែលកំណត់)', title_en: 'Groom Procession' },
  { event_time: '08:30 AM', title_km: 'ពិធីសែនកុងម៉ា និងបំពាក់ចិញ្ចៀន', title_en: 'Ancestral Blessing & Ring Exchange' },
  { event_time: '09:00 AM', title_km: 'ពិធីកាត់សក់បង្កក់សិរី', title_en: 'Hair Cutting Ceremony' },
  { event_time: '10:30 AM', title_km: 'ពិធីបង្វិលពពិល និងចងដៃ', title_en: 'Popil & Wrist-Tying Ceremony' },
  { event_time: '12:00 PM', title_km: 'ពិសាភោជនាហារពេលថ្ងៃត្រង់', title_en: 'Ceremonial Lunch' },
  { event_time: '05:00 PM', title_km: 'ទទួលស្វាគមន៍ភ្ញៀវកិត្តិយស', title_en: 'Evening Reception Welcome' },
  { event_time: '06:30 PM', title_km: 'ពិសាភោជនាហារពេលល្ងាច', title_en: 'Wedding Dinner & Celebration' },
];

export function ScheduleTab({ token, items, onRefresh, onStatus }: ScheduleTabProps) {
  const [formState, setFormState] = useState({
    event_date: '2027-01-18',
    event_time: '07:00 AM',
    title_km: '',
    title_en: '',
    description_km: '',
    description_en: '',
  });
  const [saving, setSaving] = useState(false);
  const [presetsOpen, setPresetsOpen] = useState(false);

  async function handleAdd(e: FormEvent) {
    e.preventDefault();
    if (!formState.title_km.trim() || !formState.title_en.trim()) return;
    setSaving(true);
    try {
      await apiRequest('/api/admin/schedule', {
        method: 'POST',
        token,
        body: JSON.stringify({ ...formState, sort_order: items.length + 1 }),
      });
      setFormState((prev) => ({
        ...prev,
        title_km: '',
        title_en: '',
        description_km: '',
        description_en: '',
      }));
      onStatus('Schedule item added.');
      await onRefresh();
    } catch (err) {
      onStatus(err instanceof Error ? err.message : 'Failed to add schedule item.', true);
    } finally {
      setSaving(false);
    }
  }

  async function handleApplyPreset(preset: (typeof KHMER_WEDDING_PRESETS)[number]) {
    setSaving(true);
    try {
      await apiRequest('/api/admin/schedule', {
        method: 'POST',
        token,
        body: JSON.stringify({
          event_date: formState.event_date,
          event_time: preset.event_time,
          title_km: preset.title_km,
          title_en: preset.title_en,
          description_km: '',
          description_en: '',
          sort_order: items.length + 1,
        }),
      });
      onStatus(`Added "${preset.title_en}".`);
      await onRefresh();
    } catch (err) {
      onStatus(err instanceof Error ? err.message : 'Failed to add preset.', true);
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: string) {
    try {
      await apiRequest(`/api/admin/schedule/${encodeURIComponent(id)}`, {
        method: 'DELETE',
        token,
      });
      onStatus('Schedule item removed.');
      await onRefresh();
    } catch (err) {
      onStatus(err instanceof Error ? err.message : 'Failed to delete schedule item.', true);
    }
  }

  return (
    <section className="dash-panel" role="tabpanel">
      <div className="dash-panel__heading">
        <div>
          <h2>Ceremony Schedule (កាលវិភាគកម្មវិធី)</h2>
          <p className="dash-muted">
            Manage the wedding program displayed on the public invitation.
          </p>
        </div>
        <Button variant="secondary" onClick={() => setPresetsOpen(true)}>
          Khmer Ceremony Presets
        </Button>
      </div>

      {!items.length ? (
        <div className="dash-empty" style={{ marginBottom: 18 }}>
          No schedule items yet. Add one below or pick from Khmer Ceremony Presets.
        </div>
      ) : (
        <div className="dash-list" style={{ marginBottom: 22 }}>
          {items.map((item) => (
            <article
              key={item.id}
              className="dash-list-card"
              style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}
            >
              <div>
                <strong>
                  {item.event_date} · {item.event_time}
                </strong>
                <div>
                  {item.title_km} / {item.title_en}
                </div>
                {item.description_km || item.description_en ? (
                  <p className="dash-muted" style={{ fontSize: 13 }}>
                    {item.description_km || item.description_en}
                  </p>
                ) : null}
              </div>
              <Button size="sm" variant="danger" onClick={() => handleDelete(item.id)}>
                Delete
              </Button>
            </article>
          ))}
        </div>
      )}

      <form onSubmit={handleAdd} className="dash-list-card">
        <h3 style={{ marginTop: 0, fontFamily: 'Georgia, serif' }}>Add Schedule Item</h3>
        <div className="dash-form-grid">
          <div className="dash-field">
            <label htmlFor="sched-date">Date</label>
            <input
              id="sched-date"
              type="date"
              required
              value={formState.event_date}
              onChange={(e) => setFormState({ ...formState, event_date: e.target.value })}
            />
          </div>
          <div className="dash-field">
            <label htmlFor="sched-time">Time</label>
            <input
              id="sched-time"
              required
              placeholder="e.g. 07:30 AM"
              value={formState.event_time}
              onChange={(e) => setFormState({ ...formState, event_time: e.target.value })}
            />
          </div>
          <div className="dash-field">
            <label htmlFor="sched-title-km">Title (Khmer)</label>
            <input
              id="sched-title-km"
              required
              value={formState.title_km}
              onChange={(e) => setFormState({ ...formState, title_km: e.target.value })}
            />
          </div>
          <div className="dash-field">
            <label htmlFor="sched-title-en">Title (English)</label>
            <input
              id="sched-title-en"
              required
              value={formState.title_en}
              onChange={(e) => setFormState({ ...formState, title_en: e.target.value })}
            />
          </div>
        </div>
        <Button type="submit" disabled={saving}>
          {saving ? 'Adding…' : '+ Add New'}
        </Button>
      </form>

      <Modal
        open={presetsOpen}
        title="Khmer Wedding Ceremony Presets"
        onClose={() => setPresetsOpen(false)}
      >
        <div className="dash-list">
          {KHMER_WEDDING_PRESETS.map((preset) => (
            <div
              key={preset.event_time + preset.title_en}
              className="dash-list-card"
              style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}
            >
              <div>
                <strong>{preset.event_time}</strong> — {preset.title_km}
                <div className="dash-muted" style={{ fontSize: 12 }}>
                  {preset.title_en}
                </div>
              </div>
              <Button size="sm" onClick={() => handleApplyPreset(preset)} disabled={saving}>
                Add
              </Button>
            </div>
          ))}
        </div>
      </Modal>
    </section>
  );
}
