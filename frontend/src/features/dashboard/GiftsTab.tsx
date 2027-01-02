import { useMemo, useState, type FormEvent } from 'react';
import { Button, Modal } from '../../components/ui/Primitives';
import { apiRequest } from '../../lib/api';
import { downloadCsv } from '../../lib/csv';
import type { DashboardStats, GiftRecord, Guest, PaymentMethod } from '../../types/wedding';

interface GiftsTabProps {
  token: string;
  gifts: GiftRecord[];
  guests: Guest[];
  stats: DashboardStats;
  preselectedGuest?: Guest | null;
  onClearPreselectedGuest?: () => void;
  onRefresh: () => Promise<void>;
  onStatus: (msg: string, isError?: boolean) => void;
}

export function GiftsTab({
  token,
  gifts,
  guests,
  stats,
  preselectedGuest,
  onClearPreselectedGuest,
  onRefresh,
  onStatus,
}: GiftsTabProps) {
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingGift, setEditingGift] = useState<GiftRecord | null>(null);
  const [guestSearch, setGuestSearch] = useState('');
  const [formState, setFormState] = useState({
    guest_id: '' as string,
    contributor_name: '',
    amount_khr: '0',
    amount_usd: '0',
    payment_method: 'cash' as PaymentMethod,
    notes: '',
  });
  const [saving, setSaving] = useState(false);

  // Open modal automatically when triggered from Guests tab "Gift" button
  if (preselectedGuest && !modalOpen) {
    setEditingGift(null);
    setFormState({
      guest_id: preselectedGuest.id,
      contributor_name: preselectedGuest.name,
      amount_khr: '0',
      amount_usd: '0',
      payment_method: 'cash',
      notes: '',
    });
    setGuestSearch(preselectedGuest.name);
    setModalOpen(true);
    onClearPreselectedGuest?.();
  }

  const filteredGifts = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return gifts;
    return gifts.filter(
      (g) =>
        g.contributor_name.toLowerCase().includes(q) ||
        (g.linked_guest_name || '').toLowerCase().includes(q),
    );
  }, [gifts, search]);

  const matchingGuests = useMemo(() => {
    const q = guestSearch.trim().toLowerCase();
    if (!q) return guests.slice(0, 8);
    return guests
      .filter((g) => g.name.toLowerCase().includes(q) || g.invite_code.toLowerCase().includes(q))
      .slice(0, 8);
  }, [guests, guestSearch]);

  const giftedPct = stats.totalGuests
    ? Math.round((stats.giftedGuestCount / stats.totalGuests) * 100)
    : 0;

  function openAddModal() {
    setEditingGift(null);
    setGuestSearch('');
    setFormState({
      guest_id: '',
      contributor_name: '',
      amount_khr: '0',
      amount_usd: '0',
      payment_method: 'cash',
      notes: '',
    });
    setModalOpen(true);
  }

  function openEditModal(gift: GiftRecord) {
    setEditingGift(gift);
    setGuestSearch(gift.linked_guest_name || gift.contributor_name);
    setFormState({
      guest_id: gift.guest_id || '',
      contributor_name: gift.contributor_name,
      amount_khr: String(gift.amount_khr || 0),
      amount_usd: String(gift.amount_usd || 0),
      payment_method: gift.payment_method,
      notes: gift.notes || '',
    });
    setModalOpen(true);
  }

  async function handleSave(e: FormEvent) {
    e.preventDefault();
    if (!formState.contributor_name.trim()) return;
    setSaving(true);
    try {
      const payload = {
        guest_id: formState.guest_id || null,
        contributor_name: formState.contributor_name.trim(),
        amount_khr: Math.max(0, Number(formState.amount_khr) || 0),
        amount_usd: Math.max(0, Number(formState.amount_usd) || 0),
        payment_method: formState.payment_method,
        notes: formState.notes,
      };
      if (editingGift) {
        await apiRequest(`/api/admin/gifts/${encodeURIComponent(editingGift.id)}`, {
          method: 'PUT',
          token,
          body: JSON.stringify(payload),
        });
        onStatus('Gift record updated.');
      } else {
        await apiRequest('/api/admin/gifts', {
          method: 'POST',
          token,
          body: JSON.stringify(payload),
        });
        onStatus('Gift recorded.');
      }
      setModalOpen(false);
      await onRefresh();
    } catch (err) {
      onStatus(err instanceof Error ? err.message : 'Failed to save gift.', true);
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(gift: GiftRecord) {
    if (!window.confirm(`Delete gift entry from ${gift.contributor_name}?`)) return;
    try {
      await apiRequest(`/api/admin/gifts/${encodeURIComponent(gift.id)}`, {
        method: 'DELETE',
        token,
      });
      onStatus('Gift entry deleted.');
      await onRefresh();
    } catch (err) {
      onStatus(err instanceof Error ? err.message : 'Failed to delete gift.', true);
    }
  }

  function handleExportCsv() {
    downloadCsv(
      'wedding-gifts-chong-dai.csv',
      ['Contributor', 'Amount (KHR)', 'Amount (USD)', 'Method', 'Recorded At', 'Notes'],
      filteredGifts.map((g) => [
        g.contributor_name,
        g.amount_khr,
        g.amount_usd,
        g.payment_method.toUpperCase(),
        g.recorded_at,
        g.notes,
      ]),
    );
  }

  return (
    <section className="dash-panel" role="tabpanel">
      <div className="dash-panel__heading">
        <div>
          <h2>Gifts / Chong Dai (តារាងចំណងដៃ)</h2>
          <p className="dash-muted">
            Track monetary contributions in KHR &amp; USD across Cash and KHQR.
          </p>
        </div>
        <div className="dash-actions">
          <Button variant="secondary" onClick={handleExportCsv}>
            Export CSV
          </Button>
          <Button onClick={openAddModal}>+ Record Gift (ចងដៃ)</Button>
        </div>
      </div>

      <div className="dash-analytics-grid">
        <article className="dash-list-card">
          <p className="dash-stat__label">Total Finance (ហិរញ្ញវត្ថុសរុប)</p>
          <div style={{ fontSize: 20, fontWeight: 600, color: '#174431' }}>
            {stats.totalGiftKhr.toLocaleString()} ៛ &nbsp;/&nbsp; $
            {Number(stats.totalGiftUsd).toLocaleString(undefined, { minimumFractionDigits: 2 })}
          </div>
          <p className="dash-stat__sub">
            {stats.totalGiftEntries} entries · Cash: {stats.cashGiftCount} · KHQR:{' '}
            {stats.khqrGiftCount}
          </p>
        </article>
        <article className="dash-list-card">
          <p className="dash-stat__label">Guest Gift Progress (ស្ថិតិភ្ញៀវ)</p>
          <div style={{ fontSize: 20, fontWeight: 600, color: '#174431' }}>
            {stats.giftedGuestCount} / {stats.totalGuests} guests ({giftedPct}%)
          </div>
          <div className="dash-progress-bar">
            <div className="dash-progress-bar__fill" style={{ width: `${giftedPct}%` }} />
          </div>
        </article>
      </div>

      <div className="dash-field" style={{ maxWidth: 340 }}>
        <label htmlFor="gift-search">Search contributor</label>
        <input
          id="gift-search"
          type="search"
          placeholder="Search name…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      {!filteredGifts.length ? (
        <div className="dash-empty">No gift contributions recorded yet.</div>
      ) : (
        <div className="dash-table-wrap">
          <table className="dash-table">
            <thead>
              <tr>
                <th>Contributor</th>
                <th>Amount (KHR)</th>
                <th>Amount (USD)</th>
                <th>Method</th>
                <th>Recorded At</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredGifts.map((gift) => (
                <tr key={gift.id}>
                  <td>
                    <strong>{gift.contributor_name}</strong>
                    {gift.notes ? (
                      <div className="dash-muted" style={{ fontSize: 12 }}>
                        {gift.notes}
                      </div>
                    ) : null}
                  </td>
                  <td>{gift.amount_khr ? `${gift.amount_khr.toLocaleString()} ៛` : '—'}</td>
                  <td>
                    {Number(gift.amount_usd) > 0
                      ? `$${Number(gift.amount_usd).toFixed(2)}`
                      : '—'}
                  </td>
                  <td>
                    <span className="dash-badge dash-badge--tag">
                      {gift.payment_method === 'khqr' ? 'KHQR' : 'Cash (សាច់ប្រាក់)'}
                    </span>
                  </td>
                  <td style={{ fontSize: 13 }}>{new Date(gift.recorded_at).toLocaleString()}</td>
                  <td>
                    <div className="dash-actions">
                      <Button size="sm" variant="secondary" onClick={() => openEditModal(gift)}>
                        Edit
                      </Button>
                      <Button size="sm" variant="danger" onClick={() => handleDelete(gift)}>
                        Delete
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal
        open={modalOpen}
        title={editingGift ? 'Edit Gift Entry' : 'Record Wedding Gift (ចងដៃ)'}
        onClose={() => setModalOpen(false)}
      >
        <form onSubmit={handleSave}>
          <div className="dash-field">
            <label htmlFor="gift-guest-lookup">Link to Guest (optional — search name or code)</label>
            <input
              id="gift-guest-lookup"
              type="search"
              placeholder="Type guest name or 8-char code…"
              value={guestSearch}
              onChange={(e) => setGuestSearch(e.target.value)}
            />
            {guestSearch && matchingGuests.length > 0 ? (
              <div
                style={{
                  border: '1px solid #e2dfd0',
                  borderRadius: 8,
                  maxHeight: 140,
                  overflowY: 'auto',
                  marginTop: 4,
                }}
              >
                {matchingGuests.map((g) => (
                  <button
                    key={g.id}
                    type="button"
                    onClick={() => {
                      setFormState((prev) => ({
                        ...prev,
                        guest_id: g.id,
                        contributor_name: g.name,
                      }));
                      setGuestSearch(g.name);
                    }}
                    style={{
                      display: 'block',
                      width: '100%',
                      textAlign: 'left',
                      padding: '7px 10px',
                      border: 0,
                      borderBottom: '1px solid #f1efe3',
                      background: formState.guest_id === g.id ? '#e5f3ea' : '#fff',
                      cursor: 'pointer',
                      fontSize: 13,
                    }}
                  >
                    {g.name} <span className="dash-code">({g.invite_code})</span>
                  </button>
                ))}
              </div>
            ) : null}
          </div>

          <div className="dash-field">
            <label htmlFor="gift-contributor">Contributor Name *</label>
            <input
              id="gift-contributor"
              required
              value={formState.contributor_name}
              onChange={(e) => setFormState({ ...formState, contributor_name: e.target.value })}
            />
          </div>

          <div className="dash-form-grid">
            <div className="dash-field">
              <label htmlFor="gift-khr">Amount (KHR / រៀល)</label>
              <input
                id="gift-khr"
                type="number"
                min={0}
                step={1000}
                value={formState.amount_khr}
                onChange={(e) => setFormState({ ...formState, amount_khr: e.target.value })}
              />
            </div>
            <div className="dash-field">
              <label htmlFor="gift-usd">Amount (USD / ដុល្លារ)</label>
              <input
                id="gift-usd"
                type="number"
                min={0}
                step="0.01"
                value={formState.amount_usd}
                onChange={(e) => setFormState({ ...formState, amount_usd: e.target.value })}
              />
            </div>
          </div>

          <div className="dash-field">
            <label htmlFor="gift-method">Payment Method</label>
            <select
              id="gift-method"
              value={formState.payment_method}
              onChange={(e) =>
                setFormState({ ...formState, payment_method: e.target.value as PaymentMethod })
              }
            >
              <option value="cash">Cash (សាច់ប្រាក់)</option>
              <option value="khqr">KHQR</option>
            </select>
          </div>

          <div className="dash-field">
            <label htmlFor="gift-notes">Notes</label>
            <input
              id="gift-notes"
              value={formState.notes}
              onChange={(e) => setFormState({ ...formState, notes: e.target.value })}
            />
          </div>

          <div className="dash-actions" style={{ justifyContent: 'flex-end' }}>
            <Button variant="secondary" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? 'Saving…' : 'Save Gift'}
            </Button>
          </div>
        </form>
      </Modal>
    </section>
  );
}
