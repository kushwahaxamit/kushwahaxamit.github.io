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
   1b. Cute cursor-following mascot + double-tap chat
------------------------------ */
(function () {
  const mascot = document.getElementById('mascot');
  const bubble = document.getElementById('mascot-bubble');
  const chat = document.getElementById('mascot-chat');
  const messagesEl = document.getElementById('chat-messages');
  const chatForm = document.getElementById('chat-form');
  const chatInput = document.getElementById('chat-input');
  const chatClose = document.getElementById('chat-close');
  const chatQuick = document.getElementById('chat-quick');
  const chatModeBtn = document.getElementById('chat-mode-btn');
  const chatKeyBtn = document.getElementById('chat-key-btn');
  const chatKeyPanel = document.getElementById('chat-key-panel');
  const aiStatus = document.getElementById('ai-status');
  const aiKeyState = document.getElementById('ai-key-state');
  const geminiKeyInput = document.getElementById('gemini-key');
  const geminiSave = document.getElementById('gemini-save');
  const geminiClear = document.getElementById('gemini-clear');
  if (!mascot || prefersReduced) return;

  const IDLE_MS = 2800;
  let x = window.innerWidth - 110;
  let y = window.innerHeight - 110;
  let tx = x, ty = y;
  let lastMove = performance.now();
  let sleeping = false;
  let jumpTimer = null;
  let bubbleTimer = null;
  let pointerX = x, pointerY = y;
  let chatOpen = false;
  let lastMascotTap = 0;
  let singleTapTimer = null;
  let replyQueue = [];
  let replyBusy = false;
  let mode = 'neutral';
  let apiKey = '';
  let chatHistory = [];
  const GEMINI_MODEL = 'gemini-2.5-flash';
  try {
    mode = localStorage.getItem('amit_mascot_mode') || 'neutral';
    apiKey = localStorage.getItem('amit_gemini_key') || '';
  } catch (e) {}
  if (!['flirt', 'roast', 'neutral'].includes(mode)) mode = 'neutral';

  const greetings = ['Hi! 🎀', 'Namaste! ✦', 'Vèërika here!', 'Let’s play!', 'I’m awake!', 'Hey there!'];
  const introByMode = {
    neutral: [
      'Arre! Tumne mujhe double-tap kiya 🙈 Main Vèërika 🎀 hoon!',
      'Main Vèërika 🎀 hoon — Amit ka chhota sa mascot dost ✦',
      'Upar apna vibe chuno (Ladki / Ladka / Neutral), ya seedha likh do — main usi hisaab se baat karungi!'
    ],
    flirt: [
      'Arre, aagaya ho tum... Vèërika 🎀 wait hi kar rahi thi 😊',
      'Aaj site par ek bahut hi charming visitor aayi hai ✨',
      'Bolo, kya baat karni hai? Main poori tareeq se sunungi 😉'
    ],
    roast: [
      'Oh ho, double-tap karke Vèërika 🎀 ko jagaya? Brave move 😏',
      'Chalo, main Amit ka official roast bot hoon — bach ke rehna 🔥',
      'Likho kuch, dekhte hain tumhari batting kaise karti hoon 🏏'
    ]
  };

  function place() { mascot.style.transform = `translate3d(${x}px, ${y}px, 0)`; }
  place();

  function say(text, ms) {
    if (!bubble) return;
    bubble.textContent = text;
    bubble.classList.add('is-shown');
    clearTimeout(bubbleTimer);
    bubbleTimer = setTimeout(() => bubble.classList.remove('is-shown'), ms || 1300);
  }

  function jump() {
    mascot.classList.remove('is-jumping');
    void mascot.offsetWidth;
    mascot.classList.add('is-jumping');
    clearTimeout(jumpTimer);
    jumpTimer = setTimeout(() => mascot.classList.remove('is-jumping'), 500);
  }

  function parkByChat() {
    tx = Math.max(4, window.innerWidth - 92);
    ty = Math.max(4, window.innerHeight - 100);
  }

  function wake(e, isMascotClick) {
    const hasPoint = e && Number.isFinite(e.clientX) && Number.isFinite(e.clientY) && (e.clientX || e.clientY);
    if (hasPoint) { pointerX = e.clientX; pointerY = e.clientY; }
    const wasSleeping = sleeping;
    if (sleeping) { sleeping = false; mascot.classList.remove('is-sleeping'); }
    lastMove = performance.now();
    if (hasPoint && !chatOpen) {
      tx = Math.max(4, Math.min(window.innerWidth - 68, pointerX + 36));
      ty = Math.max(4, Math.min(window.innerHeight - 68, pointerY + 26));
    }
    if (wasSleeping || isMascotClick) {
      jump();
      if (isMascotClick && !chatOpen) {
        say(greetings[Math.floor(Math.random() * greetings.length)], 1200);
      } else if (wasSleeping && !chatOpen) {
        say('I’m here!', 1200);
      }
    }
  }

  // ---- Chat helpers ----
  function scrollChat() {
    if (messagesEl) messagesEl.scrollTop = messagesEl.scrollHeight;
  }
  function addMessage(text, who) {
    if (!messagesEl) return;
    const el = document.createElement('div');
    el.className = 'chat-msg chat-msg--' + who;
    el.textContent = text;
    messagesEl.appendChild(el);
    scrollChat();
    if (who === 'buddy') jump();
  }
  function showTyping() {
    if (!messagesEl) return null;
    const t = document.createElement('div');
    t.className = 'chat-typing';
    t.innerHTML = '<i></i><i></i><i></i>';
    messagesEl.appendChild(t);
    scrollChat();
    return t;
  }
  function queueReply(text) {
    replyQueue.push(text);
    if (!replyBusy) processQueue();
  }
  function processQueue() {
    if (!replyQueue.length) { replyBusy = false; return; }
    replyBusy = true;
    const text = replyQueue.shift();
    const typing = showTyping();
    const delay = 420 + Math.min(700, text.length * 12);
    setTimeout(() => {
      if (typing) typing.remove();
      addMessage(text, 'buddy');
      setTimeout(processQueue, 260);
    }, delay);
  }
  const replies = {
    neutral: [
      [/(hi|hello|hey|namaste|namaskar|hii)/, 'Namaste! ☺️ Kya haal hain? Main Vèërika 🎀 hoon, Amit ki mini-buddy!'],
      [/(game|khel|play|orb)/, 'Playground me “Orb Catch” hai — jaa kar khelo! Main tumhara score bhi dekhta hoon 👀'],
      [/(poem|shayari|poetry|write|kavita|love|dil)/, 'Amit Hindi/Hinglish shayari likhte hain... dil ki baat lafzon me ✨'],
      [/(gamer|gaming|pro)/, 'Pro Gamer mode ON 🎮 sharp reflexes aur calm mind — that’s the vibe!'],
      [/(contact|email|mail|message bhej|milk|baat karni)/, 'Contact section ka form bhar do, seedha Amit ke inbox me aa jayega 💌'],
      [/(kaun|who|name|tum kya|tu kya)/, 'Main Vèërika 🎀 hoon, Amit ki mascot dost! Double-tap par baat karne lagti hoon 😄'],
      [/(amit|sir|bhaiya)/, 'Amit writer, builder, pharmacy student aur pro gamer hain — sab ek hi jagah ✦'],
      [/(thanks|thank|shukriya|dhanyavaad)/, 'Koi baat nahi! Phir kabhi baat karna ✦']
    ],
    flirt: [
      [/(hi|hello|hey|namaste|namaskar|hii)/, 'Arre namaste... aap aayi to site bhi thoda sa roshni se bhar gaya ✨😊'],
      [/(game|khel|play|orb)/, 'Orb Catch khelo na mere saath — main tumhara score se zyada tumhari smile dekhungi 😉'],
      [/(poem|shayari|poetry|write|kavita|love|dil)/, 'Ek line tumhare liye: “Tum aaye to waqt bhi thoda ruk gaya...” ✨💌'],
      [/(gamer|gaming|pro)/, 'Main pro gamer hoon... par tumhare saamne mera focus thoda jitter ho jata hai 🎮😄'],
      [/(contact|email|mail|message bhej|milk|baat karni)/, 'Form bhar do, ya seedha yahin mere dil me likh do 💌'],
      [/(kaun|who|name|tum kya|tu kya)/, 'Main Vèërika 🎀 hoon — Amit ki mascot aur ab tumhari personal cheerleader 😊✦'],
      [/(amit|sir|bhaiya)/, 'Amit likhta, banata aur khelta hai... aur ab tumhari baat sun raha hai ✨'],
      [/(thanks|thank|shukriya|dhanyavaad)/, 'Shukriya? Aapki baat karne ka mauka milna hi kaafi hai 😊']
    ],
    roast: [
      [/(hi|hello|hey|namaste|namaskar|hii)/, 'Arre "hi" bhi itni der se? Chalo, main bura nahi maanta 😏🔥'],
      [/(game|khel|play|orb)/, 'Orb Catch me tumhara score dekh ke lagta hai reflexes Wi-Fi pe atak gaye 📡🏏'],
      [/(poem|shayari|poetry|write|kavita|love|dil)/, 'Shayari likhna easy hai, maine jaise roast karna mushkil — chalo, koshish kar lo ✍️🔥'],
      [/(gamer|gaming|pro)/, '"Pro gamer"? Bhai pehle keyboard se dosti kar lo, lobby me gira mat dena 🎮😏'],
      [/(contact|email|mail|message bhej|milk|baat karni)/, 'Form bharoge to Amit ko message jayega... aur main tumhari spelling ka audit karunga 📝'],
      [/(kaun|who|name|tum kya|tu kya)/, 'Tum kaun ho? Ek insaan jo mascot se baat kar raha hai — already legend 😎'],
      [/(amit|sir|bhaiya)/, 'Amit toh theek hai, asli issue tumhari typing speed hai ⌨️🔥'],
      [/(thanks|thank|shukriya|dhanyavaad)/, 'Shukriya? Pehli baar kisi ne roast sun kar thanks bola 😂']
    ]
  };
  const defaultsByMode = {
    neutral: ['Hmm, interesting! Aur batao? ✦', 'Main sun rahi hoon 👂', 'Amit se milna hai? Neeche form bhar do 💌', 'Is site me ek chhota sa game bhi chhupa hai 🎮', 'Acha! Mujhe aur kuch puchho 😊'],
    flirt: ['Aap baat karte rahiye, main yahin hoon ✨', 'Itni pyari baat... dobara boliye na 😊', 'Aaj ka best visitor award tumhe mil gaya 🏆💚', 'Aur kuch? Main poori tareeq se sunungi 😉'],
    roast: ['Bas itna? Mera roast meter abhi green hai 😏', 'Yeh baat thi ya warm-up? 🔥', 'Tumhari confidence 100%, execution... alag subject 😂', 'Chalo, agla attempt thoda sharp rakho 🏏']
  };
  const modeChangeLines = {
    flirt: 'Vibe set: Ladki ✨ Ab thoda sa charm, thoda sa masti — bolo, kya sunna hai? 😉',
    roast: 'Vibe set: Ladka 🔥 Roast mode ON — jo bhi likhoge, main thoda tez jawab dungi 😏',
    neutral: 'Vibe set: Neutral 😊 Friendly mode ON — free me baat karo!'
  };
  const modeIcons = { flirt: '💚', roast: '🔥', neutral: '⚙' };

  function updateModeUI() {
    if (chatModeBtn) {
      chatModeBtn.textContent = modeIcons[mode] || '⚙';
      chatModeBtn.title = 'Vibe: ' + mode + ' (change)';
      chatModeBtn.setAttribute('aria-label', 'Change chat vibe, currently ' + mode);
    }
    if (chatQuick) {
      chatQuick.querySelectorAll('button[data-mode]').forEach((b) => {
        b.classList.toggle('is-active', b.dataset.mode === mode);
      });
    }
  }
  function updateAIUI() {
    const on = Boolean(apiKey);
    if (aiStatus) {
      aiStatus.textContent = on ? 'Gemini AI' : 'offline';
      aiStatus.classList.toggle('is-ai', on);
    }
    if (aiKeyState) {
      aiKeyState.textContent = on ? 'Connected ✦' : 'Not connected';
      aiKeyState.classList.toggle('is-on', on);
    }
    if (geminiKeyInput && document.activeElement !== geminiKeyInput) {
      geminiKeyInput.value = on ? apiKey : '';
    }
  }
  function setMode(next, announce) {
    if (!['flirt', 'roast', 'neutral'].includes(next)) return;
    mode = next;
    try { localStorage.setItem('amit_mascot_mode', mode); } catch (e) {}
    updateModeUI();
    if (chatQuick) chatQuick.hidden = true;
    if (announce) queueReply(modeChangeLines[mode]);
  }
  function systemPrompt() {
    const base = 'You are Vèërika 🎀, the cute, witty, slightly sassy mascot of Amit Kushwaha\'s portfolio website. Amit is a writer, Hindi/Hinglish poet, pharmacy student, browser mini-game builder and a pro gamer. ' +
      'Always reply in natural Hinglish (Hindi in Latin script mixed with casual English), 1 to 3 short sentences, playful with light emojis. Never say you are an AI or a language model. Never invent contact details, links, or facts about Amit. Keep everything wholesome, friendly and safe.';
    const styles = {
      flirt: 'VIBE: The visitor chose Ladki / Flirt mode. Be charming, complimentary, cute and flirty, but respectful and clean — no explicit content.',
      roast: 'VIBE: The visitor chose Ladka / Roast mode. Playfully tease and roast them (typing speed, reflexes, overconfidence) like a witty friend. Never mean, abusive or hateful.',
      neutral: 'VIBE: Neutral friendly mode. Warm, helpful, curious and fun. Mention Amit\'s writing, the Orb Catch game, or the contact form when relevant.'
    };
    return base + ' ' + (styles[mode] || styles.neutral);
  }
  async function askGemini(text) {
    if (!apiKey) return null;
    chatHistory.push({ role: 'user', parts: [{ text: text }] });
    if (chatHistory.length > 12) chatHistory = chatHistory.slice(-12);
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 12000);
    try {
      const res = await fetch('https://generativelanguage.googleapis.com/v1beta/models/' + GEMINI_MODEL + ':generateContent', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: systemPrompt() }] },
          contents: chatHistory,
          generationConfig: { temperature: 0.9, maxOutputTokens: 180 }
        }),
        signal: controller.signal
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        if (res.status === 400 || res.status === 401 || res.status === 403) {
          apiKey = '';
          try { localStorage.removeItem('amit_gemini_key'); } catch (e) {}
          updateAIUI();
        }
        throw new Error(data.error?.message || 'HTTP ' + res.status);
      }
      const reply = (data.candidates?.[0]?.content?.parts || []).map((p) => p.text || '').join('').trim();
      if (!reply) throw new Error('Empty reply');
      chatHistory.push({ role: 'model', parts: [{ text: reply }] });
      return reply.slice(0, 600);
    } catch (err) {
      chatHistory = [];
      return null;
    } finally {
      clearTimeout(timeout);
    }
  }
  updateModeUI();
  updateAIUI();

  function replyFor(message) {
    const m = message.toLowerCase();
    if (/\b(ladki|girl|flirt)\b/.test(m)) { setMode('flirt', false); return modeChangeLines.flirt; }
    if (/\b(ladka|boy|roast)\b/.test(m)) { setMode('roast', false); return modeChangeLines.roast; }
    if (/\b(neutral|friendly)\b/.test(m)) { setMode('neutral', false); return modeChangeLines.neutral; }
    const rules = replies[mode] || replies.neutral;
    for (const [pattern, answer] of rules) if (pattern.test(m)) return answer;
    const defaults = defaultsByMode[mode] || defaultsByMode.neutral;
    return defaults[Math.floor(Math.random() * defaults.length)];
  }

  function openChat() {
    if (!chat) return;
    chatOpen = true;
    if (bubble) bubble.classList.remove('is-shown');
    chat.hidden = false;
    parkByChat();
    wake(null, false);
    if (messagesEl && !messagesEl.children.length) {
      (introByMode[mode] || introByMode.neutral).forEach((line) => queueReply(line));
    } else {
      queueReply('Haan Vèërika 🎀 jag gayi! Kya baat karni hai? 😊');
    }
    if (chatQuick) chatQuick.hidden = (mode !== 'neutral');
    if (chatInput) setTimeout(() => chatInput.focus(), 260);
  }
  function closeChat() {
    if (!chat) return;
    chatOpen = false;
    chat.hidden = true;
    replyQueue = [];
    if (chatInput) chatInput.blur();
  }

  if (chatModeBtn && chatQuick) {
    chatModeBtn.addEventListener('click', () => { chatQuick.hidden = !chatQuick.hidden; });
    chatQuick.querySelectorAll('button[data-mode]').forEach((btn) => {
      btn.addEventListener('click', () => setMode(btn.dataset.mode, true));
    });
  }
  if (chatKeyBtn && chatKeyPanel) {
    chatKeyBtn.addEventListener('click', () => {
      chatKeyPanel.hidden = !chatKeyPanel.hidden;
      if (!chatKeyPanel.hidden && geminiKeyInput) geminiKeyInput.focus();
    });
  }
  if (geminiSave) {
    geminiSave.addEventListener('click', () => {
      const val = (geminiKeyInput && geminiKeyInput.value || '').trim();
      if (!val) { addMessage('Pehle Gemini API key paste karo 🔑', 'buddy'); return; }
      apiKey = val;
      try { localStorage.setItem('amit_gemini_key', val); } catch (e) {}
      chatHistory = [];
      updateAIUI();
      if (chatKeyPanel) chatKeyPanel.hidden = true;
      queueReply('Gemini AI connect ho gaya! Ab Vèërika 🎀 aur sharp baat karungi ✨');
    });
  }
  if (geminiClear) {
    geminiClear.addEventListener('click', () => {
      apiKey = '';
      chatHistory = [];
      try { localStorage.removeItem('amit_gemini_key'); } catch (e) {}
      updateAIUI();
      if (geminiKeyInput) geminiKeyInput.value = '';
      queueReply('Gemini key hata diya — ab offline mode me baat karungi 😊');
    });
  }
  if (chatClose) chatClose.addEventListener('click', closeChat);
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && chatOpen) closeChat();
  });
  if (chatForm && chatInput) {
    chatForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const text = chatInput.value.trim();
      if (!text) return;
      chatInput.value = '';
      addMessage(text, 'you');
      lastMove = performance.now();

      const lower = text.toLowerCase();
      if (/\b(ladki|girl|flirt)\b/.test(lower)) setMode('flirt', false);
      else if (/\b(ladka|boy|roast)\b/.test(lower)) setMode('roast', false);
      else if (/\b(neutral|friendly)\b/.test(lower)) setMode('neutral', false);

      if (apiKey) {
        const typing = showTyping();
        const reply = await askGemini(text);
        if (typing) typing.remove();
        if (reply) addMessage(reply, 'buddy');
        else queueReply('Oops, Gemini se connect nahi ho paya 😅 Chalo, main khud baat karti hoon!');
      } else {
        queueReply(replyFor(text));
      }
    });
  }

  // Mouse movement follows continuously; on touch, only taps move it
  document.addEventListener('pointermove', (e) => {
    if (e.pointerType === 'touch' || chatOpen) return;
    if (document.getElementById('preloader')) return;
    wake(e, false);
  }, { passive: true });

  ['pointerdown', 'touchstart'].forEach((evt) => {
    window.addEventListener(evt, (e) => {
      if (document.getElementById('preloader')) return;
      if (e.target.closest('.mascot-chat')) return;
      wake(e, false);
    }, { passive: true });
  });

  ['keydown', 'scroll'].forEach((evt) => {
    window.addEventListener(evt, () => {
      if (document.getElementById('preloader') || chatOpen) return;
      wake(null, false);
    }, { passive: true });
  });

  // Single tap = jump & greet; Double tap = open chat
  const body = mascot.querySelector('.mascot-bob');
  if (body) {
    body.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
      const now = performance.now();
      if (now - lastMascotTap < 340) {
        clearTimeout(singleTapTimer);
        lastMascotTap = 0;
        if (chatOpen) closeChat();
        else openChat();
      } else {
        lastMascotTap = now;
        const evt = { clientX: e.clientX, clientY: e.clientY };
        singleTapTimer = setTimeout(() => wake(evt, true), 340);
      }
    });
  }

  // Idle loop: sleep when still, smoothly chase cursor when awake
  function loop(now) {
    if (document.getElementById('preloader')) { requestAnimationFrame(loop); return; }
    if (chatOpen) lastMove = now;
    if (!sleeping && now - lastMove > IDLE_MS) {
      sleeping = true;
      mascot.classList.add('is-sleeping');
    }
    if (!sleeping) {
      x += (tx - x) * 0.11;
      y += (ty - y) * 0.11;
      place();
      const pupils = mascot.querySelectorAll('.mascot-pupil');
      const dx = Math.max(-2.2, Math.min(2.2, (pointerX - (x + 33)) * 0.03));
      const dy = Math.max(-2, Math.min(2, (pointerY - (y + 33)) * 0.03));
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
