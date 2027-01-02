import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Calendar,
  CalendarPlus,
  ChevronLeft,
  ChevronRight,
  Heart,
  MapPin,
  Pause,
  Play,
  Send,
  X,
} from 'lucide-react';
import { useLanguage } from '../../i18n/LanguageContext';
import { useWeddingCountdown } from '../../hooks/useWeddingCountdown';
import { apiRequest } from '../../lib/api';
import type { EventSettings, ScheduleItem } from '../../types/wedding';
import './invitation.css';

const SCENE_BACKDROPS = [
  '/assets/photos/pre-wedding/photo-01.jpg',
  '/assets/photos/pre-wedding/photo-02.jpg',
  '/assets/photos/pre-wedding/photo-03.jpg',
  '/assets/photos/pre-wedding/photo-04.jpg',
  '/assets/photos/pre-wedding/photo-05.jpg',
];

const GALLERY_PHOTOS = Array.from({ length: 6 }, (_, i) => {
  const num = String(i + 1).padStart(2, '0');
  return `/assets/photos/pre-wedding/photo-${num}.jpg`;
});

const KHMER_DIGITS = ['០', '១', '២', '៣', '៤', '៥', '៦', '៧', '៨', '៩'];
const toKhmerNum = (val: number | string) =>
  String(val).replace(/\d/g, (d) => KHMER_DIGITS[Number(d)] ?? d);

const KHMER_MONTHS = [
  'មករា', 'កុម្ភៈ', 'មីនា', 'មេសា', 'ឧសភា', 'មិថុនា',
  'កក្កដា', 'សីហា', 'កញ្ញា', 'តុលា', 'វិច្ឆិកា', 'ធ្នូ',
];

