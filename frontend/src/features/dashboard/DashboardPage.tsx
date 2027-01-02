import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { Button, StatCard, StatusBanner } from '../../components/ui/Primitives';
import { apiRequest } from '../../lib/api';
import type {
  DashboardStats,
  EventSettings,
  GiftRecord,
  Guest,
  PhotoRecord,
  ScheduleItem,
  WishRecord,
} from '../../types/wedding';
import { useAdminAuth } from './AdminAuthContext';
import { GiftsTab } from './GiftsTab';
import { GuestsTab } from './GuestsTab';
import { ScheduleTab } from './ScheduleTab';
import { SettingsTab } from './SettingsTab';
import { PhotosTab, WishesTab } from './WishesAndPhotosTabs';
import './dashboard.css';

type TabId = 'guests' | 'gifts' | 'wishes' | 'schedule' | 'settings' | 'photos';

const EMPTY_STATS: DashboardStats = {
  totalGuests: 0,
  invitedGuests: 0,
  totalWishes: 0,
  totalPhotos: 0,
  totalGiftKhr: 0,
  totalGiftUsd: 0,
  giftedGuestCount: 0,
  totalGiftEntries: 0,
  cashGiftCount: 0,
  khqrGiftCount: 0,
};

export function DashboardPage() {
  const { token, isAuthenticated, login, logout } = useAdminAuth();
  const [password, setPassword] = useState('');
  const [loginError, setLoginError] = useState('');
  const [loggingIn, setLoggingIn] = useState(false);

  const [tab, setTab] = useState<TabId>('guests');
  const [statusMsg, setStatusMsg] = useState('');
  const [statusErr, setStatusErr] = useState(false);

  const [stats, setStats] = useState<DashboardStats>(EMPTY_STATS);
  const [guests, setGuests] = useState<Guest[]>([]);
  const [gifts, setGifts] = useState<GiftRecord[]>([]);
  const [wishes, setWishes] = useState<WishRecord[]>([]);
  const [scheduleItems, setScheduleItems] = useState<ScheduleItem[]>([]);
  const [eventSettings, setEventSettings] = useState<EventSettings | null>(null);
  const [photos, setPhotos] = useState<PhotoRecord[]>([]);
  const [quickGiftGuest, setQuickGiftGuest] = useState<Guest | null>(null);

  const showStatus = useCallback((msg: string, isError = false) => {
    setStatusMsg(msg);
    setStatusErr(isError);
  }, []);

  const refreshAll = useCallback(async () => {
    if (!token) return;
    try {
      const [statsRes, guestsRes, giftsRes, wishesRes, schedRes, settingsRes, photosRes] =
        await Promise.all([
          apiRequest<DashboardStats>('/api/admin/dashboard', { token }),
          apiRequest<{ guests: Guest[] }>('/api/admin/guests', { token }),
          apiRequest<{ gifts: GiftRecord[] }>('/api/admin/gifts', { token }),
          apiRequest<{ wishes: WishRecord[] }>('/api/admin/wishes', { token }),
          apiRequest<{ items: ScheduleItem[] }>('/api/admin/schedule', { token }),
          apiRequest<{ settings: EventSettings | null }>('/api/admin/settings', { token }),
          apiRequest<{ photos: PhotoRecord[] }>('/api/admin/photos', { token }),
        ]);
      setStats(statsRes);
      setGuests(guestsRes.guests);
      setGifts(giftsRes.gifts);
      setWishes(wishesRes.wishes);
      setScheduleItems(schedRes.items);
      setEventSettings(settingsRes.settings);
      setPhotos(photosRes.photos);
    } catch (err) {
      showStatus(err instanceof Error ? err.message : 'Failed to load dashboard data.', true);
    }
  }, [token, showStatus]);

  useEffect(() => {
    if (isAuthenticated) {
      void refreshAll();
    }
  }, [isAuthenticated, refreshAll]);

  async function handleLogin(e: FormEvent) {
    e.preventDefault();
    setLoggingIn(true);
    setLoginError('');
    try {
      await login(password);
      setPassword('');
    } catch (err) {
      setLoginError(err instanceof Error ? err.message : 'Invalid password.');
    } finally {
      setLoggingIn(false);
    }
  }

  return (
    <div style={{ minHeight: '100vh', background: '#f8f7f0' }}>
      <header className="dash-topbar">
        <div className="dash-shell dash-topbar__inner">
          <div>
            <Link className="dash-brand" to="/">
              Wedding Dashboard
            </Link>
            <p className="dash-subbrand">Private guest, gift, and invitation administration</p>
          </div>
          <div className="dash-topbar__actions">
            <Link className="ui-btn ui-btn--secondary ui-btn--sm" to="/">
              View Invitation
            </Link>
            {isAuthenticated ? (
              <Button variant="secondary" size="sm" onClick={logout}>
                Log out
              </Button>
            ) : null}
          </div>
        </div>
      </header>

      <main className="dash-shell dash-main">
        {!isAuthenticated ? (
          <section className="dash-login-card" aria-labelledby="login-heading">
            <h1 id="login-heading" style={{ fontFamily: 'Georgia, serif', fontWeight: 500 }}>
              Admin sign in
            </h1>
            <p className="dash-muted" style={{ marginBottom: 18 }}>
              Sign in to manage guests, Chong Dai gifts, schedule, and private wishes.
            </p>
            <form onSubmit={handleLogin}>
              <div className="dash-field">
                <label htmlFor="admin-password">Dashboard password</label>
                <input
                  id="admin-password"
                  type="password"
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </div>
              <StatusBanner message={loginError} isError />
              <Button type="submit" disabled={loggingIn}>
                {loggingIn ? 'Signing in…' : 'Sign in'}
              </Button>
            </form>
          </section>
        ) : (
          <section>
            <h1 style={{ fontFamily: 'Georgia, serif', fontWeight: 500, marginBottom: 4 }}>
              Dashboard
            </h1>
            <p className="dash-muted">
              Manage invitations, track Chong Dai contributions, and customize your wedding page.
            </p>

            <div className="dash-stats" aria-label="Wedding totals">
              <StatCard
                label="Total Guests"
                value={stats.totalGuests}
                subtext={`${stats.invitedGuests} invited`}
              />
              <StatCard label="Private Wishes" value={stats.totalWishes} />
              <StatCard
                label="Chong Dai (KHR / USD)"
                value={`${stats.totalGiftKhr.toLocaleString()} ៛`}
                subtext={`$${Number(stats.totalGiftUsd).toFixed(2)} USD`}
              />
              <StatCard label="Sent Photos" value={stats.totalPhotos} />
            </div>

            <nav className="dash-tabs" role="tablist" aria-label="Dashboard sections">
              {(
                [
                  ['guests', 'Guests'],
                  ['gifts', 'Gifts (ចំណងដៃ)'],
                  ['wishes', 'Private Wishes'],
                  ['schedule', 'Schedule'],
                  ['settings', 'Settings'],
                  ['photos', 'Photos'],
                ] as const
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  role="tab"
                  aria-selected={tab === id}
                  className="ui-btn ui-btn--md dash-tab"
                  onClick={() => {
                    setTab(id);
                    setStatusMsg('');
                  }}
                >
                  {label}
                </button>
              ))}
            </nav>

            <StatusBanner message={statusMsg} isError={statusErr} />

            {tab === 'guests' ? (
              <GuestsTab
                token={token}
                guests={guests}
                onRefresh={refreshAll}
                onStatus={showStatus}
                onQuickGift={(guest) => {
                  setQuickGiftGuest(guest);
                  setTab('gifts');
                }}
              />
            ) : null}

            {tab === 'gifts' ? (
              <GiftsTab
                token={token}
                gifts={gifts}
                guests={guests}
                stats={stats}
                preselectedGuest={quickGiftGuest}
                onClearPreselectedGuest={() => setQuickGiftGuest(null)}
                onRefresh={refreshAll}
                onStatus={showStatus}
              />
            ) : null}

            {tab === 'wishes' ? <WishesTab wishes={wishes} onRefresh={refreshAll} /> : null}

            {tab === 'schedule' ? (
              <ScheduleTab
                token={token}
                items={scheduleItems}
                onRefresh={refreshAll}
                onStatus={showStatus}
              />
            ) : null}

            {tab === 'settings' ? (
              <SettingsTab
                token={token}
                settings={eventSettings}
                onRefresh={refreshAll}
                onStatus={showStatus}
              />
            ) : null}

            {tab === 'photos' ? <PhotosTab photos={photos} onRefresh={refreshAll} /> : null}
          </section>
        )}
      </main>
    </div>
  );
}
