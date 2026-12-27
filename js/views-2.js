(function () {
  'use strict';

  const D = window.IRON_DATA;
  const IT = window.IRON;
  const V = IT.v;
  const { PHASES, DIFFICULTY_LAYERS, DAYS, DAY_ORDER, TRAINING_DAYS, HABITS, MEALS } = D;

  /* ---------- Weekly tracker ---------- */
  function renderWeekly(params) {
    const S = IT.state;
    const ctx = IT.currentContext();
    const week = IT.clampInt(params.week, 1, 20, ctx.week);
    const ws = IT.getWeekStats(week);
    const phase = ws.phase;
    const habit = ws.habit;
    const streak = IT.getStreaks();
    const saved = S.weekly[week] || {};
    const checkin = S.checkins[week] || { energy: null, recovery: null, note: '' };

    const calendar = DAY_ORDER.map((dId) => {
      const day = DAYS[dId];
      const date = IT.addDays(ws.start, day.index);
      const sess = ws.sessions.find((s) => s.dayId === dId);
      const isToday = date === ctx.today;
      let key = 'recovery';
      let label = 'Recovery';
      let sub = 'Easy movement only';
      let iconName = 'moon';
      let detail = '';
      if (sess) {
        key = sess.status;
        iconName = sess.status === 'completed' ? 'check' : sess.status === 'missed' ? 'x' : sess.status === 'today' ? 'play' : 'clock';
        label = sess.status === 'completed' ? 'Workout complete' : sess.status === 'missed' ? 'Workout missed' : sess.status === 'today' ? 'Scheduled today' : 'Upcoming workout';
        sub = sess.status === 'completed' ? `${sess.doneSets}/${sess.totalSets} sets logged` : sess.status === 'missed' ? 'Still open to log from Workout' : (sess.day.duration || '');
        detail = `<div class="cal-progress">${V.pbar(sess.pct, { label: `${day.name} completion` })}<span>${sess.completedExercises}/${sess.activeExercises} exercises</span></div>`;
      } else if (isToday) {
        key = 'today-rest';
        label = 'Recovery today';
        sub = 'No workout to log';
      }
      return `<a class="cal-day is-${key} ${isToday ? 'is-today' : ''}" href="${V.hashFor('workout', { week, day: dId })}">
        <div class="cal-day-top"><span class="cal-dow">${day.short}</span><span class="cal-date">${IT.parseISO(date).getDate()}</span></div>
        <span class="cal-icon">${IT.icon(iconName)}</span>
        <strong class="cal-title">${day.type === 'training' ? IT.esc(day.title) : 'Recovery'}</strong>
        <span class="cal-label">${label}</span>
        <span class="cal-sub">${IT.esc(sub)}</span>
        ${detail}
        ${isToday ? '<span class="cal-today-tag">Today</span>' : ''}
      </a>`;
    }).join('');

    const habitRows = HABITS.map((h) => {
      if (h.auto) {
        const done = habit.sessionsItem;
        return `<div class="habit-row is-auto ${done ? 'is-done' : ''}">
          <span class="tick ${done ? 'is-done' : ''}" aria-hidden="true">${done ? IT.icon('check') : IT.icon('dumbbell')}</span>
          <div class="habit-copy"><strong>${IT.esc(h.label)} <span class="auto-tag">Auto</span></strong><span>${IT.esc(h.description)}</span></div>
          <div class="habit-auto-status"><strong>${habit.sessionsDone}/4</strong><span>${done ? 'Done' : 'workouts'}</span></div>
        </div>`;
      }
      const done = saved[h.id] === true;
      return `<button type="button" class="habit-row ${done ? 'is-done' : ''}" role="checkbox" aria-checked="${done}" data-action="toggle-habit" data-week="${week}" data-habit="${h.id}" data-focus-id="habit-${week}-${h.id}">
        <span class="tick ${done ? 'is-done' : ''}">${done ? IT.icon('check') : IT.icon(h.icon)}</span>
        <span class="habit-copy"><strong>${IT.esc(h.label)}</strong><span>${IT.esc(h.description)}</span></span>
        <span class="habit-state">${done ? 'Checked' : 'Tick when done'}</span>
      </button>`;
    }).join('');

    const weekIsUpcoming = ws.start > ctx.today;
    let statusPillText = 'This week';
    let statusTone = 'purple';
    if (week === ctx.week) {
      if (ctx.beforeStart) { statusPillText = 'Starts soon'; statusTone = 'neutral'; }
      else { statusPillText = 'This week'; statusTone = 'purple'; }
    } else if (ws.end < ctx.today) {
      statusPillText = ws.completed === 4 ? 'Strong week' : (ws.missed > 0 ? `${ws.missed} missed` : 'Past week');
      statusTone = ws.completed === 4 ? 'green' : (ws.missed > 0 ? 'red' : 'neutral');
    } else {
      statusPillText = 'Upcoming week';
      statusTone = 'neutral';
    }

    const historyRows = Array.from({ length: 20 }, (_, i) => i + 1).map((w) => {
      const hws = IT.getWeekStats(w);
      const p = hws.phase;
      const future = hws.start > ctx.today;
      const isCurrent = w === ctx.week;
      const isActive = w === week;
      const statusText = future ? 'Upcoming' : `${hws.completed} done · ${hws.missed} missed`;
      return `<a class="history-row ${isCurrent ? 'is-current' : ''} ${isActive ? 'is-active' : ''} ${future ? 'is-future' : ''}" href="${V.hashFor('weekly', { week: w })}">
        <span class="history-week">W${String(w).padStart(2, '0')}</span>
        <div class="history-mid">
          <div class="history-title"><strong>${p.month} · ${p.short}</strong><span>${IT.fmtRange(hws.start, hws.end)}</span></div>
          ${V.pbar(hws.pct, { label: `Week ${w} training completion` })}
        </div>
        <div class="history-nums"><strong>${hws.completed}/4</strong><span>${statusText}</span></div>
      </a>`;
    }).join('');

    const checkinSummary = checkin.energy || checkin.recovery || checkin.note
      ? `<div class="reflection-preview">
          <div class="reflection-metrics">
            <div><span>Energy</span><strong>${checkin.energy ? `${checkin.energy}/5` : '—'}</strong></div>
            <div><span>Recovery</span><strong>${checkin.recovery ? `${checkin.recovery}/5` : '—'}</strong></div>
          </div>
          ${checkin.note ? `<p class="reflection-note">“${IT.esc(checkin.note.slice(0, 180))}${checkin.note.length > 180 ? '…' : ''}”</p>` : '<p class="reflection-note is-empty">No weekly note written yet.</p>'}
        </div>`
      : `<div class="reflection-empty"><span>${IT.icon('edit')}</span><p>No check-in logged for Week ${week} yet. Record energy, recovery quality and a short note on the Progress page.</p></div>`;

    return `
      ${V.pageHead(`${IT.icon('calendar')} Habits & consistency`, 'WEEKLY <span class="accent">TRACKER.</span>', `Reviewing Week ${week} of 20 · ${phase.month}: ${IT.esc(phase.title)}. Past and upcoming weeks stay open.`, V.weekSwitcher('weekly', week))}

      <div class="week-banner card">
        <div class="week-banner-left">
          <div class="week-big">WEEK ${String(week).padStart(2, '0')}</div>
          <div class="week-banner-copy">
            <div class="chip-row"><span class="meta-chip">${IT.icon('calendar')} ${IT.fmtRange(ws.start, ws.end)}</span><span class="meta-chip">${IT.icon('map')} ${phase.month} · ${phase.short}</span>${V.pill(statusPillText, statusTone)}</div>
            <p>${weekIsUpcoming ? 'This week has not started yet. You can preview it or log ahead if you have already trained.' : 'Tick the weekly habits as they happen. Workout sessions update only from sets you check in the Workout tracker.'}</p>
          </div>
        </div>
        <div class="week-banner-actions">
          <a class="btn btn-primary btn-sm" href="${V.hashFor('workout', { week, day: IT.getDefaultDayForWeek(week) })}">${IT.icon('dumbbell')} Open workout</a>
          <a class="btn btn-secondary btn-sm" href="${V.hashFor('program', { week, phase: phase.id })}">${IT.icon('map')} Month plan</a>
        </div>
      </div>

      <section class="stat-grid stat-grid-4 weekly-stats" aria-label="Week ${week} summary">
        <article class="stat-card card stat-with-ring">
          ${V.ring(ws.pct, { size: 84, stroke: 8, sub: 'training', className: 'ring-md' })}
          <div>
            <div class="stat-label">Training completion</div>
            <div class="stat-inline"><strong>${ws.completed}/4</strong><span>workouts done</span></div>
            <div class="stat-sub">${ws.doneSets} of ${ws.totalSets} sets checked</div>
          </div>
        </article>
        <article class="stat-card card stat-with-ring">
          ${V.ring(habit.pct, { size: 84, stroke: 8, sub: 'checklist', className: 'ring-md', tone: habit.pct === 100 ? 'green' : '' })}
          <div>
            <div class="stat-label">Weekly checklist</div>
            <div class="stat-inline"><strong>${habit.totalChecked}/6</strong><span>items checked</span></div>
            <div class="stat-sub">${habit.sessionsItem ? '4-session item complete' : `${habit.sessionsDone}/4 sessions toward the auto item`}</div>
          </div>
        </article>
        <article class="stat-card card">
          <div class="stat-top"><span class="stat-icon stat-icon-flame">${IT.icon('flame')}</span><span class="stat-label">Training streak</span></div>
          <div class="stat-inline stat-inline-lg"><strong>${streak.current}</strong><span>session${streak.current === 1 ? '' : 's'} in a row</span></div>
          <div class="stat-sub">Best streak: ${streak.best} · recovery days never break it</div>
          <div class="streak-dots" aria-hidden="true">${Array.from({ length: Math.min(8, Math.max(1, streak.current)) }, () => '<i class="is-on"></i>').join('')}</div>
        </article>
        <article class="stat-card card">
          <div class="stat-top"><span class="stat-icon">${IT.icon('target')}</span><span class="stat-label">Completed vs missed</span></div>
          <div class="vs-row">
            <div class="vs-box vs-done"><strong>${ws.completed}</strong><span>Completed</span></div>
            <div class="vs-box vs-missed"><strong>${ws.missed}</strong><span>Missed</span></div>
            <div class="vs-box"><strong>${ws.upcoming + ws.todayPending}</strong><span>Still ahead</span></div>
          </div>
          <div class="stat-sub">${ws.missed === 0 ? 'Nothing missed in this week.' : `${ws.missed} session${ws.missed === 1 ? '' : 's'} not logged before the day passed.`}</div>
        </article>
      </section>

      <section class="weekly-grid">
        <div class="weekly-main">
          <div class="card checklist-card">
            ${V.sectionHead('Weekly checklist', 'Six habits that support the training. Five are yours to tick; the session item updates itself from your workout log.', null)}
            <div class="habit-list">${habitRows}</div>
            <div class="checklist-foot">
              <div class="checklist-progress">
                ${V.pbar(habit.pct, { label: 'Weekly checklist completion' })}
                <span><strong>${habit.totalChecked} of 6</strong> weekly checks complete</span>
              </div>
              <button type="button" class="btn btn-danger-ghost btn-sm" data-action="reset-week" data-week="${week}" data-focus-id="reset-week-${week}">${IT.icon('rotate')} Reset weekly tracker</button>
            </div>
            <p class="micro-note">${IT.icon('info')} Resetting clears only this week’s five manual checklist ticks. Workout sets, nutrition, check-ins and history stay untouched.</p>
          </div>

          <div class="card weekly-calendar-card">
            ${V.sectionHead('Daily activity calendar', `Week ${week} · ${IT.fmtRange(ws.start, ws.end)} · tap any day to open it in Workout.`, null)}
            <div class="cal-grid">${calendar}</div>
            <div class="cal-legend">
              <span><i class="lg lg-done"></i> Complete</span>
              <span><i class="lg lg-missed"></i> Missed</span>
              <span><i class="lg lg-open"></i> Open / upcoming</span>
              <span><i class="lg lg-rest"></i> Recovery</span>
            </div>
          </div>
        </div>

        <aside class="weekly-side">
          <div class="card reflection-card">
            ${V.sectionHead('Week reflection', 'Energy, recovery and a short note.', { href: V.hashFor('progress', { week }), label: 'Check-in' })}
            ${checkinSummary}
          </div>
          <div class="card history-card">
            ${V.sectionHead('Weekly history', 'All 20 weeks. Future weeks are not counted as missed.', null)}
            <div class="history-list" role="list">${historyRows}</div>
          </div>
        </aside>
      </section>
    `;
  }

  /* ---------- 20-week program ---------- */
  function renderProgram(params) {
    const S = IT.state;
    const ctx = IT.currentContext();
    let phase = PHASES.find((p) => p.id === Number(params.phase)) || null;
    let week;
    if (phase) {
      week = params.week ? IT.clampInt(params.week, phase.weeks[0], phase.weeks[1], phase.weeks[0]) : IT.clampInt(ctx.week, phase.weeks[0], phase.weeks[1], phase.weeks[0]);
    } else {
      week = IT.clampInt(params.week, 1, 20, ctx.week);
      phase = IT.phaseOfWeek(week);
    }
    const ps = IT.getPhaseStats(phase.id);
    const prog = IT.getProgression(phase.id);
    const overall = IT.getOverallStats();
    const ws = IT.getWeekStats(week);
    const nextPhase = PHASES.find((p) => p.id === phase.id + 1) || null;
    const currentPhase = IT.phaseOfWeek(ctx.week);
    const confirmedPhases = PHASES.filter((p) => IT.getProgression(p.id).confirmed).length;
    const selectedWeekInWorkout = V.hashFor('workout', { week, day: IT.getDefaultDayForWeek(week) });

    const phaseRail = PHASES.map((p) => {
      const stats = IT.getPhaseStats(p.id);
      const pp = IT.getProgression(p.id);
      const isActive = p.id === phase.id;
      const isCurrent = p.id === currentPhase.id && !ctx.afterProgram;
      const targetWeek = isCurrent || (ctx.week >= p.weeks[0] && ctx.week <= p.weeks[1]) ? ctx.week : p.weeks[0];
      const clampedTarget = Math.min(Math.max(targetWeek, p.weeks[0]), p.weeks[1]);
      return `<a class="phase-card ${isActive ? 'is-active' : ''} ${isCurrent ? 'is-current' : ''}" href="${V.hashFor('program', { phase: p.id, week: clampedTarget })}">
        <div class="phase-card-top">
          <span class="phase-num">0${p.id}</span>
          ${isCurrent ? V.pill('Current', 'purple') : (pp.confirmed ? V.pill('Reviewed', 'green', 'check') : (stats.weeks[3].end < ctx.today ? V.pill('Review', 'amber', 'sparkles') : V.pill('Up next', 'neutral')))}
        </div>
        <span class="phase-month">${p.month} · Weeks ${p.weeks[0]}–${p.weeks[1]}</span>
        <strong class="phase-card-title">${p.short}</strong>
        <p class="phase-card-tag">${p.tagline}</p>
        <div class="phase-card-foot">
          ${V.pbar(stats.pct, { label: `${p.month} completion` })}
          <span><b>${stats.completed}</b>/16 sessions</span>
        </div>
      </a>`;
    }).join('');

    const weekCards = ps.weeks.map((w) => {
      const isActive = w.week === week;
      const isCurrent = w.week === ctx.week && !ctx.afterProgram;
      const upcoming = w.start > ctx.today;
      let stateText;
      let stateTone;
      if (isCurrent) { stateText = ctx.beforeStart ? 'Starts soon' : 'Current week'; stateTone = 'purple'; }
      else if (upcoming) { stateText = 'Upcoming'; stateTone = 'neutral'; }
      else if (w.completed === 4) { stateText = '4/4 complete'; stateTone = 'green'; }
      else if (w.missed > 0) { stateText = `${w.missed} missed`; stateTone = 'red'; }
      else { stateText = 'Open to log'; stateTone = 'neutral'; }
      return `<a class="program-week-card ${isActive ? 'is-active' : ''} ${isCurrent ? 'is-current' : ''}" href="${V.hashFor('program', { phase: phase.id, week: w.week })}" ${isActive ? 'aria-current="true"' : ''}>
        <div class="pwc-top"><span class="pwc-week">Week ${String(w.week).padStart(2, '0')}</span>${V.pill(stateText, stateTone)}</div>
        <span class="pwc-range">${IT.fmtRange(w.start, w.end)}</span>
        <div class="pwc-mid">
          ${V.ring(w.pct, { size: 58, stroke: 6, className: 'ring-sm', tone: w.pct === 100 ? 'green' : '' })}
          <div><strong>${w.completed}<small>/4</small></strong><span>workouts</span><em>${w.missed ? `${w.missed} missed` : `${w.habit.totalChecked}/6 habits`}</em></div>
        </div>
      </a>`;
    }).join('');

    const planDays = TRAINING_DAYS.map((dId) => {
      const day = DAYS[dId];
      const date = IT.dateFor(week, dId);
      const stats = IT.getSessionStats(week, dId);
      const st = ws.sessions.find((s) => s.dayId === dId);
      const statusText = st ? (st.status === 'completed' ? 'Complete' : st.status === 'missed' ? 'Missed' : st.status === 'today' ? 'Today' : 'Scheduled') : 'Open';
      const statusTone = st ? (st.status === 'completed' ? 'green' : st.status === 'missed' ? 'red' : st.status === 'today' ? 'purple' : 'neutral') : 'neutral';
      return `<a class="plan-day" href="${V.hashFor('workout', { week, day: dId })}">
        <div class="plan-day-head">
          <div class="plan-day-date"><span>${day.short}</span><strong>${IT.parseISO(date).getDate()}</strong><em>${IT.fmtShort(date).split(' ')[1]}</em></div>
          <div class="plan-day-title"><div><strong>${IT.esc(day.title)}${day.subtitle ? ` · ${IT.esc(day.subtitle)}` : ''}</strong>${V.pill(statusText, statusTone)}</div><span>${day.duration}${stats.lockedExercises ? ` · ${stats.lockedExercises} gated` : ''} · ${stats.activeExercises} active exercise${stats.activeExercises === 1 ? '' : 's'}</span></div>
          <span class="plan-day-go">${IT.icon('arrowUpRight')}</span>
        </div>
        <div class="plan-ex-list">
          ${stats.blocks.map((b) => `<span class="plan-ex ${b.lock ? 'is-locked' : ''} ${b.complete ? 'is-done' : ''}">${b.lock ? IT.icon('lock') : ''}<span>${IT.esc(b.name)}</span><em>${IT.esc(b.target)}</em></span>`).join('')}
        </div>
      </a>`;
    }).join('');

    const recoveryStrip = ['wed', 'fri', 'sun'].map((dId) => `<a class="plan-rest" href="${V.hashFor('workout', { week, day: dId })}">${IT.icon('moon')} <strong>${DAYS[dId].short}</strong> · Recovery day</a>`).join('');

    const weeksMatrix = Array.from({ length: 20 }, (_, i) => i + 1).map((w) => {
      const wPhase = IT.phaseOfWeek(w);
      const wStats = IT.getWeekStats(w);
      const isActive = w === week;
      const isCurrent = w === ctx.week;
      return `<a class="week-tile ${isActive ? 'is-active' : ''} ${isCurrent ? 'is-current' : ''} ${wStats.completed === 4 ? 'is-full' : ''}" href="${V.hashFor('program', { phase: wPhase.id, week: w })}" aria-label="Week ${w}: ${wPhase.month}, ${wStats.completed} of 4 workouts complete">
        <span class="wt-num">${String(w).padStart(2, '0')}</span>
        <span class="wt-pct">${wStats.completed === 4 ? IT.icon('check') : `${wStats.pct}%`}</span>
        <i class="wt-bar"><b style="width:${wStats.pct}%"></b></i>
      </a>`;
    }).join('');

    const readiness = [
      { id: 'technique', label: phase.id <= 3 ? 'I completed my sessions with controlled technique and no rushed reps.' : 'I reviewed my training quality and kept good technique throughout this month.' },
      { id: 'painFree', label: 'I have no new or worsening pain during or after training.' },
      { id: 'ready', label: nextPhase ? `I am ready for the ${nextPhase.month} focus: ${nextPhase.short.toLowerCase()}.` : 'I have reviewed my Month 5 consistency and performance, and I am ready to confirm my progression.' }
    ];
    const selectedLayers = DIFFICULTY_LAYERS.filter((l) => prog.difficulty.includes(l.id));

    const reviewChecks = readiness.map((r) => {
      const checked = prog.checks[r.id] === true;
      return `<label class="review-check ${checked ? 'is-checked' : ''}">
        <input type="checkbox" data-change="review-check" data-phase="${phase.id}" data-check="${r.id}" ${checked ? 'checked' : ''} data-focus-id="review-${phase.id}-${r.id}">
        <span class="review-box">${checked ? IT.icon('check') : ''}</span>
        <span>${IT.esc(r.label)}</span>
      </label>`;
    }).join('');

    const difficultyPicker = phase.allowsDifficulty ? `<div class="difficulty-box">
      <div class="difficulty-head"><strong>${IT.icon('sparkles')} Optional difficulty layers</strong><span>Your choice</span></div>
      <p>Pick none to keep the base plan. Layers only adjust tempo, a pause or walking time — <strong>never set or rep targets automatically</strong>.</p>
      ${DIFFICULTY_LAYERS.map((l) => {
        const on = prog.difficulty.includes(l.id);
        return `<label class="diff-check ${on ? 'is-checked' : ''}">
          <input type="checkbox" data-change="difficulty-check" data-phase="${phase.id}" data-layer="${l.id}" ${on ? 'checked' : ''} data-focus-id="diff-${phase.id}-${l.id}">
          <span class="review-box">${on ? IT.icon('check') : ''}</span>
          <span><strong>${IT.esc(l.label)}</strong><em>${IT.esc(l.description)}</em></span>
        </label>`;
      }).join('')}
    </div>` : '';

    let reviewBody;
    if (prog.confirmed) {
      reviewBody = `<div class="review-confirmed">
          <span class="confirmed-mark">${IT.icon('check')}</span>
          <div><strong>Progression reviewed &amp; confirmed</strong><span>${IT.fmtStamp(prog.confirmedAt)}</span></div>
        </div>
        ${phase.allowsDifficulty
          ? (selectedLayers.length
            ? `<div class="confirmed-layers"><span class="eyebrow">Approved layers for Weeks ${phase.weeks[0]}–${phase.weeks[1]}</span>${selectedLayers.map((l) => `<div class="confirmed-layer">${IT.icon('sparkles')} <span><strong>${IT.esc(l.label)}</strong><em>${IT.esc(l.description)}</em></span></div>`).join('')}</div>`
            : `<p class="review-base-note">${IT.icon('checkCircle')} Base plan confirmed — no extra difficulty layers selected. Prescribed sets and reps stay unchanged.</p>`)
          : `<p class="review-base-note">${IT.icon('checkCircle')} Base targets confirmed for this month. No reps, sets or difficulty were increased automatically.</p>`}
        <button type="button" class="btn btn-ghost btn-sm" data-action="reopen-review" data-phase="${phase.id}" data-focus-id="reopen-review-${phase.id}">${IT.icon('edit')} Reopen review</button>`;
    } else {
      reviewBody = `<div class="review-checks">${reviewChecks}</div>
        ${difficultyPicker}
        <button type="button" class="btn btn-primary btn-block" data-action="confirm-progression" data-phase="${phase.id}" ${prog.allChecked ? '' : 'disabled'} data-focus-id="confirm-progression-${phase.id}">${IT.icon('check')} Confirm progression${selectedLayers.length ? ` with ${selectedLayers.length} layer${selectedLayers.length === 1 ? '' : 's'}` : ''}</button>
        <p class="review-hint">${prog.allChecked ? 'Ready when you are. Confirming never changes prescribed sets or reps.' : 'Tick all three readiness statements to enable confirmation.'}</p>`;
    }

    const confirmedLayerNote = prog.confirmed && phase.allowsDifficulty && selectedLayers.length
      ? `<div class="phase-layer-banner">${IT.icon('sparkles')} <div><strong>Your confirmed layers are active for Weeks ${phase.weeks[0]}–${phase.weeks[1]}.</strong><span>${selectedLayers.map((l) => IT.esc(l.label)).join(' · ')}</span></div></div>`
      : '';

    return `
      ${V.pageHead(`${IT.icon('map')} Five months, one build`, '20-WEEK <span class="accent">PLAN.</span>', 'Every week is open. Targets stay exactly as prescribed — nothing increases automatically, and progression waits for your review and confirmation.', `<a class="btn btn-secondary" href="${selectedWeekInWorkout}">${IT.icon('dumbbell')} Open Week ${week} workout</a>`)}

      <section class="program-overview card">
        <div class="program-overview-copy">
          <div class="eyebrow">${IT.icon('chart')} Program overview</div>
          <div class="program-overview-stats">
            <div><strong>${overall.completed}<small>/80</small></strong><span>workouts complete</span></div>
            <div><strong>${ctx.week}<small>/20</small></strong><span>${ctx.beforeStart ? 'starts soon' : (ctx.afterProgram ? 'calendar complete' : 'current week')}</span></div>
            <div><strong>${confirmedPhases}<small>/5</small></strong><span>months reviewed</span></div>
          </div>
          ${V.pbar(overall.pct, { className: 'pbar-lg', label: 'Overall 20-week completion' })}
          <div class="program-overview-foot"><span>${overall.pct}% of all scheduled workouts</span><span>${overall.missed} missed · ${overall.remaining} still open</span></div>
        </div>
        <div class="program-overview-note">
          <span class="note-mark">${IT.icon('shield')}</span>
          <div><strong>Progression is manual by design.</strong><p>Review each month, decide whether to add an optional layer, then confirm. The next phase never unlocks harder work on its own.</p></div>
        </div>
      </section>

      <div class="phase-rail" role="navigation" aria-label="Program phases">${phaseRail}</div>

      <section class="phase-hero card">
        <div class="phase-hero-copy">
          <div class="eyebrow">${IT.icon('sparkles')} Phase 0${phase.id} · Weeks ${phase.weeks[0]}–${phase.weeks[1]} · ${IT.fmtRange(ps.start, ps.end)}</div>
          <h3 class="phase-hero-title">${phase.month}: <span>${IT.esc(phase.title)}.</span></h3>
          <p class="phase-hero-text">${IT.esc(phase.description)}</p>
          <div class="chip-row">
            <span class="meta-chip">${IT.icon('calendar')} ${ps.weeksFull}/4 full weeks</span>
            <span class="meta-chip">${IT.icon('checkCircle')} ${ps.weeksStarted}/4 weeks started</span>
            <span class="meta-chip">${IT.icon('heart')} ${ps.habitAvg}% average weekly checklist</span>
            <span class="meta-chip">${IT.icon('flame')} ${ps.missed} missed session${ps.missed === 1 ? '' : 's'}</span>
          </div>
        </div>
        <div class="phase-hero-score">
          ${V.ring(ps.pct, { size: 128, stroke: 10, sub: 'of 16 sessions', tone: ps.pct === 100 ? 'green' : '' })}
          <div class="phase-hero-score-copy"><strong>${ps.completed}<small>/16</small></strong><span>sessions completed in ${phase.month}</span></div>
        </div>
      </section>
      ${confirmedLayerNote}

      <section class="program-grid">
        <div class="program-main">
          <div class="card program-weeks-card">
            ${V.sectionHead('Weeks in this month', 'Select a week to preview its exact schedule below. All 20 weeks remain open.', null)}
            <div class="program-week-grid">${weekCards}</div>
          </div>

          <div class="card week-plan-card">
            <div class="week-plan-head">
              <div>
                <div class="eyebrow">${IT.icon('calendar')} Selected week plan</div>
                <h3 class="section-title">WEEK ${String(week).padStart(2, '0')} <span>· ${IT.fmtRange(ws.start, ws.end)}</span></h3>
                <div class="chip-row">
                  <span class="meta-chip">${IT.icon('dumbbell')} ${ws.completed}/4 workouts done</span>
                  <span class="meta-chip">${IT.icon('calendar')} ${ws.habit.totalChecked}/6 weekly checks</span>
                  ${ws.missed ? `<span class="meta-chip meta-missed">${IT.icon('x')} ${ws.missed} missed</span>` : ''}
                </div>
              </div>
              <div class="week-plan-actions">
                <a class="btn btn-primary" href="${V.hashFor('workout', { week, day: IT.getDefaultDayForWeek(week) })}">${IT.icon('dumbbell')} Open week in Workout ${IT.icon('arrowRight')}</a>
                <a class="btn btn-secondary btn-sm" href="${V.hashFor('weekly', { week })}">${IT.icon('calendar')} Weekly tracker</a>
              </div>
            </div>
            <div class="plan-days">${planDays}</div>
            <div class="plan-rest-strip">${recoveryStrip}</div>
            <p class="micro-note">${IT.icon('info')} Exact weekly schedule for every week. Rest days have no exercises to log. Wall Push-ups stay gated by shoulder clearance and a pain-free check.</p>
          </div>

          <div class="card weeks-matrix-card">
            ${V.sectionHead('All 20 weeks', 'Purple outline marks the selected week. A check means all 4 sessions were completed.', null)}
            <div class="weeks-phases-labels"><span>Month 1 · W1–4</span><span>Month 2 · W5–8</span><span>Month 3 · W9–12</span><span>Month 4 · W13–16</span><span>Month 5 · W17–20</span></div>
            <div class="weeks-matrix">${weeksMatrix}</div>
            <div class="weeks-legend"><span><i class="wl wl-active"></i> Selected</span><span><i class="wl wl-current"></i> Current week</span><span><i class="wl wl-full"></i> 4/4 complete</span><span><i class="wl"></i> Open / upcoming</span></div>
          </div>
        </div>

        <aside class="program-side">
          <div class="card phase-focus-card">
            <div class="eyebrow">${IT.icon('target')} ${phase.month} focus</div>
            <h4>${IT.esc(phase.title)}</h4>
            <p class="section-sub">${IT.esc(phase.tagline)}</p>
            <ul class="pillar-list">
              ${phase.pillars.map((p, i) => `<li><span>${String(i + 1).padStart(2, '0')}</span><p>${IT.esc(p)}</p></li>`).join('')}
            </ul>
            <div class="coach-note">${IT.icon('info')} <p>${IT.esc(phase.progressionNote)}</p></div>
          </div>

          <div class="card review-card ${prog.confirmed ? 'is-confirmed' : ''}">
            <div class="eyebrow">${IT.icon('sparkles')} Progression review</div>
            <h4>${phase.month}: your call.</h4>
            <p class="review-lead">Nothing changes automatically. Review your month, tick the readiness statements, choose any optional layer, then confirm. Your confirmation is saved with today’s time.</p>
            ${reviewBody}
            <p class="micro-note">${IT.icon('shield')} This is a self-review, not medical clearance. If you have pain, pause and seek appropriate advice.</p>
          </div>
        </aside>
      </section>
    `;
  }

  Object.assign(V, { renderWeekly, renderProgram });
})();
