(function () {
  'use strict';

  const D = window.IRON_DATA;
  const IT = window.IRON;
  const V = IT.v;
  const { DAYS, SCHEDULE, TRAINING_DAYS, MEALS, HABITS, PRICE_BOOK, PHASES, EXERCISES, DIFFICULTY_LAYERS } = D;

  IT.ui = {
    librarySearch: '',
    libraryCategory: 'All',
    historyFilter: 'all',
    editMeal: null,
    nutritionFilter: 'all',
    pricesOpen: false,
    modal: null
  };

  const VIEWS = {
    dashboard: { title: 'Dashboard', kicker: 'Overview' },
    workout: { title: 'Workout', kicker: 'Training floor' },
    weekly: { title: 'Weekly tracker', kicker: 'Habits & consistency' },
    program: { title: '20-week plan', kicker: 'Five months, one build' },
    nutrition: { title: 'Nutrition', kicker: 'Fuel for the work' },
    progress: { title: 'Progress', kicker: 'Real progress only' },
    library: { title: 'Exercise library', kicker: 'Zero equipment' },
    settings: { title: 'Settings', kicker: 'Make it yours' }
  };

  let currentRoute = { view: 'dashboard', params: {} };
  let modalReturnFocus = null;
  let tickHandle = null;
  let reminderHandle = null;

  function pad2(n) {
    return String(n).padStart(2, '0');
  }

  function $(id) {
    return document.getElementById(id);
  }

  /* ---------- Toasts ---------- */
  function toast(message, tone) {
    const root = $('toast-root');
    if (!root) return;
    while (root.children.length >= 4) root.removeChild(root.firstChild);
    const el = document.createElement('div');
    el.className = `toast ${tone ? `toast-${tone}` : ''}`;
    el.setAttribute('role', 'status');
    el.innerHTML = `<span class="toast-dot"></span><span class="toast-text">${IT.esc(message)}</span><button type="button" class="toast-x" aria-label="Dismiss">${IT.icon('x')}</button>`;
    root.appendChild(el);
    requestAnimationFrame(() => el.classList.add('is-in'));
    const remove = () => {
      el.classList.remove('is-in');
      setTimeout(() => { if (el.parentNode) el.parentNode.removeChild(el); }, 260);
    };
    const timer = setTimeout(remove, tone === 'error' ? 4800 : 3200);
    const btn = el.querySelector('.toast-x');
    if (btn) btn.addEventListener('click', () => { clearTimeout(timer); remove(); });
  }

  /* ---------- Audio & notifications ---------- */
  let audioCtx = null;

  function getAudio() {
    if (!IT.state.settings.sound) return null;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      if (!audioCtx) audioCtx = new AC();
      if (audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});
      return audioCtx;
    } catch (err) {
      return null;
    }
  }

  function beep() {
    const ctx = getAudio();
    if (!ctx) return;
    try {
      const now = ctx.currentTime;
      [880, 1174.66].forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.value = freq;
        const start = now + i * 0.2;
        gain.gain.setValueAtTime(0.0001, start);
        gain.gain.exponentialRampToValueAtTime(0.2, start + 0.025);
        gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.18);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(start);
        osc.stop(start + 0.22);
      });
    } catch (err) { /* audio is optional */ }
  }

  function notifPerm() {
    if (typeof window === 'undefined' || !('Notification' in window)) return 'unsupported';
    return Notification.permission;
  }

  function requestNotifPermission() {
    return new Promise((resolve) => {
      if (!('Notification' in window)) { resolve('unsupported'); return; }
      if (Notification.permission !== 'default') { resolve(Notification.permission); return; }
      try {
        const maybe = Notification.requestPermission((res) => resolve(res || Notification.permission));
        if (maybe && typeof maybe.then === 'function') {
          maybe.then((res) => resolve(res)).catch(() => resolve(Notification.permission));
        }
      } catch (err) {
        resolve(Notification.permission);
      }
    });
  }

  function showNotification(title, body) {
    if (notifPerm() !== 'granted') return false;
    try {
      const n = new Notification(title, { body, tag: 'iron-track-alert' });
      n.onclick = () => {
        try { window.focus(); n.close(); } catch (err) { /* ignore */ }
      };
      setTimeout(() => { try { n.close(); } catch (err) { /* ignore */ } }, 9000);
      return true;
    } catch (err) {
      return false;
    }
  }

  function notify(title, body) {
    if (!IT.state.settings.notifications) return;
    showNotification(title, body);
  }

  function checkReminder() {
    const s = IT.state.settings;
    if (!s.reminderEnabled || !s.notifications) return;
    if (notifPerm() !== 'granted') return;
    const now = new Date();
    const hhmm = `${pad2(now.getHours())}:${pad2(now.getMinutes())}`;
    const today = IT.todayISO();
    if (IT.state.lastReminderDate === today) return;
    if (hhmm < s.reminderTime) return;
    IT.state.lastReminderDate = today;
    IT.saveState();
    const next = IT.getNextWorkout();
    const body = next
      ? `Next session: ${next.day.title}${next.day.subtitle ? ` (${next.day.subtitle})` : ''} · Week ${next.week}. Your workout is ready when you are.`
      : 'Open IRON TRACK to review your week. Every session is logged or open in the plan.';
    showNotification('IRON TRACK · Daily reminder', body);
    beep();
    toast('Daily training reminder sent.', 'info');
  }

  /* ---------- Routing ---------- */
  function parseHash(fix) {
    const raw = (location.hash || '').replace(/^#\/?/, '');
    const qIndex = raw.indexOf('?');
    const pathPart = qIndex >= 0 ? raw.slice(0, qIndex) : raw;
    const queryPart = qIndex >= 0 ? raw.slice(qIndex + 1) : '';
    const view = (pathPart.split('/')[0] || '').trim();
    const params = {};
    new URLSearchParams(queryPart).forEach((v, k) => { params[k] = v; });
    if (!VIEWS[view]) {
      if (fix) {
        try { history.replaceState(null, '', '#/dashboard'); }
        catch (err) { location.hash = '#/dashboard'; }
      }
      return { view: 'dashboard', params: {} };
    }
    return { view, params };
  }

  function navigate(hash) {
    if (location.hash === hash) {
      render({ scrollTop: true });
    } else {
      location.hash = hash;
    }
  }

  function onRouteChange() {
    const prevView = currentRoute.view;
    const prevKey = JSON.stringify(currentRoute);
    currentRoute = parseHash(true);
    IT.ui.editMeal = null;
    closeSidebar();
    if (IT.ui.modal) {
      IT.ui.modal = null;
      modalReturnFocus = null;
      renderModal();
    }
    render({
      scrollTop: true,
      animate: prevView !== currentRoute.view,
      viewChanged: prevView !== currentRoute.view || prevKey !== JSON.stringify(currentRoute)
    });
  }

  /* ---------- Rendering ---------- */
  function captureFocus() {
    const ae = document.activeElement;
    const page = $('page');
    if (!ae || !page || !page.contains(ae)) return null;
    const fid = ae.dataset ? ae.dataset.focusId : '';
    const id = ae.id || '';
    if (!fid && !id) return null;
    let start = null;
    let end = null;
    const tag = ae.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA') {
      const type = (ae.getAttribute('type') || '').toLowerCase();
      if (tag === 'TEXTAREA' || ['text', 'search', 'number', 'email', 'tel', 'url', 'password'].includes(type)) {
        try { start = ae.selectionStart; end = ae.selectionEnd; } catch (err) { start = null; end = null; }
      }
    }
    return { fid, id, start, end };
  }

  function restoreFocus(f) {
    if (!f) return;
    const page = $('page');
    if (!page) return;
    let el = null;
    if (f.fid) {
      el = Array.from(page.querySelectorAll('[data-focus-id]')).find((x) => x.dataset.focusId === f.fid) || null;
    }
    if (!el && f.id) el = document.getElementById(f.id);
    if (!el || el.disabled) return;
    try { el.focus({ preventScroll: true }); } catch (err) { try { el.focus(); } catch (e2) { /* ignore */ } }
    if (f.start != null && f.start >= 0) {
      try { el.setSelectionRange(f.start, f.end); } catch (err) { /* non-text inputs */ }
    }
  }

  function renderView(route) {
    switch (route.view) {
      case 'dashboard': return V.renderDashboard(route.params);
      case 'workout': return V.renderWorkout(route.params);
      case 'weekly': return V.renderWeekly(route.params);
      case 'program': return V.renderProgram(route.params);
      case 'nutrition': return V.renderNutrition(route.params);
      case 'progress': return V.renderProgress(route.params);
      case 'library': return V.renderLibrary(route.params);
      case 'settings': return V.renderSettings(route.params);
      default: return V.renderDashboard(route.params);
    }
  }

  function render(opts) {
    opts = opts || {};
    const page = $('page');
    if (!page) return;
    const scrollY = window.scrollY || window.pageYOffset || 0;
    const focused = opts.scrollTop ? null : captureFocus();
    let html = '';
    try {
      html = renderView(currentRoute);
    } catch (err) {
      console.error('IRON TRACK render error:', err);
      html = `<div class="card empty-state render-error"><span class="empty-icon">${IT.icon('alert')}</span><h4>Something went wrong while drawing this page</h4><p>${IT.esc(err && err.message ? err.message : 'Unknown error')}</p><button type="button" class="btn btn-primary btn-sm" data-action="reload-app">${IT.icon('rotate')} Reload view</button></div>`;
    }
    page.innerHTML = html;
    renderChrome();
    if (opts.scrollTop) {
      try { window.scrollTo(0, 0); } catch (err) { /* ignore */ }
      try { page.focus({ preventScroll: true }); } catch (err) { /* ignore */ }
    } else {
      try { window.scrollTo(0, scrollY); } catch (err) { /* ignore */ }
      restoreFocus(focused);
    }
    if (opts.animate) {
      page.classList.remove('route-enter');
      void page.offsetWidth;
      page.classList.add('route-enter');
    }
  }

  function initialsOf(name) {
    const parts = String(name || '').trim().split(/\s+/).filter(Boolean);
    if (!parts.length) return '';
    return (parts[0][0] + (parts[1] ? parts[1][0] : '')).toUpperCase();
  }

  function updateMiniTimer(now) {
    const mini = $('timer-mini');
    const btn = document.querySelector('.timer-btn');
    const r = IT.timers.rest;
    const sw = IT.timers.stopwatch;
    const elapsed = IT.stopwatchElapsed(now || Date.now());
    let text = '';
    let mode = '';
    if (r.active) {
      text = IT.fmtClock(Math.ceil(IT.restRemainingMs(now || Date.now()) / 1000));
      mode = 'rest';
    } else if (sw.running || elapsed > 0) {
      text = IT.fmtClock(Math.floor(elapsed / 1000));
      mode = 'stopwatch';
    }
    if (mini) {
      mini.textContent = text;
      mini.classList.toggle('is-rest', mode === 'rest');
    }
    if (btn) {
      btn.classList.toggle('is-active', !!text);
      btn.classList.toggle('is-running', !!(sw.running || (r.active && r.running)));
    }
  }

  function renderChrome() {
    const meta = VIEWS[currentRoute.view] || VIEWS.dashboard;
    const titleEl = $('topbar-title');
    const kickerEl = $('topbar-kicker');
    if (titleEl) titleEl.textContent = meta.title;
    if (kickerEl) kickerEl.textContent = meta.kicker;
    document.title = `${meta.title} · IRON TRACK — 20 Week Program`;

    document.querySelectorAll('[data-nav]').forEach((a) => {
      const active = a.dataset.nav === currentRoute.view;
      a.classList.toggle('is-active', active);
      if (active) a.setAttribute('aria-current', 'page');
      else a.removeAttribute('aria-current');
    });
    const moreBtn = document.querySelector('.mobile-nav [data-action="open-sidebar"]');
    if (moreBtn) {
      const coreViews = ['dashboard', 'workout', 'weekly', 'nutrition'];
      const active = !coreViews.includes(currentRoute.view);
      moreBtn.classList.toggle('is-active', active);
      if (active) moreBtn.setAttribute('aria-current', 'page');
      else moreBtn.removeAttribute('aria-current');
    }

    const S = IT.state;
    const ctx = IT.currentContext();
    const phase = IT.phaseOfWeek(ctx.week);
    const ps = IT.getPhaseStats(phase.id);
    const s = S.settings;

    const weekPill = $('topbar-week');
    if (weekPill) {
      weekPill.href = V.hashFor('program', { week: ctx.week, phase: phase.id });
      weekPill.innerHTML = `${IT.icon('calendar')}<span>Week ${pad2(ctx.week)} / 20</span>`;
    }

    const initials = initialsOf(s.name);
    const avatar = $('topbar-avatar');
    if (avatar) {
      avatar.innerHTML = initials ? `<span class="avatar-initials">${IT.esc(initials)}</span>` : IT.icon('user');
      avatar.setAttribute('aria-label', s.name ? `Open settings for ${s.name}` : 'Open profile settings');
    }

    const sidebarPhase = $('sidebar-phase');
    if (sidebarPhase) {
      sidebarPhase.innerHTML = `<div class="phase-mini-top"><span>${IT.icon('map')} ${IT.esc(phase.month)}</span><strong>Week ${ctx.week}</strong></div>
        <div class="phase-mini-name">${IT.esc(phase.short)}</div>
        ${V.pbar(ps.pct, { label: 'Current phase completion' })}
        <div class="phase-mini-foot"><span>Weeks ${phase.weeks[0]}–${phase.weeks[1]}</span><span>${ps.completed}/16 done</span></div>`;
    }

    const sidebarProfile = $('sidebar-profile');
    if (sidebarProfile) {
      sidebarProfile.innerHTML = `<span class="profile-avatar">${initials ? IT.esc(initials) : IT.icon('user')}</span>
        <span class="profile-copy"><strong>${IT.esc(s.name || 'Athlete')}</strong><span>${IT.esc(phase.month)} · Week ${ctx.week} · Settings</span></span>
        ${IT.icon('chevronRight')}`;
    }

    const badgeWorkout = $('nav-badge-workout');
    if (badgeWorkout) {
      const next = IT.getNextWorkout();
      badgeWorkout.textContent = next ? (next.date === ctx.today ? 'Today' : DAYS[next.dayId].short) : '';
      badgeWorkout.classList.toggle('is-today', !!(next && next.date === ctx.today));
    }
    const badgeNutrition = $('nav-badge-nutrition');
    if (badgeNutrition) {
      const ds = IT.getDayMealStats(ctx.today);
      badgeNutrition.textContent = `${ds.checked}/4`;
      badgeNutrition.classList.toggle('is-done', ds.checked === 4);
    }

    const bellBtn = document.querySelector('.topbar-actions [data-action="open-reminders"]');
    if (bellBtn) {
      const on = !!(s.reminderEnabled && s.notifications && notifPerm() === 'granted');
      bellBtn.classList.toggle('has-dot', on);
      bellBtn.title = on ? `Daily reminder on · ${s.reminderTime}` : 'Notification reminders';
    }

    const saveEl = $('save-state');
    if (saveEl && !IT.storageAvailable) {
      const label = saveEl.querySelector('span');
      saveEl.classList.remove('is-saving');
      if (label) label.textContent = 'Storage unavailable';
    }

    updateMiniTimer();
    syncRestUi();
  }

  /* ---------- Timers ---------- */
  function restDefaults() {
    return { active: false, running: false, total: 60000, remaining: 0, endsAt: null, label: '' };
  }

  function syncRestUi() {
    const r = IT.timers.rest;
    const rem = IT.restRemainingMs();
    const secs = Math.ceil(rem / 1000);
    document.querySelectorAll('[data-rest-time]').forEach((el) => {
      const t = IT.fmtClock(secs);
      if (el.textContent !== t) el.textContent = t;
    });
    const pct = r.active ? Math.max(0, Math.min(100, (rem / (r.total || 1)) * 100)) : 0;
    document.querySelectorAll('[data-rest-bar], [data-rest-modal-bar]').forEach((el) => {
      el.style.width = `${pct}%`;
    });
  }

  function renderDock() {
    let dock = $('rest-dock');
    if (!dock) {
      dock = document.createElement('div');
      dock.id = 'rest-dock';
      dock.className = 'rest-dock';
      dock.setAttribute('aria-live', 'polite');
      document.body.appendChild(dock);
    }
    const r = IT.timers.rest;
    if (!r.active) {
      dock.classList.remove('is-active');
      dock.innerHTML = '';
      dock.dataset.label = '';
      return;
    }
    dock.classList.add('is-active');
    const signature = `${r.label}|${r.running ? 'run' : 'pause'}`;
    if (dock.dataset.signature !== signature) {
      dock.dataset.signature = signature;
      dock.innerHTML = `<div class="rest-dock-inner">
        <span class="rest-dock-icon">${IT.icon('timer')}</span>
        <div class="rest-dock-main">
          <div class="rest-dock-head"><strong>${IT.esc(r.label || 'Rest')}</strong><span>${r.running ? 'Resting' : 'Paused'}</span></div>
          <div class="pbar pbar-sm"><span data-rest-bar></span></div>
        </div>
        <strong class="rest-dock-time" data-rest-time>${IT.fmtClock(Math.ceil(IT.restRemainingMs() / 1000))}</strong>
        <div class="rest-dock-actions">
          <button type="button" class="btn btn-ghost btn-sm rest-dock-add" data-action="rest-add" aria-label="Add 15 seconds">+15s</button>
          <button type="button" class="btn btn-primary btn-sm" data-action="rest-toggle" data-focus-id="dock-rest-toggle" aria-label="${r.running ? 'Pause rest timer' : 'Resume rest timer'}">${IT.icon(r.running ? 'pause' : 'play')} ${r.running ? 'Pause' : 'Resume'}</button>
          <button type="button" class="btn btn-secondary btn-sm" data-action="rest-skip" data-focus-id="dock-rest-skip" aria-label="Skip rest">Skip</button>
        </div>
      </div>`;
    }
    syncRestUi();
  }

  function rerenderTimerModal() {
    if (IT.ui.modal && IT.ui.modal.type === 'timer') renderModal();
  }

  function startRest(seconds, label) {
    const sec = Math.max(5, Math.min(900, Math.round(Number(seconds) || 60)));
    const total = sec * 1000;
    IT.timers.rest = {
      active: true,
      running: true,
      total,
      remaining: total,
      endsAt: Date.now() + total,
      label: String(label || 'Rest').slice(0, 40)
    };
    IT.saveTimers();
    renderDock();
    rerenderTimerModal();
  }

  function stopRestSilently() {
    if (!IT.timers.rest.active) return;
    IT.timers.rest = Object.assign(restDefaults(), { total: IT.timers.rest.total || 60000 });
    IT.saveTimers();
    renderDock();
    syncRestUi();
    rerenderTimerModal();
  }

  function finishRest() {
    const label = IT.timers.rest.label;
    IT.timers.rest = Object.assign(restDefaults(), { total: IT.timers.rest.total || 60000 });
    IT.saveTimers();
    renderDock();
    syncRestUi();
    rerenderTimerModal();
    beep();
    notify('Rest complete', label ? `Time to get back to ${label}.` : 'Time to get back to your set.');
    toast(label ? `Rest complete — back to ${label}.` : 'Rest complete — back to your set.', 'success');
  }

  function pauseRest() {
    const r = IT.timers.rest;
    if (!r.active || !r.running) return;
    r.remaining = IT.restRemainingMs();
    r.running = false;
    r.endsAt = null;
    IT.saveTimers();
    renderDock();
    syncRestUi();
    rerenderTimerModal();
  }

  function resumeRest() {
    const r = IT.timers.rest;
    if (!r.active) return;
    if (r.remaining <= 0) r.remaining = r.total;
    r.running = true;
    r.endsAt = Date.now() + r.remaining;
    IT.saveTimers();
    renderDock();
    syncRestUi();
    rerenderTimerModal();
  }

  function addRest(ms) {
    const r = IT.timers.rest;
    if (!r.active) return;
    const add = ms || 15000;
    if (r.running) {
      const rem = IT.restRemainingMs();
      r.remaining = rem + add;
      r.endsAt = Date.now() + r.remaining;
      r.total = Math.max(r.total, r.remaining);
    } else {
      r.remaining += add;
      r.total = Math.max(r.total, r.remaining);
    }
    IT.saveTimers();
    renderDock();
    syncRestUi();
    rerenderTimerModal();
  }

  function skipRest() {
    if (!IT.timers.rest.active) return;
    stopRestSilently();
    toast('Rest skipped — continue when ready.', 'info');
  }

  function toggleStopwatch() {
    const sw = IT.timers.stopwatch;
    if (sw.running) {
      sw.elapsed = IT.stopwatchElapsed();
      sw.running = false;
      sw.startedAt = null;
    } else {
      sw.running = true;
      sw.startedAt = Date.now();
    }
    IT.saveTimers();
    render();
    rerenderTimerModal();
    updateMiniTimer();
  }

  function resetStopwatch() {
    IT.timers.stopwatch = { running: false, startedAt: null, elapsed: 0 };
    IT.saveTimers();
    render();
    rerenderTimerModal();
    updateMiniTimer();
  }

  function updateDurDom(key, finishedNow) {
    const t = IT.durTimers[key];
    if (!t) return;
    const panel = document.querySelector(`[data-dur-panel="${key}"]`);
    if (!panel) return;
    const total = t.total || 1;
    const pct = Math.max(0, Math.min(100, (t.remaining / total) * 100));
    const timeEl = panel.querySelector('[data-dur-time]');
    if (timeEl) {
      const txt = IT.fmtClock(Math.ceil(t.remaining / 1000));
      if (timeEl.textContent !== txt) timeEl.textContent = txt;
    }
    const bar = panel.querySelector('[data-dur-bar]');
    if (bar) bar.style.width = `${pct}%`;
    if (finishedNow) {
      panel.classList.remove('is-running');
      panel.classList.add('is-finished');
      const top = panel.querySelector('.dur-clock-top');
      if (top) {
        const old = top.querySelector('.live-tag, .pill');
        const pillHtml = `<span class="pill pill-green">${IT.icon('check')} Time’s up</span>`;
        if (old) old.outerHTML = pillHtml;
        else top.insertAdjacentHTML('beforeend', pillHtml);
      }
      const note = panel.querySelector('.dur-note');
      if (note) note.textContent = 'Time is up. The timer never ticks the box for you — mark the set below only if you completed it.';
      const toggleBtn = panel.querySelector('[data-action="dur-toggle"]');
      if (toggleBtn) toggleBtn.innerHTML = `${IT.icon('play')} Restart`;
      const resetBtn = panel.querySelector('[data-action="dur-reset"]');
      if (resetBtn) resetBtn.disabled = false;
    } else {
      panel.classList.toggle('is-running', !!t.running);
    }
  }

  function onDurFinished(key) {
    const t = IT.durTimers[key];
    const label = (t && t.label) || 'Countdown';
    beep();
    notify(`${label} — time’s up`, 'Mark the set complete only if you finished it.');
    toast(`${label} timer finished — tick the set only if you completed it.`, 'success');
    updateDurDom(key, true);
  }

  function tick() {
    const now = Date.now();
    const elapsedSec = Math.floor(IT.stopwatchElapsed(now) / 1000);
    document.querySelectorAll('[data-stopwatch]').forEach((el) => {
      const txt = IT.fmtClock(elapsedSec);
      if (el.textContent !== txt) el.textContent = txt;
    });

    const r = IT.timers.rest;
    if (r.active) {
      const rem = IT.restRemainingMs(now);
      if (r.running && rem <= 0) finishRest();
      else syncRestUi();
    }

    Object.keys(IT.durTimers).forEach((key) => {
      const t = IT.durTimers[key];
      if (!t || !t.running) return;
      const rem = Math.max(0, t.endsAt - now);
      t.remaining = rem;
      if (rem <= 0) {
        t.running = false;
        t.remaining = 0;
        t.finished = true;
        t.endsAt = null;
        onDurFinished(key);
      } else {
        updateDurDom(key, false);
      }
    });

    updateMiniTimer(now);
  }

  /* ---------- Modal management ---------- */
  function defaultModalFocus(m, root) {
    if (m.focus) {
      try {
        const target = root.querySelector(m.focus);
        if (target) return target;
      } catch (err) { /* fall through */ }
    }
    const map = {
      confirm: '[data-focus-id="modal-cancel"]',
      'reset-all': '#reset-confirm-input',
      milestone: '#ms-title',
      reminders: '[data-focus-id="modal-switch-sound"]',
      timer: '[data-focus-id="modal-stopwatch-toggle"]',
      exercise: '[data-action="close-modal"]'
    };
    const sel = map[m.type] || '[data-action="close-modal"]';
    return root.querySelector(sel) || root.querySelector('.modal-card button, .modal-card a, .modal-card input, .modal-card select, .modal-card textarea');
  }

  function modalContent(m, root) {
    switch (m.type) {
      case 'confirm': return V.renderConfirmModal(m);
      case 'reset-all': return V.renderResetAllModal();
      case 'milestone': return V.renderMilestoneModal();
      case 'reminders': return V.renderRemindersModal();
      case 'timer': return V.renderTimerModal();
      case 'exercise': return V.renderExerciseModal(m.id);
      default: return '';
    }
  }

  function renderModal(fresh) {
    const root = $('modal-root');
    if (!root) return;
    const m = IT.ui.modal;
    if (!m) {
      root.innerHTML = '';
      document.body.classList.remove('modal-open');
      return;
    }
    let prevFid = null;
    if (!fresh) {
      const ae = document.activeElement;
      if (ae && root.contains(ae) && ae.dataset && ae.dataset.focusId) prevFid = ae.dataset.focusId;
    }
    const content = modalContent(m, root);
    if (!content) {
      IT.ui.modal = null;
      root.innerHTML = '';
      document.body.classList.remove('modal-open');
      return;
    }
    root.innerHTML = `<div class="modal-backdrop" data-action="modal-backdrop">${content}</div>`;
    document.body.classList.add('modal-open');
    let target = null;
    if (fresh) {
      target = defaultModalFocus(m, root);
    } else if (prevFid) {
      target = Array.from(root.querySelectorAll('[data-focus-id]')).find((x) => x.dataset.focusId === prevFid) || null;
    }
    if (target && !target.disabled) {
      try { target.focus({ preventScroll: true }); } catch (err) { try { target.focus(); } catch (e2) { /* ignore */ } }
    }
  }

  function openModal(m) {
    if (!IT.ui.modal) {
      const ae = document.activeElement;
      if (ae && ae !== document.body) {
        modalReturnFocus = { fid: ae.dataset ? ae.dataset.focusId : null, id: ae.id || null };
      } else {
        modalReturnFocus = null;
      }
    }
    IT.ui.modal = m;
    renderModal(true);
  }

  function closeModal() {
    if (!IT.ui.modal) return;
    const ret = modalReturnFocus;
    IT.ui.modal = null;
    modalReturnFocus = null;
    const root = $('modal-root');
    if (root) root.innerHTML = '';
    document.body.classList.remove('modal-open');
    const page = $('page');
    if (page && ret) {
      let el = null;
      if (ret.fid) el = Array.from(page.querySelectorAll('[data-focus-id]')).find((x) => x.dataset.focusId === ret.fid) || null;
      if (!el && ret.id) el = document.getElementById(ret.id);
      if (el && !el.disabled) {
        try { el.focus({ preventScroll: true }); } catch (err) { /* ignore */ }
      }
    }
  }

  function rememberModalFocus() {
    const ae = document.activeElement;
    const page = $('page');
    if (ae && page && page.contains(ae)) {
      modalReturnFocus = { fid: ae.dataset ? ae.dataset.focusId : null, id: ae.id || null };
    }
  }

  function handleConfirmModal() {
    const m = IT.ui.modal;
    if (!m || m.type !== 'confirm') return;
    rememberModalFocus();
    const fn = m.confirmAction;
    closeModal();
    if (typeof fn === 'function') {
      try { fn(); } catch (err) { console.error(err); toast('Something went wrong. Please try again.', 'error'); }
    }
  }

  /* ---------- Sidebar ---------- */
  function openSidebar() {
    document.body.classList.add('sidebar-open');
  }

  function closeSidebar() {
    document.body.classList.remove('sidebar-open');
  }

  /* ---------- Workout handlers ---------- */
  function ensureSession(week, dayId) {
    const key = IT.sessionKey(week, dayId);
    if (!IT.state.workouts[key]) {
      IT.state.workouts[key] = { sets: {}, actual: {}, painFree: false, completedAt: null, durationSeconds: null };
    }
    return IT.state.workouts[key];
  }

  function handleToggleSet(el) {
    const week = IT.clampInt(el.dataset.week, 1, 20, 1);
    const dayId = el.dataset.day;
    const exId = el.dataset.ex;
    const idx = IT.clampInt(el.dataset.index, 0, 9, 0);
    if (!DAYS[dayId] || DAYS[dayId].type !== 'training' || !SCHEDULE[dayId]) return;
    const chain = SCHEDULE[dayId];
    if (!chain.some((b) => b.id === exId)) return;
    const block = IT.getBlocks(week, dayId).find((b) => b.exId === exId);
    if (!block || !block.active || idx >= block.sets) return;

    const key = IT.sessionKey(week, dayId);
    const before = IT.getSessionStats(week, dayId);
    const sess = ensureSession(week, dayId);
    const existing = Array.isArray(sess.sets[exId]) ? sess.sets[exId] : [];
    const arr = Array.from({ length: block.sets }, (_, i) => !!existing[i]);
    const nextVal = !arr[idx];
    arr[idx] = nextVal;
    sess.sets[exId] = arr;
    IT.reconcileSession(week, dayId);
    const after = IT.getSessionStats(week, dayId);

    let completedNow = false;
    if (after.complete) {
      if (!sess.completedAt) sess.completedAt = new Date().toISOString();
      if (!before.complete) {
        completedNow = true;
        const now = Date.now();
        const elapsedMs = IT.stopwatchElapsed(now);
        const elapsedSec = Math.floor(elapsedMs / 1000);
        if (elapsedSec > 5 && !sess.durationSeconds) sess.durationSeconds = elapsedSec;
        const sw = IT.timers.stopwatch;
        if (sw.running) {
          sw.elapsed = elapsedMs;
          sw.running = false;
          sw.startedAt = null;
          IT.saveTimers();
        }
      }
    } else if (sess.completedAt) {
      sess.completedAt = null;
    }

    let restStarted = false;
    if (nextVal && !after.complete && block.rest > 0) {
      const hasUnchecked = after.blocks.some((b) => b.active && b.doneSets < b.sets);
      if (hasUnchecked && IT.state.settings.restSeconds > 0) {
        startRest(IT.state.settings.restSeconds, block.name);
        restStarted = true;
      }
    }
    if (after.complete && IT.timers.rest.active) stopRestSilently();

    IT.saveState();
    render();
    if (completedNow) {
      beep();
      toast('Workout complete — every active set is checked. Strong work.', 'success');
    } else if (nextVal && restStarted) {
      toast(`Rest started · ${IT.state.settings.restSeconds}s`, 'info');
    }
  }

  function handleActualChange(el) {
    const week = IT.clampInt(el.dataset.week, 1, 20, 1);
    const dayId = el.dataset.day;
    const exId = el.dataset.ex;
    const idx = IT.clampInt(el.dataset.index, 0, 9, 0);
    if (!DAYS[dayId] || DAYS[dayId].type !== 'training' || !SCHEDULE[dayId]) return;
    const blockDef = SCHEDULE[dayId].find((b) => b.id === exId);
    if (!blockDef) return;
    const block = IT.getBlocks(week, dayId).find((b) => b.exId === exId);
    if (!block || !block.active || idx >= block.sets) return;
    const val = IT.actualValueFromInput(blockDef, el.value);
    const sess = ensureSession(week, dayId);
    if (!Array.isArray(sess.actual[exId])) sess.actual[exId] = Array.from({ length: block.sets }, () => null);
    sess.actual[exId][idx] = val;
    IT.saveState();
    const normalized = val != null ? String(val) : '';
    if (el.value !== normalized) el.value = normalized;
  }

  function handlePainFreeChange(el) {
    const week = IT.clampInt(el.dataset.week, 1, 20, 1);
    const dayId = el.dataset.day;
    if (dayId !== 'tue' || !IT.state.settings.shoulderCleared) { render(); return; }
    const key = IT.sessionKey(week, dayId);
    if (el.checked) {
      const sess = ensureSession(week, dayId);
      sess.painFree = true;
      IT.reconcileSession(week, dayId);
      IT.saveState();
      render();
      toast('Wall Push-ups unlocked for this date only. Stop if pain appears.', 'info');
      return;
    }
    const sess = IT.state.workouts[key];
    const hasWall = !!(sess && (
      (sess.sets && Array.isArray(sess.sets['wall-push-ups']) && sess.sets['wall-push-ups'].some(Boolean)) ||
      (sess.actual && Array.isArray(sess.actual['wall-push-ups']) && sess.actual['wall-push-ups'].some((v) => v != null))
    ));
    if (!hasWall) {
      if (sess) {
        sess.painFree = false;
        IT.reconcileSession(week, dayId);
        IT.saveState();
      }
      render();
      toast('Wall Push-ups locked for this date.', 'info');
      return;
    }
    render();
    openModal({
      type: 'confirm',
      danger: true,
      eyebrow: `Shoulder safety · Week ${week}`,
      title: 'Turn off the pain-free check?',
      message: 'Wall Push-ups will lock again for this date, and any Wall Push-up set ticks or actual values recorded for this date will be removed so the session total stays honest. Your other exercises stay exactly as they are.',
      confirmLabel: 'Lock & remove wall push-up ticks',
      icon: 'shield',
      confirmAction: () => {
        const s = IT.state.workouts[key];
        if (s) {
          s.painFree = false;
          if (s.sets) delete s.sets['wall-push-ups'];
          if (s.actual) delete s.actual['wall-push-ups'];
          IT.reconcileSession(week, dayId);
          IT.saveState();
        }
        render();
        toast('Wall Push-ups locked and their ticks removed for this date.', 'info');
      }
    });
  }

  function handleDurToggle(el) {
    const key = el.dataset.key;
    const sec = IT.clampInt(el.dataset.seconds, 1, 36000, 60);
    const label = el.dataset.label || 'Timer';
    if (!key) return;
    let t = IT.durTimers[key];
    if (!t) {
      t = IT.durTimers[key] = { total: sec * 1000, remaining: sec * 1000, running: true, endsAt: Date.now() + sec * 1000, finished: false, label };
    } else if (t.running) {
      t.remaining = Math.max(0, t.endsAt - Date.now());
      t.running = false;
      t.endsAt = null;
      if (t.remaining <= 0) { t.remaining = t.total; t.finished = false; }
    } else {
      if (t.finished || t.remaining <= 0) { t.remaining = t.total; t.finished = false; }
      t.running = true;
      t.endsAt = Date.now() + t.remaining;
    }
    render();
  }

  function handleDurReset(el) {
    const key = el.dataset.key;
    if (!key) return;
    delete IT.durTimers[key];
    render();
  }

  function handleDurAdd5(el) {
    const key = el.dataset.key;
    const sec = IT.clampInt(el.dataset.seconds, 1, 36000, 60);
    const label = el.dataset.label || 'Timer';
    if (!key) return;
    const add = 300000;
    let t = IT.durTimers[key];
    if (!t) {
      t = IT.durTimers[key] = { total: sec * 1000 + add, remaining: sec * 1000 + add, running: false, endsAt: null, finished: false, label };
    } else if (t.finished || t.remaining <= 0) {
      t.total += add;
      t.remaining = t.total;
      t.finished = false;
      t.running = false;
      t.endsAt = null;
    } else {
      t.total += add;
      t.remaining += add;
      if (t.running) t.endsAt += add;
    }
    render();
    toast('5 minutes added to the walk timer.', 'info');
  }

  /* ---------- Weekly handlers ---------- */
  function handleToggleHabit(el) {
    const week = IT.clampInt(el.dataset.week, 1, 20, 1);
    const habitId = el.dataset.habit;
    const habit = HABITS.find((h) => h.id === habitId);
    if (!habit || habit.auto) return;
    const S = IT.state;
    if (!S.weekly[week]) S.weekly[week] = {};
    S.weekly[week][habitId] = !(S.weekly[week][habitId] === true);
    IT.saveState();
    render();
  }

  function askResetWeek(week) {
    const w = IT.clampInt(week, 1, 20, 1);
    openModal({
      type: 'confirm',
      danger: true,
      eyebrow: `Weekly tracker · Week ${pad2(w)}`,
      title: `Reset Week ${w} checklist?`,
      message: `This clears only Week ${w}’s five manual habit ticks — balanced meals, water, sleep, recovery days and avoiding training through pain. Your workout sets, completed sessions, check-ins, nutrition logs and full training history stay untouched.`,
      confirmLabel: 'Reset weekly tracker',
      icon: 'rotate',
      focus: '[data-focus-id="modal-cancel"]',
      confirmAction: () => {
        delete IT.state.weekly[w];
        IT.saveState();
        render();
        toast(`Week ${w} checklist reset. Your training history is intact.`, 'success');
      }
    });
  }

  /* ---------- Program progression ---------- */
  function ensureProgression(phaseId) {
    const S = IT.state;
    if (!S.progressions[phaseId]) {
      S.progressions[phaseId] = { checks: { technique: false, painFree: false, ready: false }, difficulty: [], confirmed: false, confirmedAt: null };
    }
    const p = S.progressions[phaseId];
    if (!p.checks) p.checks = { technique: false, painFree: false, ready: false };
    if (!Array.isArray(p.difficulty)) p.difficulty = [];
    return p;
  }

  function handleReviewCheck(el) {
    const phaseId = clampPhase(el.dataset.phase);
    const check = el.dataset.check;
    if (!PHASES.some((p) => p.id === phaseId) || !['technique', 'painFree', 'ready'].includes(check)) return;
    const prog = ensureProgression(phaseId);
    if (prog.confirmed) { render(); return; }
    prog.checks[check] = el.checked === true;
    IT.saveState();
    render();
  }

  function handleDifficultyCheck(el) {
    const phaseId = clampPhase(el.dataset.phase);
    const layer = el.dataset.layer;
    const phase = PHASES.find((p) => p.id === phaseId);
    if (!phase || !phase.allowsDifficulty || !DIFFICULTY_LAYERS.some((l) => l.id === layer)) return;
    const prog = ensureProgression(phaseId);
    if (prog.confirmed) { render(); return; }
    const set = new Set(prog.difficulty);
    if (el.checked) set.add(layer); else set.delete(layer);
    prog.difficulty = Array.from(set);
    IT.saveState();
    render();
  }

  function confirmProgression(phaseId) {
    const id = clampPhase(phaseId);
    const phase = PHASES.find((p) => p.id === id);
    if (!phase) return;
    const prog = IT.getProgression(id);
    if (!prog.allChecked) {
      toast('Complete all three review checks before confirming.', 'info');
      render();
      return;
    }
    const layers = phase.allowsDifficulty ? prog.difficulty : [];
    IT.state.progressions[id] = {
      checks: prog.checks,
      difficulty: layers,
      confirmed: true,
      confirmedAt: new Date().toISOString()
    };
    IT.durTimers = {};
    IT.saveState();
    render();
    const names = layers.map((l) => (DIFFICULTY_LAYERS.find((x) => x.id === l) || {}).title).filter(Boolean);
    toast(names.length
      ? `${phase.month} progression confirmed with ${names.length} optional layer${names.length === 1 ? '' : 's'}. Prescribed sets and reps stay unchanged.`
      : `${phase.month} progression confirmed. Prescribed sets and reps stay unchanged.`, 'success');
  }

  function reopenReview(phaseId) {
    const id = clampPhase(phaseId);
    const prog = ensureProgression(id);
    prog.confirmed = false;
    prog.confirmedAt = null;
    IT.durTimers = {};
    IT.saveState();
    render();
    toast('Review reopened — adjust checks or layers and confirm again.', 'info');
  }

  function clampPhase(v) {
    const n = Number(v);
    return PHASES.some((p) => p.id === n) ? n : PHASES[0].id;
  }

  /* ---------- Nutrition handlers ---------- */
  function handleToggleMeal(date, mealId) {
    if (!IT.parseISO(date) || !MEALS.some((m) => m.id === mealId)) return;
    const log = IT.ensureLog(date);
    log.meals[mealId] = !log.meals[mealId];
    IT.saveState();
    const all = MEALS.every((m) => log.meals[m.id]);
    const justChecked = log.meals[mealId];
    render();
    if (all && justChecked) toast(`All four meals checked for ${IT.fmtShort(date)}.`, 'success');
  }

  function handleEditMeal(mealId) {
    if (!MEALS.some((m) => m.id === mealId)) return;
    IT.ui.editMeal = IT.ui.editMeal === mealId ? null : mealId;
    render();
  }

  function handlePlanQty(el) {
    const mealId = el.dataset.meal;
    const index = IT.clampInt(el.dataset.index, 0, 11, 0);
    const items = IT.state.nutrition.plan[mealId];
    if (!Array.isArray(items) || !items[index]) return;
    const raw = Number(String(el.value).replace(',', '.'));
    if (!Number.isFinite(raw) || raw <= 0) {
      render();
      toast('Quantity must be greater than zero.', 'info');
      return;
    }
    const qty = Math.min(50, Math.max(0.25, Math.round(raw * 4) / 4));
    items[index].qty = qty;
    IT.saveState();
    render();
  }

  function handlePlanUnit(el) {
    const mealId = el.dataset.meal;
    const index = IT.clampInt(el.dataset.index, 0, 11, 0);
    const items = IT.state.nutrition.plan[mealId];
    if (!Array.isArray(items) || !items[index]) return;
    const unit = String(el.value || '').trim().slice(0, 48);
    items[index].unit = unit || 'portion';
    IT.saveState();
    render();
  }

  function handlePriceChange(el) {
    const itemId = el.dataset.item;
    if (!PRICE_BOOK.some((p) => p.id === itemId)) return;
    const details = document.querySelector('.price-details');
    if (details) IT.ui.pricesOpen = details.open;
    const raw = Number(String(el.value).replace(',', '.'));
    if (!Number.isFinite(raw) || raw < 0 || raw > 999) {
      el.value = IT.priceOf(itemId);
      toast('Enter a price between 0 and 999 TND.', 'info');
      return;
    }
    IT.state.nutrition.prices[itemId] = Math.round(raw * 1000) / 1000;
    IT.ui.pricesOpen = true;
    IT.saveState();
    render();
  }

  function askResetPrices() {
    openModal({
      type: 'confirm',
      eyebrow: 'Nutrition · Price book',
      title: 'Reset local prices to examples?',
      message: 'All prices return to the bundled example estimates in TND. They are still estimates, not guaranteed market prices — edit them again whenever local prices change.',
      confirmLabel: 'Reset example prices',
      icon: 'rotate',
      confirmAction: () => {
        IT.state.nutrition.prices = IT.priceDefaults();
        IT.ui.pricesOpen = true;
        IT.saveState();
        render();
        toast('Example prices restored.', 'success');
      }
    });
  }

  function handleSwapAlt(date, altId, slot) {
    if (!IT.parseISO(date)) return;
    const alt = IT.altById(altId);
    if (!alt || alt.slot !== slot) return;
    const log = IT.ensureLog(date);
    log.swaps[slot] = alt.id;
    IT.saveState();
    render();
    toast(`${alt.name} swapped in for ${IT.fmtDayDate(date)}.`, 'success');
  }

  function handleClearSwap(date, mealId) {
    if (!IT.parseISO(date)) return;
    const log = IT.state.nutrition.logs[date];
    if (log && log.swaps) log.swaps[mealId] = null;
    IT.saveState();
    render();
  }

  function handleToggleShopping(weekKey, itemId, checked) {
    if (!IT.parseISO(weekKey)) return;
    const S = IT.state;
    if (!S.nutrition.shopping[weekKey]) S.nutrition.shopping[weekKey] = {};
    if (checked) S.nutrition.shopping[weekKey][itemId] = true;
    else delete S.nutrition.shopping[weekKey][itemId];
    if (!Object.keys(S.nutrition.shopping[weekKey]).length) delete S.nutrition.shopping[weekKey];
    IT.saveState();
    render();
  }

  function clearShopping(weekKey) {
    delete IT.state.nutrition.shopping[weekKey];
    IT.saveState();
    render();
    toast('Shopping ticks cleared for this week.', 'info');
  }

  /* ---------- Progress handlers ---------- */
  function handleSetCheckin(week, field, value) {
    if (!['energy', 'recovery'].includes(field)) return;
    const n = IT.clampInt(value, 1, 5, null);
    if (!n) return;
    const S = IT.state;
    const cur = S.checkins[week] || { energy: null, recovery: null, note: '', updatedAt: null };
    cur[field] = cur[field] === n ? null : n;
    cur.updatedAt = new Date().toISOString();
    S.checkins[week] = cur;
    IT.saveState();
    render();
  }

  function handleNoteInput(el) {
    const week = IT.clampInt(el.dataset.week, 1, 20, 1);
    const S = IT.state;
    const cur = S.checkins[week] || { energy: null, recovery: null, note: '', updatedAt: null };
    cur.note = String(el.value || '').slice(0, 800);
    cur.updatedAt = new Date().toISOString();
    S.checkins[week] = cur;
    const counter = document.querySelector('[data-note-count]');
    if (counter) counter.textContent = `${cur.note.length}/800`;
    IT.saveState();
  }

  function askDeleteMilestone(id) {
    const m = IT.state.milestones.find((x) => x.id === id);
    if (!m) return;
    openModal({
      type: 'confirm',
      danger: true,
      eyebrow: 'Strength milestone',
      title: 'Delete this milestone?',
      message: `“${IT.esc(m.title)}” will be removed from your milestones. This cannot be undone.`,
      confirmLabel: 'Delete milestone',
      icon: 'trash',
      confirmAction: () => {
        IT.state.milestones = IT.state.milestones.filter((x) => x.id !== id);
        IT.saveState();
        render();
        toast('Milestone deleted.', 'info');
      }
    });
  }

  function handleMilestoneSubmit(form) {
    const titleEl = form.querySelector('#ms-title');
    const valueEl = form.querySelector('#ms-value');
    const unitEl = form.querySelector('#ms-unit');
    const exEl = form.querySelector('#ms-exercise');
    const dateEl = form.querySelector('#ms-date');
    const noteEl = form.querySelector('#ms-note');
    const title = titleEl ? titleEl.value.trim().slice(0, 80) : '';
    if (!title) {
      toast('Give your milestone a title first.', 'info');
      if (titleEl) titleEl.focus();
      return;
    }
    const rawVal = valueEl ? valueEl.value.trim() : '';
    const numVal = Number(String(rawVal).replace(',', '.'));
    if (rawVal === '' || !Number.isFinite(numVal) || numVal < 0) {
      toast('Add a result of 0 or more.', 'info');
      if (valueEl) valueEl.focus();
      return;
    }
    const unit = unitEl && ['reps', 'seconds', 'minutes', 'sessions', 'custom'].includes(unitEl.value) ? unitEl.value : 'custom';
    const exId = exEl && EXERCISES[exEl.value] ? exEl.value : '';
    const date = dateEl && IT.parseISO(dateEl.value) ? dateEl.value : IT.todayISO();
    const note = noteEl ? noteEl.value.trim().slice(0, 300) : '';
    const id = `m_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
    IT.state.milestones.push({
      id, title,
      exerciseId: exId,
      value: String(Math.round(numVal * 100) / 100),
      unit, date, note
    });
    IT.saveState();
    closeModal();
    render();
    toast('Milestone saved. Well earned.', 'success');
  }

  /* ---------- Library handlers ---------- */
  function openExercise(id) {
    if (!EXERCISES[id]) return;
    openModal({ type: 'exercise', id, focus: '[data-action="close-modal"]' });
  }

  /* ---------- Settings handlers ---------- */
  function refreshSettingsUi() {
    if (currentRoute.view === 'settings') render();
    else renderChrome();
    if (IT.ui.modal && IT.ui.modal.type === 'reminders') renderModal();
  }

  function applyShoulderCleared(val) {
    const S = IT.state;
    S.settings.shoulderCleared = !!val;
    if (!val) {
      Object.entries(S.workouts).forEach(([key, sess]) => {
        if (!key.endsWith('-tue')) return;
        const w = Number(key.split('-')[0]);
        if (sess && sess.sets) delete sess.sets['wall-push-ups'];
        if (sess && sess.actual) delete sess.actual['wall-push-ups'];
        if (Number.isFinite(w)) IT.reconcileSession(w, 'tue');
      });
    }
    IT.saveState();
    refreshSettingsUi();
    toast(val
      ? 'Shoulder clearance recorded. Wall Push-ups still need a pain-free check for each Tuesday.'
      : 'Shoulder clearance turned off. Wall Push-ups are locked and previous wall push-up ticks were removed.', val ? 'success' : 'info');
  }

  function handleSettingToggle(el) {
    const key = el.dataset.key;
    const checked = !!el.checked;
    const S = IT.state;
    const s = S.settings;

    if (key === 'sound') {
      s.sound = checked;
      IT.saveState();
      refreshSettingsUi();
      if (checked) beep();
      toast(checked ? 'Timer sounds on.' : 'Timer sounds off.', 'info');
      return;
    }

    if (key === 'notifications') {
      if (checked) {
        const perm = notifPerm();
        if (perm === 'unsupported') {
          el.checked = false;
          toast('This browser does not support notifications.', 'info');
          return;
        }
        if (perm === 'denied') {
          el.checked = false;
          s.notifications = false;
          s.reminderEnabled = false;
          IT.saveState();
          refreshSettingsUi();
          toast('Notifications are blocked for this page in your browser settings.', 'error');
          return;
        }
        if (perm === 'granted') {
          s.notifications = true;
          IT.saveState();
          refreshSettingsUi();
          toast('Browser notifications on.', 'success');
          return;
        }
        requestNotifPermission().then((result) => {
          if (result === 'granted') {
            s.notifications = true;
            IT.saveState();
            toast('Browser notifications on.', 'success');
          } else {
            s.notifications = false;
            s.reminderEnabled = false;
            IT.saveState();
            toast(result === 'denied' ? 'Notification permission was blocked. You can allow it in browser site settings.' : 'Notification permission was not granted.', 'info');
          }
          refreshSettingsUi();
        }).catch(() => {
          s.notifications = false;
          s.reminderEnabled = false;
          IT.saveState();
          refreshSettingsUi();
        });
        return;
      }
      s.notifications = false;
      s.reminderEnabled = false;
      IT.saveState();
      refreshSettingsUi();
      toast('Browser notifications off.', 'info');
      return;
    }

    if (key === 'reminderEnabled') {
      if (checked && (!s.notifications || notifPerm() !== 'granted')) {
        el.checked = false;
        toast('Turn on browser notifications first.', 'info');
        return;
      }
      s.reminderEnabled = checked;
      IT.saveState();
      refreshSettingsUi();
      toast(checked ? `Daily reminder on for ${s.reminderTime} while the app is open.` : 'Daily reminder off.', checked ? 'success' : 'info');
      return;
    }

    if (key === 'shoulderCleared') {
      if (checked) {
        el.checked = false;
        openModal({
          type: 'confirm',
          danger: false,
          eyebrow: 'Shoulder safety',
          title: 'Record medical shoulder clearance?',
          message: 'Only confirm this if a qualified clinician has cleared loaded shoulder exercises for you. With clearance recorded, Wall Push-ups still stay locked on each Tuesday until you also tick the pain-free check for that date. If pain appears at any time, stop and leave the exercise unticked. This app cannot provide medical clearance.',
          confirmLabel: 'Yes, clearance is recorded',
          icon: 'shield',
          focus: '[data-focus-id="modal-cancel"]',
          confirmAction: () => applyShoulderCleared(true)
        });
        return;
      }
      const hasWall = Object.entries(S.workouts).some(([key, sess]) => key.endsWith('-tue') && sess && (
        (sess.sets && Array.isArray(sess.sets['wall-push-ups']) && sess.sets['wall-push-ups'].some(Boolean)) ||
        (sess.actual && Array.isArray(sess.actual['wall-push-ups']) && sess.actual['wall-push-ups'].some((v) => v != null))
      ));
      if (hasWall) {
        el.checked = true;
        openModal({
          type: 'confirm',
          danger: true,
          eyebrow: 'Shoulder safety',
          title: 'Turn off shoulder clearance?',
          message: 'Wall Push-ups will lock again. Set ticks and actual values recorded for Wall Push-ups on previous Tuesdays will be removed, and those sessions will be recalculated. Your other exercises, notes and history stay intact.',
          confirmLabel: 'Turn off & remove wall push-up ticks',
          icon: 'lock',
          focus: '[data-focus-id="modal-cancel"]',
          confirmAction: () => applyShoulderCleared(false)
        });
        return;
      }
      applyShoulderCleared(false);
      return;
    }
  }

  function handleReminderTimeChange(el) {
    const val = String(el.value || '');
    if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(val)) return;
    IT.state.settings.reminderTime = val;
    IT.saveState();
    refreshSettingsUi();
  }

  function handleSettingsSubmit(form) {
    const s = IT.state.settings;
    const nameEl = form.querySelector('#set-name');
    const startEl = form.querySelector('#set-start');
    const restEl = form.querySelector('#set-rest');
    const name = nameEl ? nameEl.value.trim().slice(0, 32) : '';
    let startDate = s.startDate;
    let snapped = false;
    if (startEl && IT.parseISO(startEl.value)) {
      const monday = IT.mondayOf(startEl.value);
      snapped = monday !== startEl.value;
      startDate = monday;
    }
    const restSeconds = restEl ? IT.clampInt(restEl.value, 15, 300, s.restSeconds) : s.restSeconds;
    s.name = name;
    s.startDate = startDate;
    s.restSeconds = restSeconds;
    IT.saveState();
    render();
    let msg = 'Personal settings saved locally.';
    if (snapped) msg = `Settings saved. Week 1 begins Monday, ${IT.fmtShort(startDate)}.`;
    toast(msg, 'success');
  }

  function handleTestNotification() {
    const send = () => {
      const perm = notifPerm();
      if (perm !== 'granted') {
        toast('Notification permission was not granted by the browser.', 'info');
        refreshSettingsUi();
        return;
      }
      const sent = showNotification('IRON TRACK · Test notification', 'Timer alerts and daily reminders will appear like this while the app is open.');
      if (sent) {
        beep();
        toast(IT.state.settings.notifications
          ? 'Test notification sent.'
          : 'Test sent. Turn on “Browser notifications” to keep timer alerts and reminders on.', 'success');
      } else {
        toast('The browser could not display a notification.', 'error');
      }
      refreshSettingsUi();
    };
    if (notifPerm() === 'unsupported') {
      toast('This browser does not support notifications.', 'info');
      return;
    }
    if (notifPerm() === 'default') {
      requestNotifPermission().then(() => send()).catch(() => send());
    } else {
      send();
    }
  }

  function handleExport() {
    try {
      const payload = {
        app: 'IRON TRACK',
        version: IT.APP_VERSION,
        exportedAt: new Date().toISOString(),
        state: IT.state
      };
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `iron-track-backup-${IT.todayISO()}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(url), 1500);
      toast('Backup exported as a JSON file.', 'success');
    } catch (err) {
      console.error(err);
      toast('Could not create the export in this browser.', 'error');
    }
  }

  function triggerImport() {
    const input = $('import-file');
    if (!input) {
      toast('Import is available from the Settings page.', 'info');
      return;
    }
    input.value = '';
    input.click();
  }

  function handleImportFile(input) {
    const file = input.files && input.files[0];
    if (!file) return;
    if (file.size > 3 * 1024 * 1024) {
      toast('That file is larger than 3 MB and does not look like an IRON TRACK backup.', 'error');
      input.value = '';
      return;
    }
    const reader = new FileReader();
    reader.onerror = () => {
      toast('Could not read that file. Please try again.', 'error');
      input.value = '';
    };
    reader.onload = () => {
      input.value = '';
      let parsed;
      try {
        parsed = JSON.parse(String(reader.result || ''));
      } catch (err) {
        toast('That file is not valid JSON, so it could not be imported.', 'error');
        return;
      }
      const candidate = parsed && typeof parsed === 'object' && parsed.state && typeof parsed.state === 'object' ? parsed.state : parsed;
      if (!candidate || typeof candidate !== 'object' || (!candidate.settings && !candidate.workouts && !candidate.weekly && !candidate.nutrition)) {
        toast('This file does not look like an IRON TRACK backup.', 'error');
        return;
      }
      const normalized = IT.normalizeState(candidate);
      const loggedDays = Object.keys(normalized.workouts).length;
      const doneSets = Object.values(normalized.workouts).reduce((sum, s) => sum + Object.values(s.sets || {}).reduce((n, arr) => n + arr.filter(Boolean).length, 0), 0);
      const checkins = Object.values(normalized.checkins).filter((c) => c && (c.energy || c.recovery || (c.note && c.note.trim()))).length;
      const exported = parsed && typeof parsed.exportedAt === 'string' && !Number.isNaN(new Date(parsed.exportedAt).getTime())
        ? ` Backed up ${IT.fmtShort(IT.toISO(new Date(parsed.exportedAt)))}.` : '';
      openModal({
        type: 'confirm',
        danger: true,
        eyebrow: 'Import backup',
        title: 'Replace current data with this backup?',
        message: `The backup contains ${loggedDays} training day${loggedDays === 1 ? '' : 's'} with ${doneSets} checked set${doneSets === 1 ? '' : 's'}, ${normalized.milestones.length} milestone${normalized.milestones.length === 1 ? '' : 's'} and ${checkins} weekly check-in${checkins === 1 ? '' : 's'}.${exported} Importing replaces everything currently stored in this browser, including settings. Export your current data first if you want to keep it.`,
        confirmLabel: 'Import & replace my data',
        icon: 'upload',
        focus: '[data-focus-id="modal-cancel"]',
        confirmAction: () => {
          IT.state = normalized;
          IT.ui.editMeal = null;
          IT.ui.librarySearch = '';
          IT.ui.libraryCategory = 'All';
          IT.ui.historyFilter = 'all';
          IT.ui.nutritionFilter = 'all';
          IT.ui.pricesOpen = false;
          IT.timers.stopwatch = { running: false, startedAt: null, elapsed: 0 };
          IT.timers.rest = restDefaults();
          IT.durTimers = {};
          IT.saveTimers();
          IT.saveState();
          renderDock();
          render();
          toast('Backup imported. Your program data has been restored.', 'success');
        }
      });
    };
    reader.readAsText(file);
  }

  function resetAllData() {
    IT.state = IT.freshState();
    IT.ui.editMeal = null;
    IT.ui.librarySearch = '';
    IT.ui.libraryCategory = 'All';
    IT.ui.historyFilter = 'all';
    IT.ui.nutritionFilter = 'all';
    IT.ui.pricesOpen = false;
    IT.timers.stopwatch = { running: false, startedAt: null, elapsed: 0 };
    IT.timers.rest = restDefaults();
    IT.durTimers = {};
    IT.saveTimers();
    IT.saveState();
    renderDock();
    render();
    toast('All program data was reset. You are starting fresh.', 'success');
  }

  function handleConfirmResetAll() {
    const input = $('reset-confirm-input');
    const val = input ? input.value.trim().toUpperCase() : '';
    if (val !== 'RESET') {
      toast('Type RESET exactly to confirm.', 'info');
      if (input) input.focus();
      return;
    }
    rememberModalFocus();
    closeModal();
    resetAllData();
  }

  /* ---------- Event delegation ---------- */
  function closestAction(target) {
    return target && target.closest ? target.closest('[data-action]') : null;
  }

  function handleClick(e) {
    const navLink = e.target.closest ? e.target.closest('a[href^="#/"]') : null;
    if (navLink) closeSidebar();

    const el = closestAction(e.target);
    if (!el) return;
    const action = el.dataset.action;

    if (action === 'modal-backdrop') {
      if (e.target === el) closeModal();
      return;
    }
    if (action === 'reload-app') {
      location.reload();
      return;
    }
    if (action === 'open-sidebar') { openSidebar(); return; }
    if (action === 'close-sidebar') { closeSidebar(); return; }
    if (action === 'close-modal') { rememberModalFocus(); closeModal(); return; }
    if (action === 'confirm-modal') { handleConfirmModal(); return; }

    if (action === 'open-timer') { openModal({ type: 'timer', focus: '[data-focus-id="modal-stopwatch-toggle"]' }); return; }
    if (action === 'open-reminders') { openModal({ type: 'reminders', focus: '[data-focus-id="modal-switch-sound"]' }); return; }
    if (action === 'open-exercise') { openExercise(el.dataset.id); return; }
    if (action === 'add-milestone') { openModal({ type: 'milestone', focus: '#ms-title' }); return; }
    if (action === 'delete-milestone') { askDeleteMilestone(el.dataset.id); return; }

    if (action === 'toggle-meal') { handleToggleMeal(el.dataset.date, el.dataset.meal); return; }
    if (action === 'toggle-set') { handleToggleSet(el); return; }
    if (action === 'stopwatch-toggle') { toggleStopwatch(); return; }
    if (action === 'stopwatch-reset') { resetStopwatch(); return; }
    if (action === 'dur-toggle') { handleDurToggle(el); return; }
    if (action === 'dur-reset') { handleDurReset(el); return; }
    if (action === 'dur-add5') { handleDurAdd5(el); return; }
    if (action === 'rest-from-exercise') {
      startRest(IT.state.settings.restSeconds, el.dataset.label || 'Rest');
      toast(`Rest started · ${IT.state.settings.restSeconds}s`, 'info');
      return;
    }
    if (action === 'rest-toggle') {
      if (IT.timers.rest.running) pauseRest(); else resumeRest();
      return;
    }
    if (action === 'rest-add') { addRest(15000); return; }
    if (action === 'rest-skip') { skipRest(); return; }
    if (action === 'rest-preset') {
      const sec = IT.clampInt(el.dataset.seconds, 5, 900, IT.state.settings.restSeconds);
      startRest(sec, 'Rest timer');
      return;
    }

    if (action === 'toggle-habit') { handleToggleHabit(el); return; }
    if (action === 'reset-week') { askResetWeek(el.dataset.week); return; }
    if (action === 'confirm-progression') { confirmProgression(el.dataset.phase); return; }
    if (action === 'reopen-review') { reopenReview(el.dataset.phase); return; }

    if (action === 'edit-meal') { handleEditMeal(el.dataset.meal); return; }
    if (action === 'clear-swap') { handleClearSwap(el.dataset.date, el.dataset.meal); return; }
    if (action === 'swap-alt') { handleSwapAlt(el.dataset.date, el.dataset.alt, el.dataset.slot); return; }
    if (action === 'nutrition-filter') {
      IT.ui.nutritionFilter = el.dataset.filter || 'all';
      render();
      return;
    }
    if (action === 'reset-prices') { askResetPrices(); return; }
    if (action === 'shopping-clear') { clearShopping(el.dataset.week); return; }

    if (action === 'history-filter') {
      IT.ui.historyFilter = el.dataset.filter || 'all';
      render();
      return;
    }
    if (action === 'set-checkin') {
      handleSetCheckin(IT.clampInt(el.dataset.week, 1, 20, 1), el.dataset.field, el.dataset.value);
      return;
    }

    if (action === 'library-category') {
      IT.ui.libraryCategory = el.dataset.category || 'All';
      render();
      return;
    }
    if (action === 'clear-library-search') {
      IT.ui.librarySearch = '';
      render();
      const search = document.querySelector('[data-focus-id="library-search"]');
      if (search) search.focus();
      return;
    }
    if (action === 'clear-library-filters') {
      IT.ui.librarySearch = '';
      IT.ui.libraryCategory = 'All';
      render();
      return;
    }

    if (action === 'export-data') { handleExport(); return; }
    if (action === 'trigger-import') { triggerImport(); return; }
    if (action === 'reset-all-request') { openModal({ type: 'reset-all', focus: '#reset-confirm-input' }); return; }
    if (action === 'confirm-reset-all') { handleConfirmResetAll(); return; }
    if (action === 'test-notification') { handleTestNotification(); return; }
  }

  function handleChange(e) {
    const el = e.target.closest ? e.target.closest('[data-change]') : null;
    if (!el) return;
    const kind = el.dataset.change;

    if (kind === 'jump-week') {
      const week = IT.clampInt(el.value, 1, 20, IT.currentContext().week);
      const view = el.dataset.view;
      if (!['workout', 'weekly', 'program', 'progress'].includes(view)) return;
      let hash;
      if (view === 'workout') {
        const extra = el.dataset.extra;
        const day = DAYS[extra] ? extra : IT.getDefaultDayForWeek(week);
        hash = V.hashFor('workout', { week, day });
      } else if (view === 'program') {
        hash = V.hashFor('program', { week, phase: IT.phaseOfWeek(week).id });
      } else {
        hash = V.hashFor(view, { week });
      }
      navigate(hash);
      return;
    }
    if (kind === 'actual') { handleActualChange(el); return; }
    if (kind === 'toggle-pain-free') { handlePainFreeChange(el); return; }
    if (kind === 'review-check') { handleReviewCheck(el); return; }
    if (kind === 'difficulty-check') { handleDifficultyCheck(el); return; }
    if (kind === 'plan-qty') { handlePlanQty(el); return; }
    if (kind === 'plan-unit') { handlePlanUnit(el); return; }
    if (kind === 'price') { handlePriceChange(el); return; }
    if (kind === 'toggle-shopping') { handleToggleShopping(el.dataset.week, el.dataset.item, el.checked); return; }
    if (kind === 'setting-toggle') { handleSettingToggle(el); return; }
    if (kind === 'reminder-time') { handleReminderTimeChange(el); return; }
    if (kind === 'import-file') { handleImportFile(el); return; }
  }

  function handleInput(e) {
    const el = e.target.closest ? e.target.closest('[data-input]') : null;
    if (!el) return;
    const kind = el.dataset.input;
    if (kind === 'note') {
      handleNoteInput(el);
      return;
    }
    if (kind === 'library-search') {
      IT.ui.librarySearch = String(el.value || '').slice(0, 60);
      render();
      return;
    }
    if (kind === 'reset-confirm-input') {
      const btn = document.querySelector('[data-action="confirm-reset-all"]');
      if (btn) btn.disabled = el.value.trim().toUpperCase() !== 'RESET';
      return;
    }
  }

  function handleSubmit(e) {
    const form = e.target.closest ? e.target.closest('[data-form]') : null;
    if (!form) return;
    e.preventDefault();
    const kind = form.dataset.form;
    if (kind === 'settings-form') handleSettingsSubmit(form);
    else if (kind === 'milestone-form') handleMilestoneSubmit(form);
  }

  function handleKeydown(e) {
    if (e.key === 'Escape') {
      if (IT.ui.modal) {
        e.preventDefault();
        closeModal();
      } else if (document.body.classList.contains('sidebar-open')) {
        closeSidebar();
      }
      return;
    }
    if (e.key === 'Tab' && IT.ui.modal) {
      const root = $('modal-root');
      const card = root ? root.querySelector('.modal-card') : null;
      if (!card) return;
      const focusables = Array.from(card.querySelectorAll('a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'))
        .filter((x) => x.offsetParent !== null);
      if (!focusables.length) { e.preventDefault(); return; }
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      const active = document.activeElement;
      if (!card.contains(active)) {
        e.preventDefault();
        (e.shiftKey ? last : first).focus();
      } else if (e.shiftKey && active === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && active === last) {
        e.preventDefault();
        first.focus();
      }
    }
  }

  function bindEvents() {
    document.addEventListener('click', handleClick);
    document.addEventListener('change', handleChange);
    document.addEventListener('input', handleInput);
    document.addEventListener('submit', handleSubmit);
    document.addEventListener('keydown', handleKeydown);
    document.addEventListener('pointerdown', function primeAudio() {
      if (IT.state && IT.state.settings && IT.state.settings.sound) {
        try {
          const AC = window.AudioContext || window.webkitAudioContext;
          if (!AC) return;
          if (!audioCtx) audioCtx = new AC();
          if (audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});
        } catch (err) { /* ignore */ }
      }
    }, { once: true });
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) return;
      tick();
      checkReminder();
    });
    window.addEventListener('hashchange', onRouteChange);
    const toggleDetails = (e) => {
      if (e.target && e.target.classList && e.target.classList.contains('price-details')) {
        IT.ui.pricesOpen = !!e.target.open;
      }
    };
    document.addEventListener('toggle', toggleDetails, true);
  }

  /* ---------- Init ---------- */
  function hydrateIcons() {
    document.querySelectorAll('[data-icon]').forEach((span) => {
      const name = span.dataset.icon;
      span.innerHTML = IT.icon(name);
    });
  }

  function hideBoot() {
    const boot = $('boot-loader');
    if (!boot) return;
    boot.classList.add('is-hiding');
    document.body.classList.add('is-ready');
    setTimeout(() => {
      if (boot.parentNode) boot.parentNode.removeChild(boot);
    }, 520);
  }

  function init() {
    hydrateIcons();
    IT.loadState();
    IT.loadTimers();
    bindEvents();
    currentRoute = parseHash(true);
    renderDock();
    render({ scrollTop: true });
    if (IT.timers.rest.active) {
      renderDock();
      updateMiniTimer();
    }
    tick();
    tickHandle = setInterval(tick, 250);
    reminderHandle = setInterval(checkReminder, 20000);
    setTimeout(checkReminder, 3000);
    setTimeout(hideBoot, 620);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
