// Mobile navigation toggle
const toggle = document.querySelector('.nav-toggle');
const navLinks = document.querySelector('.nav-links');

if (toggle && navLinks) {
  toggle.addEventListener('click', () => {
    const isOpen = navLinks.classList.toggle('is-open');
    toggle.setAttribute('aria-expanded', String(isOpen));
    toggle.setAttribute('aria-label', isOpen ? 'Close menu' : 'Open menu');
  });

  // Close menu when a nav link is clicked
  navLinks.querySelectorAll('a').forEach((link) => {
    link.addEventListener('click', () => {
      navLinks.classList.remove('is-open');
      toggle.setAttribute('aria-expanded', 'false');
      toggle.setAttribute('aria-label', 'Open menu');
    });
  });

  // Close menu on Escape
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && navLinks.classList.contains('is-open')) {
      navLinks.classList.remove('is-open');
      toggle.setAttribute('aria-expanded', 'false');
      toggle.setAttribute('aria-label', 'Open menu');
      toggle.focus();
    }
  });

  // Reset menu state when resizing to desktop
  let resizeTimer;
  window.addEventListener('resize', () => {
    window.clearTimeout(resizeTimer);
    resizeTimer = window.setTimeout(() => {
      if (window.innerWidth > 720) {
        navLinks.classList.remove('is-open');
        toggle.setAttribute('aria-expanded', 'false');
        toggle.setAttribute('aria-label', 'Open menu');
      }
    }, 100);
  });
}

// Footer year
const yearEl = document.getElementById('year');
if (yearEl) {
  yearEl.textContent = new Date().getFullYear();
}

// Scroll reveal animations
const revealItems = document.querySelectorAll('.reveal');
const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function revealNow() {
  revealItems.forEach((el) => el.classList.add('is-visible'));
}

if (prefersReduced || !('IntersectionObserver' in window)) {
  revealNow();
} else {
  const revealObserver = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add('is-visible');
        revealObserver.unobserve(entry.target);
      }
    });
  }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });

  revealItems.forEach((el) => revealObserver.observe(el));
}

// Animated counters in hero
const counters = document.querySelectorAll('[data-count]');
let countersDone = false;
function runCounters() {
  if (countersDone) return;
  countersDone = true;
  counters.forEach((el) => {
    const target = parseInt(el.getAttribute('data-count'), 10) || 0;
    if (prefersReduced) { el.textContent = String(target); return; }
    const duration = 900;
    const start = performance.now();
    function tick(now) {
      const p = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - p, 3);
      el.textContent = String(Math.round(eased * target));
      if (p < 1) requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  });
}
const statsBlock = document.querySelector('.hero-stats');
if (statsBlock) {
  if (prefersReduced || !('IntersectionObserver' in window)) {
    runCounters();
  } else {
    const counterObserver = new IntersectionObserver((entries) => {
      if (entries.some((e) => e.isIntersecting)) {
        runCounters();
        counterObserver.disconnect();
      }
    }, { threshold: 0.4 });
    counterObserver.observe(statsBlock);
  }
}

// Subtle hero parallax for portrait (pointer devices only)
const portrait = document.querySelector('.portrait');
const canHover = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
if (portrait && canHover && !prefersReduced) {
  const hero = document.querySelector('.hero');
  hero.addEventListener('mousemove', (e) => {
    const rect = hero.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width - 0.5;
    const y = (e.clientY - rect.top) / rect.height - 0.5;
    portrait.style.transform = `translate(${x * -8}px, ${y * -8}px)`;
    portrait.style.transition = 'transform 0.1s linear';
  });
  hero.addEventListener('mouseleave', () => {
    portrait.style.transform = '';
    portrait.style.transition = 'transform 0.4s ease';
  });
}

