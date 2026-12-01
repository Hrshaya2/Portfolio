/* ===================================
   Portfolio Admin Panel Controller
   =================================== */

(function () {
  'use strict';

  const PREVIEW_STORAGE_KEY = 'portfolio_admin_preview_draft';

  const TAB_TITLES = {
    dashboard: 'Dashboard',
    appearance: 'Theme & Layout Customization',
    hero: 'Hero & Social Links',
    about: 'About & Skills',
    experience: 'Work Experience',
    certifications: 'Certifications',
    projects: 'Projects Showcase',
    contact: 'Contact & Footer',
    seo: 'General Settings, SEO & Raw JSON'
  };

  const FONT_OPTIONS = [
    'Inter',
    'Poppins',
    'Space Grotesk',
    'Plus Jakarta Sans',
    'Outfit',
    'DM Sans'
  ];

  const THEME_PRESETS = [
    {
      name: 'Neon Matrix',
      dark: { bg: '#0a192f', bgLight: '#112240', bgLighter: '#1d3461', primary: '#60f452', text: '#ccd6f6', textLight: '#8892b0', heading: '#ccd6f6' },
      light: { bg: '#f8fafc', bgLight: '#ffffff', bgLighter: '#e2e8f0', primary: '#16a34a', text: '#334155', textLight: '#64748b', heading: '#1e293b' }
    },
    {
      name: 'Cyan Dev',
      dark: { bg: '#0a192f', bgLight: '#112240', bgLighter: '#233554', primary: '#64ffda', text: '#ccd6f6', textLight: '#8892b0', heading: '#e6f1ff' },
      light: { bg: '#f8fafc', bgLight: '#ffffff', bgLighter: '#e2e8f0', primary: '#0ea5e9', text: '#334155', textLight: '#64748b', heading: '#0f172a' }
    },
    {
      name: 'Electric Violet',
      dark: { bg: '#0f0b1e', bgLight: '#1a1333', bgLighter: '#2b2052', primary: '#a855f7', text: '#e2e8f0', textLight: '#94a3b8', heading: '#f8fafc' },
      light: { bg: '#faf5ff', bgLight: '#ffffff', bgLighter: '#e9d5ff', primary: '#7c3aed', text: '#334155', textLight: '#64748b', heading: '#1e1b4b' }
    },
    {
      name: 'Sunset Amber',
      dark: { bg: '#14110f', bgLight: '#211c18', bgLighter: '#352c25', primary: '#f59e0b', text: '#f3efe9', textLight: '#a89f91', heading: '#ffffff' },
      light: { bg: '#fffbeb', bgLight: '#ffffff', bgLighter: '#fde68a', primary: '#d97706', text: '#374151', textLight: '#6b7280', heading: '#111827' }
    },
    {
      name: 'Crimson Pro',
      dark: { bg: '#0d1117', bgLight: '#161b22', bgLighter: '#21262d', primary: '#f43f5e', text: '#e6edf3', textLight: '#8b949e', heading: '#ffffff' },
      light: { bg: '#fff1f2', bgLight: '#ffffff', bgLighter: '#fecdd3', primary: '#e11d48', text: '#334155', textLight: '#64748b', heading: '#0f172a' }
    }
  ];

  // Application State
  const state = {
    authenticated: false,
    localMode: false,
    configured: { adminPassword: false, githubToken: false, owner: 'Hrshaya2', repo: 'Portfolio', branch: 'main' },
    activeTab: 'dashboard',
    data: null,
    originalSnapshot: '',
    dirty: false,
    pendingUploadCallback: null,
    pendingUploadExactName: false
  };

  // DOM References
  const loginScreen = document.getElementById('login-screen');
  const adminApp = document.getElementById('admin-app');
  const envStatusEl = document.getElementById('env-status');
  const loginForm = document.getElementById('login-form');
  const passwordInput = document.getElementById('admin-password');
  const togglePasswordBtn = document.getElementById('toggle-password');
  const loginErrorEl = document.getElementById('login-error');
  const loginSubmitBtn = document.getElementById('login-submit-btn');
  const localModeBox = document.getElementById('local-mode-box');
  const enterLocalModeBtn = document.getElementById('enter-local-mode-btn');

  const sidebar = document.getElementById('sidebar');
  const sidebarBackdrop = document.getElementById('sidebar-backdrop');
  const mobileMenuBtn = document.getElementById('mobile-menu-btn');
  const sidebarNav = document.getElementById('sidebar-nav');
  const repoBadge = document.getElementById('repo-badge');
  const currentTabTitle = document.getElementById('current-tab-title');
  const unsavedBadge = document.getElementById('unsaved-badge');
  const contentArea = document.getElementById('content-area');
  const previewBtn = document.getElementById('preview-btn');
  const publishBtn = document.getElementById('publish-btn');
  const logoutBtn = document.getElementById('logout-btn');
  const importJsonInput = document.getElementById('import-json-input');
  const assetUploadInput = document.getElementById('asset-upload-input');
  const toastContainer = document.getElementById('toast-container');

  // ===================================
  // Utilities
  // ===================================
  function escapeHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function showToast(message, type = 'success', isHtml = false) {
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    const icon = type === 'error'
      ? 'fa-exclamation-circle'
      : type === 'info'
        ? 'fa-info-circle'
        : 'fa-check-circle';
    toast.innerHTML = `<i class="fas ${icon}" style="margin-top:2px;"></i><div>${isHtml ? message : escapeHtml(message)}</div>`;
    toastContainer.appendChild(toast);
    setTimeout(() => {
      toast.style.opacity = '0';
      toast.style.transform = 'translateY(8px)';
      toast.style.transition = 'all 0.2s ease';
      setTimeout(() => toast.remove(), 220);
    }, 5000);
  }

  function markDirty() {
    if (!state.data) return;
    const nowSnap = JSON.stringify(state.data);
    state.dirty = nowSnap !== state.originalSnapshot;
    updateUnsavedBadge();
  }

  function updateUnsavedBadge() {
    if (state.dirty) {
      unsavedBadge.className = 'status-pill dirty';
      unsavedBadge.innerHTML = '<i class="fas fa-circle"></i> Unsaved changes';
    } else {
      unsavedBadge.className = 'status-pill saved';
      unsavedBadge.innerHTML = state.localMode
        ? '<i class="fas fa-laptop-code"></i> Local preview mode'
        : '<i class="fas fa-check-circle"></i> All changes published';
    }
  }

  function getByPath(obj, path) {
    return path.split('.').reduce((acc, key) => (acc != null ? acc[key] : undefined), obj);
  }

  function setByPath(obj, path, value) {
    const keys = path.split('.');
    let cursor = obj;
    for (let i = 0; i < keys.length - 1; i++) {
      const k = keys[i];
      if (cursor[k] == null || typeof cursor[k] !== 'object') {
        cursor[k] = {};
      }
      cursor = cursor[k];
    }
    cursor[keys[keys.length - 1]] = value;
  }

  function resolveAssetPreviewUrl(path) {
    if (!path) return '';
    if (path.startsWith('http://') || path.startsWith('https://') || path.startsWith('data:') || path.startsWith('/')) {
      return path;
    }
    return '/' + path;
  }

  function arrayMove(arr, index, delta) {
    const target = index + delta;
    if (target < 0 || target >= arr.length) return false;
    const [item] = arr.splice(index, 1);
    arr.splice(target, 0, item);
    return true;
  }

  function parseCommaList(str) {
    return String(str || '')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
  }

  function parseLineList(str) {
    return String(str || '')
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean);
  }

  // ===================================
  // Auth & Boot
  // ===================================
  async function checkAuthStatus() {
    try {
      const res = await fetch('/api/auth', { cache: 'no-store' });
      const contentType = res.headers.get('content-type') || '';
      if (!contentType.includes('application/json')) {
        throw new Error('API_UNAVAILABLE');
      }
      const json = await res.json();
      state.authenticated = Boolean(json.authenticated);
      if (json.configured) {
        state.configured = json.configured;
      }

      renderEnvStatus();

      if (state.authenticated) {
        await openDashboard();
      } else {
        showLogin();
      }
    } catch {
      // Static local server without Vercel /api
      envStatusEl.innerHTML = `<span class="env-pill warn"><i class="fas fa-plug"></i> Vercel API offline (local static server)</span>`;
      localModeBox.hidden = false;
      showLogin();
    }
  }

  function renderEnvStatus() {
    const c = state.configured;
    envStatusEl.innerHTML = `
      <span class="env-pill ${c.adminPassword ? 'ok' : 'warn'}">
        <i class="fas ${c.adminPassword ? 'fa-check' : 'fa-exclamation-triangle'}"></i>
        ADMIN_PASSWORD
      </span>
      <span class="env-pill ${c.githubToken ? 'ok' : 'warn'}">
        <i class="fas ${c.githubToken ? 'fa-check' : 'fa-exclamation-triangle'}"></i>
        GITHUB_TOKEN
      </span>
      <span class="env-pill ok">
        <i class="fab fa-github"></i>
        ${escapeHtml(c.owner)}/${escapeHtml(c.repo)}
      </span>
    `;
    if (!c.adminPassword) {
      localModeBox.hidden = false;
    }
  }

  function showLogin() {
    loginScreen.hidden = false;
    adminApp.hidden = true;
  }

  async function openDashboard() {
    loginScreen.hidden = true;
    adminApp.hidden = false;
    repoBadge.textContent = state.localMode
      ? 'Local Preview Mode'
      : `${state.configured.owner}/${state.configured.repo}`;

    if (state.localMode) {
      publishBtn.innerHTML = '<i class="fas fa-download"></i><span>Download JSON</span>';
    } else {
      publishBtn.innerHTML = '<i class="fas fa-cloud-upload-alt"></i><span>Publish to Live</span>';
    }

    await loadPortfolioData();
    renderActiveTab();
  }

  async function loadPortfolioData() {
    try {
      let data = null;
      if (!state.localMode) {
        const res = await fetch('/api/content', { cache: 'no-store' });
        if (res.ok) {
          const json = await res.json();
          data = json.data;
        }
      }
      if (!data) {
        const fallback = await fetch('/data/portfolio.json?t=' + Date.now(), { cache: 'no-store' });
        if (!fallback.ok) throw new Error('Could not load data/portfolio.json');
        data = await fallback.json();
      }
      state.data = data;
      state.originalSnapshot = JSON.stringify(data);
      state.dirty = false;
      updateUnsavedBadge();
    } catch (err) {
      showToast('Failed to load portfolio data: ' + err.message, 'error');
    }
  }

  loginForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    loginErrorEl.hidden = true;
    const password = passwordInput.value;
    if (!password) return;

    loginSubmitBtn.disabled = true;
    loginSubmitBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i><span>Signing in...</span>';

    try {
      const res = await fetch('/api/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password })
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(json.error || 'Login failed');
      }
      state.authenticated = true;
      state.localMode = false;
      if (json.configured) state.configured = json.configured;
      passwordInput.value = '';
      await openDashboard();
      showToast('Signed in successfully!', 'success');
    } catch (err) {
      loginErrorEl.textContent = err.message || 'Unable to sign in.';
      loginErrorEl.hidden = false;
    } finally {
      loginSubmitBtn.disabled = false;
      loginSubmitBtn.innerHTML = '<i class="fas fa-lock-open"></i><span>Sign In</span>';
    }
  });

  togglePasswordBtn.addEventListener('click', () => {
    const isPass = passwordInput.type === 'password';
    passwordInput.type = isPass ? 'text' : 'password';
    togglePasswordBtn.innerHTML = `<i class="fas ${isPass ? 'fa-eye-slash' : 'fa-eye'}"></i>`;
  });

  enterLocalModeBtn.addEventListener('click', async () => {
    state.localMode = true;
    state.authenticated = false;
    await openDashboard();
    showToast('Opened in Local Preview Mode. Use Live Preview or Download JSON.', 'info');
  });

  logoutBtn.addEventListener('click', async () => {
    if (!state.localMode) {
      await fetch('/api/auth', { method: 'DELETE' }).catch(() => {});
    }
    state.authenticated = false;
    state.localMode = false;
    showLogin();
    showToast('Signed out.', 'info');
  });

  // ===================================
  // Navigation & Topbar Actions
  // ===================================
  sidebarNav.addEventListener('click', (e) => {
    const btn = e.target.closest('.nav-item');
    if (!btn) return;
    const tab = btn.dataset.tab;
    if (!tab) return;

    state.activeTab = tab;
    sidebarNav.querySelectorAll('.nav-item').forEach((el) => {
      el.classList.toggle('active', el.dataset.tab === tab);
    });
    currentTabTitle.textContent = TAB_TITLES[tab] || 'Admin';
    closeMobileSidebar();
    renderActiveTab();
  });

  function closeMobileSidebar() {
    sidebar.classList.remove('open');
    sidebarBackdrop.classList.remove('open');
  }

  mobileMenuBtn.addEventListener('click', () => {
    sidebar.classList.toggle('open');
    sidebarBackdrop.classList.toggle('open');
  });
  sidebarBackdrop.addEventListener('click', closeMobileSidebar);

  previewBtn.addEventListener('click', () => {
    if (!state.data) return;
    try {
      localStorage.setItem(PREVIEW_STORAGE_KEY, JSON.stringify(state.data));
      window.open('/?preview=1', '_blank', 'noopener');
      showToast('Opened Live Preview with your current draft.', 'info');
    } catch (err) {
      showToast('Could not save draft preview: ' + err.message, 'error');
    }
  });

  publishBtn.addEventListener('click', async () => {
    if (!state.data) return;

    if (state.localMode) {
      downloadPortfolioJson();
      return;
    }

    publishBtn.disabled = true;
    const prevHtml = publishBtn.innerHTML;
    publishBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i><span>Publishing...</span>';

    try {
      const res = await fetch('/api/content', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          data: state.data,
          commitMessage: `chore(admin): update portfolio (${new Date().toISOString().slice(0, 16).replace('T', ' ')})`
        })
      });
      const json = await res.json().catch(() => ({}));
      if (res.status === 401) {
        state.authenticated = false;
        showLogin();
        throw new Error('Session expired. Please sign in again.');
      }
      if (!res.ok) {
        throw new Error(json.error || 'Publish failed');
      }

      state.originalSnapshot = JSON.stringify(state.data);
      state.dirty = false;
      updateUnsavedBadge();

      const linkHtml = json.commitUrl
        ? ` <a href="${escapeHtml(json.commitUrl)}" target="_blank" rel="noopener">View commit</a>`
        : '';
      showToast(
        `<strong>Published to GitHub!</strong> Vercel is auto-deploying your changes (~20s).${linkHtml}`,
        'success',
        true
      );
    } catch (err) {
      showToast(err.message || 'Publish failed', 'error');
    } finally {
      publishBtn.disabled = false;
      publishBtn.innerHTML = prevHtml;
    }
  });

  function downloadPortfolioJson() {
    const blob = new Blob([JSON.stringify(state.data, null, 2) + '\n'], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'portfolio.json';
    a.click();
    URL.revokeObjectURL(url);
    showToast('Downloaded portfolio.json — replace data/portfolio.json and push to deploy.', 'success');
  }

  importJsonInput.addEventListener('change', async (e) => {
    const file = e.target.files && e.target.files[0];
    importJsonInput.value = '';
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      if (!parsed || !parsed.meta || !parsed.hero) {
        throw new Error('This file does not look like a valid portfolio.json backup.');
      }
      state.data = parsed;
      markDirty();
      renderActiveTab();
      showToast('Imported portfolio.json! Click "Publish to Live" to apply.', 'success');
    } catch (err) {
      showToast('Import failed: ' + err.message, 'error');
    }
  });

  // ===================================
  // Asset Upload Handler (Images & PDF)
  // ===================================
  function triggerAssetUpload(onUploaded, { accept = '.png,.jpg,.jpeg,.webp,.gif,.svg,.ico', keepExactName = false } = {}) {
    state.pendingUploadCallback = onUploaded;
    state.pendingUploadExactName = keepExactName;
    assetUploadInput.accept = accept;
    assetUploadInput.click();
  }

  assetUploadInput.addEventListener('change', async (e) => {
    const file = e.target.files && e.target.files[0];
    assetUploadInput.value = '';
    if (!file || !state.pendingUploadCallback) return;

    if (file.size > 3.5 * 1024 * 1024) {
      showToast('File must be smaller than 3.5 MB.', 'error');
      return;
    }

    const cb = state.pendingUploadCallback;
    const keepExactName = state.pendingUploadExactName;

    try {
      const base64DataUrl = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.onerror = () => reject(new Error('Failed to read file'));
        reader.readAsDataURL(file);
      });

      if (state.localMode) {
        // In local mode, embed data URL for images so Live Preview works right away
        if (file.type.startsWith('image/')) {
          cb(base64DataUrl);
          showToast('Image loaded for local preview (in production on Vercel, it uploads to GitHub).', 'info');
        } else {
          showToast('PDF upload requires deploying to Vercel with GITHUB_TOKEN configured.', 'info');
        }
        return;
      }

      showToast(`Uploading ${file.name} to GitHub...`, 'info');
      const res = await fetch('/api/upload', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          filename: file.name,
          contentBase64: base64DataUrl,
          keepExactName
        })
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(json.error || 'Upload failed');
      }

      cb(json.path, json.previewUrl);
      showToast(`Uploaded "${json.filename}"! Remember to click Publish to save the reference.`, 'success');
    } catch (err) {
      showToast('Upload error: ' + err.message, 'error');
    }
  });

  // ===================================
  // Tab Renderers
  // ===================================
  function renderActiveTab() {
    if (!state.data) {
      contentArea.innerHTML = '<div class="card"><p>Loading portfolio data...</p></div>';
      return;
    }

    switch (state.activeTab) {
      case 'dashboard': renderDashboardTab(); break;
      case 'appearance': renderAppearanceTab(); break;
      case 'hero': renderHeroTab(); break;
      case 'about': renderAboutTab(); break;
      case 'experience': renderExperienceTab(); break;
      case 'certifications': renderCertificationsTab(); break;
      case 'projects': renderProjectsTab(); break;
      case 'contact': renderContactTab(); break;
      case 'seo': renderSeoTab(); break;
      default: renderDashboardTab();
    }

    bindCommonInputs();
  }

  function bindCommonInputs() {
    // Simple path-bound text/select/textarea inputs
    contentArea.querySelectorAll('[data-bind]').forEach((el) => {
      const path = el.dataset.bind;
      const type = el.dataset.bindType || 'string';
      const eventName = el.type === 'checkbox' || el.tagName === 'SELECT' ? 'change' : 'input';

      el.addEventListener(eventName, () => {
        let val;
        if (el.type === 'checkbox') {
          val = el.checked;
        } else if (type === 'comma') {
          val = parseCommaList(el.value);
        } else if (type === 'lines') {
          val = parseLineList(el.value);
        } else {
          val = el.value;
        }
        setByPath(state.data, path, val);
        markDirty();

        // Sync sibling color text/picker if applicable
        if (el.dataset.syncColor) {
          const partner = contentArea.querySelector(`[data-color-partner="${el.dataset.syncColor}"]`);
          if (partner && /^#[0-9a-fA-F]{6}$/.test(el.value)) {
            partner.value = el.value;
          }
        }
        if (el.dataset.previewImg) {
          const img = document.getElementById(el.dataset.previewImg);
          if (img) img.src = resolveAssetPreviewUrl(el.value);
        }
      });
    });

    // Upload buttons bound to a path
    contentArea.querySelectorAll('[data-upload-path]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const targetPath = btn.dataset.uploadPath;
        const accept = btn.dataset.uploadAccept || '.png,.jpg,.jpeg,.webp,.gif,.svg,.ico';
        const keepExactName = btn.dataset.uploadExact === 'true';
        triggerAssetUpload((uploadedPath) => {
          setByPath(state.data, targetPath, uploadedPath);
          markDirty();
          renderActiveTab();
        }, { accept, keepExactName });
      });
    });
  }

  // --- 1. Dashboard ---
  function renderDashboardTab() {
    const d = state.data;
    const featuredCount = (d.projects.featured || []).length;
    const otherCount = (d.projects.other || []).length;
    const expCount = (d.experience.items || []).length;
    const certCount = (d.certifications.items || []).length;
    const skillCount = (d.skills.categories || []).reduce((acc, c) => acc + (c.items || []).length, 0);

    contentArea.innerHTML = `
      ${
        state.localMode
          ? `<div class="info-banner"><i class="fas fa-laptop-code"></i><div><strong>Local Preview Mode:</strong> You can edit everything and test changes with <strong>Live Preview</strong>. To save directly from the browser on Vercel, deploy this repo and add <code>ADMIN_PASSWORD</code> + <code>GITHUB_TOKEN</code> in Vercel Environment Variables.</div></div>`
          : `<div class="info-banner"><i class="fas fa-rocket"></i><div><strong>Auto-Deploy Connected:</strong> Saving changes commits directly to <code>${escapeHtml(state.configured.owner)}/${escapeHtml(state.configured.repo)}</code> (${escapeHtml(state.configured.branch)} branch) and triggers an automatic Vercel deployment in ~20 seconds.</div></div>`
      }

      <div class="stats-grid">
        <div class="stat-card">
          <div class="stat-icon"><i class="fas fa-star"></i></div>
          <div><div class="stat-val">${featuredCount}</div><div class="stat-label">Featured Projects</div></div>
        </div>
        <div class="stat-card">
          <div class="stat-icon"><i class="fas fa-folder-open"></i></div>
          <div><div class="stat-val">${otherCount}</div><div class="stat-label">Other Projects</div></div>
        </div>
        <div class="stat-card">
          <div class="stat-icon"><i class="fas fa-briefcase"></i></div>
          <div><div class="stat-val">${expCount}</div><div class="stat-label">Work Roles</div></div>
        </div>
        <div class="stat-card">
          <div class="stat-icon"><i class="fas fa-certificate"></i></div>
          <div><div class="stat-val">${certCount}</div><div class="stat-label">Certifications</div></div>
        </div>
        <div class="stat-card">
          <div class="stat-icon"><i class="fas fa-layer-group"></i></div>
          <div><div class="stat-val">${skillCount}</div><div class="stat-label">Total Skills</div></div>
        </div>
      </div>

      <div class="card">
        <div class="card-header-row">
          <div>
            <h3><i class="fas fa-bolt"></i> Quick Actions &amp; Backup</h3>
            <p class="card-sub">Preview drafts, export backups, or restore from a saved JSON file.</p>
          </div>
        </div>
        <div class="action-row">
          <button type="button" class="btn btn-outline" id="dash-preview-btn"><i class="fas fa-eye"></i> Open Live Preview</button>
          <a href="/" target="_blank" class="btn btn-outline"><i class="fas fa-globe"></i> Open Live Portfolio</a>
          <button type="button" class="btn btn-outline" id="dash-export-btn"><i class="fas fa-download"></i> Export Backup JSON</button>
          <button type="button" class="btn btn-outline" id="dash-import-btn"><i class="fas fa-file-import"></i> Import Backup JSON</button>
          <button type="button" class="btn btn-danger" id="dash-reset-btn"><i class="fas fa-undo"></i> Discard Unsaved Edits</button>
        </div>
      </div>

      <div class="card">
        <div class="card-header-row">
          <div>
            <h3><i class="fas fa-compass"></i> Quick Jump to Editor</h3>
            <p class="card-sub">Jump directly to the section you want to update.</p>
          </div>
        </div>
        <div class="action-row">
          <button type="button" class="btn btn-outline" data-jump="appearance"><i class="fas fa-palette"></i> Customize Colors &amp; Fonts</button>
          <button type="button" class="btn btn-outline" data-jump="hero"><i class="fas fa-home"></i> Edit Hero &amp; Photo</button>
          <button type="button" class="btn btn-outline" data-jump="projects"><i class="fas fa-code-branch"></i> Add / Edit Projects</button>
          <button type="button" class="btn btn-outline" data-jump="experience"><i class="fas fa-briefcase"></i> Update Experience</button>
          <button type="button" class="btn btn-outline" data-jump="certifications"><i class="fas fa-certificate"></i> Update Certifications</button>
        </div>
      </div>
    `;

    document.getElementById('dash-preview-btn').addEventListener('click', () => previewBtn.click());
    document.getElementById('dash-export-btn').addEventListener('click', downloadPortfolioJson);
    document.getElementById('dash-import-btn').addEventListener('click', () => importJsonInput.click());
    document.getElementById('dash-reset-btn').addEventListener('click', () => {
      if (!state.dirty) {
        showToast('No unsaved changes to discard.', 'info');
        return;
      }
      if (confirm('Discard all unsaved edits and revert to the last loaded version?')) {
        state.data = JSON.parse(state.originalSnapshot);
        state.dirty = false;
        updateUnsavedBadge();
        renderActiveTab();
        showToast('Reverted unsaved changes.', 'info');
      }
    });

    contentArea.querySelectorAll('[data-jump]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const tabBtn = sidebarNav.querySelector(`[data-tab="${btn.dataset.jump}"]`);
        if (tabBtn) tabBtn.click();
      });
    });
  }

  // --- 2. Theme & Layout Customization ---
  function colorFieldHtml(label, path, value) {
    const safeVal = /^#[0-9a-fA-F]{6}$/.test(value || '') ? value : '#0a192f';
    const syncId = path.replace(/\./g, '_');
    return `
      <div class="field">
        <label>${escapeHtml(label)}</label>
        <div class="color-field">
          <input type="color" value="${safeVal}" data-bind="${path}" data-sync-color="${syncId}_txt" data-color-partner="${syncId}_clr">
          <input type="text" value="${escapeHtml(value || safeVal)}" data-bind="${path}" data-sync-color="${syncId}_clr" data-color-partner="${syncId}_txt" placeholder="#000000">
        </div>
      </div>
    `;
  }

  function toggleRowHtml(title, subtitle, path, checked) {
    return `
      <div class="toggle-row">
        <div class="toggle-info">
          <strong>${escapeHtml(title)}</strong>
          <span>${escapeHtml(subtitle)}</span>
        </div>
        <label class="switch">
          <input type="checkbox" data-bind="${path}" ${checked ? 'checked' : ''}>
          <span class="slider"></span>
        </label>
      </div>
    `;
  }

  function renderAppearanceTab() {
    const c = state.data.customization;
    const dark = c.darkTheme || {};
    const light = c.lightTheme || {};
    const sec = c.sections || {};

    contentArea.innerHTML = `
      <div class="card">
        <div class="card-header-row">
          <div>
            <h3><i class="fas fa-magic"></i> One-Click Color Presets</h3>
            <p class="card-sub">Instantly apply a curated dark + light theme palette, then fine-tune below.</p>
          </div>
        </div>
        <div class="preset-grid">
          ${THEME_PRESETS.map(
            (p, idx) => `
            <button type="button" class="preset-btn" data-preset="${idx}">
              <div class="preset-swatches">
                <span class="preset-dot" style="background:${p.dark.bg}"></span>
                <span class="preset-dot" style="background:${p.dark.primary}"></span>
                <span class="preset-dot" style="background:${p.light.primary}"></span>
              </div>
              <span style="font-weight:600;font-size:0.86rem;">${escapeHtml(p.name)}</span>
            </button>
          `
          ).join('')}
        </div>
      </div>

      <div class="card">
        <div class="card-header-row">
          <div>
            <h3><i class="fas fa-font"></i> Typography &amp; Default Mode</h3>
            <p class="card-sub">Choose site font and default dark/light preference for first-time visitors.</p>
          </div>
        </div>
        <div class="grid-2">
          <div class="field">
            <label>Primary Font Family (Google Fonts)</label>
            <select data-bind="customization.fontFamily">
              ${FONT_OPTIONS.map(
                (f) => `<option value="${f}" ${c.fontFamily === f ? 'selected' : ''}>${f}</option>`
              ).join('')}
            </select>
          </div>
          <div class="field">
            <label>Default Theme Mode</label>
            <select data-bind="customization.defaultTheme">
              <option value="dark" ${c.defaultTheme === 'dark' ? 'selected' : ''}>Dark Mode (Default)</option>
              <option value="light" ${c.defaultTheme === 'light' ? 'selected' : ''}>Light Mode</option>
            </select>
          </div>
        </div>
      </div>

      <div class="card">
        <div class="card-header-row">
          <div>
            <h3><i class="fas fa-moon"></i> Dark Theme Colors</h3>
            <p class="card-sub">Customize colors used when the site is in dark mode.</p>
          </div>
        </div>
        <div class="grid-3">
          ${colorFieldHtml('Primary Accent', 'customization.darkTheme.primary', dark.primary)}
          ${colorFieldHtml('Page Background', 'customization.darkTheme.bg', dark.bg)}
          ${colorFieldHtml('Card / Surface Background', 'customization.darkTheme.bgLight', dark.bgLight)}
          ${colorFieldHtml('Border / Subtle Surface', 'customization.darkTheme.bgLighter', dark.bgLighter)}
          ${colorFieldHtml('Main Text', 'customization.darkTheme.text', dark.text)}
          ${colorFieldHtml('Muted Text', 'customization.darkTheme.textLight', dark.textLight)}
          ${colorFieldHtml('Headings', 'customization.darkTheme.heading', dark.heading)}
        </div>
      </div>

      <div class="card">
        <div class="card-header-row">
          <div>
            <h3><i class="fas fa-sun"></i> Light Theme Colors</h3>
            <p class="card-sub">Customize colors used when visitors toggle to light mode.</p>
          </div>
        </div>
        <div class="grid-3">
          ${colorFieldHtml('Primary Accent', 'customization.lightTheme.primary', light.primary)}
          ${colorFieldHtml('Page Background', 'customization.lightTheme.bg', light.bg)}
          ${colorFieldHtml('Card / Surface Background', 'customization.lightTheme.bgLight', light.bgLight)}
          ${colorFieldHtml('Border / Subtle Surface', 'customization.lightTheme.bgLighter', light.bgLighter)}
          ${colorFieldHtml('Main Text', 'customization.lightTheme.text', light.text)}
          ${colorFieldHtml('Muted Text', 'customization.lightTheme.textLight', light.textLight)}
          ${colorFieldHtml('Headings', 'customization.lightTheme.heading', light.heading)}
        </div>
      </div>

      <div class="card">
        <div class="card-header-row">
          <div>
            <h3><i class="fas fa-sliders-h"></i> UI Effects &amp; Section Visibility</h3>
            <p class="card-sub">Show or hide portfolio sections (section numbers &amp; navigation links update automatically).</p>
          </div>
        </div>
        <div class="grid-2">
          ${toggleRowHtml('Hero 0/1 Binary Field', 'Interactive cursor-reactive 1 & 0 background animation in Hero', 'customization.showBinaryBg', c.showBinaryBg !== false)}
          ${toggleRowHtml('Page Loader Screen', 'Show animated spinner when page first loads', 'customization.showLoader', c.showLoader !== false)}
          ${toggleRowHtml('Desktop Cursor Glow', 'Subtle radial glow following mouse cursor', 'customization.showCursorGlow', c.showCursorGlow !== false)}
          ${toggleRowHtml('Hero Scroll Indicator', 'Show mouse scroll animation at bottom of hero', 'customization.showScrollIndicator', c.showScrollIndicator !== false)}
          ${toggleRowHtml('About Section', 'Display About Me section in page & navbar', 'customization.sections.about', sec.about !== false)}
          ${toggleRowHtml('Skills Grid', 'Display categorized Skills block under About', 'customization.sections.skills', sec.skills !== false)}
          ${toggleRowHtml('Experience Section', 'Display Work Experience tabs section', 'customization.sections.experience', sec.experience !== false)}
          ${toggleRowHtml('Certifications Section', 'Display Certifications cards grid', 'customization.sections.certifications', sec.certifications !== false)}
          ${toggleRowHtml('Projects Section', 'Display Featured Projects showcase', 'customization.sections.projects', sec.projects !== false)}
          ${toggleRowHtml('Other Projects Grid', 'Display Other Noteworthy Projects cards', 'customization.sections.otherProjects', sec.otherProjects !== false)}
          ${toggleRowHtml('Contact Section', 'Display Contact info & message form', 'customization.sections.contact', sec.contact !== false)}
        </div>
      </div>
    `;

    contentArea.querySelectorAll('[data-preset]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const preset = THEME_PRESETS[Number(btn.dataset.preset)];
        if (!preset) return;
        state.data.customization.darkTheme = { ...preset.dark };
        state.data.customization.lightTheme = { ...preset.light };
        markDirty();
        renderAppearanceTab();
        bindCommonInputs();
        showToast(`Applied "${preset.name}" palette! Use Live Preview to inspect.`, 'success');
      });
    });
  }

  // --- 3. Hero & Socials ---
  function renderHeroTab() {
    const h = state.data.hero;
    const socials = state.data.socials || [];

    contentArea.innerHTML = `
      <div class="card">
        <div class="card-header-row">
          <div>
            <h3><i class="fas fa-user-astronaut"></i> Hero Content &amp; Profile</h3>
            <p class="card-sub">First impression section at the top of your portfolio.</p>
          </div>
        </div>

        <div class="grid-2">
          <div class="field">
            <label>Greeting Line</label>
            <input type="text" value="${escapeHtml(h.greeting)}" data-bind="hero.greeting">
          </div>
          <div class="field">
            <label>Main Name / Heading</label>
            <input type="text" value="${escapeHtml(h.name)}" data-bind="hero.name">
          </div>
        </div>

        <div class="field">
          <label>Subtitle / Tagline</label>
          <input type="text" value="${escapeHtml(h.subtitle)}" data-bind="hero.subtitle">
        </div>

        <div class="field">
          <label>Short Bio Description</label>
          <textarea data-bind="hero.description">${escapeHtml(h.description)}</textarea>
        </div>

        <div class="grid-2">
          <div class="field">
            <label>Profile Photo</label>
            <div class="media-field">
              <img id="hero-photo-preview" class="media-preview" src="${escapeHtml(resolveAssetPreviewUrl(h.profileImage))}" alt="Profile">
              <input type="text" value="${escapeHtml(h.profileImage)}" data-bind="hero.profileImage" data-preview-img="hero-photo-preview">
              <button type="button" class="btn btn-outline btn-sm" data-upload-path="hero.profileImage">
                <i class="fas fa-upload"></i> Upload
              </button>
            </div>
          </div>

          <div class="field">
            <label>Availability Status Badge</label>
            <div style="display:flex;gap:10px;align-items:center;">
              <label class="switch">
                <input type="checkbox" data-bind="hero.showStatusBadge" ${h.showStatusBadge !== false ? 'checked' : ''}>
                <span class="slider"></span>
              </label>
              <input type="text" value="${escapeHtml(h.statusText)}" data-bind="hero.statusText" placeholder="Available for work">
            </div>
          </div>
        </div>

        <div class="grid-2" style="margin-top:16px;">
          <div class="field">
            <label>Primary CTA Button Label</label>
            <input type="text" value="${escapeHtml(h.primaryCta && h.primaryCta.label)}" data-bind="hero.primaryCta.label">
          </div>
          <div class="field">
            <label>Primary CTA Link</label>
            <input type="text" value="${escapeHtml(h.primaryCta && h.primaryCta.href)}" data-bind="hero.primaryCta.href">
          </div>
        </div>

        <div class="grid-2">
          <div class="field">
            <label>Secondary CTA Label (e.g. Download Resume)</label>
            <input type="text" value="${escapeHtml(h.secondaryCta && h.secondaryCta.label)}" data-bind="hero.secondaryCta.label">
          </div>
          <div class="field">
            <label>Secondary CTA Link / Resume PDF</label>
            <div class="media-field">
              <div class="media-preview-pdf"><i class="fas fa-file-pdf"></i></div>
              <input type="text" value="${escapeHtml(h.secondaryCta && h.secondaryCta.href)}" data-bind="hero.secondaryCta.href">
              <button type="button" class="btn btn-outline btn-sm" data-upload-path="hero.secondaryCta.href" data-upload-accept=".pdf,application/pdf" data-upload-exact="true">
                <i class="fas fa-upload"></i> PDF
              </button>
            </div>
          </div>
        </div>
      </div>

      <div class="card">
        <div class="card-header-row">
          <div>
            <h3><i class="fas fa-share-alt"></i> Social Links</h3>
            <p class="card-sub">Displayed across Hero, Contact, and Footer based on the checkboxes.</p>
          </div>
          <button type="button" class="btn btn-primary btn-sm" id="add-social-btn">
            <i class="fas fa-plus"></i> Add Social
          </button>
        </div>

        <div class="repeater-list" id="socials-list">
          ${socials
            .map(
              (s, i) => `
            <div class="repeater-item" data-index="${i}">
              <div class="repeater-item-header">
                <span class="repeater-item-title"><i class="${escapeHtml(s.icon || 'fas fa-link')}" style="color:var(--accent);margin-right:8px;"></i>${escapeHtml(s.name || 'Social Link')}</span>
                <div class="repeater-actions">
                  <button type="button" class="icon-btn" data-social-move="-1" data-idx="${i}" title="Move Up"><i class="fas fa-arrow-up"></i></button>
                  <button type="button" class="icon-btn" data-social-move="1" data-idx="${i}" title="Move Down"><i class="fas fa-arrow-down"></i></button>
                  <button type="button" class="icon-btn danger" data-social-del="${i}" title="Delete"><i class="fas fa-trash"></i></button>
                </div>
              </div>
              <div class="grid-3">
                <div class="field">
                  <label>Name</label>
                  <input type="text" value="${escapeHtml(s.name)}" data-bind="socials.${i}.name">
                </div>
                <div class="field">
                  <label>URL (https:// or mailto:)</label>
                  <input type="text" value="${escapeHtml(s.url)}" data-bind="socials.${i}.url">
                </div>
                <div class="field">
                  <label>FontAwesome Icon Class</label>
                  <input type="text" value="${escapeHtml(s.icon)}" data-bind="socials.${i}.icon" placeholder="fab fa-github">
                </div>
              </div>
              <div class="checkbox-row">
                <label class="checkbox-label"><input type="checkbox" data-bind="socials.${i}.showInHero" ${s.showInHero !== false ? 'checked' : ''}> Show in Hero</label>
                <label class="checkbox-label"><input type="checkbox" data-bind="socials.${i}.showInContact" ${s.showInContact !== false ? 'checked' : ''}> Show in Contact</label>
                <label class="checkbox-label"><input type="checkbox" data-bind="socials.${i}.showInFooter" ${s.showInFooter !== false ? 'checked' : ''}> Show in Footer</label>
              </div>
            </div>
          `
            )
            .join('')}
        </div>
      </div>
    `;

    document.getElementById('add-social-btn').addEventListener('click', () => {
      state.data.socials.push({
        name: 'New Link',
        url: 'https://',
        icon: 'fas fa-link',
        showInHero: true,
        showInContact: true,
        showInFooter: true
      });
      markDirty();
      renderActiveTab();
    });

    contentArea.querySelectorAll('[data-social-move]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (arrayMove(state.data.socials, Number(btn.dataset.idx), Number(btn.dataset.socialMove))) {
          markDirty();
          renderActiveTab();
        }
      });
    });

    contentArea.querySelectorAll('[data-social-del]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.data.socials.splice(Number(btn.dataset.socialDel), 1);
        markDirty();
        renderActiveTab();
      });
    });
  }

  // --- 4. About & Skills ---
  function renderAboutTab() {
    const a = state.data.about;
    const sk = state.data.skills;
    const paragraphs = a.paragraphs || [];
    const categories = sk.categories || [];

    contentArea.innerHTML = `
      <div class="card">
        <div class="card-header-row">
          <div>
            <h3><i class="fas fa-user"></i> About Me Content</h3>
            <p class="card-sub">Supports inline links using <code>[Link Text](https://example.com)</code> format.</p>
          </div>
          <button type="button" class="btn btn-outline btn-sm" id="add-para-btn">
            <i class="fas fa-plus"></i> Add Paragraph
          </button>
        </div>

        <div class="grid-2">
          <div class="field">
            <label>Section Heading</label>
            <input type="text" value="${escapeHtml(a.sectionTitle)}" data-bind="about.sectionTitle">
          </div>
          <div class="field">
            <label>About Image</label>
            <div class="media-field">
              <img id="about-img-preview" class="media-preview" src="${escapeHtml(resolveAssetPreviewUrl(a.image))}" alt="About">
              <input type="text" value="${escapeHtml(a.image)}" data-bind="about.image" data-preview-img="about-img-preview">
              <button type="button" class="btn btn-outline btn-sm" data-upload-path="about.image">
                <i class="fas fa-upload"></i> Upload
              </button>
            </div>
          </div>
        </div>

        <div class="repeater-list" style="margin-top:14px;">
          ${paragraphs
            .map(
              (p, i) => `
            <div class="repeater-item">
              <div class="repeater-item-header">
                <span class="repeater-item-title">Paragraph ${i + 1}</span>
                <div class="repeater-actions">
                  <button type="button" class="icon-btn danger" data-para-del="${i}" title="Remove"><i class="fas fa-trash"></i></button>
                </div>
              </div>
              <textarea data-bind="about.paragraphs.${i}">${escapeHtml(p)}</textarea>
            </div>
          `
            )
            .join('')}
        </div>

        <div class="grid-2" style="margin-top:16px;">
          <div class="field">
            <label>Recent Tech Intro Text</label>
            <input type="text" value="${escapeHtml(a.recentTechIntro)}" data-bind="about.recentTechIntro">
          </div>
          <div class="field">
            <label>Recent Technologies (comma-separated)</label>
            <input type="text" value="${escapeHtml((a.recentTech || []).join(', '))}" data-bind="about.recentTech" data-bind-type="comma">
          </div>
        </div>
      </div>

      <div class="card">
        <div class="card-header-row">
          <div>
            <h3><i class="fas fa-layer-group"></i> Skill Categories</h3>
            <p class="card-sub">Organize your skills into categorized cards.</p>
          </div>
          <button type="button" class="btn btn-primary btn-sm" id="add-skill-cat-btn">
            <i class="fas fa-plus"></i> Add Category
          </button>
        </div>

        <div class="field" style="max-width:400px;margin-bottom:18px;">
          <label>Skills Section Title</label>
          <input type="text" value="${escapeHtml(sk.sectionTitle)}" data-bind="skills.sectionTitle">
        </div>

        <div class="repeater-list">
          ${categories
            .map(
              (cat, i) => `
            <div class="repeater-item">
              <div class="repeater-item-header">
                <span class="repeater-item-title"><i class="${escapeHtml(cat.icon || 'fas fa-code')}" style="color:var(--accent);margin-right:8px;"></i>${escapeHtml(cat.name || 'Category')}</span>
                <div class="repeater-actions">
                  <button type="button" class="icon-btn" data-cat-move="-1" data-idx="${i}"><i class="fas fa-arrow-up"></i></button>
                  <button type="button" class="icon-btn" data-cat-move="1" data-idx="${i}"><i class="fas fa-arrow-down"></i></button>
                  <button type="button" class="icon-btn danger" data-cat-del="${i}"><i class="fas fa-trash"></i></button>
                </div>
              </div>
              <div class="grid-2">
                <div class="field">
                  <label>Category Name</label>
                  <input type="text" value="${escapeHtml(cat.name)}" data-bind="skills.categories.${i}.name">
                </div>
                <div class="field">
                  <label>FontAwesome Icon Class</label>
                  <input type="text" value="${escapeHtml(cat.icon)}" data-bind="skills.categories.${i}.icon" placeholder="fas fa-code">
                </div>
              </div>
              <div class="field">
                <label>Skills (comma-separated)</label>
                <input type="text" value="${escapeHtml((cat.items || []).join(', '))}" data-bind="skills.categories.${i}.items" data-bind-type="comma">
              </div>
            </div>
          `
            )
            .join('')}
        </div>
      </div>
    `;

    document.getElementById('add-para-btn').addEventListener('click', () => {
      state.data.about.paragraphs.push('');
      markDirty();
      renderActiveTab();
    });
    contentArea.querySelectorAll('[data-para-del]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.data.about.paragraphs.splice(Number(btn.dataset.paraDel), 1);
        markDirty();
        renderActiveTab();
      });
    });

    document.getElementById('add-skill-cat-btn').addEventListener('click', () => {
      state.data.skills.categories.push({ name: 'New Category', icon: 'fas fa-star', items: ['Skill 1', 'Skill 2'] });
      markDirty();
      renderActiveTab();
    });
    contentArea.querySelectorAll('[data-cat-move]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (arrayMove(state.data.skills.categories, Number(btn.dataset.idx), Number(btn.dataset.catMove))) {
          markDirty();
          renderActiveTab();
        }
      });
    });
    contentArea.querySelectorAll('[data-cat-del]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.data.skills.categories.splice(Number(btn.dataset.catDel), 1);
        markDirty();
        renderActiveTab();
      });
    });
  }

  // --- 5. Experience ---
  function renderExperienceTab() {
    const exp = state.data.experience;
    const items = exp.items || [];

    contentArea.innerHTML = `
      <div class="card">
        <div class="card-header-row">
          <div>
            <h3><i class="fas fa-briefcase"></i> Experience Settings &amp; Resume</h3>
            <p class="card-sub">Manage work history tabs and your downloadable résumé.</p>
          </div>
          <button type="button" class="btn btn-primary btn-sm" id="add-exp-btn">
            <i class="fas fa-plus"></i> Add Role
          </button>
        </div>

        <div class="grid-3" style="margin-bottom:18px;">
          <div class="field">
            <label>Section Heading</label>
            <input type="text" value="${escapeHtml(exp.sectionTitle)}" data-bind="experience.sectionTitle">
          </div>
          <div class="field">
            <label>Resume Button Label</label>
            <input type="text" value="${escapeHtml(exp.resumeButtonLabel)}" data-bind="experience.resumeButtonLabel">
          </div>
          <div class="field">
            <label>Resume PDF File</label>
            <div class="media-field">
              <input type="text" value="${escapeHtml(exp.resumeUrl)}" data-bind="experience.resumeUrl">
              <button type="button" class="btn btn-outline btn-sm" data-upload-path="experience.resumeUrl" data-upload-accept=".pdf,application/pdf" data-upload-exact="true">
                <i class="fas fa-upload"></i> PDF
              </button>
            </div>
          </div>
        </div>

        <div class="repeater-list">
          ${items
            .map(
              (job, i) => `
            <div class="repeater-item">
              <div class="repeater-item-header">
                <span class="repeater-item-title">${escapeHtml(job.role || 'Untitled Role')} ${job.company ? `@ ${escapeHtml(job.company)}` : ''}</span>
                <div class="repeater-actions">
                  <button type="button" class="icon-btn" data-exp-move="-1" data-idx="${i}"><i class="fas fa-arrow-up"></i></button>
                  <button type="button" class="icon-btn" data-exp-move="1" data-idx="${i}"><i class="fas fa-arrow-down"></i></button>
                  <button type="button" class="icon-btn danger" data-exp-del="${i}"><i class="fas fa-trash"></i></button>
                </div>
              </div>
              <div class="grid-3">
                <div class="field">
                  <label>Tab Label</label>
                  <input type="text" value="${escapeHtml(job.tabLabel)}" data-bind="experience.items.${i}.tabLabel">
                </div>
                <div class="field">
                  <label>Job Role / Title</label>
                  <input type="text" value="${escapeHtml(job.role)}" data-bind="experience.items.${i}.role">
                </div>
                <div class="field">
                  <label>Duration</label>
                  <input type="text" value="${escapeHtml(job.duration)}" data-bind="experience.items.${i}.duration" placeholder="Jan 2024 - Present">
                </div>
              </div>
              <div class="grid-2">
                <div class="field">
                  <label>Company Name</label>
                  <input type="text" value="${escapeHtml(job.company)}" data-bind="experience.items.${i}.company">
                </div>
                <div class="field">
                  <label>Company Website URL</label>
                  <input type="text" value="${escapeHtml(job.companyUrl)}" data-bind="experience.items.${i}.companyUrl">
                </div>
              </div>
              <div class="field">
                <label>Key Responsibilities / Highlights (one bullet per line)</label>
                <textarea data-bind="experience.items.${i}.highlights" data-bind-type="lines">${escapeHtml((job.highlights || []).join('\n'))}</textarea>
              </div>
              <div class="field">
                <label>Technologies Used (comma-separated)</label>
                <input type="text" value="${escapeHtml((job.tech || []).join(', '))}" data-bind="experience.items.${i}.tech" data-bind-type="comma">
              </div>
            </div>
          `
            )
            .join('')}
        </div>
      </div>
    `;

    document.getElementById('add-exp-btn').addEventListener('click', () => {
      state.data.experience.items.unshift({
        id: 'job-' + Date.now(),
        tabLabel: 'Company',
        role: 'Software Engineer',
        company: 'Company Name',
        companyUrl: '#',
        duration: '2025 - Present',
        highlights: ['Built scalable web applications'],
        tech: ['React', 'Node.js']
      });
      markDirty();
      renderActiveTab();
    });

    contentArea.querySelectorAll('[data-exp-move]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (arrayMove(state.data.experience.items, Number(btn.dataset.idx), Number(btn.dataset.expMove))) {
          markDirty();
          renderActiveTab();
        }
      });
    });

    contentArea.querySelectorAll('[data-exp-del]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (confirm('Delete this experience entry?')) {
          state.data.experience.items.splice(Number(btn.dataset.expDel), 1);
          markDirty();
          renderActiveTab();
        }
      });
    });
  }

  // --- 6. Certifications ---
  function renderCertificationsTab() {
    const certs = state.data.certifications;
    const items = certs.items || [];

    contentArea.innerHTML = `
      <div class="card">
        <div class="card-header-row">
          <div>
            <h3><i class="fas fa-certificate"></i> Certifications</h3>
            <p class="card-sub">Add, edit, or reorder your professional certificates and badges.</p>
          </div>
          <button type="button" class="btn btn-primary btn-sm" id="add-cert-btn">
            <i class="fas fa-plus"></i> Add Certification
          </button>
        </div>

        <div class="field" style="max-width:400px;margin-bottom:18px;">
          <label>Section Heading</label>
          <input type="text" value="${escapeHtml(certs.sectionTitle)}" data-bind="certifications.sectionTitle">
        </div>

        <div class="repeater-list">
          ${items
            .map(
              (cert, i) => `
            <div class="repeater-item">
              <div class="repeater-item-header">
                <span class="repeater-item-title">${escapeHtml(cert.title || 'New Certification')} — ${escapeHtml(cert.issuer || '')}</span>
                <div class="repeater-actions">
                  <button type="button" class="icon-btn" data-cert-move="-1" data-idx="${i}"><i class="fas fa-arrow-up"></i></button>
                  <button type="button" class="icon-btn" data-cert-move="1" data-idx="${i}"><i class="fas fa-arrow-down"></i></button>
                  <button type="button" class="icon-btn danger" data-cert-del="${i}"><i class="fas fa-trash"></i></button>
                </div>
              </div>
              <div class="grid-3">
                <div class="field">
                  <label>Certificate Title</label>
                  <input type="text" value="${escapeHtml(cert.title)}" data-bind="certifications.items.${i}.title">
                </div>
                <div class="field">
                  <label>Issuer Organization</label>
                  <input type="text" value="${escapeHtml(cert.issuer)}" data-bind="certifications.items.${i}.issuer">
                </div>
                <div class="field">
                  <label>Issue Date</label>
                  <input type="text" value="${escapeHtml(cert.date)}" data-bind="certifications.items.${i}.date" placeholder="March 2026">
                </div>
              </div>
              <div class="grid-3">
                <div class="field">
                  <label>Credential ID</label>
                  <input type="text" value="${escapeHtml(cert.credentialId)}" data-bind="certifications.items.${i}.credentialId">
                </div>
                <div class="field">
                  <label>Verification URL</label>
                  <input type="text" value="${escapeHtml(cert.verifyUrl)}" data-bind="certifications.items.${i}.verifyUrl">
                </div>
                <div class="field">
                  <label>Icon Class</label>
                  <input type="text" value="${escapeHtml(cert.icon)}" data-bind="certifications.items.${i}.icon" placeholder="fas fa-university">
                </div>
              </div>
              <div class="field">
                <label>Issuer Badge / Logo Image</label>
                <div class="media-field">
                  <img id="cert-img-${i}" class="media-preview" src="${escapeHtml(resolveAssetPreviewUrl(cert.badgeImage))}" alt="Badge">
                  <input type="text" value="${escapeHtml(cert.badgeImage)}" data-bind="certifications.items.${i}.badgeImage" data-preview-img="cert-img-${i}">
                  <button type="button" class="btn btn-outline btn-sm" data-upload-path="certifications.items.${i}.badgeImage">
                    <i class="fas fa-upload"></i> Upload
                  </button>
                </div>
              </div>
            </div>
          `
            )
            .join('')}
        </div>
      </div>
    `;

    document.getElementById('add-cert-btn').addEventListener('click', () => {
      state.data.certifications.items.unshift({
        title: 'New Certification',
        issuer: 'Organization',
        date: '2026',
        credentialId: '',
        verifyUrl: '#',
        badgeImage: '',
        icon: 'fas fa-certificate'
      });
      markDirty();
      renderActiveTab();
    });

    contentArea.querySelectorAll('[data-cert-move]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (arrayMove(state.data.certifications.items, Number(btn.dataset.idx), Number(btn.dataset.certMove))) {
          markDirty();
          renderActiveTab();
        }
      });
    });

    contentArea.querySelectorAll('[data-cert-del]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (confirm('Delete this certification?')) {
          state.data.certifications.items.splice(Number(btn.dataset.certDel), 1);
          markDirty();
          renderActiveTab();
        }
      });
    });
  }

  // --- 7. Projects ---
  function renderProjectsTab() {
    const p = state.data.projects;
    const featured = p.featured || [];
    const other = p.other || [];

    contentArea.innerHTML = `
      <div class="card">
        <div class="card-header-row">
          <div>
            <h3><i class="fas fa-star"></i> Featured Projects</h3>
            <p class="card-sub">Large showcase projects with screenshots and descriptions.</p>
          </div>
          <button type="button" class="btn btn-primary btn-sm" id="add-featured-btn">
            <i class="fas fa-plus"></i> Add Featured Project
          </button>
        </div>

        <div class="grid-2" style="margin-bottom:18px;">
          <div class="field">
            <label>Projects Section Heading</label>
            <input type="text" value="${escapeHtml(p.sectionTitle)}" data-bind="projects.sectionTitle">
          </div>
          <div class="field">
            <label>Other Projects Subheading</label>
            <input type="text" value="${escapeHtml(p.otherSectionTitle)}" data-bind="projects.otherSectionTitle">
          </div>
        </div>

        <div class="repeater-list">
          ${featured
            .map(
              (proj, i) => `
            <div class="repeater-item">
              <div class="repeater-item-header">
                <span class="repeater-item-title">#${i + 1} ${escapeHtml(proj.title || 'Untitled Project')}</span>
                <div class="repeater-actions">
                  <button type="button" class="icon-btn" data-feat-move="-1" data-idx="${i}"><i class="fas fa-arrow-up"></i></button>
                  <button type="button" class="icon-btn" data-feat-move="1" data-idx="${i}"><i class="fas fa-arrow-down"></i></button>
                  <button type="button" class="icon-btn danger" data-feat-del="${i}"><i class="fas fa-trash"></i></button>
                </div>
              </div>
              <div class="grid-2">
                <div class="field">
                  <label>Project Title</label>
                  <input type="text" value="${escapeHtml(proj.title)}" data-bind="projects.featured.${i}.title">
                </div>
                <div class="field">
                  <label>Overline Tag</label>
                  <input type="text" value="${escapeHtml(proj.overline)}" data-bind="projects.featured.${i}.overline" placeholder="Featured Project">
                </div>
              </div>
              <div class="field">
                <label>Description</label>
                <textarea data-bind="projects.featured.${i}.description">${escapeHtml(proj.description)}</textarea>
              </div>
              <div class="grid-3">
                <div class="field">
                  <label>Technologies (comma-separated)</label>
                  <input type="text" value="${escapeHtml((proj.tech || []).join(', '))}" data-bind="projects.featured.${i}.tech" data-bind-type="comma">
                </div>
                <div class="field">
                  <label>GitHub URL</label>
                  <input type="text" value="${escapeHtml(proj.githubUrl)}" data-bind="projects.featured.${i}.githubUrl">
                </div>
                <div class="field">
                  <label>Live Demo URL</label>
                  <input type="text" value="${escapeHtml(proj.liveUrl)}" data-bind="projects.featured.${i}.liveUrl">
                </div>
              </div>
              <div class="field">
                <label>Project Screenshot</label>
                <div class="media-field">
                  <img id="feat-img-${i}" class="media-preview" src="${escapeHtml(resolveAssetPreviewUrl(proj.image))}" alt="Screenshot">
                  <input type="text" value="${escapeHtml(proj.image)}" data-bind="projects.featured.${i}.image" data-preview-img="feat-img-${i}">
                  <button type="button" class="btn btn-outline btn-sm" data-upload-path="projects.featured.${i}.image">
                    <i class="fas fa-upload"></i> Upload
                  </button>
                </div>
              </div>
            </div>
          `
            )
            .join('')}
        </div>
      </div>

      <div class="card">
        <div class="card-header-row">
          <div>
            <h3><i class="fas fa-folder-open"></i> Other Noteworthy Projects</h3>
            <p class="card-sub">Compact project cards displayed in the 3-column grid below featured work.</p>
          </div>
          <button type="button" class="btn btn-primary btn-sm" id="add-other-btn">
            <i class="fas fa-plus"></i> Add Card Project
          </button>
        </div>

        <div class="repeater-list">
          ${other
            .map(
              (proj, i) => `
            <div class="repeater-item">
              <div class="repeater-item-header">
                <span class="repeater-item-title">${escapeHtml(proj.title || 'Project Card')}</span>
                <div class="repeater-actions">
                  <button type="button" class="icon-btn" data-other-move="-1" data-idx="${i}"><i class="fas fa-arrow-up"></i></button>
                  <button type="button" class="icon-btn" data-other-move="1" data-idx="${i}"><i class="fas fa-arrow-down"></i></button>
                  <button type="button" class="icon-btn danger" data-other-del="${i}"><i class="fas fa-trash"></i></button>
                </div>
              </div>
              <div class="grid-3">
                <div class="field">
                  <label>Title</label>
                  <input type="text" value="${escapeHtml(proj.title)}" data-bind="projects.other.${i}.title">
                </div>
                <div class="field">
                  <label>GitHub URL</label>
                  <input type="text" value="${escapeHtml(proj.githubUrl)}" data-bind="projects.other.${i}.githubUrl">
                </div>
                <div class="field">
                  <label>Live Demo URL</label>
                  <input type="text" value="${escapeHtml(proj.liveUrl)}" data-bind="projects.other.${i}.liveUrl">
                </div>
              </div>
              <div class="field">
                <label>Short Description</label>
                <textarea data-bind="projects.other.${i}.description" style="min-height:70px;">${escapeHtml(proj.description)}</textarea>
              </div>
              <div class="field">
                <label>Tech Stack (comma-separated)</label>
                <input type="text" value="${escapeHtml((proj.tech || []).join(', '))}" data-bind="projects.other.${i}.tech" data-bind-type="comma">
              </div>
            </div>
          `
            )
            .join('')}
        </div>
      </div>
    `;

    document.getElementById('add-featured-btn').addEventListener('click', () => {
      state.data.projects.featured.unshift({
        overline: 'Featured Project',
        title: 'New Project Title',
        description: 'Describe what you built and the problem it solves.',
        tech: ['React', 'Node.js'],
        githubUrl: 'https://github.com/Hrshaya2',
        liveUrl: '#',
        image: 'assets/images/project1.png'
      });
      markDirty();
      renderActiveTab();
    });

    document.getElementById('add-other-btn').addEventListener('click', () => {
      state.data.projects.other.unshift({
        title: 'New Mini Project',
        description: 'A brief summary of this project.',
        tech: ['JavaScript', 'HTML/CSS'],
        githubUrl: '#',
        liveUrl: '#'
      });
      markDirty();
      renderActiveTab();
    });

    contentArea.querySelectorAll('[data-feat-move]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (arrayMove(state.data.projects.featured, Number(btn.dataset.idx), Number(btn.dataset.featMove))) {
          markDirty();
          renderActiveTab();
        }
      });
    });
    contentArea.querySelectorAll('[data-feat-del]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (confirm('Delete this featured project?')) {
          state.data.projects.featured.splice(Number(btn.dataset.featDel), 1);
          markDirty();
          renderActiveTab();
        }
      });
    });

    contentArea.querySelectorAll('[data-other-move]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (arrayMove(state.data.projects.other, Number(btn.dataset.idx), Number(btn.dataset.otherMove))) {
          markDirty();
          renderActiveTab();
        }
      });
    });
    contentArea.querySelectorAll('[data-other-del]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (confirm('Delete this project card?')) {
          state.data.projects.other.splice(Number(btn.dataset.otherDel), 1);
          markDirty();
          renderActiveTab();
        }
      });
    });
  }

  // --- 8. Contact & Footer ---
  function renderContactTab() {
    const c = state.data.contact;
    const f = state.data.footer;

    contentArea.innerHTML = `
      <div class="card">
        <div class="card-header-row">
          <div>
            <h3><i class="fas fa-envelope"></i> Contact Information &amp; Form</h3>
            <p class="card-sub">Update contact details and Web3Forms integration key.</p>
          </div>
        </div>

        <div class="grid-2">
          <div class="field">
            <label>Section Title</label>
            <input type="text" value="${escapeHtml(c.sectionTitle)}" data-bind="contact.sectionTitle">
          </div>
          <div class="field">
            <label>Subheading</label>
            <input type="text" value="${escapeHtml(c.heading)}" data-bind="contact.heading">
          </div>
        </div>

        <div class="field">
          <label>Intro Description</label>
          <textarea data-bind="contact.description">${escapeHtml(c.description)}</textarea>
        </div>

        <div class="grid-3">
          <div class="field">
            <label>Email Address</label>
            <input type="email" value="${escapeHtml(c.email)}" data-bind="contact.email">
          </div>
          <div class="field">
            <label>Phone Number</label>
            <input type="text" value="${escapeHtml(c.phone)}" data-bind="contact.phone">
          </div>
          <div class="field">
            <label>Location / Address</label>
            <input type="text" value="${escapeHtml(c.location)}" data-bind="contact.location">
          </div>
        </div>

        <div class="grid-2" style="margin-top:14px;">
          <div class="field">
            <label>Web3Forms Access Key</label>
            <input type="text" value="${escapeHtml(c.web3formsKey)}" data-bind="contact.web3formsKey">
            <small class="hint">Used by the Contact form to forward emails via api.web3forms.com.</small>
          </div>
          <div class="field" style="display:flex;align-items:flex-end;">
            ${toggleRowHtml('Show Contact Form', 'Allow visitors to send direct messages', 'contact.showForm', c.showForm !== false)}
          </div>
        </div>
      </div>

      <div class="card">
        <div class="card-header-row">
          <div>
            <h3><i class="fas fa-shoe-prints"></i> Footer Details</h3>
            <p class="card-sub">Customize branding and bottom credit text.</p>
          </div>
        </div>

        <div class="grid-2">
          <div class="field">
            <label>Footer Brand Name</label>
            <input type="text" value="${escapeHtml(f.brandName)}" data-bind="footer.brandName">
          </div>
          <div class="field">
            <label>Footer Tagline</label>
            <input type="text" value="${escapeHtml(f.tagline)}" data-bind="footer.tagline">
          </div>
          <div class="field">
            <label>Credit Prefix</label>
            <input type="text" value="${escapeHtml(f.creditText)}" data-bind="footer.creditText" placeholder="Designed & Built by">
          </div>
          <div class="field">
            <label>Credit Name</label>
            <input type="text" value="${escapeHtml(f.creditName)}" data-bind="footer.creditName">
          </div>
        </div>
      </div>
    `;
  }

  // --- 9. General, SEO & Raw JSON ---
  function renderSeoTab() {
    const m = state.data.meta;

    contentArea.innerHTML = `
      <div class="card">
        <div class="card-header-row">
          <div>
            <h3><i class="fas fa-search"></i> General &amp; SEO Metadata</h3>
            <p class="card-sub">Controls browser tab title, search engine snippet, navbar logo, and favicon.</p>
          </div>
        </div>

        <div class="grid-2">
          <div class="field">
            <label>Browser Page Title</label>
            <input type="text" value="${escapeHtml(m.title)}" data-bind="meta.title">
          </div>
          <div class="field">
            <label>Navbar Logo Text</label>
            <input type="text" value="${escapeHtml(m.logoText)}" data-bind="meta.logoText">
          </div>
        </div>

        <div class="field">
          <label>Meta Description</label>
          <textarea data-bind="meta.description" style="min-height:72px;">${escapeHtml(m.description)}</textarea>
        </div>

        <div class="grid-2">
          <div class="field">
            <label>Meta Keywords (comma-separated)</label>
            <input type="text" value="${escapeHtml(m.keywords)}" data-bind="meta.keywords">
          </div>
          <div class="field">
            <label>Author Name</label>
            <input type="text" value="${escapeHtml(m.author)}" data-bind="meta.author">
          </div>
        </div>

        <div class="field" style="margin-top:14px;">
          <label>Favicon Image</label>
          <div class="media-field">
            <img id="favicon-preview" class="media-preview" src="${escapeHtml(resolveAssetPreviewUrl(m.favicon))}" alt="Favicon">
            <input type="text" value="${escapeHtml(m.favicon)}" data-bind="meta.favicon" data-preview-img="favicon-preview">
            <button type="button" class="btn btn-outline btn-sm" data-upload-path="meta.favicon">
              <i class="fas fa-upload"></i> Upload
            </button>
          </div>
        </div>
      </div>

      <div class="card">
        <div class="card-header-row">
          <div>
            <h3><i class="fas fa-code"></i> Raw JSON Editor (Advanced)</h3>
            <p class="card-sub">Inspect or directly edit the full <code>data/portfolio.json</code> payload.</p>
          </div>
          <button type="button" class="btn btn-outline btn-sm" id="apply-raw-json-btn">
            <i class="fas fa-check"></i> Apply Raw JSON
          </button>
        </div>
        <textarea id="raw-json-editor" class="code-editor">${escapeHtml(JSON.stringify(state.data, null, 2))}</textarea>
      </div>
    `;

    document.getElementById('apply-raw-json-btn').addEventListener('click', () => {
      try {
        const parsed = JSON.parse(document.getElementById('raw-json-editor').value);
        state.data = parsed;
        markDirty();
        showToast('Raw JSON applied to draft! Click Publish to save live.', 'success');
      } catch (err) {
        showToast('Invalid JSON syntax: ' + err.message, 'error');
      }
    });
  }

  // Warn before closing with unsaved changes
  window.addEventListener('beforeunload', (e) => {
    if (state.dirty) {
      e.preventDefault();
      e.returnValue = '';
    }
  });

  // Boot
  checkAuthStatus();
})();
