// ============================================================
// Dannie Portfolio — interactions
// ============================================================

// ---------- Theme toggle (light / dark) ----------
const themeToggle = document.getElementById('themeToggle');
const rootEl = document.documentElement;

if (localStorage.getItem('theme') === 'dark') {
  rootEl.classList.add('dark');
}

themeToggle.addEventListener('click', () => {
  rootEl.classList.toggle('dark');
  localStorage.setItem('theme', rootEl.classList.contains('dark') ? 'dark' : 'light');
  buildGrainFrames(); // grain specks switch white/black with the theme
});

// ---------- Animated grain / glitch background ----------
// Procedurally generated film-grain (replicates the tiled noise GIF effect
// on the reference site without using its asset).
const grainCanvas = document.getElementById('grain');
const grainCtx = grainCanvas.getContext('2d');
const GRAIN_TILE = 250;   // tile size, same as the reference site
const GRAIN_FPS = 9;      // low fps = glitchy, film-like flicker
let grainFrames = [];
let grainIndex = 0;

function buildGrainFrames() {
  const dark = rootEl.classList.contains('dark');
  grainFrames = [];
  for (let f = 0; f < 8; f++) {
    const tile = document.createElement('canvas');
    tile.width = tile.height = GRAIN_TILE;
    const tctx = tile.getContext('2d');
    const img = tctx.createImageData(GRAIN_TILE, GRAIN_TILE);
    const d = img.data;
    for (let i = 0; i < d.length; i += 4) {
      if (Math.random() > 0.92) {
        const shade = dark ? 255 : 0;
        d[i] = d[i + 1] = d[i + 2] = shade;
        d[i + 3] = Math.random() * (dark ? 70 : 16); // speck opacity
      }
    }
    tctx.putImageData(img, 0, 0);
    // occasional vertical "scratch" lines for the glitch feel
    tctx.fillStyle = dark ? 'rgba(255,255,255,0.10)' : 'rgba(0,0,0,0.05)';
    for (let s = 0; s < 2; s++) {
      if (Math.random() > 0.5) {
        tctx.fillRect(Math.random() * GRAIN_TILE, Math.random() * GRAIN_TILE, 1, 14 + Math.random() * 30);
      }
    }
    grainFrames.push(tile);
  }
}

function resizeGrain() {
  grainCanvas.width = window.innerWidth;
  grainCanvas.height = window.innerHeight;
}

function drawGrain() {
  grainIndex = (grainIndex + 1) % grainFrames.length;
  grainCtx.clearRect(0, 0, grainCanvas.width, grainCanvas.height);
  grainCtx.fillStyle = grainCtx.createPattern(grainFrames[grainIndex], 'repeat');
  grainCtx.fillRect(0, 0, grainCanvas.width, grainCanvas.height);
}

buildGrainFrames();
resizeGrain();
drawGrain();
window.addEventListener('resize', resizeGrain);
setInterval(drawGrain, 1000 / GRAIN_FPS);

// ---------- Floating pill nav (tap to open on touch devices) ----------
const navPill = document.getElementById('navPill');
const navTrigger = document.getElementById('navTrigger');

navTrigger.addEventListener('click', () => {
  const open = navPill.classList.toggle('is-open');
  navTrigger.setAttribute('aria-expanded', open);
});

// Close menu after clicking a nav link
navPill.querySelectorAll('.nav-pill__menu a').forEach((link) => {
  link.addEventListener('click', () => {
    navPill.classList.remove('is-open');
    navTrigger.setAttribute('aria-expanded', 'false');
  });
});

// ---------- Accordions (services + FAQ) ----------
document.querySelectorAll('[data-accordion]').forEach((accordion) => {
  const items = accordion.querySelectorAll('.accordion__item');
  items.forEach((item) => {
    item.querySelector('.accordion__head').addEventListener('click', () => {
      const isOpen = item.classList.contains('is-open');
      items.forEach((i) => i.classList.remove('is-open'));
      if (!isOpen) item.classList.add('is-open');
    });
  });
});

// ---------- Scroll reveal ----------
const revealObserver = new IntersectionObserver(
  (entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add('is-visible');
        revealObserver.unobserve(entry.target);
      }
    });
  },
  { threshold: 0.15 }
);

document.querySelectorAll('.reveal').forEach((el) => revealObserver.observe(el));

// ---------- Count-up stats ----------
function animateCount(el) {
  const target = parseInt(el.dataset.count, 10);
  const duration = 1600;
  const start = performance.now();

  function tick(now) {
    const progress = Math.min((now - start) / duration, 1);
    // ease-out cubic
    const eased = 1 - Math.pow(1 - progress, 3);
    el.textContent = Math.round(eased * target);
    if (progress < 1) requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
}

const countObserver = new IntersectionObserver(
  (entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        animateCount(entry.target);
        countObserver.unobserve(entry.target);
      }
    });
  },
  { threshold: 0.6 }
);

document.querySelectorAll('[data-count]').forEach((el) => countObserver.observe(el));

