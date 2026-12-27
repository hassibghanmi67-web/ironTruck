
  'use strict';

  const D = window.IRON_DATA;
  const IT = (window.IRON = window.IRON || {});
  const {
    PHASES, DIFFICULTY_LAYERS, EXERCISES, DAY_ORDER, DAYS, SCHEDULE,
    TRAINING_DAYS, HABITS, MEALS, PRICE_BOOK, DEFAULT_PLAN, ALTERNATIVES, ICONS
  } = D;

  IT.STORAGE_KEY = 'ironTrack.v1';
  IT.TIMER_KEY = 'ironTrack.timers.v1';
  IT.APP_VERSION = '1.0.0';
  IT.storageAvailable = true;

  /* ---------- Basic helpers ---------- */
  const MONTHS_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const MONTHS_LONG = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const WEEKDAYS_SHORT = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  const WEEKDAYS_LONG = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
  const MS_DAY = 86400000;

  function esc(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  function icon(name, className) {
    return `<svg class="icon ${className || ''}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name] || ''}</svg>`;
  }

  function clampInt(value, min, max, fallback) {
    const n = Number(value);
    if (!Number.isFinite(n)) return fallback;
    return Math.min(max, Math.max(min, Math.round(n)));
  }

  function deepCopy(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  /* ---------- Date helpers (local-date safe) ---------- */
  function parseISO(str) {
    if (typeof str !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(str)) return null;
    const [y, m, d] = str.split('-').map(Number);
    const dt = new Date(y, m - 1, d, 12, 0, 0, 0);
    if (dt.getFullYear() !== y || dt.getMonth() !== m - 1 || dt.getDate() !== d) return null;
    return dt;
  }

  function toISO(dt) {
    return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
  }

  function todayISO() {
    return toISO(new Date());
  }

  function addDays(iso, n) {
    const dt = parseISO(iso);
    if (!dt) return iso;
    dt.setDate(dt.getDate() + n);
    return toISO(dt);
  }

  function diffDays(a, b) {
    const da = parseISO(a);
    const db = parseISO(b);
    if (!da || !db) return 0;
    return Math.round((Date.UTC(db.getFullYear(), db.getMonth(), db.getDate()) - Date.UTC(da.getFullYear(), da.getMonth(), da.getDate())) / MS_DAY);
  }

  function weekdayIndex(iso) {
    const dt = parseISO(iso);
    if (!dt) return 0;
    return (dt.getDay() + 6) % 7;
  }

  function mondayOf(iso) {
    return addDays(iso, -weekdayIndex(iso));
  }

  function nextMondayOrToday(fromIso) {
    const iso = fromIso || todayISO();
    const idx = weekdayIndex(iso);
    return idx === 0 ? iso : addDays(iso, 7 - idx);
  }

  function fmtShort(iso) {
    const dt = parseISO(iso);
    if (!dt) return '';
    return `${dt.getDate()} ${MONTHS_SHORT[dt.getMonth()]}`;
  }

  function fmtDayDate(iso) {
    const dt = parseISO(iso);
    if (!dt) return '';
    return `${WEEKDAYS_SHORT[weekdayIndex(iso)]}, ${dt.getDate()} ${MONTHS_SHORT[dt.getMonth()]}`;
  }

  function fmtDateLong(iso) {
    const dt = parseISO(iso);
    if (!dt) return '';
    return `${WEEKDAYS_LONG[weekdayIndex(iso)]}, ${dt.getDate()} ${MONTHS_LONG[dt.getMonth()]} ${dt.getFullYear()}`;
  }

  function fmtMonthDay(iso) {
    const dt = parseISO(iso);
    if (!dt) return '';
    return `${dt.getDate()} ${MONTHS_LONG[dt.getMonth()]}`;
  }

  function fmtRange(a, b) {
    const da = parseISO(a);
    const db = parseISO(b);
    if (!da || !db) return '';
    const left = `${da.getDate()} ${MONTHS_SHORT[da.getMonth()]}`;
    const right = `${db.getDate()} ${MONTHS_SHORT[db.getMonth()]}`;
    return da.getFullYear() !== db.getFullYear() ? `${left} ${da.getFullYear()} – ${right} ${db.getFullYear()}` : `${left} – ${right}`;
  }

  function fmtStamp(isoDateTime) {
    if (!isoDateTime) return '';
    const dt = new Date(isoDateTime);
    if (Number.isNaN(dt.getTime())) return '';
    const hh = String(dt.getHours()).padStart(2, '0');
    const mm = String(dt.getMinutes()).padStart(2, '0');
    return `${dt.getDate()} ${MONTHS_SHORT[dt.getMonth()]}, ${hh}:${mm}`;
  }

  function fmtClock(totalSeconds) {
    const s = Math.max(0, Math.round(Number(totalSeconds) || 0));
    const h = Math.floor(s / 3600);
    const m = Math.floor((s % 3600) / 60);
    const sec = s % 60;
    if (h > 0) return `${h}:${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}`;
    return `${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}`;
  }

  function fmtDurationShort(sec) {
    if (sec >= 3600) {
      const h = sec / 3600;
      return `${Number.isInteger(h) ? h : h.toFixed(1)} hr`;
    }
    if (sec >= 60) {
      const m = sec / 60;
      return `${Number.isInteger(m) ? m : Number(m.toFixed(1))} min`;
    }
    return `${sec} sec`;
  }

  function fmtQty(q) {
    const n = Math.round(Number(q) * 100) / 100;
    return Number.isInteger(n) ? String(n) : String(Number(n.toFixed(2)));
  }

  function fmtTND(n) {
    const v = Number(n) || 0;
    return `${v.toFixed(2)} TND`;
  }

  function actualUnit(block) {
    if (block.kind === 'reps') return 'reps';
    return block.seconds >= 60 ? 'min' : 'sec';
  }

  function actualValueFromInput(block, raw) {
    const n = Number(String(raw).replace(',', '.'));
    if (raw === '' || !Number.isFinite(n) || n < 0) return null;
    const max = block.kind === 'reps' ? 500 : (block.seconds >= 60 ? 600 : 3600);
    return Math.round(Math.min(max, n) * 10) / 10;
  }

  /* ---------- State ---------- */
  function priceDefaults() {
    const out = {};
    PRICE_BOOK.forEach((p) => { out[p.id] = p.price; });
    return out;
  }

  function defaultLog() {
    return {
      meals: { breakfast: false, lunch: false, snack: false, dinner: false },
      swaps: { breakfast: null, lunch: null, snack: null, dinner: null }
    };
  }

  function freshState() {
    return {
      version: IT.APP_VERSION,
      createdAt: new Date().toISOString(),
      settings: {
        name: '',
        startDate: nextMondayOrToday(todayISO()),
        restSeconds: 60,
        sound: true,
        notifications: false,
        reminderEnabled: false,
        reminderTime: '17:30',
        shoulderCleared: false
      },
      workouts: {},
      weekly: {},
      checkins: {},
      milestones: [],
      progressions: {},
      nutrition: {
        plan: deepCopy(DEFAULT_PLAN),
        prices: priceDefaults(),
        logs: {},
        shopping: {}
      },
      lastReminderDate: null
    };
  }

  const PRICE_IDS = new Set(PRICE_BOOK.map((p) => p.id));
  const ALT_IDS = new Set(ALTERNATIVES.map((a) => a.id));
  const LAYER_IDS = new Set(DIFFICULTY_LAYERS.map((l) => l.id));
  const MEAL_IDS = MEALS.map((m) => m.id);

  function sanitizeItems(items, fallback) {
    if (!Array.isArray(items)) return deepCopy(fallback);
    const clean = [];
    items.forEach((it) => {
      if (clean.length >= 12) return;
      if (!it || !PRICE_IDS.has(it.id)) return;
      const qty = Number(it.qty);
      if (!Number.isFinite(qty) || qty <= 0) return;
      clean.push({
        id: it.id,
        qty: Math.min(50, Math.max(0.25, Math.round(qty * 4) / 4)),
        unit: typeof it.unit === 'string' && it.unit.trim() ? it.unit.trim().slice(0, 48) : 'portion'
      });
    });
    return clean.length ? clean : deepCopy(fallback);
  }

  function normalizeState(raw) {
    const s = freshState();
    if (!raw || typeof raw !== 'object') return s;
    if (typeof raw.createdAt === 'string') s.createdAt = raw.createdAt;
    if (typeof raw.lastReminderDate === 'string') s.lastReminderDate = raw.lastReminderDate;

    const st = raw.settings && typeof raw.settings === 'object' ? raw.settings : {};
    s.settings.name = typeof st.name === 'string' ? st.name.trim().slice(0, 32) : '';
    s.settings.startDate = parseISO(st.startDate) ? mondayOf(st.startDate) : s.settings.startDate;
    s.settings.restSeconds = clampInt(st.restSeconds, 15, 300, 60);
    s.settings.sound = st.sound !== false;
    s.settings.notifications = st.notifications === true;
    s.settings.reminderEnabled = st.reminderEnabled === true;
    s.settings.reminderTime = /^([01]\d|2[0-3]):[0-5]\d$/.test(st.reminderTime || '') ? st.reminderTime : '17:30';
    s.settings.shoulderCleared = st.shoulderCleared === true;

    if (raw.workouts && typeof raw.workouts === 'object') {
      Object.entries(raw.workouts).forEach(([key, val]) => {
        if (!/^([1-9]|1\d|20)-(mon|tue|thu|sat)$/.test(key) || !val || typeof val !== 'object') return;
        const sets = {};
        if (val.sets && typeof val.sets === 'object') {
          Object.entries(val.sets).forEach(([exId, arr]) => {
            if (!EXERCISES[exId] || !Array.isArray(arr)) return;
            sets[exId] = arr.slice(0, 10).map(Boolean);
          });
        }
        const actual = {};
        if (val.actual && typeof val.actual === 'object') {
          Object.entries(val.actual).forEach(([exId, arr]) => {
            if (!EXERCISES[exId] || !Array.isArray(arr)) return;
            actual[exId] = arr.slice(0, 10).map((v) => (Number.isFinite(Number(v)) && v !== null && v !== '' ? Number(v) : null));
          });
        }
        s.workouts[key] = {
          sets,
          actual,
          painFree: val.painFree === true,
          completedAt: typeof val.completedAt === 'string' ? val.completedAt : null,
          durationSeconds: Number.isFinite(Number(val.durationSeconds)) && val.durationSeconds !== null ? Math.max(0, Math.round(Number(val.durationSeconds))) : null
        };
      });
    }

    if (raw.weekly && typeof raw.weekly === 'object') {
      Object.entries(raw.weekly).forEach(([wk, val]) => {
        const w = Number(wk);
        if (!Number.isInteger(w) || w < 1 || w > 20 || !val || typeof val !== 'object') return;
        const clean = {};
        HABITS.forEach((h) => { if (!h.auto) clean[h.id] = val[h.id] === true; });
        s.weekly[w] = clean;
      });
    }

    if (raw.checkins && typeof raw.checkins === 'object') {
      Object.entries(raw.checkins).forEach(([wk, val]) => {
        const w = Number(wk);
        if (!Number.isInteger(w) || w < 1 || w > 20 || !val || typeof val !== 'object') return;
        const energy = Number(val.energy);
        const recovery = Number(val.recovery);
        s.checkins[w] = {
          energy: Number.isInteger(energy) && energy >= 1 && energy <= 5 ? energy : null,
          recovery: Number.isInteger(recovery) && recovery >= 1 && recovery <= 5 ? recovery : null,
          note: typeof val.note === 'string' ? val.note.slice(0, 2000) : '',
          updatedAt: typeof val.updatedAt === 'string' ? val.updatedAt : null
        };
      });
    }

    if (Array.isArray(raw.milestones)) {
      s.milestones = raw.milestones.filter((m) => m && typeof m === 'object' && typeof m.title === 'string' && m.title.trim()).slice(0, 200).map((m) => ({
        id: typeof m.id === 'string' ? m.id : `m_${Math.random().toString(36).slice(2, 10)}`,
        title: m.title.trim().slice(0, 80),
        exerciseId: EXERCISES[m.exerciseId] ? m.exerciseId : '',
        value: m.value === '' || m.value == null ? '' : String(m.value).slice(0, 20),
        unit: ['reps', 'seconds', 'minutes', 'sessions', 'custom'].includes(m.unit) ? m.unit : 'custom',
        date: parseISO(m.date) ? m.date : todayISO(),
        note: typeof m.note === 'string' ? m.note.slice(0, 300) : ''
      }));
    }

    if (raw.progressions && typeof raw.progressions === 'object') {
      PHASES.forEach((p) => {
        const val = raw.progressions[p.id];
        if (!val || typeof val !== 'object') return;
        const c = val.checks && typeof val.checks === 'object' ? val.checks : {};
        s.progressions[p.id] = {
          checks: { technique: c.technique === true, painFree: c.painFree === true, ready: c.ready === true },
          difficulty: p.allowsDifficulty && Array.isArray(val.difficulty) ? [...new Set(val.difficulty.filter((d) => LAYER_IDS.has(d)))] : [],
          confirmed: val.confirmed === true,
          confirmedAt: typeof val.confirmedAt === 'string' ? val.confirmedAt : null
        };
      });
    }

    const nut = raw.nutrition && typeof raw.nutrition === 'object' ? raw.nutrition : {};
    MEAL_IDS.forEach((mealId) => {
      if (nut.plan && Array.isArray(nut.plan[mealId])) {
        s.nutrition.plan[mealId] = sanitizeItems(nut.plan[mealId], DEFAULT_PLAN[mealId]);
      }
    });
    if (nut.prices && typeof nut.prices === 'object') {
      PRICE_BOOK.forEach((p) => {
        const v = Number(nut.prices[p.id]);
        if (Number.isFinite(v) && v >= 0 && nut.prices[p.id] !== null && nut.prices[p.id] !== '') s.nutrition.prices[p.id] = Math.min(999, Math.round(v * 1000) / 1000);
      });
    }
    if (nut.logs && typeof nut.logs === 'object') {
      Object.entries(nut.logs).forEach(([date, val]) => {
        if (!parseISO(date) || !val || typeof val !== 'object') return;
        const log = defaultLog();
        MEAL_IDS.forEach((mealId) => {
          log.meals[mealId] = !!(val.meals && val.meals[mealId]);
          const swap = val.swaps && val.swaps[mealId];
          const alt = ALTERNATIVES.find((a) => a.id === swap && a.slot === mealId);
          log.swaps[mealId] = alt ? alt.id : null;
        });
        s.nutrition.logs[date] = log;
      });
    }
    if (nut.shopping && typeof nut.shopping === 'object') {
      Object.entries(nut.shopping).forEach(([wk, val]) => {
        if (!parseISO(wk) || !val || typeof val !== 'object') return;
        const clean = {};
        Object.entries(val).forEach(([itemId, checked]) => { if (PRICE_IDS.has(itemId) && checked === true) clean[itemId] = true; });
        s.nutrition.shopping[wk] = clean;
      });
    }
    return s;
  }

  function loadState() {
    let raw = null;
    try {
      raw = JSON.parse(localStorage.getItem(IT.STORAGE_KEY) || 'null');
      IT.storageAvailable = true;
    } catch (err) {
      IT.storageAvailable = false;
    }
    IT.state = normalizeState(raw);
    return IT.state;
  }

  let saveIndicatorTimer = null;
  function saveState() {
    try {
      localStorage.setItem(IT.STORAGE_KEY, JSON.stringify(IT.state));
      IT.storageAvailable = true;
    } catch (err) {
      IT.storageAvailable = false;
    }
    const el = document.getElementById('save-state');
    if (!el) return;
    const label = el.querySelector('span');
    el.classList.remove('is-saved');
    el.classList.add('is-saving');
    if (label) label.textContent = 'Saving…';
    clearTimeout(saveIndicatorTimer);
    saveIndicatorTimer = setTimeout(() => {
      el.classList.remove('is-saving');
      if (IT.storageAvailable) {
        el.classList.add('is-saved');
        if (label) label.textContent = 'Saved locally';
      } else if (label) {
        label.textContent = 'Storage unavailable';
      }
    }, 220);
  }

  /* ---------- Timers state ---------- */
  IT.timers = {
    stopwatch: { running: false, startedAt: null, elapsed: 0 },
    rest: { active: false, running: false, total: 60000, remaining: 0, endsAt: null, label: '' }
  };
  IT.durTimers = {};

  function loadTimers() {
    try {
      const raw = JSON.parse(localStorage.getItem(IT.TIMER_KEY) || 'null');
      if (raw && typeof raw === 'object') {
        const sw = raw.stopwatch || {};
        IT.timers.stopwatch = {
          running: sw.running === true,
          startedAt: Number.isFinite(Number(sw.startedAt)) ? Number(sw.startedAt) : null,
          elapsed: Number.isFinite(Number(sw.elapsed)) ? Math.max(0, Number(sw.elapsed)) : 0
        };
        const r = raw.rest || {};
        IT.timers.rest = {
          active: r.active === true,
          running: r.running === true,
          total: Number.isFinite(Number(r.total)) && r.total > 0 ? Number(r.total) : 60000,
          remaining: Number.isFinite(Number(r.remaining)) ? Math.max(0, Number(r.remaining)) : 0,
          endsAt: Number.isFinite(Number(r.endsAt)) ? Number(r.endsAt) : null,
          label: typeof r.label === 'string' ? r.label.slice(0, 40) : ''
        };
        if (IT.timers.rest.active && IT.timers.rest.running && IT.timers.rest.endsAt && IT.timers.rest.endsAt <= Date.now()) {
          IT.timers.rest.active = false;
          IT.timers.rest.running = false;
          IT.timers.rest.remaining = 0;
        }
      }
    } catch (err) { /* keep defaults */ }
  }

  function saveTimers() {
    try { localStorage.setItem(IT.TIMER_KEY, JSON.stringify(IT.timers)); } catch (err) { /* ignore timer persistence failures */ }
  }

  function stopwatchElapsed(now) {
    const sw = IT.timers.stopwatch;
    if (sw.running && sw.startedAt) return sw.elapsed + Math.max(0, (now || Date.now()) - sw.startedAt);
    return sw.elapsed;
  }

  function restRemainingMs(now) {
    const r = IT.timers.rest;
    if (!r.active) return 0;
    if (r.running && r.endsAt) return Math.max(0, r.endsAt - (now || Date.now()));
    return Math.max(0, r.remaining);
  }

  /* ---------- Program model ---------- */
  function phaseOfWeek(week) {
    const w = clampInt(week, 1, 20, 1);
    return PHASES.find((p) => w >= p.weeks[0] && w <= p.weeks[1]) || PHASES[PHASES.length - 1];
  }

  function weekStartDate(week) {
    return addDays(IT.state.settings.startDate, (clampInt(week, 1, 20, 1) - 1) * 7);
  }

  function weekEndDate(week) {
    return addDays(weekStartDate(week), 6);
  }

  function dateFor(week, dayId) {
    const day = DAYS[dayId];
    return addDays(weekStartDate(week), day ? day.index : 0);
  }

  function currentContext() {
    const today = todayISO();
    const start = IT.state.settings.startDate;
    const diff = diffDays(start, today);
    let week = 1;
    let beforeStart = false;
    let afterProgram = false;
    if (diff < 0) {
      beforeStart = true;
    } else {
      const w = Math.floor(diff / 7) + 1;
      if (w > 20) { week = 20; afterProgram = true; } else { week = w; }
    }
    return {
      today, start, diff, week, beforeStart, afterProgram,
      todayDayId: DAY_ORDER[weekdayIndex(today)],
      todayIndex: weekdayIndex(today),
      weekStart: weekStartDate(week),
      weekEnd: weekEndDate(week)
    };
  }

  function sessionKey(week, dayId) {
    return `${week}-${dayId}`;
  }

  function targetOf(block) {
    if (block.kind === 'duration') {
      if (block.targetDisplay) return block.targetDisplay;
      return block.sets > 1 ? `${block.sets} × ${block.seconds} seconds` : fmtDurationShort(block.seconds);
    }
    return `${block.sets} × ${block.reps}`;
  }

  function getProgression(phaseId) {
    const p = PHASES.find((x) => x.id === Number(phaseId));
    const raw = IT.state.progressions[phaseId] || {};
    const c = raw.checks || {};
    const checks = { technique: c.technique === true, painFree: c.painFree === true, ready: c.ready === true };
    const difficulty = p && p.allowsDifficulty && Array.isArray(raw.difficulty) ? raw.difficulty.filter((d) => LAYER_IDS.has(d)) : [];
    return {
      checks, difficulty,
      confirmed: raw.confirmed === true,
      confirmedAt: raw.confirmedAt || null,
      allChecked: checks.technique && checks.painFree && checks.ready
    };
  }

  function activeLayersForWeek(week) {
    const phase = phaseOfWeek(week);
    const prog = getProgression(phase.id);
    return prog.confirmed && phase.allowsDifficulty ? prog.difficulty : [];
  }

  function layerCueFor(block, week) {
    const layers = activeLayersForWeek(week);
    if (!layers.length) return '';
    const cues = [];
    if (layers.includes('tempo') && block.isLowerBody && block.kind === 'reps') cues.push('Approved layer: 3-second lowering');
    if (layers.includes('pause') && ['squats', 'split-squats', 'reverse-lunges', 'glute-bridges'].includes(block.id)) cues.push('Approved layer: 2-second pause');
    if (layers.includes('walk') && block.id === 'brisk-walking') cues.push('Approved layer: +5 min walk (aim for 20 min)');
    return cues.join(' · ');
  }

  function durationInitialSeconds(block, week) {
    let sec = block.seconds || 0;
    if (block.id === 'brisk-walking' && activeLayersForWeek(week).includes('walk')) sec += 300;
    return sec;
  }

  function getBlocks(week, dayId) {
    const chain = SCHEDULE[dayId];
    if (!chain) return [];
    const session = IT.state.workouts[sessionKey(week, dayId)];
    const cleared = !!IT.state.settings.shoulderCleared;
    const painFree = !!(session && session.painFree);
    return chain.map((b) => {
      const ex = EXERCISES[b.id];
      let lock = null;
      if (b.gated) {
        if (!cleared) lock = 'clearance';
        else if (!painFree) lock = 'pain';
      }
      const block = Object.assign({}, b, ex, {
        exId: b.id, target: targetOf(b), gated: !!b.gated, lock, active: !lock
      });
      block.layerCue = layerCueFor(block, week);
      return block;
    });
  }

  function getSessionStats(week, dayId) {
    const key = sessionKey(week, dayId);
    const session = IT.state.workouts[key];
    const rawBlocks = getBlocks(week, dayId);
    let totalSets = 0, doneSets = 0, activeExercises = 0, completedExercises = 0, lockedExercises = 0;
    const blocks = rawBlocks.map((b) => {
      const stored = session && session.sets ? session.sets[b.id] : null;
      const flags = Array.from({ length: b.sets }, (_, i) => (b.active && stored ? !!stored[i] : false));
      const done = flags.filter(Boolean).length;
      const complete = b.active && done === b.sets;
      if (b.active) {
        activeExercises += 1;
        totalSets += b.sets;
        doneSets += done;
        if (complete) completedExercises += 1;
      } else {
        lockedExercises += 1;
      }
      return Object.assign({}, b, { flags, doneSets: done, complete });
    });
    const pct = totalSets ? Math.round((doneSets / totalSets) * 100) : 0;
    const complete = totalSets > 0 && doneSets === totalSets;
    return {
      key, week, dayId, blocks,
      totalSets, doneSets, activeExercises, completedExercises, lockedExercises,
      pct, complete,
      completedAt: complete && session ? session.completedAt : null
    };
  }

  function reconcileSession(week, dayId) {
    const key = sessionKey(week, dayId);
    const stats = getSessionStats(week, dayId);
    const session = IT.state.workouts[key];
    if (stats.complete) {
      if (session && !session.completedAt) session.completedAt = new Date().toISOString();
    } else if (session && session.completedAt) {
      session.completedAt = null;
    }
  }

  function buildSessionSummary(week, dayId, today) {
    const stats = getSessionStats(week, dayId);
    const day = DAYS[dayId];
    const date = dateFor(week, dayId);
    const ref = today || todayISO();
    let status = 'upcoming';
    if (stats.complete) status = 'completed';
    else if (date < ref) status = 'missed';
    else if (date === ref) status = 'today';
    const session = IT.state.workouts[sessionKey(week, dayId)];
    return Object.assign({}, stats, {
      dayId, day, date, title: day.title, subtitle: day.subtitle || '', status, phase: phaseOfWeek(week),
      durationSeconds: stats.complete && session && session.durationSeconds ? session.durationSeconds : null
    });
  }

  function getAllSessions() {
    const today = todayISO();
    const out = [];
    for (let w = 1; w <= 20; w += 1) {
      TRAINING_DAYS.forEach((d) => out.push(buildSessionSummary(w, d, today)));
    }
    return out;
  }

  function getStreaks() {
    const today = todayISO();
    let run = 0, best = 0;
    const sessions = getAllSessions();
    for (const s of sessions) {
      if (s.complete) {
        run += 1;
        if (run > best) best = run;
      } else if (s.date < today) {
        run = 0;
      } else if (s.date === today) {
        /* today's session gets grace until the day ends */
      } else {
        break;
      }
    }
    return { current: run, best };
  }

  function getHabitStats(week) {
    const w = clampInt(week, 1, 20, 1);
    const saved = IT.state.weekly[w] || {};
    let checked = 0;
    HABITS.forEach((h) => {
      if (!h.auto && saved[h.id] === true) checked += 1;
    });
    const sessions = TRAINING_DAYS.map((d) => getSessionStats(w, d));
    const sessionsDone = sessions.filter((s) => s.complete).length;
    const sessionsItem = sessionsDone === TRAINING_DAYS.length;
    const totalChecked = checked + (sessionsItem ? 1 : 0);
    return {
      checked, manualChecked: checked, sessionsDone, sessionsItem,
      totalChecked, totalItems: HABITS.length,
      pct: Math.round((totalChecked / HABITS.length) * 100)
    };
  }

  function getWeekStats(week) {
    const w = clampInt(week, 1, 20, 1);
    const today = todayISO();
    const sessions = TRAINING_DAYS.map((d) => buildSessionSummary(w, d, today));
    const completed = sessions.filter((s) => s.status === 'completed').length;
    const missed = sessions.filter((s) => s.status === 'missed').length;
    const upcoming = sessions.filter((s) => s.status === 'upcoming').length;
    const todayPending = sessions.filter((s) => s.status === 'today').length;
    const doneSets = sessions.reduce((sum, s) => sum + s.doneSets, 0);
    const totalSets = sessions.reduce((sum, s) => sum + s.totalSets, 0);
    const habit = getHabitStats(w);
    return {
      week: w, sessions, completed, missed, upcoming, todayPending,
      doneSets, totalSets,
      pct: Math.round((completed / TRAINING_DAYS.length) * 100),
      setPct: totalSets ? Math.round((doneSets / totalSets) * 100) : 0,
      habit,
      start: weekStartDate(w), end: weekEndDate(w),
      phase: phaseOfWeek(w)
    };
  }

  function getOverallStats() {
    let completed = 0, missed = 0, totalSets = 0, doneSets = 0;
    const perPhase = {};
    PHASES.forEach((p) => { perPhase[p.id] = { completed: 0, total: 16, weeksFull: 0 }; });
    for (let w = 1; w <= 20; w += 1) {
      const ws = getWeekStats(w);
      completed += ws.completed;
      missed += ws.missed;
      totalSets += ws.totalSets;
      doneSets += ws.doneSets;
      const pid = ws.phase.id;
      perPhase[pid].completed += ws.completed;
      if (ws.completed === 4) perPhase[pid].weeksFull += 1;
    }
    const totalSessions = 80;
    return {
      completed, missed, remaining: totalSessions - completed,
      pct: Math.round((completed / totalSessions) * 100),
      setPct: totalSets ? Math.round((doneSets / totalSets) * 100) : 0,
      doneSets, totalSets, perPhase
    };
  }

  function getPhaseStats(phaseId) {
    const phase = PHASES.find((p) => p.id === Number(phaseId)) || PHASES[0];
    const weeks = [];
    for (let w = phase.weeks[0]; w <= phase.weeks[1]; w += 1) weeks.push(getWeekStats(w));
    const completed = weeks.reduce((sum, x) => sum + x.completed, 0);
    const missed = weeks.reduce((sum, x) => sum + x.missed, 0);
    const weeksFull = weeks.filter((x) => x.completed === 4).length;
    const weeksStarted = weeks.filter((x) => x.doneSets > 0 || x.completed > 0).length;
    const habitAvg = Math.round(weeks.reduce((sum, x) => sum + x.habit.pct, 0) / weeks.length);
    return {
      phase, weeks, completed, total: 16, pct: Math.round((completed / 16) * 100),
      missed, weeksFull, weeksStarted, habitAvg,
      start: weekStartDate(phase.weeks[0]), end: weekEndDate(phase.weeks[1])
    };
  }

  function getNextWorkout() {
    const today = todayISO();
    return getAllSessions().find((s) => s.date >= today && !s.complete) || null;
  }

  function getDefaultWorkoutSelection() {
    const all = getAllSessions();
    const today = todayISO();
    const upcoming = all.find((s) => s.date >= today && !s.complete);
    if (upcoming) return { week: upcoming.week, dayId: upcoming.dayId };
    const openPast = all.find((s) => !s.complete);
    if (openPast) return { week: openPast.week, dayId: openPast.dayId };
    const ctx = currentContext();
    return { week: ctx.week, dayId: 'mon' };
  }

  function getDefaultDayForWeek(week) {
    const today = todayISO();
    const sessions = TRAINING_DAYS.map((d) => buildSessionSummary(week, d, today));
    const exactToday = sessions.find((s) => s.date === today && !s.complete);
    if (exactToday) return exactToday.dayId;
    const firstOpen = sessions.find((s) => !s.complete);
    return firstOpen ? firstOpen.dayId : 'mon';
  }

  /* ---------- Nutrition model ---------- */
  function altById(id) {
    return ALTERNATIVES.find((a) => a.id === id) || null;
  }

  function priceOf(itemId) {
    const v = Number(IT.state.nutrition.prices[itemId]);
    return Number.isFinite(v) && v >= 0 ? v : 0;
  }

  function priceName(itemId) {
    const found = PRICE_BOOK.find((p) => p.id === itemId);
    return found ? found.name : itemId;
  }

  function itemsCost(items) {
    return (items || []).reduce((sum, it) => sum + priceOf(it.id) * (Number(it.qty) || 0), 0);
  }

  function altCost(alt) {
    return alt ? itemsCost(alt.items) : 0;
  }

  function getLog(date) {
    return IT.state.nutrition.logs[date] || defaultLog();
  }

  function ensureLog(date) {
    if (!IT.state.nutrition.logs[date]) IT.state.nutrition.logs[date] = defaultLog();
    return IT.state.nutrition.logs[date];
  }

  function getDayMeal(date, mealId) {
    const meta = MEALS.find((m) => m.id === mealId);
    const log = getLog(date);
    const swap = log.swaps ? log.swaps[mealId] : null;
    const alt = swap ? altById(swap) : null;
    if (alt && alt.slot === mealId) {
      return {
        mealId, meta, swapped: true, alt,
        name: alt.name, description: alt.description, items: alt.items,
        cost: altCost(alt), checked: !!(log.meals && log.meals[mealId])
      };
    }
    const items = IT.state.nutrition.plan[mealId] || [];
    return {
      mealId, meta, swapped: false, alt: null,
      name: meta.name, description: meta.note, items,
      cost: itemsCost(items), checked: !!(log.meals && log.meals[mealId])
    };
  }

  function getDayMeals(date) {
    return MEALS.map((m) => getDayMeal(date, m.id));
  }

  function getDayMealStats(date) {
    const meals = getDayMeals(date);
    const checked = meals.filter((m) => m.checked).length;
    const cost = meals.reduce((sum, m) => sum + m.cost, 0);
    return { meals, checked, total: meals.length, cost, avgPerMeal: cost / meals.length };
  }

  function weekDatesFor(date) {
    const mon = mondayOf(date);
    return Array.from({ length: 7 }, (_, i) => addDays(mon, i));
  }

  function weekLabelForDate(date) {
    const n = Math.floor(diffDays(IT.state.settings.startDate, mondayOf(date)) / 7) + 1;
    return n >= 1 && n <= 20 ? `Week ${n}` : `Week of ${fmtShort(mondayOf(date))}`;
  }

  function buildShoppingList(date) {
    const agg = new Map();
    let cost = 0;
    weekDatesFor(date).forEach((d) => {
      MEALS.forEach((m) => {
        const dm = getDayMeal(d, m.id);
        cost += dm.cost;
        dm.items.forEach((it) => {
          const prev = agg.get(it.id) || { id: it.id, name: priceName(it.id), qty: 0, unit: it.unit };
          prev.qty += Number(it.qty) || 0;
          agg.set(it.id, prev);
        });
      });
    });
    const items = Array.from(agg.values()).map((it) => ({
      id: it.id, name: it.name, qty: it.qty, unit: it.unit, est: it.qty * priceOf(it.id)
    }));
    items.sort((a, b) => a.name.localeCompare(b.name));
    return { items, cost, start: mondayOf(date), end: addDays(mondayOf(date), 6), key: mondayOf(date), weekLabel: weekLabelForDate(date) };
  }

  /* ---------- Library helpers ---------- */
  function getExerciseTargets(exId) {
    const out = [];
    TRAINING_DAYS.forEach((dayId) => {
      (SCHEDULE[dayId] || []).forEach((b) => {
        if (b.id !== exId) return;
        const target = targetOf(b);
        const existing = out.find((o) => o.target === target);
        if (existing) existing.days.push(dayId);
        else out.push({ target, days: [dayId] });
      });
    });
    return out;
  }

  function getLibraryList() {
    return Object.keys(EXERCISES).map((id) => {
      const ex = EXERCISES[id];
      const targets = getExerciseTargets(id);
      return Object.assign({ id }, ex, { targets });
    });
  }

  /* ---------- Export ---------- */
  Object.assign(IT, {
    esc, icon, clampInt, deepCopy,
    parseISO, toISO, todayISO, addDays, diffDays, weekdayIndex, mondayOf, nextMondayOrToday,
    fmtShort, fmtDayDate, fmtDateLong, fmtMonthDay, fmtRange, fmtStamp, fmtClock, fmtDurationShort, fmtQty, fmtTND,
    actualUnit, actualValueFromInput,
    freshState, normalizeState, loadState, saveState, priceDefaults, defaultLog,
    loadTimers, saveTimers, stopwatchElapsed, restRemainingMs,
    phaseOfWeek, weekStartDate, weekEndDate, dateFor, currentContext, sessionKey, targetOf,
    getProgression, activeLayersForWeek, layerCueFor, durationInitialSeconds,
    getBlocks, getSessionStats, reconcileSession, buildSessionSummary, getAllSessions,
    getStreaks, getHabitStats, getWeekStats, getOverallStats, getPhaseStats,
    getNextWorkout, getDefaultWorkoutSelection, getDefaultDayForWeek,
    altById, priceOf, priceName, itemsCost, altCost, getLog, ensureLog, getDayMeal, getDayMeals, getDayMealStats,
    weekDatesFor, weekLabelForDate, buildShoppingList,
    getExerciseTargets, getLibraryList
  });
