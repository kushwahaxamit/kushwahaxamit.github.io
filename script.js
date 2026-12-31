/* =====================================================
   AMIT KUSHAHA — Portfolio interactions
===================================================== */
const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const canHover = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

/* ------------------------------
/* ------------------------------
   1. Black-screen car preloader (only while loading)
------------------------------ */
(function () {
  const preloader = document.getElementById('preloader');
  if (!preloader) {
    document.body.classList.remove('is-loading');
    document.body.classList.add('is-loaded');
    return;
  }

  let finished = false;
  let pageLoaded = document.readyState === 'complete';
  window.addEventListener('load', () => { pageLoaded = true; });

  function finish() {
    if (finished) return;
    finished = true;
    document.body.classList.remove('is-loading');
    document.body.classList.add('is-loaded');

    if (prefersReduced) {
      preloader.classList.add('is-done');
      preloader.remove();
      return;
    }
    // Car zooms away, black halves slide up/down and vanish immediately
    preloader.classList.add('is-launching');
    setTimeout(() => preloader.classList.add('is-splitting'), 220);
    setTimeout(() => {
      preloader.classList.add('is-done');
      preloader.remove();
    }, 720);
  }

  const started = performance.now();
  const minShow = prefersReduced ? 0 : 650;
  function tick(now) {
    if (finished) return;
    if (pageLoaded && now - started >= minShow) { finish(); return; }
    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
  setTimeout(finish, 1600);
})();

/* ------------------------------
/* ------------------------------
   1b. Vèërika 🎀 cursor-following mascot
------------------------------ */
(function () {
  const mascot = document.getElementById('mascot');
  const bob = document.getElementById('mascot-bob');
  const popup = document.getElementById('mascot-popup');
  if (!mascot || !bob) return;

  const IDLE_MS = 2800;
  let x = window.innerWidth - 110;
  let y = window.innerHeight - 110;
  let tx = x, ty = y;
  let pointerX = x, pointerY = y;
  let lastMove = performance.now();
  let sleeping = false;
  let jumpTimer = null;
  let popupTimer = null;

  function place() { mascot.style.transform = `translate3d(${x}px, ${y}px, 0)`; }
  place();

  function showPopup(ms) {
    if (!popup) return;
    popup.classList.add('is-shown');
    clearTimeout(popupTimer);
    popupTimer = setTimeout(() => popup.classList.remove('is-shown'), ms || 2400);
  }

  function jump() {
    if (prefersReduced) return;
    mascot.classList.remove('is-jumping');
    void mascot.offsetWidth;
    mascot.classList.add('is-jumping');
    clearTimeout(jumpTimer);
    jumpTimer = setTimeout(() => mascot.classList.remove('is-jumping'), 500);
  }

  function wake(e) {
    const hasPoint = e && Number.isFinite(e.clientX) && Number.isFinite(e.clientY) && (e.clientX || e.clientY);
    if (hasPoint) { pointerX = e.clientX; pointerY = e.clientY; }
    const wasSleeping = sleeping;
    if (sleeping) {
      sleeping = false;
      mascot.classList.remove('is-sleeping');
    }
    lastMove = performance.now();
    if (hasPoint) {
      const size = mascot.offsetWidth || 60;
      // Sit right on the cursor, centered
      tx = Math.max(0, Math.min(window.innerWidth - size, pointerX - size / 2));
      ty = Math.max(0, Math.min(window.innerHeight - size, pointerY - size / 2));
    }
    if (wasSleeping) jump();
  }

  // Show "Vèërika 🎀" once when the site has fully loaded (preloader gone)
  function greetOnLoad() {
    if (document.getElementById('preloader')) {
      setTimeout(greetOnLoad, 120);
      return;
    }
    setTimeout(() => showPopup(3000), 350);
  }
  greetOnLoad();

  // Mouse follows continuously; on touch, taps move it
  document.addEventListener('pointermove', (e) => {
    if (e.pointerType === 'touch') return;
    if (document.getElementById('preloader')) return;
    wake(e);
  }, { passive: true });

  ['pointerdown', 'touchstart'].forEach((evt) => {
    window.addEventListener(evt, (e) => {
      if (document.getElementById('preloader')) return;
      const size = mascot.offsetWidth || 60;
      const nearMascot = Math.hypot(e.clientX - (x + size / 2), e.clientY - (y + size / 2)) < size * 0.7;
      wake(e);
      if (nearMascot) {
        jump();
        showPopup(2400);
      }
    }, { passive: true });
  });

  ['scroll', 'keydown'].forEach((evt) => {
    window.addEventListener(evt, () => {
      if (document.getElementById('preloader')) return;
      wake(null);
    }, { passive: true });
  });

  // Idle loop: sleep when still, follow cursor closely when awake
  function loop(now) {
    if (document.getElementById('preloader')) { requestAnimationFrame(loop); return; }
    if (!sleeping && now - lastMove > IDLE_MS) {
      sleeping = true;
      mascot.classList.add('is-sleeping');
    }
    if (!sleeping) {
      x += (tx - x) * 0.24;
      y += (ty - y) * 0.24;
      place();
      const pupils = mascot.querySelectorAll('.mascot-pupil');
      const dx = Math.max(-2.2, Math.min(2.2, (pointerX - (x + 30)) * 0.03));
      const dy = Math.max(-2, Math.min(2, (pointerY - (y + 30)) * 0.03));
      pupils.forEach((p) => { p.style.transform = `translate(${dx}px, ${dy}px)`; });
    }
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
})();

/* ------------------------------
   2. Theme toggle
------------------------------ */
(function () {
  const btn = document.getElementById('theme-toggle');
  if (!btn) return;
  btn.addEventListener('click', () => {
    const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
    const next = isDark ? 'light' : 'dark';
    if (next === 'dark') document.documentElement.setAttribute('data-theme', 'dark');
    else document.documentElement.removeAttribute('data-theme');
    try { localStorage.setItem('amit_theme', next); } catch (e) {}
    btn.setAttribute('aria-label', next === 'dark' ? 'Switch to light mode' : 'Switch to dark mode');
  });
})();

/* ------------------------------
   3. Navigation, progress & back to top
------------------------------ */
const toggle = document.querySelector('.nav-toggle');
const navLinks = document.querySelector('.nav-links');

if (toggle && navLinks) {
  toggle.addEventListener('click', () => {
    const isOpen = navLinks.classList.toggle('is-open');
    toggle.setAttribute('aria-expanded', String(isOpen));
    toggle.setAttribute('aria-label', isOpen ? 'Close menu' : 'Open menu');
  });
  navLinks.querySelectorAll('a').forEach((link) => {
    link.addEventListener('click', () => {
      navLinks.classList.remove('is-open');
      toggle.setAttribute('aria-expanded', 'false');
      toggle.setAttribute('aria-label', 'Open menu');
    });
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && navLinks.classList.contains('is-open')) {
      navLinks.classList.remove('is-open');
      toggle.setAttribute('aria-expanded', 'false');
      toggle.setAttribute('aria-label', 'Open menu');
      toggle.focus();
    }
  });
  let resizeTimer;
  window.addEventListener('resize', () => {
    window.clearTimeout(resizeTimer);
    resizeTimer = window.setTimeout(() => {
      if (window.innerWidth > 760) {
        navLinks.classList.remove('is-open');
        toggle.setAttribute('aria-expanded', 'false');
        toggle.setAttribute('aria-label', 'Open menu');
      }
    }, 100);
  });
}

(function () {
  const header = document.getElementById('site-header');
  const progressBar = document.getElementById('scroll-progress-bar');
  const backTop = document.getElementById('back-to-top');

  let ticking = false;
  function onScroll() {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => {
      const y = window.scrollY || window.pageYOffset;
      const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      if (progressBar) progressBar.style.width = Math.min(100, (y / max) * 100) + '%';
      if (header) header.classList.toggle('is-scrolled', y > 12);
      if (backTop) backTop.classList.toggle('is-visible', y > 520);
      ticking = false;
    });
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();
  if (backTop) {
    backTop.addEventListener('click', () => {
      window.scrollTo({ top: 0, behavior: prefersReduced ? 'auto' : 'smooth' });
    });
  }
})();

/* ------------------------------
   4. Reveal animations & counters
------------------------------ */
const yearEl = document.getElementById('year');
if (yearEl) yearEl.textContent = new Date().getFullYear();

const revealItems = document.querySelectorAll('.reveal');
if (prefersReduced || !('IntersectionObserver' in window)) {
  revealItems.forEach((el) => el.classList.add('is-visible'));
} else {
  // Hero reveals wait until preloader finishes
  const revealObserver = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        const el = entry.target;
        if (el.closest('.hero') && document.body.classList.contains('is-loading')) return;
        el.classList.add('is-visible');
        revealObserver.unobserve(el);
      }
    });
  }, { threshold: 0.1, rootMargin: '0px 0px -35px 0px' });
  revealItems.forEach((el) => revealObserver.observe(el));

  // When loader finishes, reveal any hero elements already in view
  window.addEventListener('load', () => {
    setTimeout(() => {
      document.querySelectorAll('.hero .reveal').forEach((el) => el.classList.add('is-visible'));
    }, 700);
  });
  setTimeout(() => {
    document.querySelectorAll('.hero .reveal').forEach((el) => el.classList.add('is-visible'));
  }, 2200);
}

