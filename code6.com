(function () {
  'use strict';

  const D = window.IRON_DATA;
  const IT = window.IRON;
  const V = IT.v;
  const { PHASES, EXERCISES, DAYS, DAY_ORDER, TRAINING_DAYS, MEALS, PRICE_BOOK, ALTERNATIVES, SCHEDULE } = D;

  const UNIT_LABEL = { reps: 'reps', seconds: 'sec', minutes: 'min', sessions: 'sessions', custom: '' };

  function pad2(n) {
    return String(n).padStart(2, '0');
  }

  function displayUnitLabel(unit) {
    if (unit === 'reps') return 'reps';
    if (unit === 'sec') return 'sec';
    if (unit === 'min') return 'min';
    return '';
  }

  /* ---------- Nutrition ---------- */
  function renderNutrition(params) {
    const S = IT.state;
    const ctx = IT.currentContext();
    const today = ctx.today;
    const date = IT.parseISO(params.date) ? params.date : today;
    const dayStats = IT.getDayMealStats(date);
    const weekDates = IT.weekDatesFor(date);
    const weekLabel = IT.weekLabelForDate(date);
    const shopping = IT.buildShoppingList(date);
    const checkedShop = S.nutrition.shopping[shopping.key] || {};
    const checkedShopCount = shopping.items.filter((it) => checkedShop[it.id]).length;
    const ui = IT.ui;
    const editMeal = ui.editMeal || null;
    const filter = ui.nutritionFilter || 'all';
    const log = IT.getLog(date);
    const isToday = date === today;

    const dateNav = `<div class="date-nav">
      <a class="icon-btn" href="${V.hashFor('nutrition', { date: IT.addDays(date, -1) })}" aria-label="Previous day">${IT.icon('chevronLeft')}</a>
      <div class="date-nav-center"><span class="eyebrow">${isToday ? 'Today' : (date < today ? 'Viewing a past day' : 'Viewing a future day')}</span><strong>${IT.fmtDateLong(date)}</strong></div>
      <a class="icon-btn" href="${V.hashFor('nutrition', { date: IT.addDays(date, 1) })}" aria-label="Next day">${IT.icon('chevronRight')}</a>
      ${!isToday ? `<a class="btn btn-secondary btn-sm" href="${V.hashFor('nutrition', { date: today })}">${IT.icon('target')} Today</a>` : ''}
    </div>`;

    const weekStrip = weekDates.map((d, i) => {
      const dLog = IT.getLog(d);
      const count = MEALS.filter((m) => dLog.meals && dLog.meals[m.id]).length;
      return `<a class="nut-day ${d === date ? 'is-active' : ''} ${d === today ? 'is-today' : ''}" href="${V.hashFor('nutrition', { date: d })}" aria-label="${IT.fmtDateLong(d)}: ${count} of 4 meals checked">
        <span class="nut-dow">${DAY_ORDER[i] ? DAYS[DAY_ORDER[i]].short : ''}</span>
        <strong class="nut-date">${IT.parseISO(d).getDate()}</strong>
        <span class="nut-dots">${MEALS.map((m) => `<i class="${dLog.meals && dLog.meals[m.id] ? 'is-on' : ''}"></i>`).join('')}</span>
        <em>${count}/4</em>
      </a>`;
    }).join('');

    const mealsHtml = dayStats.meals.map((meal, idx) => {
      const meta = meal.meta;
      const editing = editMeal === meal.mealId && !meal.swapped;
      const itemsHtml = meal.items.map((it, i) => {
        const lineCost = IT.priceOf(it.id) * it.qty;
        if (editing) {
          return `<div class="meal-item is-editing">
            <div class="item-main"><strong>${IT.esc(IT.priceName(it.id))}</strong><span>≈ ${IT.fmtTND(lineCost)} at your price</span></div>
            <div class="item-edit">
              <label><span>Qty</span><input type="number" inputmode="decimal" min="0.25" max="50" step="0.25" value="${it.qty}" data-change="plan-qty" data-meal="${meal.mealId}" data-index="${i}" data-focus-id="qty-${meal.mealId}-${i}"></label>
              <label class="unit-edit"><span>Portion / unit</span><input type="text" maxlength="48" value="${IT.esc(it.unit)}" data-change="plan-unit" data-meal="${meal.mealId}" data-index="${i}" data-focus-id="unit-${meal.mealId}-${i}"></label>
            </div>
          </div>`;
        }
        return `<div class="meal-item ${meal.checked ? 'is-done' : ''}">
          <span class="item-bullet">${IT.icon('check')}</span>
          <div class="item-main"><strong>${IT.esc(IT.priceName(it.id))}</strong><span>${IT.fmtQty(it.qty)} ${IT.esc(it.unit)}</span></div>
          <em class="item-cost">≈ ${IT.fmtTND(lineCost)}</em>
        </div>`;
      }).join('');

      return `<article class="meal-card card ${meal.checked ? 'is-done' : ''} ${meal.swapped ? 'is-swapped' : ''}">
        <div class="meal-head">
          <div class="meal-title-row">
            <span class="meal-icon">${IT.icon(meta.icon)}</span>
            <div>
              <div class="eyebrow">${meta.time} · ${meta.name}</div>
              <h4 class="meal-name">${IT.esc(meal.name)} ${meal.swapped ? V.pill('Swapped', 'purple') : ''}</h4>
            </div>
          </div>
          <div class="meal-head-right">
            <span class="meal-cost"><em>Est.</em> ≈ ${IT.fmtTND(meal.cost)}</span>
            <button type="button" class="meal-check-btn ${meal.checked ? 'is-done' : ''}" role="checkbox" aria-checked="${meal.checked}" data-action="toggle-meal" data-date="${date}" data-meal="${meal.mealId}" data-focus-id="meal-check-${meal.mealId}">
              <span class="tick tick-sm ${meal.checked ? 'is-done' : ''}">${meal.checked ? IT.icon('check') : ''}</span>
              <span>${meal.checked ? 'Eaten' : 'Mark eaten'}</span>
            </button>
          </div>
        </div>
        <p class="meal-desc">${IT.esc(meal.description)}</p>
        <div class="meal-items">${itemsHtml}</div>
        <div class="meal-foot">
          ${meal.swapped
            ? `<button type="button" class="btn btn-ghost btn-sm" data-action="clear-swap" data-date="${date}" data-meal="${meal.mealId}" data-focus-id="clear-swap-${meal.mealId}">${IT.icon('rotate')} Back to standard ${meta.name.toLowerCase()}</button><span class="micro-note">Swapped for ${IT.fmtDayDate(date)} only.</span>`
            : `<button type="button" class="btn btn-ghost btn-sm ${editing ? 'is-active' : ''}" data-action="edit-meal" data-meal="${meal.mealId}" data-focus-id="edit-meal-${meal.mealId}">${IT.icon(editing ? 'check' : 'edit')} ${editing ? 'Done editing' : 'Edit portions'}</button><span class="micro-note">${editing ? 'Portion edits update your daily plan.' : 'Portions are editable — no calories or macros.'}</span>`}
        </div>
      </article>`;
    }).join('');

    const groups = [...new Set(PRICE_BOOK.map((p) => p.group))];
    const priceEditor = `<details class="price-details" ${ui.pricesOpen ? 'open' : ''}>
      <summary>${IT.icon('edit')} <span>Edit local prices</span><em>${PRICE_BOOK.length} items ${IT.icon('chevronDown')}</em></summary>
      <div class="price-content">
        <p class="price-help">${IT.icon('info')} Prices are example estimates in Tunisian dinars (TND), not guaranteed. Change any value to match your local market — meals, alternatives and the shopping list recalculate from your numbers.</p>
        ${groups.map((g) => `<div class="price-group"><h5>${IT.esc(g)}</h5>${PRICE_BOOK.filter((p) => p.group === g).map((p) => {
          const val = IT.priceOf(p.id);
          const changed = Math.abs(val - p.price) > 0.0001;
          return `<label class="price-row ${changed ? 'is-changed' : ''}"><span class="price-name"><strong>${IT.esc(p.name)}</strong><em>${IT.esc(p.unit)}</em></span><span class="price-input"><input type="number" inputmode="decimal" min="0" max="999" step="0.05" value="${val}" data-change="price" data-item="${p.id}" data-focus-id="price-${p.id}" aria-label="${IT.esc(p.name)} price in TND"><i>TND</i></span></label>`;
        }).join('')}</div>`).join('')}
        <button type="button" class="btn btn-ghost btn-sm" data-action="reset-prices" data-focus-id="reset-prices">${IT.icon('rotate')} Reset example prices</button>
      </div>
    </details>`;

    const budgetDelta = dayStats.avgPerMeal - 3.5;
    const budgetLabel = Math.abs(budgetDelta) < 0.005
      ? 'Level with the ≈3.50 TND reference'
      : `${Math.abs(budgetDelta).toFixed(2)} TND ${budgetDelta < 0 ? 'under' : 'over'} the ≈3.50 TND reference`;

    const filteredAlts = filter === 'all' ? ALTERNATIVES : ALTERNATIVES.filter((a) => a.slot === filter);
    const swapBySlot = log.swaps || {};
    const slotLabels = { all: 'All meals', breakfast: 'Breakfast', lunch: 'Lunch', snack: 'Snack', dinner: 'Dinner' };
    const altFilters = ['all', 'breakfast', 'lunch', 'snack', 'dinner'].map((f) => `<button type="button" class="filter-chip ${filter === f ? 'is-active' : ''}" data-action="nutrition-filter" data-filter="${f}" aria-pressed="${filter === f}">${slotLabels[f]}</button>`).join('');

    const altCards = filteredAlts.map((alt) => {
      const slotMeta = MEALS.find((m) => m.id === alt.slot);
      const active = swapBySlot[alt.slot] === alt.id;
      return `<article class="alt-card ${active ? 'is-selected' : ''}">
        <div class="alt-top">
          <span class="alt-slot">${IT.icon(slotMeta.icon)} ${slotMeta.name} · ${slotMeta.time}</span>
          ${active ? V.pill('In use', 'green', 'check') : V.pill(alt.region, 'neutral')}
        </div>
        <h4 class="alt-name">${IT.esc(alt.name)}</h4>
        <p class="alt-desc">${IT.esc(alt.description)}</p>
        <div class="alt-tags">${alt.tags.map((t) => `<span>${IT.esc(t)}</span>`).join('')}</div>
        <ul class="alt-ingredients">${alt.items.map((it) => `<li><span>${IT.fmtQty(it.qty)} ${IT.esc(it.unit)}</span><em>${IT.esc(IT.priceName(it.id))}</em></li>`).join('')}</ul>
        <div class="alt-foot">
          <div class="alt-cost"><span>Estimate</span><strong>≈ ${IT.fmtTND(IT.altCost(alt))}</strong></div>
          ${active
            ? `<button type="button" class="btn btn-secondary btn-sm" disabled>${IT.icon('check')} Chosen for ${slotMeta.name.toLowerCase()}</button>`
            : `<button type="button" class="btn btn-primary btn-sm" data-action="swap-alt" data-date="${date}" data-alt="${alt.id}" data-slot="${alt.slot}" data-focus-id="swap-${alt.id}">${IT.icon('rotate')} Use for ${slotMeta.name.toLowerCase()}</button>`}
        </div>
      </article>`;
    }).join('');

    const shoppingRows = shopping.items.map((it) => {
      const done = !!checkedShop[it.id];
      return `<label class="shop-item ${done ? 'is-done' : ''}">
        <input type="checkbox" data-change="toggle-shopping" data-week="${shopping.key}" data-item="${it.id}" ${done ? 'checked' : ''} data-focus-id="shop-${it.id}">
        <span class="shop-box">${done ? IT.icon('check') : ''}</span>
        <span class="shop-name">${IT.esc(it.name)}</span>
        <span class="shop-qty">${IT.fmtQty(it.qty)} × ${IT.esc(it.unit)}</span>
        <span class="shop-est">≈ ${IT.fmtTND(it.est)}</span>
      </label>`;
    }).join('');

    return `
      ${V.pageHead(`${IT.icon('apple')} Fuel for the work`, 'NUTRITION<span class="accent">.</span>', 'Four everyday meals built around eggs, legumes, vegetables and fruit. Balanced fuel — no calorie deficits, restrictive phases or aggressive bulk targets.', dateNav)}

      <div class="nutrition-week card">
        <div class="nutrition-week-head">
          <span class="eyebrow">${IT.icon('calendar')} ${weekLabel} · ${IT.fmtRange(shopping.start, shopping.end)}</span>
          <span class="micro-note">${IT.icon('info')} Meal ticks and swaps are saved for each individual day.</span>
        </div>
        <div class="nut-week-strip">${weekStrip}</div>
      </div>

      <section class="stat-grid stat-grid-4 nutrition-stats" aria-label="Nutrition estimates for ${IT.fmtShort(date)}">
        <article class="stat-card card stat-with-ring">
          ${V.ring(dayStats.checked * 25, { size: 84, stroke: 8, label: `${dayStats.checked}/4`, sub: 'meals', className: 'ring-md', tone: dayStats.checked === 4 ? 'green' : '' })}
          <div><div class="stat-label">Meal checklist</div><div class="stat-inline"><strong>${dayStats.checked}/4</strong><span>meals checked</span></div><div class="stat-sub">${dayStats.checked === 4 ? 'All meals checked for this day.' : 'Tick each meal in the list below.'}</div></div>
        </article>
        <article class="stat-card card">
          <div class="stat-top"><span class="stat-icon">${IT.icon('utensils')}</span><span class="stat-label">Day estimate</span></div>
          <div class="stat-value">${IT.fmtTND(dayStats.cost)}</div>
          <div class="stat-sub">Estimated from your local price book for ${IT.fmtShort(date)}</div>
        </article>
        <article class="stat-card card">
          <div class="stat-top"><span class="stat-icon">${IT.icon('scale')}</span><span class="stat-label">Average per meal</span></div>
          <div class="stat-value">${IT.fmtTND(dayStats.avgPerMeal)}</div>
          <div class="stat-sub">${IT.esc(budgetLabel)}. Budget reference only.</div>
        </article>
        <article class="stat-card card">
          <div class="stat-top"><span class="stat-icon">${IT.icon('cart')}</span><span class="stat-label">7-day shopping estimate</span></div>
          <div class="stat-value">${IT.fmtTND(shopping.cost)}</div>
          <div class="stat-sub">${IT.esc(shopping.weekLabel)} · 7 days · includes swaps chosen in this week</div>
        </article>
      </section>

      <section class="nutrition-grid">
        <div class="nutrition-main">
          <div class="section-head">
            <div><h3 class="section-title">${isToday ? 'TODAY’S' : IT.fmtDayDate(date).toUpperCase()} <span>MEALS</span></h3><p class="section-sub">Four meal moments. Tick a meal when you have eaten it; portions stay editable.</p></div>
            <span class="meta-chip">${IT.icon('clock')} 08:00 · 13:00 · 16:30 · 20:00</span>
          </div>
          <div class="meal-list">${mealsHtml}</div>
          <div class="food-note card">${IT.icon('heart')} <p><strong>Food is fuel, not a test.</strong> Portions are a starting point — adjust them to your appetite and what is available locally. This plan avoids restrictive dieting, calorie-deficit targets and aggressive bulk or cut phases. It is general information, not medical or dietetic advice.</p></div>
        </div>

        <aside class="nutrition-side">
          <div class="card cost-card">
            <div class="eyebrow">${IT.icon('scale')} Estimated meal costs</div>
            <h4>Local prices, your numbers.</h4>
            <p class="section-sub">Every cost on this page is an estimate built from the editable price book. Example prices are not guaranteed — update them to match your local market.</p>
            <div class="cost-summary">
              <div><span>Day estimate</span><strong>${IT.fmtTND(dayStats.cost)}</strong></div>
              <div><span>Average per meal</span><strong>${IT.fmtTND(dayStats.avgPerMeal)}</strong></div>
              <div><span>7-day estimate</span><strong>${IT.fmtTND(shopping.cost)}</strong></div>
            </div>
            <div class="budget-ref">
              <span class="budget-ref-icon">${IT.icon('target')}</span>
              <div><strong>Budget reference: about 3.50 TND per meal</strong><p>Use it as a loose planning guide, never as a guaranteed price. Actual market prices vary by season, shop and region.</p></div>
            </div>
            ${priceEditor}
          </div>
          <div class="card nutrition-tip-card">
            <div class="eyebrow">${IT.icon('sparkles')} Built for consistency</div>
            <h4>Simple, familiar, repeatable.</h4>
            <ul class="check-list">
              <li>${IT.icon('check')} Breakfast includes eggs, bread, milk and seasonal fruit.</li>
              <li>${IT.icon('check')} Lunch pairs lentils or beans with bread or couscous, salad and olive oil.</li>
              <li>${IT.icon('check')} Snack keeps yogurt, banana and bread easy to prepare.</li>
              <li>${IT.icon('check')} Dinner is a warm Tunisian ojja with bread and vegetables.</li>
            </ul>
            <p class="micro-note">${IT.icon('info')} Swap any meal with the Tunisian alternatives below without changing your checklist.</p>
          </div>
        </aside>
      </section>

      <section class="alternatives-section">
        <div class="section-head alternatives-head">
          <div>
            <div class="eyebrow">${IT.icon('utensils')} Tunisian meal swaps</div>
            <h3 class="section-title">ALTERNATIVE <span>MEALS.</span></h3>
            <p class="section-sub">Built from eggs, lentils, chickpeas, beans, sardines, chicken, milk, yogurt, potatoes, couscous, seasonal fruit and vegetables. Swaps apply to ${isToday ? 'today' : IT.fmtDayDate(date)} only.</p>
          </div>
          <div class="filter-chips" role="group" aria-label="Filter alternative meals">${altFilters}</div>
        </div>
        ${altCards ? `<div class="alt-grid">${altCards}</div>` : ''}
      </section>

      <section class="shopping-card card">
        <div class="shopping-head">
          <div>
            <div class="eyebrow">${IT.icon('cart')} 7-day shopping list</div>
            <h3 class="section-title">WEEKLY <span>MARKET LIST.</span></h3>
            <p class="section-sub">${IT.esc(shopping.weekLabel)} · ${IT.fmtRange(shopping.start, shopping.end)} · ${shopping.items.length} items · ${checkedShopCount} already ticked. Quantities follow your portions and any swaps chosen for this week.</p>
          </div>
          <div class="shopping-total">
            <span>Estimated total</span>
            <strong>≈ ${IT.fmtTND(shopping.cost)}</strong>
            ${checkedShopCount > 0 ? `<button type="button" class="btn btn-ghost btn-sm" data-action="shopping-clear" data-week="${shopping.key}" data-focus-id="shopping-clear">${IT.icon('rotate')} Clear ticks</button>` : ''}
          </div>
        </div>
        <div class="shopping-grid">${shoppingRows}</div>
        <p class="micro-note">${IT.icon('info')} Quantities combine every meal across the 7 days, including swaps made on individual dates. Prices are editable estimates in TND — check local market prices before buying.</p>
      </section>
    `;
  }

  /* ---------- Progress ---------- */
  function getPerformanceList() {
    const map = new Map();
    Object.entries(IT.state.workouts).forEach(([key, session]) => {
      const parts = key.split('-');
      const week = Number(parts[0]);
      const dayId = parts[1];
      if (!dayId || !SCHEDULE[dayId]) return;
      SCHEDULE[dayId].forEach((b) => {
        const arr = session.actual ? session.actual[b.id] : null;
        if (!arr) return;
        const unit = IT.actualUnit(b);
        arr.forEach((v, idx) => {
          const num = Number(v);
          if (v === null || v === '' || !Number.isFinite(num) || num <= 0) return;
          const date = IT.dateFor(week, dayId);
          const existing = map.get(b.id) || { exId: b.id, name: EXERCISES[b.id].name, unit, best: null, bestMeta: null, latest: null, count: 0 };
          existing.count += 1;
          if (existing.best === null || num > existing.best) {
            existing.best = num;
            existing.bestMeta = { week, dayId, set: idx + 1, date };
          }
          if (!existing.latest || date >= existing.latest.date) {
            existing.latest = { value: num, date };
          }
          map.set(b.id, existing);
        });
      });
    });
    return Array.from(map.values()).sort((a, b) => a.name.localeCompare(b.name));
  }

  function renderProgress(params) {
    const S = IT.state;
    const ctx = IT.currentContext();
    const week = IT.clampInt(params.week, 1, 20, ctx.week);
    const ws = IT.getWeekStats(week);
    const overall = IT.getOverallStats();
    const streaks = IT.getStreaks();
    const checkin = S.checkins[week] || { energy: null, recovery: null, note: '' };
    const checkinCount = Object.values(S.checkins).filter((c) => c && (c.energy || c.recovery || (c.note && c.note.trim()))).length;
    const filter = IT.ui.historyFilter || 'all';
    const weekStats = Array.from({ length: 20 }, (_, i) => IT.getWeekStats(i + 1));
    const historyAll = IT.getAllSessions().filter((s) => s.date <= ctx.today || s.doneSets > 0 || s.complete).sort((a, b) => (a.date < b.date ? 1 : -1));
    const countAll = historyAll.length;
    const countDone = historyAll.filter((s) => s.complete).length;
    const countMissed = historyAll.filter((s) => s.status === 'missed').length;
    const history = filter === 'completed' ? historyAll.filter((s) => s.complete) : (filter === 'missed' ? historyAll.filter((s) => s.status === 'missed') : historyAll);
    const performance = getPerformanceList();
    const milestones = [...S.milestones].sort((a, b) => (a.date < b.date ? 1 : (a.date > b.date ? -1 : 0)));

    const historyRows = history.map((s) => {
      const isDone = s.status === 'completed';
      const isMissed = s.status === 'missed';
      const tone = isDone ? 'green' : (isMissed ? 'red' : 'purple');
      const label = isDone ? 'Complete' : (isMissed ? 'Missed' : 'Today · open');
      const iconName = isDone ? 'check' : (isMissed ? 'x' : 'clock');
      return `<a class="log-row" href="${V.hashFor('workout', { week: s.week, day: s.dayId })}">
        <span class="log-icon is-${isDone ? 'done' : (isMissed ? 'missed' : 'open')}">${IT.icon(iconName)}</span>
        <div class="log-main">
          <div class="log-title"><strong>${s.day.name} · ${IT.esc(s.title)}</strong>${V.pill(label, tone)}</div>
          <span>Week ${s.week} · ${IT.fmtDayDate(s.date)} · ${s.completedExercises}/${s.activeExercises} exercises · ${s.doneSets}/${s.totalSets} sets</span>
        </div>
        <div class="log-right"><strong>${s.pct}%</strong><span>${isDone && s.durationSeconds ? `Timer ${IT.fmtClock(s.durationSeconds)}` : (isDone ? 'Logged' : (s.doneSets > 0 ? 'In progress' : 'No sets'))}</span></div>
      </a>`;
    }).join('');

    let historyEmpty;
    if (countAll === 0) {
      historyEmpty = `<div class="empty-state"><span class="empty-icon">${IT.icon('dumbbell')}</span><h4>No workout history yet</h4><p>Your scheduled sessions and the sets you tick will appear here. ${ctx.beforeStart ? `Week 1 begins ${IT.fmtDayDate(S.settings.startDate)}.` : 'Open your first workout when you are ready.'}</p><a class="btn btn-primary btn-sm" href="${V.hashFor('workout', { week: ctx.week })}">Open workout ${IT.icon('arrowRight')}</a></div>`;
    } else if (history.length === 0) {
      historyEmpty = `<div class="empty-state"><span class="empty-icon">${IT.icon(filter === 'missed' ? 'checkCircle' : 'clock')}</span><h4>${filter === 'missed' ? 'No missed sessions' : 'Nothing logged in this view yet'}</h4><p>${filter === 'missed' ? 'Every scheduled session so far has been completed. Keep the streak steady.' : 'Complete a workout and its sets will show up here.'}</p></div>`;
    } else {
      historyEmpty = historyRows;
    }

    const performanceRows = performance.map((p) => `<div class="perf-row">
      <div class="perf-name"><strong>${IT.esc(p.name)}</strong><span>${p.count} logged set${p.count === 1 ? '' : 's'}</span></div>
      <div class="perf-stat"><span>Best set</span><strong>${IT.fmtQty(p.best)} <em>${displayUnitLabel(p.unit)}</em></strong><small>Week ${p.bestMeta.week} · ${DAYS[p.bestMeta.dayId].short} · Set ${p.bestMeta.set}</small></div>
      <div class="perf-stat"><span>Latest</span><strong>${IT.fmtQty(p.latest.value)} <em>${displayUnitLabel(p.unit)}</em></strong><small>${IT.fmtShort(p.latest.date)}</small></div>
    </div>`).join('');

    const milestoneRows = milestones.map((m) => {
      const unit = UNIT_LABEL[m.unit] || '';
      const exName = m.exerciseId && EXERCISES[m.exerciseId] ? EXERCISES[m.exerciseId].name : '';
      return `<div class="milestone-item">
        <span class="milestone-icon">${IT.icon('trophy')}</span>
        <div class="milestone-main">
          <strong>${IT.esc(m.title)}</strong>
          <span>${m.exerciseId && exName ? `${IT.esc(exName)} · ` : ''}${IT.fmtDayDate(m.date)}</span>
          ${m.note ? `<p>${IT.esc(m.note)}</p>` : ''}
        </div>
        ${m.value !== '' ? `<div class="milestone-value"><strong>${IT.esc(m.value)}</strong><span>${IT.esc(unit)}</span></div>` : ''}
        <button type="button" class="icon-btn sm milestone-del" data-action="delete-milestone" data-id="${IT.esc(m.id)}" aria-label="Delete milestone ${IT.esc(m.title)}" data-focus-id="delete-milestone-${IT.esc(m.id)}">${IT.icon('trash')}</button>
      </div>`;
    }).join('');

    const chartBars = weekStats.map((w) => {
      const future = w.start > ctx.today;
      const isCurrent = w.week === ctx.week;
      return `<a class="bar-col ${isCurrent ? 'is-current' : ''} ${future ? 'is-future' : ''} ${w.completed === 4 ? 'is-full' : ''}" href="${V.hashFor('weekly', { week: w.week })}" data-tip="Week ${w.week} · ${w.completed}/4 workouts · ${w.pct}%" aria-label="Week ${w.week}: ${w.completed} of 4 workouts, ${w.pct} percent">
        <div class="bar-slot">
          <span class="bar-fill" style="height:${w.pct}%"></span>
          <em class="bar-val">${w.pct}%</em>
        </div>
        <span class="bar-x">${w.week}</span>
      </a>`;
    }).join('');

    const scaleButtons = (field, current) => [1, 2, 3, 4, 5].map((n) => `<button type="button" class="scale-btn ${current === n ? 'is-active' : ''}" data-action="set-checkin" data-week="${week}" data-field="${field}" data-value="${n}" aria-pressed="${current === n}" aria-label="${field === 'energy' ? 'Energy' : 'Recovery'} ${n} of 5" data-focus-id="scale-${field}-${n}">${n}</button>`).join('');
    const energyLabels = { 1: 'Very low', 2: 'Low', 3: 'Steady', 4: 'Good', 5: 'High' };
    const recoveryLabels = { 1: 'Poor', 2: 'Shaky', 3: 'Okay', 4: 'Good', 5: 'Excellent' };

    return `
      ${V.pageHead(`${IT.icon('chart')} Real progress only`, 'PROGRESS<span class="accent">.</span>', 'Workout history, exercise performance, strength milestones, energy, recovery and weekly notes. No weight tracking and no scale pressure — just what you can do and how you feel.', `<button type="button" class="btn btn-primary" data-action="add-milestone" data-focus-id="add-milestone">${IT.icon('plus')} Add milestone</button>`)}

      <section class="stat-grid stat-grid-4" aria-label="Progress summary">
        <article class="stat-card card">
          <div class="stat-top"><span class="stat-icon">${IT.icon('dumbbell')}</span><span class="stat-label">Completed workouts</span></div>
          <div class="stat-value">${overall.completed}<small>/ 80</small></div>
          <div class="stat-sub">${overall.doneSets} sets checked across all weeks</div>
          ${V.pbar(overall.pct, { label: 'Overall completion' })}
        </article>
        <article class="stat-card card">
          <div class="stat-top"><span class="stat-icon stat-icon-flame">${IT.icon('flame')}</span><span class="stat-label">Training streak</span></div>
          <div class="stat-inline stat-inline-lg"><strong>${streaks.current}</strong><span>session${streaks.current === 1 ? '' : 's'} in a row</span></div>
          <div class="stat-sub">Best streak: ${streaks.best} session${streaks.best === 1 ? '' : 's'} · missed sessions reset it</div>
        </article>
        <article class="stat-card card">
          <div class="stat-top"><span class="stat-icon">${IT.icon('heart')}</span><span class="stat-label">Check-ins logged</span></div>
          <div class="stat-value">${checkinCount}<small>/ 20 weeks</small></div>
          <div class="stat-sub">Energy, recovery and notes you have recorded</div>
        </article>
        <article class="stat-card card">
          <div class="stat-top"><span class="stat-icon">${IT.icon('trophy')}</span><span class="stat-label">Strength milestones</span></div>
          <div class="stat-value">${milestones.length}</div>
          <div class="stat-sub">Personal bests and wins you have saved</div>
        </article>
      </section>

      <section class="card chart-card">
        ${V.sectionHead('Training consistency over 20 weeks', 'Each bar is the share of that week’s 4 scheduled workouts you actually completed. Tap a bar to open its weekly tracker.', null)}
        <div class="chart-wrap">
          <div class="chart-y" aria-hidden="true"><span>100%</span><span>75%</span><span>50%</span><span>25%</span><span>0%</span></div>
          <div class="chart-plot">
            <div class="chart-gridlines" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></div>
            <div class="chart-bars">${chartBars}</div>
          </div>
        </div>
        <div class="chart-foot">
          <div class="chart-legend"><span><i class="cl cl-fill"></i> Completed workouts</span><span><i class="cl cl-current"></i> Current week</span><span><i class="cl cl-future"></i> Upcoming week</span></div>
          ${overall.completed === 0
            ? `<span class="chart-empty-note">${IT.icon('info')} No completed sessions yet — your first fully checked workout will draw the first bar.</span>`
            : `<span class="chart-summary">${overall.completed} of 80 sessions complete · ${overall.pct}% overall · ${overall.missed} missed</span>`}
        </div>
      </section>

      <section class="progress-grid">
        <div class="card history-card progress-history-card">
          ${V.sectionHead('Workout history', `Scheduled sessions up to today plus anything you have already logged. ${countDone} complete · ${countMissed} missed.`, null)}
          <div class="filter-chips history-filters" role="group" aria-label="Filter workout history">
            <button type="button" class="filter-chip ${filter === 'all' ? 'is-active' : ''}" data-action="history-filter" data-filter="all" aria-pressed="${filter === 'all'}">All <em>${countAll}</em></button>
            <button type="button" class="filter-chip ${filter === 'completed' ? 'is-active' : ''}" data-action="history-filter" data-filter="completed" aria-pressed="${filter === 'completed'}">Completed <em>${countDone}</em></button>
            <button type="button" class="filter-chip ${filter === 'missed' ? 'is-active' : ''}" data-action="history-filter" data-filter="missed" aria-pressed="${filter === 'missed'}">Missed <em>${countMissed}</em></button>
          </div>
          <div class="log-list">${historyEmpty}</div>
        </div>

        <aside class="progress-side">
          <div class="card checkin-card">
            <div class="eyebrow">${IT.icon('edit')} Weekly check-in</div>
            <div class="checkin-title-row"><div><h4>Week ${pad2(week)} <span>${IT.fmtRange(ws.start, ws.end)}</span></h4><p class="section-sub">A quick honest read on energy and recovery. Values stay empty until you tap them.</p></div></div>
            ${V.weekSwitcher('progress', week)}
            <div class="checkin-block">
              <div class="checkin-label"><span>Energy level</span><em>${checkin.energy ? `${energyLabels[checkin.energy]} · ${checkin.energy}/5` : 'Not logged yet'}</em></div>
              <div class="scale-row"><span>Low</span><div class="scale-buttons">${scaleButtons('energy', checkin.energy)}</div><span>High</span></div>
            </div>
            <div class="checkin-block">
              <div class="checkin-label"><span>Recovery quality</span><em>${checkin.recovery ? `${recoveryLabels[checkin.recovery]} · ${checkin.recovery}/5` : 'Not logged yet'}</em></div>
              <div class="scale-row"><span>Poor</span><div class="scale-buttons">${scaleButtons('recovery', checkin.recovery)}</div><span>Excellent</span></div>
            </div>
            <div class="checkin-block">
              <label class="checkin-label" for="weekly-note"><span>Weekly note</span><em data-note-count>${(checkin.note || '').length}/800</em></label>
              <textarea id="weekly-note" class="note-input" rows="5" maxlength="800" placeholder="What felt strong? What needs attention next week? Any wins worth remembering?" data-input="note" data-week="${week}" data-focus-id="weekly-note">${IT.esc(checkin.note || '')}</textarea>
            </div>
            <p class="micro-note">${IT.icon('checkCircle')} Saved automatically for Week ${week} as you type. Tap an active number again to clear it.</p>
          </div>

          <div class="card performance-card">
            ${V.sectionHead('Exercise performance', 'Derived only from the optional “Actual” values you enter beside completed sets.', null)}
            ${performance.length
              ? `<div class="perf-list">${performanceRows}</div>`
              : `<div class="empty-state empty-compact"><span class="empty-icon">${IT.icon('chart')}</span><h4>No performance entries yet</h4><p>Open any workout and type what you actually did in the “Actual” field next to a set — reps, seconds or minutes. Leave it blank if you prefer; checkboxes alone never create fake numbers.</p><a class="btn btn-secondary btn-sm" href="${V.hashFor('workout', { week: ctx.week })}">Open workout ${IT.icon('arrowRight')}</a></div>`}
          </div>
        </aside>
      </section>

      <section class="card milestones-card">
        ${V.sectionHead('Personal strength milestones', 'Milestones you add yourself — a new best, a clean streak, a hold that felt easier. Nothing is invented for you.', `<button type="button" class="btn btn-primary btn-sm" data-action="add-milestone" data-focus-id="add-milestone-2">${IT.icon('plus')} Add milestone</button>`)}
        ${milestones.length
          ? `<div class="milestone-list">${milestoneRows}</div>`
          : `<div class="empty-state"><span class="empty-icon">${IT.icon('trophy')}</span><h4>No milestones saved yet</h4><p>Celebrate something real: your first full week, 20 clean squats, a 45-second wall sit or four sessions in a row. Add it when it happens.</p><button type="button" class="btn btn-primary btn-sm" data-action="add-milestone" data-focus-id="add-milestone-empty">${IT.icon('plus')} Add your first milestone</button></div>`}
      </section>

      <div class="progress-foot-note card">${IT.icon('shield')} <p><strong>No weight monitoring here.</strong> IRON TRACK deliberately leaves out daily weigh-ins, weight-loss targets and calorie deficits. We track performance, consistency, energy and recovery. If you want body-composition or nutrition guidance, speak with a qualified professional.</p></div>
    `;
  }

  /* ---------- Exercise library ---------- */
  function renderLibrary() {
    const ui = IT.ui;
    const search = (ui.librarySearch || '').trim().toLowerCase();
    const category = ui.libraryCategory || 'All';
    const list = IT.getLibraryList();
    const categories = ['All', 'Legs', 'Core', 'Upper body', 'Mobility', 'Cardio'];
    const filtered = list.filter((ex) => {
      if (category !== 'All' && ex.category !== category) return false;
      if (!search) return true;
      const haystack = [ex.name, ex.category, ex.focus, ex.summary, ex.safety, ...ex.muscles, ...ex.cues, ...ex.targets.map((t) => t.target)].join(' ').toLowerCase();
      return haystack.includes(search);
    });

    const filters = categories.map((c) => `<button type="button" class="filter-chip ${category === c ? 'is-active' : ''}" data-action="library-category" data-category="${c}" aria-pressed="${category === c}">${c}${c !== 'All' ? ` <em>${list.filter((x) => x.category === c).length}</em>` : ''}</button>`).join('');

    const cards = filtered.map((ex) => `<article class="library-card card">
        <button type="button" class="library-demo-btn" data-action="open-exercise" data-id="${ex.id}" aria-label="Open ${IT.esc(ex.name)} guide">
          ${window.IRON_DEMOS[ex.id] || ''}
          <span class="library-cat-tag">${IT.esc(ex.category)}</span>
          ${ex.gated ? `<span class="library-gate-tag">${IT.icon('shield')} Gated</span>` : ''}
        </button>
        <div class="library-body">
          <div class="library-title-row"><h4>${IT.esc(ex.name)}</h4><span class="library-focus">${IT.esc(ex.focus)}</span></div>
          <p>${IT.esc(ex.summary)}</p>
          <div class="lib-targets">${ex.targets.map((t) => `<span class="lib-target"><strong>${IT.esc(t.target)}</strong><em>${V.shortDayList(t.days)}</em></span>`).join('')}</div>
          <div class="lib-muscles">${ex.muscles.map((m) => `<span>${IT.esc(m)}</span>`).join('')}</div>
          <button type="button" class="btn btn-secondary btn-sm btn-block" data-action="open-exercise" data-id="${ex.id}">View guide ${IT.icon('arrowRight')}</button>
        </div>
      </article>`).join('');

    let grid;
    if (cards) {
      grid = `<div class="library-grid">${cards}</div>`;
    } else {
      grid = `<div class="card empty-state library-empty"><span class="empty-icon">${IT.icon('book')}</span><h4>No exercises match your filters</h4><p>Try a different search term or choose “All” categories to see all ${list.length} movements.</p><button type="button" class="btn btn-primary btn-sm" data-action="clear-library-filters">${IT.icon('rotate')} Clear filters</button></div>`;
    }

    return `
      ${V.pageHead(`${IT.icon('book')} Zero equipment, moving demos`, 'EXERCISE <span class="accent">LIBRARY.</span>', 'Twelve movements. Every card has an animated demonstration, exact prescribed targets, muscles worked, form cues and safety notes. Tap any card to open the full guide.', `<span class="meta-chip library-count-chip">${IT.icon('dumbbell')} ${filtered.length} of ${list.length} movements</span>`)}

      <div class="library-toolbar card">
        <label class="search-field">
          <span class="sr-only">Search exercises</span>
          ${IT.icon('target')}
          <input type="search" placeholder="Search exercises, muscles or cues…" value="${IT.esc(ui.librarySearch || '')}" data-input="library-search" data-focus-id="library-search" autocomplete="off">
          ${ui.librarySearch ? `<button type="button" class="search-clear" data-action="clear-library-search" aria-label="Clear search">${IT.icon('x')}</button>` : ''}
        </label>
        <div class="filter-chips" role="group" aria-label="Filter exercise categories">${filters}</div>
      </div>

      ${grid}

      <div class="library-foot card">
        <div>${IT.icon('shield')} <p><strong>Shoulder safety first.</strong> Wall Push-ups are the only loaded upper-body movement in this program. They stay locked until you record medical shoulder clearance in Settings and confirm the day is pain-free. Never push through pain.</p></div>
        <a class="btn btn-secondary btn-sm" href="#/settings">${IT.icon('settings')} Shoulder safety settings</a>
      </div>
    `;
  }

  /* ---------- Settings ---------- */
  function notificationPermission() {
    if (typeof window === 'undefined' || !('Notification' in window)) return 'unsupported';
    return Notification.permission;
  }

  function renderSettings() {
    const S = IT.state;
    const ctx = IT.currentContext();
    const overall = IT.getOverallStats();
    const s = S.settings;
    const restOptions = [30, 45, 60, 75, 90, 120];
    if (!restOptions.includes(s.restSeconds)) restOptions.push(s.restSeconds);
    restOptions.sort((a, b) => a - b);
    const checkinCount = Object.values(S.checkins).filter((c) => c && (c.energy || c.recovery || (c.note && c.note.trim()))).length;
    const weeklyCount = Object.keys(S.weekly).length;
    const nutDays = Object.keys(S.nutrition.logs).length;
    const customPrices = PRICE_BOOK.filter((p) => Math.abs(IT.priceOf(p.id) - p.price) > 0.0001).length;
    const perm = notificationPermission();
    const permLabel = perm === 'granted' ? 'Permission granted' : perm === 'denied' ? 'Permission blocked in browser' : perm === 'unsupported' ? 'Not supported in this browser' : 'Permission not requested yet';
    const permTone = perm === 'granted' ? 'green' : (perm === 'denied' ? 'red' : 'neutral');

    const switchRow = (key, checked, title, desc, disabled) => `<label class="switch-row ${disabled ? 'is-disabled' : ''}">
      <span class="switch-copy"><strong>${title}</strong><span>${desc}</span></span>
      <input type="checkbox" data-change="setting-toggle" data-key="${key}" ${checked ? 'checked' : ''} ${disabled ? 'disabled' : ''} data-focus-id="switch-${key}">
      <span class="switch-ui" aria-hidden="true"></span>
    </label>`;

    return `
      ${V.pageHead(`${IT.icon('settings')} Make it yours`, 'SETTINGS<span class="accent">.</span>', 'Personal details, shoulder safety, optional reminders and your local data. Everything is stored in this browser only — no account and no cloud sync.', '')}

      <div class="settings-grid">
        <div class="settings-col">
          <form class="card settings-card" data-form="settings-form" novalidate>
            ${V.sectionHead('Personal settings', 'Editable at any time. Changes apply immediately after saving.', null)}
            <div class="field">
              <label for="set-name">Your name</label>
              <input id="set-name" type="text" maxlength="32" placeholder="Athlete" value="${IT.esc(s.name)}" data-focus-id="set-name" autocomplete="given-name">
              <span class="field-hint">Used only for the welcome message on your dashboard.</span>
            </div>
            <div class="field">
              <label for="set-start">Program start <em>Week 1 begins on a Monday</em></label>
              <input id="set-start" type="date" value="${s.startDate}" data-focus-id="set-start">
              <span class="field-hint">${IT.icon('calendar')} Week 1 begins <strong>${IT.fmtDateLong(s.startDate)}</strong>. If you pick another day, it snaps to that week’s Monday. Current week is <strong>Week ${ctx.week}</strong>${ctx.beforeStart ? ' (starts soon)' : (ctx.afterProgram ? ' (program window complete)' : '')}. All 20 weeks always stay accessible.</span>
            </div>
            <div class="field">
              <label for="set-rest">Default rest timer <em>Used between sets</em></label>
              <div class="select-wrap"><select id="set-rest" data-focus-id="set-rest">${restOptions.map((sec) => `<option value="${sec}" ${sec === s.restSeconds ? 'selected' : ''}>${sec} seconds</option>`).join('')}</select>${IT.icon('chevronDown')}</div>
              <span class="field-hint">Rest timers start automatically after each checked set on exercises that use rest. Mobility and walking are continuous, with their own countdown timers.</span>
            </div>
            <div class="readonly-row">
              <div><span>Training split</span><strong>Mon · Tue · Thu · Sat</strong></div>
              <div><span>Recovery days</span><strong>Wed · Fri · Sun</strong></div>
              <div><span>Equipment</span><strong>Bodyweight only</strong></div>
            </div>
            <button type="submit" class="btn btn-primary" data-focus-id="save-settings">${IT.icon('check')} Save personal settings</button>
          </form>

          <div class="card settings-card">
            ${V.sectionHead('Shoulder safety', 'Upper-body loading is restricted until medical clearance.', null)}
            <div class="safety-setting-status ${s.shoulderCleared ? 'is-on' : ''}">
              <span class="safety-setting-icon">${IT.icon(s.shoulderCleared ? 'shield' : 'lock')}</span>
              <div><strong>${s.shoulderCleared ? 'Shoulder clearance is recorded' : 'Shoulder clearance is not recorded'}</strong><span>${s.shoulderCleared ? 'Wall Push-ups can be unlocked on Tuesday, one date at a time, with a pain-free check.' : 'Wall Push-ups stay locked. Bird Dog, Gentle Scapular Mobility and Walking remain available.'}</span></div>
            </div>
            ${switchRow('shoulderCleared', s.shoulderCleared, 'I have medical clearance for wall push-ups', 'Only switch this on if a qualified clinician has cleared loaded shoulder exercises. This app cannot give medical clearance.', false)}
            <div class="coach-note">${IT.icon('info')} <p>Even with clearance on, Tuesday keeps Wall Push-ups locked for each date until you tick <strong>“My shoulder feels pain-free today”</strong>. Stop immediately if pain appears. If clearance is turned off, wall push-up marks are removed so the log stays honest.</p></div>
          </div>

          <div class="card settings-card">
            ${V.sectionHead('Reminders & sound', 'Optional. Browser notifications only fire while IRON TRACK is open in a tab.', null)}
            <div class="switch-list">
              ${switchRow('sound', s.sound, 'Timer sounds', 'Play a short chime when a rest timer or countdown finishes.', false)}
              <div class="switch-divider"></div>
              ${switchRow('notifications', s.notifications && perm === 'granted', 'Browser notifications', 'Notify you when a rest timer finishes and for your optional daily reminder.', perm === 'unsupported')}
              <div class="perm-row"><span>Notification permission</span>${V.pill(permLabel, permTone)}</div>
              ${perm === 'denied' ? `<p class="field-hint field-warning">${IT.icon('alert')} Notifications are blocked for this page in your browser. Allow them in the browser’s site settings, then return here.</p>` : ''}
              <div class="switch-divider"></div>
              ${switchRow('reminderEnabled', s.reminderEnabled, 'Daily training reminder', 'A once-a-day notification at your chosen time, while the app is open.', !s.notifications || perm !== 'granted')}
              <div class="field field-inline">
                <label for="set-reminder-time">Reminder time</label>
                <input id="set-reminder-time" type="time" value="${s.reminderTime}" data-change="reminder-time" ${(!s.reminderEnabled || !s.notifications || perm !== 'granted') ? 'disabled' : ''} data-focus-id="set-reminder-time">
              </div>
              <div class="settings-inline-actions">
                <button type="button" class="btn btn-secondary btn-sm" data-action="test-notification" data-focus-id="test-notification">${IT.icon('bell')} Send test notification</button>
                <span class="micro-note">${IT.icon('info')} Reminders are checked while the app is open; there is no background push service.</span>
              </div>
            </div>
          </div>
        </div>

        <div class="settings-col">
          <div class="card settings-card">
            ${V.sectionHead('Your data', 'Everything stays in this browser’s local storage. Export a backup before clearing browser data or moving devices.', null)}
            <div class="data-stats">
              <div><strong>${overall.completed}</strong><span>workouts complete</span></div>
              <div><strong>${overall.doneSets}</strong><span>sets checked</span></div>
              <div><strong>${weeklyCount}</strong><span>weekly checklists started</span></div>
              <div><strong>${checkinCount}</strong><span>weekly check-ins</span></div>
              <div><strong>${S.milestones.length}</strong><span>milestones saved</span></div>
              <div><strong>${nutDays}</strong><span>nutrition days touched</span></div>
              <div><strong>${customPrices}</strong><span>custom local prices</span></div>
              <div><strong>${IT.fmtShort(S.createdAt.slice(0, 10))}</strong><span>first opened</span></div>
            </div>
            <div class="data-actions">
              <button type="button" class="btn btn-secondary" data-action="export-data" data-focus-id="export-data">${IT.icon('download')} Export backup (JSON)</button>
              <button type="button" class="btn btn-secondary" data-action="trigger-import" data-focus-id="trigger-import">${IT.icon('upload')} Import backup</button>
              <input type="file" id="import-file" class="sr-only" accept="application/json,.json" data-change="import-file" tabindex="-1">
            </div>
            <p class="micro-note">${IT.icon('info')} The backup includes workouts, weekly checklists, check-ins, milestones, progression reviews, nutrition plan, portions, prices, logs and settings. Importing replaces current data after confirmation.</p>
          </div>

          <div class="card settings-card">
            ${V.sectionHead('Reset weekly tracker only', 'Want a fresh week without losing your training history?', null)}
            <p class="section-sub">Open any week in the Weekly tracker and use <strong>Reset weekly tracker</strong>. It clears only that week’s five manual habit ticks. Workout sets, completed sessions, nutrition and check-ins stay exactly as they are.</p>
            <a class="btn btn-secondary btn-sm" href="${V.hashFor('weekly', { week: ctx.week })}">${IT.icon('calendar')} Open Week ${ctx.week} tracker</a>
          </div>

          <div class="card settings-card danger-card">
            ${V.sectionHead('Reset everything', 'This cannot be undone.', null)}
            <p class="section-sub">Start over from Week 1 with no workout sets, checklists, check-ins, milestones, nutrition logs or custom prices. Settings return to defaults too.</p>
            <div class="danger-actions">
              <button type="button" class="btn btn-danger-ghost" data-action="export-data" data-focus-id="export-before-reset">${IT.icon('download')} Export backup first</button>
              <button type="button" class="btn btn-danger" data-action="reset-all-request" data-focus-id="reset-all">${IT.icon('trash')} Reset all program data</button>
            </div>
          </div>

          <div class="card safety-disclaimer-card">
            <span class="disclaimer-icon">${IT.icon('shield')}</span>
            <div>
              <h4>Safety comes before streaks.</h4>
              <p>IRON TRACK is a general fitness tracker, not medical advice or a diagnosis. Stop any exercise that causes pain, especially shoulder pain, and seek qualified medical guidance when needed. Never train through pain to keep a checkbox green.</p>
            </div>
          </div>
        </div>
      </div>
    `;
  }

  /* ---------- Modals ---------- */
  function renderExerciseModal(id) {
    const ex = IT.getLibraryList().find((x) => x.id === id);
    if (!ex) return null;
    const ctx = IT.currentContext();
    const firstDay = ex.targets.length ? ex.targets[0].days[0] : 'mon';
    return `<div class="modal-card modal-exercise" role="dialog" aria-modal="true" aria-label="${IT.esc(ex.name)} guide">
      <div class="modal-head">
        <div><div class="eyebrow">${IT.esc(ex.category)} · ${IT.esc(ex.focus)}</div><h3>${IT.esc(ex.name)}</h3></div>
        <button type="button" class="icon-btn" data-action="close-modal" aria-label="Close exercise guide">${IT.icon('x')}</button>
      </div>
      <div class="modal-body">
        <div class="modal-demo">${window.IRON_DEMOS[ex.id] || ''}</div>
        <p class="modal-lead">${IT.esc(ex.summary)}</p>
        <div class="modal-ex-meta">
          <div><span class="eyebrow">Prescribed targets</span><div class="chip-row">${ex.targets.map((t) => `<span class="meta-chip"><strong>${IT.esc(t.target)}</strong> · ${V.shortDayList(t.days)}</span>`).join('')}</div></div>
          <div><span class="eyebrow">Muscles worked</span><div class="chip-row">${ex.muscles.map((m) => `<span class="meta-chip">${IT.esc(m)}</span>`).join('')}</div></div>
        </div>
        <div class="modal-cue-grid">
          <div>
            <h4>Form cues</h4>
            <ol>${ex.cues.map((c) => `<li>${IT.esc(c)}</li>`).join('')}</ol>
          </div>
          <div>
            <h4>Safety & rest</h4>
            <p class="modal-safety">${IT.icon('shield')} <span>${IT.esc(ex.safety)}</span></p>
            <p class="modal-rest">${ex.rest > 0 ? `${IT.icon('timer')} Rest ${IT.state.settings.restSeconds} seconds between sets (your default rest).` : `${IT.icon('clock')} Continuous activity — no set rest needed.`}</p>
            ${ex.gated ? `<p class="modal-gate">${IT.icon('lock')} <span>Shoulder-gated: requires medical clearance in Settings and a pain-free confirmation on the day.</span></p>` : ''}
          </div>
        </div>
        <div class="modal-actions">
          <button type="button" class="btn btn-secondary" data-action="close-modal">Close</button>
          <a class="btn btn-primary" href="${V.hashFor('workout', { week: ctx.week, day: firstDay })}">Open in Workout ${IT.icon('arrowRight')}</a>
        </div>
      </div>
    </div>`;
  }

  function renderConfirmModal(m) {
    return `<div class="modal-card modal-confirm" role="dialog" aria-modal="true" aria-label="${IT.esc(m.title)}">
      <div class="modal-head">
        <div class="eyebrow">${IT.esc(m.eyebrow || 'Please confirm')}</div>
        <button type="button" class="icon-btn" data-action="close-modal" aria-label="Close dialog">${IT.icon('x')}</button>
      </div>
      <div class="modal-body">
        <span class="confirm-mark ${m.danger ? 'is-danger' : ''}">${IT.icon(m.icon || 'info')}</span>
        <h3>${IT.esc(m.title)}</h3>
        <p>${m.message}</p>
        <div class="modal-actions">
          <button type="button" class="btn btn-secondary" data-action="close-modal" data-focus-id="modal-cancel">Cancel</button>
          <button type="button" class="btn ${m.danger ? 'btn-danger' : 'btn-primary'}" data-action="confirm-modal" data-focus-id="modal-confirm">${IT.esc(m.confirmLabel || 'Confirm')}</button>
        </div>
      </div>
    </div>`;
  }

  function renderResetAllModal() {
    return `<div class="modal-card modal-confirm" role="dialog" aria-modal="true" aria-label="Reset all program data">
      <div class="modal-head">
        <div class="eyebrow">Danger zone</div>
        <button type="button" class="icon-btn" data-action="close-modal" aria-label="Close dialog">${IT.icon('x')}</button>
      </div>
      <div class="modal-body">
        <span class="confirm-mark is-danger">${IT.icon('trash')}</span>
        <h3>Reset everything?</h3>
        <p>This permanently deletes every set log, completed workout, weekly checklist, check-in, milestone, progression review, nutrition log, portion edit and custom price in this browser. Your settings return to defaults. <strong>This cannot be undone.</strong></p>
        <label class="reset-type-field" for="reset-confirm-input">
          <span>Type <strong>RESET</strong> to confirm</span>
          <input id="reset-confirm-input" type="text" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="RESET" data-input="reset-confirm-input" data-focus-id="reset-confirm-input">
        </label>
        <div class="modal-actions">
          <button type="button" class="btn btn-secondary" data-action="close-modal" data-focus-id="modal-cancel">Cancel</button>
          <button type="button" class="btn btn-danger" data-action="confirm-reset-all" disabled data-focus-id="modal-confirm">${IT.icon('trash')} Reset everything</button>
        </div>
        <p class="micro-note">${IT.icon('info')} Want to keep a copy first? Close this dialog and choose <strong>Export backup</strong> in Settings.</p>
      </div>
    </div>`;
  }

  function renderMilestoneModal() {
    const ctx = IT.currentContext();
    return `<div class="modal-card modal-milestone" role="dialog" aria-modal="true" aria-label="Add strength milestone">
      <div class="modal-head">
        <div><div class="eyebrow">${IT.icon('trophy')} Personal milestone</div><h3>Add a strength milestone</h3></div>
        <button type="button" class="icon-btn" data-action="close-modal" aria-label="Close milestone form">${IT.icon('x')}</button>
      </div>
      <form class="modal-body" data-form="milestone-form" novalidate>
        <div class="field">
          <label for="ms-title">Milestone title</label>
          <input id="ms-title" type="text" maxlength="80" required placeholder="e.g. 20 clean bodyweight squats" data-focus-id="ms-title">
          <span class="field-hint">Something real you achieved — technique, consistency or a personal best.</span>
        </div>
        <div class="form-row">
          <div class="field">
            <label for="ms-exercise">Exercise <em>Optional</em></label>
            <div class="select-wrap"><select id="ms-exercise" data-focus-id="ms-exercise"><option value="">General / not exercise-specific</option>${IT.getLibraryList().map((ex) => `<option value="${ex.id}">${IT.esc(ex.name)}</option>`).join('')}</select>${IT.icon('chevronDown')}</div>
          </div>
          <div class="field">
            <label for="ms-date">Date</label>
            <input id="ms-date" type="date" value="${ctx.today}" data-focus-id="ms-date">
          </div>
        </div>
        <div class="form-row">
          <div class="field">
            <label for="ms-value">Result</label>
            <input id="ms-value" type="number" inputmode="decimal" min="0" step="0.5" required placeholder="e.g. 20" data-focus-id="ms-value">
          </div>
          <div class="field">
            <label for="ms-unit">Unit</label>
            <div class="select-wrap"><select id="ms-unit" data-focus-id="ms-unit"><option value="reps">reps</option><option value="seconds">seconds</option><option value="minutes">minutes</option><option value="sessions">sessions</option><option value="custom">just the number / no unit</option></select>${IT.icon('chevronDown')}</div>
          </div>
        </div>
        <div class="field">
          <label for="ms-note">Short note <em>Optional</em></label>
          <textarea id="ms-note" rows="3" maxlength="300" placeholder="How did it feel? What made it click?" data-focus-id="ms-note"></textarea>
        </div>
        <div class="modal-actions">
          <button type="button" class="btn btn-secondary" data-action="close-modal">Cancel</button>
          <button type="submit" class="btn btn-primary" data-focus-id="save-milestone">${IT.icon('trophy')} Save milestone</button>
        </div>
      </form>
    </div>`;
  }

  function renderRemindersModal() {
    const s = IT.state.settings;
    const perm = notificationPermission();
    const permLabel = perm === 'granted' ? 'Permission granted' : perm === 'denied' ? 'Blocked in browser' : perm === 'unsupported' ? 'Not supported' : 'Not requested';
    const permTone = perm === 'granted' ? 'green' : (perm === 'denied' ? 'red' : 'neutral');
    const notificationsOn = s.notifications && perm === 'granted';
    return `<div class="modal-card modal-reminders" role="dialog" aria-modal="true" aria-label="Reminder settings">
      <div class="modal-head">
        <div><div class="eyebrow">${IT.icon('bell')} Optional</div><h3>Reminders & sound</h3></div>
        <button type="button" class="icon-btn" data-action="close-modal" aria-label="Close reminder settings">${IT.icon('x')}</button>
      </div>
      <div class="modal-body">
        <p class="modal-lead">Gentle reminders while IRON TRACK is open in a browser tab. Nothing runs in the background when the app is closed.</p>
        <div class="switch-list">
          <label class="switch-row"><span class="switch-copy"><strong>Timer sounds</strong><span>Chime when a rest timer or countdown finishes.</span></span><input type="checkbox" data-change="setting-toggle" data-key="sound" ${s.sound ? 'checked' : ''} data-focus-id="modal-switch-sound"><span class="switch-ui" aria-hidden="true"></span></label>
          <div class="switch-divider"></div>
          <label class="switch-row ${perm === 'unsupported' ? 'is-disabled' : ''}"><span class="switch-copy"><strong>Browser notifications</strong><span>Rest-timer alerts and your daily reminder.</span></span><input type="checkbox" data-change="setting-toggle" data-key="notifications" ${notificationsOn ? 'checked' : ''} ${perm === 'unsupported' ? 'disabled' : ''} data-focus-id="modal-switch-notifications"><span class="switch-ui" aria-hidden="true"></span></label>
          <div class="perm-row"><span>Permission</span>${V.pill(permLabel, permTone)}</div>
          ${perm === 'denied' ? `<p class="field-hint field-warning">${IT.icon('alert')} Notifications are blocked for this page. Allow them in your browser’s site settings and try again.</p>` : ''}
          <div class="switch-divider"></div>
          <label class="switch-row ${!notificationsOn ? 'is-disabled' : ''}"><span class="switch-copy"><strong>Daily training reminder</strong><span>One notification per day at your chosen time.</span></span><input type="checkbox" data-change="setting-toggle" data-key="reminderEnabled" ${s.reminderEnabled && notificationsOn ? 'checked' : ''} ${!notificationsOn ? 'disabled' : ''} data-focus-id="modal-switch-reminder"><span class="switch-ui" aria-hidden="true"></span></label>
          <div class="field field-inline"><label for="modal-reminder-time">Reminder time</label><input id="modal-reminder-time" type="time" value="${s.reminderTime}" data-change="reminder-time" ${(!s.reminderEnabled || !notificationsOn) ? 'disabled' : ''} data-focus-id="modal-reminder-time"></div>
        </div>
        <div class="modal-actions modal-actions-split">
          <button type="button" class="btn btn-secondary btn-sm" data-action="test-notification" data-focus-id="modal-test-notification">${IT.icon('bell')} Send test</button>
          <button type="button" class="btn btn-primary btn-sm" data-action="close-modal" data-focus-id="modal-reminders-done">Done</button>
        </div>
      </div>
    </div>`;
  }

  function renderTimerModal() {
    const sw = IT.timers.stopwatch;
    const r = IT.timers.rest;
    const elapsedSec = Math.floor(IT.stopwatchElapsed() / 1000);
    const swActive = sw.running || elapsedSec > 0;
    const restMs = IT.restRemainingMs();
    const total = r.total || 60000;
    const restPct = r.active ? Math.max(0, Math.min(100, (restMs / total) * 100)) : 0;
    const presets = [30, 45, 60, 90];
    if (!presets.includes(IT.state.settings.restSeconds)) presets.push(IT.state.settings.restSeconds);
    return `<div class="modal-card modal-timer" role="dialog" aria-modal="true" aria-label="Workout timer">
      <div class="modal-head">
        <div><div class="eyebrow">${IT.icon('timer')} Built-in timer</div><h3>Workout timer</h3></div>
        <button type="button" class="icon-btn" data-action="close-modal" aria-label="Close timer">${IT.icon('x')}</button>
      </div>
      <div class="modal-body">
        <div class="timer-section stopwatch-section">
          <span class="eyebrow">Session stopwatch</span>
          <strong class="timer-big" data-stopwatch>${IT.fmtClock(elapsedSec)}</strong>
          <div class="timer-buttons">
            <button type="button" class="btn btn-primary" data-action="stopwatch-toggle" data-focus-id="modal-stopwatch-toggle">${IT.icon(sw.running ? 'pause' : 'play')} ${sw.running ? 'Pause' : (swActive ? 'Resume' : 'Start')}</button>
            <button type="button" class="btn btn-ghost" data-action="stopwatch-reset" data-focus-id="modal-stopwatch-reset" ${swActive ? '' : 'disabled'}>${IT.icon('rotate')} Reset</button>
          </div>
          <p class="micro-note">Shared with the Workout page. When a session is completed while the stopwatch runs, its elapsed time is saved with the workout.</p>
        </div>
        <div class="timer-section rest-section">
          <div class="rest-head"><span class="eyebrow">Rest timer</span>${r.active ? V.pill(r.running ? 'Counting down' : 'Paused', r.running ? 'purple' : 'amber') : V.pill('Idle', 'neutral')}</div>
          <div class="rest-presets" role="group" aria-label="Rest duration presets">
            ${presets.map((sec) => `<button type="button" class="preset-btn ${r.active && Math.round(r.total / 1000) === sec ? 'is-active' : ''}" data-action="rest-preset" data-seconds="${sec}" data-focus-id="rest-preset-${sec}">${sec}s</button>`).join('')}
          </div>
          <div class="rest-display-row">
            <strong class="timer-big timer-big-rest" data-rest-time>${IT.fmtClock(Math.ceil(restMs / 1000))}</strong>
            <div class="rest-active-info"><strong data-rest-label>${r.active ? IT.esc(r.label || 'Rest') : 'No rest running'}</strong><span>${r.active ? `${Math.round(restPct)}% remaining` : 'Pick a duration to start a rest.'}</span></div>
          </div>
          <div class="pbar pbar-lg" role="progressbar" aria-label="Rest time remaining"><span data-rest-modal-bar style="width:${restPct}%"></span></div>
          <div class="timer-buttons">
            <button type="button" class="btn btn-primary" data-action="rest-toggle" data-focus-id="modal-rest-toggle" ${r.active ? '' : 'disabled'}>${IT.icon(r.active && r.running ? 'pause' : 'play')} ${r.active && r.running ? 'Pause' : 'Resume'}</button>
            <button type="button" class="btn btn-secondary" data-action="rest-add" data-focus-id="modal-rest-add" ${r.active ? '' : 'disabled'}>${IT.icon('plus')} 15s</button>
            <button type="button" class="btn btn-ghost" data-action="rest-skip" data-focus-id="modal-rest-skip" ${r.active ? '' : 'disabled'}>Skip</button>
          </div>
        </div>
        <p class="micro-note">${IT.icon('info')} Sound plays when a timer ends if enabled. Countdowns never tick set checkboxes for you.</p>
      </div>
    </div>`;
  }

  Object.assign(V, {
    renderNutrition, renderProgress, renderLibrary, renderSettings,
    renderExerciseModal, renderConfirmModal, renderResetAllModal, renderMilestoneModal, renderRemindersModal, renderTimerModal
  });
})();