// ------------------------------
// Orb Catch mini-game
// ------------------------------
(function () {
  const arena = document.getElementById('game-arena');
  const overlay = document.getElementById('game-overlay');
  const startBtn = document.getElementById('game-start');
  const scoreEl = document.getElementById('game-score');
  const timeEl = document.getElementById('game-time');
  const bestEl = document.getElementById('game-best');
  const titleEl = document.getElementById('game-overlay-title');
  const subEl = document.getElementById('game-overlay-sub');
  const hintEl = document.getElementById('game-hint');
  if (!arena || !startBtn) return;

  let score = 0;
  let timeLeft = 30;
  let running = false;
  let timerId = null;
  let spawnId = null;
  let streak = 0;
  let best = 0;
  const BEST_KEY = 'amit_orb_best';

  try { best = parseInt(localStorage.getItem(BEST_KEY) || '0', 10) || 0; } catch (e) { best = 0; }
  bestEl.textContent = String(best);

  function setScore(v) { score = v; scoreEl.textContent = String(score); }
  function setTime(v) { timeLeft = v; timeEl.textContent = String(timeLeft); }

  function arenaSize() {
    return { w: arena.clientWidth, h: arena.clientHeight };
  }

  function showFloat(text, x, y) {
    const el = document.createElement('span');
    el.className = 'float-score';
    el.textContent = text;
    el.style.left = x + 'px';
    el.style.top = y + 'px';
    arena.appendChild(el);
    setTimeout(() => el.remove(), 850);
  }

  function clearOrbs() {
    arena.querySelectorAll('.orb, .float-score').forEach((n) => n.remove());
  }

  function spawnOrb() {
    if (!running) return;
    const { w, h } = arenaSize();
    const size = Math.floor(34 + Math.random() * 34); // 34-68
    const pad = 10;
    const maxX = Math.max(pad, w - size - pad);
    const maxY = Math.max(pad, h - size - pad);
    const x = Math.floor(pad + Math.random() * (maxX - pad));
    const y = Math.floor(pad + Math.random() * (maxY - pad));

    const orb = document.createElement('button');
    orb.type = 'button';
    orb.className = 'orb';
    orb.setAttribute('aria-label', 'Catch orb');
    orb.style.width = size + 'px';
    orb.style.height = size + 'px';
    orb.style.left = x + 'px';
    orb.style.top = y + 'px';

    const points = size < 42 ? 3 : size < 56 ? 2 : 1;
    let caught = false;

    function catchOrb(e) {
      if (caught || !running) return;
      caught = true;
      e.preventDefault();
      streak += 1;
      const bonus = streak > 0 && streak % 5 === 0 ? 3 : 0;
      const gained = points + bonus;
      setScore(score + gained);
      const label = bonus ? `+${gained} streak!` : `+${gained}`;
      showFloat(label, x + size / 2, y + size / 2);
      hintEl.textContent = streak >= 5 ? `Nice! ${streak} orb streak — keep going.` : 'Tip: smaller orbs score more. Build a streak for bonus points.';
      orb.classList.add('pop');
      setTimeout(() => orb.remove(), 260);
    }

    orb.addEventListener('pointerdown', catchOrb);
    arena.appendChild(orb);

    const life = 900 + Math.random() * 800;
    setTimeout(() => {
      if (!orb.isConnected || caught) return;
      streak = 0;
      orb.classList.add('fade-out');
      setTimeout(() => orb.remove(), 260);
    }, life);
  }

  function scheduleSpawn() {
    if (!running) return;
    spawnOrb();
    // occasionally spawn an extra orb
    if (Math.random() > 0.55) setTimeout(() => { if (running) spawnOrb(); }, 120);
    const delay = Math.max(420, 780 - score * 4);
    spawnId = setTimeout(scheduleSpawn, delay);
  }

  function endGame() {
    running = false;
    clearTimeout(timerId);
    clearTimeout(spawnId);
    clearOrbs();
    const newBest = score > best;
    if (newBest) {
      best = score;
      try { localStorage.setItem(BEST_KEY, String(best)); } catch (e) {}
      bestEl.textContent = String(best);
    }
    titleEl.textContent = newBest ? 'New best score!' : 'Time\'s up!';
    subEl.textContent = `You scored ${score} point${score === 1 ? '' : 's'}. ${newBest ? 'That was sharp.' : 'Want to beat your best?'}`;
    startBtn.textContent = 'Play again';
    overlay.classList.remove('is-hidden');
    hintEl.textContent = newBest ? `New personal best: ${best}. Can you push it higher?` : `Your best is ${best}. Smaller orbs and streaks give more points.`;
  }

  function startGame() {
    running = true;
    streak = 0;
    setScore(0);
    setTime(30);
    clearOrbs();
    overlay.classList.add('is-hidden');
    hintEl.textContent = 'Go! Tap the orbs before they fade.';

    timerId = setInterval(() => {
      setTime(timeLeft - 1);
      if (timeLeft <= 0) endGame();
    }, 1000);
    scheduleSpawn();
  }

  startBtn.addEventListener('click', startGame);
})();

// ------------------------------
// Contact form feedback
// ------------------------------
(function () {
  const form = document.getElementById('contact-form');
  const submitBtn = document.getElementById('form-submit');
  const notice = document.getElementById('form-notice');
  if (!form || !notice) return;

  function showNotice(message) {
    notice.textContent = message;
    notice.hidden = false;
    notice.scrollIntoView({ behavior: prefersReduced ? 'auto' : 'smooth', block: 'center' });
  }

  // FormSubmit redirects back here after a successful submission
  if (window.location.hash === '#contact-sent') {
    showNotice('Thanks for reaching out! Your message has been sent — I’ll get back to you soon.');
    if (history.replaceState) {
      history.replaceState(null, '', window.location.pathname + window.location.search + '#contact');
    }
  }

  // Return visitors to the same domain they used (github.io or a custom domain)
  const nextInput = form.querySelector('input[name="_next"]');
  if (nextInput && window.location.hostname) {
    nextInput.value = window.location.origin + window.location.pathname + '#contact-sent';
  }

  form.addEventListener('submit', () => {
    if (submitBtn) submitBtn.classList.add('is-sending');
  });
})();
