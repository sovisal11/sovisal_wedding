const weddingConfig = {
    brideName: "LY Chhun Y",
    groomName: "Loeung Sovisal",
    brideFather: "Mr LY Youlong",
    brideMother: "Mrs Sam Keang",
    groomFather: "H.E. Doung Loeung",
    groomMother: "LCT Sean Kimnang",
    weddingDate: "2027-01-18",
    timezone: "Asia/Phnom_Penh",
    city: "Phnom Penh",
    country: "Cambodia",
    venueName: "Tonle Bassac Restaurant Function Hall",
    ceremonyTime: "3:30 PM",
    googleMapsUrl: "",
    dressCode: "Formal"
};

const WEDDING_API_URL = 'https://wedding-flower-3107.sovisalloeung11.workers.dev';
let guestName = '';
let inviteCode = '';
let existingWish = false;
const savedLanguage = localStorage.getItem('wedding-language');
let currentLanguage = savedLanguage === 'en' ? 'en' : 'km';

const preWeddingPhotos = [
    { src: 'assets/photos/pre-wedding/photo-01.jpg', alt: 'Pre-wedding photograph placeholder 01' },
    { src: 'assets/photos/pre-wedding/photo-02.jpg', alt: 'Pre-wedding photograph placeholder 02' },
    { src: 'assets/photos/pre-wedding/photo-03.jpg', alt: 'Pre-wedding photograph placeholder 03' },
    { src: 'assets/photos/pre-wedding/photo-04.jpg', alt: 'Pre-wedding photograph placeholder 04' },
    { src: 'assets/photos/pre-wedding/photo-05.jpg', alt: 'Pre-wedding photograph placeholder 05' },
    { src: 'assets/photos/pre-wedding/photo-06.jpg', alt: 'Pre-wedding photograph placeholder 06' },
    { src: 'assets/photos/pre-wedding/photo-07.jpg', alt: 'Pre-wedding photograph placeholder 07' },
    { src: 'assets/photos/pre-wedding/photo-08.jpg', alt: 'Pre-wedding photograph placeholder 08' },
    { src: 'assets/photos/pre-wedding/photo-09.jpg', alt: 'Pre-wedding photograph placeholder 09' },
    { src: 'assets/photos/pre-wedding/photo-10.jpg', alt: 'Pre-wedding photograph placeholder 10' },
    { src: 'assets/photos/pre-wedding/photo-11.jpg', alt: 'Pre-wedding photograph placeholder 11' }
];

function getActiveContent() {
    return currentLanguage === 'km' ? window.khmerContent : window.englishContent;
}

async function weddingApi(path, options = {}) {
    const response = await fetch(`${WEDDING_API_URL}${path}`, {
        ...options,
        headers: {
            'Content-Type': 'application/json',
            ...(options.headers || {})
        }
    });
    let result;
    try {
        result = await response.json();
    } catch {
        throw new Error(`The invitation service returned an invalid response (${response.status}).`);
    }
    if (!response.ok) {
        throw new Error(result.error || `The invitation service returned ${response.status}.`);
    }
    return result;
}

function parseWeddingDate() {
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(weddingConfig.weddingDate);
    if (!match) throw new RangeError(`Invalid wedding date: ${weddingConfig.weddingDate}`);
    const year = Number(match[1]);
    const month = Number(match[2]);
    const day = Number(match[3]);
    const date = new Date(Date.UTC(year, month - 1, day));
    if (date.getUTCFullYear() !== year || date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) {
        throw new RangeError(`Invalid wedding date: ${weddingConfig.weddingDate}`);
    }
    return { year, month, day };
}

function formatWeddingDate() {
    const { year, month, day } = parseWeddingDate();
    return new Intl.DateTimeFormat('en-US', {
        timeZone: 'UTC', month: 'long', day: 'numeric', year: 'numeric'
    }).format(new Date(Date.UTC(year, month - 1, day)));
}