(function () {
  const counters = document.querySelectorAll('[data-count]');
  let done = false;
  function run() {
    if (done) return;
    done = true;
    counters.forEach((el) => {
      const target = parseInt(el.getAttribute('data-count'), 10) || 0;
      if (prefersReduced) { el.textContent = String(target); return; }
      const start = performance.now();
      const duration = 1000;
      function step(now) {
        const p = Math.min((now - start) / duration, 1);
        const eased = 1 - Math.pow(1 - p, 3);
        el.textContent = String(Math.round(eased * target));
        if (p < 1) requestAnimationFrame(step);
      }
      requestAnimationFrame(step);
    });
  }
  const block = document.querySelector('.hero-stats');
  if (block) {
    if (prefersReduced || !('IntersectionObserver' in window)) run();
    else {
      const obs = new IntersectionObserver((entries) => {
        if (entries.some((e) => e.isIntersecting)) { run(); obs.disconnect(); }
      }, { threshold: 0.35 });
      obs.observe(block);
    }
  }
})();

/* ------------------------------
   5. Pointer effects: glow, tilt, magnetic, sparks
------------------------------ */
if (canHover && !prefersReduced) {
  document.body.classList.add('has-pointer');

  const glow = document.getElementById('cursor-glow');
  if (glow) {
    let gx = 0, gy = 0, cx = 0, cy = 0, active = false;
    document.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse') return;
      gx = e.clientX; gy = e.clientY;
      if (!active) { active = true; cx = gx; cy = gy; }
    }, { passive: true });
    function follow() {
      cx += (gx - cx) * 0.12;
      cy += (gy - cy) * 0.12;
      glow.style.transform = `translate(${cx - 170}px, ${cy - 170}px)`;
      requestAnimationFrame(follow);
    }
    requestAnimationFrame(follow);
  }

  // Magnetic buttons
  document.querySelectorAll('.magnetic').forEach((el) => {
    el.addEventListener('pointermove', (e) => {
      const r = el.getBoundingClientRect();
      const x = (e.clientX - r.left - r.width / 2) * 0.18;
      const y = (e.clientY - r.top - r.height / 2) * 0.24;
      el.style.transform = `translate(${x}px, ${y - 2}px)`;
    });
    el.addEventListener('pointerleave', () => { el.style.transform = ''; });
  });

  // 3D tilt + spotlight on project cards & portrait
  document.querySelectorAll('[data-tilt]').forEach((card) => {
    card.addEventListener('pointermove', (e) => {
      const r = card.getBoundingClientRect();
      const px = (e.clientX - r.left) / r.width;
      const py = (e.clientY - r.top) / r.height;
      card.style.transform = `perspective(900px) rotateX(${(0.5 - py) * 5}deg) rotateY(${(px - 0.5) * 6}deg) translateY(-3px)`;
      card.style.setProperty('--mx', (px * 100) + '%');
      card.style.setProperty('--my', (py * 100) + '%');
    });
    card.addEventListener('pointerleave', () => { card.style.transform = ''; });
  });

  const portrait = document.getElementById('portrait-tilt');
  if (portrait) {
    portrait.addEventListener('pointermove', (e) => {
      const r = portrait.getBoundingClientRect();
      const px = (e.clientX - r.left) / r.width;
      const py = (e.clientY - r.top) / r.height;
      portrait.style.transform = `perspective(800px) rotateX(${(0.5 - py) * 8}deg) rotateY(${(px - 0.5) * 10}deg)`;
      portrait.style.setProperty('--gx', (px * 100) + '%');
      portrait.style.setProperty('--gy', (py * 100) + '%');
    });
    portrait.addEventListener('pointerleave', () => { portrait.style.transform = ''; });
  }
}