// ---------- Travelling flip-card (hero → services → about) ----------
// One single card travels the page while pinned to the viewport:
//   hero (front face: portrait) → flips 180° and parks tilted in the
//   services section (back face: workspace) → flips to 360° and lands
//   in the About slot (front face again), then releases with the page.
const travelCard = document.getElementById('travelCard');
const travelInner = document.getElementById('travelInner');
const heroPhotoWrap = document.getElementById('heroPhotoWrap');
const servicesSlot = document.getElementById('servicesSlot');
const aboutSlot = document.getElementById('aboutSlot');
const travelMq = window.matchMedia('(min-width: 1025px)');
let travel = null;

// document position ignoring CSS transforms (so .reveal offsets don't skew it)
function docPos(el) {
  let x = 0, y = 0;
  while (el) {
    x += el.offsetLeft;
    y += el.offsetTop;
    el = el.offsetParent;
  }
  return { x, y };
}

function measureTravel() {
  if (!travelMq.matches) {
    travel = null;
    rootEl.classList.remove('travel-on');
    travelCard.style.transform = '';
    travelInner.style.transform = '';
    return;
  }
  rootEl.classList.add('travel-on');
  const from = docPos(heroPhotoWrap);
  const mid = docPos(servicesSlot);
  const to = docPos(aboutSlot);
  travel = {
    midX: mid.x - from.x,
    midScroll: mid.y - from.y, // scroll at which the card is parked in services
    endX: to.x - from.x,
    release: to.y - from.y, // scroll distance over which the card is pinned
  };
  updateTravel();
}

const lerp = (a, b, t) => a + (b - a) * t;

function updateTravel() {
  if (!travel) return;
  const sy = window.scrollY;
  const p = Math.min(Math.max(sy / travel.release, 0), 1);
  const pm = travel.midScroll / travel.release; // progress at the services waypoint

  // X path: hero → services slot → about slot
  const dx = p <= pm
    ? lerp(0, travel.midX, p / pm)
    : lerp(travel.midX, travel.endX, (p - pm) / (1 - pm));

  const dy = Math.min(sy, travel.release); // pin until released

  // Y-spin: 0° (front) → 180° at services (back face) → 360° at about (front)
  const spin = p <= pm
    ? lerp(0, 180, p / pm)
    : lerp(180, 360, (p - pm) / (1 - pm));

  // tilt: straight in hero, 8° while parked in services, straight again in about
  const seg = p <= pm ? p / pm : 1 - (p - pm) / (1 - pm); // 0→1→0 over journey
  const rotZ = seg * 8;

  travelCard.style.transform = `translate3d(${dx}px, ${dy}px, 0)`;
  travelInner.style.transform = `rotateY(${spin}deg) rotateZ(${rotZ}deg)`;
}

let travelTick = false;
window.addEventListener('scroll', () => {
  if (travelTick) return;
  travelTick = true;
  requestAnimationFrame(() => {
    updateTravel();
    travelTick = false;
  });
}, { passive: true });

let resizeTimer;
window.addEventListener('resize', () => {
  clearTimeout(resizeTimer);
  resizeTimer = setTimeout(measureTravel, 200);
});

window.addEventListener('load', measureTravel);
measureTravel();

// ---------- Trailing cursor dot ----------
// A small accent-colored dot smoothly trails the mouse (like the reference
// site): 16px by default, grows to 70px over project cards, hides over
// the accordions.
const cursorDot = document.getElementById('cursorDot');
let mouseX = 0, mouseY = 0, dotX = 0, dotY = 0;
let dotVisible = false;

document.addEventListener('mousemove', (e) => {
  mouseX = e.clientX;
  mouseY = e.clientY;
  if (!dotVisible) {
    dotX = mouseX;
    dotY = mouseY;
    dotVisible = true;
    cursorDot.style.opacity = '1';
  }
});

document.addEventListener('mouseleave', () => {
  dotVisible = false;
  cursorDot.style.opacity = '0';
});

(function followCursor() {
  // ease toward the mouse for the smooth trailing feel
  dotX += (mouseX - dotX) * 0.18;
  dotY += (mouseY - dotY) * 0.18;
  cursorDot.style.transform = `translate(${dotX}px, ${dotY}px) translate(-50%, -50%)`;
  requestAnimationFrame(followCursor);
})();

// grow over project cards, hide over accordions
document.addEventListener('mouseover', (e) => {
  cursorDot.classList.toggle('is-big', !!e.target.closest('.project-card'));
  cursorDot.classList.toggle('is-hidden', !!e.target.closest('.accordion__head'));
});

// ---------- Hero hand badge: swap hand ⇄ "Hi!" every 3 seconds ----------
const heroHand = document.getElementById('heroHand');
setInterval(() => heroHand.classList.toggle('show-hi'), 3000);

// ---------- Contact form ----------
const contactForm = document.getElementById('contactForm');
const formStatus = document.getElementById('formStatus');

contactForm.addEventListener('submit', (e) => {
  e.preventDefault();

  if (!contactForm.checkValidity()) {
    formStatus.textContent = 'Please fill in all the fields correctly.';
    return;
  }

  // Hook up your real endpoint (Formspree, EmailJS, your backend, etc.) here.
  formStatus.textContent = "Thanks! Your message has been sent — I'll get back to you soon.";
  contactForm.reset();
});