function getWeddingDateTime() {
    const { year, month, day } = parseWeddingDate();
    const timeMatch = /^(\d{1,2}):(\d{2})\s*(AM|PM)$/i.exec(weddingConfig.ceremonyTime);
    if (!timeMatch) throw new RangeError(`Invalid wedding ceremony time: ${weddingConfig.ceremonyTime}`);
    const hour12 = Number(timeMatch[1]);
    let hour = hour12 % 12;
    const minute = Number(timeMatch[2]);
    if (hour12 < 1 || hour12 > 12 || minute > 59) {
        throw new RangeError(`Invalid wedding ceremony time: ${weddingConfig.ceremonyTime}`);
    }
    if (timeMatch[3].toUpperCase() === 'PM') hour += 12;
    const localTimestamp = Date.UTC(year, month - 1, day, hour, minute);
    const formatter = new Intl.DateTimeFormat('en-GB', {
        timeZone: weddingConfig.timezone,
        year: 'numeric', month: '2-digit', day: '2-digit',
        hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23'
    });
    let timestamp = localTimestamp;
    for (let attempt = 0; attempt < 3; attempt++) {
        const parts = Object.fromEntries(
            formatter.formatToParts(new Date(timestamp))
                .filter(part => part.type !== 'literal')
                .map(part => [part.type, Number(part.value)])
        );
        const representedTimestamp = Date.UTC(parts.year, parts.month - 1, parts.day, parts.hour, parts.minute, parts.second);
        const correctedTimestamp = timestamp + localTimestamp - representedTimestamp;
        if (correctedTimestamp === timestamp) return timestamp;
        timestamp = correctedTimestamp;
    }
    return timestamp;
}

function renderWeddingConfig() {
    const content = getActiveContent();
    const groomName = content?.names.groom || weddingConfig.groomName;
    const brideName = content?.names.bride || weddingConfig.brideName;
    const coupleNames = `${groomName} & ${brideName}`;
    const location = `${weddingConfig.city}, ${weddingConfig.country}`;
    const formattedDate = formatWeddingDate();
    const mapUrl = weddingConfig.googleMapsUrl ||
        `https://maps.google.com/?q=${encodeURIComponent(`${weddingConfig.venueName}, ${location}`)}`;

    document.title = `${coupleNames} — ${(getActiveContent()?.pageTitleSuffix || 'Our Wedding Day')}`;
    document.getElementById('bride-name').textContent = groomName;
    document.getElementById('groom-name').textContent = brideName;
    document.getElementById('footer-couple-names').textContent = coupleNames;

    const groomHosts = document.getElementById('groom-hosts');
    const brideHosts = document.getElementById('bride-hosts');
    groomHosts.replaceChildren();
    brideHosts.replaceChildren();
    [content?.names.groomFather || weddingConfig.groomFather, content?.names.groomMother || weddingConfig.groomMother].forEach(name => {
        const host = document.createElement('p');
        host.textContent = name;
        groomHosts.appendChild(host);
    });
    [content?.names.brideFather || weddingConfig.brideFather, content?.names.brideMother || weddingConfig.brideMother].forEach(name => {
        const host = document.createElement('p');
        host.textContent = name;
        brideHosts.appendChild(host);
    });

    const photo = document.getElementById('couple-photo');
    photo.alt = coupleNames;
    photo.onerror = function () {
        this.onerror = null;
        this.src = 'assets/photos/pre-wedding/photo-01.jpg';
    };
    document.querySelectorAll('[data-wedding-date]').forEach(element => element.textContent = formattedDate);
    document.querySelectorAll('[data-wedding-location]').forEach(element => element.textContent = location);
    document.querySelectorAll('[data-wedding-map]').forEach(link => link.href = mapUrl);
    document.getElementById('timeline-welcome-time').textContent = 'Before the ceremony';
    document.getElementById('timeline-ceremony-time').textContent = weddingConfig.ceremonyTime;
    document.getElementById('venue-name').textContent = weddingConfig.venueName;
    document.getElementById('venue-description').textContent =
        `The ceremony will be hosted at ${weddingConfig.venueName} in ${location}.`;
}

