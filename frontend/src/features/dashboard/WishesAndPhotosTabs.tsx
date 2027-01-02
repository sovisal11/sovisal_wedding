import { Button } from '../../components/ui/Primitives';
import type { PhotoRecord, WishRecord } from '../../types/wedding';

export function WishesTab({
  wishes,
  onRefresh,
}: {
  wishes: WishRecord[];
  onRefresh: () => Promise<void>;
}) {
  return (
    <section className="dash-panel" role="tabpanel">
      <div className="dash-panel__heading">
        <div>
          <h2>Private Wishes</h2>
          <p className="dash-muted">Only dashboard administrators can view these messages.</p>
        </div>
        <Button variant="secondary" onClick={onRefresh}>
          Refresh
        </Button>
      </div>
      {!wishes.length ? (
        <div className="dash-empty">No private wishes have been submitted yet.</div>
      ) : (
        <div className="dash-list">
          {wishes.map((wish) => (
            <article key={wish.guest_id} className="dash-list-card">
              <h3 style={{ margin: '0 0 8px', font: '18px Georgia, serif' }}>{wish.guest_name}</h3>
              <p style={{ margin: 0, whiteSpace: 'pre-wrap', lineHeight: 1.6 }}>{wish.message}</p>
              <p className="dash-muted" style={{ marginTop: 8, fontSize: 12 }}>
                Updated {new Date(wish.updated_at).toLocaleString()}
              </p>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}

export function PhotosTab({
  photos,
  onRefresh,
}: {
  photos: PhotoRecord[];
  onRefresh: () => Promise<void>;
}) {
  return (
    <section className="dash-panel" role="tabpanel">
      <div className="dash-panel__heading">
        <div>
          <h2>Photo Administration (Deferred Phase)</h2>
          <p className="dash-muted">Photo upload records collected from the camera booth.</p>
        </div>
        <Button variant="secondary" onClick={onRefresh}>
          Refresh
        </Button>
      </div>
      <div className="dash-note">
        Camera &amp; Telegram upload integration is scheduled for the deferred phase after the Admin
        Dashboard and Public Invitation are finalized.
      </div>
      {!photos.length ? (
        <div className="dash-empty">No photo upload records yet.</div>
      ) : (
        <div className="dash-list">
          {photos.map((photo) => (
            <article key={photo.photo_id} className="dash-list-card">
              <h3 style={{ margin: '0 0 6px', font: '18px Georgia, serif' }}>
                Photo {photo.photo_id}
              </h3>
              <p className="dash-muted" style={{ fontSize: 13 }}>
                {photo.style} · {photo.orientation} ·{' '}
                {new Date(photo.captured_at).toLocaleString()} · Telegram: {photo.telegram_status}
              </p>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
