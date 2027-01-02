import { useMemo, useState, type FormEvent } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { Button, Modal } from '../../components/ui/Primitives';
import { apiRequest } from '../../lib/api';
import { downloadCsv, extractGuestsFromCsv } from '../../lib/csv';
import type { Guest, InviteStatus } from '../../types/wedding';

interface GuestsTabProps {
  token: string;
  guests: Guest[];
  onRefresh: () => Promise<void>;
  onStatus: (msg: string, isError?: boolean) => void;
  onQuickGift: (guest: Guest) => void;
}

const GUEST_GROUPS = [
  { value: 'general', label: 'General' },
  { value: 'bride_family', label: 'ភ្ញៀវកូនក្រមុំ (Bride)' },
  { value: 'groom_family', label: 'ភ្ញៀវកូនប្រុស (Groom)' },
  { value: 'friends', label: 'Friends' },
  { value: 'vip', label: 'VIP' },
];

function inviteLinkFor(code: string): string {
  const url = new URL('/', window.location.origin);
  url.searchParams.set('code', code);
  return url.toString();
}

export function GuestsTab({
  token,
  guests,
  onRefresh,
  onStatus,
  onQuickGift,
}: GuestsTabProps) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | InviteStatus>('all');
  const [groupFilter, setGroupFilter] = useState('all');
  const [sortBy, setSortBy] = useState<'name-asc' | 'name-desc' | 'newest' | 'oldest'>('name-asc');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingGuest, setEditingGuest] = useState<Guest | null>(null);
  const [formState, setFormState] = useState({
    name: '',
    guest_group: 'general',
    phone: '',
    occupation: '',
    address: '',
    notes: '',
  });
  const [saving, setSaving] = useState(false);
  const [importing, setImporting] = useState(false);
  const [qrGuest, setQrGuest] = useState<Guest | null>(null);

  const filteredGuests = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = guests.filter((g) => {
      const matchQuery =
        !q || g.name.toLowerCase().includes(q) || g.invite_code.toLowerCase().includes(q);
      const matchStatus = statusFilter === 'all' || g.invite_status === statusFilter;
      const matchGroup = groupFilter === 'all' || g.guest_group === groupFilter;
      return matchQuery && matchStatus && matchGroup;
    });

    list.sort((a, b) => {
      if (sortBy === 'newest') return Date.parse(b.created_at) - Date.parse(a.created_at);
      if (sortBy === 'oldest') return Date.parse(a.created_at) - Date.parse(b.created_at);
      const cmp = a.name.localeCompare(b.name, undefined, { sensitivity: 'base' });
      return sortBy === 'name-desc' ? -cmp : cmp;
    });
    return list;
  }, [guests, search, statusFilter, groupFilter, sortBy]);

  function openCreateModal() {
    setEditingGuest(null);
    setFormState({
      name: '',
      guest_group: 'general',
      phone: '',
      occupation: '',
      address: '',
      notes: '',
    });
    setModalOpen(true);
  }

  function openEditModal(guest: Guest) {
    setEditingGuest(guest);
    setFormState({
      name: guest.name,
      guest_group: guest.guest_group || 'general',
      phone: guest.phone || '',
      occupation: guest.occupation || '',
      address: guest.address || '',
      notes: guest.notes || '',
    });
    setModalOpen(true);
  }

  async function handleSaveGuest(e: FormEvent) {
    e.preventDefault();
    if (!formState.name.trim()) return;
    setSaving(true);
    try {
      if (editingGuest) {
        await apiRequest(`/api/admin/guests/${encodeURIComponent(editingGuest.id)}`, {
          method: 'PUT',
          token,
          body: JSON.stringify(formState),
        });
        onStatus(`Updated ${formState.name.trim()}.`);
      } else {
        await apiRequest('/api/admin/guests', {
          method: 'POST',
          token,
          body: JSON.stringify(formState),
        });
        onStatus('Guest added with a random invite code & QR.');
      }
      setModalOpen(false);
      await onRefresh();
    } catch (err) {
      onStatus(err instanceof Error ? err.message : 'Failed to save guest.', true);
    } finally {
      setSaving(false);
    }
  }

  async function handleToggleInviteStatus(guest: Guest) {
    const nextStatus: InviteStatus =
      guest.invite_status === 'invited' ? 'not_invited' : 'invited';
    try {
      await apiRequest(`/api/admin/guests/${encodeURIComponent(guest.id)}`, {
        method: 'PUT',
        token,
        body: JSON.stringify({ invite_status: nextStatus }),
      });
      onStatus(`${guest.name} marked as ${nextStatus === 'invited' ? 'Invited' : 'Not Invited'}.`);
      await onRefresh();
    } catch (err) {
      onStatus(err instanceof Error ? err.message : 'Failed to update status.', true);
    }
  }

  async function handleDelete(guest: Guest) {
    if (!window.confirm(`Delete ${guest.name} and their wish? This cannot be undone.`)) return;
    try {
      await apiRequest(`/api/admin/guests/${encodeURIComponent(guest.id)}`, {
        method: 'DELETE',
        token,
      });
      onStatus(`${guest.name} was deleted.`);
      await onRefresh();
    } catch (err) {
      onStatus(err instanceof Error ? err.message : 'Failed to delete guest.', true);
    }
  }

  async function handleImportLegacyCsv() {
    setImporting(true);
    try {
      const response = await fetch('/guests.csv', { cache: 'no-store' });
      if (!response.ok) throw new Error(`Could not load guests.csv (${response.status}).`);
      const rows = extractGuestsFromCsv(await response.text());
      let imported = 0;
      let skipped = 0;
      for (let i = 0; i < rows.length; i += 500) {
        const res = await apiRequest<{ imported: Guest[]; skipped: number }>(
          '/api/admin/guests/import',
          {
            method: 'POST',
            token,
            body: JSON.stringify({ guests: rows.slice(i, i + 500) }),
          },
        );
        imported += res.imported.length;
        skipped += res.skipped;
      }
      onStatus(`Imported ${imported} guests. ${skipped} previously imported rows were skipped.`);
      await onRefresh();
    } catch (err) {
      onStatus(err instanceof Error ? err.message : 'CSV import failed.', true);
    } finally {
      setImporting(false);
    }
  }

  function handleExportCsv() {
    downloadCsv(
      'wedding-guests.csv',
      ['Name', 'Invite Code', 'Invite Link', 'Status', 'Group', 'Phone', 'Address', 'Notes'],
      filteredGuests.map((g) => [
        g.name,
        g.invite_code,
        inviteLinkFor(g.invite_code),
        g.invite_status,
        g.guest_group,
        g.phone,
        g.address,
        g.notes,
      ]),
    );
    onStatus(`Exported ${filteredGuests.length} guests to CSV.`);
  }

  return (
    <section className="dash-panel" role="tabpanel">
      <div className="dash-panel__heading">
        <div>
          <h2>Guest Management</h2>
          <p className="dash-muted">
            Each guest receives a random 8-character invite code, personalized link, and QR code.
          </p>
        </div>
        <div className="dash-actions">
          <Button variant="secondary" onClick={handleImportLegacyCsv} disabled={importing}>
            {importing ? 'Importing…' : 'Import guests.csv'}
          </Button>
          <Button variant="secondary" onClick={handleExportCsv}>
            Export CSV
          </Button>
          <Button onClick={openCreateModal}>+ Add Guest</Button>
        </div>
      </div>

      <div className="dash-controls" aria-label="Guest list controls">
        <div className="dash-field" style={{ marginBottom: 0 }}>
          <label htmlFor="guest-search">Search guests</label>
          <input
            id="guest-search"
            type="search"
            placeholder="Search name or invite code"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <div className="dash-field" style={{ marginBottom: 0 }}>
          <label htmlFor="guest-status-filter">Invite Status</label>
          <select
            id="guest-status-filter"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'all' | InviteStatus)}
          >
            <option value="all">All Statuses</option>
            <option value="invited">Invited</option>
            <option value="not_invited">Not Invited</option>
          </select>
        </div>
        <div className="dash-field" style={{ marginBottom: 0 }}>
          <label htmlFor="guest-group-filter">Group / Tag</label>
          <select
            id="guest-group-filter"
            value={groupFilter}
            onChange={(e) => setGroupFilter(e.target.value)}
          >
            <option value="all">All Groups</option>
            {GUEST_GROUPS.map((grp) => (
              <option key={grp.value} value={grp.value}>
                {grp.label}
              </option>
            ))}
          </select>
        </div>
        <div className="dash-field" style={{ marginBottom: 0 }}>
          <label htmlFor="guest-sort">Sort by</label>
          <select
            id="guest-sort"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
          >
            <option value="name-asc">Name A → Z</option>
            <option value="name-desc">Name Z → A</option>
            <option value="newest">Newest First</option>
            <option value="oldest">Oldest First</option>
          </select>
        </div>
      </div>

      <p className="dash-muted" style={{ margin: '10px 0 12px', fontSize: 13 }}>
        Showing {filteredGuests.length.toLocaleString()} of {guests.length.toLocaleString()} guests
      </p>

      {!filteredGuests.length ? (
        <div className="dash-empty">No guests match your current filters.</div>
      ) : (
        <div className="dash-table-wrap">
          <table className="dash-table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Group</th>
                <th>Invite Code</th>
                <th>Invite Status</th>
                <th>QR</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredGuests.map((guest) => {
                const url = inviteLinkFor(guest.invite_code);
                const groupLabel =
                  GUEST_GROUPS.find((g) => g.value === guest.guest_group)?.label ??
                  guest.guest_group;
                return (
                  <tr key={guest.id}>
                    <td>
                      <strong>{guest.name}</strong>
                      {guest.phone ? (
                        <div className="dash-muted" style={{ fontSize: 12 }}>
                          {guest.phone}
                        </div>
                      ) : null}
                    </td>
                    <td>
                      <span className="dash-badge dash-badge--tag">{groupLabel}</span>
                    </td>
                    <td className="dash-code">{guest.invite_code}</td>
                    <td>
                      <button
                        type="button"
                        className={`dash-badge ${
                          guest.invite_status === 'invited'
                            ? 'dash-badge--invited'
                            : 'dash-badge--pending'
                        }`}
                        style={{ cursor: 'pointer' }}
                        onClick={() => handleToggleInviteStatus(guest)}
                        title="Click to toggle invite status"
                      >
                        {guest.invite_status === 'invited' ? 'Invited' : 'Not Invited'}
                      </button>
                    </td>
                    <td>
                      <button
                        type="button"
                        onClick={() => setQrGuest(guest)}
                        style={{
                          border: 0,
                          background: 'transparent',
                          padding: 0,
                          cursor: 'pointer',
                        }}
                        title="Click to enlarge QR"
                      >
                        <QRCodeSVG value={url} size={52} level="M" />
                      </button>
                    </td>
                    <td>
                      <div className="dash-actions">
                        <Button
                          size="sm"
                          variant="secondary"
                          onClick={async () => {
                            try {
                              await navigator.clipboard.writeText(url);
                              onStatus(`Invite link copied for ${guest.name}.`);
                            } catch {
                              onStatus('Could not copy link to clipboard.', true);
                            }
                          }}
                        >
                          Copy link
                        </Button>
                        <a
                          className="ui-btn ui-btn--secondary ui-btn--sm"
                          href={url}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          Preview
                        </a>
                        <Button size="sm" variant="secondary" onClick={() => onQuickGift(guest)}>
                          Gift
                        </Button>
                        <Button size="sm" variant="secondary" onClick={() => openEditModal(guest)}>
                          Edit
                        </Button>
                        <Button size="sm" variant="danger" onClick={() => handleDelete(guest)}>
                          Delete
                        </Button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <Modal
        open={modalOpen}
        title={editingGuest ? 'Edit Guest' : 'Add New Guest'}
        onClose={() => setModalOpen(false)}
      >
        <form onSubmit={handleSaveGuest}>
          <div className="dash-field">
            <label htmlFor="modal-guest-name">Full Name *</label>
            <input
              id="modal-guest-name"
              required
              maxLength={160}
              value={formState.name}
              onChange={(e) => setFormState({ ...formState, name: e.target.value })}
              placeholder="Guest or family name"
            />
          </div>
          <div className="dash-form-grid">
            <div className="dash-field">
              <label htmlFor="modal-guest-group">Group / Tag</label>
              <select
                id="modal-guest-group"
                value={formState.guest_group}
                onChange={(e) => setFormState({ ...formState, guest_group: e.target.value })}
              >
                {GUEST_GROUPS.map((g) => (
                  <option key={g.value} value={g.value}>
                    {g.label}
                  </option>
                ))}
              </select>
            </div>
            <div className="dash-field">
              <label htmlFor="modal-guest-phone">Phone</label>
              <input
                id="modal-guest-phone"
                value={formState.phone}
                onChange={(e) => setFormState({ ...formState, phone: e.target.value })}
              />
            </div>
          </div>
          <div className="dash-form-grid">
            <div className="dash-field">
              <label htmlFor="modal-guest-occupation">Occupation</label>
              <input
                id="modal-guest-occupation"
                value={formState.occupation}
                onChange={(e) => setFormState({ ...formState, occupation: e.target.value })}
              />
            </div>
            <div className="dash-field">
              <label htmlFor="modal-guest-address">Address</label>
              <input
                id="modal-guest-address"
                value={formState.address}
                onChange={(e) => setFormState({ ...formState, address: e.target.value })}
              />
            </div>
          </div>
          <div className="dash-field">
            <label htmlFor="modal-guest-notes">Notes</label>
            <textarea
              id="modal-guest-notes"
              value={formState.notes}
              onChange={(e) => setFormState({ ...formState, notes: e.target.value })}
            />
          </div>
          <div className="dash-actions" style={{ justifyContent: 'flex-end' }}>
            <Button variant="secondary" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? 'Saving…' : editingGuest ? 'Save Changes' : 'Create Guest'}
            </Button>
          </div>
        </form>
      </Modal>

      <Modal
        open={Boolean(qrGuest)}
        title={qrGuest ? `Invitation QR — ${qrGuest.name}` : 'Invitation QR'}
        onClose={() => setQrGuest(null)}
      >
        {qrGuest ? (
          <div style={{ display: 'grid', justifyItems: 'center', gap: 14, textAlign: 'center' }}>
            <QRCodeSVG value={inviteLinkFor(qrGuest.invite_code)} size={220} level="M" />
            <p className="dash-code" style={{ margin: 0, fontSize: 16 }}>
              {qrGuest.invite_code}
            </p>
            <a
              href={inviteLinkFor(qrGuest.invite_code)}
              target="_blank"
              rel="noopener noreferrer"
              style={{ color: '#286047', fontSize: 13, wordBreak: 'break-all' }}
            >
              {inviteLinkFor(qrGuest.invite_code)}
            </a>
          </div>
        ) : null}
      </Modal>
    </section>
  );
}