async function initializeGuestIdentity() {
    const greeting = document.getElementById('guest-greeting');
    const status = document.getElementById('guest-load-status');
    const messageInput = document.getElementById('guest-message');
    const submitButton = document.getElementById('wish-submit-button');
    inviteCode = new URLSearchParams(window.location.search).get('code') || '';
    if (!inviteCode) {
        status.textContent = getActiveContent()?.wishes.personalLink ||
            'Use your personal invitation link to leave a private wish.';
        messageInput.disabled = true;
        submitButton.disabled = true;
        return;
    }
    try {
        const result = await weddingApi(`/api/wishes?code=${encodeURIComponent(inviteCode)}`);
        guestName = result.guest.name;
        messageInput.disabled = false;
        submitButton.disabled = false;
        existingWish = Boolean(result.wish);
        greeting.textContent = `Dear ${guestName},`;
        if (existingWish) {
            messageInput.value = result.wish.message;
            submitButton.querySelector('span').textContent =
                getActiveContent()?.wishes.update || 'Update your wish';
            status.textContent =
                getActiveContent()?.wishes.existing ||
                'You have already left a wish. You can update it below.';
        }
    } catch (error) {
        status.textContent = error.message || 'We could not verify this invitation link.';
        messageInput.disabled = true;
        submitButton.disabled = true;
    }
}

function startCountdown() {
    const weddingDate = getWeddingDateTime();
    function update() {
        const distance = weddingDate - Date.now();
        if (distance < 0) {
            ['count-days', 'count-hours', 'count-mins', 'count-secs'].forEach(id => {
                document.getElementById(id).textContent = '00';
            });
            return;
        }
        const days = Math.floor(distance / 86400000);
        const hours = Math.floor(distance % 86400000 / 3600000);
        const minutes = Math.floor(distance % 3600000 / 60000);
        const seconds = Math.floor(distance % 60000 / 1000);
        document.getElementById('count-days').textContent = String(days).padStart(2, '0');
        document.getElementById('count-hours').textContent = String(hours).padStart(2, '0');
        document.getElementById('count-mins').textContent = String(minutes).padStart(2, '0');
        document.getElementById('count-secs').textContent = String(seconds).padStart(2, '0');
    }
    update();
    setInterval(update, 1000);
}

