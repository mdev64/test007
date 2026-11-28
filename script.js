(() => {
  'use strict';

  /* =========================================================
     CONFIG — change these for your treasure hunt
     ========================================================= */
  const DOOR_CODE = '540604';          // keypad code for the door

  // Written on the sticky note pinned next to the keypad (its answer is DOOR_CODE)
  const KEYPAD_RIDDLE =
    'A little height, no hair to hide,\n' +
    'A heart of gold I cannot deny.\n' +
    'I track the pathogens, both near and far,\n' +
    'And flounder has stolen my heart by far.\n' +
    'MMGL is where I spend my days,\n' +
    'A seasoned legend in my own little ways!\n' +
    'Now solve the mystery in clever ways:\n' +
    '\n' +
    'What is the date of my birth?';

  // The wall clock: what the hint SAYS it stopped at vs. where the hands actually point
  const CLOCK_SAYS = '3:41';
  const CLOCK_SHOWS = { h: 3, m: 41 };

  const RIDDLE = {                     // the note hidden in the bookshelf
    title: 'To whoever finds this…',
    text:
      'I am a number with three digits.\n' +
      'My middle digit is 5 more than my last.\n' +
      'My first digit is 8 less than my middle.\n' +
      'Roll me onto the briefcase.',
    sign: '~ S. Clause',
  };

  const BRIEFCASE_CODE = '194';        // answer to the riddle (digits only)
  const SECRET_SYMBOL = '☂☂☂';           // revealed by scratching the ticket

  // Crumpled page in the waste basket: hints that someone left a note
  const DIARY =
    'Day 4.\n' +
    'The door locked behind me again.\n' +
    'I couldn’t risk them finding my notes, ' +
    'so I tucked the most important one ' +
    'between pages nobody reads anymore…';

  // The books on the shelf. w = width, h = height (% of the shelf row),
  // note: true = the book the riddle is hidden in.
  const SHELF = [
    [{ deco: 'hourglass' },
     { title: 'Reindeer Anatomy', by: 'Dr. R. Rednose', c: '#c0392b', w: 10, h: 84,
       text: 'Chapter 3: The Glowing Nose.\nNobody knows why it glows. We have tried asking. He just blinks.' },
     { title: 'Chimney Physics', by: 'Prof. Soot', c: '#2f8f83', w: 9, h: 76,
       text: 'How does a grown man fit down a 20 cm chimney?\n\n(The rest of this page has been eaten by moths.)' },
     { title: 'Advanced Tinsel', by: 'Glitterbeard', c: '#e2a72e', w: 9.5, h: 70, lean: 12,
       text: 'Lesson 1: There is no such thing as too much tinsel.\nLesson 2: See lesson 1.' }],
    [{ deco: 'cactus' },
     { title: 'Elf Payroll 1987', by: 'Accounts Dept.', c: '#5b4bb7', w: 10, h: 78,
       text: 'Jingle — 3 candy canes\nSparkle — 2 candy canes\nTwinkle — 1 sock (lost)\n\nPaid in full. Mostly.' },
     { title: 'Lab Safety Guide', by: 'The Management', c: '#4fae5c', w: 11, h: 88, note: true,
       text: 'Rule 1: Goggles ON.\nRule 2: Never lick the beakers.\nRule 3: Do NOT feed the snowmen after midnight.' },
     { title: 'Snow Chemistry', by: 'F. Rost', c: '#3d7dd8', w: 9, h: 72, lean: -10,
       text: 'Every snowflake is unique.\nWe have catalogued 4,112 so far. Only a few billion to go.' }],
    [{ title: 'Gingerbread Alchemy', by: 'M. Crumb', c: '#8e5a2b', w: 11, h: 86,
       text: 'Turning dough into gold.\nAttempt #57: still dough.\nAttempt #58: burnt dough.' },
     { deco: 'globe' },
     { title: 'Naughty List Vol. 7', by: 'S. Claus', c: '#d35480', w: 10, h: 80,
       text: 'Pages 1 to 200 have been torn out.\nSomeone did not want to be on this list…' }],
  ];

  /* =========================================================
     Progress (saved in localStorage)
     ========================================================= */
  const STAGE = { LOCKED: 0, UNLOCKED: 1, DOOR_OPEN: 2, IN_ROOM: 3, CASE_UNLOCKED: 4, CASE_OPEN: 5, SCRATCHED: 6 };
  const KEY = {
    stage: 'lockedRoom.stage',
    muted: 'lockedRoom.muted',
    note: 'lockedRoom.hasNote',
    coin: 'lockedRoom.hasCoin',
    piggy: 'lockedRoom.piggyBroken',
  };

  const store = {
    get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* ignore */ } },
    del(k) { try { localStorage.removeItem(k); } catch (e) { /* ignore */ } },
  };

  // Open the page with ?reset to start over
  if (new URLSearchParams(location.search).has('reset')) {
    Object.values(KEY).forEach(store.del);
    ['lockedRoom.noteRead'].forEach(store.del);
    history.replaceState(null, '', location.pathname);
  }

  let stage = Number(store.get(KEY.stage)) || 0;
  let hasNote = store.get(KEY.note) === '1';
  let hasCoin = store.get(KEY.coin) === '1';
  function setStage(s) {
    stage = Math.max(stage, s);
    store.set(KEY.stage, String(stage));
  }

  /* ---------- Elements ---------- */
  const $ = (id) => document.getElementById(id);
  const stageEl = $('stage');
  const sceneDoor = $('sceneDoor');
  const sceneRoom = $('sceneRoom');
  const sceneTitle = $('sceneTitle');
  const hintEl = $('hint');
  const inventory = $('inventory');
  const door = $('door');
  const doorway = $('doorway');
  const wallKeypad = $('wallKeypad');
  const keypadView = $('keypadView');
  const keypadDevice = $('keypadDevice');
  const kpScreen = $('kpScreen');
  const kpKeys = $('kpKeys');
  const roomCase = $('roomCase');
  const piggy = $('piggy');
  const piggyMess = $('piggyMess');
  const stickyBtn = $('stickyBtn');
  const stickyView = $('stickyView');
  const bookView = $('bookView');
  const openBook = $('openBook');
  const tuckedNote = $('tuckedNote');
  const clockBtn = $('clockBtn');
  const calendarBtn = $('calendarBtn');
  const binBtn = $('binBtn');
  const shelfBtn = $('shelfBtn');
  const shelfView = $('shelfView');
  const shelfUnit = $('shelfUnit');
  const binView = $('binView');
  const noteView = $('noteView');
  const caseView = $('caseView');
  const caseEl = $('case');
  const lid = $('lid');
  const latchL = $('latchL');
  const latchR = $('latchR');
  const wheelsEl = $('wheels');
  const caseTicket = $('caseTicket');
  const ticketView = $('ticketView');
  const ticket = $('ticket');
  const scratchArea = $('scratchArea');
  const canvas = $('scratchCanvas');
  const coinCursor = $('coinCursor');
  const muteBtn = $('muteBtn');
  const fx = $('fx');

  $('riddleTitle').textContent = RIDDLE.title;
  $('riddleText').textContent = RIDDLE.text;
  $('riddleSign').textContent = RIDDLE.sign;
  $('diaryText').textContent = DIARY;
  $('symbol').textContent = SECRET_SYMBOL;
  $('stickyText').textContent = KEYPAD_RIDDLE;
  $('hourHand').setAttribute('transform', `rotate(${((CLOCK_SHOWS.h % 12) + CLOCK_SHOWS.m / 60) * 30} 32 32)`);
  $('minuteHand').setAttribute('transform', `rotate(${CLOCK_SHOWS.m * 6} 32 32)`);

  /* =========================================================
     SOUND — synthesised with Web Audio (no files needed)
     ========================================================= */
  let actx = null, master = null, noiseBuf = null;
  let muted = store.get(KEY.muted) === '1';

  function audio() {
    if (!actx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      actx = new AC();
      master = actx.createGain();
      master.gain.value = 0.9;
      master.connect(actx.destination);
      noiseBuf = actx.createBuffer(1, actx.sampleRate, actx.sampleRate);
      const d = noiseBuf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    if (actx.state === 'suspended') actx.resume();
    return actx;
  }

  function tone({ freq, to, type = 'sine', dur = 0.15, vol = 0.2, attack = 0.005, delay = 0, lp }) {
    const c = audio();
    if (!c || muted) return;
    const t = c.currentTime + delay;
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (to) osc.frequency.exponentialRampToValueAtTime(to, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g);
    let out = g;
    if (lp) {
      const f = c.createBiquadFilter();
      f.type = 'lowpass';
      f.frequency.value = lp;
      g.connect(f);
      out = f;
    }
    out.connect(master);
    osc.start(t);
    osc.stop(t + dur + 0.05);
  }

  function noise({ dur = 0.1, vol = 0.2, type = 'bandpass', freq = 2000, q = 1, delay = 0, attack = 0.003 }) {
    const c = audio();
    if (!c || muted) return;
    const t = c.currentTime + delay;
    const src = c.createBufferSource();
    src.buffer = noiseBuf;
    const f = c.createBiquadFilter();
    f.type = type;
    f.frequency.value = freq;
    f.Q.value = q;
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f).connect(g).connect(master);
    src.start(t, Math.random() * 0.5);
    src.stop(t + dur + 0.05);
  }

  function creak(delay = 0, length = 1.4) {
    const c = audio();
    if (!c || muted) return;
    const t = c.currentTime + delay;
    const osc = c.createOscillator();
    const lfo = c.createOscillator();
    const lfoGain = c.createGain();
    const f = c.createBiquadFilter();
    const g = c.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(80, t);
    osc.frequency.linearRampToValueAtTime(130, t + length * 0.45);
    osc.frequency.linearRampToValueAtTime(65, t + length);
    lfo.frequency.value = 12;
    lfoGain.gain.value = 24;
    lfo.connect(lfoGain).connect(osc.frequency);
    f.type = 'bandpass';
    f.frequency.value = 750;
    f.Q.value = 2.5;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.16, t + 0.2);
    g.gain.linearRampToValueAtTime(0.1, t + length * 0.7);
    g.gain.exponentialRampToValueAtTime(0.0001, t + length);
    osc.connect(f).connect(g).connect(master);
    osc.start(t); lfo.start(t);
    osc.stop(t + length + 0.1); lfo.stop(t + length + 0.1);
  }

  const sfx = {
    key(n) {
      tone({ freq: 880 + n * 55, type: 'sine', dur: 0.09, vol: 0.16 });
      noise({ dur: 0.02, vol: 0.08, type: 'highpass', freq: 4000 });
    },
    clear() { tone({ freq: 600, to: 250, type: 'square', dur: 0.12, vol: 0.06 }); },
    denied() {
      tone({ freq: 220, type: 'square', dur: 0.16, vol: 0.09 });
      tone({ freq: 150, type: 'square', dur: 0.35, vol: 0.09, delay: 0.17 });
    },
    granted() {
      tone({ freq: 988, type: 'sine', dur: 0.12, vol: 0.18 });
      tone({ freq: 1480, type: 'sine', dur: 0.3, vol: 0.18, delay: 0.12 });
      tone({ freq: 160, to: 60, type: 'triangle', dur: 0.18, vol: 0.45, delay: 0.45 });
      noise({ dur: 0.08, vol: 0.3, type: 'lowpass', freq: 1500, delay: 0.45 });
    },
    rattle() {
      for (let i = 0; i < 5; i++) {
        noise({ dur: 0.05, vol: 0.28, type: 'bandpass', freq: 1400 + Math.random() * 800, q: 4, delay: i * 0.07 });
        tone({ freq: 140, to: 90, type: 'triangle', dur: 0.06, vol: 0.2, delay: i * 0.07 });
      }
    },
    creak,
    footsteps() {
      [0, 0.32, 0.64, 0.96].forEach((d) => {
        tone({ freq: 110, to: 50, type: 'triangle', dur: 0.14, vol: 0.4, delay: d });
        noise({ dur: 0.08, vol: 0.2, type: 'lowpass', freq: 500, delay: d });
      });
    },
    paper() {
      noise({ dur: 0.18, vol: 0.3, type: 'bandpass', freq: 3200, q: 0.8, attack: 0.02 });
      noise({ dur: 0.22, vol: 0.22, type: 'bandpass', freq: 2200, q: 0.8, attack: 0.03, delay: 0.14 });
    },
    crumple() {
      for (let i = 0; i < 6; i++) noise({ dur: 0.06, vol: 0.25, type: 'bandpass', freq: 2500 + Math.random() * 2500, q: 1, delay: i * 0.05 });
    },
    thud() {
      tone({ freq: 150, to: 60, type: 'triangle', dur: 0.14, vol: 0.4 });
      noise({ dur: 0.07, vol: 0.2, type: 'lowpass', freq: 700 });
    },
    slide() { noise({ dur: 0.25, vol: 0.18, type: 'bandpass', freq: 1200, q: 0.7, attack: 0.05 }); },
    tick() {
      [0, 0.25].forEach((d, i) => tone({ freq: i ? 1500 : 1900, type: 'square', dur: 0.03, vol: 0.06, delay: d }));
    },
    flip() { noise({ dur: 0.12, vol: 0.25, type: 'bandpass', freq: 2800, q: 0.9, attack: 0.02 }); },
    tin() {
      tone({ freq: 520, to: 380, type: 'triangle', dur: 0.2, vol: 0.2 });
      noise({ dur: 0.1, vol: 0.15, type: 'bandpass', freq: 3000, q: 3 });
    },
    coin() {
      tone({ freq: 1975, type: 'sine', dur: 0.12, vol: 0.18 });
      tone({ freq: 2637, type: 'sine', dur: 0.4, vol: 0.18, delay: 0.08 });
    },
    wheel() {
      tone({ freq: 2200, type: 'square', dur: 0.02, vol: 0.04 });
      noise({ dur: 0.025, vol: 0.14, type: 'highpass', freq: 3500 });
    },
    latchStuck() {
      for (let i = 0; i < 3; i++) {
        noise({ dur: 0.04, vol: 0.3, type: 'bandpass', freq: 2600, q: 5, delay: i * 0.08 });
        tone({ freq: 400, type: 'square', dur: 0.03, vol: 0.05, delay: i * 0.08 });
      }
    },
    latchPop() {
      [0, 0.12].forEach((d) => {
        tone({ freq: 1600, to: 500, type: 'triangle', dur: 0.1, vol: 0.3, delay: d });
        noise({ dur: 0.05, vol: 0.3, type: 'highpass', freq: 2500, delay: d });
      });
    },
    lid() {
      creak(0, 0.7);
      noise({ dur: 0.5, vol: 0.12, type: 'lowpass', freq: 900, attack: 0.15 });
    },
    squeak() { tone({ freq: 1300, to: 1000, type: 'sine', dur: 0.12, vol: 0.06 }); },
    scratch() { noise({ dur: 0.07, vol: 0.22, type: 'bandpass', freq: 4500 + Math.random() * 2000, q: 1.2, attack: 0.01 }); },
    chime() {
      [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) => {
        tone({ freq: f, type: 'triangle', dur: 0.7, vol: 0.13, delay: i * 0.09 });
        tone({ freq: f * 2, type: 'sine', dur: 0.4, vol: 0.04, delay: i * 0.09 + 0.02 });
      });
    },
    buzz() {
      if (!actx) return; // never start audio before the player has touched the page
      tone({ freq: 120, type: 'sawtooth', dur: 0.07, vol: 0.03, lp: 900 });
    },
    jingle() {
      for (let i = 0; i < 4; i++) {
        tone({ freq: 2400 + Math.random() * 1400, type: 'sine', dur: 0.08, vol: 0.08, delay: i * 0.07 + Math.random() * 0.03 });
      }
      noise({ dur: 0.05, vol: 0.08, type: 'highpass', freq: 5000 });
    },
    smash() {
      noise({ dur: 0.35, vol: 0.5, type: 'highpass', freq: 1800, attack: 0.002 });
      tone({ freq: 140, to: 50, type: 'triangle', dur: 0.2, vol: 0.4 });
      for (let i = 0; i < 9; i++) {
        tone({ freq: 2600 + Math.random() * 2600, type: 'sine', dur: 0.1 + Math.random() * 0.15, vol: 0.07, delay: 0.05 + Math.random() * 0.5 });
      }
    },
    reveal() {
      [783.99, 987.77, 1174.66, 1567.98, 1975.5].forEach((f, i) => {
        tone({ freq: f, type: 'sine', dur: 0.9, vol: 0.1, delay: 0.3 + i * 0.07 });
      });
      tone({ freq: 196, type: 'triangle', dur: 1.4, vol: 0.12, delay: 0.3, attack: 0.1 });
    },
  };

  const vibrate = (p) => {
    if (navigator.vibrate && (!navigator.userActivation || navigator.userActivation.hasBeenActive)) {
      try { navigator.vibrate(p); } catch (e) { /* ignore */ }
    }
  };

  muteBtn.addEventListener('click', () => {
    muted = !muted;
    store.set(KEY.muted, muted ? '1' : '0');
    muteBtn.classList.toggle('muted', muted);
    if (!muted) sfx.key(3);
  });
  muteBtn.classList.toggle('muted', muted);
  window.addEventListener('pointerdown', () => audio(), { once: true, capture: true });

  /* =========================================================
     Helpers
     ========================================================= */
  let hintTimer = null;
  // Short message bubble that fades away by itself
  function hint(text, ms = 4200) {
    clearTimeout(hintTimer);
    hintEl.textContent = text;
    hintEl.classList.remove('pop');
    void hintEl.offsetWidth;
    if (text) {
      hintEl.classList.add('pop');
      hintTimer = setTimeout(() => { hintEl.textContent = ''; }, ms);
    }
  }

  function restartAnim(el, cls) {
    el.classList.remove(cls);
    void el.offsetWidth;
    el.classList.add(cls);
  }

  function burst(el, count = 26) {
    const s = stageEl.getBoundingClientRect();
    const r = el.getBoundingClientRect();
    const cx = r.left + r.width / 2 - s.left;
    const cy = r.top + r.height / 2 - s.top;
    const colors = ['#ffd23f', '#ff5ea8', '#4fe0ff', '#7dff9a', '#ffffff'];
    for (let i = 0; i < count; i++) {
      const p = document.createElement('span');
      p.className = 'spark';
      const ang = Math.random() * Math.PI * 2;
      const dist = s.width * (0.15 + Math.random() * 0.3);
      p.style.left = `${cx}px`;
      p.style.top = `${cy}px`;
      p.style.background = colors[i % colors.length];
      p.style.setProperty('--dx', `${Math.cos(ang) * dist}px`);
      p.style.setProperty('--dy', `${Math.sin(ang) * dist}px`);
      p.style.setProperty('--s', (0.8 + Math.random() * 1.4).toFixed(2));
      p.style.animationDelay = `${Math.random() * 0.15}s`;
      fx.appendChild(p);
      setTimeout(() => p.remove(), 1500);
    }
  }

  // Close-up views: tap outside to close
  function openOverlay(el) {
    document.querySelectorAll('.overlay.show').forEach((o) => { if (o !== el) o.classList.add('under'); });
    el.classList.add('show');
    el.setAttribute('aria-hidden', 'false');
    el.dispatchEvent(new Event('opened'));
  }
  function closeOverlay(el) {
    el.classList.remove('show', 'under');
    el.setAttribute('aria-hidden', 'true');
    const open = document.querySelectorAll('.overlay.show');
    if (open.length) open[open.length - 1].classList.remove('under');
    el.dispatchEvent(new Event('closed'));
  }
  document.querySelectorAll('.overlay').forEach((ov) => {
    ov.addEventListener('click', (e) => {
      if (e.target === ov || e.target.classList.contains('overlay-tip')) closeOverlay(ov);
    });
  });

  /* =========================================================
     Inventory
     ========================================================= */
  const ICON_NOTE =
    '<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M8 5 H27 L33 11 V35 H8Z" fill="#f7e4b6" stroke="#241a3b" stroke-width="3" stroke-linejoin="round"/>' +
    '<path d="M13 15 H27 M13 21 H28 M13 27 H23" stroke="#9b7a4a" stroke-width="2.5" stroke-linecap="round"/></svg>';
  const ICON_COIN =
    '<svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="16" fill="#ffd54d" stroke="#241a3b" stroke-width="3.5"/>' +
    '<circle cx="20" cy="20" r="10.5" fill="none" stroke="#e7a21d" stroke-width="2.5"/>' +
    '<path d="M20 13 l2 5 5 .5 -4 3.5 1.2 5 -4.2 -2.6 -4.2 2.6 1.2 -5 -4 -3.5 5 -.5z" fill="#e7a21d"/></svg>';

  function renderInventory(fresh) {
    inventory.innerHTML = '';
    const add = (id, icon, label) => {
      const b = document.createElement('button');
      b.className = 'inv-slot';
      b.dataset.item = id;
      b.setAttribute('aria-label', label);
      b.innerHTML = icon;
      if (fresh === id) b.classList.add('new');
      inventory.appendChild(b);
    };
    if (hasNote) add('note', ICON_NOTE, 'Note');
    if (hasCoin) add('coin', ICON_COIN, 'Coin');
  }
  inventory.addEventListener('click', (e) => {
    const slot = e.target.closest('.inv-slot');
    if (!slot) return;
    if (slot.dataset.item === 'note') {
      sfx.paper();
      openOverlay(noteView);
    } else {
      sfx.coin();
      restartAnim(slot, 'spin');
      hint('An old coin. The edge is worn sharp.');
    }
  });

  /* =========================================================
     SCENE 1 — door + keypad
     ========================================================= */
  wallKeypad.addEventListener('click', () => {
    sfx.key(0);
    renderKeypad();
    openOverlay(keypadView);
  });

  stickyBtn.addEventListener('click', () => {
    sfx.paper();
    openOverlay(stickyView);
  });

  let typed = '';
  let kpBusy = false;

  function renderKeypad(message) {
    kpScreen.innerHTML = '';
    if (message || stage >= STAGE.UNLOCKED) {
      const m = document.createElement('span');
      m.className = 'msg';
      m.textContent = message || 'OPEN';
      kpScreen.appendChild(m);
      return;
    }
    for (let i = 0; i < DOOR_CODE.length; i++) {
      const d = document.createElement('span');
      d.className = 'd';
      if (i < typed.length) {
        d.textContent = typed[i];
        if (i === typed.length - 1) d.classList.add('new');
      } else {
        d.textContent = '_';
        d.classList.add('empty');
      }
      kpScreen.appendChild(d);
    }
  }

  kpKeys.addEventListener('click', (e) => {
    const btn = e.target.closest('button');
    if (!btn || kpBusy) return;
    if (stage >= STAGE.UNLOCKED) { sfx.granted(); return; }
    const k = btn.dataset.k;
    if (k === 'C') {
      typed = '';
      sfx.clear();
      renderKeypad();
    } else if (k === 'OK') {
      checkDoorCode();
    } else if (typed.length < DOOR_CODE.length) {
      typed += k;
      sfx.key(Number(k));
      vibrate(8);
      renderKeypad();
    } else {
      sfx.clear();
      restartAnim(kpScreen, 'nudge');
    }
  });

  function checkDoorCode() {
    kpBusy = true;
    if (typed === DOOR_CODE) {
      sfx.granted();
      vibrate([30, 50, 60]);
      keypadDevice.classList.add('granted');
      setStage(STAGE.UNLOCKED);
      renderKeypad('OPEN');
      setTimeout(() => {
        closeOverlay(keypadView);
        applyDoorState();
        door.classList.add('turned');
        setTimeout(() => door.classList.remove('turned'), 500);
        kpBusy = false;
      }, 1100);
    } else {
      sfx.denied();
      vibrate([90, 50, 90]);
      renderKeypad('DENIED');
      restartAnim(keypadDevice, 'denied');
      setTimeout(() => {
        keypadDevice.classList.remove('denied');
        typed = '';
        renderKeypad();
        kpBusy = false;
      }, 1000);
    }
  }

  function applyDoorState() {
    sceneDoor.classList.toggle('unlocked', stage >= STAGE.UNLOCKED);
    if (stage >= STAGE.UNLOCKED) keypadDevice.classList.add('granted');
    if (stage >= STAGE.DOOR_OPEN) {
      sceneDoor.classList.add('door-open');
      door.style.setProperty('--a', '100deg');
    }
  }

  // --- Swipe the door open ---
  let doorDrag = null;
  door.addEventListener('pointerdown', (e) => {
    if (stage >= STAGE.DOOR_OPEN) return;
    if (stage === STAGE.LOCKED) {
      sfx.rattle();
      vibrate(60);
      restartAnim(door, 'rattle');
      hint('Locked.', 1800);
      return;
    }
    doorDrag = { x: e.clientX, w: door.getBoundingClientRect().width, angle: 0, creaked: false };
    door.classList.add('dragging', 'turned');
    try { door.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
  });
  door.addEventListener('pointermove', (e) => {
    if (!doorDrag) return;
    const dx = Math.abs(e.clientX - doorDrag.x);
    doorDrag.angle = Math.min(95, (dx / doorDrag.w) * 120);
    door.style.setProperty('--a', `${doorDrag.angle}deg`);
    if (!doorDrag.creaked && doorDrag.angle > 8) { doorDrag.creaked = true; sfx.creak(0, 0.9); }
  });
  function endDoorDrag() {
    if (!doorDrag) return;
    const { angle } = doorDrag;
    doorDrag = null;
    door.classList.remove('dragging', 'turned');
    if (angle > 28) {
      if (angle < 60) sfx.creak(0, 0.8);
      door.style.setProperty('--a', '100deg');
      setStage(STAGE.DOOR_OPEN);
      applyDoorState();
    } else {
      // too gentle: it swings a little and falls back
      if (angle < 3) sfx.creak(0, 0.5);
      door.style.setProperty('--a', '16deg');
      setTimeout(() => door.style.setProperty('--a', '0deg'), 380);
    }
  }
  door.addEventListener('pointerup', endDoorDrag);
  door.addEventListener('pointercancel', endDoorDrag);

  // --- Walk in (tap or swipe up on the doorway) ---
  let walkStart = null;
  let walking = false;
  doorway.addEventListener('pointerdown', (e) => { walkStart = { x: e.clientX, y: e.clientY }; });
  doorway.addEventListener('pointerup', (e) => {
    if (!walkStart) return;
    const dy = walkStart.y - e.clientY;
    const dx = Math.abs(e.clientX - walkStart.x);
    walkStart = null;
    if (dy > 30 || (Math.abs(dy) < 12 && dx < 12)) walkIn();
  });

  function walkIn() {
    if (walking) return;
    walking = true;
    sfx.footsteps();
    vibrate([20, 300, 20, 300, 20]);
    hint('');
    sceneDoor.classList.add('walking');
    setTimeout(() => {
      setStage(STAGE.IN_ROOM);
      showRoom(true);
      setTimeout(() => hint('Someone was locked in here before you… did they leave anything behind?', 5500), 900);
    }, 1150);
  }

  /* =========================================================
     SCENE 2 — the room
     ========================================================= */
  function showRoom(animate) {
    sceneDoor.classList.remove('active');
    sceneRoom.classList.add('active');
    sceneTitle.textContent = 'THE SECRET ROOM';
    if (animate) restartAnim(sceneRoom, 'entering');
  }

  // Things that look interesting but are just part of the room
  clockBtn.addEventListener('click', () => {
    sfx.tick();
    restartAnim(clockBtn, 'wobble');
    hint(`The clock has stopped at ${CLOCK_SAYS}.`, 2600);
  });
  calendarBtn.addEventListener('click', () => {
    sfx.flip();
    restartAnim(calendarBtn, 'wobble');
    hint('Someone circled the October 17th.', 2600);
  });
  binBtn.addEventListener('click', () => {
    sfx.tin();
    restartAnim(binBtn, 'wobble');
    setTimeout(() => { sfx.crumple(); openOverlay(binView); }, 250);
  });

  /* ---------- Piggy bank: drag it off the table and drop it ---------- */
  const SHARDS = [
    { x: -9, y: -1, r: '20deg', c: '#f1a3b6', p: '0 20%, 70% 0, 100% 60%, 30% 100%' },
    { x: -4, y: 2, r: '-35deg', c: '#e38ea3', p: '10% 0, 100% 30%, 60% 100%, 0 70%' },
    { x: 2, y: -2, r: '60deg', c: '#f1a3b6', p: '0 0, 100% 20%, 80% 100%' },
    { x: 7, y: 1.5, r: '-10deg', c: '#f7bfcd', p: '20% 0, 100% 50%, 40% 100%, 0 40%' },
    { x: 11, y: -1, r: '110deg', c: '#e38ea3', p: '0 30%, 60% 0, 100% 100%, 20% 80%' },
    { x: -13, y: 2, r: '-70deg', c: '#f7bfcd', p: '0 0, 100% 40%, 30% 100%' },
    { x: 15, y: 2.5, r: '30deg', c: '#f1a3b6', p: '30% 0, 100% 70%, 0 100%' },
  ];
  const MESS_COINS = [{ x: -17, y: 5 }, { x: -6, y: 7 }, { x: 5, y: 8 }, { x: 18, y: 5 }];

  function renderMess(pos, animate) {
    piggy.hidden = true;
    piggyMess.hidden = false;
    piggyMess.style.left = `${pos.x}%`;
    piggyMess.style.top = `${pos.y}%`;
    piggyMess.classList.toggle('settled', !animate);
    piggyMess.innerHTML = '';
    SHARDS.forEach((s) => {
      const el = document.createElement('span');
      el.className = 'shard';
      el.style.setProperty('--x', s.x);
      el.style.setProperty('--y', s.y);
      el.style.setProperty('--r', s.r);
      el.style.setProperty('--c', s.c);
      el.style.clipPath = `polygon(${s.p})`;
      piggyMess.appendChild(el);
    });
    MESS_COINS.forEach((c, i) => {
      if (hasCoin && i === 0) return; // the one you already took
      const b = document.createElement('button');
      b.className = 'mess-coin';
      b.setAttribute('aria-label', 'Coin');
      b.style.setProperty('--x', c.x);
      b.style.setProperty('--y', c.y);
      b.innerHTML = ICON_COIN;
      piggyMess.appendChild(b);
    });
  }

  piggyMess.addEventListener('click', (e) => {
    const c = e.target.closest('.mess-coin');
    if (!c) return;
    if (hasCoin) {
      sfx.jingle();
      restartAnim(c, 'wobble');
      hint('Don\'t take all, leave some for me!', 2200);
      return;
    }
    hasCoin = true;
    store.set(KEY.coin, '1');
    sfx.coin();
    vibrate(20);
    c.classList.add('taken');
    setTimeout(() => { c.remove(); renderInventory('coin'); }, 450);
    hint('You pocket a coin.', 2200);
  });

  let pig = null;
  piggy.addEventListener('pointerdown', (e) => {
    if (store.get(KEY.piggy)) return;
    pig = { x: e.clientX, y: e.clientY, dx: 0, dy: 0, moved: 0 };
    piggy.classList.add('held');
    try { piggy.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
  });
  piggy.addEventListener('pointermove', (e) => {
    if (!pig) return;
    pig.dx = e.clientX - pig.x;
    pig.dy = e.clientY - pig.y;
    pig.moved = Math.max(pig.moved, Math.hypot(pig.dx, pig.dy));
    piggy.style.transform = `translate(${pig.dx}px, ${pig.dy}px) rotate(${Math.max(-25, Math.min(25, pig.dx * 0.15))}deg)`;
  });
  function endPig() {
    if (!pig) return;
    const p = pig;
    pig = null;
    piggy.classList.remove('held');
    if (p.moved < 12) {
      piggy.style.transform = '';
      sfx.jingle();
      restartAnim(piggy, 'wobble');
      hint('Coins jingle inside… but there’s no way to open it. Careful not to drop it!', 3600);
      return;
    }
    // let go: it falls to the floor
    const s = stageEl.getBoundingClientRect();
    const r = piggy.getBoundingClientRect();
    const bottom = r.bottom - s.top;
    const landY = Math.min(s.height * 0.95, Math.max(bottom, s.height * 0.865));
    const cx = Math.min(s.width * 0.92, Math.max(s.width * 0.08, r.left + r.width / 2 - s.left));
    piggy.classList.add('falling');
    piggy.style.transform = `translate(${p.dx}px, ${p.dy + (landY - bottom)}px) rotate(${p.dx > 0 ? 40 : -40}deg)`;
    setTimeout(() => {
      const pos = { x: (cx / s.width) * 100, y: ((landY - r.height * 0.15) / s.height) * 100 };
      store.set(KEY.piggy, `${pos.x.toFixed(2)},${pos.y.toFixed(2)}`);
      sfx.smash();
      vibrate([40, 30, 80]);
      renderMess(pos, true);
      hint('CRASH! Coins everywhere…', 2600);
    }, 380);
  }
  piggy.addEventListener('pointerup', endPig);
  piggy.addEventListener('pointercancel', endPig);

  function applyPiggyState() {
    const saved = store.get(KEY.piggy);
    if (!saved) return;
    const [x, y] = saved.split(',').map(Number);
    renderMess({ x, y }, false);
  }

  /* ---------- Bookshelf ---------- */
  const DECO = {
    cactus: { w: 9, h: 46, svg: '<svg viewBox="0 0 36 60"><path d="M14 40 V12 a4 4 0 0 1 8 0 V40 M22 26 h5 v-8 a3 3 0 0 1 6 0 v10 a4 4 0 0 1 -4 4 h-7 M14 30 h-5 a4 4 0 0 1 -4 -4 v-6 a3 3 0 0 1 6 0 v5 h3" fill="#4fae5c" stroke="#241a3b" stroke-width="3" stroke-linejoin="round"/><path d="M6 40 H30 L27 58 H9Z" fill="#e2724c" stroke="#241a3b" stroke-width="3" stroke-linejoin="round"/></svg>' },
    globe: { w: 13, h: 70, svg: '<svg viewBox="0 0 50 70"><circle cx="25" cy="27" r="18" fill="#3d7dd8" stroke="#241a3b" stroke-width="3"/><path d="M14 18 q6 -4 10 2 q2 6 -4 8 q-6 1 -6 -10z M30 30 q8 -2 8 6 q-4 6 -10 2z" fill="#4fae5c" stroke="#241a3b" stroke-width="2"/><path d="M5 27 a20 20 0 0 0 40 0" fill="none" stroke="#c98a1c" stroke-width="3"/><path d="M25 47 V58 M14 66 H36 L32 58 H18Z" fill="#c98a1c" stroke="#241a3b" stroke-width="3" stroke-linejoin="round"/></svg>' },
    hourglass: { w: 9, h: 54, svg: '<svg viewBox="0 0 34 60"><rect x="3" y="3" width="28" height="6" rx="2" fill="#8e5a2b" stroke="#241a3b" stroke-width="3"/><rect x="3" y="51" width="28" height="6" rx="2" fill="#8e5a2b" stroke="#241a3b" stroke-width="3"/><path d="M7 9 H27 Q27 22 17 30 Q27 38 27 51 H7 Q7 38 17 30 Q7 22 7 9Z" fill="#dff3ff" stroke="#241a3b" stroke-width="3"/><path d="M11 46 Q17 38 23 46 V49 H11Z" fill="#e2a72e"/></svg>' },
  };

  SHELF.forEach((row) => {
    const r = document.createElement('div');
    r.className = 'shelf-row';
    row.forEach((b) => {
      if (b.deco) {
        const d = document.createElement('div');
        const def = DECO[b.deco];
        d.className = 'shelf-deco';
        d.style.width = `${def.w}cqw`;
        d.style.height = `${def.h}%`;
        d.innerHTML = def.svg;
        r.appendChild(d);
        return;
      }
      const el = document.createElement('div');
      el.className = 'book';
      el.style.setProperty('--w', b.w);
      el.style.setProperty('--h', b.h);
      el.style.setProperty('--c', b.c);
      if (b.lean) { el.classList.add('lean'); el.style.setProperty('--lean', `${b.lean}deg`); }
      el.setAttribute('role', 'button');
      el.setAttribute('aria-label', b.title);
      const spine = document.createElement('span');
      spine.className = 'spine';
      spine.textContent = b.title;
      el.appendChild(spine);
      bindBook(el, b);
      r.appendChild(el);
    });
    shelfUnit.appendChild(r);
  });

  function bindBook(el, book) {
    let down = false;
    el.addEventListener('pointerdown', () => { down = true; });
    el.addEventListener('pointerup', () => {
      if (!down) return;
      down = false;
      pullBook(el, book);
    });
  }

  function dustPuff(el, count = 10) {
    const s = stageEl.getBoundingClientRect();
    const r = el.getBoundingClientRect();
    for (let i = 0; i < count; i++) {
      const d = document.createElement('span');
      d.className = 'dust';
      d.style.left = `${r.left - s.left + Math.random() * r.width}px`;
      d.style.top = `${r.top - s.top + Math.random() * r.height * 0.3}px`;
      d.style.setProperty('--dx', `${(Math.random() - 0.5) * s.width * 0.2}px`);
      d.style.setProperty('--dy', `${-s.width * (0.05 + Math.random() * 0.12)}px`);
      d.style.setProperty('--s', (1.5 + Math.random() * 2).toFixed(2));
      d.style.animationDelay = `${Math.random() * 0.2}s`;
      fx.appendChild(d);
      setTimeout(() => d.remove(), 1700);
    }
  }

  let firstBook = true;
  let currentBook = null;
  let currentBookEl = null;
  function pullBook(el, book) {
    if (el.classList.contains('pulled')) return;
    sfx.slide();
    el.classList.add('pulled');
    dustPuff(el);
    setTimeout(() => {
      currentBook = book;
      currentBookEl = el;
      openBook.style.setProperty('--cover', book.c);
      $('bookTitle').textContent = book.title;
      $('bookBy').textContent = `by ${book.by}`;
      $('bookText').textContent = book.text;
      tuckedNote.classList.remove('taken');
      tuckedNote.hidden = !(book.note && !hasNote);
      sfx.flip();
      openOverlay(bookView);
      if (firstBook) {
        firstBook = false;
        hint('*cough cough* Nobody has touched these books in years.', 2800);
      }
    }, 320);
  }

  bookView.addEventListener('closed', () => {
    if (currentBookEl) {
      const el = currentBookEl;
      setTimeout(() => { el.classList.remove('pulled'); sfx.thud(); }, 150);
    }
    currentBook = null;
    currentBookEl = null;
  });

  tuckedNote.addEventListener('click', () => {
    if (hasNote || !currentBook || !currentBook.note) return;
    hasNote = true;
    store.set(KEY.note, '1');
    sfx.paper();
    tuckedNote.classList.add('taken');
    renderInventory('note');
    setTimeout(() => {
      closeOverlay(bookView);
      closeOverlay(shelfView);
      openOverlay(noteView);
    }, 500);
  });

  shelfBtn.addEventListener('click', () => {
    sfx.thud();
    openOverlay(shelfView);
  });

  noteView.addEventListener('closed', () => sfx.paper());

  /* ---------- Briefcase ---------- */
  roomCase.addEventListener('click', () => {
    tone({ freq: 160, to: 90, type: 'triangle', dur: 0.12, vol: 0.3 });
    openOverlay(caseView);
    requestAnimationFrame(() => wheels.forEach((_, i) => renderWheel(i)));
  });

  // Number wheels
  const CASE_LEN = BRIEFCASE_CODE.length;
  const wheelVals = new Array(CASE_LEN).fill(0);
  const wheels = [];

  for (let i = 0; i < CASE_LEN; i++) {
    const w = document.createElement('div');
    w.className = 'wheel';
    w.setAttribute('role', 'spinbutton');
    w.setAttribute('aria-label', `Wheel ${i + 1}`);
    const roll = document.createElement('div');
    roll.className = 'roll';
    const nums = [];
    for (let k = -2; k <= 2; k++) {
      const n = document.createElement('span');
      n.className = 'n';
      roll.appendChild(n);
      nums.push(n);
    }
    w.appendChild(roll);
    wheelsEl.appendChild(w);
    wheels.push({ el: w, nums, offset: 0 });
    bindWheel(i);
  }

  function renderWheel(i) {
    const wh = wheels[i];
    const H = wh.el.clientHeight || 1;
    const nH = wh.nums[0].offsetHeight || H / 2.6;
    wh.nums.forEach((n, idx) => {
      const k = idx - 2;
      n.textContent = String(((wheelVals[i] + k) % 10 + 10) % 10);
      const y = H / 2 - nH / 2 + k * nH + wh.offset;
      n.style.transform = `translateY(${y}px)`;
    });
    wh.el.setAttribute('aria-valuenow', String(wheelVals[i]));
  }

  function bindWheel(i) {
    const wh = wheels[i];
    let drag = null;
    wh.el.addEventListener('pointerdown', (e) => {
      if (stage >= STAGE.CASE_UNLOCKED) return;
      drag = { last: e.clientY, moved: 0 };
      try { wh.el.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
    });
    wh.el.addEventListener('pointermove', (e) => {
      if (!drag) return;
      const dy = e.clientY - drag.last;
      drag.last = e.clientY;
      drag.moved += Math.abs(dy);
      const step = wh.nums[0].offsetHeight;
      wh.offset += dy;
      while (wh.offset >= step / 2) { wh.offset -= step; wheelVals[i] = (wheelVals[i] + 9) % 10; sfx.wheel(); vibrate(4); }
      while (wh.offset <= -step / 2) { wh.offset += step; wheelVals[i] = (wheelVals[i] + 1) % 10; sfx.wheel(); vibrate(4); }
      renderWheel(i);
    });
    const end = (e) => {
      if (!drag) return;
      if (drag.moved < 6) {
        const r = wh.el.getBoundingClientRect();
        const up = e.clientY < r.top + r.height / 2;
        wheelVals[i] = (wheelVals[i] + (up ? 9 : 1)) % 10;
        sfx.wheel();
      }
      drag = null;
      wh.offset = 0;
      renderWheel(i);
    };
    wh.el.addEventListener('pointerup', end);
    wh.el.addEventListener('pointercancel', end);
  }

  // Latches
  function pressLatch(latch) {
    if (stage >= STAGE.CASE_UNLOCKED) return;
    if (wheelVals.join('') === BRIEFCASE_CODE) {
      setStage(STAGE.CASE_UNLOCKED);
      sfx.latchPop();
      vibrate([25, 80, 25]);
      applyCaseState();
    } else {
      sfx.latchStuck();
      vibrate(50);
      restartAnim(latch, 'jiggle');
    }
  }
  [latchL, latchR].forEach((l) => l.addEventListener('pointerdown', (e) => { e.preventDefault(); pressLatch(l); }));

  // Lift the lid (swipe up)
  let lidDrag = null;
  lid.addEventListener('pointerdown', (e) => {
    if (stage >= STAGE.CASE_OPEN) return;
    if (stage < STAGE.CASE_UNLOCKED) {
      sfx.latchStuck();
      restartAnim(lid, 'jolt');
      return;
    }
    lidDrag = { y: e.clientY, h: lid.getBoundingClientRect().height, angle: 0, sound: false };
    lid.classList.add('dragging');
    try { lid.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
  });
  lid.addEventListener('pointermove', (e) => {
    if (!lidDrag) return;
    const dy = lidDrag.y - e.clientY;
    lidDrag.angle = Math.max(0, Math.min(115, (dy / lidDrag.h) * 150));
    lid.style.setProperty('--lid', `${lidDrag.angle}deg`);
    if (!lidDrag.sound && lidDrag.angle > 10) { lidDrag.sound = true; sfx.lid(); }
  });
  function endLid() {
    if (!lidDrag) return;
    const { angle } = lidDrag;
    lidDrag = null;
    lid.classList.remove('dragging');
    if (angle > 35) {
      setStage(STAGE.CASE_OPEN);
      applyCaseState();
      sfx.chime();
      setTimeout(() => burst(caseTicket), 250);
    } else {
      // a light touch lifts it a little, then it drops back
      lid.style.setProperty('--lid', angle < 3 ? '16deg' : '0deg');
      if (angle < 3) { sfx.lid(); setTimeout(() => lid.style.setProperty('--lid', '0deg'), 320); }
    }
  }
  lid.addEventListener('pointerup', endLid);
  lid.addEventListener('pointercancel', endLid);

  function applyCaseState() {
    const unlocked = stage >= STAGE.CASE_UNLOCKED;
    const open = stage >= STAGE.CASE_OPEN;
    caseEl.classList.toggle('unlocked', unlocked);
    caseEl.classList.toggle('opened', open);
    latchL.classList.toggle('open', unlocked);
    latchR.classList.toggle('open', unlocked);
    if (unlocked) BRIEFCASE_CODE.split('').forEach((d, i) => { wheelVals[i] = Number(d) || 0; });
    if (open) lid.style.setProperty('--lid', '112deg');
    wheels.forEach((_, i) => renderWheel(i));
  }

  /* ---------- Scratch ticket ---------- */
  caseTicket.addEventListener('click', () => {
    if (stage < STAGE.CASE_OPEN) return;
    sfx.paper();
    openOverlay(ticketView);
  });

  const cctx = canvas.getContext('2d');
  let scratchReady = false;
  let scratching = false;
  let lastPt = null;
  let lastSound = 0;
  let strokes = 0;

  function drawCoating() {
    const w = scratchArea.clientWidth;
    const h = scratchArea.clientHeight;
    if (!w || !h) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    const W = canvas.width, Hh = canvas.height;
    cctx.globalCompositeOperation = 'source-over';
    const g = cctx.createLinearGradient(0, 0, W, Hh);
    g.addColorStop(0, '#d9dde6');
    g.addColorStop(0.5, '#aeb5c4');
    g.addColorStop(1, '#c9ceda');
    cctx.fillStyle = g;
    cctx.fillRect(0, 0, W, Hh);
    // speckles
    for (let i = 0; i < 260; i++) {
      cctx.fillStyle = Math.random() > 0.5 ? 'rgba(255,255,255,.55)' : 'rgba(110,118,140,.35)';
      cctx.fillRect(Math.random() * W, Math.random() * Hh, 2 * dpr, 2 * dpr);
    }
    // stars pattern
    cctx.fillStyle = 'rgba(255,255,255,.35)';
    cctx.font = `${Math.round(W * 0.07)}px sans-serif`;
    for (let y = 0.15; y < 1; y += 0.28) {
      for (let x = 0.1; x < 1; x += 0.2) cctx.fillText('★', W * (x + (y * 3 % 0.2)), Hh * y);
    }
    cctx.fillStyle = '#7c8497';
    cctx.textAlign = 'center';
    cctx.textBaseline = 'middle';
    cctx.font = `${Math.round(W * 0.12)}px "Lilita One", sans-serif`;
    cctx.fillText('SCRATCH HERE', W / 2, Hh / 2);
    scratchReady = true;
  }

  function toCanvas(e) {
    const r = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - r.left) / r.width) * canvas.width,
      y: ((e.clientY - r.top) / r.height) * canvas.height,
      lx: ((e.clientX - r.left) / r.width) * scratchArea.clientWidth,
      ly: ((e.clientY - r.top) / r.height) * scratchArea.clientHeight,
    };
  }

  function scratchTo(p) {
    cctx.globalCompositeOperation = 'destination-out';
    cctx.lineCap = 'round';
    cctx.lineJoin = 'round';
    cctx.lineWidth = canvas.width * 0.11;
    cctx.beginPath();
    cctx.moveTo(lastPt ? lastPt.x : p.x, lastPt ? lastPt.y : p.y);
    cctx.lineTo(p.x + 0.01, p.y);
    cctx.stroke();
    lastPt = p;
    const now = performance.now();
    if (now - lastSound > 70) { lastSound = now; sfx.scratch(); }
  }

  function scratchedFraction() {
    const { data } = cctx.getImageData(0, 0, canvas.width, canvas.height);
    let clear = 0, total = 0;
    for (let i = 3; i < data.length; i += 4 * 24) {
      total++;
      if (data[i] < 40) clear++;
    }
    return total ? clear / total : 0;
  }

  function moveCoin(p) {
    coinCursor.style.transform = `translate(${p.lx}px, ${p.ly}px)`;
  }

  canvas.addEventListener('pointerdown', (e) => {
    if (stage >= STAGE.SCRATCHED) return;
    if (!hasCoin) {
      sfx.squeak();
      restartAnim(ticket, 'nudge');
      hint('Ouch! I hurt my nail… Do I have a coin somewhere I can use?', 3400);
      return;
    }
    scratching = true;
    lastPt = null;
    try { canvas.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
    const p = toCanvas(e);
    coinCursor.classList.add('show');
    moveCoin(p);
    scratchTo(p);
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!scratching) return;
    const p = toCanvas(e);
    moveCoin(p);
    scratchTo(p);
    if (++strokes % 12 === 0) checkScratch();
  });
  function endScratch() {
    if (!scratching) return;
    scratching = false;
    lastPt = null;
    coinCursor.classList.remove('show');
    checkScratch();
  }
  canvas.addEventListener('pointerup', endScratch);
  canvas.addEventListener('pointercancel', endScratch);

  function checkScratch() {
    if (stage >= STAGE.SCRATCHED) return;
    if (scratchedFraction() > 0.55) {
      setStage(STAGE.SCRATCHED);
      scratching = false;
      coinCursor.classList.remove('show');
      canvas.classList.add('clear');
      ticket.classList.add('won');
      sfx.reveal();
      sfx.chime();
      vibrate([30, 60, 30, 60, 120]);
      setTimeout(() => burst(scratchArea, 32), 200);
    }
  }

  ticketView.addEventListener('opened', () => {
    if (stage >= STAGE.SCRATCHED) {
      canvas.classList.add('clear');
      ticket.classList.add('won');
    } else if (!scratchReady) {
      requestAnimationFrame(drawCoating);
    }
  });

  /* =========================================================
     INIT
     ========================================================= */
  stageEl.classList.add('no-anim');
  requestAnimationFrame(() => requestAnimationFrame(() => stageEl.classList.remove('no-anim')));
  renderKeypad();
  applyDoorState();
  applyCaseState();
  applyPiggyState();
  renderInventory();
  if (stage >= STAGE.IN_ROOM) showRoom(false);

  /* ---------- Flickering light ---------- */
  const setLit = (v) => stageEl.style.setProperty('--lit', v.toFixed(2));
  function flickerBurst() {
    const steps = [];
    const n = 2 + Math.floor(Math.random() * 4);
    for (let i = 0; i < n; i++) {
      steps.push([Math.random() * 0.45, 30 + Math.random() * 90]);
      steps.push([0.65 + Math.random() * 0.35, 40 + Math.random() * 140]);
    }
    if (Math.random() < 0.3) steps.push([0.04, 450 + Math.random() * 800]); // the bulb almost dies
    steps.push([1, 0]);
    let t = 0;
    steps.forEach(([v, d]) => {
      setTimeout(() => { setLit(v); if (v < 0.5) sfx.buzz(); }, t);
      t += d;
    });
    setTimeout(flickerBurst, t + 1200 + Math.random() * 4800);
  }
  if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) setTimeout(flickerBurst, 900);

  window.addEventListener('resize', () => wheels.forEach((_, i) => renderWheel(i)));
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => wheels.forEach((_, i) => renderWheel(i)));
})();
