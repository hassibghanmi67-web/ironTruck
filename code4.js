(function () {
  'use strict';

  const D = window.IRON_DATA;
  const IT = window.IRON;
  const V = (IT.v = IT.v || {});
  const { PHASES, DAYS, DAY_ORDER, TRAINING_DAYS, EXERCISES, MEALS } = D;

  /* ---------- Shared UI atoms ---------- */
  function ring(pct, opts) {
    const o = opts || {};
    const size = o.size || 120;
    const stroke = o.stroke || 10;
    const r = (size - stroke) / 2;
    const c = 2 * Math.PI * r;
    const p = Math.max(0, Math.min(100, Number(pct) || 0));
    const offset = c * (1 - p / 100);
    const label = o.label != null ? o.label : `${Math.round(p)}%`;
    return `<div class="ring ${o.tone ? `ring-${o.tone}` : ''} ${o.className || ''}" style="width:${size}px;height:${size}px">
      <svg viewBox="0 0 ${size} ${size}" aria-hidden="true">
        <circle class="ring-track" cx="${size / 2}" cy="${size / 2}" r="${r.toFixed(2)}" stroke-width="${stroke}"/>
        <circle class="ring-fill" cx="${size / 2}" cy="${size / 2}" r="${r.toFixed(2)}" stroke-width="${stroke}" stroke-dasharray="${c.toFixed(2)}" stroke-dashoffset="${offset.toFixed(2)}"/>
      </svg>
      <div class="ring-center"><strong>${label}</strong>${o.sub ? `<span>${o.sub}</span>` : ''}</div>
    </div>`;
  }

  function pbar(pct, opts) {
    const o = opts || {};
    const p = Math.max(0, Math.min(100, Number(pct) || 0));
    return `<div class="pbar ${o.className || ''}" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(p)}" aria-label="${IT.esc(o.label || 'Progress')}"><span style="width:${p}%"></span></div>`;
  }

  function pill(text, variant, iconName) {
    return `<span class="pill pill-${variant || 'neutral'}">${iconName ? IT.icon(iconName) : ''}<span>${text}</span></span>`;
  }

  function hashFor(view, params) {
    const q = new URLSearchParams();
    Object.entries(params || {}).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== '') q.set(k, String(v));
    });
    const qs = q.toString();
    return `#/${view}${qs ? `?${qs}` : ''}`;
  }

  function weekSwitcher(view, week, opts) {
    const o = opts || {};
    const current = IT.currentContext().week;
    const day = o.day && DAYS[o.day] ? o.day : '';
    const hrefFor = (w) => {
      if (view === 'program') return hashFor('program', { week: w, phase: IT.phaseOfWeek(w).id });
      if (view === 'workout') return hashFor('workout', { week: w, day });
      return hashFor(view, { week: w });
    };
    const prev = Math.max(1, week - 1);
    const next = Math.min(20, week + 1);
    return `<div class="week-switcher">
      <a class="icon-btn sm ${week <= 1 ? 'is-disabled' : ''}" href="${week <= 1 ? hashFor(view, { week: 1, ...(view === 'workout' && day ? { day } : {}) }) : hrefFor(prev)}" aria-label="Previous week" ${week <= 1 ? 'tabindex="-1" aria-disabled="true"' : ''}>${IT.icon('chevronLeft')}</a>
      <label class="week-select-wrap">
        <span class="sr-only">Select week</span>
        <select data-change="jump-week" data-view="${view}" data-extra="${day}" data-focus-id="week-jump-${view}" aria-label="Select training week">
          ${Array.from({ length: 20 }, (_, i) => i + 1).map((w) => `<option value="${w}" ${w === week ? 'selected' : ''}>Week ${String(w).padStart(2, '0')} · ${IT.phaseOfWeek(w).month}</option>`).join('')}
        </select>
        ${IT.icon('chevronDown')}
      </label>
      <a class="icon-btn sm ${week >= 20 ? 'is-disabled' : ''}" href="${week >= 20 ? hashFor(view, { week: 20, ...(view === 'workout' && day ? { day } : {}) }) : hrefFor(next)}" aria-label="Next week" ${week >= 20 ? 'tabindex="-1" aria-disabled="true"' : ''}>${IT.icon('chevronRight')}</a>
      ${week !== current ? `<a class="btn btn-ghost btn-sm jump-current" href="${hrefFor(current)}">${IT.icon('target')} Current week</a>` : ''}
    </div>`;
  }

  function pageHead(eyebrow, title, sub, actions) {
    return `<div class="page-head">
      <div class="page-head-copy">
        <div class="eyebrow">${eyebrow || ''}</div>
        <h2 class="page-title">${title}</h2>
        ${sub ? `<p class="page-sub">${sub}</p>` : ''}
      </div>
      ${actions ? `<div class="page-head-actions">${actions}</div>` : ''}
    </div>`;
  }

  function sectionHead(title, sub, link) {
    return `<div class="section-head">
      <div><h3 class="section-title">${title}</h3>${sub ? `<p class="section-sub">${sub}</p>` : ''}</div>
      ${link ? `<a class="text-link" href="${link.href}">${link.label} ${IT.icon('arrowRight')}</a>` : ''}
    </div>`;
  }

  function blockTargetText(b) {
    return b.kind === 'duration' ? b.target : `${b.sets} × ${b.reps}`;
  }

  function shortDayList(days) {
    return days.map((d) => DAYS[d].short).join(', ');
  }

  function nextTrainingAfter(week, dayId) {
    let w = week;
    let idx = DAYS[dayId].index + 1;
    while (w <= 20) {
      while (idx <= 6) {
        const d = DAY_ORDER[idx];
        if (DAYS[d].type === 'training') return { week: w, dayId: d };
        idx += 1;
      }
      w += 1;
      idx = 0;
    }
    return null;
  }

  function greetingWord() {
    const h = new Date().getHours();
    if (h < 12) return 'Good morning';
    if (h < 18) return 'Good afternoon';
    return 'Good evening';
  }

  function todayNutritionMini(date) {
    const stats = IT.getDayMealStats(date);
    return `<div class="dash-nutrition">
      <div class="dash-nutrition-head">
        ${ring(stats.checked, { size: 62, stroke: 6, label: `${stats.checked}/4`, className: 'ring-sm', tone: stats.checked === 4 ? 'green' : '' })}
        <div><strong>${stats.checked} of 4 meals</strong><span>${stats.checked === 4 ? 'Today’s plate is fully checked.' : 'Tick meals as you eat — no calorie targets here.'}</span></div>
      </div>
      <div class="meal-mini-list">
        ${stats.meals.map((m) => `<div class="meal-mini ${m.checked ? 'is-done' : ''}">
          <button type="button" class="tick ${m.checked ? 'is-done' : ''}" role="checkbox" aria-checked="${m.checked}" aria-label="Mark ${IT.esc(m.name)} ${m.checked ? 'not eaten' : 'eaten'}" data-action="toggle-meal" data-date="${date}" data-meal="${m.mealId}" data-focus-id="dash-meal-${m.mealId}">${m.checked ? IT.icon('check') : ''}</button>
          <div class="meal-mini-copy"><strong>${IT.esc(m.swapped ? m.name : m.meta.name)}</strong><span>${m.meta.time} · ${IT.esc(m.items.map((it) => `${IT.fmtQty(it.qty)} ${it.unit}`).slice(0, 2).join(', '))}${m.items.length > 2 ? '…' : ''}</span></div>
          ${m.swapped ? pill('Swap', 'purple') : ''}
        </div>`).join('')}
      </div>
      <a class="text-link dash-nutrition-link" href="${hashFor('nutrition', { date })}">Open nutrition & swaps ${IT.icon('arrowRight')}</a>
    </div>`;
  }

  /* ---------- Dashboard ---------- */
  function renderDashboard() {
    const S = IT.state;
    const ctx = IT.currentContext();
    const ws = IT.getWeekStats(ctx.week);
    const overall = IT.getOverallStats();
    const next = IT.getNextWorkout();
    const streak = IT.getStreaks();
    const phase = ws.phase;
    const rawName = S.settings.name || 'Athlete';
    const name = IT.esc(rawName);
    const todayDay = DAYS[ctx.todayDayId];
    const todayDate = ctx.today;

    let heroNote = '';
    let dayKicker = 'Current training day';
    let dayTitle = todayDay.title;
    let daySub = IT.fmtDayDate(todayDate);
    let dayIcon = todayDay.type === 'training' ? 'dumbbell' : 'moon';
    if (ctx.beforeStart) {
      heroNote = `Your 20-week block begins on <strong>${IT.fmtDayDate(S.settings.startDate)}</strong>. Week 1 is ready — open your first session whenever you are.`;
      dayKicker = 'Before week 1';
      dayTitle = 'Starts Monday';
      daySub = IT.fmtDayDate(S.settings.startDate);
      dayIcon = 'calendar';
    } else if (ctx.afterProgram) {
      heroNote = `The 20-week calendar window is complete, but every week stays open. Log any open session or review your progress.`;
      dayKicker = 'After week 20';
      dayTitle = 'Keep moving';
      daySub = 'All 20 weeks stay open';
      dayIcon = 'flame';
    } else if (todayDay.type === 'training') {
      const ts = ws.sessions.find((s) => s.dayId === ctx.todayDayId);
      if (ts && ts.complete) {
        heroNote = `Today is <strong>${todayDay.name} — ${todayDay.title}</strong>, and it is already complete. Recovery, meals and sleep are your next job.`;
      } else {
        heroNote = `Today is <strong>${todayDay.name} — ${todayDay.title}</strong>. Tick each set as you finish it; your progress updates from real work only.`;
      }
      dayTitle = todayDay.title + (todayDay.subtitle ? ` · ${todayDay.subtitle}` : '');
    } else {
      heroNote = `Today is <strong>${todayDay.name} — a recovery day</strong>. Easy movement, balanced meals and good sleep set up your next session.`;
      dayTitle = 'Recovery Day';
    }

    const weekStrip = DAY_ORDER.map((dId) => {
      const day = DAYS[dId];
      const date = IT.addDays(ws.start, day.index);
      const sess = ws.sessions.find((s) => s.dayId === dId);
      let statusKey = 'recovery';
      let statusText = 'Recovery';
      if (sess) {
        statusKey = sess.status;
        statusText = sess.status === 'completed' ? 'Complete' : sess.status === 'missed' ? 'Missed' : sess.status === 'today' ? 'Today' : 'Scheduled';
      } else if (date === todayDate) {
        statusKey = 'today-rest';
        statusText = 'Today · Rest';
      }
      const isToday = date === todayDate;
      const iconName = statusKey === 'completed' ? 'check' : statusKey === 'missed' ? 'x' : statusKey === 'today' ? 'play' : statusKey === 'upcoming' ? 'clock' : 'moon';
      return `<a class="strip-day is-${statusKey} ${isToday ? 'is-today' : ''}" href="${hashFor('workout', { week: ctx.week, day: dId })}" aria-label="${day.name}, ${IT.fmtShort(date)}: ${statusText}">
        <span class="strip-dow">${day.short}</span>
        <span class="strip-date">${IT.parseISO(date).getDate()}</span>
        <span class="strip-icon">${IT.icon(iconName)}</span>
        <span class="strip-state">${statusText}</span>
        ${isToday ? '<span class="strip-now">Today</span>' : ''}
      </a>`;
    }).join('');

    let nextCard;
    if (next) {
      const ns = IT.getSessionStats(next.week, next.dayId);
      const isToday = next.date === todayDate;
      const exPreview = ns.blocks.map((b) => `<span class="preview-ex ${b.lock ? 'is-locked' : ''}">${b.lock ? IT.icon('lock') : ''}${IT.esc(b.name)} <em>${IT.esc(b.target)}</em></span>`).join('');
      nextCard = `<div class="next-card card card-glow">
        <div class="next-head">
          <div class="eyebrow">${IT.icon('calendar')} Next scheduled workout</div>
          <div class="next-head-pills">
            ${isToday ? pill('Today', 'purple', 'flame') : pill(`Week ${next.week}`, 'neutral')}
            ${next.day.safety ? pill('Shoulder-safe', 'blue', 'shield') : ''}
          </div>
        </div>
        <div class="next-body">
          <div class="next-date-tile">
            <span>${next.day.short}</span>
            <strong>${IT.parseISO(next.date).getDate()}</strong>
            <em>${IT.fmtShort(next.date).split(' ')[1]}</em>
          </div>
          <div class="next-copy">
            <h4 class="next-title">${IT.esc(next.day.title)}${next.day.subtitle ? ` <span>${IT.esc(next.day.subtitle)}</span>` : ''}</h4>
            <p class="next-meta">${IT.fmtDayDate(next.date)} · ${next.day.duration} · ${ns.activeExercises} active exercise${ns.activeExercises === 1 ? '' : 's'} · ${IT.esc(next.phase.month)}</p>
            <div class="preview-ex-list">${exPreview}</div>
          </div>
          <div class="next-cta">
            <a class="btn btn-primary" href="${hashFor('workout', { week: next.week, day: next.dayId })}">Open workout ${IT.icon('arrowRight')}</a>
            <span class="next-cta-note">${isToday ? 'Scheduled for today' : `In ${IT.diffDays(todayDate, next.date)} day${IT.diffDays(todayDate, next.date) === 1 ? '' : 's'}`}</span>
          </div>
        </div>
      </div>`;
    } else if (overall.completed >= 80) {
      nextCard = `<div class="next-card card next-empty">
        <div class="empty-orb">${IT.icon('trophy')}</div>
        <div><h4>All 80 sessions complete.</h4><p>Every scheduled workout across all 20 weeks is logged. Review your history, milestones and consistency chart.</p><a class="btn btn-primary btn-sm" href="#/progress">View progress ${IT.icon('arrowRight')}</a></div>
      </div>`;
    } else {
      nextCard = `<div class="next-card card next-empty">
        <div class="empty-orb">${IT.icon('calendar')}</div>
        <div><h4>No upcoming sessions left</h4><p>There are ${overall.remaining} open session${overall.remaining === 1 ? '' : 's'} earlier in the program. Every week stays open so you can log them when it suits you.</p><a class="btn btn-secondary btn-sm" href="#/program">Open 20-week plan ${IT.icon('arrowRight')}</a></div>
      </div>`;
    }

    const todayNut = todayNutritionMini(todayDate);
    const nextDelta = next ? IT.diffDays(todayDate, next.date) : 0;

    return `
      ${IT.storageAvailable ? '' : `<div class="storage-warning card">${IT.icon('alert')} <div><strong>Local storage is unavailable.</strong><span>Your changes will work for this visit but will not be saved after you close the app. Check private-browsing or storage settings, or export a backup from Settings.</span></div></div>`}
      <section class="hero">
        <div class="hero-grid-lines" aria-hidden="true"></div>
        <div class="hero-copy">
          <div class="eyebrow hero-eyebrow"><span class="live-dot"></span> Week ${ctx.week} of 20 <i></i> ${phase.month} · ${phase.short}${ctx.beforeStart ? ' <i></i> Starts soon' : ''}</div>
          <h2 class="hero-title">${greetingWord()},<br><span>${name}.</span></h2>
          <p class="hero-text">${heroNote}</p>
          <div class="hero-actions">
            ${next ? `<a class="btn btn-primary btn-lg" href="${hashFor('workout', { week: next.week, day: next.dayId })}">${IT.icon('dumbbell')} ${next.date === todayDate ? 'Start today’s workout' : 'Open next workout'} ${IT.icon('arrowRight')}</a>` : `<a class="btn btn-primary btn-lg" href="#/progress">${IT.icon('chart')} Review progress ${IT.icon('arrowRight')}</a>`}
            <a class="btn btn-secondary btn-lg" href="${hashFor('weekly', { week: ctx.week })}">${IT.icon('calendar')} Weekly tracker</a>
          </div>
          <div class="hero-meta">
            <span class="hero-meta-item">${IT.icon('target')} ${phase.month}: ${phase.short}</span>
            <span class="hero-meta-item">${IT.icon('flame')} ${streak.current} session streak</span>
            <span class="hero-meta-item">${IT.icon('shield')} Shoulder clearance: ${S.settings.shoulderCleared ? 'confirmed' : 'not yet'}</span>
          </div>
        </div>
        <div class="hero-visual">
          <div class="hero-week-ghost" aria-hidden="true">${String(ctx.week).padStart(2, '0')}</div>
          <div class="hero-pulse">
            <div class="hero-pulse-head"><span>Weekly pulse</span>${pill(`Week ${ctx.week}`, 'purple')}</div>
            <div class="hero-pulse-body">
              ${ring(ws.pct, { size: 138, stroke: 11, sub: 'of 4 sessions', className: 'ring-hero' })}
              <div class="pulse-facts">
                <div><strong>${ws.completed}<small>/4</small></strong><span>Workouts complete</span></div>
                <div><strong>${ws.habit.totalChecked}<small>/6</small></strong><span>Weekly checklist</span></div>
              </div>
            </div>
            <div class="hero-pulse-bar">
              <span>Week ${ctx.week} · ${IT.fmtRange(ws.start, ws.end)}</span>
              <span>${ws.missed === 0 ? 'No missed sessions' : `${ws.missed} missed`}</span>
            </div>
          </div>
        </div>
      </section>

      <section class="stat-grid stat-grid-4" aria-label="Your training snapshot">
        <article class="stat-card card">
          <div class="stat-top"><span class="stat-icon">${IT.icon('calendar')}</span><span class="stat-label">Current training week</span></div>
          <div class="stat-value">Week ${String(ctx.week).padStart(2, '0')}</div>
          <div class="stat-sub">${IT.fmtRange(ws.start, ws.end)} · ${phase.month}</div>
          <a class="stat-link" href="${hashFor('program', { week: ctx.week, phase: phase.id })}">Open 20-week plan ${IT.icon('arrowRight')}</a>
        </article>
        <article class="stat-card card">
          <div class="stat-top"><span class="stat-icon">${IT.icon(dayIcon)}</span><span class="stat-label">${dayKicker}</span></div>
          <div class="stat-value stat-value-sm">${IT.esc(dayTitle)}</div>
          <div class="stat-sub">${IT.esc(daySub)}</div>
          <a class="stat-link" href="${hashFor('workout', { week: ctx.week, day: ctx.todayDayId })}">View today’s plan ${IT.icon('arrowRight')}</a>
        </article>
        <article class="stat-card card">
          <div class="stat-top"><span class="stat-icon">${IT.icon('target')}</span><span class="stat-label">Weekly completion</span></div>
          <div class="stat-value">${ws.pct}<small>%</small></div>
          <div class="stat-sub">${ws.completed} of 4 workouts · ${ws.doneSets}/${ws.totalSets} sets checked</div>
          ${pbar(ws.pct, { label: 'Weekly workout completion' })}
        </article>
        <article class="stat-card card">
          <div class="stat-top"><span class="stat-icon">${IT.icon('dumbbell')}</span><span class="stat-label">Completed workouts</span></div>
          <div class="stat-value">${overall.completed}<small>/ 80</small></div>
          <div class="stat-sub">${overall.missed === 0 ? 'No sessions marked missed' : `${overall.missed} scheduled session${overall.missed === 1 ? '' : 's'} missed so far`}</div>
          ${pbar(overall.pct, { label: 'Overall program completion', className: 'pbar-soft' })}
        </article>
      </section>

      <section class="dash-grid">
        <div class="dash-main">
          ${nextCard}
          <div class="week-overview card">
            ${sectionHead('This week', `Week ${ctx.week} at a glance · ${IT.fmtRange(ws.start, ws.end)}`, { href: hashFor('weekly', { week: ctx.week }), label: 'Weekly tracker' })}
            <div class="week-strip">${weekStrip}</div>
            <div class="week-overview-foot">
              <span>${IT.icon('moon')} Wed, Fri & Sun are recovery days — they never count as missed workouts.</span>
              <span>${IT.icon('checkCircle')} ${ws.habit.totalChecked} of 6 weekly habits checked</span>
            </div>
          </div>
        </div>
        <aside class="dash-side">
          <div class="card today-nutrition-card">
            ${sectionHead('Today’s nutrition', IT.fmtDayDate(todayDate), { href: hashFor('nutrition', { date: todayDate }), label: 'All meals' })}
            ${todayNut}
          </div>
          <div class="card mini-coach-card">
            <div class="eyebrow">${IT.icon('sparkles')} Today’s focus</div>
            <h4>${ctx.beforeStart ? 'Set up your first week' : (todayDay.type === 'training' && !(ws.sessions.find((s) => s.dayId === ctx.todayDayId) || {}).complete ? 'Beat yesterday by one clean rep' : 'Recover like it’s part of the plan')}</h4>
            <p>${ctx.beforeStart ? 'Confirm your shoulder clearance status in Settings, glance through the exercise library, then start Week 1 on Monday. Nothing is logged until you tick it.' : (todayDay.type === 'training' ? 'Use controlled form, rest when the timer says, and tick each set only after you finish it. Honest logs build better progress.' : 'Keep movement easy today. Tick your weekly habits in the tracker, drink water and get to bed on time.')}</p>
            <a class="text-link" href="#/settings">${IT.icon('shield')} Review shoulder safety & settings ${IT.icon('arrowRight')}</a>
          </div>
        </aside>
      </section>

      <section class="journey-card card">
        <div class="journey-head">
          <div>
            <div class="eyebrow">${IT.icon('map')} The 20-week journey</div>
            <h3 class="journey-title">CONSISTENCY <span>COMPOUNDS.</span></h3>
            <p class="section-sub">Real progress only: ${overall.completed} of 80 scheduled workouts complete${overall.missed ? `, ${overall.missed} missed so far` : ''}. Nothing here is pre-filled.</p>
          </div>
          <div class="journey-score">
            <strong>${overall.pct}<small>%</small></strong>
            <span>program completed</span>
          </div>
        </div>
        <div class="journey-progress">
          ${pbar(overall.pct, { className: 'pbar-xl', label: '20-week program progress' })}
          <div class="journey-scale"><span>Week 1</span><span>Week 5</span><span>Week 9</span><span>Week 13</span><span>Week 17</span><span>Week 20</span></div>
        </div>
        <div class="journey-phases">
          ${PHASES.map((p) => {
            const ps = IT.getPhaseStats(p.id);
            const isCurrent = ctx.week >= p.weeks[0] && ctx.week <= p.weeks[1];
            return `<a class="journey-phase ${isCurrent ? 'is-current' : ''}" href="${hashFor('program', { week: Math.min(Math.max(ctx.week, p.weeks[0]), p.weeks[1]), phase: p.id })}">
              <div class="journey-phase-top"><span>${p.month}</span>${isCurrent ? pill('Now', 'purple') : ''}</div>
              <strong>${p.short}</strong>
              <div class="journey-phase-meta"><span>Weeks ${p.weeks[0]}–${p.weeks[1]}</span><span>${ps.completed}/16</span></div>
              ${pbar(ps.pct, { label: `${p.month} completion` })}
            </a>`;
          }).join('')}
        </div>
      </section>
    `;
  }

  /* ---------- Workout view ---------- */
  function gateBox(block) {
    if (block.lock === 'clearance') {
      return `<div class="gate-box gate-locked">
        <span class="gate-icon">${IT.icon('lock')}</span>
        <div><strong>Wall Push-ups are locked until shoulder clearance.</strong><p>This exercise only unlocks after medical clearance is recorded in <a href="#/settings">Settings</a>. You can still finish today’s session with Bird Dog, Gentle Scapular Mobility and Walking.</p></div>
      </div>`;
    }
    if (block.lock === 'pain') {
      return `<div class="gate-box gate-pain">
        <span class="gate-icon">${IT.icon('shield')}</span>
        <div><strong>Confirm today is pain-free to unlock.</strong><p>Use the pain-free check in the shoulder-safe banner above. If anything hurts, leave Wall Push-ups unticked and skip it — the rest of the session still counts.</p></div>
      </div>`;
    }
    return '';
  }

  function durationPanel(block, week, dayId) {
    const key = `${week}-${dayId}-${block.exId}`;
    const initial = IT.durationInitialSeconds(block, week);
    const timer = IT.durTimers[key];
    const total = timer ? timer.total : initial;
    const remaining = timer ? timer.remaining : initial;
    const running = !!(timer && timer.running);
    const canReset = !!(timer && (running || remaining < total || (timer && timer.finished)));
    const finished = !!(timer && timer.finished);
    const btnLabel = running ? 'Pause' : (finished || remaining <= 0 ? 'Restart' : (timer && remaining < total ? 'Resume' : 'Start'));
    const label = block.exId === 'wall-sit' ? 'Hold timer' : (block.exId === 'scapular-mobility' ? 'Mobility timer' : 'Walk timer');
    const pct = total > 0 ? Math.max(0, Math.min(100, (remaining / total) * 100)) : 0;
    return `<div class="duration-panel ${running ? 'is-running' : ''} ${finished ? 'is-finished' : ''}" data-dur-panel="${key}">
      <div class="dur-clock">
        <div class="dur-clock-top"><span class="eyebrow">${label}</span>${running ? `<span class="live-tag"><i></i> Running</span>` : (finished ? `<span class="pill pill-green">${IT.icon('check')} Time’s up</span>` : '')}</div>
        <strong class="dur-time" data-dur-time="${key}">${IT.fmtClock(Math.ceil(remaining / 1000))}</strong>
        <div class="dur-bar"><span data-dur-bar="${key}" style="width:${pct}%"></span></div>
        ${finished ? `<span class="dur-note">Time is up. The timer never ticks the box for you — mark the set below only if you completed it.</span>` : `<span class="dur-note">Timer only counts down. You stay in control of the checkbox.</span>`}
      </div>
      <div class="dur-actions">
        <button type="button" class="btn btn-primary btn-sm" data-action="dur-toggle" data-key="${key}" data-seconds="${initial}" data-label="${IT.esc(block.name)}" data-focus-id="dur-toggle-${key}" ${block.lock ? 'disabled' : ''}>${IT.icon(running ? 'pause' : 'play')} ${btnLabel}</button>
        <button type="button" class="btn btn-secondary btn-sm" data-action="dur-reset" data-key="${key}" data-seconds="${initial}" data-label="${IT.esc(block.name)}" data-focus-id="dur-reset-${key}" ${canReset ? '' : 'disabled'}>${IT.icon('rotate')} Reset</button>
        ${block.exId === 'brisk-walking' ? `<button type="button" class="btn btn-ghost btn-sm" data-action="dur-add5" data-key="${key}" data-seconds="${initial}" data-label="${IT.esc(block.name)}" data-focus-id="dur-add5-${key}" ${block.lock ? 'disabled' : ''}>${IT.icon('plus')} 5 min</button>` : ''}
      </div>
    </div>`;
  }

  function setRow(block, week, dayId, index, actual, unit) {
    const done = !!block.flags[index];
    const locked = !!block.lock;
    const targetLine = block.kind === 'duration' ? (block.sets > 1 ? `${IT.fmtDurationShort(block.seconds)} hold` : IT.fmtDurationShort(block.seconds)) : `${block.reps} reps`;
    const placeholder = block.kind === 'duration' ? (block.seconds >= 60 ? block.seconds / 60 : block.seconds) : block.reps;
    const step = block.kind === 'reps' ? '1' : (block.seconds >= 60 ? '0.5' : '1');
    return `<div class="set-row ${done ? 'is-done' : ''} ${locked ? 'is-disabled' : ''}">
      <button type="button" class="set-tick ${done ? 'is-done' : ''}" role="checkbox" aria-checked="${done}" aria-label="${done ? 'Uncheck' : 'Mark'} ${IT.esc(block.name)} set ${index + 1} ${done ? 'as not complete' : 'complete'}" data-action="toggle-set" data-week="${week}" data-day="${dayId}" data-ex="${block.exId}" data-index="${index}" data-focus-id="set-${week}-${dayId}-${block.exId}-${index}" ${locked ? 'disabled' : ''}>${done ? IT.icon('check') : `<span>${index + 1}</span>`}</button>
      <div class="set-info"><strong>Set ${index + 1}</strong><span>${targetLine}</span></div>
      <label class="actual-field ${locked ? 'is-disabled' : ''}">
        <span>Actual</span>
        <span class="actual-input-wrap">
          <input type="number" inputmode="decimal" min="0" step="${step}" placeholder="${placeholder}" value="${actual != null ? actual : ''}" data-change="actual" data-week="${week}" data-day="${dayId}" data-ex="${block.exId}" data-index="${index}" data-unit="${unit}" data-focus-id="actual-${week}-${dayId}-${block.exId}-${index}" aria-label="${IT.esc(block.name)} set ${index + 1} actual ${unit}" ${locked ? 'disabled' : ''}>
          <em>${unit}</em>
        </span>
      </label>
    </div>`;
  }

  function renderExerciseCard(block, week, dayId, index) {
    const S = IT.state;
    const key = IT.sessionKey(week, dayId);
    const session = S.workouts[key];
    const actualArr = session && session.actual ? (session.actual[block.exId] || []) : [];
    const restSec = S.settings.restSeconds;
    const demo = window.IRON_DEMOS[block.exId] || '';
    const unit = IT.actualUnit(block);
    const statusPill = block.lock
      ? pill(block.lock === 'clearance' ? 'Locked · clearance needed' : 'Locked · pain-free check needed', 'locked', 'lock')
      : block.complete ? pill('Exercise complete', 'green', 'check') : pill(`${block.doneSets}/${block.sets} sets`, 'neutral');
    const rows = block.flags.map((_, i) => setRow(block, week, dayId, i, actualArr[i], unit)).join('');
    return `<article class="exercise-card card ${block.complete ? 'is-complete' : ''} ${block.lock ? 'is-locked' : ''}" id="exercise-${block.exId}">
      <div class="exercise-demo-wrap">
        ${demo}
        <span class="demo-index">${String(index + 1).padStart(2, '0')}</span>
        ${block.gated ? `<span class="demo-tag">${IT.icon('shield')} Shoulder-gated</span>` : ''}
      </div>
      <div class="exercise-body">
        <div class="exercise-head">
          <div class="exercise-title-wrap">
            <div class="eyebrow">Exercise ${String(index + 1).padStart(2, '0')} · ${block.focus}</div>
            <h4 class="exercise-name">${IT.esc(block.name)}</h4>
          </div>
          <div class="exercise-head-right">
            <span class="target-chip">${IT.esc(block.target)}</span>
            ${statusPill}
          </div>
        </div>
        <p class="exercise-summary">${IT.esc(block.summary)}</p>
        ${block.layerCue ? `<div class="layer-cue">${IT.icon('sparkles')} <span>${IT.esc(block.layerCue)}</span></div>` : ''}
        ${block.lock ? gateBox(block) : ''}
        ${block.kind === 'duration' ? durationPanel(block, week, dayId) : ''}
        <div class="sets" aria-label="${IT.esc(block.name)} set tracker">${rows}</div>
        <div class="exercise-foot">
          <details class="cue-details">
            <summary>${IT.icon('info')} Form cues & safety</summary>
            <ul>${block.cues.map((c) => `<li>${IT.esc(c)}</li>`).join('')}</ul>
            <p class="cue-safety">${IT.icon('shield')} <span>${IT.esc(block.safety)}</span></p>
          </details>
          ${block.rest > 0 ? `<div class="exercise-rest"><span>${IT.icon('timer')} Rest ${restSec}s between sets</span><button type="button" class="btn btn-ghost btn-sm" data-action="rest-from-exercise" data-label="${IT.esc(block.name)}" data-focus-id="rest-btn-${block.exId}" ${block.lock ? 'disabled' : ''}>Start rest</button></div>` : `<span class="no-rest-note">${IT.icon('clock')} Continuous activity — no rest timer needed.</span>`}
        </div>
      </div>
    </article>`;
  }

  function renderRecovery(week, dayId, date) {
    const day = DAYS[dayId];
    const next = nextTrainingAfter(week, dayId);
    const ctx = IT.currentContext();
    const isToday = date === ctx.today;
    return `<section class="recovery-hero card">
      <div class="recovery-art" aria-hidden="true">
        <div class="recovery-orbit orbit-1"></div>
        <div class="recovery-orbit orbit-2"></div>
        <div class="recovery-moon">${IT.icon('moon')}</div>
        <span class="recovery-star s1">${IT.icon('sparkles')}</span>
        <span class="recovery-star s2">${IT.icon('heart')}</span>
      </div>
      <div class="recovery-copy">
        <div class="eyebrow">${day.name} · ${IT.fmtShort(date)} ${isToday ? '· Today' : ''}</div>
        <h3 class="recovery-title">RECOVERY <span>DAY.</span></h3>
        <p class="recovery-lead">${IT.esc(day.tagline)}. Recovery days are scheduled on purpose — no missed workout is counted today, and there is nothing to tick off here.</p>
        <div class="recovery-tips">
          <div class="recovery-tip"><span>${IT.icon('heart')}</span><strong>Easy movement</strong><p>A relaxed 10–20 minute walk only if you feel good. No hard sessions.</p></div>
          <div class="recovery-tip"><span>${IT.icon('apple')}</span><strong>Eat & hydrate</strong><p>Keep your regular balanced meals and drink water through the day.</p></div>
          <div class="recovery-tip"><span>${IT.icon('moon')}</span><strong>Sleep well</strong><p>Aim for a consistent bedtime so tomorrow’s session feels easier.</p></div>
        </div>
        <div class="recovery-actions">
          <a class="btn btn-primary" href="${hashFor('weekly', { week })}">${IT.icon('calendar')} Open weekly tracker</a>
          ${next ? `<a class="btn btn-secondary" href="${hashFor('workout', { week: next.week, day: next.dayId })}">Preview next session ${IT.icon('arrowRight')}</a>` : `<a class="btn btn-secondary" href="#/progress">Review progress ${IT.icon('arrowRight')}</a>`}
        </div>
      </div>
    </section>`;
  }

  function renderWorkout(params) {
    const S = IT.state;
    const ctx = IT.currentContext();
    const week = IT.clampInt(params.week, 1, 20, ctx.week);
    const dayId = DAYS[params.day] ? params.day : IT.getDefaultDayForWeek(week);
    const day = DAYS[dayId];
    const date = IT.dateFor(week, dayId);
    const phase = IT.phaseOfWeek(week);
    const ws = IT.getWeekStats(week);
    const isRecovery = day.type === 'recovery';
    const trainingSess = ws.sessions.find((s) => s.dayId === dayId);

    const tabs = DAY_ORDER.map((dId) => {
      const d = DAYS[dId];
      const dt = IT.addDays(ws.start, d.index);
      const sess = ws.sessions.find((s) => s.dayId === dId);
      const status = sess ? sess.status : (dt === ctx.today ? 'today-rest' : 'recovery');
      const isActive = dId === dayId;
      const stText = sess ? (sess.status === 'completed' ? 'Complete' : sess.status === 'missed' ? 'Missed' : sess.status === 'today' ? 'Today' : 'Scheduled') : 'Recovery';
      const stIcon = sess ? (sess.status === 'completed' ? 'check' : sess.status === 'missed' ? 'x' : sess.status === 'today' ? 'play' : 'clock') : 'moon';
      return `<a class="day-tab ${isActive ? 'is-active' : ''} is-${status} ${d.type === 'recovery' ? 'is-recovery-day' : ''}" href="${hashFor('workout', { week, day: dId })}" ${isActive ? 'aria-current="page"' : ''}>
        <div class="day-tab-top"><span class="day-tab-dow">${d.short}</span><span class="day-tab-date">${IT.parseISO(dt).getDate()}</span></div>
        <strong class="day-tab-title">${d.type === 'training' ? d.title : 'Recovery'}</strong>
        <span class="day-tab-status">${IT.icon(stIcon)} ${stText}${dt === ctx.today ? ' · Today' : ''}</span>
      </a>`;
    }).join('');

    let content = '';
    if (isRecovery) {
      content = renderRecovery(week, dayId, date);
    } else {
      const stats = IT.getSessionStats(week, dayId);
      const session = S.workouts[stats.key];
      const painFree = !!(session && session.painFree);
      const cleared = !!S.settings.shoulderCleared;
      const isToday = date === ctx.today;
      const sw = IT.timers.stopwatch;
      const elapsedSec = Math.floor(IT.stopwatchElapsed() / 1000);
      const swActive = sw.running || elapsedSec > 0;
      const safetyBanner = day.safety ? `<div class="safety-card ${cleared ? 'is-cleared' : ''}">
        <div class="safety-icon">${IT.icon('shield')}</div>
        <div class="safety-copy">
          <div class="safety-title-row"><strong>Shoulder-safe session</strong>${cleared ? pill('Clearance on', 'green', 'check') : pill('Clearance off', 'locked', 'lock')}</div>
          <p>Upper-body loading stays restricted until medical clearance. Wall Push-ups are the only loaded upper-body movement and appear <em>only</em> when clearance is confirmed in Settings <em>and</em> you confirm today is pain-free. Never train through pain.</p>
          <div class="safety-controls">
            ${cleared
              ? `<label class="pain-check ${painFree ? 'is-checked' : ''}"><input type="checkbox" data-change="toggle-pain-free" data-week="${week}" data-day="${dayId}" ${painFree ? 'checked' : ''} data-focus-id="pain-free-check"><span class="pain-box">${painFree ? IT.icon('check') : ''}</span><span><strong>My shoulder feels pain-free today</strong><em>Unlocks Wall Push-ups for this date only. Stop immediately if pain appears.</em></span></label>`
              : `<span class="safety-lock-note">${IT.icon('lock')} Wall Push-ups locked — <a href="#/settings">record shoulder clearance in Settings</a> if you have it. Bird Dog, Gentle Scapular Mobility and Walking are available now.</span>`}
          </div>
        </div>
      </div>` : '';
      const completeBanner = stats.complete ? `<div class="complete-banner">
        <span class="complete-icon">${IT.icon('check')}</span>
        <div class="complete-copy"><strong>Session complete — strong work.</strong><span>${session && session.completedAt ? `Finished ${IT.fmtStamp(session.completedAt)}` : 'All active sets checked'}${session && session.durationSeconds ? ` · Timer ${IT.fmtClock(session.durationSeconds)}` : ''} · ${stats.doneSets}/${stats.totalSets} sets · ${stats.activeExercises} exercise${stats.activeExercises === 1 ? '' : 's'} complete</span></div>
        <a class="btn btn-secondary btn-sm" href="${hashFor('weekly', { week })}">${IT.icon('calendar')} Weekly tracker</a>
      </div>` : '';
      content = `
        <section class="workout-hero card ${stats.complete ? 'is-complete' : ''}">
          <div class="workout-hero-top">
            <div class="workout-hero-copy">
              <div class="eyebrow">${IT.icon('dumbbell')} ${day.name} · ${IT.fmtShort(date)} ${isToday ? '<span class="today-tag">Today</span>' : ''}</div>
              <h3 class="workout-title">${IT.esc(day.title).toUpperCase()}${day.subtitle ? ` <span>${IT.esc(day.subtitle)}</span>` : ''}</h3>
              <p class="workout-tagline">${IT.esc(day.tagline)}. ${IT.esc(phase.month)}: ${IT.esc(phase.title)}.</p>
              <div class="chip-row">
                <span class="meta-chip">${IT.icon('map')} Week ${week} · ${IT.esc(phase.month)}</span>
                <span class="meta-chip">${IT.icon('clock')} ${day.duration}</span>
                <span class="meta-chip">${IT.icon('dumbbell')} ${stats.activeExercises} active exercise${stats.activeExercises === 1 ? '' : 's'}</span>
                ${stats.lockedExercises ? `<span class="meta-chip meta-locked">${IT.icon('lock')} ${stats.lockedExercises} shoulder-gated</span>` : ''}
              </div>
            </div>
            <div class="session-timer-box">
              <span class="eyebrow">${IT.icon('timer')} Session timer</span>
              <strong class="stopwatch-display" data-stopwatch>${IT.fmtClock(elapsedSec)}</strong>
              <div class="timer-buttons">
                <button type="button" class="btn btn-primary btn-sm" data-action="stopwatch-toggle" data-focus-id="stopwatch-toggle">${IT.icon(sw.running ? 'pause' : 'play')} ${sw.running ? 'Pause' : (swActive ? 'Resume' : 'Start')}</button>
                <button type="button" class="btn btn-ghost btn-sm" data-action="stopwatch-reset" data-focus-id="stopwatch-reset" ${swActive ? '' : 'disabled'}>${IT.icon('rotate')} Reset</button>
              </div>
            </div>
          </div>
          <div class="workout-progress-row">
            <div class="workout-progress-info">
              <span><strong>${stats.completedExercises}</strong> of ${stats.activeExercises} exercises complete</span>
              <span>${stats.doneSets} / ${stats.totalSets} sets checked · ${stats.pct}%</span>
            </div>
            ${pbar(stats.pct, { className: 'pbar-lg', label: 'Workout completion' })}
          </div>
        </section>
        ${completeBanner}
        ${safetyBanner}
        <div class="workout-section-head">
          <div><h3 class="section-title">TODAY’S <span>EXERCISES</span></h3><p class="section-sub">Tick a set only after you finish it. Rest timers start automatically after each checked set. Actual reps/time are optional.</p></div>
          <span class="meta-chip">${IT.icon('checkCircle')} ${stats.doneSets} of ${stats.totalSets} sets</span>
        </div>
        <div class="exercise-list">
          ${stats.blocks.map((b, i) => renderExerciseCard(b, week, dayId, i)).join('')}
        </div>
        <div class="workout-foot-note card">${IT.icon('info')} <p>Workout completion is calculated only from the sets you tick. Timers never mark anything complete. If you feel pain, stop and leave the set unticked.</p></div>
      `;
    }

    return `
      ${pageHead(`${IT.icon('dumbbell')} Training floor`, 'WORKOUT<span class="accent">.</span>', `Week ${week} of 20 · ${phase.month}: ${IT.esc(phase.title)}. Every week stays open — move back and forth freely.`, weekSwitcher('workout', week, { day: dayId }))}
      <div class="day-tabs" role="navigation" aria-label="Days of week ${week}">${tabs}</div>
      <div class="week-mini-summary">
        <span>${IT.icon('checkCircle')} <strong>${ws.completed}/4</strong> workouts complete this week</span>
        <span class="dot-sep"></span>
        <span>${IT.icon('calendar')} ${IT.fmtRange(ws.start, ws.end)}</span>
        <span class="dot-sep"></span>
        <a class="text-link" href="${hashFor('weekly', { week })}">Weekly tracker ${IT.icon('arrowRight')}</a>
      </div>
      ${content}
    `;
  }

  Object.assign(V, {
    ring, pbar, pill, hashFor, weekSwitcher, pageHead, sectionHead, blockTargetText, shortDayList, nextTrainingAfter,
    renderDashboard, renderWorkout
  });
})();