function initializeGallery() {
    const grid = document.querySelector('.gallery-grid');
    const viewer = document.getElementById('photo-viewer');
    const viewerImage = document.getElementById('viewer-image');
    const viewerCaption = document.getElementById('viewer-caption');
    const closeButton = viewer?.querySelector('.viewer-close');
    const previous = viewer?.querySelector('.viewer-prev');
    const next = viewer?.querySelector('.viewer-next');
    if (!grid || !viewer || !viewerImage || !closeButton || !previous || !next) return;

    let currentIndex = 0;
    let touchStartX = 0;
    const fragment = document.createDocumentFragment();
    preWeddingPhotos.forEach((photo, index) => {
        const card = document.createElement('figure');
        card.className = 'gallery-card';
        card.dataset.index = String(index);
        card.setAttribute('role', 'listitem');
        card.setAttribute('aria-label', `Photograph ${index + 1} of ${preWeddingPhotos.length}`);
        card.tabIndex = 0;

        const image = document.createElement('img');
        image.src = photo.src;
        image.alt = photo.alt;
        image.loading = index < 3 ? 'eager' : 'lazy';
        image.decoding = 'async';
        image.width = 1200;
        image.height = index % 3 === 0 ? 800 : 1500;

        const label = document.createElement('figcaption');
        label.className = 'gallery-card-label';
        label.textContent = `${String(index + 1).padStart(2, '0')} / ${String(preWeddingPhotos.length).padStart(2, '0')}`;
        card.append(image, label);
        card.addEventListener('click', () => openViewer(index));
        card.addEventListener('keydown', event => {
            if (event.key === 'Enter' || event.key === ' ') {
                event.preventDefault();
                openViewer(index);
            }
        });
        fragment.appendChild(card);
    });
    grid.appendChild(fragment);

    const showIndex = index => {
        currentIndex = (index + preWeddingPhotos.length) % preWeddingPhotos.length;
        const photo = preWeddingPhotos[currentIndex];
        viewerImage.src = photo.src;
        viewerImage.alt = photo.alt;
        viewerCaption.textContent = `${String(currentIndex + 1).padStart(2, '0')} / ${String(preWeddingPhotos.length).padStart(2, '0')}`;
    };

    const openViewer = index => {
        showIndex(index);
        if (typeof viewer.showModal === 'function') viewer.showModal();
        else viewer.setAttribute('open', '');
        document.documentElement.style.overflow = 'hidden';
    };
    const closeViewer = () => {
        if (typeof viewer.close === 'function') viewer.close();
        else viewer.removeAttribute('open');
        document.documentElement.style.overflow = '';
    };

    previous.addEventListener('click', () => showIndex(currentIndex - 1));
    next.addEventListener('click', () => showIndex(currentIndex + 1));
    closeButton.addEventListener('click', closeViewer);
    viewer.addEventListener('click', event => {
        if (event.target === viewer) closeViewer();
    });
    viewer.addEventListener('keydown', event => {
        if (event.key === 'ArrowLeft') showIndex(currentIndex - 1);
        if (event.key === 'ArrowRight') showIndex(currentIndex + 1);
        if (event.key === 'Escape') closeViewer();
    });
    viewer.addEventListener('touchstart', event => {
        touchStartX = event.changedTouches[0].clientX;
    }, { passive: true });
    viewer.addEventListener('touchend', event => {
        const distance = event.changedTouches[0].clientX - touchStartX;
        if (Math.abs(distance) > 45) showIndex(currentIndex + (distance < 0 ? 1 : -1));
    }, { passive: true });
    viewer.addEventListener('close', () => {
        document.documentElement.style.overflow = '';
    });
}

