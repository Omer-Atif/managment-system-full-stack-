/* ==========================================================================
   I Teck Management System — App logic (all client-side, mock data)
   ========================================================================== */
(function(){
  "use strict";

  /* ---------------- API base ----------------
     Local development (opened via Live Server / php -S on localhost or
     127.0.0.1) keeps talking to your local PHP server automatically —
     nothing to change.

     BEFORE DEPLOYING: set PRODUCTION_API_BASE below to your real API URL
     (e.g. 'https://api.yourdomain.com', or 'https://yourdomain.com/api' if
     the PHP files are deployed under /api on the same domain as this
     frontend). This does NOT have to be the same origin as the frontend —
     config.php's CORS setup already supports a separate API domain, as
     long as that domain is added to $ALLOWED_ORIGINS in config.local.php. */
  const PRODUCTION_API_BASE = 'https://api.yourdomain.com'; // <-- EDIT THIS before deploying
  const isLocalDev = ['localhost', '127.0.0.1'].includes(location.hostname);
  const API_BASE = isLocalDev ? 'http://localhost:80' : PRODUCTION_API_BASE;

  /* ---------------- Theme: restore saved choice before first paint ----------------
     Moved to the very top of the file (and made to persist to localStorage) because
     previously the theme was never saved anywhere — every reload silently reset the
     app back to light mode even if you'd switched to dark. setTheme() is a hoisted
     function declaration (defined further down), so calling it here is safe. */
  const root = document.documentElement;
  const savedTheme = localStorage.getItem('theme');
  setTheme(savedTheme === 'dark' || savedTheme === 'light' ? savedTheme : (root.getAttribute('data-theme') || 'light'));

  async function apiRequest(path, options={}){
    const res = await fetch(API_BASE + path, {
      credentials: 'include', // send/receive the PHP session cookie
      headers: {'Content-Type': 'application/json'},
      ...options,
    });
    let data = null;
    try { data = await res.json(); } catch(_) { /* no body */ }
    if(!res.ok){
      const message = (data && data.error) ? data.error : `Request failed (${res.status})`;
      throw new Error(message);
    }
    return data;
  }

  /* ---------------- Icon set (inline SVG, swapped in for <i data-icon>) ---------------- */
  const ICONS = {
    grid:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/></svg>',
    folder:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 7a2 2 0 012-2h4l2 2h8a2 2 0 012 2v8a2 2 0 01-2 2H5a2 2 0 01-2-2V7z"/></svg>',
    "check-square":'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="3"/><path d="M8 12l3 3 6-6"/></svg>',
    calendar:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18"/></svg>',
    "bar-chart":'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20V10M18 20V4M6 20v-6"/></svg>',
    bell:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 8a6 6 0 10-12 0c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.7 21a2 2 0 01-3.4 0"/></svg>',
    user:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="4"/><path d="M4 21c0-4.4 3.6-7 8-7s8 2.6 8 7"/></svg>',
    settings:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 11-2.83 2.83l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 01-4 0v-.09a1.65 1.65 0 00-1-1.51 1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 11-2.83-2.83l.06-.06a1.65 1.65 0 00.33-1.82 1.65 1.65 0 00-1.51-1H3a2 2 0 010-4h.09a1.65 1.65 0 001.51-1 1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 112.83-2.83l.06.06a1.65 1.65 0 001.82.33H9a1.65 1.65 0 001-1.51V3a2 2 0 014 0v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 112.83 2.83l-.06.06a1.65 1.65 0 00-.33 1.82V9a1.65 1.65 0 001.51 1H21a2 2 0 010 4h-.09a1.65 1.65 0 00-1.51 1z"/></svg>',
    shield:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>',
    message:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z"/></svg>'
  };
  document.querySelectorAll('i[data-icon]').forEach(el=>{
    el.innerHTML = ICONS[el.dataset.icon] || '';
  });

  /* ---------------- Escape user-generated text before it ever touches innerHTML ---------------- */
  function esc(str){
    return String(str ?? '').replace(/[&<>"']/g, ch => ({
      '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'
    }[ch]));
  }

  /* ---------------- Mock data ---------------- */
  const PEOPLE = [
    {id:'u1', name:'You', role:'Team member', dept:'Unassigned', avatar:'', active:true},
  ];
  const byId = id => PEOPLE.find(p=>p.id===id);

  const DEPARTMENTS = ['Engineering','Software','AI Hub','Design','Marketing','Operations','HR'];
  document.getElementById('settings-department-select').innerHTML += DEPARTMENTS.map(d=>`<option>${d}</option>`).join('');

  /* ---------------- Avatars: real image if we have one, otherwise initials ---------------- */
  function getInitials(name){
    const parts = (name || '').trim().split(/\s+/).filter(Boolean);
    if(!parts.length) return '?';
    if(parts.length===1) return parts[0].charAt(0).toUpperCase();
    return (parts[0].charAt(0) + parts[1].charAt(0)).toUpperCase();
  }
  function avatarHTML(person, extraClass='', style=''){
    if(!person) return '';
    const cls = ('avatar '+extraClass).trim();
    const styleAttr = style ? ` style="${style}"` : '';
    const label = esc(person.email || person.name || '?');
    if(person.avatar){
      return `<img class="${cls}" src="${person.avatar}" alt="${label}" title="${label}"${styleAttr}>`;
    }
    const initial = getInitials(person.name);
    return `<div class="${cls} avatar-initial" title="${label}"${styleAttr}>${initial}</div>`;
  }
  function renderMyAvatars(){
    const me = byId('u1');
    document.querySelectorAll('.js-user-avatar').forEach(el=>{
      const extra = [...el.classList].filter(c=>c!=='avatar' && c!=='js-user-avatar').concat('js-user-avatar').join(' ');
      const clickable = el.classList.contains('avatar-clickable');
      const wrap = document.createElement('div');
      wrap.innerHTML = avatarHTML(me, extra);
      const newEl = wrap.firstElementChild;
      if(clickable){
        newEl.addEventListener('click', ()=> goToPage('settings'));
      }
      el.replaceWith(newEl);
    });
  }

  const LABELS = [
    {name:'Frontend', color:'#3E7CB1'}, {name:'Backend', color:'#1D4E7D'},
    {name:'Design', color:'#F5A623'}, {name:'Bug', color:'#F4506B'},
    {name:'Docs', color:'#9BA1B4'}
  ];

  const PROJECTS = [];

  // ClickUp-style hierarchy state. Existing project/task state remains intact;
  // hierarchy IDs are additive so older UI paths continue to work.
  let WORKSPACES = [];
  let HIERARCHY = {spaces:[], folders:[], lists:[]};
  let CURRENT_WORKSPACE_ID = null;
  let CURRENT_SPACE_ID = null;
  let CURRENT_FOLDER_ID = null;
  let CURRENT_LIST_ID = null;

  let TASKS = [];

  let NOTIFICATIONS = [];

  const ACTIVITY_LOG = [];

  const NOTIF_COLOR = {assign:'#3E7CB1', mention:'#F5A623', deadline:'#F4506B', complete:'#22C55E', status:'#1D4E7D', comment:'#F5A623', project:'#3E7CB1', dependency:'#9C27B0'};

  // Central place that pushes to ACTIVITY_LOG and immediately refreshes every view that shows it
  // (dashboard feed, project detail "Activity" tab, admin "Activity Logs" tab), so nothing goes stale.
  function logActivity(action, opts={}){
    ACTIVITY_LOG.unshift({
      actor: opts.actor || 'u1',
      action,
      time: 'Just now',
      project: opts.project || null,
      task: opts.task || null,
    });
    const dashActivity = document.getElementById('dash-activity');
    if(dashActivity) dashActivity.innerHTML = activityHTML(ACTIVITY_LOG.slice(0,5));
    const adminLogs = document.getElementById('admin-logs');
    if(adminLogs) adminLogs.innerHTML = auditLogPanelHTML(ACTIVITY_LOG);
    if(activeProjectId) renderProjectActivityTab(activeProjectId);

    // Persist so the log survives reloads/logout and shows up for teammates too.
    // Fire-and-forget: the UI above already reflects the change locally.
    apiRequest('/activity.php', {
      method: 'POST',
      body: JSON.stringify({
        action_text: action,
        project_id: opts.project || null,
        task_id: opts.task || null,
      }),
    }).catch(err=> console.error('Failed to persist activity log entry:', err));
  }

  // Central place that pushes to NOTIFICATIONS and re-renders the notifications page + bell badge.
  function addNotification(type, text, opts={}){
    const id = 'n'+Math.floor(Math.random()*99999);
    const color = NOTIF_COLOR[type] || '#3E7CB1';
    NOTIFICATIONS.unshift({
      id,
      user: opts.user || 'u1',
      type, text,
      time: 'Just now',
      color,
      unread: true,
    });
    renderNotifications({ newIds: new Set([id]) });
    toast(text, { color });
  }

  function renderProjectActivityTab(id){
    const pane = document.getElementById('pd-activity');
    if(!pane) return;
    pane.innerHTML = `<div class="panel">${activityHTML(ACTIVITY_LOG.filter(a=>a.project===id))}</div>`;
  }


  // Custom Fields — cache of field defs per project id ('' key = global-only
  // list), refreshed each time a project's Fields tab or a task modal opens.
  const CUSTOM_FIELD_DEFS_CACHE = {};

  // Time tracking state
  let RUNNING_TIMER = null;
  let TIMER_TICK_INTERVAL = null; // drives the live "Xh Ym Zs" stopwatch while a timer is running

  function stopTimerTick(){
    if(TIMER_TICK_INTERVAL){ clearInterval(TIMER_TICK_INTERVAL); TIMER_TICK_INTERVAL = null; }
  }
  function formatElapsed(ms){
    const totalSeconds = Math.max(0, Math.floor(ms / 1000));
    const h = Math.floor(totalSeconds / 3600);
    const m = Math.floor((totalSeconds % 3600) / 60);
    const s = totalSeconds % 60;
    return `${h}h ${String(m).padStart(2,'0')}m ${String(s).padStart(2,'0')}s`;
  }

  // Auto-stops the running timer for a task — used when a task is marked
  // Completed (from the status dropdown, the "Mark complete" button, or a
  // kanban drag) so time never keeps ticking on a finished task. Shares the
  // same PUT /time_tracking.php call and actual_time_minutes bookkeeping as
  // the manual "Stop Timer" button.
  async function stopTimerForTask(t){
    if(!RUNNING_TIMER || RUNNING_TIMER.task_id !== t.id) return;
    try {
      const entry = await apiRequest(`/time_tracking.php?id=${RUNNING_TIMER.id}`, {
        method: 'PUT',
        body: JSON.stringify({ end_time: new Date().toISOString() })
      });
      stopTimerTick();
      RUNNING_TIMER = null;
      t.actual_time_minutes = (t.actual_time_minutes || 0) + entry.duration_minutes;
      logActivity(`stopped timer for "${t.title}" (auto-stopped on completion)`, {project:t.project, task:t.id});
      toast('Timer stopped automatically — task marked complete.');
    } catch(err){
      toast(err.message || 'Could not auto-stop the running timer.');
    }
  }

  const STATUS_COLS = ['To Do','In Progress','In Review','Blocked','Completed'];
  const STATUS_CLASS = {'To Do':'status-todo','In Progress':'status-inprogress','In Review':'status-inreview','Blocked':'status-blocked','Completed':'status-completed'};
  const PRIORITY_CLASS = {'Low':'priority-low','Medium':'priority-medium','High':'priority-high','Critical':'priority-critical'};

  let activeProjectId = null;

  /* ---------------- Toasts ---------------- */
  function toast(msg, opts={}){
    const host = document.getElementById('toast-host');
    const el = document.createElement('div');
    el.className='toast';
    const dotStyle = opts.color ? ` style="background:${opts.color}"` : '';
    el.innerHTML = `<span class="toast-dot"${dotStyle}></span><span>${esc(msg)}</span>`;
    host.appendChild(el);
    setTimeout(()=>{ el.style.opacity='0'; el.style.transform='translateY(6px)'; el.style.transition='all .25s ease'; setTimeout(()=>el.remove(),250); }, 2600);
  }

  /* ==========================================================================
     Custom dialogs — replace native window.alert / confirm / prompt with
     themed, centered popups that match the rest of the app (dark-mode aware,
     built from the same .modal / .alert-modal styles as everything else).
     Each helper returns a Promise so call sites just `await` it instead of
     blocking the whole tab like the native versions do.
     ========================================================================== */
  const DIALOG_ICONS = {
    danger:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z"/><path d="M12 9v4M12 17h.01"/></svg>',
    info:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="M12 16v-5M12 8h.01"/></svg>',
    question:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="M9.1 9a2.9 2.9 0 015.62.97c0 1.93-2.9 2.9-2.9 2.9M12 17h.01"/></svg>',
    success:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 11.08V12a10 10 0 11-5.93-9.14"/><path d="M22 4L12 14.01l-3-3"/></svg>',
    edit:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7"/><path d="M18.5 2.5a2.12 2.12 0 013 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>'
  };

  function ensureDialogOverlay(){
    let overlay = document.getElementById('dialog-modal-overlay');
    if(!overlay){
      overlay = document.createElement('div');
      overlay.className = 'modal-overlay hidden';
      overlay.id = 'dialog-modal-overlay';
      overlay.innerHTML = `<div class="modal alert-modal" id="dialog-modal-box"></div>`;
      document.body.appendChild(overlay);
    }
    return overlay;
  }

  // Shared plumbing for alert/confirm/prompt: renders `bodyHTML` into the
  // dialog box, wires up every element carrying [data-dialog-action], and
  // resolves the promise with whatever value that action's handler returns.
  // Escape always resolves like "cancel" unless overridden by `escValue`.
  function openDialog(boxClass, bodyHTML, {onAction, escValue}={}){
    return new Promise(resolve=>{
      const overlay = ensureDialogOverlay();
      const box = overlay.querySelector('#dialog-modal-box');
      box.className = `modal alert-modal ${boxClass||''}`.trim();
      box.innerHTML = bodyHTML;
      overlay.classList.remove('hidden');

      let done = false;
      function finish(value){
        if(done) return;
        done = true;
        overlay.classList.add('hidden');
        overlay.removeEventListener('click', onOverlayClick);
        document.removeEventListener('keydown', onKeyDown);
        box.removeEventListener('click', onBoxClick);
        resolve(value);
      }
      function onBoxClick(e){
        const actionEl = e.target.closest('[data-dialog-action]');
        if(!actionEl || !box.contains(actionEl)) return;
        const value = onAction ? onAction(actionEl.dataset.dialogAction, box, actionEl) : undefined;
        if(value === 'keep-open') return;
        if(value !== undefined) finish(value);
        else if(actionEl.dataset.dialogAction === 'cancel') finish(null);
      }
      function onOverlayClick(e){ if(e.target===overlay) finish(escValue !== undefined ? escValue : null); }
      function onKeyDown(e){
        if(e.key==='Escape') finish(escValue !== undefined ? escValue : null);
        if(e.key==='Enter'){
          const primary = box.querySelector('[data-dialog-default]');
          if(primary){ e.preventDefault(); primary.click(); }
        }
      }
      box.addEventListener('click', onBoxClick);
      overlay.addEventListener('click', onOverlayClick);
      document.addEventListener('keydown', onKeyDown);
      const autofocus = box.querySelector('[data-dialog-focus]') || box.querySelector('[data-dialog-default]');
      setTimeout(()=>{ if(autofocus){ autofocus.focus(); if(autofocus.select) autofocus.select(); } }, 30);
    });
  }

  // Drop-in replacement for window.alert(message) — resolves once dismissed.
  function showAlert(message, opts={}){
    const tone = opts.tone || 'info';
    const html = `
      <div class="alert-modal-icon icon-${tone}">${DIALOG_ICONS[tone] || DIALOG_ICONS.info}</div>
      ${opts.title ? `<h2>${esc(opts.title)}</h2>` : ''}
      <p>${esc(message).replace(/\n/g,'<br>')}</p>
      <button type="button" class="btn btn-primary btn-block" data-dialog-action="ok" data-dialog-default>${esc(opts.okText || 'OK')}</button>
    `;
    return openDialog('', html, { onAction: action => action==='ok' ? true : undefined });
  }

  // Drop-in replacement for window.confirm(message) — resolves true/false.
  function showConfirm(message, opts={}){
    const tone = opts.tone || 'danger';
    const html = `
      <div class="alert-modal-icon icon-${tone}">${DIALOG_ICONS[tone] || DIALOG_ICONS.danger}</div>
      ${opts.title ? `<h2>${esc(opts.title)}</h2>` : ''}
      <p>${esc(message).replace(/\n/g,'<br>')}</p>
      <div class="dialog-btn-row">
        <button type="button" class="btn btn-secondary" data-dialog-action="cancel">${esc(opts.cancelText || 'Cancel')}</button>
        <button type="button" class="btn ${tone==='danger' ? 'btn-danger' : 'btn-primary'}" data-dialog-action="confirm" data-dialog-default>${esc(opts.confirmText || 'Confirm')}</button>
      </div>
    `;
    return openDialog('', html, {
      onAction: action => action==='confirm' ? true : (action==='cancel' ? false : undefined),
      escValue: false
    });
  }

  // Drop-in replacement for window.prompt(message, defaultValue) — resolves
  // the entered string, or null if cancelled/dismissed (same contract as
  // the native prompt so call sites barely have to change).
  function showPrompt(message, opts={}){
    const html = `
      <div class="alert-modal-icon icon-edit">${DIALOG_ICONS.edit}</div>
      ${opts.title ? `<h2>${esc(opts.title)}</h2>` : ''}
      <p>${esc(message)}</p>
      <input type="${opts.type || 'text'}" class="dialog-prompt-input" data-dialog-focus placeholder="${esc(opts.placeholder || '')}" value="${esc(opts.defaultValue || '')}" />
      <div class="dialog-prompt-error"${opts.errorText ? ' style="display:block"' : ''}>${esc(opts.errorText || '')}</div>
      <div class="dialog-btn-row">
        <button type="button" class="btn btn-secondary" data-dialog-action="cancel">${esc(opts.cancelText || 'Cancel')}</button>
        <button type="button" class="btn btn-primary" data-dialog-action="confirm" data-dialog-default>${esc(opts.confirmText || 'OK')}</button>
      </div>
    `;
    return openDialog('prompt-modal', html, {
      onAction: (action, box) => {
        if(action==='cancel') return null;
        if(action==='confirm'){
          const val = box.querySelector('.dialog-prompt-input').value;
          if(opts.required && !val.trim()){
            const err = box.querySelector('.dialog-prompt-error');
            err.textContent = opts.errorText || 'This field is required.';
            err.classList.add('show');
            return 'keep-open';
          }
          return val;
        }
        return undefined;
      },
      escValue: null
    });
  }

  // Themed replacement for the old `alert("Tasks for X:\n...")` on the
  // calendar — shows the matching tasks as a clickable list instead of a
  // wall of plain text. Resolves the clicked task's id, or null.
  function showTaskPicker(dateLabel, tasks){
    const html = `
      <div class="alert-modal-icon icon-info">${DIALOG_ICONS.info}</div>
      <h2>Tasks for ${esc(dateLabel)}</h2>
      <div class="dialog-task-list">
        ${tasks.map(t=>`
          <button type="button" class="dialog-task-item" data-dialog-action="pick" data-task-id="${t.id}">
            <span class="status-badge ${STATUS_CLASS[t.status]}">${esc(t.status)}</span>
            <span>${esc(t.title)}</span>
          </button>
        `).join('')}
      </div>
      <button type="button" class="btn btn-secondary btn-block" data-dialog-action="cancel">Close</button>
    `;
    return openDialog('task-picker-modal', html, {
      onAction: (action, box, el) => action==='cancel' ? null : (action==='pick' ? el.dataset.taskId : undefined)
    });
  }

  /* ==========================================================================
     Theme toggle
     (root/savedTheme + the initial setTheme() call now live at the very top of
     the file so the right theme is applied before anything renders — see there)
     ========================================================================== */
  function setTheme(theme){
    root.setAttribute('data-theme', theme);
    localStorage.setItem('theme', theme); // persist so it survives reloads
    document.querySelectorAll('.theme-label').forEach(l=> l.textContent = theme==='dark' ? 'Dark mode' : 'Light mode');
  }
  document.querySelectorAll('#theme-toggle, #theme-toggle-2').forEach(btn=>{
    btn.addEventListener('click', ()=>{
      const next = root.getAttribute('data-theme')==='dark' ? 'light' : 'dark';
      setTheme(next);
    });
  });

  /* ==========================================================================
     Auth screen
     ========================================================================== */
  document.querySelectorAll('[data-goto]').forEach(a=>{
    a.addEventListener('click', e=>{
      e.preventDefault();
      const target = a.dataset.goto;
      if(target==='signup-hint'){ toast("This is a front-end demo — sign-in is simulated."); return; }
      document.querySelectorAll('.auth-form').forEach(f=>f.classList.remove('active'));
      document.getElementById('form-'+target)?.classList.add('active');
    });
  });
  

  document.getElementById('form-login').addEventListener('submit', async e=>{
    e.preventDefault();
    const username = document.getElementById('login-username-input').value.trim();
    const password = document.getElementById('login-password-input').value;
    const errorBox = document.getElementById('login-error');
    const submitBtn = document.getElementById('login-submit-btn');

    errorBox.classList.add('hidden');
    errorBox.textContent = '';
    submitBtn.disabled = true;
    submitBtn.textContent = 'Signing in…';

    let result;
    try {
      result = await apiRequest('/login.php', {
        method: 'POST',
        body: JSON.stringify({ username, password }),
      });
      applyIdentity(result.user);
      await loadTeamFromAPI();
      await loadHierarchy();
      await Promise.all([
        loadProjectsFromAPI(),
        loadTasksFromAPI(),
        loadNotificationsFromAPI(),
        loadActivityFromAPI().then(rows=> ACTIVITY_LOG.push(...rows)),
      ]);
      // loadHierarchy() renders the hierarchy tree (with its per-folder/
      // per-list task counts) as soon as it resolves — which is BEFORE the
      // Promise.all above has populated PROJECTS/TASKS. Every count came out
      // as 0 because it was computed against still-empty arrays and the
      // tree was never redrawn afterwards. Re-render now that the real
      // data is in.
      renderHierarchyTree();
      startNotificationsPolling();
    } catch(err){
      errorBox.textContent = err.message || 'Login failed. Check your username and password.';
      errorBox.classList.remove('hidden');
      submitBtn.disabled = false;
      submitBtn.textContent = 'Sign in';
      return;
    }

    localStorage.setItem('handleLogin', 'true');



  
    

    document.getElementById('auth-screen').classList.add('hidden');
    document.getElementById('app-shell').classList.remove('hidden');
    submitBtn.disabled = false;
    submitBtn.textContent = 'Sign in';

    try {
      initApp();
      toast(`Welcome back, ${result.user.name}!`);
    } catch(err){
      console.error('initApp() crashed while rendering the dashboard:', err);
      toast('Something broke while loading the dashboard — check the console for details.');
    }
  });
  document.getElementById('form-forgot').addEventListener('submit', e=>{
    e.preventDefault();
    toast('Reset link sent — check your inbox.');
    document.querySelectorAll('.auth-form').forEach(f=>f.classList.remove('active'));
    document.getElementById('form-login').classList.add('active');
  });

  // Wipes every piece of in-memory app state tied to the previous session.
  // Without this, logging out and back in as someone else in the same tab
  // would leave their predecessor's projects/tasks/notifications/activity
  // sitting around and get shown under the new identity.
  function resetClientState(){
    PROJECTS.length = 0;
    WORKSPACES = [];
    HIERARCHY = {spaces:[], folders:[], lists:[]};
    CURRENT_WORKSPACE_ID = null;
    CURRENT_SPACE_ID = null;
    CURRENT_FOLDER_ID = null;
    CURRENT_LIST_ID = null;
    TASKS = [];
    NOTIFICATIONS = [];
    notificationsFirstLoadDone = false;
    ACTIVITY_LOG.length = 0;
    if(typeof stopChatPolling==='function') stopChatPolling();
    PEOPLE.length = 1;
    Object.assign(PEOPLE[0], {
      name: 'You', role: 'Team member', dept: 'Unassigned', avatar: '', active: true,
      backendId: undefined, username: undefined,
    });
    activeProjectId = null;
    initialized = false;
    Object.values(charts).forEach(c => c?.destroy());
    charts = {};
    document.getElementById('global-search').value = '';
    document.getElementById('search-results')?.classList.add('hidden');
    applyAdminVisibility(false);
  }

  document.getElementById('logout-btn').addEventListener('click', async ()=>{
    if(notificationsPollTimer){ clearInterval(notificationsPollTimer); notificationsPollTimer = null; }
    try {
      await apiRequest('/login.php', { method: 'DELETE' });
    } catch(err) {
      // even if the request fails, still take the user back to the login screen
      console.error('Logout request failed:', err);
    }
    resetClientState();
    document.getElementById('app-shell').classList.add('hidden');
    document.getElementById('auth-screen').classList.remove('hidden');

    document.getElementById('form-login').reset();
    toast('Signed out.');
  });

  /* ---------------- Identity helpers (used by the login form) ----------------
     'u1' stays as the internal key the rest of the app already uses to mean
     "the logged-in user" — we just overwrite its fields with the real row
     that login.php returned. The real database UUID is kept in me.backendId
     so other API calls (creating tasks, comments, etc.) can reference it. */
  function applyIdentity(user){
    const me = byId('u1');
    me.backendId = user.id;
    me.name = user.name;
    me.username = user.username;
    me.role = user.role || 'Member';
    me.dept = user.department || 'Unassigned';
    me.avatar = user.avatar_url || '';
    renderMyAvatars();
    fillSettingsForm();
    document.querySelectorAll('.js-user-name').forEach(el=> el.textContent = me.name);
    applyAdminVisibility(me.role === 'Admin');
  }

  // The Admin Panel nav item is hidden by default in CSS (.admin-only-nav).
  // This is the single place that reveals it, and only for role === 'Admin'.
  let isAdminUser = false;
  function applyAdminVisibility(isAdmin){
    isAdminUser = isAdmin;
    document.querySelectorAll('.admin-only-nav').forEach(el=> el.classList.toggle('is-visible', isAdmin));
    if(!isAdmin && document.getElementById('page-admin').classList.contains('active')){
      goToPage('dashboard');
    }
  }

  /* Pulls the real user list from people.php and merges it into PEOPLE,
     skipping whoever is already logged in (that's 'u1'). */
  async function loadTeamFromAPI(){
    try {
      const rows = await apiRequest('/people.php', { method: 'GET' });
      const me = byId('u1');
      rows
        .filter(r => r.id !== me.backendId)
        .forEach(r=>{
          PEOPLE.push({
            id: r.id,
            name: r.name,
            role: r.role || 'Member',
            dept: r.department || 'Unassigned',
            avatar: r.avatar_url || '',
            username: r.username,
            active: r.is_active !== false,
          });
        });
    } catch(err){
      console.error('Failed to load team members:', err);
      toast('Could not load team members from the server.');
    }
  }

  /* ---------------- API <-> local data mapping helpers ----------------
     The rest of the app refers to "me" as 'u1' internally. Teammates loaded
     from the API use their real database UUID directly as their id. These
     two helpers translate between the two worlds whenever we talk to the API. */
  function localId(uuid){
    const me = byId('u1');
    return (me.backendId && uuid === me.backendId) ? 'u1' : uuid;
  }
  function apiId(id){
    return id === 'u1' ? byId('u1').backendId : id;
  }

  function dbProjectToFrontend(row){
    const memberIds = (row.member_ids || []).map(localId);
    const ownerId = row.owner_id ? localId(row.owner_id) : null;
    const members = ownerId ? [...new Set([ownerId, ...memberIds])] : memberIds;
    return {
      id: row.id,
      emoji: '📁',
      name: row.name,
      desc: row.description || 'No description yet.',
      status: row.status,
      priority: row.priority,
      start: row.start_date || todayISO(),
      due: row.due_date || isoPlusMonths(1),
      members,
      progress: row.progress ?? 0,
      workspaceId: row.workspace_id || null,
      spaceId: row.space_id || null,
      folderId: row.folder_id || null,
    };
  }

  function dbTaskToFrontend(row){
    const assignees = (row.assignee_ids || []).map(localId);
    return {
      id: row.id,
      project: row.project_id,
      listId: row.list_id || null,
      parentTaskId: row.parent_task_id || null,
      title: row.title,
      status: row.status,
      priority: row.priority,
      assignees,
      // Falls back to the creation date (like `due` falls back to +14 days
      // below) instead of staying null. Without this, any task created
      // without an explicit start date was silently dropped from the Gantt
      // chart, since renderGantt() only plots tasks that have BOTH a
      // start_date and a due date — and due is never null, so start_date
      // being null was the only thing keeping tasks off the chart.
      start_date: row.start_date || (row.created_at ? row.created_at.slice(0,10) : todayISO()),
      due: row.due_date || isoPlusDays(14),
      createdAt: row.created_at,
      updatedAt: row.updated_at,
      actual_time_minutes: row.actual_time_minutes || 0,
      labels: [], checklist: [], comments: [], attachments: [],
      watchers: assignees,
    };
  }

  async function loadProjectsFromAPI(){
    try {
      const rows = await apiRequest('/projects.php' + (CURRENT_WORKSPACE_ID ? `?workspace_id=${encodeURIComponent(CURRENT_WORKSPACE_ID)}` : ''), { method: 'GET' });
      PROJECTS.length = 0;
      rows.forEach(r => PROJECTS.push(dbProjectToFrontend(r)));
    } catch(err){
      console.error('Failed to load projects:', err);
      toast('Could not load projects from the server.');
    }
  }

  async function loadTasksFromAPI(){
    try {
      const rows = await apiRequest('/tasks.php', { method: 'GET' });
      TASKS = rows.map(dbTaskToFrontend);
    } catch(err){
      console.error('Failed to load tasks:', err);
      toast('Could not load tasks from the server.');
    }
  }

  function timeAgo(isoString){
    const then = new Date(isoString).getTime();
    if(Number.isNaN(then)) return '';
    const seconds = Math.max(0, Math.floor((Date.now()-then)/1000));
    if(seconds < 60) return 'Just now';
    const minutes = Math.floor(seconds/60);
    if(minutes < 60) return `${minutes}m ago`;
    const hours = Math.floor(minutes/60);
    if(hours < 24) return `${hours}h ago`;
    const days = Math.floor(hours/24);
    if(days < 7) return `${days}d ago`;
    return new Date(isoString).toLocaleDateString('en', {month:'short', day:'numeric'});
  }

  // Pulls notifications addressed to the logged-in user from the server (e.g. "user2 was
  // assigned a task by user1") and merges any we haven't already shown into NOTIFICATIONS.
  let notificationsPollTimer = null;
  let notificationsFirstLoadDone = false;
  async function loadActivityFromAPI(){
    try {
      const rows = await apiRequest('/activity.php', { method: 'GET' });
      return rows.map(r=>({
        actor: localId(r.user_id),
        action: r.action_text,
        time: timeAgo(r.created_at),
        project: r.project_id,
        task: r.task_id,
      }));
    } catch(err){
      console.error('Failed to load activity log:', err);
      return [];
    }
  }
  async function loadNotificationsFromAPI(){
    try {
      const rows = await apiRequest('/notifications.php', { method: 'GET' });
      const seenIds = new Set(NOTIFICATIONS.map(n=>n.id));
      const fresh = rows.filter(r=>!seenIds.has(r.id)).map(r=>({
        id: r.id,
        user: 'u1',
        type: r.type,
        text: r.content,
        time: timeAgo(r.created_at),
        color: NOTIF_COLOR[r.type] || '#3E7CB1',
        unread: !r.is_read,
        remote: true,
      }));
      if(fresh.length){
        NOTIFICATIONS = [...fresh, ...NOTIFICATIONS];
        renderNotifications({ newIds: new Set(fresh.map(f=>f.id)) });
        // Only pop toasts once we're past the very first load after login —
        // otherwise every notification already sitting there from before
        // this session would all toast at once.
        if(notificationsFirstLoadDone){
          fresh.forEach(n => toast(n.text, { color: n.color }));
        }
      }
      notificationsFirstLoadDone = true;
    } catch(err){
      console.error('Failed to load notifications:', err);
      if(err.message === 'Not logged in' && notificationsPollTimer){
        clearInterval(notificationsPollTimer);
        notificationsPollTimer = null;
      }
    }
  }
  function startNotificationsPolling(){
    if(notificationsPollTimer) clearInterval(notificationsPollTimer);
    notificationsPollTimer = setInterval(loadNotificationsFromAPI, 5000);
  }

  /* ==========================================================================
     Sidebar / routing
     ========================================================================== */
  document.getElementById('sidebar-toggle').addEventListener('click', ()=>{
    const sidebar = document.getElementById('sidebar');
    sidebar.classList.toggle('collapsed');
    const collapsed = sidebar.classList.contains('collapsed');
    document.getElementById('sidebar-toggle').title = collapsed ? 'Expand sidebar' : 'Collapse sidebar';
  });
  function setMobileNavOpen(open){
    document.getElementById('sidebar').classList.toggle('mobile-open', open);
    document.getElementById('sidebar-backdrop').classList.toggle('visible', open);
  }
  document.getElementById('mobile-nav-btn').addEventListener('click', ()=>{
    setMobileNavOpen(!document.getElementById('sidebar').classList.contains('mobile-open'));
  });
  document.getElementById('sidebar-backdrop').addEventListener('click', ()=> setMobileNavOpen(false));
  document.addEventListener('keydown', e=>{
    if(e.key === 'Escape') setMobileNavOpen(false);
  });

  function goToPage(page){
    if(page==='admin' && !isAdminUser){
      toast('The admin panel is only available to admin accounts.');
      page = 'dashboard';
    }
    if(page!=='project-detail' && typeof stopChatPolling==='function') stopChatPolling();
    document.querySelectorAll('.nav-item').forEach(n=> n.classList.toggle('active', n.dataset.page===page));
    document.querySelectorAll('.page').forEach(p=> p.classList.remove('active'));
    const target = document.getElementById('page-'+page);
    if(target) target.classList.add('active');
    setMobileNavOpen(false);
    document.getElementById('content').scrollTo({top:0, behavior:'smooth'});
    // Charts created while their page was hidden (display:none) measure a
    // zero-width canvas and never lay out correctly — force every live
    // Chart.js instance to re-measure now that its container is visible.
    if(typeof Chart !== 'undefined'){
      requestAnimationFrame(()=> Object.values(charts).forEach(c=> c?.resize && c.resize()));
    }
  }
  document.querySelectorAll('.nav-item[data-page]').forEach(item=>{
    item.addEventListener('click', e=>{ e.preventDefault(); goToPage(item.dataset.page); });
  });
  document.querySelectorAll('[data-page-link]').forEach(el=>{
    el.addEventListener('click', ()=> goToPage(el.dataset.pageLink));
  });

  /* ==========================================================================
     Modal helpers
     ========================================================================== */
  function openModal(id){ document.getElementById(id).classList.remove('hidden'); }
  function closeModal(id){
    document.getElementById(id).classList.add('hidden');
    if(id === 'task-modal-overlay'){ stopTaskChatPolling(); stopTimerTick(); }
  }
  document.querySelectorAll('[data-close-modal]').forEach(btn=>{
    btn.addEventListener('click', ()=>{
      const overlay = btn.closest('.modal-overlay');
      overlay.classList.add('hidden');
      if(overlay.id === 'task-modal-overlay'){ stopTaskChatPolling(); stopTimerTick(); }
    });
  });
  document.querySelectorAll('.modal-overlay').forEach(ov=>{
    ov.addEventListener('click', e=>{
      if(e.target===ov){
        ov.classList.add('hidden');
        if(ov.id === 'task-modal-overlay'){ stopTaskChatPolling(); stopTimerTick(); }
      }
    });
  });

  /* ==========================================================================
     App init — build everything once logged in
     ========================================================================== */
  let charts = {};
  let initialized = false;

  function initApp(){
    if(initialized){ return; }
    initialized = true;
    const steps = [
      ['renderMyAvatars', renderMyAvatars],
      ['fillSettingsForm', fillSettingsForm],
      ['renderDashboard', renderDashboard],
      ['renderProjectsGrid', ()=> renderProjectsGrid('all')],
      ['renderTaskTable', ()=> renderTaskTable('all', document.getElementById('task-table'))],
      ['renderReports', renderReports],
      ['renderNotifications', renderNotifications],
      ['renderAdmin', renderAdmin],
      ['populateTaskFormSelects', populateTaskFormSelects],
    ];
    for(const [stepName, fn] of steps){
      try {
        fn();
      } catch(err){
        console.error(`initApp: "${stepName}" failed, continuing with the rest:`, err);
      }
    }
  }

  /* ==========================================================================
     Dashboard
     ========================================================================== */
  // Inline icon glyphs for the Cognify-style stat cards / legends below —
  // kept local to this section since they're only ever injected via
  // innerHTML (the one-time i[data-icon] swap near the top of the file
  // never sees dynamically-rendered markup).
  const ICON_CHECK_CIRCLE = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M8.5 12.5l2.4 2.4L16 9.8"/></svg>';
  const ICON_CLIPBOARD = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="4" width="14" height="17" rx="3"/><path d="M9 9.5h6M9 13h6M9 16.5h3.5"/></svg>';
  const ICON_USERS = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="8.5" cy="8" r="3"/><path d="M2.5 20c0-3.4 2.8-5.8 6-5.8"/><circle cx="16.5" cy="9.3" r="2.4"/><path d="M14 20c.3-2.6 2.2-4.6 4.6-5"/></svg>';
  const ICON_ARROW_UP = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M12 19V5M6 11l6-6 6 6"/></svg>';
  const ICON_ARROW_DOWN = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M12 5v14M6 13l6 6 6-6"/></svg>';
  const ICON_DOT = '<svg viewBox="0 0 24 24" fill="currentColor"><circle cx="12" cy="12" r="6"/></svg>';
  const ICON_BAR_CHART = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20V10M18 20V4M6 20v-6"/></svg>';

  function cogStatCardHTML(s){
    const deltaHTML = s.deltaPct==null ? '' : `<span class="cog-stat-delta ${s.up?'up':'down'}">${s.up?ICON_ARROW_UP:ICON_ARROW_DOWN}${s.deltaPct}%</span>`;
    const arrowHTML = s.link ? `<a href="#" class="cog-stat-arrow" data-page-link="${s.link}" title="View ${esc(s.label)}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 17L17 7M7 7h10v10"/></svg></a>` : '';
    const footHTML = s.variant==='team'
      ? `<div class="cog-stat-foot">
          <span class="cog-stat-foot-note">${esc(s.footNote)}</span>
          <div class="cog-stat-team">
            <div class="avatar-group">${(s.avatars||[]).slice(0,3).map(p=>avatarHTML(p,'avatar-xs')).join('')}</div>
            <a href="#" class="cog-stat-add" data-page-link="${s.link||''}" title="Manage team">+</a>
          </div>
        </div>`
      : `<div class="cog-stat-foot">
          <span class="cog-stat-foot-note">↻ ${esc(s.footNote)}</span>
          <span class="chip cog-stat-chip">${esc(s.chip)}</span>
        </div>`;
    return `<div class="cog-stat-card">
      <div class="cog-stat-top">
        <div class="cog-stat-icon" style="background:${s.color}22;color:${s.color}">${s.icon}</div>
        <div class="cog-stat-label">${esc(s.label)}</div>
        ${arrowHTML}
      </div>
      <div class="cog-stat-value">${s.value}${deltaHTML}</div>
      ${footHTML}
    </div>`;
  }

  // Dashboard-only categorical palette. This is separate from the site's
  // navy brand tokens (--primary/--accent) on purpose: these three widgets
  // color-code by *category* (active/tasks/team, or priority, or status),
  // which reads far more clearly with three distinct hues than with a single
  // brand color at different tints — the reference layout does the same.
  const DASH_GREEN = '#22C55E';
  const DASH_BLUE  = '#3B82F6';
  const DASH_PINK  = '#EC4899';

  function renderDashboard(){
    // Sections below are each isolated in try/catch (matching the chart
    // blocks further down) so a bad value in one stat/list can't blank out
    // everything else on the page the way the missing ICON_BAR_CHART did.
    try {
      const activeProjectsCount = PROJECTS.filter(p=>p.status==='Active').length;
      const activeShare = PROJECTS.length ? Math.round(activeProjectsCount/PROJECTS.length*100) : 0;
      const completedTasksCount = TASKS.filter(t=>t.status==='Completed').length;
      const completedShare = TASKS.length ? Math.round(completedTasksCount/TASKS.length*100) : 0;

      // Workload statistics
      const userWorkload = {};
      TASKS.forEach(task => {
        (task.assignees || []).forEach(userId => {
          if(!userWorkload[userId]){
            userWorkload[userId] = { total: 0, completed: 0, overdue: 0, actualMinutes: 0 };
          }
          userWorkload[userId].total++;
          if(task.status === 'Completed') userWorkload[userId].completed++;
          if(task.status !== 'Completed' && task.due && task.due < todayISO()) userWorkload[userId].overdue++;
          userWorkload[userId].actualMinutes += (task.actual_time_minutes || 0);
        });
      });

      const totalUsers = Object.keys(userWorkload).length;
      const totalLoggedMinutes = Object.values(userWorkload).reduce((sum, u) => sum + u.actualMinutes, 0);

      document.getElementById('stat-grid').innerHTML = [
        cogStatCardHTML({icon:ICON_CHECK_CIRCLE, color:DASH_GREEN, label:'Active Projects', value:activeProjectsCount,
          deltaPct:activeShare, up:activeShare>=50, footNote:'Dynamic of changes', chip:'Monthly', link:'projects'}),
        cogStatCardHTML({icon:ICON_CLIPBOARD, color:DASH_BLUE, label:'Total Tasks', value:TASKS.length,
          deltaPct:completedShare, up:completedShare>=50, footNote:'Dynamic of changes', chip:'Monthly', link:'tasks'}),
        cogStatCardHTML({icon:ICON_USERS, color:DASH_PINK, label:'Team Members', value:PEOPLE.length,
          variant:'team', footNote:'Manage Customers', avatars:PEOPLE.slice(0,3), link:'admin'}),
        cogStatCardHTML({icon:ICON_USERS, color:DASH_BLUE, label:'Active Users', value:totalUsers,
          footNote:'Users with tasks', link:'workload'}),
        cogStatCardHTML({icon:ICON_BAR_CHART, color:DASH_PINK, label:'Logged Hours', value:Math.floor(totalLoggedMinutes/60),
          footNote:'Total time tracked', link:'workload'}),
      ].join('');
      wireStatLinks('stat-grid');
    } catch(err){
      console.error('renderDashboard: stat cards failed:', err);
    }

    // deadlines
    try {
      const upcoming = [...TASKS].filter(t=>t.status!=='Completed' && t.due).sort((a,b)=> new Date(a.due)-new Date(b.due)).slice(0,5);
      document.getElementById('deadline-list').innerHTML = upcoming.map(t=>{
        const d = new Date(t.due);
        const isOverdue = d < new Date();
        return `<div class="deadline-item ${isOverdue ? 'deadline-overdue' : ''}">
          <div class="deadline-date"><small>${d.toLocaleString('en',{month:'short'})}</small>${d.getDate()}</div>
          <div class="deadline-meta"><strong>${esc(t.title)}</strong><span>${esc(projectName(t.project))}${t.assignees[0] ? ` · ${esc(byId(t.assignees[0])?.name || 'Unknown')}` : ''}</span></div>
        </div>`;
      }).join('') || emptyRow('Nothing upcoming');
    } catch(err){
      console.error('renderDashboard: deadlines list failed:', err);
    }

    // activity
    try {
      document.getElementById('dash-activity').innerHTML = activityHTML(ACTIVITY_LOG.slice(0,5)) || emptyRow('No recent activity.');
    } catch(err){
      console.error('renderDashboard: activity feed failed:', err);
    }

    // project progress
    try {
      const activeProjects = PROJECTS.filter(p=>p.status==='Active'||p.status==='Planning');
      document.getElementById('progress-list').innerHTML = activeProjects.length ? activeProjects.map(progressItemHTML).join('') : emptyRow('No active projects yet.');
    } catch(err){
      console.error('renderDashboard: project progress list failed:', err);
    }

    // charts
    if(typeof Chart === 'undefined'){
      console.error('Chart.js failed to load — check that vendor/chart.umd.js exists and loaded before script.js.');
      const missingMsg = emptyRow('Charts unavailable — Chart.js failed to load.');
      document.getElementById('chart-completion').closest('.panel').querySelector('.panel-head').insertAdjacentHTML('afterend', missingMsg);
      document.getElementById('chart-status').closest('.panel').querySelector('.panel-head').insertAdjacentHTML('afterend', missingMsg);
      document.getElementById('chart-task-progress').closest('.panel').querySelector('.panel-head').insertAdjacentHTML('afterend', missingMsg);
      return;
    }
    const textMuted = getComputedStyle(root).getPropertyValue('--text-muted').trim();

    // Each chart block below is wrapped in its own try/catch. Previously an
    // error thrown while building the first chart (e.g. a canvas resolving
    // to null, or a bad option) would abort the rest of renderDashboard,
    // silently leaving every chart after it un-rendered even though nothing
    // was logged beyond the one uncaught exception. Isolating them means one
    // broken chart can't blank out the other two, and each failure logs
    // clearly to the console so it's obvious which chart and why.

    // ---- Productivity Trend (line) ----
    try {
      const ctx1 = document.getElementById('chart-completion');
      charts.completion?.destroy();
      const weekBuckets = buildWeekBuckets(8);
      const weekLabels = weekBuckets.map(w=>w.label);
      const createdSeries = weekBuckets.map(w=> TASKS.filter(t=> inWeek(t.createdAt, w)).length);
      const completedSeries = weekBuckets.map(w=> TASKS.filter(t=> t.status==='Completed' && inWeek(t.updatedAt, w)).length);
      charts.completion = new Chart(ctx1, {
        type:'line',
        data:{
          labels:weekLabels,
          datasets:[
            {label:'Completed', data:completedSeries, borderColor:DASH_BLUE, backgroundColor:'rgba(59,130,246,.15)', fill:true, tension:.4, pointRadius:0},
            {label:'Created', data:createdSeries, borderColor:DASH_PINK, backgroundColor:'rgba(236,72,153,.1)', fill:true, tension:.4, pointRadius:0},
          ]
        },
        options: chartBaseOptions(false)
      });
      const completedTotal = completedSeries.reduce((a,b)=>a+b,0);
      const createdTotal = createdSeries.reduce((a,b)=>a+b,0);
      document.getElementById('pt-legend').innerHTML = `
        <span class="pt-chip pt-chip-dark"><span class="pt-chip-dot"></span>Completed</span>
        <span class="pt-chip pt-chip-light"><span class="pt-chip-dot"></span>Created</span>`;
      const footCompletedEl = document.getElementById('foot-completed-total');
      const footCreatedEl = document.getElementById('foot-created-total');
      if(footCompletedEl) footCompletedEl.textContent = completedTotal;
      if(footCreatedEl) footCreatedEl.textContent = createdTotal;
    } catch(err){
      console.error('renderDashboard: Productivity Trend chart failed:', err);
    }

    // ---- Project Status (donut + Completed/In progress/Upcoming rows) ----
    try {
      const psBuckets = [
        {label:'Completed', statuses:['Completed'], color:DASH_GREEN},
        {label:'In progress', statuses:['In Progress'], color:DASH_PINK},
        {label:'Upcoming', statuses:['To Do','In Review','Blocked'], color:DASH_BLUE},
      ];
      const psCounts = psBuckets.map(b=> TASKS.filter(t=>b.statuses.includes(t.status)).length);
      const ctx2 = document.getElementById('chart-status');
      charts.status?.destroy();
      charts.status = new Chart(ctx2, { type:'doughnut', data:{ labels:psBuckets.map(b=>b.label), datasets:[{data:psCounts, backgroundColor:psBuckets.map(b=>b.color), borderWidth:0}] },
        options:{ responsive:true, maintainAspectRatio:false, plugins:{legend:{display:false}}, cutout:'72%' } });
      const statusDonutTotalEl = document.getElementById('status-donut-total');
      if(statusDonutTotalEl) statusDonutTotalEl.textContent = PROJECTS.length;
      document.getElementById('project-status-rows').innerHTML = psBuckets.map((b,i)=>{
        const count = psCounts[i];
        const pct = TASKS.length ? Math.round(count/TASKS.length*100) : 0;
        return `<div class="ps-row">
          <div class="ps-row-head"><span><span class="ps-row-dot" style="background:${b.color}"></span>${b.label}</span><span>${count}/${TASKS.length}</span></div>
          <div class="ps-row-bar"><div class="ps-row-bar-fill" style="width:${pct}%;background:${b.color}"></div></div>
        </div>`;
      }).join('') || emptyRow('No tasks yet.');
    } catch(err){
      console.error('renderDashboard: Project Status chart failed:', err);
    }

    // ---- Task Progress (bar chart grouped by priority) ----
    try {
      const tpBuckets = [
        {label:'High Priority', priorities:['High','Critical'], color:DASH_PINK},
        {label:'Medium Priority', priorities:['Medium'], color:DASH_BLUE},
        {label:'Low Priority', priorities:['Low'], color:DASH_GREEN},
      ];
      const tpData = tpBuckets.map(b=>{
        const list = TASKS.filter(t=> b.priorities.includes(t.priority));
        const done = list.filter(t=>t.status==='Completed').length;
        return {...b, count:list.length, pct: list.length ? Math.round(done/list.length*100) : 0};
      });
      document.getElementById('task-progress-legend').innerHTML = tpData.map(b=>
        `<div class="tp-legend-item"><span class="tp-legend-dot" style="background:${b.color}22;color:${b.color}">${ICON_DOT}</span>${b.label.replace(' Priority','')}<strong>&nbsp;${b.pct}%</strong></div>`
      ).join('');
      const overallDone = TASKS.filter(t=>t.status==='Completed').length;
      const overallPct = TASKS.length ? Math.round(overallDone/TASKS.length*100) : 0;
      document.getElementById('task-progress-avg').textContent = overallPct+'%';
      charts.taskProgress?.destroy();
      const ctx3 = document.getElementById('chart-task-progress');
      charts.taskProgress = new Chart(ctx3, {
        type:'bar',
        data:{
          labels: tpData.map(b=>b.label.replace(' Priority','')),
          datasets:[{ data: tpData.map(b=>b.count), backgroundColor: tpData.map(b=>b.color), borderRadius:10, maxBarThickness:70 }]
        },
        options:{
          responsive:true,
          maintainAspectRatio:false,
          plugins:{ legend:{display:false} },
          scales:{
            x:{ grid:{display:false}, ticks:{color:textMuted, font:{size:11}} },
            y:{ display:false, grid:{display:false}, beginAtZero:true }
          }
        }
      });
    } catch(err){
      console.error('renderDashboard: Task Progress chart failed:', err);
    }
  }

  function countOverdue(){
    const today = todayISO();
    return TASKS.filter(t=> t.status!=='Completed' && t.due < today).length;
  }
  // Builds n consecutive 7-day windows ending today (oldest first), so the
  // dashboard chart can show real weekly created/completed counts instead of
  // a hardcoded flat line.
  function buildWeekBuckets(n){
    const buckets = [];
    const end = new Date(); end.setHours(23,59,59,999);
    for(let i=n-1;i>=0;i--){
      const bucketEnd = new Date(end); bucketEnd.setDate(end.getDate() - i*7);
      const bucketStart = new Date(bucketEnd); bucketStart.setDate(bucketEnd.getDate()-6); bucketStart.setHours(0,0,0,0);
      buckets.push({start:bucketStart, end:bucketEnd, label:`${bucketStart.getMonth()+1}/${bucketStart.getDate()}`});
    }
    return buckets;
  }
  function inWeek(dateStr, bucket){
    if(!dateStr) return false;
    const d = new Date(dateStr);
    return d >= bucket.start && d <= bucket.end;
  }
  function statCardHTML(s){
    return `<div class="stat-card">
      <div class="stat-card-top">
        <div class="stat-icon" style="background:${s.color}">${s.icon}</div>
        <div class="stat-label">${s.label}</div>
        ${s.link ? `<a href="#" class="stat-link" data-page-link="${s.link}" title="View ${esc(s.label)}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 17L17 7M7 7h10v10"/></svg></a>` : ''}
      </div>
      <div class="stat-value">${s.value}<span class="stat-delta ${s.up?'up':'down'}">${s.up?'↑':'!'}</span></div>
      <div class="stat-foot">
        <span class="stat-foot-note">↻ ${esc(s.delta)}</span>
        <span class="chip stat-chip">Live</span>
      </div>
    </div>`;
  }
  // Stat-card "view" arrow buttons are injected via innerHTML after the page's
  // one-time [data-page-link] listener setup has already run, so they need
  // their own delegated wiring each time a stat grid is (re)rendered.
  function wireStatLinks(gridId){
    document.querySelectorAll(`#${gridId} [data-page-link]`).forEach(el=>{
      el.addEventListener('click', e=>{ e.preventDefault(); goToPage(el.dataset.pageLink); });
    });
  }
  // Classifies an activity's action text so both the boxed feed and the
  // audit-log table can show a consistent icon + colour for that kind of
  // event. Order matters — first matching rule wins.
  const ACTIVITY_TONE_RULES = [
    [/deactivated/i,                    {icon:'🚫', tone:'danger'}],
    [/reactivated/i,                    {icon:'✅', tone:'success'}],
    [/deleted|removed/i,                {icon:'🗑️', tone:'danger'}],
    [/completed/i,                      {icon:'✅', tone:'success'}],
    [/created/i,                        {icon:'✨', tone:'success'}],
    [/moved .* from .* to|status/i,     {icon:'🔀', tone:'accent'}],
    [/assigned/i,                       {icon:'👤', tone:'primary'}],
    [/priority/i,                       {icon:'⚡', tone:'warn'}],
    [/commented/i,                      {icon:'💬', tone:'accent'}],
    [/role/i,                           {icon:'🔑', tone:'primary'}],
    [/department|dept/i,                {icon:'🏷️', tone:'primary'}],
    [/duplicated/i,                     {icon:'📄', tone:'primary'}],
  ];
  function activityMeta(action){
    for(const [re, meta] of ACTIVITY_TONE_RULES){
      if(re.test(action)) return meta;
    }
    return {icon:'•', tone:'primary'};
  }

  // Boxed activity cards — used for the dashboard feed and the per-project
  // "Activity" tab, where a short, scannable list of recent events fits.
  function activityHTML(items){
    if(!items.length) return emptyRow('No activity yet.');
    return items.map(a=>{
      const p = byId(a.actor);
      const meta = activityMeta(a.action);
      return `<div class="activity-card activity-tone-${meta.tone}">
        <div class="activity-card-icon">${meta.icon}</div>
        <div class="activity-card-body">
          <div class="activity-card-text"><b>${esc(p?.name || 'Someone')}</b> ${esc(a.action)}</div>
          <span class="activity-time">${esc(a.time)}</span>
        </div>
      </div>`;
    }).join('');
  }

  // Full audit-log table — used in the admin panel, where every event ever
  // logged needs to be scannable at a glance: who, what kind of action, what
  // it touched (project/task, if any), and when.
  // Wraps the audit-log table in a panel with a title + running count, so
  // every place that shows the full log (admin tab, and the live-update
  // path in logActivity) looks identical.
  function auditLogPanelHTML(items){
    return `<div class="panel">
      <div class="panel-head" style="margin-bottom:14px;"><h3>Audit Log</h3><span class="muted small">${items.length} event${items.length===1?'':'s'}</span></div>
      ${activityTableHTML(items)}
    </div>`;
  }

  function activityTableHTML(items){
    if(!items.length) return emptyRow('No activity yet.');
    return `<table class="admin-table audit-table">
      <thead><tr><th>User</th><th>Action</th><th>Related</th><th>Time</th></tr></thead>
      <tbody>${items.map(a=>{
        const p = byId(a.actor);
        const meta = activityMeta(a.action);
        const task = a.task ? TASKS.find(x=>x.id===a.task) : null;
        const proj = a.project ? PROJECTS.find(x=>x.id===a.project) : null;
        const related = task ? `<span class="chip">📋 ${esc(task.title)}</span>`
                       : proj ? `<span class="chip">${esc(proj.emoji || '📁')} ${esc(proj.name)}</span>`
                       : `<span class="audit-related-empty">—</span>`;
        return `<tr>
          <td><div class="admin-user-cell">${avatarHTML(p,'avatar-sm')}<strong>${esc(p?.name || 'Someone')}</strong></div></td>
          <td><span class="audit-tag audit-tone-${meta.tone}">${meta.icon}</span>${esc(a.action)}</td>
          <td>${related}</td>
          <td class="muted small">${esc(a.time)}</td>
        </tr>`;
      }).join('')}</tbody>
    </table>`;
  }
  function progressItemHTML(p){
    const pct = projectProgress(p);
    return `<div class="progress-item">
      <strong>${p.emoji} ${esc(p.name)}</strong>
      <div class="progress-bar"><div class="progress-bar-fill" style="width:${pct}%"></div></div>
      <div class="progress-meta"><span>${p.status}</span><span>${pct}%</span></div>
    </div>`;
  }
  function projectName(id){ return PROJECTS.find(p=>p.id===id)?.name || 'No project'; }
  // BUG FIX: p.progress used to be read straight from the DB's `projects.progress`
  // column, which nothing ever updates — there's no PUT /projects.php endpoint at
  // all, and no code recalculated it as tasks got completed. Every project's
  // progress bar was permanently stuck at whatever it started as (0%). This
  // computes it live from the project's actual tasks instead.
  function projectProgress(p){
    const tasksForProject = TASKS.filter(t=>t.project===p.id);
    if(!tasksForProject.length) return 0;
    const done = tasksForProject.filter(t=>t.status==='Completed').length;
    return Math.round(done/tasksForProject.length*100);
  }
  function emptyRow(msg){ return `<div class="muted small" style="text-align:center;padding:20px 0;">${msg}</div>`; }
  function assigneeTagsHTML(ids){
    if(!ids.length) return '<span class="muted small">Unassigned</span>';
    return `<div class="assignee-tags compact">${ids.map(a=>{
      const u = byId(a);
      if(!u) return ''; // assignee's account was since deleted — skip rather than crash the board/table render
      return `<span class="assignee-tag readonly">${avatarHTML(u,'avatar-xs')}<span>${esc(u.name)}</span></span>`;
    }).join('')}</div>`;
  }
  function chartBaseOptions(showLegend){
    const gridColor = getComputedStyle(root).getPropertyValue('--border').trim();
    const textColor = getComputedStyle(root).getPropertyValue('--text-muted').trim();
    return {
      responsive:true,
      maintainAspectRatio:false,
      plugins:{ legend:{ display:!!showLegend, position:'top', labels:{color:textColor, boxWidth:10, font:{size:11}} } },
      scales:{
        x:{ grid:{color:'transparent'}, ticks:{color:textColor, font:{size:11}} },
        y:{ grid:{color:gridColor}, ticks:{color:textColor, font:{size:11}} }
      }
    };
  }


  /* ==========================================================================
     ClickUp-style hierarchy
     ========================================================================== */
  async function loadHierarchy(preferredWorkspaceId=null){
    try{
      const qs = preferredWorkspaceId ? `?workspace_id=${encodeURIComponent(preferredWorkspaceId)}` : '';
      const data = await apiRequest(`/hierarchy.php${qs}`, {method:'GET'});
      WORKSPACES = data.workspaces || [];
      CURRENT_WORKSPACE_ID = data.workspace_id || WORKSPACES[0]?.id || null;
      HIERARCHY = {
        spaces: data.spaces || [],
        folders: data.folders || [],
        lists: data.lists || []
      };
      renderWorkspaceSwitcher();
      renderHierarchyTree();
      return data;
    }catch(err){
      console.error('Failed to load hierarchy:', err);
      toast(err.message || 'Could not load workspace hierarchy. Run clickup_hierarchy_upgrade.sql first.');
      return null;
    }
  }

  function renderWorkspaceSwitcher(){
    const sel=document.getElementById('workspace-select');
    if(!sel) return;
    sel.innerHTML = WORKSPACES.length
      ? WORKSPACES.map(w=>`<option value="${w.id}" ${w.id===CURRENT_WORKSPACE_ID?'selected':''}>${esc(w.name)}</option>`).join('')
      : '<option value="">No workspace</option>';
  }

  function renderHierarchyTree(){
    const root=document.getElementById('hierarchy-tree');
    if(!root) return;
    if(!CURRENT_WORKSPACE_ID){
      root.innerHTML='<div class="empty-state"><h4>No workspace yet</h4><p>Create a workspace to start organizing work.</p></div>';
      return;
    }
    const spaces=HIERARCHY.spaces||[];
    if(!spaces.length){
      root.innerHTML='<div class="hierarchy-empty">No Spaces yet. Create your first Space.</div>';
      return;
    }
    root.innerHTML=spaces.map(space=>{
      const folders=HIERARCHY.folders.filter(f=>f.space_id===space.id);
      return `<div class="hierarchy-space">
        <div class="hierarchy-node hierarchy-space-node">
          <span class="hierarchy-caret">▾</span><span class="hierarchy-icon">${esc(space.icon||'▦')}</span>
          <strong>${esc(space.name)}</strong>
          <span class="hierarchy-spacer"></span>
          <button class="hierarchy-mini-btn" data-add-folder-space="${space.id}" title="Add project/folder">+</button>
        </div>
        <div class="hierarchy-children">
          ${folders.length ? folders.map(folder=>{
            const lists=HIERARCHY.lists.filter(l=>l.folder_id===folder.id);
            const p=PROJECTS.find(x=>x.id===folder.project_id);
            const taskCount=p ? TASKS.filter(t=>t.project===p.id).length : 0;
            return `<div class="hierarchy-folder">
              <div class="hierarchy-node hierarchy-folder-node" data-open-project="${folder.project_id}">
                <span class="hierarchy-caret">›</span><span class="hierarchy-icon">📁</span>
                <span>${esc(folder.name)}</span><span class="hierarchy-count">${taskCount}</span>
              </div>
              <div class="hierarchy-children hierarchy-list-children">
                ${lists.length ? lists.map(list=>{
                  const count=TASKS.filter(t=>t.listId===list.id && !t.parentTaskId).length;
                  return `<div class="hierarchy-node hierarchy-list-node" data-list-id="${list.id}" data-folder-project="${folder.project_id}">
                    <span class="hierarchy-icon">☷</span><span>${esc(list.name)}</span><span class="hierarchy-count">${count}</span>
                  </div>`;
                }).join('') : '<div class="hierarchy-no-list">No lists yet</div>'}
                <button class="hierarchy-add-list" data-add-list-folder="${folder.id}">+ Add list</button>
              </div>
            </div>`;
          }).join('') : '<div class="hierarchy-no-folder">No projects/folders in this space</div>'}
        </div>
      </div>`;
    }).join('');

    root.querySelectorAll('[data-open-project]').forEach(el=>{
      el.addEventListener('click',()=>openProjectDetail(el.dataset.openProject));
    });
    root.querySelectorAll('[data-add-folder-space]').forEach(el=>{
      el.addEventListener('click',e=>{e.stopPropagation(); createHierarchyFolder(el.dataset.addFolderSpace);});
    });
    root.querySelectorAll('[data-add-list-folder]').forEach(el=>{
      el.addEventListener('click',e=>{e.stopPropagation(); createHierarchyList(el.dataset.addListFolder);});
    });
    root.querySelectorAll('[data-list-id]').forEach(el=>{
      el.addEventListener('click',()=>{
        const pId=el.dataset.folderProject;
        if(pId) openProjectDetail(pId);
        toast(`List: ${el.textContent.replace(/[\d]/g,'').trim()}`);
      });
    });
  }

  async function createHierarchySpace(){
    const name=await showPrompt('Give this space a name.', {title:'New space', defaultValue:'Software Development', placeholder:'e.g. Software Development', confirmText:'Create space'});
    if(!name?.trim()) return;
    try{
      await apiRequest('/hierarchy.php',{method:'POST',body:JSON.stringify({
        action:'create_space',workspace_id:CURRENT_WORKSPACE_ID,name:name.trim(),icon:'▦'
      })});
      await loadHierarchy(CURRENT_WORKSPACE_ID);
      toast(`Space "${name.trim()}" created.`);
    }catch(err){toast(err.message||'Could not create space.');}
  }

  async function createHierarchyFolder(spaceId){
    const name=await showPrompt('Name this project or folder.', {title:'New project / folder', defaultValue:'New Project', placeholder:'e.g. New Project', confirmText:'Create'});
    if(!name?.trim()) return;
    try{
      const result=await apiRequest('/hierarchy.php',{method:'POST',body:JSON.stringify({
        action:'create_folder',workspace_id:CURRENT_WORKSPACE_ID,space_id:spaceId,name:name.trim(),status:'Active',priority:'Medium'
      })});
      await Promise.all([loadHierarchy(CURRENT_WORKSPACE_ID),loadProjectsFromAPI(),loadTasksFromAPI()]);
      renderHierarchyTree(); // re-render now PROJECTS/TASKS are populated (see login handler note)
      renderProjectsGrid('all'); renderDashboard();
      toast(`Project "${name.trim()}" created.`);
      if(result?.project?.id) openProjectDetail(result.project.id);
    }catch(err){toast(err.message||'Could not create project/folder.');}
  }

  async function createHierarchyList(folderId){
    const name=await showPrompt('Give this list a name.', {title:'New list', defaultValue:'Development', placeholder:'e.g. Development', confirmText:'Create list'});
    if(!name?.trim()) return;
    try{
      await apiRequest('/hierarchy.php',{method:'POST',body:JSON.stringify({
        action:'create_list',workspace_id:CURRENT_WORKSPACE_ID,folder_id:folderId,name:name.trim()
      })});
      await loadHierarchy(CURRENT_WORKSPACE_ID);
      toast(`List "${name.trim()}" created.`);
    }catch(err){toast(err.message||'Could not create list.');}
  }

  document.getElementById('workspace-select')?.addEventListener('change', async e=>{
    const id=e.target.value;
    if(!id || id===CURRENT_WORKSPACE_ID) return;
    CURRENT_WORKSPACE_ID=id;
    CURRENT_SPACE_ID=null; CURRENT_FOLDER_ID=null; CURRENT_LIST_ID=null;
    await loadHierarchy(id);
    await Promise.all([loadProjectsFromAPI(),loadTasksFromAPI()]);
    renderHierarchyTree(); // re-render now PROJECTS/TASKS are populated (see login handler note)
    renderProjectsGrid('all'); renderDashboard();
    toast(`Switched to ${WORKSPACES.find(w=>w.id===id)?.name || 'workspace'}.`);
  });
  document.getElementById('new-space-btn')?.addEventListener('click',createHierarchySpace);
  document.getElementById('new-folder-btn')?.addEventListener('click',()=>{
    const space=HIERARCHY.spaces[0];
    if(!space) return toast('Create a Space first.');
    createHierarchyFolder(space.id);
  });
  document.getElementById('new-list-btn')?.addEventListener('click',()=>{
    const folder=HIERARCHY.folders[0];
    if(!folder) return toast('Create a Project/Folder first.');
    createHierarchyList(folder.id);
  });

  document.getElementById('new-workspace-btn')?.addEventListener('click',()=>{
    openModal('workspace-modal-overlay');
  });
  document.getElementById('new-workspace-form')?.addEventListener('submit',async e=>{
    e.preventDefault();
    const name=document.getElementById('nw-name').value.trim();
    if(!name) return;
    try{
      const created=await apiRequest('/hierarchy.php',{method:'POST',body:JSON.stringify({
        action:'create_workspace',name,description:document.getElementById('nw-desc').value.trim()||null
      })});
      closeModal('workspace-modal-overlay');
      e.target.reset();
      await loadHierarchy(created.id);
      await Promise.all([loadProjectsFromAPI(),loadTasksFromAPI()]);
      renderHierarchyTree(); // re-render now PROJECTS/TASKS are populated (see login handler note)
      renderProjectsGrid('all'); renderDashboard();
      toast(`Workspace "${name}" created.`);
    }catch(err){toast(err.message||'Could not create workspace.');}
  });

  /* ==========================================================================
     Projects
     ========================================================================== */
  function renderProjectsGrid(filter){
    const list = filter==='all' ? PROJECTS : PROJECTS.filter(p=>p.status===filter);
    const grid = document.getElementById('project-grid');
    grid.innerHTML = list.map(p=>`
      <div class="project-card" data-project="${p.id}">
        <div class="project-card-top">
          <div class="project-emoji">${p.emoji}</div>
          <div style="display:flex;align-items:center;gap:6px;">
            <span class="status-badge ${STATUS_CLASS[statusToTaskLike(p.status)]||'status-todo'}">${p.status}</span>
            <button type="button" class="icon-btn project-delete-btn" data-delete-project="${p.id}" title="Delete project">🗑</button>
          </div>
        </div>
        <div>
          <h3>${esc(p.name)}</h3>
          <p class="desc">${esc(p.desc)}</p>
        </div>
        <div class="progress-bar"><div class="progress-bar-fill" style="width:${projectProgress(p)}%"></div></div>
        <div class="project-card-foot">
          <div class="avatar-group">${p.members.slice(0,4).map(m=>avatarHTML(byId(m))).join('')}</div>
          <span class="priority-badge ${PRIORITY_CLASS[p.priority]}">${p.priority}</span>
        </div>
      </div>
    `).join('') || `<div class="empty-state"><h4>No projects here</h4><p>Try a different filter or create a new project.</p></div>`;

    grid.querySelectorAll('.project-card').forEach(card=>{
      card.addEventListener('click', ()=> openProjectDetail(card.dataset.project));
    });
    grid.querySelectorAll('[data-delete-project]').forEach(btn=>{
      btn.addEventListener('click', async e=>{
        e.stopPropagation(); // don't also trigger the card's "open project" click
        const id = btn.dataset.deleteProject;
        const p = PROJECTS.find(x=>x.id===id);
        if(!p) return;
        const okDelete = await showConfirm(`Its chat, activity log and member list go with it. Any tasks inside it are kept, just unassigned from this project. This can't be undone.`, {title:`Delete "${p.name}"?`, confirmText:'Delete project', tone:'danger'});
        if(!okDelete) return;
        try {
          await apiRequest(`/projects.php?id=${encodeURIComponent(id)}`, { method:'DELETE' });
          PROJECTS.splice(PROJECTS.findIndex(x=>x.id===id), 1);
          TASKS.forEach(t=>{ if(t.project===id) t.project = null; });
          if(activeProjectId===id){ activeProjectId=null; goToPage('projects'); }
          renderProjectsGrid(document.querySelector('[data-project-filter].active')?.dataset.projectFilter || 'all');
          refreshAllTaskViews();
          renderDashboard();
          toast(`Project "${p.name}" deleted.`);
        } catch(err){
          toast(err.message || 'Could not delete project.');
        }
      });
    });
  }
  function statusToTaskLike(s){
    return {Planning:'To Do', Active:'In Progress', 'On Hold':'Blocked', Completed:'Completed', Archived:'To Do'}[s];
  }
  document.querySelectorAll('[data-project-filter]').forEach(btn=>{
    btn.addEventListener('click', ()=>{
      document.querySelectorAll('[data-project-filter]').forEach(b=>b.classList.remove('active'));
      btn.classList.add('active');
      renderProjectsGrid(btn.dataset.projectFilter);
    });
  });
  document.getElementById('new-project-btn').addEventListener('click', ()=>{
    document.querySelectorAll('#np-members input[type="checkbox"]').forEach(cb=> cb.checked = false);
    openModal('project-modal-overlay');
  });
  document.getElementById('new-project-form').addEventListener('submit', async e=>{
    e.preventDefault();
    const name = document.getElementById('np-name').value.trim();
    if(!name) return;
    const submitBtn = e.target.querySelector('button[type="submit"]');
    if(submitBtn){ submitBtn.disabled = true; }
    const memberPicker = document.getElementById('np-members');
    const memberLocalIds = memberPicker ? Array.from(memberPicker.querySelectorAll('input[type="checkbox"]:checked')).map(cb=>cb.value) : [];
    try {
      const created = await apiRequest('/projects.php', {
        method: 'POST',
        body: JSON.stringify({
          name,
          description: document.getElementById('np-desc').value || null,
          status: document.getElementById('np-status').value,
          priority: document.getElementById('np-priority').value,
          start_date: document.getElementById('np-start').value || null,
          due_date: document.getElementById('np-due').value || null,
          owner_id: apiId('u1'),
          member_ids: memberLocalIds.map(apiId),
          // Without this the API falls back to whichever workspace the user
          // joined first, ignoring whatever is selected in the switcher, and
          // the project never gets a matching folder so it's invisible in
          // the hierarchy tree. See api/projects.php POST.
          workspace_id: CURRENT_WORKSPACE_ID,
        }),
      });
      PROJECTS.unshift(dbProjectToFrontend(created));
      closeModal('project-modal-overlay');
      e.target.reset();
      renderProjectsGrid('all');
      populateTaskFormSelects();
      logActivity(`created the project "${name}"`, {project:created.id});
      addNotification('project', `You created the project "${name}".`);
      if(memberLocalIds.length){
        const names = memberLocalIds.map(id=>byId(id)?.name).filter(Boolean).join(', ');
        toast(`Project "${name}" created and assigned to ${names}.`);
      } else {
        toast(`Project "${name}" created.`);
      }
      goToPage('projects');
    } catch(err){
      toast(err.message || 'Could not create project.');
    } finally {
      if(submitBtn){ submitBtn.disabled = false; }
    }
  });

  function openProjectDetail(id){
    activeProjectId = id;
    const p = PROJECTS.find(x=>x.id===id);
    document.getElementById('pd-head').innerHTML = `
      <div class="pd-title-row">
        <div style="display:flex;align-items:center;gap:14px;">
          <div class="project-emoji" style="width:52px;height:52px;font-size:24px;">${p.emoji}</div>
          <div><h1>${esc(p.name)}</h1><p class="muted">${esc(p.desc)}</p></div>
        </div>
        <div style="display:flex;gap:8px;align-items:center;">
          <span class="status-badge ${STATUS_CLASS[statusToTaskLike(p.status)]||'status-todo'}">${p.status}</span>
          <span class="priority-badge ${PRIORITY_CLASS[p.priority]}">${p.priority}</span>
          ${isAdminUser && p.status!=='Completed' ? `<button class="btn btn-secondary btn-sm" id="pd-mark-complete-btn">${ICON_CHECK} Mark as completed</button>` : ''}
        </div>
      </div>
      <div class="pd-meta-row">
        <div class="pd-meta-item">Start date<strong>${fmtDate(p.start)}</strong></div>
        <div class="pd-meta-item">Due date<strong>${fmtDate(p.due)}</strong></div>
        <div class="pd-meta-item">Members<strong>${p.members.length}</strong></div>
        <div class="pd-meta-item">Progress<strong>${projectProgress(p)}%</strong></div>
      </div>`;
    const markCompleteBtn = document.getElementById('pd-mark-complete-btn');
    if(markCompleteBtn){
      markCompleteBtn.addEventListener('click', async ()=>{
        markCompleteBtn.disabled = true;
        const ok = await updateProjectStatus(p, 'Completed');
        if(ok){
          toast(`"${p.name}" marked as completed.`);
          addNotification('project', `"${p.name}" was marked as completed.`);
          openProjectDetail(id);
          renderProjectsGrid(document.querySelector('[data-project-filter].active')?.dataset.projectFilter || 'all');
        } else {
          markCompleteBtn.disabled = false;
        }
      });
    }

    document.getElementById('pd-overview').innerHTML = `
      <div class="dash-grid">
        <div class="panel">
          <div class="panel-head"><h3>Progress</h3></div>
          <div class="progress-bar"><div class="progress-bar-fill" style="width:${projectProgress(p)}%"></div></div>
          <p class="muted small" style="margin-top:10px;">${projectProgress(p)}% complete · ${TASKS.filter(t=>t.project===id && t.status==='Completed').length} of ${TASKS.filter(t=>t.project===id).length} tasks done</p>
        </div>
        <div class="panel">
          <div class="panel-head"><h3>Members</h3></div>
          <div style="display:flex;flex-direction:column;gap:10px;">
            ${p.members.map(m=>{ const u=byId(m); if(!u) return ''; return `<div style="display:flex;align-items:center;gap:10px;">${avatarHTML(u)}<div><strong style="font-size:13px;display:block;">${esc(u.name)}</strong><span class="muted small">${esc(u.role)}</span></div></div>`; }).join('')}
          </div>
        </div>
      </div>`;

    document.getElementById('pd-members').innerHTML = `
      <div class="dash-grid">
        ${p.members.map(m=>{ const u=byId(m); if(!u) return ''; return `
          <div class="panel" style="display:flex;align-items:center;gap:14px;">
            ${avatarHTML(u, '', 'width:52px;height:52px;')}
            <div style="flex:1;"><strong>${esc(u.name)}</strong><p class="muted small">${esc(u.role)} · ${esc(u.dept)}</p></div>
            <button class="icon-btn" title="Remove member">✕</button>
          </div>`; }).join('')}
      </div>
      <button class="btn btn-secondary btn-sm" style="margin-top:14px;">+ Invite member</button>`;

    renderProjectActivityTab(id);
    initProjectChat(id);
    renderCustomFieldsTab(id);

    renderKanban(id);
    goToPage('project-detail');
    document.querySelectorAll('#pd-tabs .tab').forEach(t=>t.classList.remove('active'));
    document.querySelector('#pd-tabs [data-pd-tab="overview"]').classList.add('active');
    document.querySelectorAll('.pd-panel').forEach(p=>p.classList.remove('active'));
    document.getElementById('pd-overview').classList.add('active');
  }
  document.querySelectorAll('#pd-tabs .tab').forEach(tab=>{
    tab.addEventListener('click', ()=>{
      document.querySelectorAll('#pd-tabs .tab').forEach(t=>t.classList.remove('active'));
      tab.classList.add('active');
      document.querySelectorAll('.pd-panel').forEach(p=>p.classList.remove('active'));
      document.getElementById('pd-'+tab.dataset.pdTab).classList.add('active');
    });
  });

  // ===================== CUSTOM FIELDS =====================
  // Field DEFINITIONS are per-project (or global, when project_id is null).
  // Field VALUES live per-task. See api/custom_fields.php.

  const CF_TYPE_LABEL = {text:'Text', number:'Number', date:'Date', dropdown:'Dropdown', checkbox:'Checkbox'};

  async function fetchCustomFieldDefs(projectId){
    try {
      const defs = await apiRequest(`/custom_fields.php?project_id=${projectId}`);
      CUSTOM_FIELD_DEFS_CACHE[projectId] = defs;
      return defs;
    } catch(err){
      toast(err.message || 'Could not load custom fields.');
      return [];
    }
  }

  async function renderCustomFieldsTab(projectId){
    const listEl = document.getElementById('cf-defs-list');
    if(!listEl) return;
    listEl.innerHTML = `<p class="muted small">Loading…</p>`;
    const defs = await fetchCustomFieldDefs(projectId);

    listEl.innerHTML = defs.length ? defs.map(d=>`
      <div class="cf-def-row" style="display:flex;align-items:center;gap:10px;padding:10px 0;border-bottom:1px solid var(--border-color, rgba(0,0,0,.08));">
        <div style="flex:1;">
          <strong>${esc(d.name)}</strong>
          ${d.project_id ? '' : '<span class="muted small"> · global</span>'}
          ${d.field_type==='dropdown' && d.options ? `<div class="muted small">${d.options.map(esc).join(', ')}</div>` : ''}
        </div>
        <span class="chip">${CF_TYPE_LABEL[d.field_type] || d.field_type}</span>
        <button type="button" class="icon-btn cf-delete-btn" data-id="${d.id}" title="Delete field">${ICON_TRASH}</button>
      </div>`).join('') : `<p class="muted small">No custom fields yet — add one above.</p>`;

    listEl.querySelectorAll('.cf-delete-btn').forEach(btn=>{
      btn.addEventListener('click', async ()=>{
        const okDeleteField = await showConfirm('Its values will be removed from every task. This can\'t be undone.', {title:'Delete this custom field?', confirmText:'Delete field', tone:'danger'});
        if(!okDeleteField) return;
        try {
          await apiRequest(`/custom_fields.php?id=${btn.dataset.id}`, {method:'DELETE'});
          toast('Custom field deleted.');
          renderCustomFieldsTab(projectId);
        } catch(err){
          toast(err.message || 'Could not delete field.');
        }
      });
    });
  }

  const cfTypeSelect = document.getElementById('cf-new-type');
  if(cfTypeSelect){
    cfTypeSelect.addEventListener('change', ()=>{
      document.getElementById('cf-new-options-wrap').classList.toggle('hidden', cfTypeSelect.value !== 'dropdown');
    });
  }

  const cfNewForm = document.getElementById('cf-new-form');
  if(cfNewForm){
    cfNewForm.addEventListener('submit', async (e)=>{
      e.preventDefault();
      const name = document.getElementById('cf-new-name').value.trim();
      const field_type = document.getElementById('cf-new-type').value;
      if(!name) return;
      const payload = {name, field_type, project_id: activeProjectId};
      if(field_type === 'dropdown'){
        const opts = document.getElementById('cf-new-options').value.split(',').map(s=>s.trim()).filter(Boolean);
        if(!opts.length){ toast('Add at least one option for a dropdown field.'); return; }
        payload.options = opts;
      }
      try {
        await apiRequest('/custom_fields.php', {method:'POST', body: JSON.stringify(payload)});
        toast(`Field "${name}" added.`);
        cfNewForm.reset();
        document.getElementById('cf-new-options-wrap').classList.add('hidden');
        renderCustomFieldsTab(activeProjectId);
      } catch(err){
        toast(err.message || 'Could not add field.');
      }
    });
  }

  // Renders the custom-fields section inside the task modal and wires up
  // autosave (on blur for text/number, on change for date/dropdown/checkbox).
  //
  // Field DEFINITIONS (name/type/options) live per-project in custom_fields;
  // field VALUES live per-task in custom_field_values, one row per
  // (custom_field_id, task_id) pair that's actually been filled in — a field
  // with no value yet simply has no row there. So rendering the task's full
  // set of fields needs both: definitions from custom_fields.php?project_id=
  // (every field the project has, even unfilled ones) merged with whatever
  // rows custom_field_values.php?task_id= already has, matched by
  // custom_field_id. Saving mirrors that split: PUT an existing value row by
  // its own id, or POST a new one (custom_field_id + task_id + value) the
  // first time a field is filled in, then remember the id it returns so the
  // next edit updates that row instead of creating another one.
  async function renderCustomFieldsInTaskModal(t){
    const wrap = document.getElementById('tm-custom-fields');
    if(!wrap) return;
    let defs, valueRows;
    try {
      [defs, valueRows] = await Promise.all([
        apiRequest(`/custom_fields.php?project_id=${t.project}`),
        apiRequest(`/custom_field_values.php?task_id=${t.id}`),
      ]);
    } catch(err){
      wrap.innerHTML = '';
      return;
    }
    if(!defs.length){ wrap.innerHTML = ''; return; }

    // valueId tracks the custom_field_values row id (if any) per field, so
    // saveOne below knows whether to PUT (update) or POST (create).
    const valueId = {};
    const valueByField = {};
    valueRows.forEach(v => { valueByField[v.custom_field_id] = v.value; valueId[v.custom_field_id] = v.id; });

    const fieldInput = (d)=>{
      const val = valueByField[d.id] ?? '';
      if(d.field_type === 'checkbox'){
        return `<input type="checkbox" class="cf-value-input" data-field="${d.id}" ${val==='1'||val==='true'?'checked':''} />`;
      }
      if(d.field_type === 'dropdown'){
        const opts = d.options || [];
        return `<select class="cf-value-input" data-field="${d.id}"><option value="">—</option>${opts.map(o=>`<option value="${esc(o)}" ${o===val?'selected':''}>${esc(o)}</option>`).join('')}</select>`;
      }
      const inputType = d.field_type === 'number' ? 'number' : d.field_type === 'date' ? 'date' : 'text';
      return `<input type="${inputType}" class="cf-value-input" data-field="${d.id}" value="${esc(val)}" />`;
    };

    wrap.innerHTML = `<div class="tm-section-label">Custom fields</div>
      <div class="tm-meta-grid">
        ${defs.map(d=>`<div class="tm-meta-item"><span class="tm-meta-label">${esc(d.name)}</span>${fieldInput(d)}</div>`).join('')}
      </div>`;

    const saveOne = async (input)=>{
      const fieldId = input.dataset.field;
      const value = input.type === 'checkbox' ? (input.checked ? '1' : '') : input.value;
      try {
        if(valueId[fieldId]){
          await apiRequest(`/custom_field_values.php?id=${valueId[fieldId]}`, {
            method: 'PUT',
            body: JSON.stringify({value}),
          });
        } else {
          const result = await apiRequest('/custom_field_values.php', {
            method: 'POST',
            body: JSON.stringify({custom_field_id: fieldId, task_id: t.id, value}),
          });
          valueId[fieldId] = result.id;
        }
      } catch(err){
        toast(err.message || 'Could not save field.');
      }
    };
    wrap.querySelectorAll('.cf-value-input').forEach(input=>{
      const evt = (input.tagName==='SELECT' || input.type==='checkbox' || input.type==='date') ? 'change' : 'blur';
      input.addEventListener(evt, ()=> saveOne(input));
    });
  }

  // Shared status-change logic — used by the kanban drag-and-drop, the task
  // modal's status dropdown, and the "Mark complete" button, so all three
  // stay in sync and hit the same PUT /tasks.php endpoint.
  async function updateTaskStatus(t, newStatus){
    if(newStatus === t.status) return true;
    const oldStatus = t.status;
    try {
      await apiRequest(`/tasks.php?id=${t.id}`, {
        method: 'PUT',
        body: JSON.stringify({ status: newStatus }),
      });
    } catch(err){
      toast(err.message || 'Could not update task status.');
      return false;
    }
    t.status = newStatus;
    toast(newStatus==='Completed' ? 'Task marked complete.' : `Moved "${t.title}" to ${newStatus}.`);
    if(newStatus==='Completed'){
      await stopTimerForTask(t); // stop any running timer so it doesn't keep counting on a finished task
      logActivity(`completed the task "${t.title}"`, {project:t.project, task:t.id});
      addNotification('complete', `You completed "${t.title}".`);
    } else {
      logActivity(`moved "${t.title}" from ${oldStatus} to ${newStatus}`, {project:t.project, task:t.id});
    }
    refreshAllTaskViews();
    if(t.project) await maybeAutoCompleteProject(t.project);
    return true;
  }

  // Shared project-status-change logic. Hits PUT /projects.php, which enforces
  // server-side that only an Admin can set status to "Completed" UNLESS every
  // task on the project is already Completed (see api/projects.php) — so this
  // same function safely powers both the admin-only "Mark as completed"
  // button and the automatic completion below.
  async function updateProjectStatus(p, newStatus){
    if(newStatus === p.status) return true;
    const oldStatus = p.status;
    try {
      await apiRequest(`/projects.php?id=${p.id}`, {
        method: 'PUT',
        body: JSON.stringify({ status: newStatus }),
      });
    } catch(err){
      toast(err.message || 'Could not update project status.');
      return false;
    }
    p.status = newStatus;
    logActivity(`changed "${p.name}"'s status from ${oldStatus} to ${newStatus}`, {project:p.id});
    return true;
  }

  // Called after any task status change. If every task on the project is now
  // Completed, the project is automatically marked Completed too — no admin
  // action required, since the backend only allows this specific transition
  // (all-tasks-done) for non-admins. If the project already is or has no
  // tasks yet, this is a no-op.
  async function maybeAutoCompleteProject(projectId){
    const p = PROJECTS.find(x=>x.id===projectId);
    if(!p || p.status==='Completed') return;
    const tasksForProject = TASKS.filter(t=>t.project===projectId);
    if(!tasksForProject.length) return;
    const allDone = tasksForProject.every(t=>t.status==='Completed');
    if(!allDone) return;
    const ok = await updateProjectStatus(p, 'Completed');
    if(ok){
      toast(`All tasks done — "${p.name}" marked as completed.`);
      addNotification('project', `"${p.name}" was automatically marked as completed.`);
      renderProjectsGrid(document.querySelector('[data-project-filter].active')?.dataset.projectFilter || 'all');
      if(activeProjectId === projectId) openProjectDetail(projectId);
    }
  }

  function renderKanban(projectId){
    const board = document.getElementById('kanban-board');
    board.innerHTML = STATUS_COLS.map(status=>{
      const items = TASKS.filter(t=>t.project===projectId && t.status===status);
      return `<div class="kanban-col" data-status="${status}">
        <div class="kanban-col-head"><span>${status}</span><span class="kanban-count">${items.length}</span></div>
        ${items.map(taskCardHTML).join('')}
        <button type="button" class="kanban-add-btn" data-status="${status}">+ Add task</button>
      </div>`;
    }).join('');
    board.querySelectorAll('.task-card').forEach(card=>{
      card.addEventListener('click', ()=> openTaskModal(card.dataset.task));
      card.addEventListener('dragstart', e=>{
        card.classList.add('dragging');
        e.dataTransfer.effectAllowed = 'move';
        e.dataTransfer.setData('text/plain', card.dataset.task);
      });
      card.addEventListener('dragend', ()=> card.classList.remove('dragging'));
    });
    board.querySelectorAll('.kanban-add-btn').forEach(btn=>{
      btn.addEventListener('click', ()=> openNewTaskModal({ projectId, status: btn.dataset.status }));
    });
    board.querySelectorAll('.kanban-col').forEach(col=>{
      col.addEventListener('dragover', e=>{
        e.preventDefault(); // required to allow a drop
        col.classList.add('drag-over');
      });
      col.addEventListener('dragleave', ()=> col.classList.remove('drag-over'));
      col.addEventListener('drop', async e=>{
        e.preventDefault();
        col.classList.remove('drag-over');
        const taskId = e.dataTransfer.getData('text/plain');
        const t = TASKS.find(x=>x.id===taskId);
        if(!t) return;
        await updateTaskStatus(t, col.dataset.status);
      });
    });
  }
  function taskCardHTML(t){
    const deps = t.dependencies || [];
    const depIndicator = deps.length > 0 ? `<span class="dep-indicator" title="${deps.length} dependenc${deps.length===1?'y':'ies'}">🔗${deps.length}</span>` : '';
    
    return `<div class="task-card" data-task="${t.id}" draggable="true">
      <div class="task-card-title">${esc(t.title)}</div>
      <div class="task-card-labels">${t.labels.map(l=>{const lb=LABELS.find(x=>x.name===l); return `<span class="label-dot" style="background:${lb.color}22;color:${lb.color}">${l}</span>`;}).join('')}</div>
      <div class="task-card-row">
        ${assigneeTagsHTML(t.assignees)}
        <span class="priority-badge ${PRIORITY_CLASS[t.priority]}">${t.priority}</span>
        ${depIndicator}
      </div>
      <div class="task-card-row"><span class="muted small">📅 ${fmtDate(t.due)}</span>${t.checklist.length?`<span class="muted small">☑ ${t.checklist.filter(c=>c.d).length}/${t.checklist.length}</span>`:'<span></span>'}</div>
    </div>`;
  }

  /* ==========================================================================
     Task table (My Tasks + Profile)
     ========================================================================== */
  function renderTaskTable(filter, container){
    const today = todayISO();
    let list = TASKS;
    if(filter==='mine') list = TASKS.filter(t=>t.assignees.includes('u1'));
    if(filter==='today') list = TASKS.filter(t=>t.due===today);
    if(filter==='overdue') list = TASKS.filter(t=> t.status!=='Completed' && t.due < today);
    if(filter==='completed') list = TASKS.filter(t=>t.status==='Completed');

    container.innerHTML = `
      <div class="tt-row tt-head"><span>Task</span><span>Project</span><span class="tt-hide-sm">Status</span><span class="tt-hide-sm">Priority</span><span class="tt-hide-sm">Due</span><span class="tt-hide-sm">Assignees</span><span class="tt-hide-sm">Deps</span></div>
      ${list.length ? list.map(t=> {
        const deps = t.dependencies || [];
        const depCount = deps.length;
        return `
        <div class="tt-row" data-task="${t.id}">
          <div class="tt-title"><span class="tt-check ${t.status==='Completed'?'done':''}"></span><span>${esc(t.title)}</span></div>
          <span class="muted small">${esc(projectName(t.project))}</span>
          <span class="tt-hide-sm"><span class="status-badge ${STATUS_CLASS[t.status]}">${t.status}</span></span>
          <span class="tt-hide-sm"><span class="priority-badge ${PRIORITY_CLASS[t.priority]}">${t.priority}</span></span>
          <span class="tt-hide-sm muted small">${fmtDate(t.due)}</span>
          <div class="tt-hide-sm">${assigneeTagsHTML(t.assignees)}</div>
          <span class="tt-hide-sm muted small">${depCount ? `🔗${depCount}` : '—'}</span>
        </div>`;
      }).join('') : emptyRow('No tasks match this filter.')}
    `;
    container.querySelectorAll('[data-task]').forEach(row=> row.addEventListener('click', ()=> openTaskModal(row.dataset.task)));
  }
  document.querySelectorAll('[data-task-filter]').forEach(btn=>{
    btn.addEventListener('click', ()=>{
      document.querySelectorAll('[data-task-filter]').forEach(b=>b.classList.remove('active'));
      btn.classList.add('active');
      renderTaskTable(btn.dataset.taskFilter, document.getElementById('task-table'));
    });
  });

  /* ==========================================================================
     Task modal
     ========================================================================== */
  const ICON_PEOPLE = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 00-3-3.87"/><path d="M16 3.13a4 4 0 010 7.75"/></svg>';
  const ICON_CALENDAR = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/></svg>';
  const ICON_CALENDAR_CHECK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18M9 16l2 2 4-4"/></svg>';
  const ICON_EYE = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>';
  const ICON_PAPERCLIP = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21.44 11.05l-9.19 9.19a6 6 0 01-8.49-8.49l9.19-9.19a4 4 0 015.66 5.66l-9.2 9.19a2 2 0 01-2.83-2.83l8.49-8.48"/></svg>';
  const ICON_UPLOAD = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4"/><path d="M17 8l-5-5-5 5M12 3v12"/></svg>';
  const ICON_CHAT = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 11.5a8.38 8.38 0 01-.9 3.8 8.5 8.5 0 01-7.6 4.7 8.38 8.38 0 01-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 01-.9-3.8 8.5 8.5 0 014.7-7.6 8.38 8.38 0 013.8-.9h.5a8.48 8.48 0 018 8v.5z"/></svg>';
  const ICON_CHECK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6L9 17l-5-5"/></svg>';
  const ICON_COPY = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 01-2-2V4a2 2 0 012-2h9a2 2 0 012 2v1"/></svg>';
  const ICON_TRASH = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18M8 6V4a2 2 0 012-2h4a2 2 0 012 2v2m3 0v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6h14z"/></svg>';
  function openTaskModal(taskId){
    const t = TASKS.find(x=>x.id===taskId);
    if(!t) return;
    const body = document.getElementById('task-modal-body');
    body.innerHTML = `
      <div class="tm-head">
        <div>
          <p class="muted small">${esc(projectName(t.project))}</p>
          <div class="tm-title">${esc(t.title)}</div>
        </div>
        <button class="icon-btn" title="Watch task">${ICON_EYE}</button>
      </div>
      <div class="tm-badges">
        <select class="status-select ${STATUS_CLASS[t.status]}" id="tm-status-select" title="Change status">
          ${STATUS_COLS.map(s=>`<option value="${s}" ${s===t.status?'selected':''}>${s}</option>`).join('')}
        </select>
        <select class="priority-select ${PRIORITY_CLASS[t.priority]}" id="tm-priority-select" title="Change priority">
          ${['Low','Medium','High','Critical'].map(p=>`<option value="${p}" ${p===t.priority?'selected':''}>${p}</option>`).join('')}
        </select>
        ${t.labels.map(l=>{const lb=LABELS.find(x=>x.name===l); return `<span class="chip" style="color:${lb.color}">${l}</span>`;}).join('')}
      </div>

      <div class="tm-meta-grid">
        <div class="tm-meta-item tm-meta-assignees">
          <span class="tm-meta-label">${ICON_PEOPLE} Assignees</span>
          <div class="assignee-tags" id="tm-assignee-tags"></div>
        </div>
        <div class="tm-meta-item">
          <span class="tm-meta-label">${ICON_CALENDAR} Due date</span>
          <div class="tm-meta-box"><strong>${fmtDate(t.due)}</strong>${ICON_CALENDAR_CHECK}</div>
        </div>
        <div class="tm-meta-item">
          <span class="tm-meta-label">📅 Start date</span>
          <div class="tm-meta-box"><strong>${fmtDate(t.start_date)}</strong></div>
        </div>
        <div class="tm-meta-item">
          <span class="tm-meta-label">⏱️ Time estimate</span>
          <div class="tm-meta-box"><strong>${t.estimated_hours || 0}h ${t.estimated_minutes || 0}m</strong></div>
        </div>
        <div class="tm-meta-item">
          <span class="tm-meta-label">⏰ Actual time</span>
          <div class="tm-meta-box"><strong>${Math.floor((t.actual_time_minutes || 0) / 60)}h ${(t.actual_time_minutes || 0) % 60}m</strong></div>
        </div>
        <div class="tm-meta-item">
          <span class="tm-meta-label">${ICON_EYE} Watchers</span>
          <div class="tm-watchers-row"><div class="avatar-group">${t.watchers.map(a=>avatarHTML(byId(a))).join('')}</div><button type="button" class="watcher-add-btn" title="Add watcher">+</button></div>
        </div>
        <div class="tm-meta-item">
          <span class="tm-meta-label">${ICON_PAPERCLIP} Attachments</span>
          <div class="tm-meta-box"><strong>${t.attachments.length} file${t.attachments.length===1?'':'s'}</strong>${ICON_UPLOAD}</div>
        </div>
      </div>

      <div class="tm-section" id="tm-custom-fields"></div>

      ${t.checklist.length? `<div class="tm-section"><div class="tm-section-label">Checklist · ${t.checklist.filter(c=>c.d).length}/${t.checklist.length}</div>
        ${t.checklist.map(c=>`<div class="checklist-item ${c.d?'checked':''}"><span class="tt-check ${c.d?'done':''}"></span><span>${esc(c.t)}</span></div>`).join('')}
      </div>` : ''}

      ${t.attachments.length? `<div class="tm-section"><div class="tm-section-label">${ICON_PAPERCLIP} Attachments</div>
        ${t.attachments.map(f=>`<div class="attachment-row">📎 ${esc(f)}</div>`).join('')}
      </div>` : ''}

      <div class="tm-section">
        <div class="tm-section-label">🔗 Dependencies</div>
        <div class="dependencies-container" id="tm-dependencies"></div>
        <button type="button" class="btn btn-secondary btn-sm" id="tm-add-dependency-btn">+ Add Dependency</button>
      </div>

      <div class="tm-section tm-subtasks-section">
        <div class="tm-section-label">📋 Subtasks · ${(t.subtasks || []).length}</div>
        <div class="subtasks-container" id="tm-subtasks"></div>
        <button type="button" class="btn btn-secondary btn-sm" id="tm-add-subtask">+ Add Subtask</button>
      </div>

      <div class="tm-section">
        <div class="tm-section-label">⏱️ Time Tracking</div>
        <div class="time-tracking-container" id="tm-time-tracking"></div>
        <button type="button" class="btn btn-secondary btn-sm" id="tm-add-time-entry">+ Add Time Entry</button>
      </div>

      <div class="tm-section">
        <div class="tm-section-label">${ICON_CHAT} Discussion</div>
        <div class="messenger messenger-embedded tm-discussion">
          <div class="msg-main">
            <div class="msg-thread" id="tm-msg-thread"></div>
            <div class="msg-composer-wrap">
              <div class="reply-preview-bar hidden" id="tm-reply-preview">
                <div class="reply-preview-content">
                  <span class="reply-preview-label">Replying to <strong id="tm-reply-preview-name"></strong></span>
                  <span class="reply-preview-text" id="tm-reply-preview-text"></span>
                </div>
                <button type="button" class="pending-remove" id="tm-reply-cancel" title="Cancel reply">✕</button>
              </div>
              <div class="pending-attachments hidden" id="tm-pending-attachments"></div>
              <form class="msg-composer" id="tm-msg-composer">
                <button type="button" class="msg-toolbtn" id="tm-attach-btn" title="Upload a file or image">📎</button>
                <input type="file" id="tm-file-input" multiple hidden />
                <div class="msg-composer-field" style="position:relative;">
                  <input type="text" id="tm-msg-input" placeholder="Write a comment… use @ to mention" autocomplete="off" />
                  <div class="mention-dropdown hidden" id="tm-mention-dropdown"></div>
                </div>
                <button type="submit" class="msg-send-btn" title="Send">➤</button>
              </form>
            </div>
          </div>
        </div>
      </div>

      <div class="tm-actions-row">
        <button class="btn btn-secondary btn-sm" id="tm-mark-complete">${t.status==='Completed' ? ICON_CHECK+' Completed' : ICON_CHECK+' Mark complete'}</button>
        <button class="btn btn-secondary btn-sm" id="tm-duplicate">${ICON_COPY} Duplicate task</button>
        <button class="btn btn-secondary btn-sm tm-delete-btn" id="tm-delete-task">${ICON_TRASH} Delete task</button>
      </div>
    `;
    initTaskChat(t.project, t.id);
    renderCustomFieldsInTaskModal(t);

    // Status — editable inline, styled to match the status badge colors.
    // Same underlying update path as dragging a card between kanban columns.
    const statusSelect = body.querySelector('#tm-status-select');
    statusSelect.addEventListener('change', async ()=>{
      const newStatus = statusSelect.value;
      const prevStatus = t.status;
      const ok = await updateTaskStatus(t, newStatus);
      if(!ok){ statusSelect.value = prevStatus; return; }
      Object.values(STATUS_CLASS).forEach(c=> statusSelect.classList.remove(c));
      statusSelect.classList.add(STATUS_CLASS[newStatus]);
      renderTimeTracking(); // reflect an auto-stopped timer immediately if this task's timer was running
    });

    // Priority — editable inline, styled to match the priority badge colors
    const prioritySelect = body.querySelector('#tm-priority-select');
    prioritySelect.addEventListener('change', async ()=>{
      const newPriority = prioritySelect.value;
      if(newPriority === t.priority) return;
      try {
        await apiRequest(`/tasks.php?id=${t.id}`, {
          method: 'PUT',
          body: JSON.stringify({ priority: newPriority }),
        });
      } catch(err){
        toast(err.message || 'Could not update priority.');
        prioritySelect.value = t.priority; // revert the dropdown
        return;
      }
      Object.values(PRIORITY_CLASS).forEach(c=> prioritySelect.classList.remove(c));
      prioritySelect.classList.add(PRIORITY_CLASS[newPriority]);
      t.priority = newPriority;
      toast(`Priority set to ${newPriority}.`);
      logActivity(`changed the priority of "${t.title}" to ${newPriority}`, {project:t.project, task:t.id});
      refreshAllTaskViews();
    });

    // Assignees — shown as name tags, removable, with an "+ Add" control to assign more people
    function renderAssigneeTags(){
      const wrap = body.querySelector('#tm-assignee-tags');
      const available = PEOPLE.filter(p=> !t.assignees.includes(p.id));
      wrap.innerHTML = t.assignees.map(a=>{
        const u = byId(a);
        if(!u) return ''; // assignee's account was since deleted — skip rather than crash the modal
        return `<span class="assignee-tag">${avatarHTML(u,'avatar-xs')}<span>${esc(u.name)}</span><button type="button" class="assignee-remove" data-user="${a}" title="Remove assignee">✕</button></span>`;
      }).join('') + (available.length ? `<button type="button" class="assignee-add-btn" id="tm-add-assignee-btn">+ Add assignee</button>` : '');

      wrap.querySelectorAll('.assignee-remove').forEach(btn=>{
        btn.addEventListener('click', async ()=>{
          if(t.assignees.length<=1){ toast('A task needs at least one assignee.'); return; }
          const removedName = byId(btn.dataset.user)?.name || 'that person';
          const nextAssignees = t.assignees.filter(id=>id!==btn.dataset.user);
          try {
            await apiRequest(`/tasks.php?id=${t.id}`, {
              method: 'PUT',
              body: JSON.stringify({ assignee_ids: nextAssignees.map(apiId) }),
            });
          } catch(err){
            toast(err.message || 'Could not remove assignee.');
            return;
          }
          t.assignees = nextAssignees;
          logActivity(`removed ${removedName} from "${t.title}"`, {project:t.project, task:t.id});
          renderAssigneeTags();
          refreshAllTaskViews();
        });
      });

      const addBtn = wrap.querySelector('#tm-add-assignee-btn');
      if(addBtn){
        addBtn.addEventListener('click', ()=>{
          const sel = document.createElement('select');
          sel.className = 'assignee-add-select';
          sel.innerHTML = `<option value="">Choose…</option>` + available.map(p=>`<option value="${p.id}">${esc(p.name)}</option>`).join('');
          addBtn.replaceWith(sel);
          sel.focus();
          let handled = false;
          sel.addEventListener('change', async ()=>{
            handled = true;
            if(sel.value){
              const nextAssignees = [...t.assignees, sel.value];
              try {
                await apiRequest(`/tasks.php?id=${t.id}`, {
                  method: 'PUT',
                  body: JSON.stringify({ assignee_ids: nextAssignees.map(apiId), assigned_by: apiId('u1') }),
                });
              } catch(err){
                toast(err.message || 'Could not add assignee.');
                renderAssigneeTags();
                return;
              }
              t.assignees = nextAssignees;
              const addedName = byId(sel.value).name;
              logActivity(`assigned ${addedName} to "${t.title}"`, {project:t.project, task:t.id});
              if(sel.value === 'u1'){
                addNotification('assign', `You assigned yourself to "${t.title}".`);
              } else {
                addNotification('assign', `You assigned ${addedName} to "${t.title}".`);
              }
              toast(`${addedName} added as assignee.`);
            }
            renderAssigneeTags();
            refreshAllTaskViews();
          });
          sel.addEventListener('blur', ()=>{ if(!handled) renderAssigneeTags(); });
        });
      }
    }
    renderAssigneeTags();

    // Dependencies management
    function renderDependencies(){
      const container = body.querySelector('#tm-dependencies');
      const deps = t.dependencies || [];
      
      if(deps.length === 0){
        container.innerHTML = '<div class="muted small">No dependencies</div>';
        return;
      }
      
      container.innerHTML = deps.map(d => `
        <div class="dependency-item" data-dep-id="${d.id}">
          <span class="dependency-type-badge dependency-${d.dependency_type}">${d.dependency_type.replace('_', ' ')}</span>
          <span class="dependency-task">${esc(d.depends_on_title)}</span>
          <span class="dependency-status status-${d.depends_on_status}">${d.depends_on_status}</span>
          <button type="button" class="dependency-remove-btn" title="Remove dependency">✕</button>
        </div>
      `).join('');
      
      container.querySelectorAll('.dependency-remove-btn').forEach(btn => {
        btn.addEventListener('click', async () => {
          const depId = btn.closest('.dependency-item').dataset.depId;
          const okRemoveDep = await showConfirm('This won\'t affect either task, it just removes the link between them.', {title:'Remove this dependency?', confirmText:'Remove', tone:'question'});
          if(!okRemoveDep) return;
          
          try {
            await apiRequest(`/dependencies.php?id=${encodeURIComponent(depId)}`, { method: 'DELETE' });
            t.dependencies = t.dependencies.filter(d => d.id !== depId);
            const dep = deps.find(d => d.id === depId);
            logActivity(`removed dependency on "${dep.depends_on_title}" from "${t.title}"`, {project:t.project, task:t.id});
            renderDependencies();
            refreshAllTaskViews();
            toast('Dependency removed');
          } catch(err) {
            toast(err.message || 'Could not remove dependency');
          }
        });
      });
    }
    renderDependencies();

    // Subtasks management
    function renderSubtasks(){
      const container = body.querySelector('#tm-subtasks');
      const subtasks = t.subtasks || [];
      
      if(subtasks.length === 0){
        container.innerHTML = '<div class="muted small">No subtasks</div>';
        return;
      }
      
      container.innerHTML = subtasks.map(s => `
        <div class="subtask-row" data-subtask-id="${s.id}">
          <span class="tt-check ${s.status==='Completed'?'done':''}"></span>
          <span class="subtask-title">${esc(s.title)}</span>
          <span class="status-badge ${STATUS_CLASS[s.status]}">${s.status}</span>
          <button type="button" class="subtask-remove-btn" title="Remove subtask">✕</button>
        </div>
      `).join('');
      
      container.querySelectorAll('.subtask-row').forEach(row => {
        row.addEventListener('click', (e) => {
          if(e.target.classList.contains('subtask-remove-btn')) return;
          openTaskModal(row.dataset.subtaskId);
        });
      });
      
      container.querySelectorAll('.subtask-remove-btn').forEach(btn => {
        btn.addEventListener('click', async () => {
          const subtaskId = btn.closest('.subtask-row').dataset.subtaskId;
          const okRemoveSub = await showConfirm('This can\'t be undone.', {title:'Remove this subtask?', confirmText:'Remove', tone:'danger'});
          if(!okRemoveSub) return;
          
          try {
            await apiRequest(`/tasks.php?id=${encodeURIComponent(subtaskId)}`, { method: 'DELETE' });
            t.subtasks = t.subtasks.filter(s => s.id !== subtaskId);
            logActivity(`removed subtask from "${t.title}"`, {project:t.project, task:t.id});
            renderSubtasks();
            refreshAllTaskViews();
            toast('Subtask removed');
          } catch(err) {
            toast(err.message || 'Could not remove subtask');
          }
        });
      });
    }
    renderSubtasks();

    body.querySelector('#tm-add-subtask').addEventListener('click', async () => {
      const title = await showPrompt('What needs to get done?', {title:'New subtask', placeholder:'e.g. Write test cases', confirmText:'Add subtask', required:true});
      if(!title) return;

      try {
        const subtask = await apiRequest('/tasks.php', {
          method: 'POST',
          body: JSON.stringify({
            title: title,
            project_id: t.project,
            parent_task_id: t.id,
            list_id: t.list_id,
            status: 'To Do',
            priority: 'Medium'
          })
        });
        if(!t.subtasks) t.subtasks = [];
        t.subtasks.push(subtask);
        logActivity(`added subtask "${title}" to "${t.title}"`, {project:t.project, task:t.id});
        renderSubtasks();
        refreshAllTaskViews();
        toast('Subtask added');
      } catch(err){
        toast(err.message || 'Could not add subtask');
      }
    });

    // Time tracking
    function renderTimeTracking(){
      const container = body.querySelector('#tm-time-tracking');
      const isRunning = RUNNING_TIMER && RUNNING_TIMER.task_id === t.id;
      stopTimerTick(); // clear any previous tick before re-rendering, so we never stack intervals

      container.innerHTML = isRunning 
        ? `<div class="timer-running">
            <span class="timer-pulse-dot"></span>
            <span class="timer-display" id="tm-timer-elapsed">⏱️ 0h 00m 00s</span>
            <button type="button" class="btn btn-danger btn-sm" id="tm-stop-timer">Stop Timer</button>
           </div>`
        : `<div class="timer-stopped">
            <span class="timer-display">⏱️ ${Math.floor((t.actual_time_minutes || 0) / 60)}h ${(t.actual_time_minutes || 0) % 60}m logged</span>
            <button type="button" class="btn btn-primary btn-sm" id="tm-start-timer">Start Timer</button>
           </div>`;

      if(isRunning){
        // Ticks every second so the running timer actually counts up live
        // instead of sitting on a static "Running..." label.
        const startedAt = new Date(RUNNING_TIMER.start_time || RUNNING_TIMER.created_at || Date.now()).getTime();
        const elapsedEl = container.querySelector('#tm-timer-elapsed');
        const tick = () => { elapsedEl.textContent = `⏱️ ${formatElapsed(Date.now() - startedAt)}`; };
        tick();
        TIMER_TICK_INTERVAL = setInterval(tick, 1000);
      }
      
      const startBtn = container.querySelector('#tm-start-timer');
      if(startBtn){
        startBtn.addEventListener('click', async () => {
          try {
            const entry = await apiRequest('/time_tracking.php', {
              method: 'POST',
              body: JSON.stringify({ task_id: t.id })
            });
            // Fall back to "now" if the API doesn't echo back a start_time,
            // so the stopwatch still has something accurate to count from.
            if(!entry.start_time) entry.start_time = new Date().toISOString();
            RUNNING_TIMER = entry;
            // The backend auto-assigns the current user to the task the
            // first time they log time on it (see api/time_tracking.php) —
            // mirror that locally so the assignee list doesn't look stale
            // until the next full reload.
            if(!t.assignees.includes('u1')) t.assignees.push('u1');
            logActivity(`started timer for "${t.title}"`, {project:t.project, task:t.id});
            renderTimeTracking();
            toast('Timer started');
          } catch(err) {
            toast(err.message || 'Could not start timer');
          }
        });
      }
      
      const stopBtn = container.querySelector('#tm-stop-timer');
      if(stopBtn){
        stopBtn.addEventListener('click', async () => {
          try {
            const entry = await apiRequest(`/time_tracking.php?id=${RUNNING_TIMER.id}`, {
              method: 'PUT',
              body: JSON.stringify({ end_time: new Date().toISOString() })
            });
            stopTimerTick();
            RUNNING_TIMER = null;
            t.actual_time_minutes = (t.actual_time_minutes || 0) + entry.duration_minutes;
            logActivity(`stopped timer for "${t.title}"`, {project:t.project, task:t.id});
            renderTimeTracking();
            refreshAllTaskViews();
            toast('Timer stopped');
          } catch(err) {
            toast(err.message || 'Could not stop timer');
          }
        });
      }
    }
    renderTimeTracking();

    body.querySelector('#tm-add-time-entry').addEventListener('click', async () => {
      const minutes = await showPrompt('Log time already spent on this task.', {title:'Add time entry', placeholder:'e.g. 45', type:'number', confirmText:'Add entry'});
      if(!minutes || isNaN(minutes)) return;

      try {
        const entry = await apiRequest('/time_tracking.php', {
          method: 'POST',
          body: JSON.stringify({
            task_id: t.id,
            duration_minutes: parseInt(minutes),
            date: todayISO(),
            description: 'Manual entry'
          })
        });
        t.actual_time_minutes = (t.actual_time_minutes || 0) + entry.duration_minutes;
        logActivity(`added ${minutes}m to "${t.title}"`, {project:t.project, task:t.id});
        renderTimeTracking();
        refreshAllTaskViews();
        toast('Time entry added');
      } catch(err){
        toast(err.message || 'Could not add time entry');
      }
    });

    body.querySelector('#tm-add-dependency-btn').addEventListener('click', async () => {
      const availableTasks = TASKS.filter(task => task.id !== t.id && !(t.dependencies || []).some(d => d.depends_on_task_id === task.id));
      
      if(availableTasks.length === 0) {
        toast('No other tasks available to depend on');
        return;
      }
      
      const depTypeSelect = document.createElement('select');
      depTypeSelect.className = 'dependency-type-select';
      depTypeSelect.innerHTML = `
        <option value="blocks">Blocks</option>
        <option value="blocked_by">Blocked By</option>
        <option value="depends_on">Depends On</option>
        <option value="related_to">Related To</option>
      `;
      
      const taskSelect = document.createElement('select');
      taskSelect.className = 'dependency-task-select';
      taskSelect.innerHTML = `<option value="">Choose task…</option>` + availableTasks.map(task => 
        `<option value="${task.id}">${esc(task.title)} (${task.status})</option>`
      ).join('');
      
      const addBtn = document.createElement('button');
      addBtn.type = 'button';
      addBtn.className = 'btn btn-primary btn-sm';
      addBtn.textContent = 'Add';
      
      const form = document.createElement('div');
      form.className = 'dependency-add-form';
      form.innerHTML = '<div class="dependency-add-label">Add new dependency:</div>';
      form.appendChild(depTypeSelect);
      form.appendChild(taskSelect);
      form.appendChild(addBtn);
      
      const container = body.querySelector('#tm-dependencies');
      const originalContent = container.innerHTML;
      container.innerHTML = '';
      container.appendChild(form);
      
      let handled = false;
      addBtn.addEventListener('click', async () => {
        if(!taskSelect.value) {
          toast('Please select a task');
          return;
        }
        
        handled = true;
        try {
          const result = await apiRequest('/dependencies.php', {
            method: 'POST',
            body: JSON.stringify({
              task_id: t.id,
              depends_on_task_id: taskSelect.value,
              dependency_type: depTypeSelect.value
            })
          });
          
          if(!t.dependencies) t.dependencies = [];
          t.dependencies.push(result);
          const depTask = availableTasks.find(task => task.id === taskSelect.value);
          logActivity(`added ${depTypeSelect.value} dependency on "${depTask.title}" to "${t.title}"`, {project:t.project, task:t.id});
          renderDependencies();
          refreshAllTaskViews();
          toast('Dependency added');
        } catch(err) {
          toast(err.message || 'Could not add dependency');
          if(!handled) container.innerHTML = originalContent;
        }
      });
      
      // Clicking the "Add" button moves focus off taskSelect first, which
      // fires this blur handler BEFORE the button's click event lands. If we
      // wipe container.innerHTML synchronously here, the Add button gets
      // yanked out of the DOM mid-click and the API call never fires — the
      // button looks unresponsive. Deferring the check with setTimeout lets
      // the pending click run first and set handled=true, so a real
      // dependency submission is never swallowed by this cleanup.
      taskSelect.addEventListener('blur', () => {
        setTimeout(() => {
          if(!handled) container.innerHTML = originalContent;
        }, 200);
      });
    });

    body.querySelector('#tm-mark-complete').addEventListener('click', async ()=>{
      const newStatus = t.status==='Completed' ? 'To Do' : 'Completed';
      const ok = await updateTaskStatus(t, newStatus);
      if(ok) openTaskModal(taskId); // re-render so the dropdown/button reflect the new status
    });
    body.querySelector('#tm-duplicate').addEventListener('click', ()=>{
      const copy = JSON.parse(JSON.stringify(t));
      copy.id = 't'+Math.floor(Math.random()*99999);
      copy.title = t.title + ' (copy)';
      copy.status = 'To Do';
      TASKS.push(copy);
      toast('Task duplicated.');
      logActivity(`duplicated the task "${t.title}"`, {project:t.project, task:copy.id});
      refreshAllTaskViews();
    });
    body.querySelector('#tm-delete-task').addEventListener('click', async ()=>{
      const okDeleteTask = await showConfirm(`This can't be undone.`, {title:`Delete "${t.title}"?`, confirmText:'Delete task', tone:'danger'});
      if(!okDeleteTask) return;
      try {
        await apiRequest(`/tasks.php?id=${encodeURIComponent(t.id)}`, { method:'DELETE' });
        TASKS.splice(TASKS.findIndex(x=>x.id===t.id), 1);
        closeModal('task-modal-overlay');
        toast(`Task "${t.title}" deleted.`);
        logActivity(`deleted the task "${t.title}"`, {project:t.project});
        refreshAllTaskViews();
      } catch(err){
        toast(err.message || 'Could not delete task.');
      }
    });
    openModal('task-modal-overlay');
  }
  function refreshAllTaskViews(){
    if(activeProjectId) renderKanban(activeProjectId);
    renderTaskTable(document.querySelector('[data-task-filter].active')?.dataset.taskFilter || 'all', document.getElementById('task-table'));
    renderDashboard();
  }

  document.getElementById('new-task-btn').addEventListener('click', ()=> openNewTaskModal());

  // opts: { projectId, status } — used by the kanban "+ Add task" buttons to
  // pre-fill the project and status column the button was clicked from.
  // Called with no args for the generic navbar "+ New Task" button.
  function openNewTaskModal(opts={}){
    populateTaskFormSelects();
    document.getElementById('nt-project').value = opts.projectId || '';
    document.getElementById('nt-status').value = opts.status || 'To Do';
    openModal('new-task-modal-overlay');
  }
  function populateTaskFormSelects(){
    document.getElementById('nt-project').innerHTML = '<option value="">No project</option>' + PROJECTS.map(p=>`<option value="${p.id}">${esc(p.name)}</option>`).join('');
    const listSel=document.getElementById('nt-list');
    if(listSel){
      listSel.innerHTML='<option value="">No list</option>'+HIERARCHY.lists.map(l=>{
        const folder=HIERARCHY.folders.find(f=>f.id===l.folder_id);
        return `<option value="${l.id}">${esc(folder?.name||'Project')} / ${esc(l.name)}</option>`;
      }).join('');
      if(CURRENT_LIST_ID) listSel.value=CURRENT_LIST_ID;
    }
    document.getElementById('nt-assignee').innerHTML = PEOPLE.map(p=>`<option value="${p.id}">${esc(p.name)}</option>`).join('');
    const npMembers = document.getElementById('np-members');
    if(npMembers){
      const others = PEOPLE.filter(p=>p.id!=='u1');
      npMembers.innerHTML = others.length ? others.map(p=>`
        <label class="member-picker-item">
          <input type="checkbox" value="${p.id}" />
          ${avatarHTML(p,'avatar-xs')}
          <span class="member-picker-name">${esc(p.name)}</span>
        </label>
      `).join('') : `<div class="member-picker-empty">No other team members yet.</div>`;
    }
  }
  document.getElementById('new-task-form').addEventListener('submit', async e=>{
    e.preventDefault();
    const title = document.getElementById('nt-title').value.trim();
    if(!title) return;
    const projectId = document.getElementById('nt-project').value || null;
    const listId = document.getElementById('nt-list')?.value || null;
    const status = document.getElementById('nt-status').value;
    const assigneeLocalId = document.getElementById('nt-assignee').value;
    const submitBtn = e.target.querySelector('button[type="submit"]');
    if(submitBtn){ submitBtn.disabled = true; }
    try {
      const created = await apiRequest('/tasks.php', {
        method: 'POST',
        body: JSON.stringify({
          project_id: projectId,
          title,
          status,
          priority: document.getElementById('nt-priority').value,
          due_date: document.getElementById('nt-due').value || null,
          start_date: document.getElementById('nt-start').value || null,
          assignee_ids: [apiId(assigneeLocalId)],
          created_by: apiId('u1'),
        }),
      });
      TASKS.push(dbTaskToFrontend(created));
      closeModal('new-task-modal-overlay');
      e.target.reset();
      toast(`Task "${title}" created.`);
      logActivity(`created the task "${title}"`, {project:projectId, task:created.id});
      if(assigneeLocalId === 'u1'){
        addNotification('assign', `You assigned yourself to "${title}".`);
      } else {
        const assigneeName = byId(assigneeLocalId)?.name || 'someone';
        addNotification('assign', `You assigned "${title}" to ${assigneeName}.`);
      }
      refreshAllTaskViews();
    } catch(err){
      toast(err.message || 'Could not create task.');
    } finally {
      if(submitBtn){ submitBtn.disabled = false; }
    }
  });

  /* ==========================================================================
     Reports
     ========================================================================== */
  function renderReports(){
    const projCompletionPct = PROJECTS.length ? Math.round(PROJECTS.reduce((s,p)=>s+projectProgress(p),0)/PROJECTS.length) : 0;
    const taskCompletionPct = TASKS.length ? Math.round(TASKS.filter(t=>t.status==='Completed').length/TASKS.length*100) : 0;
    document.getElementById('report-stat-grid').innerHTML = [
      {icon:'📈', label:'Project Completion', value:projCompletionPct+'%', delta:PROJECTS.length? 'across all projects' : 'no projects yet', up:true, color:'#3E7CB1', link:'projects'},
      {icon:'✅', label:'Task Completion', value:taskCompletionPct+'%', delta:TASKS.length? 'across all tasks' : 'no tasks yet', up:true, color:'#22C55E', link:'tasks'},
      {icon:'👥', label:'Team Members', value:PEOPLE.length, delta:'in your workspace', up:true, color:'#1D4E7D'},
      {icon:'⏰', label:'Overdue Tasks', value:countOverdue(), delta:'review workload', up:false, color:'#F4506B', link:'tasks'},
    ].map(statCardHTML).join('');
    wireStatLinks('report-stat-grid');

    if(typeof Chart === 'undefined'){
      console.error('Chart.js failed to load — check that vendor/chart.umd.js exists and loaded before script.js.');
      ['chart-project-completion','chart-priority','chart-workload'].forEach(id=>{
        document.getElementById(id).closest('.panel').querySelector('.panel-head').insertAdjacentHTML('afterend', emptyRow('Charts unavailable — Chart.js failed to load.'));
      });
      return;
    }
    // Isolated per chart — see the matching comment in renderDashboard for why.
    try {
      const ctx = document.getElementById('chart-project-completion');
      charts.projComp?.destroy();
      charts.projComp = new Chart(ctx, {type:'bar', data:{
        labels:PROJECTS.map(p=>p.name.split(' ').slice(0,2).join(' ')),
        datasets:[{label:'Progress %', data:PROJECTS.map(p=>projectProgress(p)), backgroundColor:'#3E7CB1', borderRadius:8}]
      }, options:chartBaseOptions(false)});
    } catch(err){
      console.error('renderReports: Project completion chart failed:', err);
    }

    try {
      const priCounts = ['Low','Medium','High','Critical'].map(p=>TASKS.filter(t=>t.priority===p).length);
      charts.priority?.destroy();
      charts.priority = new Chart(document.getElementById('chart-priority'), {type:'pie', data:{
        labels:['Low','Medium','High','Critical'], datasets:[{data:priCounts, backgroundColor:['#1D4E7D','#F5A623','#F4506B','#8b1e33'], borderWidth:0}]
      }, options:{responsive:true, maintainAspectRatio:false, plugins:{legend:{position:'bottom', labels:{color:getComputedStyle(root).getPropertyValue('--text-muted'), boxWidth:10, font:{size:11}}}}}});
    } catch(err){
      console.error('renderReports: Priority split chart failed:', err);
    }

    try {
      charts.workload?.destroy();
      const workloadData = PEOPLE.map(p=> TASKS.filter(t=>t.assignees.includes(p.id) && t.status!=='Completed').length);
      charts.workload = new Chart(document.getElementById('chart-workload'), {type:'bar', data:{
        labels:PEOPLE.map(p=>p.name.split(' ')[0]),
        datasets:[{label:'Open tasks', data:workloadData, backgroundColor:'#1D4E7D', borderRadius:8}]
      }, options:chartBaseOptions(false)});
    } catch(err){
      console.error('renderReports: Workload chart failed:', err);
    }

    document.getElementById('productivity-list').innerHTML = PEOPLE.map(p=>{
      const done = TASKS.filter(t=>t.assignees.includes(p.id) && t.status==='Completed').length;
      const total = TASKS.filter(t=>t.assignees.includes(p.id)).length;
      const pct = total ? Math.round(done/total*100) : 0;
      return `<div class="progress-item"><strong>${esc(p.name)}</strong>
        <div class="progress-bar"><div class="progress-bar-fill" style="width:${pct}%"></div></div>
        <div class="progress-meta"><span>${total ? done+'/'+total+' done' : 'No tasks assigned'}</span><span>${pct}%</span></div></div>`;
    }).join('') || emptyRow('No team members yet.');
  }
  // Gathers the same numbers the Reports page shows, in plain JS-object form,
  // so both export functions build their file from one consistent source.
  function buildReportData(){
    const projCompletionPct = PROJECTS.length ? Math.round(PROJECTS.reduce((s,p)=>s+projectProgress(p),0)/PROJECTS.length) : 0;
    const taskCompletionPct = TASKS.length ? Math.round(TASKS.filter(t=>t.status==='Completed').length/TASKS.length*100) : 0;
    return {
      generatedAt: new Date(),
      summary: [
        ['Project Completion', projCompletionPct+'%'],
        ['Task Completion', taskCompletionPct+'%'],
        ['Team Members', String(PEOPLE.length)],
        ['Overdue Tasks', String(countOverdue())],
      ],
      projects: PROJECTS.map(p=>({
        name: p.name, status: p.status, priority: p.priority,
        progress: projectProgress(p)+'%', due: p.due || '—',
      })),
      workload: PEOPLE.map(p=>{
        const done = TASKS.filter(t=>t.assignees.includes(p.id) && t.status==='Completed').length;
        const open = TASKS.filter(t=>t.assignees.includes(p.id) && t.status!=='Completed').length;
        return { name: p.name, department: p.dept || 'Unassigned', open, done };
      }),
    };
  }

  document.getElementById('export-pdf-btn').addEventListener('click', ()=>{
    if(typeof window.jspdf === 'undefined'){
      toast('PDF export unavailable — jsPDF failed to load.');
      console.error('jsPDF failed to load — check that vendor/jspdf.umd.min.js exists and loaded before script.js.');
      return;
    }
    const { jsPDF } = window.jspdf;
    const doc = new jsPDF();
    const data = buildReportData();
    const pageHeight = doc.internal.pageSize.getHeight();
    const marginX = 14;
    let y = 20;

    function ensureRoom(lineHeight=7){
      if(y + lineHeight > pageHeight - 14){ doc.addPage(); y = 20; }
    }
    function heading(text){
      ensureRoom(12);
      doc.setFontSize(13); doc.setFont(undefined, 'bold');
      doc.text(text, marginX, y);
      y += 8;
      doc.setFontSize(10); doc.setFont(undefined, 'normal');
    }
    function row(cells, widths){
      ensureRoom();
      let x = marginX;
      cells.forEach((cell,i)=>{ doc.text(String(cell), x, y); x += widths[i]; });
      y += 7;
    }

    doc.setFontSize(18); doc.setFont(undefined, 'bold');
    doc.text('I Teck Management System — Report', marginX, y); y += 8;
    doc.setFontSize(10); doc.setFont(undefined, 'normal'); doc.setTextColor(120);
    doc.text('Generated ' + data.generatedAt.toLocaleString(), marginX, y); y += 12;
    doc.setTextColor(0);

    heading('Summary');
    data.summary.forEach(([label, value])=> row([label, value], [70, 40]));
    y += 6;

    heading('Projects');
    row(['Name','Status','Priority','Progress','Due'], [55,30,28,28,28]);
    doc.setDrawColor(200); doc.line(marginX, y-5, marginX+169, y-5);
    if(data.projects.length){
      data.projects.forEach(p=> row([p.name, p.status, p.priority, p.progress, p.due], [55,30,28,28,28]));
    } else {
      row(['No projects yet.'], [169]);
    }
    y += 6;

    heading('Team Workload');
    row(['Name','Department','Open tasks','Completed'], [55,50,32,32]);
    doc.setDrawColor(200); doc.line(marginX, y-5, marginX+169, y-5);
    if(data.workload.length){
      data.workload.forEach(w=> row([w.name, w.department, String(w.open), String(w.done)], [55,50,32,32]));
    } else {
      row(['No team members yet.'], [169]);
    }

    doc.save(`iteck-report-${todayISO()}.pdf`);
    toast('Report exported as PDF.');
  });

  document.getElementById('export-xls-btn').addEventListener('click', ()=>{
    if(typeof XLSX === 'undefined'){
      toast('Excel export unavailable — SheetJS failed to load.');
      console.error('SheetJS (xlsx) failed to load — check that vendor/xlsx.full.min.js exists and loaded before script.js.');
      return;
    }
    const data = buildReportData();
    const wb = XLSX.utils.book_new();

    const summarySheet = XLSX.utils.aoa_to_sheet([
      ['I Teck Management System — Report'],
      ['Generated', data.generatedAt.toLocaleString()],
      [],
      ['Metric', 'Value'],
      ...data.summary,
    ]);
    XLSX.utils.book_append_sheet(wb, summarySheet, 'Summary');

    const projectsSheet = XLSX.utils.json_to_sheet(data.projects.map(p=>({
      Name: p.name, Status: p.status, Priority: p.priority, 'Progress %': p.progress, 'Due Date': p.due,
    })));
    XLSX.utils.book_append_sheet(wb, projectsSheet, 'Projects');

    const workloadSheet = XLSX.utils.json_to_sheet(data.workload.map(w=>({
      Name: w.name, Department: w.department, 'Open Tasks': w.open, 'Completed Tasks': w.done,
    })));
    XLSX.utils.book_append_sheet(wb, workloadSheet, 'Team Workload');

    XLSX.writeFile(wb, `iteck-report-${todayISO()}.xlsx`);
    toast('Report exported as Excel.');
  });

  /* ==========================================================================
     Notifications
     ========================================================================== */
  function renderNotifications(opts={}){
    const newIds = opts.newIds || null; // Set of notification ids to animate in; omit to animate none (e.g. on read/unread toggles)
    const unreadCount = NOTIFICATIONS.filter(n=>n.unread).length;
    document.getElementById('topbar-bell-dot').classList.toggle('show', !!unreadCount);

    const html = NOTIFICATIONS.map(n=>{
      const isNew = newIds && newIds.has(n.id);
      return `<div class="notif-item ${n.unread?'unread':''} ${isNew?'notif-enter':''}" data-notif="${n.id}">
        <div class="notif-icon" style="background:${n.color}">${notifEmoji(n.type)}</div>
        <div class="notif-body">${esc(n.text)}<span class="notif-time">${esc(n.time)}</span></div>
      </div>`;
    }).join('');
    document.getElementById('notif-list-full').innerHTML = html || emptyRow('You\'re all caught up.');
    document.querySelectorAll('#notif-list-full .notif-item').forEach(item=>{
      item.addEventListener('click', async ()=>{
        const n = NOTIFICATIONS.find(x=>x.id===item.dataset.notif);
        if(!n || !n.unread) return;
        n.unread = false;
        renderNotifications();
        if(n.remote){
          try { await apiRequest(`/notifications.php?id=${n.id}`, { method: 'PUT' }); }
          catch(err){ console.error('Failed to mark notification as read:', err); }
        }
      });
    });

    renderBellPopover();
  }
  // Hover preview on the bell icon — top 3 most recent notifications. Kept in
  // sync from the same place as the full list/badge so it never goes stale.
  function renderBellPopover(){
    const popover = document.getElementById('bell-popover');
    if(!popover) return;
    const top3 = NOTIFICATIONS.slice(0, 3);
    if(!top3.length){
      popover.innerHTML = `<div class="bell-popover-empty">You're all caught up.</div>`;
      return;
    }
    popover.innerHTML = `<div class="bell-popover-head">Notifications</div>` + top3.map(n=>`
      <div class="bell-popover-item ${n.unread?'unread':''}">
        <div class="bell-popover-icon" style="background:${n.color}">${notifEmoji(n.type)}</div>
        <div class="bell-popover-text">${esc(n.text)}<span class="bell-popover-time">${esc(n.time)}</span></div>
      </div>`).join('');
  }
  function notifEmoji(type){
    return {assign:'📌', mention:'💬', deadline:'⏰', complete:'✅', status:'🔄', comment:'💬', project:'📁'}[type] || '🔔';
  }
  document.getElementById('topbar-bell').addEventListener('click', ()=> goToPage('notifications'));
  document.getElementById('mark-all-read-btn').addEventListener('click', async ()=>{
    NOTIFICATIONS.forEach(n=>n.unread=false);
    renderNotifications();
    toast('All notifications marked as read.');
    try { await apiRequest('/notifications.php?read_all=1', { method: 'PUT' }); }
    catch(err){ console.error('Failed to mark all notifications as read:', err); }
  });

  /* ==========================================================================
     Settings — profile fields, password change, avatar upload
     ========================================================================== */
  function fillSettingsForm(){
    const me = byId('u1');
    document.getElementById('settings-fullname-input').value = me.name || '';
    document.getElementById('settings-position-input').value = me.role || '';
    document.getElementById('settings-department-select').value = me.dept || '';
  }

  const settingsSaveBtn = document.getElementById('settings-save-btn');
  settingsSaveBtn.addEventListener('click', async ()=>{
    const me = byId('u1');
    const name = document.getElementById('settings-fullname-input').value.trim();
    const department = document.getElementById('settings-department-select').value;

    if(!name){ toast('Full name can\'t be empty.'); return; }

    const originalLabel = settingsSaveBtn.textContent;
    settingsSaveBtn.disabled = true;
    settingsSaveBtn.textContent = 'Saving…';
    try {
      // Deliberately NOT sending "role" — it's admin-managed (see people.php),
      // and the Position field above is read-only for the same reason.
      const updated = await apiRequest('/people.php', {
        method: 'PUT',
        body: JSON.stringify({ name, department: department || null }),
      });
      me.name = updated.name;
      me.role = updated.role || 'Member';
      me.dept = updated.department || 'Unassigned';
      renderMyAvatars();
      fillSettingsForm();
      document.querySelectorAll('.js-user-name').forEach(el=> el.textContent = me.name);
      toast('Profile updated.');
    } catch(err){
      console.error('Failed to save profile settings:', err);
      toast(err.message || 'Could not save your changes.');
    } finally {
      settingsSaveBtn.disabled = false;
      settingsSaveBtn.textContent = originalLabel;
    }
  });

  const settingsPasswordBtn = document.getElementById('settings-password-btn');
  settingsPasswordBtn.addEventListener('click', async ()=>{
    const currentInput = document.getElementById('settings-current-password');
    const newInput = document.getElementById('settings-new-password');
    const confirmInput = document.getElementById('settings-confirm-password');
    const current_password = currentInput.value;
    const new_password = newInput.value;
    const confirm_password = confirmInput.value;

    if(!current_password || !new_password || !confirm_password){
      toast('Fill in all three password fields.'); return;
    }
    if(new_password.length < 6){
      toast('New password must be at least 6 characters.'); return;
    }
    if(new_password !== confirm_password){
      toast('New password and confirmation don\'t match.'); return;
    }

    const originalLabel = settingsPasswordBtn.textContent;
    settingsPasswordBtn.disabled = true;
    settingsPasswordBtn.textContent = 'Updating…';
    try {
      await apiRequest('/login.php', {
        method: 'PUT',
        body: JSON.stringify({ current_password, new_password }),
      });
      currentInput.value = ''; newInput.value = ''; confirmInput.value = '';
      toast('Password updated.');
    } catch(err){
      console.error('Failed to update password:', err);
      toast(err.message || 'Could not update your password.');
    } finally {
      settingsPasswordBtn.disabled = false;
      settingsPasswordBtn.textContent = originalLabel;
    }
  });

  const avatarFileInput = document.getElementById('avatar-file-input');
  avatarFileInput.addEventListener('change', async ()=>{
    const file = avatarFileInput.files[0];
    if(!file) return;

    const allowedTypes = ['image/jpeg','image/png','image/webp','image/gif'];
    if(!allowedTypes.includes(file.type)){
      toast('Please choose a JPG, PNG, GIF or WEBP image.');
      avatarFileInput.value = '';
      return;
    }
    if(file.size > 2*1024*1024){
      toast('Image must be 2MB or smaller.');
      avatarFileInput.value = '';
      return;
    }

    const me = byId('u1');
    const formData = new FormData();
    formData.append('avatar', file);

    try {
      const res = await fetch(API_BASE + '/avatar.php', {
        method: 'POST',
        credentials: 'include',
        body: formData, // no Content-Type header — the browser sets the multipart boundary
      });
      const data = await res.json().catch(()=>null);
      if(!res.ok){ throw new Error((data && data.error) || `Upload failed (${res.status})`); }
      me.avatar = data.avatar_url;
      renderMyAvatars();
      toast('Profile photo updated.');
    } catch(err){
      console.error('Avatar upload failed:', err);
      toast(err.message || 'Could not upload your photo.');
    } finally {
      avatarFileInput.value = '';
    }
  });

  /* ==========================================================================
     Project discussion — real, persisted, Discord-style chat.
     Backed by api/messages.php + api/chat_upload.php + api/link_preview.php.
     Messages are saved to the database (channels/messages/message_attachments
     tables) and polled every few seconds, so anyone who opens this project —
     including after logging out and back in — sees the full shared history.
     ========================================================================== */
  const STICKERS = ['😀','😂','😍','🎉','🔥','👍','👏','❤️','😎','🚀','💯','🙌','✅','⚡','🤔','😢','🥳','👀','😱','🤝','🎯','🙏','😴','🤯'];
  const MAX_ATTACHMENT_BYTES = 15 * 1024 * 1024; // 15MB per file — matches chat_upload.php's server-side limit
  const MAX_ATTACHMENTS_PER_MESSAGE = 5;

  // GIPHY key — get a free one at https://developers.giphy.com if you ever
  // need to rotate it. GIPHY keys are meant to be used client-side like this.
  const GIPHY_API_KEY = '0Q6YUkhHD4YJwT5pTL6NPcV2HEL9rBme';

  let pendingAttachments = [];     // [{file_name,file_url,file_type,file_size,kind}] — already uploaded
  let uploadingCount = 0;
  let chatPollTimer = null;
  let chatLastTimestamp = null;
  let chatSeenIds = new Set();
  let chatProjectId = null;
  let gifSearchDebounce = null;
  let replyingTo = null;           // {id, user_name, message_type, content} of the message being replied to, or null
  let mentionActiveIndex = -1;     // currently highlighted row in the @ autocomplete dropdown

  function formatFileSize(bytes){
    if(bytes < 1024) return bytes + ' B';
    if(bytes < 1024*1024) return (bytes/1024).toFixed(1) + ' KB';
    return (bytes/(1024*1024)).toFixed(1) + ' MB';
  }

  // Wraps http(s)/www links in already-escaped text with clickable anchors.
  function linkify(escapedText){
    return escapedText.replace(/((https?:\/\/|www\.)[^\s<]+)/g, raw=>{
      const href = raw.startsWith('http') ? raw : `https://${raw}`;
      return `<a href="${href}" target="_blank" rel="noopener noreferrer">${esc(raw)}</a>`;
    });
  }

  function firstUrl(text){
    const m = String(text||'').match(/((https?:\/\/|www\.)[^\s]+)/);
    if(!m) return null;
    return m[1].startsWith('http') ? m[1] : `https://${m[1]}`;
  }

  function fmtClockTime(iso){
    const d = new Date(iso);
    return d.toLocaleTimeString([], {hour:'2-digit', minute:'2-digit'});
  }
  function fmtDayLabel(iso){
    const d = new Date(iso), now = new Date();
    const isToday = d.toDateString()===now.toDateString();
    const yest = new Date(now); yest.setDate(now.getDate()-1);
    if(isToday) return 'Today';
    if(d.toDateString()===yest.toDateString()) return 'Yesterday';
    return d.toLocaleDateString([], {weekday:'long', month:'long', day:'numeric'});
  }

  function messageAttachmentsHTML(attachments){
    if(!attachments || !attachments.length) return '';
    return `<div class="msg-attachments">${attachments.map(a=>{
      if(a.kind==='image'){
        return `<a href="${esc(a.file_url)}" target="_blank" class="msg-attachment-image" title="${esc(a.file_name||'')}"><img src="${esc(a.file_url)}" alt="${esc(a.file_name||'')}" loading="lazy"></a>`;
      }
      if(a.kind==='gif'){
        return `<a href="${esc(a.file_url)}" target="_blank" class="msg-attachment-image msg-attachment-gif msg-gif-badge"><img src="${esc(a.file_url)}" alt="GIF" loading="lazy"></a>`;
      }
      return `<a href="${esc(a.file_url)}" target="_blank" download="${esc(a.file_name||'')}" class="msg-attachment-file">
        <span class="msg-attachment-icon">📄</span>
        <span class="msg-attachment-name">${esc(a.file_name||'file')}</span>
        ${a.file_size ? `<span class="muted small">${formatFileSize(a.file_size)}</span>` : ''}
      </a>`;
    }).join('')}</div>`;
  }

  // Cache of already-fetched link previews so re-rendering doesn't refetch.
  const linkPreviewCache = new Map();
  async function attachLinkPreview(container, url){
    if(linkPreviewCache.has(url)){
      renderLinkPreviewInto(container, linkPreviewCache.get(url));
      return;
    }
    try {
      const data = await apiRequest(`/link_preview.php?url=${encodeURIComponent(url)}`);
      linkPreviewCache.set(url, data);
      if(data && (data.title || data.image)) renderLinkPreviewInto(container, data);
    } catch(_) { /* silently skip — a broken preview shouldn't break the chat */ }
  }
  function renderLinkPreviewInto(container, data){
    if(!data || (!data.title && !data.image)) return;
    let domain = '';
    try { domain = new URL(data.url).hostname.replace(/^www\./,''); } catch(_){}
    const card = document.createElement('a');
    card.href = data.url; card.target = '_blank'; card.rel = 'noopener noreferrer';
    card.className = 'link-preview-card';
    card.innerHTML = `
      ${data.image ? `<img class="link-preview-image" src="${esc(data.image)}" loading="lazy" alt="">` : ''}
      <div class="link-preview-body">
        ${data.title ? `<div class="link-preview-title">${esc(data.title)}</div>` : ''}
        ${data.description ? `<div class="link-preview-desc">${esc(data.description)}</div>` : ''}
        <div class="link-preview-domain">${esc(domain)}</div>
      </div>`;
    container.appendChild(card);
  }

  function chatUserFor(msg){
    const me = byId('u1');
    if(msg.user_id === me.backendId) return me;
    return { name: msg.user_name || 'Unknown', avatar: msg.user_avatar, backendId: msg.user_id };
  }

  // The current project's members — used both to highlight @mentions in
  // sent messages and to power the @ autocomplete dropdown in the composer.
  let currentMentionCandidates = [];
  function refreshMentionCandidates(projectId){
    const p = PROJECTS.find(x=>x.id===projectId);
    currentMentionCandidates = p ? p.members.map(id=>byId(id)).filter(Boolean) : [];
  }
  // Task-chat variant: project members (if this task belongs to a project)
  // plus the task's own assignees, so solo tasks (no project) still get a
  // usable @ autocomplete list instead of an always-empty one.
  function refreshTaskMentionCandidates(projectId, taskId){
    const p = PROJECTS.find(x=>x.id===projectId);
    const t = TASKS.find(x=>x.id===taskId);
    const ids = new Set([...(p ? p.members : []), ...(t ? t.assignees : [])]);
    currentMentionCandidates = [...ids].map(id=>byId(id)).filter(Boolean);
  }
  function highlightMentions(escapedText){
    if(!currentMentionCandidates.length) return escapedText;
    const names = [...new Set(currentMentionCandidates.map(u=>u.name).filter(Boolean))].sort((a,b)=>b.length-a.length);
    let result = escapedText;
    names.forEach(name=>{
      const escName = esc(name).replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
      const re = new RegExp('@'+escName+'(?!\\w)','g');
      result = result.replace(re, `<span class="mention-tag">@${esc(name)}</span>`);
    });
    return result;
  }

  // Short one-line description of a message — used both for the reply-quote
  // shown inside a bubble and the "replying to…" preview above the composer.
  function replySnippet(m){
    if(!m) return '';
    if(m.message_type==='sticker') return m.content || '🙂 Sticker';
    if(m.message_type==='gif') return '🎞 GIF';
    if(m.content) return m.content;
    return '📎 Attachment';
  }

  // Renders one message-line's inner content (used both for full groups and single lines).
  function messageBodyHTML(m){
    if(m.message_type==='sticker'){
      return `<div class="msg-sticker">${esc(m.content||'')}</div>`;
    }
    const replyHTML = m.reply_to ? `
      <div class="msg-reply-quote" data-jump-to="${esc(m.reply_to.id)}">
        <span class="msg-reply-quote-author">${esc(m.reply_to.user_name||'Unknown')}</span>
        <span class="msg-reply-quote-text">${esc(replySnippet(m.reply_to))}</span>
      </div>` : '';
    const textHTML = m.content ? `<div class="msg-text">${linkify(highlightMentions(esc(m.content)))}</div>` : '';
    const attHTML = messageAttachmentsHTML(m.attachments);
    const mediaOnly = !m.content && m.attachments && m.attachments.length && !m.reply_to;
    return `<div class="msg-bubble ${mediaOnly?'msg-bubble-media':''}">${replyHTML}${textHTML}${attHTML}</div>`;
  }

  function buildMessageLine(m, showHeader){
    const mine = m.user_id === byId('u1').backendId;
    const wrap = document.createElement('div');
    wrap.className = 'msg-line';
    wrap.dataset.id = m.id;
    wrap.dataset.authorName = chatUserFor(m).name;
    wrap.dataset.snippet = replySnippet(m).slice(0, 140);
    wrap.dataset.messageType = m.message_type;
    wrap.innerHTML = `
      <div class="msg-line-time">${showHeader ? '' : fmtClockTime(m.created_at)}</div>
      <div class="msg-group-body" style="${showHeader?'':'flex:1;'}">${messageBodyHTML(m)}</div>
      <div class="msg-line-actions">
        <button type="button" class="msg-line-action" data-reply-msg="${m.id}" title="Reply">↩</button>
        ${mine ? `<button type="button" class="msg-line-action danger" data-delete-msg="${m.id}" title="Delete">🗑</button>` : ''}
      </div>
    `;
    const url = (m.message_type==='text' && m.content) ? firstUrl(m.content) : null;
    if(url) attachLinkPreview(wrap.querySelector('.msg-group-body'), url);
    return wrap;
  }

  function appendMessageToThread(m, thread){
    const lastGroup = thread.lastElementChild && thread.lastElementChild.classList.contains('msg-group')
      ? thread.lastElementChild : null;
    const sameAuthorAsLast = lastGroup && lastGroup.dataset.userId === (m.user_id || 'null');
    const lastTime = lastGroup ? Number(lastGroup.dataset.lastTs) : 0;
    const closeInTime = (new Date(m.created_at).getTime() - lastTime) < 5*60*1000;

    // Day divider
    const lastDay = thread.dataset.lastDay;
    const thisDay = new Date(m.created_at).toDateString();
    if(lastDay !== thisDay){
      const divider = document.createElement('div');
      divider.className = 'msg-day-divider';
      divider.textContent = fmtDayLabel(m.created_at);
      thread.appendChild(divider);
      thread.dataset.lastDay = thisDay;
    }

    if(sameAuthorAsLast && closeInTime){
      lastGroup.querySelector('.msg-group-body-list').appendChild(buildMessageLine(m, true));
      lastGroup.dataset.lastTs = new Date(m.created_at).getTime();
      return;
    }

    const mine = m.user_id === byId('u1').backendId;
    const user = chatUserFor(m);
    const group = document.createElement('div');
    group.className = 'msg-group' + (mine ? ' mine' : '');
    group.dataset.userId = m.user_id || 'null';
    group.dataset.lastTs = new Date(m.created_at).getTime();
    group.innerHTML = `
      <div class="msg-group-gutter">${avatarHTML(user,'msg-group-avatar')}</div>
      <div style="flex:1; min-width:0;">
        <div class="msg-group-head"><span class="msg-group-author">${esc(user.name)}</span><span class="msg-group-time">${fmtClockTime(m.created_at)}</span></div>
        <div class="msg-group-body-list"></div>
      </div>`;
    group.querySelector('.msg-group-body-list').appendChild(buildMessageLine(m, false));
    thread.appendChild(group);
  }

  async function loadAndRenderMessages(projectId){
    const thread = document.getElementById('pd-msg-thread');
    thread.innerHTML = '<div class="msg-system">Loading conversation…</div>';
    thread.dataset.lastDay = '';
    chatSeenIds = new Set();
    try {
      const data = await apiRequest(`/messages.php?project_id=${encodeURIComponent(projectId)}`);
      thread.innerHTML = '';
      thread.dataset.lastDay = '';
      if(!data.messages.length){
        thread.innerHTML = '<div class="msg-system">No messages yet in #general — say hello 👋</div>';
      } else {
        data.messages.forEach(m=>{ appendMessageToThread(m, thread); chatSeenIds.add(m.id); });
      }
      chatLastTimestamp = data.server_time;
      thread.scrollTop = thread.scrollHeight;
    } catch(err){
      thread.innerHTML = '<div class="msg-system">Could not load the conversation. Check your connection and try again.</div>';
      console.error('Failed to load messages:', err);
    }
  }

  async function pollNewMessages(){
    if(!chatProjectId || !chatLastTimestamp) return;
    try {
      const data = await apiRequest(`/messages.php?project_id=${encodeURIComponent(chatProjectId)}&since=${encodeURIComponent(chatLastTimestamp)}`);
      if(data.messages.length){
        const thread = document.getElementById('pd-msg-thread');
        const wasNearBottom = thread.scrollHeight - thread.scrollTop - thread.clientHeight < 120;
        data.messages.forEach(m=>{
          if(chatSeenIds.has(m.id)) return;
          chatSeenIds.add(m.id);
          appendMessageToThread(m, thread);
        });
        if(wasNearBottom) thread.scrollTop = thread.scrollHeight;
      }
      chatLastTimestamp = data.server_time;
    } catch(err){
      console.error('Chat polling failed:', err);
    }
  }

  function startChatPolling(projectId){
    stopChatPolling();
    chatProjectId = projectId;
    chatPollTimer = setInterval(pollNewMessages, 4000);
  }
  function stopChatPolling(){
    if(chatPollTimer){ clearInterval(chatPollTimer); chatPollTimer = null; }
    chatProjectId = null;
  }

  function renderMembersRail(projectId){
    const p = PROJECTS.find(x=>x.id===projectId);
    const list = document.getElementById('pd-msg-members-list');
    if(!p || !list) return;
    list.innerHTML = p.members.map(id=>{
      const u = byId(id); if(!u) return '';
      return `<div class="msg-member-row">${avatarHTML(u)}<span>${esc(u.name)}</span></div>`;
    }).join('');
  }

  // Entry point called from openProjectDetail() — resets composer state,
  // loads history, starts live polling.
  function initProjectChat(projectId){
    pendingAttachments = [];
    uploadingCount = 0;
    replyingTo = null;
    renderPendingAttachments();
    renderReplyPreview();
    refreshMentionCandidates(projectId);
    renderMembersRail(projectId);
    loadAndRenderMessages(projectId);
    startChatPolling(projectId);
  }

  function renderPendingAttachments(){
    const wrap = document.getElementById('pd-pending-attachments');
    if(!pendingAttachments.length){
      wrap.classList.add('hidden');
      wrap.innerHTML = '';
      return;
    }
    wrap.classList.remove('hidden');
    wrap.innerHTML = pendingAttachments.map((a,i)=>`
      <div class="pending-attachment-chip ${a.uploading?'uploading':''}">
        ${a.kind==='image' ? `<img src="${esc(a.file_url||'')}" alt="">` : `<span class="pending-file-icon">${a.uploading?'⏳':'📄'}</span>`}
        <span class="pending-file-name">${esc(a.file_name)}</span>
        <button type="button" class="pending-remove" data-idx="${i}" title="Remove">✕</button>
      </div>`).join('');
    wrap.querySelectorAll('.pending-remove').forEach(btn=>{
      btn.addEventListener('click', ()=>{
        pendingAttachments.splice(Number(btn.dataset.idx), 1);
        renderPendingAttachments();
      });
    });
  }

  document.getElementById('pd-attach-btn').addEventListener('click', ()=>{
    document.getElementById('pd-file-input').click();
  });
  document.getElementById('pd-file-input').addEventListener('change', async e=>{
    const files = Array.from(e.target.files || []);
    e.target.value = ''; // allow re-selecting the same file later
    for(const file of files){
      if(pendingAttachments.length >= MAX_ATTACHMENTS_PER_MESSAGE){
        toast(`You can attach up to ${MAX_ATTACHMENTS_PER_MESSAGE} files per message.`);
        break;
      }
      if(file.size > MAX_ATTACHMENT_BYTES){
        toast(`"${file.name}" is over 15MB — skipped.`);
        continue;
      }
      const placeholder = { file_name: file.name, file_url:'', file_type: file.type, file_size: file.size, kind: file.type.startsWith('image/')?'image':'file', uploading:true };
      pendingAttachments.push(placeholder);
      renderPendingAttachments();
      uploadingCount++;
      try {
        const form = new FormData();
        form.append('file', file);
        const res = await fetch(API_BASE + '/chat_upload.php', { method:'POST', credentials:'include', body: form });
        const data = await res.json();
        if(!res.ok) throw new Error(data.error || 'Upload failed');
        Object.assign(placeholder, data, {uploading:false});
      } catch(err){
        toast(`Could not upload "${file.name}": ${err.message}`);
        const idx = pendingAttachments.indexOf(placeholder);
        if(idx>-1) pendingAttachments.splice(idx,1);
      } finally {
        uploadingCount--;
        renderPendingAttachments();
      }
    }
  });

  // Generic popover toggle for the sticker/GIF buttons — only one open at a time.
  function wirePopover(btnId, popoverId){
    const btn = document.getElementById(btnId);
    const pop = document.getElementById(popoverId);
    btn.addEventListener('click', e=>{
      e.stopPropagation();
      const willOpen = pop.classList.contains('hidden');
      document.querySelectorAll('.msg-popover').forEach(p=>p.classList.add('hidden'));
      if(willOpen) pop.classList.remove('hidden');
    });
    pop.addEventListener('click', e=> e.stopPropagation());
  }
  wirePopover('pd-sticker-btn','pd-sticker-picker');
  wirePopover('pd-gif-btn','pd-gif-picker');
  document.getElementById('pd-member-toggle').addEventListener('click', ()=>{
    document.getElementById('pd-msg-members').classList.toggle('mobile-visible');
  });
  document.addEventListener('click', ()=> document.querySelectorAll('.msg-popover').forEach(p=>p.classList.add('hidden')));

  const stickerPicker = document.querySelector('#pd-sticker-picker .sticker-picker');
  stickerPicker.innerHTML = STICKERS.map(s=>`<button type="button" class="sticker-option">${s}</button>`).join('');
  stickerPicker.querySelectorAll('.sticker-option').forEach(btn=>{
    btn.addEventListener('click', async ()=>{
      if(!activeProjectId) return;
      document.getElementById('pd-sticker-picker').classList.add('hidden');
      await sendChatMessage({ message_type:'sticker', content: btn.textContent });
    });
  });

  // ---- GIF search (GIPHY) ----
  async function searchGifs(query){
    const results = document.getElementById('pd-gif-results');
    if(!GIPHY_API_KEY){
      results.innerHTML = '<div class="gif-picker-empty">GIF search needs a free GIPHY API key — see the GIPHY_API_KEY constant near the top of the chat section in script.js.</div>';
      return;
    }
    results.innerHTML = '<div class="gif-picker-empty">Searching…</div>';
    try {
      const endpoint = query
        ? `https://api.giphy.com/v1/gifs/search?api_key=${GIPHY_API_KEY}&q=${encodeURIComponent(query)}&limit=24&rating=pg-13`
        : `https://api.giphy.com/v1/gifs/trending?api_key=${GIPHY_API_KEY}&limit=24&rating=pg-13`;
      const res = await fetch(endpoint);
      const data = await res.json();
      const gifs = (data.data||[]).map(r=>({
        preview: r.images?.fixed_width_small?.url || r.images?.fixed_width?.url,
        full: r.images?.original?.url,
      })).filter(g=>g.full && g.preview);
      if(!gifs.length){
        results.innerHTML = '<div class="gif-picker-empty">No GIFs found.</div>';
        return;
      }
      results.innerHTML = gifs.map(g=>`<button type="button" class="gif-result"><img src="${esc(g.preview)}" loading="lazy" alt="GIF"></button>`).join('');
      results.querySelectorAll('.gif-result').forEach((btn,i)=>{
        btn.addEventListener('click', async ()=>{
          if(!activeProjectId) return;
          document.getElementById('pd-gif-picker').classList.add('hidden');
          await sendChatMessage({ message_type:'gif', attachments:[{ kind:'gif', file_url: gifs[i].full, file_name:'gif', file_type:'image/gif' }] });
        });
      });
    } catch(err){
      results.innerHTML = '<div class="gif-picker-empty">GIF search failed — try again.</div>';
      console.error('Tenor search failed:', err);
    }
  }
  document.getElementById('pd-gif-search').addEventListener('input', e=>{
    clearTimeout(gifSearchDebounce);
    const q = e.target.value.trim();
    gifSearchDebounce = setTimeout(()=> searchGifs(q), 350);
  });
  document.getElementById('pd-gif-btn').addEventListener('click', ()=>{
    if(!document.getElementById('pd-gif-results').children.length) searchGifs('');
  });

  function renderReplyPreview(){
    const bar = document.getElementById('pd-reply-preview');
    if(!replyingTo){ bar.classList.add('hidden'); return; }
    bar.classList.remove('hidden');
    document.getElementById('pd-reply-preview-name').textContent = replyingTo.user_name || 'Unknown';
    document.getElementById('pd-reply-preview-text').textContent = replySnippet(replyingTo);
  }
  document.getElementById('pd-reply-cancel').addEventListener('click', ()=>{
    replyingTo = null;
    renderReplyPreview();
  });

  // Shared "send" used by text, stickers, and GIFs — posts to messages.php and
  // appends the server's own copy of the message immediately (no need to wait
  // for the next poll to see your own message).
  async function sendChatMessage(payload){
    if(!activeProjectId) return;
    const body = { project_id: activeProjectId, ...payload };
    if(replyingTo) body.reply_to_id = replyingTo.id;
    try {
      const saved = await apiRequest('/messages.php', {
        method:'POST',
        body: JSON.stringify(body),
      });
      chatSeenIds.add(saved.id);
      appendMessageToThread(saved, document.getElementById('pd-msg-thread'));
      document.getElementById('pd-msg-thread').scrollTop = document.getElementById('pd-msg-thread').scrollHeight;
      replyingTo = null;
      renderReplyPreview();
    } catch(err){
      toast(err.message || 'Could not send message.');
    }
  }

  document.getElementById('pd-msg-composer').addEventListener('submit', async e=>{
    e.preventDefault();
    const input = document.getElementById('pd-msg-input');
    const text = input.value.trim();
    if(uploadingCount > 0){
      toast('Still uploading attachments — one sec.');
      return;
    }
    if((!text && !pendingAttachments.length) || !activeProjectId) return;
    const attachments = pendingAttachments.map(({file_name,file_url,file_type,file_size,kind})=>({file_name,file_url,file_type,file_size,kind}));
    input.value = '';
    pendingAttachments = [];
    renderPendingAttachments();
    await sendChatMessage({ message_type:'text', content: text, attachments });
  });

  /* ---- @mention autocomplete ---- */
  const msgInput = document.getElementById('pd-msg-input');
  const mentionDropdown = document.getElementById('pd-mention-dropdown');

  // Looks at the text immediately before the caret; if it looks like
  // "@partialname" with no space yet, returns the partial query and where
  // the "@" started. Otherwise returns null (not currently typing a mention).
  function currentMentionQuery(){
    const val = msgInput.value;
    const pos = msgInput.selectionStart;
    const uptoCursor = val.slice(0, pos);
    const m = uptoCursor.match(/(?:^|\s)@([A-Za-z0-9._-]*)$/);
    if(!m) return null;
    return { query: m[1], start: pos - m[1].length - 1 };
  }
  function closeMentionDropdown(){
    mentionDropdown.classList.add('hidden');
    mentionDropdown.innerHTML = '';
    mentionActiveIndex = -1;
  }
  function renderMentionActive(){
    mentionDropdown.querySelectorAll('.mention-option').forEach((el,i)=> el.classList.toggle('active', i===mentionActiveIndex));
  }
  function insertMention(name){
    const ctx = currentMentionQuery();
    if(!ctx) return;
    const val = msgInput.value;
    const before = val.slice(0, ctx.start);
    const after = val.slice(msgInput.selectionStart);
    const insertion = '@'+name+' ';
    msgInput.value = before + insertion + after;
    const newPos = (before+insertion).length;
    msgInput.setSelectionRange(newPos, newPos);
    closeMentionDropdown();
    msgInput.focus();
  }
  function updateMentionDropdown(){
    const ctx = currentMentionQuery();
    if(!ctx || !currentMentionCandidates.length){ closeMentionDropdown(); return; }
    const q = ctx.query.toLowerCase();
    const matches = currentMentionCandidates.filter(u=>u.name && u.name.toLowerCase().includes(q)).slice(0,8);
    if(!matches.length){ closeMentionDropdown(); return; }
    mentionActiveIndex = 0;
    mentionDropdown.dataset.matches = JSON.stringify(matches.map(u=>u.name));
    mentionDropdown.innerHTML = matches.map((u,i)=>`
      <div class="mention-option ${i===0?'active':''}" data-idx="${i}">${avatarHTML(u,'avatar-sm')}<span>${esc(u.name)}</span></div>
    `).join('');
    mentionDropdown.classList.remove('hidden');
    mentionDropdown.querySelectorAll('.mention-option').forEach((opt,i)=>{
      opt.addEventListener('mousedown', ev=>{ ev.preventDefault(); insertMention(matches[i].name); });
    });
  }
  msgInput.addEventListener('input', updateMentionDropdown);
  msgInput.addEventListener('keydown', e=>{
    if(mentionDropdown.classList.contains('hidden')) return;
    const matches = JSON.parse(mentionDropdown.dataset.matches || '[]');
    if(e.key==='ArrowDown'){ e.preventDefault(); mentionActiveIndex = Math.min(mentionActiveIndex+1, matches.length-1); renderMentionActive(); }
    else if(e.key==='ArrowUp'){ e.preventDefault(); mentionActiveIndex = Math.max(mentionActiveIndex-1, 0); renderMentionActive(); }
    else if(e.key==='Enter' || e.key==='Tab'){ if(matches[mentionActiveIndex]){ e.preventDefault(); insertMention(matches[mentionActiveIndex]); } }
    else if(e.key==='Escape'){ closeMentionDropdown(); }
  });
  document.addEventListener('click', e=>{
    if(!mentionDropdown.contains(e.target) && e.target!==msgInput) closeMentionDropdown();
  });

  // Single delegated click handler for everything inside the message thread:
  // starting a reply, jumping to the original message from a quote, and
  // deleting your own message.
  document.getElementById('pd-msg-thread').addEventListener('click', async e=>{
    const replyBtn = e.target.closest('[data-reply-msg]');
    if(replyBtn){
      const line = replyBtn.closest('.msg-line');
      replyingTo = {
        id: line.dataset.id,
        user_name: line.dataset.authorName,
        content: line.dataset.snippet,
        message_type: line.dataset.messageType,
      };
      renderReplyPreview();
      document.getElementById('pd-msg-input').focus();
      return;
    }

    const jump = e.target.closest('[data-jump-to]');
    if(jump){
      const target = document.querySelector(`.msg-line[data-id="${CSS.escape(jump.dataset.jumpTo)}"]`);
      if(target){
        target.scrollIntoView({behavior:'smooth', block:'center'});
        const bubble = target.querySelector('.msg-bubble, .msg-sticker');
        if(bubble){
          bubble.classList.add('msg-flash');
          setTimeout(()=> bubble.classList.remove('msg-flash'), 1200);
        }
      } else {
        toast("Can't find that message — try scrolling up.");
      }
      return;
    }

    const delBtn = e.target.closest('[data-delete-msg]');
    if(delBtn){
      const id = delBtn.dataset.deleteMsg;
      const line = delBtn.closest('.msg-line');
      try {
        await apiRequest(`/messages.php?id=${encodeURIComponent(id)}`, { method:'DELETE' });
        line.querySelector('.msg-group-body').innerHTML = '<div class="msg-deleted">Message deleted</div>';
        line.querySelectorAll('.msg-line-actions').forEach(a=>a.remove());
      } catch(err){
        toast(err.message || 'Could not delete message.');
      }
    }
  });

  /* ==========================================================================
     Task modal — Discussion
     This is its own channel, completely separate from any project's general
     Discussion tab (see api/messages.php + schema.sql: a channel is either
     keyed by project_id OR by task_id, never both). Every task gets exactly
     one chat of its own — whether or not it belongs to a project — and that
     chat is never merged into the parent project's overall discussion.
     This is what the task's Comments section used to fake with an in-memory
     t.comments array; it now shows/persists real shared messages instead.
     Kept as its own lightweight instance (own state, own DOM ids) rather
     than reusing the pd-* globals above, because the task modal's markup is
     torn down and rebuilt every time it opens — sharing one poll timer /
     seen-id set between two live surfaces would make them fight over the
     same state. Stickers and GIF search aren't duplicated here to keep this
     compact; text, attachments, replies, @mentions, link previews, and
     delete all work the same as the full tab.
     ========================================================================== */
  let tmPendingAttachments = [];
  let tmUploadingCount = 0;
  let tmChatPollTimer = null;
  let tmChatLastTimestamp = null;
  let tmChatSeenIds = new Set();
  let tmChatTaskId = null;
  let tmReplyingTo = null;
  let tmMentionActiveIndex = -1;

  async function loadAndRenderTaskMessages(taskId){
    const thread = document.getElementById('tm-msg-thread');
    if(!thread) return;
    thread.innerHTML = '<div class="msg-system">Loading conversation…</div>';
    thread.dataset.lastDay = '';
    tmChatSeenIds = new Set();
    try {
      const data = await apiRequest(`/messages.php?task_id=${encodeURIComponent(taskId)}`);
      thread.innerHTML = '';
      thread.dataset.lastDay = '';
      if(!data.messages.length){
        thread.innerHTML = `<div class="msg-empty-state">
          <div class="msg-empty-icon">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 11.5a8.38 8.38 0 01-.9 3.8 8.5 8.5 0 01-7.6 4.7 8.38 8.38 0 01-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 01-.9-3.8 8.5 8.5 0 014.7-7.6 8.38 8.38 0 013.8-.9h.5a8.48 8.48 0 018 8v.5z"/></svg>
          </div>
          <div class="msg-empty-title">No comments yet — say hello 👋</div>
          <div class="msg-empty-sub">Be the first to start the conversation.</div>
        </div>`;
      } else {
        data.messages.forEach(m=>{ appendMessageToThread(m, thread); tmChatSeenIds.add(m.id); });
      }
      tmChatLastTimestamp = data.server_time;
      thread.scrollTop = thread.scrollHeight;
    } catch(err){
      thread.innerHTML = '<div class="msg-system">Could not load the conversation. Check your connection and try again.</div>';
      console.error('Failed to load task discussion:', err);
    }
  }

  async function pollNewTaskMessages(){
    if(!tmChatTaskId || !tmChatLastTimestamp) return;
    const thread = document.getElementById('tm-msg-thread');
    if(!thread){ stopTaskChatPolling(); return; } // modal closed without going through closeModal
    try {
      const data = await apiRequest(`/messages.php?task_id=${encodeURIComponent(tmChatTaskId)}&since=${encodeURIComponent(tmChatLastTimestamp)}`);
      if(data.messages.length){
        const wasNearBottom = thread.scrollHeight - thread.scrollTop - thread.clientHeight < 120;
        data.messages.forEach(m=>{
          if(tmChatSeenIds.has(m.id)) return;
          tmChatSeenIds.add(m.id);
          appendMessageToThread(m, thread);
        });
        if(wasNearBottom) thread.scrollTop = thread.scrollHeight;
      }
      tmChatLastTimestamp = data.server_time;
    } catch(err){
      console.error('Task discussion polling failed:', err);
    }
  }

  function startTaskChatPolling(taskId){
    stopTaskChatPolling();
    tmChatTaskId = taskId;
    tmChatPollTimer = setInterval(pollNewTaskMessages, 4000);
  }
  function stopTaskChatPolling(){
    if(tmChatPollTimer){ clearInterval(tmChatPollTimer); tmChatPollTimer = null; }
    tmChatTaskId = null;
    // The project Discussion tab (if open underneath) shares the same
    // mention-candidate list — restore it now that the task modal's own
    // (possibly task/assignee-based) candidate list is going away.
    if(activeProjectId) refreshMentionCandidates(activeProjectId);
  }

  function renderTaskPendingAttachments(){
    const wrap = document.getElementById('tm-pending-attachments');
    if(!wrap) return;
    if(!tmPendingAttachments.length){
      wrap.classList.add('hidden');
      wrap.innerHTML = '';
      return;
    }
    wrap.classList.remove('hidden');
    wrap.innerHTML = tmPendingAttachments.map((a,i)=>`
      <div class="pending-attachment-chip ${a.uploading?'uploading':''}">
        ${a.kind==='image' ? `<img src="${esc(a.file_url||'')}" alt="">` : `<span class="pending-file-icon">${a.uploading?'⏳':'📄'}</span>`}
        <span class="pending-file-name">${esc(a.file_name)}</span>
        <button type="button" class="pending-remove" data-idx="${i}" title="Remove">✕</button>
      </div>`).join('');
    wrap.querySelectorAll('.pending-remove').forEach(btn=>{
      btn.addEventListener('click', ()=>{
        tmPendingAttachments.splice(Number(btn.dataset.idx), 1);
        renderTaskPendingAttachments();
      });
    });
  }

  function renderTaskReplyPreview(){
    const bar = document.getElementById('tm-reply-preview');
    if(!bar) return;
    if(!tmReplyingTo){ bar.classList.add('hidden'); return; }
    bar.classList.remove('hidden');
    document.getElementById('tm-reply-preview-name').textContent = tmReplyingTo.user_name || 'Unknown';
    document.getElementById('tm-reply-preview-text').textContent = replySnippet(tmReplyingTo);
  }

  async function sendTaskChatMessage(taskId, taskTitle, projectId, payload){
    const body = { task_id: taskId, ...payload };
    if(tmReplyingTo) body.reply_to_id = tmReplyingTo.id;
    try {
      const saved = await apiRequest('/messages.php', { method:'POST', body: JSON.stringify(body) });
      tmChatSeenIds.add(saved.id);
      const thread = document.getElementById('tm-msg-thread');
      appendMessageToThread(saved, thread);
      thread.scrollTop = thread.scrollHeight;
      tmReplyingTo = null;
      renderTaskReplyPreview();
      // projectId is only for tagging the activity-log entry (this task may
      // or may not belong to a project) — it has no bearing on which chat
      // channel the message was actually posted to (that's taskId, above).
      logActivity(`commented on "${taskTitle}"`, projectId ? {project:projectId} : {});
      if(payload.content && payload.content.includes('@')) addNotification('mention', `You mentioned someone in a comment on "${taskTitle}".`);
    } catch(err){
      toast(err.message || 'Could not send message.');
    }
  }

  // Entry point called from openTaskModal() every time it opens — the modal's
  // markup is rebuilt from scratch each time, so this wires a fresh composer
  // and (re)starts loading + polling this task's own channel (never the
  // parent project's channel, even if projectId is set).
  function initTaskChat(projectId, taskId){
    tmPendingAttachments = [];
    tmUploadingCount = 0;
    tmReplyingTo = null;
    tmMentionActiveIndex = -1;
    renderTaskPendingAttachments();
    renderTaskReplyPreview();
    // Mention candidates: project members if this task belongs to a project,
    // plus its own assignees either way (covers solo tasks with no project).
    refreshTaskMentionCandidates(projectId, taskId);
    loadAndRenderTaskMessages(taskId);
    startTaskChatPolling(taskId);

    const taskTitle = (TASKS.find(x=>x.id===taskId) || {}).title || 'this task';

    const attachBtn = document.getElementById('tm-attach-btn');
    const fileInput = document.getElementById('tm-file-input');
    attachBtn.addEventListener('click', ()=> fileInput.click());
    fileInput.addEventListener('change', async e=>{
      const files = Array.from(e.target.files || []);
      e.target.value = '';
      for(const file of files){
        if(tmPendingAttachments.length >= MAX_ATTACHMENTS_PER_MESSAGE){
          toast(`You can attach up to ${MAX_ATTACHMENTS_PER_MESSAGE} files per message.`);
          break;
        }
        if(file.size > MAX_ATTACHMENT_BYTES){
          toast(`"${file.name}" is over 15MB — skipped.`);
          continue;
        }
        const placeholder = { file_name: file.name, file_url:'', file_type: file.type, file_size: file.size, kind: file.type.startsWith('image/')?'image':'file', uploading:true };
        tmPendingAttachments.push(placeholder);
        renderTaskPendingAttachments();
        tmUploadingCount++;
        try {
          const form = new FormData();
          form.append('file', file);
          const res = await fetch(API_BASE + '/chat_upload.php', { method:'POST', credentials:'include', body: form });
          const data = await res.json();
          if(!res.ok) throw new Error(data.error || 'Upload failed');
          Object.assign(placeholder, data, {uploading:false});
        } catch(err){
          toast(`Could not upload "${file.name}": ${err.message}`);
          const idx = tmPendingAttachments.indexOf(placeholder);
          if(idx>-1) tmPendingAttachments.splice(idx,1);
        } finally {
          tmUploadingCount--;
          renderTaskPendingAttachments();
        }
      }
    });

    document.getElementById('tm-reply-cancel').addEventListener('click', ()=>{
      tmReplyingTo = null;
      renderTaskReplyPreview();
    });

    document.getElementById('tm-msg-composer').addEventListener('submit', async e=>{
      e.preventDefault();
      const input = document.getElementById('tm-msg-input');
      const text = input.value.trim();
      if(tmUploadingCount > 0){
        toast('Still uploading attachments — one sec.');
        return;
      }
      if(!text && !tmPendingAttachments.length) return;
      const attachments = tmPendingAttachments.map(({file_name,file_url,file_type,file_size,kind})=>({file_name,file_url,file_type,file_size,kind}));
      input.value = '';
      tmPendingAttachments = [];
      renderTaskPendingAttachments();
      await sendTaskChatMessage(taskId, taskTitle, projectId, { message_type:'text', content: text, attachments });
    });

    /* ---- @mention autocomplete (task composer) ---- */
    const msgInput = document.getElementById('tm-msg-input');
    const mentionDropdown = document.getElementById('tm-mention-dropdown');
    function currentMentionQuery(){
      const val = msgInput.value;
      const pos = msgInput.selectionStart;
      const uptoCursor = val.slice(0, pos);
      const m = uptoCursor.match(/(?:^|\s)@([A-Za-z0-9._-]*)$/);
      if(!m) return null;
      return { query: m[1], start: pos - m[1].length - 1 };
    }
    function closeMentionDropdown(){
      mentionDropdown.classList.add('hidden');
      mentionDropdown.innerHTML = '';
      tmMentionActiveIndex = -1;
    }
    function renderMentionActive(){
      mentionDropdown.querySelectorAll('.mention-option').forEach((el,i)=> el.classList.toggle('active', i===tmMentionActiveIndex));
    }
    function insertMention(name){
      const ctx = currentMentionQuery();
      if(!ctx) return;
      const val = msgInput.value;
      const before = val.slice(0, ctx.start);
      const after = val.slice(msgInput.selectionStart);
      const insertion = '@'+name+' ';
      msgInput.value = before + insertion + after;
      const newPos = (before+insertion).length;
      msgInput.setSelectionRange(newPos, newPos);
      closeMentionDropdown();
      msgInput.focus();
    }
    function updateMentionDropdown(){
      const ctx = currentMentionQuery();
      if(!ctx || !currentMentionCandidates.length){ closeMentionDropdown(); return; }
      const q = ctx.query.toLowerCase();
      const matches = currentMentionCandidates.filter(u=>u.name && u.name.toLowerCase().includes(q)).slice(0,8);
      if(!matches.length){ closeMentionDropdown(); return; }
      tmMentionActiveIndex = 0;
      mentionDropdown.dataset.matches = JSON.stringify(matches.map(u=>u.name));
      mentionDropdown.innerHTML = matches.map((u,i)=>`
        <div class="mention-option ${i===0?'active':''}" data-idx="${i}">${avatarHTML(u,'avatar-sm')}<span>${esc(u.name)}</span></div>
      `).join('');
      mentionDropdown.classList.remove('hidden');
      mentionDropdown.querySelectorAll('.mention-option').forEach((opt,i)=>{
        opt.addEventListener('mousedown', ev=>{ ev.preventDefault(); insertMention(matches[i].name); });
      });
    }
    msgInput.addEventListener('input', updateMentionDropdown);
    msgInput.addEventListener('keydown', e=>{
      if(mentionDropdown.classList.contains('hidden')) return;
      const matches = JSON.parse(mentionDropdown.dataset.matches || '[]');
      if(e.key==='ArrowDown'){ e.preventDefault(); tmMentionActiveIndex = Math.min(tmMentionActiveIndex+1, matches.length-1); renderMentionActive(); }
      else if(e.key==='ArrowUp'){ e.preventDefault(); tmMentionActiveIndex = Math.max(tmMentionActiveIndex-1, 0); renderMentionActive(); }
      else if(e.key==='Enter' || e.key==='Tab'){ if(matches[tmMentionActiveIndex]){ e.preventDefault(); insertMention(matches[tmMentionActiveIndex]); } }
      else if(e.key==='Escape'){ closeMentionDropdown(); }
    });

    // Delegated click handler for reply / jump-to-quote / delete inside this thread.
    document.getElementById('tm-msg-thread').addEventListener('click', async e=>{
      const replyBtn = e.target.closest('[data-reply-msg]');
      if(replyBtn){
        const line = replyBtn.closest('.msg-line');
        tmReplyingTo = {
          id: line.dataset.id,
          user_name: line.dataset.authorName,
          content: line.dataset.snippet,
          message_type: line.dataset.messageType,
        };
        renderTaskReplyPreview();
        document.getElementById('tm-msg-input').focus();
        return;
      }

      const jump = e.target.closest('[data-jump-to]');
      if(jump){
        const target = document.querySelector(`#tm-msg-thread .msg-line[data-id="${CSS.escape(jump.dataset.jumpTo)}"]`);
        if(target){
          target.scrollIntoView({behavior:'smooth', block:'center'});
          const bubble = target.querySelector('.msg-bubble, .msg-sticker');
          if(bubble){
            bubble.classList.add('msg-flash');
            setTimeout(()=> bubble.classList.remove('msg-flash'), 1200);
          }
        } else {
          toast("Can't find that message — try scrolling up.");
        }
        return;
      }

      const delBtn = e.target.closest('[data-delete-msg]');
      if(delBtn){
        const id = delBtn.dataset.deleteMsg;
        const line = delBtn.closest('.msg-line');
        try {
          await apiRequest(`/messages.php?id=${encodeURIComponent(id)}`, { method:'DELETE' });
          line.querySelector('.msg-group-body').innerHTML = '<div class="msg-deleted">Message deleted</div>';
          line.querySelectorAll('.msg-line-actions').forEach(a=>a.remove());
        } catch(err){
          toast(err.message || 'Could not delete message.');
        }
      }
    });
  }

  // Bound once, ever — looks up the task composer's current mention dropdown
  // fresh on every click rather than closing over a specific (possibly
  // stale/removed) DOM node, since the task modal's markup gets rebuilt each
  // time it opens.
  document.addEventListener('click', e=>{
    const dropdown = document.getElementById('tm-mention-dropdown');
    const input = document.getElementById('tm-msg-input');
    if(dropdown && !dropdown.classList.contains('hidden') && !dropdown.contains(e.target) && e.target!==input){
      dropdown.classList.add('hidden');
      dropdown.innerHTML = '';
      tmMentionActiveIndex = -1;
    }
  });

  /* ==========================================================================
     Admin panel — everything below reads straight from PEOPLE/PROJECTS/TASKS/
     ACTIVITY_LOG, which are themselves populated from the API. Nothing here
     is mock data; "Manage" opens a real modal backed by people.php.
     ========================================================================== */
  const ROLE_PERMS = {
    Admin:  ['Manage Users','Manage Departments','Create/Edit/Delete Projects','Manage Permissions','View Reports','View Audit Log'],
    Member: ['Create Projects','Join Projects','Create/Assign Tasks','Upload Files','Update Status','Comment & Mention'],
  };

  function renderAdmin(){
    document.getElementById('admin-users').innerHTML = `
      <div class="panel-head" style="margin-bottom:14px;"><h3>Users</h3><button class="btn btn-primary btn-sm" id="admin-new-user-btn">+ New user</button></div>
      <table class="admin-table"><thead><tr><th>User</th><th>Department</th><th>Role</th><th>Status</th><th></th></tr></thead>
      <tbody>${PEOPLE.map(p=>`
        <tr><td><div class="admin-user-cell">${avatarHTML(p,'avatar-sm')}<div><strong>${esc(p.name)}</strong><div class="muted small">${esc(p.username || '')}</div></div></div></td>
        <td>${esc(p.dept)}</td>
        <td><span class="chip ${p.role==='Admin'?'role-chip-admin':''}">${esc(p.role)}</span></td>
        <td><span class="chip ${p.active===false?'chip-danger':'chip-success'}">${p.active===false?'Inactive':'Active'}</span></td>
        <td><button class="btn btn-secondary btn-sm" data-manage-user="${p.id}">Manage</button></td></tr>`).join('')}
      </tbody></table>`;
    document.getElementById('admin-new-user-btn').addEventListener('click', ()=> openNewUserModal());
    document.querySelectorAll('[data-manage-user]').forEach(btn=>{
      btn.addEventListener('click', ()=> openManageUserModal(btn.dataset.manageUser));
    });

    const unassignedCount = PEOPLE.filter(p=> !DEPARTMENTS.includes(p.dept)).length;
    const depts = unassignedCount ? [...DEPARTMENTS, 'Unassigned'] : DEPARTMENTS;
    document.getElementById('admin-departments').innerHTML = `<div class="dept-grid">
      ${depts.map(d=>{
        const members = d==='Unassigned' ? PEOPLE.filter(p=> !DEPARTMENTS.includes(p.dept)) : PEOPLE.filter(p=>p.dept===d);
        return `<div class="dept-card"><h3>${d}</h3><p class="muted small">${members.length} member${members.length===1?'':'s'}</p>
        ${members.length ? `<div class="avatar-group" style="margin-top:12px;">${members.map(p=>avatarHTML(p)).join('')}</div>` : ''}</div>`;
      }).join('')}
    </div>`;

    // Built from whatever roles actually exist among real users, not a fixed list.
    const rolesPresent = [...new Set(PEOPLE.map(p=>p.role || 'Member'))];
    if(!rolesPresent.includes('Admin')) rolesPresent.unshift('Admin');
    if(!rolesPresent.includes('Member')) rolesPresent.push('Member');
    document.getElementById('admin-roles').innerHTML = rolesPresent.map(role=>{
      const members = PEOPLE.filter(p=>(p.role||'Member')===role);
      const perms = ROLE_PERMS[role] || ROLE_PERMS.Member;
      return `<div class="role-card">
        <h3>${esc(role)}</h3>
        <p class="muted small">${members.length} user${members.length===1?'':'s'} · ${role==='Admin' ? 'Full workspace control.' : 'Can operate within assigned projects.'}</p>
        ${members.length ? `<div class="avatar-group" style="margin:10px 0;">${members.map(p=>avatarHTML(p)).join('')}</div>` : ''}
        <div class="perm-tags">${perms.map(p=>`<span class="chip">${p}</span>`).join('')}</div>
      </div>`;
    }).join('');

    document.getElementById('admin-logs').innerHTML = auditLogPanelHTML(ACTIVITY_LOG);
  }
  document.querySelectorAll('#admin-tabs .tab').forEach(tab=>{
    tab.addEventListener('click', ()=>{
      document.querySelectorAll('#admin-tabs .tab').forEach(t=>t.classList.remove('active'));
      tab.classList.add('active');
      document.querySelectorAll('.admin-panel').forEach(p=>p.classList.remove('active'));
      document.getElementById('admin-'+tab.dataset.adminTab).classList.add('active');
    });
  });

  /* ---------------- Manage user modal (Admin only) ---------------- */
  let manageUserTargetId = null;
  function openManageUserModal(userId){
    const u = byId(userId);
    if(!u) return;
    manageUserTargetId = userId;
    const isSelf = userId === 'u1';

    document.getElementById('mu-user-head').innerHTML = `
      ${avatarHTML(u,'avatar-sm')}
      <div><strong>${esc(u.name)}</strong><div class="muted small">${esc(u.username || '')}</div></div>`;

    const roleSelect = document.getElementById('mu-role');
    roleSelect.value = u.role === 'Admin' ? 'Admin' : 'Member';
    roleSelect.disabled = isSelf; // an admin can't demote themselves

    const activeCheckbox = document.getElementById('mu-active');
    activeCheckbox.checked = u.active !== false;
    activeCheckbox.disabled = isSelf; // an admin can't deactivate themselves

    const deptSelect = document.getElementById('mu-department');
    const knownDepts = [...new Set([...DEPARTMENTS, u.dept].filter(d => d && d !== 'Unassigned'))];
    deptSelect.innerHTML = '<option value="">Unassigned</option>' + knownDepts.map(d=>`<option value="${esc(d)}" ${d===u.dept?'selected':''}>${esc(d)}</option>`).join('');

    const errorBox = document.getElementById('mu-error');
    errorBox.classList.add('hidden');
    errorBox.textContent = '';

    const deleteBtn = document.getElementById('mu-delete-btn');
    deleteBtn.classList.toggle('hidden', isSelf);

    openModal('manage-user-modal-overlay');
  }

  document.getElementById('manage-user-form').addEventListener('submit', async e=>{
    e.preventDefault();
    const userId = manageUserTargetId;
    const u = byId(userId);
    if(!u) return;
    const errorBox = document.getElementById('mu-error');
    errorBox.classList.add('hidden');

    const newRole = document.getElementById('mu-role').value;
    const newDept = document.getElementById('mu-department').value || null;
    const newActive = document.getElementById('mu-active').checked;
    const saveBtn = document.getElementById('mu-save-btn');
    saveBtn.disabled = true;
    saveBtn.textContent = 'Saving…';
    try {
      const updated = await apiRequest(`/people.php?id=${apiId(userId)}`, {
        method: 'PUT',
        body: JSON.stringify({ role: newRole, department: newDept, is_active: newActive }),
      });
      const roleChanged = u.role !== updated.role;
      const deptChanged = u.dept !== (updated.department || 'Unassigned');
      const activeChanged = (u.active !== false) !== updated.is_active;
      u.role = updated.role || 'Member';
      u.dept = updated.department || 'Unassigned';
      u.active = updated.is_active !== false;
      closeModal('manage-user-modal-overlay');
      renderAdmin();
      toast(`${u.name}'s account updated.`);
      if(roleChanged) logActivity(`changed ${u.name}'s role to ${u.role}`);
      if(deptChanged) logActivity(`moved ${u.name} to ${u.dept}`);
      if(activeChanged) logActivity(u.active ? `reactivated ${u.name}'s account` : `deactivated ${u.name}'s account`);
    } catch(err){
      errorBox.textContent = err.message || 'Could not update this user.';
      errorBox.classList.remove('hidden');
    } finally {
      saveBtn.disabled = false;
      saveBtn.textContent = 'Save changes';
    }
  });

  document.getElementById('mu-delete-btn').addEventListener('click', async ()=>{
    const userId = manageUserTargetId;
    const u = byId(userId);
    if(!u || userId==='u1') return;
    const okDeleteUser = await showConfirm(`This can't be undone — if you just want to block their login, uncheck "Account active" and save instead.`, {title:`Delete ${u.name}'s account?`, confirmText:'Delete account', tone:'danger'});
    if(!okDeleteUser) return;
    try {
      await apiRequest(`/people.php?id=${apiId(userId)}`, { method: 'DELETE' });
      const idx = PEOPLE.findIndex(p=>p.id===userId);
      if(idx>-1) PEOPLE.splice(idx,1);
      closeModal('manage-user-modal-overlay');
      renderAdmin();
      populateTaskFormSelects();
      toast(`${u.name}'s account was deleted.`);
      logActivity(`removed ${u.name} from the workspace`);
    } catch(err){
      toast(err.message || 'Could not delete this user.');
    }
  });

  /* ---------------- New user modal (Admin only) ---------------- */
  function openNewUserModal(){
    const form = document.getElementById('new-user-form');
    form.reset();
    const deptSelect = document.getElementById('nu-department');
    deptSelect.innerHTML = '<option value="">Unassigned</option>' + DEPARTMENTS.map(d=>`<option value="${esc(d)}">${esc(d)}</option>`).join('');
    const errorBox = document.getElementById('nu-error');
    errorBox.classList.add('hidden');
    errorBox.textContent = '';
    openModal('new-user-modal-overlay');
  }

  document.getElementById('new-user-form').addEventListener('submit', async e=>{
    e.preventDefault();
    const name = document.getElementById('nu-name').value.trim();
    const username = document.getElementById('nu-username').value.trim();
    const password = document.getElementById('nu-password').value;
    const role = document.getElementById('nu-role').value;
    const department = document.getElementById('nu-department').value || null;
    const errorBox = document.getElementById('nu-error');
    errorBox.classList.add('hidden');

    if(password.length < 6){
      errorBox.textContent = 'Password must be at least 6 characters.';
      errorBox.classList.remove('hidden');
      return;
    }

    const saveBtn = document.getElementById('nu-save-btn');
    saveBtn.disabled = true;
    saveBtn.textContent = 'Creating…';
    try {
      const created = await apiRequest('/people.php', {
        method: 'POST',
        body: JSON.stringify({ name, username, password, role, department }),
      });
      PEOPLE.push({
        id: created.id,
        name: created.name,
        role: created.role || 'Member',
        dept: created.department || 'Unassigned',
        avatar: created.avatar_url || '',
        username: created.username,
        active: created.is_active !== false,
      });
      closeModal('new-user-modal-overlay');
      renderAdmin();
      populateTaskFormSelects();
      toast(`User "${name}" created.`);
      logActivity(`created a user account for ${name}`);
    } catch(err){
      errorBox.textContent = err.message || 'Could not create this user.';
      errorBox.classList.remove('hidden');
    } finally {
      saveBtn.disabled = false;
      saveBtn.textContent = 'Create user';
    }
  });

  /* ==========================================================================
     Global search
     ========================================================================== */
  const searchInput = document.getElementById('global-search');
  const searchResults = document.getElementById('search-results');
  searchInput.addEventListener('input', ()=>{
    const q = searchInput.value.trim().toLowerCase();
    if(!q){ searchResults.classList.add('hidden'); return; }
    const projectHits = PROJECTS.filter(p=>p.name.toLowerCase().includes(q)).map(p=>({label:p.name, tag:'Project', action:()=>openProjectDetail(p.id)}));
    const taskHits = TASKS.filter(t=>t.title.toLowerCase().includes(q)).map(t=>({label:t.title, tag:'Task', action:()=>openTaskModal(t.id)}));
    const peopleHits = PEOPLE.filter(p=>p.name.toLowerCase().includes(q)).map(p=>({label:p.name, tag:'Person', action:()=>goToPage('settings')}));
    const hits = [...projectHits, ...taskHits, ...peopleHits].slice(0,8);
    searchResults.innerHTML = hits.map((h,i)=>`<div class="search-result-item" data-idx="${i}">${esc(h.label)}<span class="tag">${h.tag}</span></div>`).join('') || `<div class="search-result-item">No results found</div>`;
    searchResults.classList.remove('hidden');
    searchResults.querySelectorAll('.search-result-item').forEach((el,i)=>{
      el.addEventListener('click', ()=>{ hits[i]?.action(); searchResults.classList.add('hidden'); searchInput.value=''; });
    });
  });
  document.addEventListener('click', e=>{
    if(!searchResults.contains(e.target) && e.target!==searchInput) searchResults.classList.add('hidden');
  });

  /* ---------------- Utils ---------------- */
  function fmtDate(str){
    const d = new Date(str);
    return d.toLocaleDateString('en', {month:'short', day:'numeric'});
  }
  // All "today" references in the app should go through these instead of a hardcoded string,
  // so the demo doesn't quietly break once the calendar moves past a fixed date.
  function todayISO(){
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
  }
  function isoPlusDays(days){
    const d = new Date();
    d.setDate(d.getDate()+days);
    return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
  }
  function isoPlusMonths(months){
    const d = new Date();
    d.setMonth(d.getMonth()+months);
    return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
  }

  /* ==========================================================================
     Calendar View
     ========================================================================== */
  let calendarView = 'month';
  let calendarDate = new Date();

  /* ==========================================================================
     Calendar filters (project / assignee / status)
     Previously these three <select> elements only ever contained their
     placeholder "All ..." option — nothing populated them with real projects
     or team members, and renderCalendar() never even read their values, so
     picking a filter did nothing. This fills them from live data and wires
     them into the render so they actually filter what's shown.
     ========================================================================== */
  function populateCalendarFilters(){
    const projectSel = document.getElementById('cal-project-filter');
    const assigneeSel = document.getElementById('cal-assignee-filter');
    if(projectSel){
      const current = projectSel.value;
      projectSel.innerHTML = '<option value="">All Projects</option>' +
        PROJECTS.map(p=>`<option value="${p.id}">${esc(p.name)}</option>`).join('');
      if(PROJECTS.some(p=>p.id===current)) projectSel.value = current;
    }
    if(assigneeSel){
      const current = assigneeSel.value;
      assigneeSel.innerHTML = '<option value="">All Assignees</option>' +
        PEOPLE.map(p=>`<option value="${p.id}">${esc(p.name)}</option>`).join('');
      if(PEOPLE.some(p=>p.id===current)) assigneeSel.value = current;
    }
  }
  ['cal-project-filter','cal-assignee-filter','cal-status-filter'].forEach(id=>{
    document.getElementById(id)?.addEventListener('change', renderCalendar);
  });

  function filteredCalendarTasks(){
    const projectId = document.getElementById('cal-project-filter')?.value || '';
    const assigneeId = document.getElementById('cal-assignee-filter')?.value || '';
    const status = document.getElementById('cal-status-filter')?.value || '';
    return TASKS.filter(t=>
      (!projectId || t.project === projectId) &&
      (!assigneeId || (t.assignees||[]).includes(assigneeId)) &&
      (!status || t.status === status)
    );
  }

  function renderCalendar(){
    const container = document.getElementById('calendar-container');
    const title = document.getElementById('cal-title');
    populateCalendarFilters();
    const filteredTasks = filteredCalendarTasks();
    
    const year = calendarDate.getFullYear();
    const month = calendarDate.getMonth();
    
    title.textContent = calendarDate.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
    
    let html = '';
    
    if(calendarView === 'month'){
      const firstDay = new Date(year, month, 1);
      const lastDay = new Date(year, month + 1, 0);
      const startDay = firstDay.getDay();
      const totalDays = lastDay.getDate();
      
      html = '<div class="calendar-grid month-view">';
      html += ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].map(d => `<div class="cal-header">${d}</div>`).join('');
      
      for(let i = 0; i < startDay; i++){
        html += '<div class="cal-day empty"></div>';
      }
      
      for(let day = 1; day <= totalDays; day++){
        const dateStr = `${year}-${String(month+1).padStart(2,'0')}-${String(day).padStart(2,'0')}`;
        const dayTasks = filteredTasks.filter(t => t.due === dateStr || t.start_date === dateStr);
        
        html += `<div class="cal-day" data-date="${dateStr}">
          <div class="cal-day-number">${day}</div>
          ${dayTasks.slice(0,3).map(t => `<div class="cal-task ${STATUS_CLASS[t.status]}">${esc(t.title.substring(0,20))}</div>`).join('')}
          ${dayTasks.length > 3 ? `<div class="cal-more">+${dayTasks.length - 3} more</div>` : ''}
        </div>`;
      }
      
      html += '</div>';
    } else if(calendarView === 'week'){
      const startOfWeek = new Date(calendarDate);
      startOfWeek.setDate(calendarDate.getDate() - calendarDate.getDay());
      
      html = '<div class="calendar-grid week-view">';
      html += ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].map(d => `<div class="cal-header">${d}</div>`).join('');
      
      for(let i = 0; i < 7; i++){
        const date = new Date(startOfWeek);
        date.setDate(startOfWeek.getDate() + i);
        const dateStr = `${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,'0')}-${String(date.getDate()).padStart(2,'0')}`;
        const dayTasks = filteredTasks.filter(t => t.due === dateStr || t.start_date === dateStr);
        
        html += `<div class="cal-day" data-date="${dateStr}">
          <div class="cal-day-number">${date.getDate()}</div>
          ${dayTasks.map(t => `<div class="cal-task ${STATUS_CLASS[t.status]}">${esc(t.title)}</div>`).join('')}
        </div>`;
      }
      
      html += '</div>';
    } else if(calendarView === 'day'){
      const dateStr = `${year}-${String(month+1).padStart(2,'0')}-${String(calendarDate.getDate()).padStart(2,'0')}`;
      const dayTasks = filteredTasks.filter(t => t.due === dateStr || t.start_date === dateStr);
      
      html = '<div class="calendar-grid day-view">';
      html += `<div class="cal-day full-day" data-date="${dateStr}">
        <div class="cal-day-number">${calendarDate.getDate()}</div>
        ${dayTasks.map(t => `<div class="cal-task ${STATUS_CLASS[t.status]}">${esc(t.title)}</div>`).join('')}
        ${dayTasks.length === 0 ? '<div class="muted">No tasks for this day</div>' : ''}
      </div>`;
      html += '</div>';
    }
    
    container.innerHTML = html;
    
    container.querySelectorAll('.cal-day').forEach(day => {
      day.addEventListener('click', async () => {
        const date = day.dataset.date;
        const dayTasks = filteredTasks.filter(t => t.due === date || t.start_date === date);
        if(dayTasks.length === 1){
          openTaskModal(dayTasks[0].id);
        } else if(dayTasks.length > 1){
          // Show a themed, clickable task-picker popup instead of a plain alert
          const pickedId = await showTaskPicker(fmtDate(date), dayTasks);
          if(pickedId) openTaskModal(pickedId);
        }
      });
    });
  }

  document.getElementById('cal-prev').addEventListener('click', () => {
    if(calendarView === 'month'){
      calendarDate.setMonth(calendarDate.getMonth() - 1);
    } else if(calendarView === 'week'){
      calendarDate.setDate(calendarDate.getDate() - 7);
    } else {
      calendarDate.setDate(calendarDate.getDate() - 1);
    }
    renderCalendar();
  });

  document.getElementById('cal-next').addEventListener('click', () => {
    if(calendarView === 'month'){
      calendarDate.setMonth(calendarDate.getMonth() + 1);
    } else if(calendarView === 'week'){
      calendarDate.setDate(calendarDate.getDate() + 7);
    } else {
      calendarDate.setDate(calendarDate.getDate() + 1);
    }
    renderCalendar();
  });

  document.getElementById('cal-today').addEventListener('click', () => {
    calendarDate = new Date();
    renderCalendar();
  });

  document.querySelectorAll('[data-calendar-view]').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('[data-calendar-view]').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      calendarView = btn.dataset.calendarView;
      renderCalendar();
    });
  });

  /* ==========================================================================
     Gantt Chart (Simplified)
     ========================================================================== */
  let ganttScale = 'day';           // 'day' | 'week' | 'month' — set by the Day/Week/Month pills
  let ganttProjectFilter = '';      // set by the project <select>
  let ganttCustomPxPerDay = null;   // set by "Fit to Screen"; cleared when a scale pill is clicked
  let ganttLastTotalDays = 0;       // remembered so "Fit to Screen" can compute a px-per-day that fits
  const GANTT_PX_PER_DAY = { day: 40, week: 14, month: 5 };

  function populateGanttProjectFilter(){
    const sel = document.getElementById('gantt-project-filter');
    if(!sel) return;
    sel.innerHTML = '<option value="">All Projects</option>' + PROJECTS.map(p=>`<option value="${p.id}">${esc(p.name)}</option>`).join('');
    sel.value = PROJECTS.some(p=>p.id===ganttProjectFilter) ? ganttProjectFilter : '';
  }

  function renderGantt(){
    populateGanttProjectFilter();
    const container = document.getElementById('gantt-container');
    let tasks = TASKS.filter(t => t.start_date && t.due);
    if(ganttProjectFilter) tasks = tasks.filter(t => t.project === ganttProjectFilter);

    if(tasks.length === 0){
      container.innerHTML = '<div class="muted">No tasks with start and due dates to display</div>';
      return;
    }

    const minDate = new Date(Math.min(...tasks.map(t => new Date(t.start_date))));
    const maxDate = new Date(Math.max(...tasks.map(t => new Date(t.due))));
    const totalDays = Math.ceil((maxDate - minDate) / (1000 * 60 * 60 * 24)) + 14;
    ganttLastTotalDays = totalDays;
    const pxPerDay = ganttCustomPxPerDay || GANTT_PX_PER_DAY[ganttScale] || 40;
    const laneWidth = totalDays * pxPerDay;

    let html = '<div class="gantt-chart">';
    html += '<div class="gantt-timeline"><div class="gantt-timeline-spacer"></div>';
    html += `<div class="gantt-timeline-ticks" style="width:${laneWidth}px;">`;

    if(ganttScale === 'week'){
      for(let i = 0; i < totalDays; i += 7){
        const date = new Date(minDate);
        date.setDate(minDate.getDate() + i);
        const daysInTick = Math.min(7, totalDays - i);
        const label = date.toLocaleDateString('en', {month:'short', day:'numeric'});
        html += `<div class="gantt-tick" style="width:${daysInTick * pxPerDay}px;">${label}</div>`;
      }
    } else if(ganttScale === 'month'){
      let i = 0;
      while(i < totalDays){
        const date = new Date(minDate);
        date.setDate(minDate.getDate() + i);
        const daysInThisMonth = new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate();
        const daysLeftInMonth = daysInThisMonth - date.getDate() + 1;
        const daysInTick = Math.min(daysLeftInMonth, totalDays - i);
        const label = date.toLocaleDateString('en', {month:'short', year:'numeric'});
        html += `<div class="gantt-tick" style="width:${daysInTick * pxPerDay}px;">${label}</div>`;
        i += daysInTick;
      }
    } else {
      for(let i = 0; i < totalDays; i++){
        const date = new Date(minDate);
        date.setDate(minDate.getDate() + i);
        const dateStr = `${date.getMonth()+1}/${date.getDate()}`;
        html += `<div class="gantt-tick" style="width:${pxPerDay}px;">${dateStr}</div>`;
      }
    }

    html += '</div></div>';
    html += '<div class="gantt-tasks">';

    tasks.forEach(task => {
      const startDate = new Date(task.start_date);
      const endDate = new Date(task.due);
      const startOffset = Math.floor((startDate - minDate) / (1000 * 60 * 60 * 24));
      const duration = Math.ceil((endDate - startDate) / (1000 * 60 * 60 * 24)) + 1;

      html += `<div class="gantt-task-row">
        <div class="gantt-task-label">${esc(task.title.substring(0,30))}</div>
        <div class="gantt-task-lane" style="width: ${laneWidth}px;">
          <div class="gantt-task-bar" style="left: ${startOffset * pxPerDay}px; width: ${Math.max(duration * pxPerDay, 6)}px;"
               data-task="${task.id}" title="${esc(task.title)}: ${task.start_date} to ${task.due}">
            <span class="gantt-task-status ${STATUS_CLASS[task.status]}">${task.status}</span>
          </div>
        </div>
      </div>`;
    });

    html += '</div></div>';
    container.innerHTML = html;

    container.querySelectorAll('.gantt-task-bar').forEach(bar => {
      bar.addEventListener('click', () => {
        openTaskModal(bar.dataset.task);
      });
    });
  }

  document.querySelectorAll('[data-gantt-scale]').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('[data-gantt-scale]').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      ganttScale = btn.dataset.ganttScale;
      ganttCustomPxPerDay = null; // picking an explicit scale overrides any "Fit to Screen" zoom
      renderGantt();
    });
  });

  document.getElementById('gantt-project-filter')?.addEventListener('change', e => {
    ganttProjectFilter = e.target.value;
    renderGantt();
  });

  document.getElementById('gantt-fit')?.addEventListener('click', () => {
    const container = document.getElementById('gantt-container');
    const labelColWidth = 212; // .gantt-task-label min-width (200px) + row gap (12px)
    const availableWidth = container.clientWidth - labelColWidth;
    if(availableWidth > 20 && ganttLastTotalDays > 0){
      ganttCustomPxPerDay = Math.max(3, Math.floor(availableWidth / ganttLastTotalDays));
      renderGantt();
    }
  });

  /* ==========================================================================
     Workload View
     ========================================================================== */
  // Both dropdowns start out with only their placeholder "All ..." option
  // baked into index.html — nothing was ever populating them with real
  // projects/departments, so there was nothing to select and no filtering
  // could ever happen. These two helpers fill them in from PROJECTS/
  // DEPARTMENTS (idempotent — safe to call every render).
  function populateWorkloadFilterOptions(){
    const projSel = document.getElementById('workload-project-filter');
    if(projSel && projSel.dataset.populated !== String(PROJECTS.length)){
      const current = projSel.value;
      projSel.innerHTML = '<option value="">All Projects</option>' +
        PROJECTS.map(p=>`<option value="${p.id}">${esc(p.name)}</option>`).join('');
      projSel.value = current;
      projSel.dataset.populated = String(PROJECTS.length);
    }
    const deptSel = document.getElementById('workload-dept-filter');
    if(deptSel && !deptSel.dataset.populated){
      const current = deptSel.value;
      deptSel.innerHTML = '<option value="">All Departments</option>' +
        DEPARTMENTS.map(d=>`<option value="${esc(d)}">${esc(d)}</option>`).join('');
      deptSel.value = current;
      deptSel.dataset.populated = 'true';
    }
  }

  function renderWorkload(){
    populateWorkloadFilterOptions();

    const container = document.getElementById('workload-grid');
    const stats = document.getElementById('workload-stats');

    const projectFilter = document.getElementById('workload-project-filter')?.value || '';
    const deptFilter = document.getElementById('workload-dept-filter')?.value || '';

    // Filter first by project (a task belongs to a project), then work out
    // which users are in scope once the department filter is applied.
    const scopedTasks = projectFilter ? TASKS.filter(t => t.project === projectFilter) : TASKS;

    const userWorkload = {};
    scopedTasks.forEach(task => {
      (task.assignees || []).forEach(userId => {
        const user = byId(userId);
        if(deptFilter && (user?.dept || 'Unassigned') !== deptFilter) return;
        if(!userWorkload[userId]){
          userWorkload[userId] = { total: 0, completed: 0, overdue: 0 };
        }
        userWorkload[userId].total++;
        if(task.status === 'Completed') userWorkload[userId].completed++;
        if(task.status !== 'Completed' && task.due && task.due < todayISO()) userWorkload[userId].overdue++;
      });
    });

    const totalTasks = Object.values(userWorkload).reduce((s,d)=>s+d.total, 0);
    const totalCompleted = Object.values(userWorkload).reduce((s,d)=>s+d.completed, 0);
    const totalOverdue = Object.values(userWorkload).reduce((s,d)=>s+d.overdue, 0);
    
    stats.innerHTML = `
      <div class="workload-stat"><strong>${totalTasks}</strong><span>Total Tasks</span></div>
      <div class="workload-stat"><strong>${totalCompleted}</strong><span>Completed</span></div>
      <div class="workload-stat"><strong>${totalOverdue}</strong><span>Overdue</span></div>
    `;
    
    let html = '<div class="workload-list">';
    Object.entries(userWorkload).forEach(([userId, data]) => {
      const user = byId(userId);
      if(!user) return;
      
      const workloadLevel = data.total > 10 ? 'overloaded' : data.total > 5 ? 'heavy' : data.total > 2 ? 'normal' : 'underloaded';
      
      html += `<div class="workload-item workload-${workloadLevel}">
        ${avatarHTML(user)}
        <div class="workload-info">
          <strong>${esc(user.name)}</strong>
          <span class="workload-details">${data.total} tasks · ${data.completed} completed · ${data.overdue} overdue</span>
        </div>
        <div class="workload-indicator"></div>
      </div>`;
    });
    
    html += '</div>';
    container.innerHTML = html || '<div class="muted">No workload data available for this filter.</div>';

    // Wire the filter controls once — re-rendering on every change instead
    // of re-binding avoids stacking duplicate listeners across renders.
    if(!container.dataset.filtersBound){
      document.getElementById('workload-project-filter')?.addEventListener('change', renderWorkload);
      document.getElementById('workload-dept-filter')?.addEventListener('change', renderWorkload);
      container.dataset.filtersBound = 'true';
    }
  }

  /* ==========================================================================
     Table View (Spreadsheet)
     ========================================================================== */
  function populateTableProjectFilter(){
    const sel = document.getElementById('table-project-filter');
    if(sel && sel.dataset.populated !== String(PROJECTS.length)){
      const current = sel.value;
      sel.innerHTML = '<option value="">All Projects</option>' +
        PROJECTS.map(p=>`<option value="${p.id}">${esc(p.name)}</option>`).join('');
      sel.value = current;
      sel.dataset.populated = String(PROJECTS.length);
    }
  }

  function getTableViewFilteredTasks(){
    const projectFilter = document.getElementById('table-project-filter')?.value || '';
    const search = (document.getElementById('table-search')?.value || '').trim().toLowerCase();
    return TASKS.filter(task => {
      if(projectFilter && task.project !== projectFilter) return false;
      if(search && !task.title.toLowerCase().includes(search)) return false;
      return true;
    });
  }

  function renderTableView(){
    populateTableProjectFilter();

    const container = document.getElementById('spreadsheet-container');
    
    const columns = ['Task', 'Status', 'Priority', 'Assignee', 'Project', 'Start Date', 'Due Date', 'Estimate', 'Actual Time'];
    
    let html = '<div class="spreadsheet"><table class="spreadsheet-table">';
    html += '<thead><tr>' + columns.map(col => `<th>${col}</th>`).join('') + '</tr></thead>';
    html += '<tbody>';

    const filteredTasks = getTableViewFilteredTasks();

    filteredTasks.forEach(task => {
      const assignee = task.assignees && task.assignees[0] ? byId(task.assignees[0]) : null;
      const estHours = task.estimated_hours || 0;
      const estMins = task.estimated_minutes || 0;
      const actualMins = task.actual_time_minutes || 0;
      
      html += `<tr data-task="${task.id}">
        <td>${esc(task.title)}</td>
        <td><span class="status-badge ${STATUS_CLASS[task.status]}">${task.status}</span></td>
        <td><span class="priority-badge ${PRIORITY_CLASS[task.priority]}">${task.priority}</span></td>
        <td>${assignee ? esc(assignee.name) : 'Unassigned'}</td>
        <td>${esc(projectName(task.project))}</td>
        <td>${fmtDate(task.start_date)}</td>
        <td>${fmtDate(task.due)}</td>
        <td>${estHours}h ${estMins}m</td>
        <td>${Math.floor(actualMins / 60)}h ${actualMins % 60}m</td>
      </tr>`;
    });
    
    html += '</tbody></table></div>';
    if(!filteredTasks.length){
      html += '<div class="muted" style="padding:16px;">No tasks match this filter.</div>';
    }
    container.innerHTML = html;
    
    container.querySelectorAll('tr[data-task]').forEach(row => {
      row.addEventListener('click', () => {
        openTaskModal(row.dataset.task);
      });
    });

    // Wire filter/search/export controls once — subsequent renders just
    // re-run the same handlers instead of stacking new listeners.
    if(!container.dataset.filtersBound){
      document.getElementById('table-project-filter')?.addEventListener('change', renderTableView);
      document.getElementById('table-search')?.addEventListener('input', renderTableView);
      document.getElementById('table-export')?.addEventListener('click', exportTableViewTasks);
      container.dataset.filtersBound = 'true';
    }
  }

  // The Export button previously had no click handler at all — clicking it
  // did nothing, with no error and nothing to download. This builds an
  // .xlsx of whatever rows are currently visible (respecting the project
  // filter and search box) using the same SheetJS bundle already used by
  // the Reports page export.
  function exportTableViewTasks(){
    if(typeof XLSX === 'undefined'){
      toast('Excel export unavailable — SheetJS failed to load.');
      console.error('SheetJS (xlsx) failed to load — check that vendor/xlsx.full.min.js exists and loaded before script.js.');
      return;
    }
    const rows = getTableViewFilteredTasks().map(task => {
      const assignee = task.assignees && task.assignees[0] ? byId(task.assignees[0]) : null;
      const estHours = task.estimated_hours || 0;
      const estMins = task.estimated_minutes || 0;
      const actualMins = task.actual_time_minutes || 0;
      return {
        Task: task.title,
        Status: task.status,
        Priority: task.priority,
        Assignee: assignee ? assignee.name : 'Unassigned',
        Project: projectName(task.project),
        'Start Date': fmtDate(task.start_date),
        'Due Date': fmtDate(task.due),
        Estimate: `${estHours}h ${estMins}m`,
        'Actual Time': `${Math.floor(actualMins / 60)}h ${actualMins % 60}m`,
      };
    });
    if(!rows.length){
      toast('No tasks to export for the current filter.');
      return;
    }
    const wb = XLSX.utils.book_new();
    const sheet = XLSX.utils.json_to_sheet(rows);
    XLSX.utils.book_append_sheet(wb, sheet, 'Tasks');
    XLSX.writeFile(wb, `iteck-tasks-${todayISO()}.xlsx`);
    toast(`Exported ${rows.length} task${rows.length===1?'':'s'} to Excel.`);
  }

  // Initialize new pages when navigation occurs
  document.querySelectorAll('[data-page]').forEach(link => {
    link.addEventListener('click', (e) => {
      const page = link.dataset.page;
      
      setTimeout(() => {
        if(page === 'calendar') renderCalendar();
        if(page === 'gantt') renderGantt();
        if(page === 'workload') renderWorkload();
        if(page === 'tableview') renderTableView();
      }, 100);
    });
  });

  /* ==========================================================================
     Restore session on page reload
     ==========================================================================
     BUG THIS FIXES: previously, the 'handleLogin' flag only swapped which
     screen was visible (auth vs app shell) — it never actually reloaded your
     team/projects/tasks/notifications or called initApp(). So refreshing the
     page while logged in showed an empty, broken-looking app shell with none
     of your data, and none of the page JS wired up. This runs at the very end
     of the file (everything it calls has to already be declared) and mirrors
     exactly what the login form does on a successful sign-in.

     NOTE: this assumes GET /login.php returns the current session's user the
     same way POST /login.php does on sign-in (i.e. { user: {...} }), matching
     the REST-ish pattern the rest of this file uses for that endpoint (POST to
     sign in, PUT to change password, DELETE to log out). If your backend uses
     a different endpoint for "who is currently logged in", change the path
     below to match. */
  if(localStorage.getItem('handleLogin') === 'true'){
    (async ()=>{
      try {
        const result = await apiRequest('/login.php', { method: 'GET' });
        applyIdentity(result.user);
        await loadTeamFromAPI();
        await loadHierarchy();
        await Promise.all([
          loadProjectsFromAPI(),
          loadTasksFromAPI(),
          loadNotificationsFromAPI(),
          loadActivityFromAPI().then(rows => ACTIVITY_LOG.push(...rows)),
        ]);
        // Same reorder-fix as the login handler above: hierarchy counts are
        // computed from PROJECTS/TASKS, which are still empty when
        // loadHierarchy() first renders the tree. Re-render once they're
        // actually loaded.
        renderHierarchyTree();
        startNotificationsPolling();
        document.getElementById('auth-screen').classList.add('hidden');
        document.getElementById('app-shell').classList.remove('hidden');
        initApp();
      } catch(err){
        // Session cookie expired/invalid (or someone else logged out this
        // browser server-side) — drop the stale flag and fall back to the
        // login screen instead of leaving a broken shell on screen.
        console.error('Session restore failed, returning to login:', err);
        localStorage.removeItem('handleLogin');
        document.getElementById('app-shell').classList.add('hidden');
        document.getElementById('auth-screen').classList.remove('hidden');
      }
    })();
  }

})();