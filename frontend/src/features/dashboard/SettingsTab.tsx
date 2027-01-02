import { useEffect, useState, type FormEvent } from 'react';
import { Button } from '../../components/ui/Primitives';
import { apiRequest } from '../../lib/api';
import type { EventSettings } from '../../types/wedding';

interface SettingsTabProps {
  token: string;
  settings: EventSettings | null;
  onRefresh: () => Promise<void>;
  onStatus: (msg: string, isError?: boolean) => void;
}

export function SettingsTab({ token, settings, onRefresh, onStatus }: SettingsTabProps) {
  const [form, setForm] = useState<Partial<EventSettings>>({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (settings) setForm(settings);
  }, [settings]);

  if (!settings) {
    return (
      <section className="dash-panel" role="tabpanel">
        <p className="dash-muted">Loading event settings…</p>
      </section>
    );
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      await apiRequest('/api/admin/settings', {
        method: 'PUT',
        token,
        body: JSON.stringify({
          groom_name_en: form.groom_name_en,
          groom_name_km: form.groom_name_km,
          bride_name_en: form.bride_name_en,
          bride_name_km: form.bride_name_km,
          groom_father_en: form.groom_father_en,
          groom_father_km: form.groom_father_km,
          groom_mother_en: form.groom_mother_en,
          groom_mother_km: form.groom_mother_km,
          bride_father_en: form.bride_father_en,
          bride_father_km: form.bride_father_km,
          bride_mother_en: form.bride_mother_en,
          bride_mother_km: form.bride_mother_km,
          venue_name_en: form.venue_name_en,
          venue_name_km: form.venue_name_km,
          address_en: form.address_en,
          address_km: form.address_km,
          google_maps_url: form.google_maps_url,
          visibility: form.visibility,
          disallow_duplicate_guest_names: form.disallow_duplicate_guest_names,
          khqr_usd_url: form.khqr_usd_url || null,
          khqr_khr_url: form.khqr_khr_url || null,
        }),
      });
      onStatus('Event settings saved.');
      await onRefresh();
    } catch (err) {
      onStatus(err instanceof Error ? err.message : 'Failed to save settings.', true);
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="dash-panel" role="tabpanel">
      <div className="dash-panel__heading">
        <div>
          <h2>Event Settings (កែប្រែព័ត៌មានកម្មវិធី)</h2>
          <p className="dash-muted">
            Configure couple details, venue, Google Maps URL, visibility, and KHQR gift images.
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit}>
        <div className="dash-form-grid">
          <div className="dash-field">
            <label htmlFor="set-groom-km">Groom Name (Khmer)</label>
            <input
              id="set-groom-km"
              value={form.groom_name_km || ''}
              onChange={(e) => setForm({ ...form, groom_name_km: e.target.value })}
            />
          </div>
          <div className="dash-field">
            <label htmlFor="set-groom-en">Groom Name (English)</label>
            <input
              id="set-groom-en"
              value={form.groom_name_en || ''}
              onChange={(e) => setForm({ ...form, groom_name_en: e.target.value })}
            />
          </div>
          <div className="dash-field">
            <label htmlFor="set-bride-km">Bride Name (Khmer)</label>
            <input
              id="set-bride-km"
              value={form.bride_name_km || ''}
              onChange={(e) => setForm({ ...form, bride_name_km: e.target.value })}
            />
          </div>
          <div className="dash-field">
            <label htmlFor="set-bride-en">Bride Name (English)</label>
            <input
              id="set-bride-en"
              value={form.bride_name_en || ''}
              onChange={(e) => setForm({ ...form, bride_name_en: e.target.value })}
            />
          </div>
          <div className="dash-field">
            <label htmlFor="set-venue-km">Venue Name (Khmer)</label>
            <input
              id="set-venue-km"
              value={form.venue_name_km || ''}
              onChange={(e) => setForm({ ...form, venue_name_km: e.target.value })}
            />
          </div>
          <div className="dash-field">
            <label htmlFor="set-venue-en">Venue Name (English)</label>
            <input
              id="set-venue-en"
              value={form.venue_name_en || ''}
              onChange={(e) => setForm({ ...form, venue_name_en: e.target.value })}
            />
          </div>
        </div>

        <div className="dash-field">
          <label htmlFor="set-maps-url">Google Maps URL</label>
          <input
            id="set-maps-url"
            type="url"
            value={form.google_maps_url || ''}
            onChange={(e) => setForm({ ...form, google_maps_url: e.target.value })}
          />
        </div>

        <div className="dash-form-grid">
          <div className="dash-field">
            <label htmlFor="set-khqr-usd">USD KHQR Image URL (optional)</label>
            <input
              id="set-khqr-usd"
              placeholder="https://... or /assets/..."
              value={form.khqr_usd_url || ''}
              onChange={(e) => setForm({ ...form, khqr_usd_url: e.target.value })}
            />
          </div>
          <div className="dash-field">
            <label htmlFor="set-khqr-khr">KHR KHQR Image URL (optional)</label>
            <input
              id="set-khqr-khr"
              placeholder="https://... or /assets/..."
              value={form.khqr_khr_url || ''}
              onChange={(e) => setForm({ ...form, khqr_khr_url: e.target.value })}
            />
          </div>
        </div>

        <div className="dash-form-grid">
          <div className="dash-field">
            <label htmlFor="set-visibility">Invitation Visibility</label>
            <select
              id="set-visibility"
              value={form.visibility || 'public'}
              onChange={(e) =>
                setForm({ ...form, visibility: e.target.value as 'public' | 'private' })
              }
            >
              <option value="public">Public (គ្រប់គ្នា)</option>
              <option value="private">Only Me (សម្រាប់តែខ្ញុំ)</option>
            </select>
          </div>
          <div className="dash-field" style={{ alignContent: 'end' }}>
            <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer' }}>
              <input
                type="checkbox"
                style={{ width: 'auto', minHeight: 'auto' }}
                checked={Boolean(form.disallow_duplicate_guest_names)}
                onChange={(e) =>
                  setForm({ ...form, disallow_duplicate_guest_names: e.target.checked })
                }
              />
              Disallow duplicate guest names
            </label>
          </div>
        </div>

        <Button type="submit" disabled={saving}>
          {saving ? 'Saving…' : 'Save Settings'}
        </Button>
      </form>
    </section>
  );
}