function initializeAtmosphere() {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const isMobile = window.matchMedia('(max-width: 900px)').matches;
    const canvas = document.createElement('canvas');
    canvas.className = 'gold-dust-canvas';
    canvas.setAttribute('aria-hidden', 'true');
    document.body.appendChild(canvas);

    const context = canvas.getContext('2d', { alpha: true });
    if (!context) return;
    const particles = [];
    const count = isMobile ? 16 : 34;

    const resize = () => {
        const ratio = Math.min(window.devicePixelRatio || 1, 2);
        canvas.width = Math.round(window.innerWidth * ratio);
        canvas.height = Math.round(window.innerHeight * ratio);
        canvas.style.width = `${window.innerWidth}px`;
        canvas.style.height = `${window.innerHeight}px`;
        context.setTransform(ratio, 0, 0, ratio, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize, { passive: true });

    for (let index = 0; index < count; index++) {
        particles.push({
            x: Math.random() * window.innerWidth,
            y: Math.random() * window.innerHeight,
            radius: 0.6 + Math.random() * 1.35,
            speed: 0.08 + Math.random() * 0.18,
            drift: -0.12 + Math.random() * 0.24,
            phase: Math.random() * Math.PI * 2
        });
    }

    let scrollOffset = 0;
    window.addEventListener('scroll', () => {
        scrollOffset = window.scrollY;
    }, { passive: true });

    const draw = time => {
        context.clearRect(0, 0, window.innerWidth, window.innerHeight);
        particles.forEach((particle, index) => {
            particle.y -= particle.speed;
            particle.x += particle.drift + Math.sin(time * 0.00018 + particle.phase) * 0.08;
            if (particle.y < -4) {
                particle.y = window.innerHeight + 4;
                particle.x = Math.random() * window.innerWidth;
            }
            if (particle.x < -4) particle.x = window.innerWidth + 4;
            if (particle.x > window.innerWidth + 4) particle.x = -4;
            const shimmer = 0.42 + Math.sin(time * 0.0012 + particle.phase) * 0.18;
            const scrollDrift = (scrollOffset * (0.008 + (index % 4) * 0.002)) % window.innerHeight;
            context.beginPath();
            context.arc(particle.x, particle.y + scrollDrift * 0.04, particle.radius, 0, Math.PI * 2);
            context.fillStyle = `rgba(220,196,154,${Math.max(0.18, shimmer)})`;
            context.fill();
        });
        window.requestAnimationFrame(draw);
    };
    window.requestAnimationFrame(draw);

    const butterflies = [...document.querySelectorAll('.floating-butterfly')];
    if (isMobile && butterflies[1]) butterflies[1].remove();
    let butterflyFrame = 0;
    const animateButterflies = time => {
        butterflies.forEach((butterfly, index) => {
            if (!butterfly.isConnected) return;
            const x = Math.sin(time * 0.00016 + index * 2.1) * (18 + index * 6);
            const y = Math.cos(time * 0.00021 + index * 1.6) * 12;
            const scrollY = Math.min(window.scrollY * (0.018 + index * 0.006), 90);
            butterfly.style.transform = `translate3d(${x}px,${y - scrollY}px,0) rotate(${x * 0.12}deg)`;
        });
        butterflyFrame = window.requestAnimationFrame(animateButterflies);
    };
    if (butterflies.length) {
        window.requestAnimationFrame(animateButterflies);
    }
    document.addEventListener('visibilitychange', () => {
        if (document.hidden) window.cancelAnimationFrame(butterflyFrame);
    });
}

function startTimelineReveal() {
    const items = document.querySelectorAll('.timeline-moment');
    if (!('IntersectionObserver' in window)) {
        items.forEach(item => item.classList.add('visible'));
        return;
    }
    const observer = new IntersectionObserver(entries => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add('visible');
                observer.unobserve(entry.target);
            }
        });
    }, { threshold: 0.18 });
    items.forEach((item, index) => {
        item.style.transitionDelay = `${index * 100}ms`;
        observer.observe(item);
    });
}

function initializeCurtain() {
    const stage = document.getElementById('curtain-stage');
    const button = document.getElementById('open-curtain');
    document.body.classList.add('loading');
    if (!stage || !button) return;
    const open = () => {
        if (stage.classList.contains('open')) return;
        stage.classList.add('open');
        document.body.classList.remove('loading');
        button.setAttribute('aria-expanded', 'true');
        window.setTimeout(() => stage.remove(), 2800);
    };
    button.setAttribute('aria-expanded', 'false');
    button.addEventListener('click', open);
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) open();
}