// Click spark bursts (pointer devices & taps)
if (!prefersReduced) {
  document.addEventListener('pointerdown', (e) => {
    if (e.target.closest('.preloader, .game-arena')) return;
    const colors = ['#C8FF4D', '#35E0FF', '#2F5D50'];
    for (let i = 0; i < 6; i++) {
      const angle = (Math.PI * 2 * i) / 6 + Math.random() * 0.5;
      const dist = 22 + Math.random() * 26;
      const s = document.createElement('span');
      s.className = 'click-spark';
      s.style.left = e.clientX + 'px';
      s.style.top = e.clientY + 'px';
      s.style.background = colors[i % colors.length];
      s.style.setProperty('--sx', Math.cos(angle) * dist + 'px');
      s.style.setProperty('--sy', Math.sin(angle) * dist + 'px');
      document.body.appendChild(s);
      setTimeout(() => s.remove(), 600);
    }
  });
}

// Interactive skill chips
document.querySelectorAll('.spark-chip').forEach((chip) => {
  chip.addEventListener('click', () => {
    chip.classList.remove('is-sparked');
    void chip.offsetWidth;
    chip.classList.add('is-sparked');
    setTimeout(() => chip.classList.remove('is-sparked'), 650);
  });
});

/* ------------------------------
   6. Orb Catch mini-game
------------------------------ */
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

  let score = 0, timeLeft = 30, running = false;
  let timerId = null, spawnId = null, streak = 0, best = 0;
  const BEST_KEY = 'amit_orb_best';
  try { best = parseInt(localStorage.getItem(BEST_KEY) || '0', 10) || 0; } catch (e) { best = 0; }
  bestEl.textContent = String(best);

  function setScore(v) { score = v; scoreEl.textContent = String(score); }
  function setTime(v) { timeLeft = v; timeEl.textContent = String(timeLeft); }
  function clearOrbs() { arena.querySelectorAll('.orb, .float-score, .burst-particle').forEach((n) => n.remove()); }

  function burst(x, y) {
    for (let i = 0; i < 7; i++) {
      const a = (Math.PI * 2 * i) / 7 + Math.random() * 0.4;
      const d = 24 + Math.random() * 34;
      const p = document.createElement('span');
      p.className = 'burst-particle';
      p.style.left = x + 'px';
      p.style.top = y + 'px';
      p.style.setProperty('--bx', Math.cos(a) * d + 'px');
      p.style.setProperty('--by', Math.sin(a) * d + 'px');
      arena.appendChild(p);
      setTimeout(() => p.remove(), 520);
    }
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

  function spawnOrb() {
    if (!running) return;
    const w = arena.clientWidth, h = arena.clientHeight;
    const size = Math.floor(32 + Math.random() * 36);
    const pad = 10;
    const x = Math.floor(pad + Math.random() * Math.max(1, w - size - pad * 2));
    const y = Math.floor(pad + Math.random() * Math.max(1, h - size - pad * 2));

    const orb = document.createElement('button');
    orb.type = 'button';
    orb.className = 'orb';
    orb.setAttribute('aria-label', 'Catch orb');
    orb.style.width = size + 'px';
    orb.style.height = size + 'px';
    orb.style.left = x + 'px';
    orb.style.top = y + 'px';

    const points = size < 40 ? 3 : size < 54 ? 2 : 1;
    let caught = false;

    function catchOrb(e) {
      if (caught || !running) return;
      caught = true;
      e.preventDefault();
      streak += 1;
      const bonus = streak % 5 === 0 ? 3 : 0;
      const gained = points + bonus;
      setScore(score + gained);
      showFloat(bonus ? `+${gained} streak!` : `+${gained}`, x + size / 2, y + size / 2);
      burst(x + size / 2, y + size / 2);
      hintEl.textContent = streak >= 5
        ? `Nice! ${streak} orb streak — keep going.`
        : 'Tip: smaller orbs score more. Build a streak for bonus points.';
      orb.classList.add('pop');
      setTimeout(() => orb.remove(), 290);
    }

    orb.addEventListener('pointerdown', catchOrb);
    arena.appendChild(orb);

    const life = 850 + Math.random() * 800;
    setTimeout(() => {
      if (!orb.isConnected || caught) return;
      streak = 0;
      orb.classList.add('fade-out');
      setTimeout(() => orb.remove(), 290);
    }, life);
  }

  function scheduleSpawn() {
    if (!running) return;
    spawnOrb();
    if (Math.random() > 0.55) setTimeout(() => { if (running) spawnOrb(); }, 120);
    const delay = Math.max(400, 760 - score * 4);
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
    titleEl.textContent = newBest ? 'New best score!' : 'Time’s up!';
    subEl.textContent = `You scored ${score} point${score === 1 ? '' : 's'}. ${newBest ? 'That was sharp.' : 'Want to beat your best?'}`;
    startBtn.querySelector('span').textContent = 'Play again';
    overlay.classList.remove('is-hidden');
    hintEl.textContent = newBest
      ? `New personal best: ${best}. Can you push it higher?`
      : `Your best is ${best}. Smaller orbs and streaks give more points.`;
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

/* ------------------------------
   7. Contact form feedback
------------------------------ */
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

  if (window.location.hash === '#contact-sent') {
    showNotice('Thanks for reaching out! Your message has been sent — I’ll get back to you soon.');
    if (history.replaceState) {
      history.replaceState(null, '', window.location.pathname + window.location.search + '#contact');
    }
  }

  const nextInput = form.querySelector('input[name="_next"]');
  if (nextInput && window.location.hostname) {
    nextInput.value = window.location.origin + window.location.pathname + '#contact-sent';
  }

  form.addEventListener('submit', () => {
    if (submitBtn) submitBtn.classList.add('is-sending');
  });
})();
