# ironTruck
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover">
  <meta name="theme-color" content="#08080B">
  <meta name="description" content="IRON TRACK — a 20-week home fitness program with workouts, weekly tracking, nutrition and progress dashboards.">
  <title>IRON TRACK — 20 Week Program</title>
  <link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'%3E%3Crect width='64' height='64' rx='16' fill='%238B5CF6'/%3E%3Cpath d='M20 16v32M44 16v32M13 24v16M51 24v16M20 32h24' stroke='%2308080B' stroke-width='6' stroke-linecap='round'/%3E%3C/svg%3E">
  <link rel="stylesheet" href="css/styles.css">
</head>
<body>
  <div class="boot-loader" id="boot-loader" aria-live="polite">
    <div class="boot-mark" aria-hidden="true">
      <svg viewBox="0 0 40 40"><rect width="40" height="40" rx="11" fill="#8B5CF6"/><path d="M12.5 10v20M27.5 10v20M7.5 15v10M32.5 15v10M12.5 20h15" stroke="#08080B" stroke-width="3.6" stroke-linecap="round"/></svg>
    </div>
    <div class="boot-name">IRON <span>TRACK</span></div>
    <div class="boot-sub">Preparing your 20-week program</div>
    <div class="boot-bar"><span></span></div>
  </div>

  <div class="app-shell" id="app-shell">
    <div class="sidebar-backdrop" data-action="close-sidebar" aria-hidden="true"></div>

    <aside class="sidebar" id="sidebar" aria-label="Main navigation">
      <a class="brand" href="#/dashboard" aria-label="IRON TRACK home">
        <span class="brand-mark" aria-hidden="true">
          <svg viewBox="0 0 40 40"><rect width="40" height="40" rx="11" fill="#8B5CF6"/><path d="M12.5 10v20M27.5 10v20M7.5 15v10M32.5 15v10M12.5 20h15" stroke="#08080B" stroke-width="3.6" stroke-linecap="round"/></svg>
        </span>
        <span class="brand-copy">
          <span class="brand-name">IRON <b>TRACK</b></span>
          <span class="brand-tag">20 WEEK PROGRAM</span>
        </span>
      </a>

      <div class="side-label">Training hub</div>
      <nav class="side-nav" aria-label="Primary">
        <a class="nav-item" href="#/dashboard" data-nav="dashboard"><span class="ico" data-icon="dashboard"></span><span>Dashboard</span></a>
        <a class="nav-item" href="#/workout" data-nav="workout"><span class="ico" data-icon="dumbbell"></span><span>Workout</span><span class="nav-badge" id="nav-badge-workout"></span></a>
        <a class="nav-item" href="#/weekly" data-nav="weekly"><span class="ico" data-icon="calendar"></span><span>Weekly tracker</span></a>
        <a class="nav-item" href="#/program" data-nav="program"><span class="ico" data-icon="map"></span><span>20-week plan</span></a>
        <a class="nav-item" href="#/nutrition" data-nav="nutrition"><span class="ico" data-icon="apple"></span><span>Nutrition</span><span class="nav-badge" id="nav-badge-nutrition"></span></a>
        <a class="nav-item" href="#/progress" data-nav="progress"><span class="ico" data-icon="chart"></span><span>Progress</span></a>
        <a class="nav-item" href="#/library" data-nav="library"><span class="ico" data-icon="book"></span><span>Exercise library</span></a>
      </nav>

      <div class="side-label side-label-second">Personal</div>
      <nav class="side-nav" aria-label="Personal">
        <a class="nav-item" href="#/settings" data-nav="settings"><span class="ico" data-icon="settings"></span><span>Settings</span></a>
      </nav>

      <div class="sidebar-foot">
        <div class="phase-mini" id="sidebar-phase"></div>
        <a class="profile-mini" href="#/settings" id="sidebar-profile"></a>
      </div>
    </aside>

    <div class="app-main">
      <header class="topbar" id="topbar">
        <button class="icon-btn mobile-menu-btn" type="button" data-action="open-sidebar" aria-label="Open navigation"><span class="ico" data-icon="menu"></span></button>
        <div class="topbar-heading">
          <span class="topbar-kicker" id="topbar-kicker">Overview</span>
          <h1 class="topbar-title" id="topbar-title">Dashboard</h1>
        </div>
        <div class="topbar-actions">
          <span class="save-state" id="save-state" aria-live="polite"><i></i><span>Saved locally</span></span>
          <a class="week-pill" id="topbar-week" href="#/program"></a>
          <button class="icon-btn timer-btn" type="button" data-action="open-timer" aria-label="Open workout timer" title="Workout timer">
            <span class="ico" data-icon="timer"></span>
            <span class="timer-mini" id="timer-mini"></span>
          </button>
          <button class="icon-btn has-dot" type="button" data-action="open-reminders" aria-label="Notification reminders" title="Notification reminders">
            <span class="ico" data-icon="bell"></span>
          </button>
          <a class="avatar-btn" id="topbar-avatar" href="#/settings" aria-label="Open profile settings"></a>
        </div>
      </header>

      <main class="page" id="page" tabindex="-1">
        <div class="page-loading" aria-live="polite">
          <div class="skeleton sk-title"></div>
          <div class="skeleton sk-sub"></div>
          <div class="skeleton-grid">
            <div class="skeleton sk-card"></div>
            <div class="skeleton sk-card"></div>
            <div class="skeleton sk-card"></div>
          </div>
        </div>
      </main>
    </div>

    <nav class="mobile-nav" aria-label="Mobile navigation">
      <a class="mobile-nav-item" href="#/dashboard" data-nav="dashboard"><span class="ico" data-icon="dashboard"></span><span>Home</span></a>
      <a class="mobile-nav-item" href="#/workout" data-nav="workout"><span class="ico" data-icon="dumbbell"></span><span>Workout</span></a>
      <a class="mobile-nav-item" href="#/weekly" data-nav="weekly"><span class="ico" data-icon="calendar"></span><span>Weekly</span></a>
      <a class="mobile-nav-item" href="#/nutrition" data-nav="nutrition"><span class="ico" data-icon="apple"></span><span>Nutrition</span></a>
      <button class="mobile-nav-item" type="button" data-action="open-sidebar"><span class="ico" data-icon="more"></span><span>More</span></button>
    </nav>
  </div>

  <div class="toast-stack" id="toast-root" aria-live="polite" aria-atomic="true"></div>
  <div id="modal-root"></div>

  <noscript>
    <div class="noscript-note">IRON TRACK needs JavaScript enabled to save and track your 20-week program.</div>
  </noscript>

  <script src="js/data.js"></script>
  <script src="js/demos.js"></script>
  <script src="js/core.js"></script>
  <script src="js/views-1.js"></script>
  <script src="js/views-2.js"></script>
  <script src="js/views-3.js"></script>
  <script src="js/app.js"></script>
</body>
</html>