function applyLanguage(language) {
    const content = language === 'km' ? window.khmerContent : window.englishContent;
    if (!content) return;
    const translations = {
        pageTitleSuffix: content.pageTitleSuffix,
        navInvitation: content.navigation.invitation,
        navDate: content.navigation.date,
        navCelebration: content.navigation.celebration,
        navVenue: content.navigation.venue,
        guestCamera: content.navigation.guestCamera,
        curtainSubtitle: content.hero.curtainSubtitle,
        openInvitation: content.hero.openInvitation,
        weddingInvitation: content.hero.invitationAria,
        together: content.hero.together,
        invitationLine1: content.hero.invitationLine1,
        invitationLine2: content.hero.invitationLine2,
        discover: content.hero.discover,
        guestCameraShort: content.hero.guestCamera,
        theCouple: content.hero.theCouple,
        brideFamilyLabel: content.hero.brideParents,
        groomFamilyLabel: content.hero.groomParents,
        countdownKicker: content.countdown.kicker,
        countdownHeading: content.countdown.heading,
        countdownDays: content.countdown.days,
        countdownHours: content.countdown.hours,
        countdownMinutes: content.countdown.minutes,
        countdownSeconds: content.countdown.seconds,
        galleryKicker: content.gallery.kicker,
        galleryHeading: content.gallery.heading,
        gallerySubtitle: content.gallery.subtitle,
        galleryLabel: content.gallery.ariaLabel,
        timelineKicker: content.timeline.kicker,
        timelineHeading: content.timeline.heading,
        welcomeTime: content.timeline.welcomeTime,
        welcomeTitle: content.timeline.welcomeTitle,
        welcomeText: content.timeline.welcomeText,
        ceremonyTitle: content.timeline.ceremonyTitle,
        ceremonyText: content.timeline.ceremonyText,
        cocktailTime: content.timeline.announcedTime,
        cocktailTitle: content.timeline.cocktailTitle,
        cocktailText: content.timeline.cocktailText,
        dinnerTitle: content.timeline.dinnerTitle,
        dinnerText: content.timeline.dinnerText,
        venueKicker: content.venue.kicker,
        venueHeading: content.venue.heading,
        venueDescriptionPrefix: content.venue.descriptionPrefix,
        venueDescriptionSuffix: content.venue.descriptionSuffix,
        mapButton: content.venue.mapButton,
        wishesKicker: content.wishes.kicker,
        wishesHeading: content.wishes.heading,
        wishesIntro: content.wishes.intro,
        wishLabel: content.wishes.label,
        wishPlaceholder: content.wishes.placeholder,
        wishSubmit: content.wishes.submit,
        wishUpdate: content.wishes.update,
        wishStatusPersonalLink: content.wishes.personalLink,
        wishStatusExisting: content.wishes.existing,
        wishStatusSavedNew: content.wishes.savedNew,
        wishStatusSavedUpdate: content.wishes.savedUpdate,
        wishValidation: content.wishes.validation,
        wishStatusError: content.wishes.error,
        switchKhmer: content.language.switchKhmer,
        switchEnglish: content.language.switchEnglish
    };
    currentLanguage = language;
    localStorage.setItem('wedding-language', language);
    document.documentElement.lang = language === 'km' ? 'km' : 'en';
    document.body.classList.toggle('language-km', language === 'km');

    document.querySelectorAll('[data-i18n]').forEach(element => {
        const key = element.dataset.i18n;
        if (translations[key]) element.textContent = translations[key];
    });

    document.querySelectorAll('.language-switcher button').forEach(button => {
        const selected = button.dataset.language === language;
        button.classList.toggle('selected', selected);
        button.setAttribute('aria-pressed', selected ? 'true' : 'false');
        button.setAttribute('aria-label',
            button.dataset.language === 'km' ? translations.switchKhmer : translations.switchEnglish);
    });

    document.querySelector('.site-nav')?.setAttribute('aria-label', language === 'km'
        ? 'ការរុករកមេ' : 'Main navigation');
    document.getElementById('curtain-stage')?.setAttribute('aria-label', translations.weddingInvitation);
    document.querySelector('.hero')?.setAttribute('aria-label', translations.weddingInvitation);
    document.querySelector('.family-bride')?.setAttribute('aria-label', translations.brideFamilyLabel);
    document.querySelector('.family-groom')?.setAttribute('aria-label', translations.groomFamilyLabel);
    document.querySelector('.gallery-stage')?.setAttribute('aria-label', translations.galleryLabel);
    document.querySelector('.gallery-grid')?.setAttribute('aria-label', translations.galleryLabel);
    document.querySelector('.hero-photograph')?.setAttribute('aria-label', translations.theCouple);
    document.querySelector('[aria-label="The couple"]')?.setAttribute('aria-label', translations.theCouple);

    const groomName = content.names.groom;
    const brideName = content.names.bride;
    const coupleNames = `${groomName} & ${brideName}`;
    document.getElementById('bride-name').textContent = groomName;
    document.getElementById('groom-name').textContent = brideName;
    document.getElementById('footer-couple-names').textContent = coupleNames;
    const groomHosts = document.getElementById('groom-hosts');
    const brideHosts = document.getElementById('bride-hosts');
    groomHosts.replaceChildren();
    brideHosts.replaceChildren();
    [content.names.groomFather, content.names.groomMother].forEach(name => {
        const host = document.createElement('p');
        host.textContent = name;
        groomHosts.appendChild(host);
    });
    [content.names.brideFather, content.names.brideMother].forEach(name => {
        const host = document.createElement('p');
        host.textContent = name;
        brideHosts.appendChild(host);
    });
    document.title = `${coupleNames} — ${translations.pageTitleSuffix}`;
    document.querySelector('meta[property="og:title"]')?.setAttribute('content', `${coupleNames} — ${translations.pageTitleSuffix}`);
    document.querySelector('meta[name="twitter:title"]')?.setAttribute('content', `${coupleNames} — ${translations.pageTitleSuffix}`);
    document.getElementById('couple-photo')?.setAttribute('alt', coupleNames);
    document.querySelector('.hero-photograph > p')?.replaceChildren(document.createTextNode(coupleNames));

    document.getElementById('timeline-welcome-time').textContent = translations.welcomeTime;
    document.getElementById('timeline-ceremony-time').textContent = weddingConfig.ceremonyTime;
    const timelineCards = document.querySelectorAll('.timeline-moment');
    if (timelineCards[0]) {
        timelineCards[0].querySelector('h3').textContent = translations.welcomeTitle;
        timelineCards[0].querySelector('p').textContent = translations.welcomeText;
    }
    if (timelineCards[1]) {
        timelineCards[1].querySelector('h3').textContent = translations.ceremonyTitle;
        timelineCards[1].querySelector('p').textContent = translations.ceremonyText;
    }
    if (timelineCards[2]) {
        timelineCards[2].querySelector('time').textContent = translations.cocktailTime;
        timelineCards[2].querySelector('h3').textContent = translations.cocktailTitle;
        timelineCards[2].querySelector('p').textContent = translations.cocktailText;
    }
    if (timelineCards[3]) {
        timelineCards[3].querySelector('time').textContent = translations.cocktailTime;
        timelineCards[3].querySelector('h3').textContent = translations.dinnerTitle;
        timelineCards[3].querySelector('p').textContent = translations.dinnerText;
    }

    const venuePeriod = language === 'km' ? '។' : '.';
    document.querySelector('#venue-description').textContent =
        `${translations.venueDescriptionPrefix} ${weddingConfig.venueName} ${translations.venueDescriptionSuffix} ${weddingConfig.city}, ${weddingConfig.country}${venuePeriod}`;
    document.getElementById('footer-date').textContent = content.footer.date;
    document.getElementById('footer-location').textContent = content.footer.location;
    document.querySelectorAll('[data-wedding-location]').forEach(element => {
        element.textContent = content.countdown.location;
    });
    document.querySelectorAll('[data-wedding-date]').forEach(element => {
        element.textContent = content.countdown.date;
    });
    ['hero-date-day','hero-date-year','ceremonial-day','ceremonial-year'].forEach(id => {
        const element = document.getElementById(id);
        if (element) element.textContent = id.includes('year') ? content.countdown.year : content.countdown.day;
    });
    ['hero-date-month','ceremonial-month'].forEach(id => {
        const element = document.getElementById(id);
        if (element) element.textContent = content.countdown.month;
    });
    document.querySelector('[data-wedding-map] span')?.replaceChildren(document.createTextNode(translations.mapButton));
    document.getElementById('guest-message')?.setAttribute('placeholder', translations.wishPlaceholder);
    document.querySelector('#wish-form label')?.replaceChildren(document.createTextNode(translations.wishLabel));

    const countdownLabels = document.querySelectorAll('.countdown-grid span');
    ['countdownDays', 'countdownHours', 'countdownMinutes', 'countdownSeconds'].forEach((key, index) => {
        if (countdownLabels[index]) countdownLabels[index].textContent = translations[key];
    });
    if (!guestName) {
        const status = document.getElementById('guest-load-status');
        if (status && !new URLSearchParams(window.location.search).get('code')) {
            status.textContent = translations.wishStatusPersonalLink;
        }
    }
}

