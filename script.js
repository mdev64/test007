(() => {
  'use strict';

  /* =========================================================
     CONFIG — change these for your treasure hunt
     ========================================================= */
  const SECRET_CODE = '540604';   // the 6-digit vault code
  const SECRET_SYMBOL = 'Ω';      // the symbol shown on the note

  const CODE_LENGTH = SECRET_CODE.length;
  const STORE = {
    solved: 'vaultHunt.solved',
    muted: 'vaultHunt.muted',
  };

  /* ---------- localStorage (safe wrapper) ---------- */
  const store = {
    get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* ignore */ } },
    del(k) { try { localStorage.removeItem(k); } catch (e) { /* ignore */ } },
  };

  // Visit the page with ?reset to lock the vault again
  if (new URLSearchParams(location.search).has('reset')) {
    Object.values(STORE).forEach(store.del);
    history.replaceState(null, '', location.pathname);
  }

  /* ---------- Elements ---------- */
  const $ = (id) => document.getElementById(id);
  const vault = $('vault');
  const dial = $('dial');
  const display = $('display');
  const setBtn = $('setBtn');
  const delBtn = $('delBtn');
  const unlockBtn = $('unlockBtn');
  const wheel = $('wheel');
  const curDigitEl = $('curDigit');
  const controls = $('controls');
  const hint = $('hint');
  const openMsg = $('openMsg');
  const note = $('note');
  const modal = $('modal');
  const symbolEl = $('symbol');
  const closeModal = $('closeModal');
  const muteBtn = $('muteBtn');
  const fx = $('fx');
  const interior = $('interior');

  symbolEl.textContent = SECRET_SYMBOL;

  /* =========================================================
     SOUND — everything is synthesised with Web Audio
     ========================================================= */
  let actx = null;
  let master = null;
  let noiseBuf = null;
  let muted = store.get(STORE.muted) === '1';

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

  function creak(delay = 0) {
    const c = audio();
    if (!c || muted) return;
    const t = c.currentTime + delay;
    const osc = c.createOscillator();
    const lfo = c.createOscillator();
    const lfoGain = c.createGain();
    const f = c.createBiquadFilter();
    const g = c.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(75, t);
    osc.frequency.linearRampToValueAtTime(120, t + 0.6);
    osc.frequency.linearRampToValueAtTime(60, t + 1.4);
    lfo.frequency.value = 11;
    lfoGain.gain.value = 22;
    lfo.connect(lfoGain).connect(osc.frequency);
    f.type = 'bandpass';
    f.frequency.value = 700;
    f.Q.value = 2.5;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.18, t + 0.25);
    g.gain.linearRampToValueAtTime(0.12, t + 1.0);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 1.5);
    osc.connect(f).connect(g).connect(master);
    osc.start(t); lfo.start(t);
    osc.stop(t + 1.6); lfo.stop(t + 1.6);
  }

  const sfx = {
    tick() {
      tone({ freq: 2400, type: 'square', dur: 0.025, vol: 0.04 });
      noise({ dur: 0.02, vol: 0.12, type: 'highpass', freq: 5000 });
    },
    set() {
      tone({ freq: 260, to: 90, type: 'triangle', dur: 0.14, vol: 0.4 });
      noise({ dur: 0.06, vol: 0.25, type: 'lowpass', freq: 1500 });
      tone({ freq: 1320, type: 'sine', dur: 0.08, vol: 0.08, delay: 0.03 });
    },
    del() {
      tone({ freq: 700, to: 300, type: 'square', dur: 0.09, vol: 0.06 });
    },
    nope() {
      tone({ freq: 220, type: 'square', dur: 0.08, vol: 0.06 });
      tone({ freq: 180, type: 'square', dur: 0.1, vol: 0.06, delay: 0.09 });
    },
    turn() {
      noise({ dur: 0.45, vol: 0.12, type: 'bandpass', freq: 900, q: 3, attack: 0.08 });
      tone({ freq: 140, to: 220, type: 'sawtooth', dur: 0.4, vol: 0.05, lp: 600 });
    },
    fail() {
      noise({ dur: 0.12, vol: 0.35, type: 'bandpass', freq: 1200, q: 1.5 });
      tone({ freq: 170, type: 'sawtooth', dur: 0.22, vol: 0.16, lp: 1400 });
      tone({ freq: 110, type: 'sawtooth', dur: 0.45, vol: 0.18, delay: 0.22, lp: 1200 });
      tone({ freq: 90, to: 60, type: 'triangle', dur: 0.3, vol: 0.3, delay: 0.05 });
    },
    unlock() {
      [0, 0.16, 0.32].forEach((d, i) => {
        tone({ freq: 200 - i * 30, to: 70, type: 'triangle', dur: 0.15, vol: 0.45, delay: d });
        noise({ dur: 0.07, vol: 0.3, type: 'lowpass', freq: 1800, delay: d });
      });
      tone({ freq: 880, type: 'sine', dur: 0.12, vol: 0.12, delay: 0.5 });
      tone({ freq: 1318, type: 'sine', dur: 0.25, vol: 0.12, delay: 0.6 });
    },
    creak,
    chime() {
      [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) => {
        tone({ freq: f, type: 'triangle', dur: 0.7, vol: 0.14, delay: i * 0.09 });
        tone({ freq: f * 2, type: 'sine', dur: 0.4, vol: 0.04, delay: i * 0.09 + 0.02 });
      });
    },
    paper() {
      noise({ dur: 0.18, vol: 0.3, type: 'bandpass', freq: 3200, q: 0.8, attack: 0.02 });
      noise({ dur: 0.22, vol: 0.22, type: 'bandpass', freq: 2200, q: 0.8, attack: 0.03, delay: 0.14 });
    },
    reveal() {
      [783.99, 987.77, 1174.66, 1567.98, 1975.5].forEach((f, i) => {
        tone({ freq: f, type: 'sine', dur: 0.9, vol: 0.1, delay: 0.4 + i * 0.07 });
      });
      tone({ freq: 196, type: 'triangle', dur: 1.4, vol: 0.12, delay: 0.4, attack: 0.1 });
    },
  };

  const vibrate = (p) => { if (navigator.vibrate) { try { navigator.vibrate(p); } catch (e) { /* ignore */ } } };

  function renderMute() {
    muteBtn.classList.toggle('muted', muted);
  }
  muteBtn.addEventListener('click', () => {
    muted = !muted;
    store.set(STORE.muted, muted ? '1' : '0');
    renderMute();
    if (!muted) sfx.set();
  });
  renderMute();

  // iOS needs audio to be started from a user gesture
  window.addEventListener('pointerdown', () => audio(), { once: true, capture: true });

  /* =========================================================
     DIAL
     ========================================================= */
  const SVG_NS = 'http://www.w3.org/2000/svg';
  const nums = document.getElementById('dialNums');
  for (let i = 0; i < 10; i++) {
    const a = (i * 36 * Math.PI) / 180;
    const x = Math.sin(a) * 57;
    const y = -Math.cos(a) * 57;
    const t = document.createElementNS(SVG_NS, 'text');
    t.setAttribute('x', x.toFixed(2));
    t.setAttribute('y', y.toFixed(2));
    t.setAttribute('class', 'dial-num');
    t.setAttribute('transform', `rotate(${i * 36} ${x.toFixed(2)} ${y.toFixed(2)})`);
    t.textContent = String(i);
    nums.appendChild(t);
  }

  let rotation = 0;         // degrees, clockwise
  let currentDigit = 0;
  let entered = [];
  let busy = false;
  let solved = false;

  const mod = (n, m) => ((n % m) + m) % m;

  function digitFromRotation(r) {
    return mod(Math.round(-r / 36), 10);
  }

  function applyRotation() {
    dial.style.transform = `rotate(${rotation}deg)`;
    const d = digitFromRotation(rotation);
    if (d !== currentDigit) {
      currentDigit = d;
      sfx.tick();
      vibrate(4);
      dial.setAttribute('aria-valuenow', String(d));
      renderDisplay();
    }
    curDigitEl.textContent = String(currentDigit);
  }

  function pointerAngle(e) {
    const r = dial.getBoundingClientRect();
    const cx = r.left + r.width / 2;
    const cy = r.top + r.height / 2;
    return (Math.atan2(e.clientX - cx, -(e.clientY - cy)) * 180) / Math.PI;
  }

  let dragging = false;
  let lastAngle = 0;
  let moved = 0;
  let downOnKnob = false;

  dial.addEventListener('pointerdown', (e) => {
    if (busy || solved) return;
    e.preventDefault();
    dragging = true;
    moved = 0;
    lastAngle = pointerAngle(e);
    const r = dial.getBoundingClientRect();
    const dx = e.clientX - (r.left + r.width / 2);
    const dy = e.clientY - (r.top + r.height / 2);
    downOnKnob = Math.hypot(dx, dy) < r.width * 0.17;
    dial.classList.remove('snap');
    dial.classList.add('grabbing');
    try { dial.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
  });

  dial.addEventListener('pointermove', (e) => {
    if (!dragging) return;
    const a = pointerAngle(e);
    let delta = a - lastAngle;
    if (delta > 180) delta -= 360;
    if (delta < -180) delta += 360;
    // near the very centre the angle jumps around; ignore those moves
    const r = dial.getBoundingClientRect();
    const dist = Math.hypot(e.clientX - (r.left + r.width / 2), e.clientY - (r.top + r.height / 2));
    lastAngle = a;
    if (dist < r.width * 0.08) return;
    rotation += delta;
    moved += Math.abs(delta);
    applyRotation();
  });

  function endDrag() {
    if (!dragging) return;
    dragging = false;
    dial.classList.remove('grabbing');
    dial.classList.add('snap');
    rotation = Math.round(rotation / 36) * 36;
    applyRotation();
    // a quick tap on the centre knob sets the digit
    if (downOnKnob && moved < 6) setDigit();
  }
  dial.addEventListener('pointerup', endDrag);
  dial.addEventListener('pointercancel', endDrag);

  /* =========================================================
     DISPLAY + BUTTONS
     ========================================================= */
  const slots = [];
  for (let i = 0; i < CODE_LENGTH; i++) {
    const s = document.createElement('span');
    s.className = 'slot';
    display.appendChild(s);
    slots.push(s);
  }

  function renderDisplay(popIndex = -1) {
    slots.forEach((s, i) => {
      s.className = 'slot';
      if (i < entered.length) {
        s.textContent = String(entered[i]);
        s.classList.add('filled');
        if (i === popIndex) s.classList.add('pop');
      } else if (i === entered.length && !solved) {
        s.textContent = String(currentDigit);
        s.classList.add('preview');
      } else {
        s.textContent = '–';
      }
    });
    const full = entered.length === CODE_LENGTH;
    unlockBtn.classList.toggle('ready', full && !busy);
    unlockBtn.classList.toggle('dim', !full);
  }

  function nudgeDisplay() {
    display.classList.remove('nudge');
    void display.offsetWidth;
    display.classList.add('nudge');
  }

  function setDigit() {
    if (busy || solved) return;
    if (entered.length >= CODE_LENGTH) { sfx.nope(); nudgeDisplay(); return; }
    entered.push(currentDigit);
    sfx.set();
    vibrate(15);
    renderDisplay(entered.length - 1);
  }

  function deleteDigit() {
    if (busy || solved) return;
    if (!entered.length) { sfx.nope(); return; }
    entered.pop();
    sfx.del();
    renderDisplay();
  }

  function tryUnlock() {
    if (busy || solved) return;
    if (entered.length < CODE_LENGTH) {
      sfx.nope();
      nudgeDisplay();
      hint.textContent = `Set all ${CODE_LENGTH} digits first!`;
      return;
    }
    busy = true;
    renderDisplay();
    wheel.classList.remove('spin');
    void wheel.offsetWidth;
    wheel.classList.add('spin');
    sfx.turn();
    setTimeout(() => {
      if (entered.join('') === SECRET_CODE) success();
      else fail();
    }, 550);
  }

  setBtn.addEventListener('click', setDigit);
  delBtn.addEventListener('click', deleteDigit);
  unlockBtn.addEventListener('click', tryUnlock);

  /* =========================================================
     OUTCOMES
     ========================================================= */
  function fail() {
    sfx.fail();
    vibrate([90, 50, 90]);
    display.classList.add('bad');
    hint.textContent = 'Wrong code! Try again…';
    vault.classList.remove('shake');
    void vault.offsetWidth;
    vault.classList.add('shake');
    setTimeout(() => {
      vault.classList.remove('shake');
      display.classList.remove('bad');
      entered = [];
      busy = false;
      renderDisplay();
    }, 900);
  }

  function success() {
    solved = true;
    store.set(STORE.solved, '1');
    sfx.unlock();
    vibrate([30, 60, 30, 60, 120]);
    display.classList.add('ok');
    hint.textContent = 'Click… clunk… the vault is open!';
    controls.classList.add('hidden');
    renderDisplay();
    setTimeout(() => {
      vault.classList.add('open');
      sfx.creak();
    }, 750);
    setTimeout(() => {
      sfx.chime();
      burst();
      openMsg.classList.add('show');
    }, 1700);
  }

  function burst() {
    const r = interior.getBoundingClientRect();
    const cx = r.left + r.width / 2;
    const cy = r.top + r.height * 0.35;
    const colors = ['#ffd23f', '#ff5ea8', '#4fe0ff', '#7dff9a', '#ffffff'];
    for (let i = 0; i < 28; i++) {
      const s = document.createElement('span');
      s.className = 'spark';
      const ang = Math.random() * Math.PI * 2;
      const dist = 70 + Math.random() * 140;
      s.style.left = `${cx}px`;
      s.style.top = `${cy}px`;
      s.style.background = colors[i % colors.length];
      s.style.setProperty('--dx', `${Math.cos(ang) * dist}px`);
      s.style.setProperty('--dy', `${Math.sin(ang) * dist}px`);
      s.style.setProperty('--s', (0.8 + Math.random() * 1.4).toFixed(2));
      s.style.animationDelay = `${Math.random() * 0.15}s`;
      fx.appendChild(s);
      setTimeout(() => s.remove(), 1500);
    }
  }

  /* =========================================================
     NOTE
     ========================================================= */
  note.addEventListener('click', () => {
    if (!solved || modal.classList.contains('show')) return;
    sfx.paper();
    vibrate(20);
    note.classList.add('picked');
    openMsg.classList.remove('show');
    setTimeout(() => {
      modal.classList.add('show');
      modal.setAttribute('aria-hidden', 'false');
      sfx.reveal();
    }, 320);
  });

  closeModal.addEventListener('click', () => {
    sfx.paper();
    modal.classList.remove('show');
    modal.setAttribute('aria-hidden', 'true');
    setTimeout(() => {
      note.classList.remove('picked');
      hint.textContent = 'Tap the note to read it again';
    }, 300);
  });

  /* =========================================================
     INIT
     ========================================================= */
  if (store.get(STORE.solved) === '1') {
    solved = true;
    entered = SECRET_CODE.split('').map(Number);
    vault.classList.add('instant', 'open');
    display.classList.add('ok');
    controls.classList.add('hidden');
    openMsg.classList.add('show');
    hint.textContent = 'You already cracked it! Tap the note.';
    requestAnimationFrame(() => requestAnimationFrame(() => vault.classList.remove('instant')));
  }
  applyRotation();
  renderDisplay();
})();