export function InvitationPage() {
  const { language, setLanguage, copy } = useLanguage();
  const [searchParams] = useSearchParams();
  const inviteCode = searchParams.get('code') || '';
  const guestParam = searchParams.get('guest') || '';

  const [settings, setSettings] = useState<EventSettings | null>(null);
  const [schedule, setSchedule] = useState<ScheduleItem[]>([]);
  const [guestName, setGuestName] = useState(guestParam);
  const [wishMessage, setWishMessage] = useState('');
  const [existingWish, setExistingWish] = useState(false);
  const [wishStatus, setWishStatus] = useState('');
  const [submittingWish, setSubmittingWish] = useState(false);

  const [coverOpen, setCoverOpen] = useState(() =>
    window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
    window.location.hash === '#invite',
  );
  const [activeScene, setActiveScene] = useState(0);
  const [activeNav, setActiveNav] = useState('invite');
  const [calendarMenuOpen, setCalendarMenuOpen] = useState(false);
  const [wishModalOpen, setWishModalOpen] = useState(false);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [musicPlaying, setMusicPlaying] = useState(false);

  const ceremonyAt = settings?.ceremony_at || '2027-01-18T17:00:00+07:00';
  const countdown = useWeddingCountdown(ceremonyAt);

  const calendarMeta = (() => {
    const parsed = new Date(ceremonyAt);
    const d = Number.isNaN(parsed.getTime()) ? new Date('2027-01-18T17:00:00+07:00') : parsed;
    const year = d.getFullYear();
    const month = d.getMonth();
    const activeDay = d.getDate();
    const firstWeekday = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const titleKm = `ខែ${KHMER_MONTHS[month]} ឆ្នាំ${toKhmerNum(year)}`;
    const titleEn = new Intl.DateTimeFormat('en-US', { month: 'long', year: 'numeric' }).format(d);
    return { year, month, activeDay, firstWeekday, daysInMonth, titleKm, titleEn };
  })();

  useEffect(() => {
    document.body.classList.toggle('loading', !coverOpen);
    return () => document.body.classList.remove('loading');
  }, [coverOpen]);

  useEffect(() => {
    apiRequest<{ settings: EventSettings | null; schedule: ScheduleItem[] }>(
      '/api/public/invitation',
    )
      .then((res) => {
        if (res.settings) setSettings(res.settings);
        setSchedule(res.schedule || []);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!inviteCode) {
      setWishStatus(copy.wishes.personalLink);
      return;
    }
    apiRequest<{ guest: { name: string }; wish: { message: string } | null }>(
      `/api/wishes?code=${encodeURIComponent(inviteCode)}`,
    )
      .then((res) => {
        setGuestName(res.guest.name);
        if (res.wish) {
          setWishMessage(res.wish.message);
          setExistingWish(true);
          setWishStatus(copy.wishes.existing);
        } else {
          setWishStatus('');
        }
      })
      .catch((err) => {
        setWishStatus(err instanceof Error ? err.message : copy.wishes.error);
      });
  }, [inviteCode, copy.wishes.personalLink, copy.wishes.existing, copy.wishes.error]);

  // Scroll-driven parallax scene & bottom nav tracking (#blessing on top of #invite)
  useEffect(() => {
    const sections = ['blessing', 'invite', 'couple', 'day', 'place', 'program', 'apology', 'rsvp']
      .map((id) => document.getElementById(id))
      .filter((el): el is HTMLElement => Boolean(el));
    if (!sections.length) return;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const idx = sections.findIndex((s) => s.id === entry.target.id);
          if (idx >= 0) setActiveScene(idx % SCENE_BACKDROPS.length);
          if (['blessing', 'invite', 'day', 'place', 'program', 'rsvp'].includes(entry.target.id)) {
            setActiveNav(entry.target.id);
          }
        });
      },
      { threshold: 0.38 },
    );
    sections.forEach((s) => observer.observe(s));
    return () => observer.disconnect();
  }, []);

  const groomName =
    language === 'km'
      ? settings?.groom_name_km || copy.names.groom
      : settings?.groom_name_en || copy.names.groom;
  const brideName =
    language === 'km'
      ? settings?.bride_name_km || copy.names.bride
      : settings?.bride_name_en || copy.names.bride;
  const groomFather =
    language === 'km' ? settings?.groom_father_km || 'ឯកឧត្តម ដួង លឿង' : settings?.groom_father_en || copy.names.groomFather;
  const groomMother =
    language === 'km' ? settings?.groom_mother_km || 'លោកជំទាវ ស៊ាន គីមណាង' : settings?.groom_mother_en || copy.names.groomMother;
  const brideFather =
    language === 'km' ? settings?.bride_father_km || 'លោក លី យូឡុង' : settings?.bride_father_en || copy.names.brideFather;
  const brideMother =
    language === 'km' ? settings?.bride_mother_km || 'លោកស្រី សំ គាង' : settings?.bride_mother_en || copy.names.brideMother;
  const venueName =
    language === 'km'
      ? settings?.venue_name_km || 'ភោជនីយដ្ឋាន ទន្លេបាសាក់ ២'
      : settings?.venue_name_en || 'Tonle Bassac II';
  const mapsUrl =
    settings?.google_maps_url || 'https://maps.app.goo.gl/Evz8sde4L2s1Bg7U9?g_st=ic';

  function handleOpenInvitation() {
    setCoverOpen(true);
    if (audioRef.current && !musicPlaying) {
      audioRef.current
        .play()
        .then(() => setMusicPlaying(true))
        .catch(() => {});
    }
  }

  function toggleMusic() {
    const audio = audioRef.current;
    if (!audio) return;
    if (musicPlaying) {
      audio.pause();
      setMusicPlaying(false);
    } else {
      audio
        .play()
        .then(() => setMusicPlaying(true))
        .catch(() => setMusicPlaying(false));
    }
  }

  function downloadIcs() {
    const ics = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'BEGIN:VEVENT',
      'DTSTART:20270117T230000Z',
      'DTEND:20270118T140000Z',
      `SUMMARY:${groomName} & ${brideName}`,
      `LOCATION:${venueName}`,
      'END:VEVENT',
      'END:VCALENDAR',
    ].join('\r\n');
    const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'sovisal-chhuny-wedding.ics';
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    setCalendarMenuOpen(false);
  }

  async function handleWishSubmit(e: FormEvent) {
    e.preventDefault();
    if (!wishMessage.trim()) {
      setWishStatus(copy.wishes.validation);
      return;
    }
    setSubmittingWish(true);
    try {
      await apiRequest('/api/wishes', {
        method: 'POST',
        body: JSON.stringify({ code: inviteCode, message: wishMessage.trim() }),
      });
      setWishStatus(existingWish ? copy.wishes.savedUpdate : copy.wishes.savedNew);
      setExistingWish(true);
      setWishModalOpen(false);
    } catch (err) {
      setWishStatus(err instanceof Error ? err.message : copy.wishes.error);
    } finally {
      setSubmittingWish(false);
    }
  }

  const defaultTimeline =
    language === 'km'
      ? [
          { time: '០៦:៣០ ព្រឹក', label: 'ជួបជុំភ្ញៀវកិត្តិយស ដើម្បីរៀបចំពិធីហែជំនូន' },
          { time: '០៧:០០ ព្រឹក', label: 'ពិធីហែជំនូន ជូនផ្កាស្លា និយាយជើងការ' },
          { time: '០៨:០០ ព្រឹក', label: 'ពិធីបំពាក់ចិញ្ចៀន និងពិសាស្លា' },
          { time: '០៩:០០ ព្រឹក', label: 'សូត្រមន្តចម្រើនព្រះបរិត្ត' },
          { time: '១០:០០ ព្រឹក', label: 'ពិធីកាត់សក់បង្កក់សិរី' },
          { time: '១១:១៥ ព្រឹក', label: 'បើកវាំងនន បង្វិលពពិល ផ្ទឹមចងដៃ' },
          { time: '០៥:០០ ល្ងាច', label: 'អញ្ជើញភ្ញៀវកិត្តិយសពិសាភោជនាហារ ពេលល្ងាច' },
        ]
      : [
          { time: '6:30 am', label: 'Guests gathering for the procession' },
          { time: '7:00 am', label: 'Groom procession & offering ceremony' },
          { time: '8:00 am', label: 'Ring exchange & traditional blessing' },
          { time: '9:00 am', label: 'Monk chanting & blessing' },
          { time: '10:00 am', label: 'Hair cutting ceremony' },
          { time: '11:15 am', label: 'Curtain opening, Popil & wrist-tying' },
          { time: '5:00 pm', label: 'Wedding dinner reception at Tonle Bassac II' },
        ];
  const timelineRows =
    schedule.length > 0
      ? schedule.map((s) => ({
          time: s.event_time,
          label: language === 'km' ? s.title_km : s.title_en,
        }))
      : defaultTimeline;

  return (
    <div data-design="jasmine-court">
      <audio
        ref={audioRef}
        loop
        preload="none"
        src="https://cdn.theapka.com/music/%E1%9E%95%E1%9F%92%E1%9E%80%E1%9E%B6%E1%9E%9F%E1%9F%92%E1%9E%93%E1%9F%81%E1%9E%A0%E1%9F%8D%E1%9E%93%E1%9E%B7%E1%9E%9A%E1%9E%93%E1%9F%92%E1%9E%8F%E1%9E%9A%E1%9F%8D%20-%20Eternal%20Love%20Flower.mp3"
      />

      {/* Opening Silk Curtain */}
      <div className={`sc-cover ${coverOpen ? 'is-open' : ''}`} role="dialog" aria-modal="true">
        <div className="sc-silk sc-silk--left" aria-hidden="true" />
        <div className="sc-silk sc-silk--right" aria-hidden="true" />
        <div className="sc-garlands" aria-hidden="true">
          {[1, 2, 3, 4].map((g) => (
            <div key={g} className="sc-garland">
              <span />
              <span />
              <span />
              <span />
              <span />
            </div>
          ))}
        </div>

        <div className="sc-cover__center">
          <div className="sc-greet-pill">
            {guestName
              ? `សូមគោរពអញ្ជើញ ${guestName}`
              : language === 'km'
                ? 'សូមគោរពអញ្ជើញភ្ញៀវកិត្តិយស'
                : 'Dear Honored Guest'}
          </div>

          <button
            type="button"
            className="sc-seal-btn"
            onClick={handleOpenInvitation}
            aria-label={copy.hero.openInvitation}
          >
            <div className="sc-seal-btn__inner">
              <span className="sc-seal-btn__monogram">S &amp; Y</span>
              <span className="sc-seal-btn__label">
                {language === 'km' ? 'ចុចដើម្បីបើក' : 'Tap to open'}
              </span>
            </div>
          </button>
        </div>
      </div>

      {/* Fixed Parallax Stage */}
      <div className="sc-stage" aria-hidden="true">
        {SCENE_BACKDROPS.map((src, idx) => (
          <div
            key={src}
            className={`sc-scene ${idx > 0 ? 'sc-scene--masked' : ''}`}
            style={{
              backgroundImage: `url(${src})`,
              opacity: activeScene === idx ? 1 : 0,
              transform: activeScene >= idx ? 'translateY(0)' : 'translateY(12%)',
            }}
          />
        ))}
      </div>

      {/* Floating Falling Jasmine Petals */}
      <div className="sc-petals" aria-hidden="true">
        {[8, 22, 37, 54, 71, 86].map((leftPct, idx) => (
          <div
            key={leftPct}
            className="sc-petal"
            style={
              {
                left: `${leftPct}%`,
                animationDelay: `${idx * 1.9}s`,
                '--fall-dur': `${11 + (idx % 3) * 2.5}s`,
                '--drift-x': `${idx % 2 === 0 ? 26 : -22}px`,
                '--tumble-dur': `${3.8 + (idx % 2) * 1.2}s`,
              } as React.CSSProperties
            }
          >
            <svg width="16" height="16" viewBox="0 0 24 24">
              <circle cx="12" cy="5" r="3.4" fill="rgba(243, 232, 214, 0.72)" />
              <circle cx="18" cy="10" r="3.4" fill="rgba(243, 232, 214, 0.72)" />
              <circle cx="16" cy="17" r="3.4" fill="rgba(243, 232, 214, 0.72)" />
              <circle cx="8" cy="17" r="3.4" fill="rgba(243, 232, 214, 0.72)" />
              <circle cx="6" cy="10" r="3.4" fill="rgba(243, 232, 214, 0.72)" />
              <circle cx="12" cy="12" r="2.5" fill="#D9B66C" />
            </svg>
          </div>
        ))}
      </div>

      {/* Gold Corner Ornaments (assets/kbach) */}
      <img className="jc-corner jc-corner--tl" src="/assets/kbach/01-corner-top-left.png" alt="" aria-hidden="true" />
      <img className="jc-corner jc-corner--tr" src="/assets/kbach/02-corner-top-right.png" alt="" aria-hidden="true" />
      <img className="jc-corner jc-corner--bl" src="/assets/kbach/03-corner-bottom-left.png" alt="" aria-hidden="true" />
      <img className="jc-corner jc-corner--br" src="/assets/kbach/04-corner-bottom-right.png" alt="" aria-hidden="true" />

      {/* Centered Foreground Column (sc-main) */}
      <main className="sc-main">
        {/* Scene 1 (Top): Parents, Formal Invitation & Alignment (#blessing) */}
        

        {/* Scene 2 (Below #blessing): Couple Hero (#invite) */}
        <section id="invite" className="jc-section jc-hero-section">
          <img
            className="jc-ornament-crest"
            src="/assets/kbach/07-crest.png"
            alt=""
            aria-hidden="true"
          />
          <p className="jc-kicker">
            {language === 'km' ? 'សិរីមង្គលអាពាហ៍ពិពាហ៍' : 'OUR WEDDING CELEBRATION'}
          </p>
          <h1 className="jc-name-display">
            {groomName}
            <br />
            <span className="jc-amp">&amp;</span>
            <br />
            {brideName}
          </h1>

          <p className="jc-body" style={{ marginTop: 18, fontWeight: 500 }}>
            {language === 'km'
              ? 'ថ្ងៃចន្ទ ទី១៨ ខែមករា ឆ្នាំ២០២៧ · ម៉ោង ៥:០០ ល្ងាច'
              : 'Monday, 18 January 2027 · 5:00 PM'}
          </p>

          {/* Dynamic Guest Name Box using Kbach element */}
          <div className="jc-guest-dynamic-box">
            <img
              className="jc-guest-dynamic-box__ornament"
              src="/assets/kbach/10-medallion.png"
              alt=""
              aria-hidden="true"
            />
            <p className="jc-guest-dynamic-box__label">
              {language === 'km' ? 'សូមគោរពអញ្ជើញ' : 'Cordially Inviting'}
            </p>
            <p className="jc-guest-dynamic-box__name">
              {guestName || (language === 'km' ? 'ភ្ញៀវកិត្តិយស' : 'Honored Guest')}
            </p>
          </div>
          <img
            className="jc-ornament-divider"
            src="/assets/kbach/17-divider-bottom.png"
            alt=""
            aria-hidden="true"
          />
        </section>

        <section id="blessing" className="jc-section">
          <article className="jc-apology-card">
            <img
              className="jc-ornament"
              src="/assets/kbach/08-lotus.png"
              alt=""
              aria-hidden="true"
            />
            <p className="jc-kicker" style={{ fontSize: 22}}>
              {language === 'km' ? 'សិរីមង្គលអាពាហ៍ពិពាហ៍' : copy.hero.together}
            </p>
            <h2 className="jc-heading" style={{ fontSize: 17}}>
              {language === 'km' ? 'យើងខ្ញុំមានកិត្តិយសសូមគោរពអញ្ជើញ' : 'Cordially Inviting You'}
            </h2>

            {/* <div className="jc-parents-grid">
              <div>
                <p className="jc-parents-label">{copy.hero.groomParents}</p>
                <p className="jc-parents-names">
                  <span style={{ display: 'block' }}>{groomFather}</span>
                  <span style={{ display: 'block' }}>{groomMother}</span>
                </p>
              </div>
              <div>
                <p className="jc-parents-label">{copy.hero.brideParents}</p>
                <p className="jc-parents-names">
                  <span style={{ display: 'block' }}>{brideFather}</span>
                  <span style={{ display: 'block' }}>{brideMother}</span>
                </p>
              </div>
            </div> */}

            <p className="jc-body" style={{ margin: '0 auto' }}>
              {language === 'km'
                ? 'ឯកឧត្តម លោកជំទាវ លោកអ្នកឧកញ៉ា អ្នកឧកញ៉ា ឧកញ៉ា លោក លោកស្រី អ្នកនាង កញ្ញា និងប្រិយមិត្តអញ្ជើញចូលរួមជាអធិបតី និងជាភ្ញៀវកិត្តិយស ដើម្បីប្រសិទ្ធពរជ័យសិរីសួស្តីជ័យមង្គលក្នុងពិធីរៀបអាពាហ៍ពិពាហ៍ កូនប្រុស កូនស្រី របស់យើងខ្ញុំ'
                : 'Request the honour of your presence to share in the blessings and celebration of the marriage of our son and daughter'}
            </p>

            {/* <p className="jc-body" style={{ margin: '14px auto 0', color: 'var(--gold)', fontWeight: 600 }}>
              {language === 'km'
                ? 'កូនប្រុសនាម លឿង សុវិសាល ជាគូនឹង កូនស្រីនាម លី ឈុនអ៊ី'
                : 'Loeung Sovisal & Ly Chhun Y'}
            </p> */}

            <p className="jc-body" style={{ margin: '12px auto 0', fontSize: 15 }}>
              {language === 'km'
                ? 'ដែលនឹងពិសាភោជនាហារនៅ ថ្ងៃចន្ទ ទី១៨ ខែមករា ឆ្នាំ២០២៧ ត្រូវនឹងថ្ងៃ ១១កើត ខែបុស្ស ឆ្នាំមមី អដ្ឋស័ក ព.ស.២៥៧០ វេលាម៉ោង ៥:០០ ល្ងាច ស្ថិតនៅ ភោជនីយដ្ឋាន ទន្លេបាសាក់ ២ ដោយមេត្រីភាព។ សូមអរគុណ!'
                : 'Which will be held on Monday 18th January 2027 at 5:00 PM at Tonle Bassac II. Thank you!'}
            </p>

            {/* <div className="jc-formal-en">
              <div>H.E. DOUNG LOEUNG &amp; L.C.T. SEAN KIMNANG</div>
              <div>MR. LY YOULONG &amp; MRS. SAM KEANG</div>
            </div> */}
            <img
              className="jc-ornament-divider"
              src="/assets/kbach/14-divider-large.png"
              alt=""
              aria-hidden="true"
            />
          </article>
        </section>

        {/* Scene 2.5: The Couple Arch Portraits (គូស្វាមីភរិយា) */}
        <section id="couple" className="jc-section">
          <article className="jc-apology-card">
            <h2 className="jc-heading" style={{ marginBottom: 8 }}>
              {language === 'km' ? 'គូស្វាមីភរិយា' : 'The Couple'}
            </h2>
            <div className="jc-couple-row">
              <figure className="jc-couple-figure">
                <div className="jc-couple-arch-wrap">
                  <img
                    className="jc-couple-arch-img"
                    src="/assets/photos/pre-wedding/photo-02.jpg"
                    alt={groomName}
                    loading="lazy"
                  />
                  <span className="jc-couple-arch-inset" aria-hidden="true" />
                </div>
                <figcaption className="jc-couple-caption">
                  <h3 className="jc-couple-name">{groomName}</h3>
                  <div className="jc-couple-parents-wrap">
                    <p className="jc-couple-role">
                      {language === 'km' ? 'ជាកូនប្រុសរបស់' : 'Son of'}
                    </p>
                    <p className="jc-couple-parents">
                      {groomFather} {language === 'km' ? 'និង' : '&'} {groomMother}
                    </p>
                  </div>
                </figcaption>
              </figure>

              <span className="jc-couple-divider" aria-hidden="true" />

              <figure className="jc-couple-figure">
                <div className="jc-couple-arch-wrap">
                  <img
                    className="jc-couple-arch-img"
                    src="/assets/photos/pre-wedding/photo-03.jpg"
                    alt={brideName}
                    loading="lazy"
                  />
                  <span className="jc-couple-arch-inset" aria-hidden="true" />
                </div>
                <figcaption className="jc-couple-caption">
                  <h3 className="jc-couple-name">{brideName}</h3>
                  <div className="jc-couple-parents-wrap">
                    <p className="jc-couple-role">
                      {language === 'km' ? 'ជាកូនស្រីរបស់' : 'Daughter of'}
                    </p>
                    <p className="jc-couple-parents">
                      {brideFather} {language === 'km' ? 'និង' : '&'} {brideMother}
                    </p>
                  </div>
                </figcaption>
              </figure>
            </div>
          </article>
        </section>

        {/* Scene 3: The Day & Countdown */}
        <section id="day" className="jc-section">
          <p className="jc-kicker">{copy.countdown.kicker}</p>
          <h2 className="jc-heading">{copy.countdown.heading}</h2>
          <div className="jc-giant-day">
            {language === 'km' ? toKhmerNum(calendarMeta.activeDay) : calendarMeta.activeDay}
          </div>
          <p className="jc-body" style={{ fontWeight: 600 }}>
            {language === 'km' ? calendarMeta.titleKm : calendarMeta.titleEn}
          </p>
          <p className="jc-body" style={{ fontSize: 15 }}>
            {language === 'km' ? 'វេលាម៉ោង ៥:០០ ល្ងាច' : '5:00 pm · Tonle Bassac II'}
          </p>

          {/* Dynamic Monthly Calendar */}
          <div className="jc-calendar-card">
            <p className="jc-calendar-title">
              {language === 'km' ? calendarMeta.titleKm : calendarMeta.titleEn}
            </p>
            <span className="jc-calendar-rule" aria-hidden="true" />
            <div className="jc-calendar-grid" aria-hidden="true">
              {(language === 'km'
                ? ['អា', 'ច', 'អ', 'ព', 'ព្រ', 'សុ', 'ស']
                : ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
              ).map((wd, idx) => (
                <span
                  key={wd}
                  className={`jc-calendar-weekday ${idx === 0 ? 'jc-calendar-weekday--sun' : ''}`}
                >
                  {wd}
                </span>
              ))}
              {Array.from({ length: calendarMeta.firstWeekday }).map((_, i) => (
                <span key={`empty-${i}`} />
              ))}
              {Array.from({ length: calendarMeta.daysInMonth }, (_, i) => i + 1).map((dayNum) => {
                const label = language === 'km' ? toKhmerNum(dayNum) : String(dayNum);
                const isWedding = dayNum === calendarMeta.activeDay;
                return (
                  <span key={dayNum} className="jc-calendar-cell">
                    {isWedding ? (
                      <span className="jc-calendar-heart-wrap">
                        <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className="jc-calendar-heart-ping">
                          <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
                        </svg>
                        <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className="jc-calendar-heart-solid">
                          <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
                        </svg>
                        <span className="jc-calendar-heart-num">{label}</span>
                      </span>
                    ) : (
                      <span className="jc-calendar-day">{label}</span>
                    )}
                  </span>
                );
              })}
            </div>
          </div>

          <div className="jc-countdown" aria-label="Wedding countdown">
            <div className="jc-countdown__cell">
              <strong>{countdown.days}</strong>
              <span>{copy.countdown.days}</span>
            </div>
            <div className="jc-countdown__cell">
              <strong>{countdown.hours}</strong>
              <span>{copy.countdown.hours}</span>
            </div>
            <div className="jc-countdown__cell">
              <strong>{countdown.minutes}</strong>
              <span>{copy.countdown.minutes}</span>
            </div>
            <div className="jc-countdown__cell">
              <strong>{countdown.seconds}</strong>
              <span>{copy.countdown.seconds}</span>
            </div>
          </div>

          <div style={{ position: 'relative' }}>
            <button
              type="button"
              className="jc-btn-primary"
              onClick={() => setCalendarMenuOpen((prev) => !prev)}
            >
              <CalendarPlus size={16} aria-hidden="true" />
              <span>{language === 'km' ? 'បន្ថែមទៅប្រតិទិន' : 'Add to calendar'}</span>
            </button>
            {calendarMenuOpen ? (
              <div
                className="jc-modal"
                style={{ marginTop: 10, padding: '8px 0', width: 220, borderRadius: 14 }}
              >
                <a
                  href={`https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(`${groomName} & ${brideName}`)}&dates=20270117T230000Z/20270118T140000Z&location=${encodeURIComponent(venueName)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{ display: 'block', padding: '10px 16px', color: 'var(--panel-ink)', textDecoration: 'none', fontSize: 14 }}
                >
                  Google Calendar
                </a>
                <button
                  type="button"
                  onClick={downloadIcs}
                  style={{ display: 'block', width: '100%', textAlign: 'left', padding: '10px 16px', border: 0, background: 'transparent', color: 'var(--panel-ink)', cursor: 'pointer', fontSize: 14 }}
                >
                  Apple / Outlook (.ics)
                </button>
              </div>
            ) : null}
          </div>
        </section>

        {/* Scene 4: Venue & Map */}
        <section id="place" className="jc-section">
          <p className="jc-kicker">{copy.venue.kicker}</p>
          <h2 className="jc-heading">{venueName}</h2>
          <p className="jc-body">Phnom Penh, Cambodia</p>

          <div className="jc-btn-row">
            <a className="jc-btn-primary" href={mapsUrl} target="_blank" rel="noopener noreferrer">
              <MapPin size={16} aria-hidden="true" />
              <span>Google Maps</span>
            </a>
            <a
              className="jc-btn-outline"
              href={`https://waze.com/ul?q=${encodeURIComponent(venueName)}`}
              target="_blank"
              rel="noopener noreferrer"
            >
              <span>Waze</span>
            </a>
          </div>

          <p className="jc-body" style={{ fontSize: 14, color: 'var(--gold)' }}>
            {language === 'km'
              ? 'សម្លៀកបំពាក់៖ សូត្រពណ៌ប៊ឺហ្គិនឌី ម៉ារូន មាស ឬស្វាយ'
              : 'Dress code: Silk in burgundy, maroon, gold or purple'}
          </p>
        </section>

        {/* Scene 5: Full Ceremony Program (#program) */}
        <section id="program" className="jc-section">
          <p className="jc-kicker">
            {language === 'km' ? 'ថ្ងៃចន្ទ ទី១៨ ខែមករា ឆ្នាំ២០២៧' : 'Monday, 18 January 2027'}
          </p>
          <h2 className="jc-heading">
            {language === 'km' ? 'កម្មវិធីអាពាហ៍ពិពាហ៍' : 'Ceremony Program'}
          </h2>

          <div className="jc-schedule-list">
            {timelineRows.map((row, idx) => (
              <div key={`${row.time}-${idx}`} className="jc-schedule-row">
                <time>{row.time}</time>
                <span className="jc-body" style={{ fontSize: 15 }}>
                  {row.label}
                </span>
              </div>
            ))}
          </div>
        </section>

        {/* Scene 6: Apology & Gratitude (#apology) */}
        <section id="apology" className="jc-section">
          <article className="jc-apology-card">
            <p className="jc-kicker">
              {language === 'km' ? 'សេចក្តីសូមអភ័យទោស' : 'Humble Apology'}
            </p>
            <p className="jc-body" style={{ fontSize: 15 }}>
              {language === 'km'
                ? 'យើងខ្ញុំជាមាតា បិតា កូនប្រុស កូនស្រី សូមមេត្តាអធ្យាស្រ័យ និងអភ័យទោសពីសំណាក់សម្តេច ឯកឧត្តម លោកអ្នកឧកញ៉ា អ្នកឧកញ៉ា ឧកញ៉ា លោកជំទាវ លោក លោកស្រី អ្នកនាង កញ្ញា និងភ្ញៀវកិត្តិយសទាំងអស់ដោយយើងខ្ញុំពុំបានគោរពជូនលិខិតអញ្ជើញដោយផ្ទាល់។ យើងខ្ញុំសង្ឃឹមថាភ្ញៀវកិត្តិយសទាំងអស់នឹងអញ្ជើញចូលរួមក្នុងកម្មវិធីរៀបអាពាហ៍ពិពាហ៍ កូនប្រុស កូនស្រី របស់យើងខ្ញុំជាក់ជាមិនខាន។'
                : 'We humbly ask for your kind understanding if we were unable to deliver this invitation in person, and sincerely hope you will honor us with your presence.'}
            </p>

            <div className="jc-divider" />

            <p className="jc-kicker">
              {language === 'km' ? 'សេចក្តីថ្លែងអំណរគុណ' : 'Deepest Gratitude'}
            </p>
            <p className="jc-body" style={{ fontSize: 15 }}>
              {language === 'km'
                ? 'យើងខ្ញុំជាមាតា បិតា កូនប្រុស កូនស្រី សូមគោរពថ្លែងអំណរគុណយ៉ាងជ្រាលជ្រៅចំពោះការអញ្ជើញចូលរួមជាអធិបតី និងជាភ្ញៀវកិត្តិយសក្នុងពិធីរៀបអាពាហ៍ពិពាហ៍ កូនប្រុស កូនស្រី របស់យើងខ្ញុំ។ សូមជូនពរដល់ភ្ញៀវកិត្តិយសទាំងអស់សូមប្រកបតែសុខភាពល្អ មានជ័យជំនះគ្រប់ភារកិច្ច និងមានសុភមង្គលក្នុងក្រុមគ្រួសារជានិច្ចនិរន្តរ៍។'
                : 'With heartfelt gratitude for your presence and blessings, we wish you good health, success, and eternal happiness for your family.'}
            </p>
          </article>
        </section>

        {/* Scene 5: Wishes, Gallery & Closing */}
        <section id="rsvp" className="jc-section">
          <p className="jc-kicker">{copy.wishes.kicker}</p>
          <h2 className="jc-heading">{copy.wishes.heading}</h2>
          <p className="jc-body" style={{ marginBottom: 18 }}>
            {copy.wishes.intro}
          </p>

          <button
            type="button"
            className="jc-btn-primary"
            onClick={() => setWishModalOpen(true)}
          >
            <Send size={15} aria-hidden="true" />
            <span>{existingWish ? copy.wishes.update : copy.wishes.submit}</span>
          </button>

          {wishStatus ? (
            <p className="jc-body" style={{ marginTop: 12, fontSize: 13, color: 'var(--gold)' }}>
              {wishStatus}
            </p>
          ) : null}

          <div className="jc-divider" />

          <p className="jc-kicker">{copy.gallery.kicker}</p>
          <div className="jc-gallery-strip">
            {GALLERY_PHOTOS.map((src, idx) => (
              <button
                key={src}
                type="button"
                className="jc-gallery-thumb"
                onClick={() => setLightboxIndex(idx)}
                aria-label={`View photo ${idx + 1}`}
              >
                <img src={src} alt={`Pre-wedding ${idx + 1}`} loading="lazy" />
              </button>
            ))}
          </div>

          <div className="jc-divider" />

          <img
            className="jc-ornament-mandala"
            src="/assets/kbach/05-mandala-large.png"
            alt=""
            aria-hidden="true"
          />
          <p className="jc-name-display" style={{ fontSize: 'clamp(1.65rem, 6vw, 2.3rem)' }}>
            <span style={{ whiteSpace: 'nowrap' }}>{groomName}</span>{' '}
            <span className="jc-amp">&amp;</span>{' '}
            <span style={{ whiteSpace: 'nowrap' }}>{brideName}</span>
          </p>
          <p style={{ marginTop: 12, fontSize: 12 }}>
            <Link to="/dashboard" style={{ color: 'var(--gold)', textDecoration: 'underline' }}>
              Admin Dashboard
            </Link>
          </p>
        </section>
      </main>

      {/* Floating Bottom Nav & Music Bar (sc-bar) */}
      {coverOpen ? (
        <div className="sc-bar-wrap">
          <nav className="sc-bar" aria-label="Invitation sections">
            <a href="#invite" className={activeNav === 'invite' ? 'is-active' : ''}>
              <Heart size={14} aria-hidden="true" />
              <span>{language === 'km' ? 'លិខិត' : 'Invite'}</span>
            </a>
            <a href="#day" className={activeNav === 'day' ? 'is-active' : ''}>
              <Calendar size={14} aria-hidden="true" />
              <span>{language === 'km' ? 'ថ្ងៃ' : 'The day'}</span>
            </a>
            <a href="#place" className={activeNav === 'place' ? 'is-active' : ''}>
              <MapPin size={14} aria-hidden="true" />
              <span>{language === 'km' ? 'ទីតាំង' : 'Map'}</span>
            </a>
            <a href="#program" className={activeNav === 'program' ? 'is-active' : ''}>
              <Calendar size={14} aria-hidden="true" />
              <span>{language === 'km' ? 'កម្មវិធី' : 'Program'}</span>
            </a>
            <a href="#rsvp" className={activeNav === 'rsvp' ? 'is-active' : ''}>
              <Send size={14} aria-hidden="true" />
              <span>{language === 'km' ? 'ជូនពរ' : 'Wishes'}</span>
            </a>
          </nav>

          <button
            type="button"
            className="sc-circle-btn"
            onClick={() => setLanguage(language === 'km' ? 'en' : 'km')}
            aria-label="Toggle language"
          >
            {language === 'km' ? 'EN' : 'KH'}
          </button>

          <button
            type="button"
            className="sc-circle-btn"
            onClick={toggleMusic}
            aria-label={musicPlaying ? 'Pause music' : 'Play music'}
          >
            {musicPlaying ? <Pause size={15} /> : <Play size={15} />}
          </button>
        </div>
      ) : null}

      {/* Private Wish Modal */}
      {wishModalOpen ? (
        <div
          className="jc-modal-backdrop"
          onClick={(e) => {
            if (e.target === e.currentTarget) setWishModalOpen(false);
          }}
        >
          <section className="jc-modal" role="dialog" aria-modal="true" aria-label={copy.wishes.heading}>
            <header className="jc-modal__header">
              <h3>{copy.wishes.heading}</h3>
              <button
                type="button"
                onClick={() => setWishModalOpen(false)}
                style={{ border: 0, background: 'transparent', color: 'var(--ink)', cursor: 'pointer' }}
                aria-label="Close"
              >
                <X size={20} />
              </button>
            </header>
            <form onSubmit={handleWishSubmit}>
              {guestName ? (
                <p style={{ margin: '0 0 8px', fontSize: 14, color: 'var(--gold)' }}>
                  From: <strong>{guestName}</strong>
                </p>
              ) : null}
              <label htmlFor="jc-wish-textarea" style={{ fontSize: 14, fontWeight: 600 }}>
                {copy.wishes.label}
              </label>
              <textarea
                id="jc-wish-textarea"
                rows={5}
                maxLength={2000}
                disabled={!inviteCode || submittingWish}
                placeholder={copy.wishes.placeholder}
                value={wishMessage}
                onChange={(e) => setWishMessage(e.target.value)}
              />
              {wishStatus ? (
                <p style={{ margin: '0 0 12px', fontSize: 13, color: 'var(--gold)' }}>{wishStatus}</p>
              ) : null}
              <button
                type="submit"
                className="jc-btn-primary"
                style={{ width: '100%', opacity: !inviteCode ? 0.55 : 1 }}
                disabled={!inviteCode || submittingWish}
              >
                {existingWish ? copy.wishes.update : copy.wishes.submit}
              </button>
            </form>
          </section>
        </div>
      ) : null}

      {/* Gallery Lightbox */}
      {lightboxIndex !== null ? (
        <div
          className="jc-modal-backdrop"
          style={{ background: 'rgba(10, 20, 14, 0.94)' }}
          onClick={(e) => {
            if (e.target === e.currentTarget) setLightboxIndex(null);
          }}
        >
          <button
            type="button"
            className="sc-circle-btn"
            style={{ position: 'fixed', top: 18, right: 18 }}
            onClick={() => setLightboxIndex(null)}
            aria-label="Close"
          >
            <X size={18} />
          </button>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, maxWidth: '94vw' }}>
            <button
              type="button"
              className="sc-circle-btn"
              onClick={() =>
                setLightboxIndex((prev) =>
                  prev === null ? 0 : (prev - 1 + GALLERY_PHOTOS.length) % GALLERY_PHOTOS.length,
                )
              }
              aria-label="Previous"
            >
              <ChevronLeft size={18} />
            </button>
            <img
              src={GALLERY_PHOTOS[lightboxIndex]}
              alt={`Pre-wedding ${lightboxIndex + 1}`}
              style={{ maxHeight: '82vh', maxWidth: '75vw', borderRadius: 12, objectFit: 'contain' }}
            />
            <button
              type="button"
              className="sc-circle-btn"
              onClick={() =>
                setLightboxIndex((prev) =>
                  prev === null ? 0 : (prev + 1) % GALLERY_PHOTOS.length,
                )
              }
              aria-label="Next"
            >
              <ChevronRight size={18} />
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