function initializeLanguageSwitcher() {
    document.querySelectorAll('.language-switcher button').forEach(button => {
        button.setAttribute('aria-label', button.dataset.language === 'km'
            ? 'Switch to Khmer'
            : 'Switch to English');
        button.addEventListener('click', () => applyLanguage(button.dataset.language));
    });
    applyLanguage(currentLanguage);
}

function initializeNavigation() {
    const links = [...document.querySelectorAll('.nav-links a')];
    const sections = [...document.querySelectorAll('main section[id]')];
    if ('IntersectionObserver' in window) {
        const observer = new IntersectionObserver(entries => {
            entries.forEach(entry => {
                if (!entry.isIntersecting) return;
                links.forEach(link => link.classList.toggle('active',
                    link.getAttribute('href') === `#${entry.target.id}`));
            });
        }, { rootMargin: '-40% 0px -55% 0px' });
        sections.forEach(section => observer.observe(section));
    }

    if (window.matchMedia('(pointer:fine)').matches) {
        window.addEventListener('scroll', () => {
            const hero = document.querySelector('#hero');
            const offset = Math.min(window.scrollY * 0.08, 28);
            hero.style.setProperty('--hero-drift', `${offset}px`);
        }, { passive: true });
    }
}

async function handleWishSubmit(event) {
    event.preventDefault();
    const messageInput = document.getElementById('guest-message');
    const formStatus = document.getElementById('wish-form-status');
    const activeContent = getActiveContent();
    const translations = activeContent ? {
        wishValidation: activeContent.wishes.validation,
        wishUpdate: activeContent.wishes.update,
        wishStatusSavedUpdate: activeContent.wishes.savedUpdate,
        wishStatusSavedNew: activeContent.wishes.savedNew,
        wishStatusError: activeContent.wishes.error
    } : null;
    messageInput.setCustomValidity(messageInput.value.trim() ? '' :
        (translations?.wishValidation || 'Please enter a message.'));
    if (!messageInput.checkValidity()) {
        messageInput.reportValidity();
        return;
    }
    const submitButton = document.getElementById('wish-submit-button');
    const wasExistingWish = existingWish;
    submitButton.disabled = true;
    try {
        await weddingApi('/api/wishes', {
            method: 'POST',
            body: JSON.stringify({ code: inviteCode, message: messageInput.value.trim() })
        });
        existingWish = true;
        submitButton.querySelector('span').textContent =
            translations?.wishUpdate || 'Update your wish';
        formStatus.textContent = wasExistingWish
            ? (translations?.wishStatusSavedUpdate || 'Your private wish has been saved. You can update it any time.')
            : (translations?.wishStatusSavedNew || 'Your private wish has been saved.');
    } catch (error) {
        formStatus.textContent = error.message ||
            (translations?.wishStatusError || 'Your wish could not be saved. Please try again.');
    } finally {
        submitButton.disabled = false;
    }
}

window.addEventListener('DOMContentLoaded', () => {
    renderWeddingConfig();
    initializeLanguageSwitcher();
    initializeGuestIdentity();
    startCountdown();
    initializeGallery();
    initializeAtmosphere();
    startTimelineReveal();
    initializeCurtain();
    initializeNavigation();
    document.getElementById('wish-form').addEventListener('submit', handleWishSubmit);
    if (window.lucide) window.lucide.createIcons();
});
