/* ===================================
   Portfolio Dynamic Content & Theme Loader
   Hydrates index.html from data/portfolio.json
   Supports live draft preview via ?preview=1
   =================================== */

(function () {
  'use strict';

  const PREVIEW_STORAGE_KEY = 'portfolio_admin_preview_draft';

  const GOOGLE_FONTS = {
    Inter: 'Inter:wght@300;400;500;600;700',
    Poppins: 'Poppins:wght@300;400;500;600;700',
    'Space Grotesk': 'Space+Grotesk:wght@300;400;500;600;700',
    'Plus Jakarta Sans': 'Plus+Jakarta+Sans:wght@300;400;500;600;700',
    Outfit: 'Outfit:wght@300;400;500;600;700',
    'DM Sans': 'DM+Sans:wght@300;400;500;600;700'
  };

  function escapeHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function sanitizeUrl(url, fallback = '#') {
    if (!url || typeof url !== 'string') return fallback;
    const trimmed = url.trim();
    if (!trimmed) return fallback;
    if (
      trimmed.startsWith('http://') ||
      trimmed.startsWith('https://') ||
      trimmed.startsWith('mailto:') ||
      trimmed.startsWith('tel:') ||
      trimmed.startsWith('#') ||
      trimmed.startsWith('/') ||
      trimmed.startsWith('assets/') ||
      trimmed.startsWith('data:image/')
    ) {
      return trimmed;
    }
    return fallback;
  }

  function renderRichText(text) {
    const escaped = escapeHtml(text);
    // Support simple markdown links: [Link Text](https://example.com)
    return escaped.replace(/\[([^\]]+)\]\(([^)]+)\)/g, (_, label, rawUrl) => {
      const safe = sanitizeUrl(rawUrl.replace(/&amp;/g, '&'));
      const external = safe.startsWith('http://') || safe.startsWith('https://');
      const attrs = external ? ' target="_blank" rel="noopener noreferrer"' : '';
      return `<a href="${escapeHtml(safe)}" class="inline-link"${attrs}>${label}</a>`;
    });
  }

  function hexToRgba(hex, alpha) {
    if (typeof hex !== 'string') return `rgba(100, 255, 218, ${alpha})`;
    const clean = hex.replace('#', '').trim();
    if (!/^[0-9a-fA-F]{3}$|^[0-9a-fA-F]{6}$/.test(clean)) {
      return `rgba(100, 255, 218, ${alpha})`;
    }
    const full = clean.length === 3
      ? clean.split('').map((c) => c + c).join('')
      : clean;
    const r = parseInt(full.slice(0, 2), 16);
    const g = parseInt(full.slice(2, 4), 16);
    const b = parseInt(full.slice(4, 6), 16);
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
  }

  function ensureGoogleFont(fontName) {
    const spec = GOOGLE_FONTS[fontName];
    if (!spec) return;
    let link = document.getElementById('dynamic-google-font');
    if (!link) {
      link = document.createElement('link');
      link.id = 'dynamic-google-font';
      link.rel = 'stylesheet';
      document.head.appendChild(link);
    }
    const href = `https://fonts.googleapis.com/css2?family=${spec}&display=swap`;
    if (link.href !== href) {
      link.href = href;
    }
  }

  function applyCustomization(custom = {}) {
    const dark = custom.darkTheme || {};
    const light = custom.lightTheme || {};
    const fontFamily = custom.fontFamily || 'Inter';

    ensureGoogleFont(fontFamily);

    const darkBg = dark.bg || '#0a192f';
    const darkBgLight = dark.bgLight || '#112240';
    const darkBgLighter = dark.bgLighter || '#1d3461';
    const darkPrimary = dark.primary || '#60f452';
    const darkText = dark.text || '#ccd6f6';
    const darkTextLight = dark.textLight || '#8892b0';
    const darkHeading = dark.heading || '#ccd6f6';

    const lightBg = light.bg || '#f8fafc';
    const lightBgLight = light.bgLight || '#ffffff';
    const lightBgLighter = light.bgLighter || '#e2e8f0';
    const lightPrimary = light.primary || '#0ea5e9';
    const lightText = light.text || '#334155';
    const lightTextLight = light.textLight || '#64748b';
    const lightHeading = light.heading || '#1e293b';

    let styleTag = document.getElementById('dynamic-theme-overrides');
    if (!styleTag) {
      styleTag = document.createElement('style');
      styleTag.id = 'dynamic-theme-overrides';
      document.head.appendChild(styleTag);
    }

    styleTag.textContent = `
      :root {
        --color-bg: ${darkBg};
        --color-bg-light: ${darkBgLight};
        --color-bg-lighter: ${darkBgLighter};
        --color-primary: ${darkPrimary};
        --color-primary-tint: ${hexToRgba(darkPrimary, 0.1)};
        --color-text: ${darkText};
        --color-text-light: ${darkTextLight};
        --color-heading: ${darkHeading};
        --font-primary: '${fontFamily}', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      }
      .navbar {
        background-color: ${hexToRgba(darkBg, 0.72)};
      }
      .navbar.scrolled {
        background-color: ${hexToRgba(darkBg, 0.86)};
      }
      .cursor-glow {
        background: radial-gradient(circle, ${hexToRgba(darkPrimary, 0.09)} 0%, transparent 70%);
      }
      [data-theme="light"] {
        --color-bg: ${lightBg};
        --color-bg-light: ${lightBgLight};
        --color-bg-lighter: ${lightBgLighter};
        --color-primary: ${lightPrimary};
        --color-primary-tint: ${hexToRgba(lightPrimary, 0.1)};
        --color-text: ${lightText};
        --color-text-light: ${lightTextLight};
        --color-heading: ${lightHeading};
      }
      [data-theme="light"] .navbar {
        background-color: ${hexToRgba(lightBg, 0.76)};
      }
      [data-theme="light"] .navbar.scrolled {
        background-color: ${hexToRgba(lightBg, 0.88)};
      }
      [data-theme="light"] .cursor-glow {
        background: radial-gradient(circle, ${hexToRgba(lightPrimary, 0.09)} 0%, transparent 70%);
      }
    `;

    // Default theme (if visitor hasn't manually toggled or if in preview mode)
    const isPreview = new URLSearchParams(window.location.search).get('preview') === '1';
    const savedTheme = localStorage.getItem('theme');
    const desiredTheme = isPreview
      ? (custom.defaultTheme || 'dark')
      : (savedTheme || custom.defaultTheme || 'dark');

    document.documentElement.setAttribute('data-theme', desiredTheme);
    if (typeof window.updateThemeIcon === 'function') {
      window.updateThemeIcon(desiredTheme);
    }

    // Loader toggle
    const loader = document.getElementById('loader');
    if (loader && custom.showLoader === false) {
      loader.classList.add('hidden');
      loader.style.display = 'none';
      document.body.classList.remove('no-scroll');
    }

    // Cursor glow toggle
    const cursorGlow = document.getElementById('cursor-glow');
    if (cursorGlow) {
      cursorGlow.style.display = custom.showCursorGlow === false ? 'none' : '';
    }

    // Hero Interactive 0/1 Binary Background toggle & palette sync
    if (window.HeroBinaryBg) {
      window.HeroBinaryBg.setEnabled(custom.showBinaryBg !== false);
      window.HeroBinaryBg.refreshPalette();
    }

    // Scroll indicator toggle
    const scrollIndicator = document.querySelector('.scroll-indicator');
    if (scrollIndicator) {
      scrollIndicator.style.display = custom.showScrollIndicator === false ? 'none' : '';
    }
  }

  function applyMeta(meta = {}) {
    if (meta.title) document.title = meta.title;
    const desc = document.querySelector('meta[name="description"]');
    if (desc && meta.description) desc.setAttribute('content', meta.description);
    const kw = document.querySelector('meta[name="keywords"]');
    if (kw && meta.keywords) kw.setAttribute('content', meta.keywords);
    const author = document.querySelector('meta[name="author"]');
    if (author && meta.author) author.setAttribute('content', meta.author);
    const favicon = document.querySelector('link[rel="icon"]');
    if (favicon && meta.favicon) favicon.setAttribute('href', sanitizeUrl(meta.favicon));
    const logoText = document.querySelector('.nav-logo .logo-text');
    if (logoText && meta.logoText) logoText.textContent = meta.logoText;
  }

  function renderSocialLinks(container, socials, filterKey) {
    if (!container || !Array.isArray(socials)) return;
    const filtered = socials.filter((s) => s && s[filterKey] !== false && s.url);
    container.innerHTML = filtered
      .map((s) => {
        const safeUrl = sanitizeUrl(s.url);
        const external = safeUrl.startsWith('http://') || safeUrl.startsWith('https://');
        const targetAttrs = external ? ' target="_blank" rel="noopener noreferrer"' : '';
        return `<a href="${escapeHtml(safeUrl)}"${targetAttrs} aria-label="${escapeHtml(s.name || 'Social')}"><i class="${escapeHtml(s.icon || 'fas fa-link')}"></i></a>`;
      })
      .join('');
  }

  function applyHero(hero = {}, socials = []) {
    const profileImg = document.getElementById('profile-img');
    if (profileImg && hero.profileImage) {
      profileImg.src = sanitizeUrl(hero.profileImage);
      if (hero.profileAlt) profileImg.alt = hero.profileAlt;
    }

    const statusBadge = document.querySelector('.hero .status-badge');
    if (statusBadge) {
      if (hero.showStatusBadge === false) {
        statusBadge.style.display = 'none';
      } else {
        statusBadge.style.display = '';
        statusBadge.innerHTML = `<span class="status-dot"></span> ${escapeHtml(hero.statusText || 'Available for work')}`;
      }
    }

    const greetingEl = document.querySelector('.hero-greeting');
    if (greetingEl && hero.greeting != null) greetingEl.textContent = hero.greeting;

    const titleEl = document.querySelector('.hero-title');
    if (titleEl && hero.name != null) titleEl.textContent = hero.name;

    const subtitleEl = document.querySelector('.hero-subtitle');
    if (subtitleEl && hero.subtitle != null) subtitleEl.textContent = hero.subtitle;

    const descEl = document.querySelector('.hero-description');
    if (descEl && hero.description != null) descEl.textContent = hero.description;

    const ctaContainer = document.querySelector('.hero-cta');
    if (ctaContainer) {
      const ctas = [];
      if (hero.primaryCta && hero.primaryCta.label) {
        const href = sanitizeUrl(hero.primaryCta.href, '#projects');
        const ext = hero.primaryCta.newTab ? ' target="_blank" rel="noopener noreferrer"' : '';
        ctas.push(
          `<a href="${escapeHtml(href)}" class="btn btn-primary"${ext}><span>${escapeHtml(hero.primaryCta.label)}</span><i class="fas fa-arrow-right"></i></a>`
        );
      }
      if (hero.secondaryCta && hero.secondaryCta.label) {
        const href = sanitizeUrl(hero.secondaryCta.href, '#');
        const ext = hero.secondaryCta.newTab !== false ? ' target="_blank" rel="noopener noreferrer"' : '';
        ctas.push(
          `<a href="${escapeHtml(href)}" class="btn btn-outline"${ext}><span>${escapeHtml(hero.secondaryCta.label)}</span><i class="fas fa-download"></i></a>`
        );
      }
      if (ctas.length) ctaContainer.innerHTML = ctas.join('');
    }

    renderSocialLinks(document.querySelector('.hero-social'), socials, 'showInHero');
  }

  function applyAboutAndSkills(about = {}, skills = {}, showSkills = true) {
    const aboutText = document.querySelector('#about .about-text');
    if (aboutText) {
      const paragraphs = Array.isArray(about.paragraphs) ? about.paragraphs : [];
      const recentTech = Array.isArray(about.recentTech) ? about.recentTech : [];

      const pHtml = paragraphs.map((p) => `<p>${renderRichText(p)}</p>`).join('');
      const introHtml = about.recentTechIntro ? `<p>${escapeHtml(about.recentTechIntro)}</p>` : '';
      const techHtml = recentTech.length
        ? `<ul class="skills-list">${recentTech
            .map((t) => `<li><i class="fas fa-caret-right"></i> ${escapeHtml(t)}</li>`)
            .join('')}</ul>`
        : '';

      aboutText.innerHTML = pHtml + introHtml + techHtml;
    }

    const aboutImg = document.querySelector('#about .about-image img');
    if (aboutImg && about.image) {
      aboutImg.src = sanitizeUrl(about.image);
      if (about.imageAlt) aboutImg.alt = about.imageAlt;
    }

    const skillsSection = document.querySelector('#about .skills-section');
    if (skillsSection) {
      skillsSection.style.display = showSkills === false ? 'none' : '';
      const skillsTitle = skillsSection.querySelector('.skills-title');
      if (skillsTitle && skills.sectionTitle) skillsTitle.textContent = skills.sectionTitle;

      const skillsGrid = skillsSection.querySelector('.skills-grid');
      if (skillsGrid && Array.isArray(skills.categories)) {
        skillsGrid.innerHTML = skills.categories
          .map(
            (cat) => `
            <div class="skill-category">
              <h4><i class="${escapeHtml(cat.icon || 'fas fa-code')}"></i> ${escapeHtml(cat.name || '')}</h4>
              <div class="skill-tags">
                ${(Array.isArray(cat.items) ? cat.items : [])
                  .map((item) => `<span class="skill-tag">${escapeHtml(item)}</span>`)
                  .join('')}
              </div>
            </div>
          `
          )
          .join('');
      }
    }
  }

  function applyExperience(experience = {}) {
    const expContent = document.querySelector('#experience .experience-content');
    const items = Array.isArray(experience.items) ? experience.items : [];

    if (expContent) {
      if (items.length === 0) {
        expContent.innerHTML = '<p style="color: var(--color-text-light);">No experience entries yet.</p>';
      } else {
        const tabsHtml = items
          .map(
            (job, idx) =>
              `<button class="tab-btn${idx === 0 ? ' active' : ''}" data-tab="exp-job-${idx}">${escapeHtml(job.tabLabel || job.company || `Role ${idx + 1}`)}</button>`
          )
          .join('');

        const panelsHtml = items
          .map((job, idx) => {
            const companyUrl = sanitizeUrl(job.companyUrl, '#');
            const companyExt = companyUrl.startsWith('http') ? ' target="_blank" rel="noopener noreferrer"' : '';
            const highlights = (Array.isArray(job.highlights) ? job.highlights : [])
              .map((h) => `<li><i class="fas fa-caret-right"></i> ${escapeHtml(h)}</li>`)
              .join('');
            const tech = (Array.isArray(job.tech) ? job.tech : [])
              .map((t) => `<span>${escapeHtml(t)}</span>`)
              .join('');

            return `
              <div class="experience-panel${idx === 0 ? ' active' : ''}" id="exp-job-${idx}">
                <h3 class="job-title">
                  ${escapeHtml(job.role || '')}
                  ${
                    job.company
                      ? `<span class="company"> @ <a href="${escapeHtml(companyUrl)}"${companyExt}>${escapeHtml(job.company)}</a></span>`
                      : ''
                  }
                </h3>
                ${
                  job.duration
                    ? `<p class="job-duration"><i class="far fa-calendar-alt"></i> ${escapeHtml(job.duration)}</p>`
                    : ''
                }
                <ul class="job-description">${highlights}</ul>
                <div class="job-tech">${tech}</div>
              </div>
            `;
          })
          .join('');

        expContent.innerHTML = `
          <div class="experience-tabs">
            ${tabsHtml}
            <div class="tab-indicator"></div>
          </div>
          <div class="experience-panels">
            ${panelsHtml}
          </div>
        `;
      }
    }

    const resumeLink = document.querySelector('#experience .resume-link a');
    if (resumeLink) {
      if (experience.resumeUrl) {
        resumeLink.href = sanitizeUrl(experience.resumeUrl, '#');
        resumeLink.parentElement.style.display = '';
      } else {
        resumeLink.parentElement.style.display = 'none';
      }
      const span = resumeLink.querySelector('span');
      if (span && experience.resumeButtonLabel) {
        span.textContent = experience.resumeButtonLabel;
      }
    }
  }

  function applyCertifications(certifications = {}) {
    const grid = document.querySelector('#certifications .certifications-grid');
    if (!grid) return;
    const items = Array.isArray(certifications.items) ? certifications.items : [];

    grid.innerHTML = items
      .map((cert) => {
        const verifyUrl = sanitizeUrl(cert.verifyUrl, '');
        const hasVerify = verifyUrl && verifyUrl !== '#';
        return `
          <div class="cert-card fade-in visible">
            <div class="cert-icon">
              <i class="${escapeHtml(cert.icon || 'fas fa-certificate')}"></i>
            </div>
            <div class="cert-content">
              <h3>${escapeHtml(cert.title || '')}</h3>
              <p class="cert-issuer">${escapeHtml(cert.issuer || '')}</p>
              ${cert.date ? `<p class="cert-date"><i class="far fa-calendar-alt"></i> Issued: ${escapeHtml(cert.date)}</p>` : ''}
              ${cert.credentialId ? `<p class="cert-id"><i class="fas fa-fingerprint"></i> Credential ID: ${escapeHtml(cert.credentialId)}</p>` : ''}
              ${
                verifyUrl
                  ? `<a href="${escapeHtml(verifyUrl)}" class="cert-verify"${hasVerify ? ' target="_blank" rel="noopener noreferrer"' : ''}><i class="fas fa-external-link-alt"></i> Verify Certificate</a>`
                  : ''
              }
            </div>
            ${
              cert.badgeImage
                ? `<div class="cert-badge"><img src="${escapeHtml(sanitizeUrl(cert.badgeImage))}" alt="${escapeHtml(cert.issuer || cert.title || 'Badge')}"></div>`
                : ''
            }
          </div>
        `;
      })
      .join('');
  }

  function applyProjects(projects = {}, showOtherProjects = true) {
    const featuredContainer = document.querySelector('#projects .featured-projects');
    if (featuredContainer && Array.isArray(projects.featured)) {
      featuredContainer.innerHTML = projects.featured
        .map((proj) => {
          const liveUrl = sanitizeUrl(proj.liveUrl, '#');
          const githubUrl = sanitizeUrl(proj.githubUrl, '');
          const primaryLink = liveUrl !== '#' ? liveUrl : (githubUrl || '#');
          const techHtml = (Array.isArray(proj.tech) ? proj.tech : [])
            .map((t) => `<li>${escapeHtml(t)}</li>`)
            .join('');

          return `
            <article class="featured-project fade-in visible">
              <div class="project-content">
                <p class="project-overline">${escapeHtml(proj.overline || 'Featured Project')}</p>
                <h3 class="project-title">
                  <a href="${escapeHtml(primaryLink)}" target="_blank" rel="noopener noreferrer">${escapeHtml(proj.title || '')}</a>
                </h3>
                <div class="project-description">
                  <p>${escapeHtml(proj.description || '')}</p>
                </div>
                <ul class="project-tech-list">${techHtml}</ul>
                <div class="project-links">
                  ${
                    githubUrl
                      ? `<a href="${escapeHtml(githubUrl)}" target="_blank" rel="noopener noreferrer" aria-label="GitHub Repository"><i class="fab fa-github"></i></a>`
                      : ''
                  }
                  ${
                    liveUrl
                      ? `<a href="${escapeHtml(liveUrl)}" target="_blank" rel="noopener noreferrer" aria-label="Live Demo" class="live-link"><i class="fas fa-external-link-alt"></i><span>Live Demo</span></a>`
                      : ''
                  }
                </div>
              </div>
              <div class="project-image">
                <a href="${escapeHtml(primaryLink)}" target="_blank" rel="noopener noreferrer">
                  <img src="${escapeHtml(sanitizeUrl(proj.image, 'assets/images/project1.png'))}" alt="${escapeHtml(proj.title || 'Project')} Screenshot">
                  <div class="image-overlay"></div>
                </a>
              </div>
            </article>
          `;
        })
        .join('');
    }

    const otherTitle = document.querySelector('#projects .other-projects-title');
    const otherGrid = document.querySelector('#projects .projects-grid');
    const otherItems = Array.isArray(projects.other) ? projects.other : [];
    const shouldShowOther = showOtherProjects !== false && otherItems.length > 0;

    if (otherTitle) {
      otherTitle.style.display = shouldShowOther ? '' : 'none';
      if (projects.otherSectionTitle) otherTitle.textContent = projects.otherSectionTitle;
    }

    if (otherGrid) {
      otherGrid.style.display = shouldShowOther ? '' : 'none';
      if (shouldShowOther) {
        otherGrid.innerHTML = otherItems
          .map((proj) => {
            const githubUrl = sanitizeUrl(proj.githubUrl, '');
            const liveUrl = sanitizeUrl(proj.liveUrl, '');
            const cardLink = (liveUrl && liveUrl !== '#') ? liveUrl : (githubUrl || '#');
            const techHtml = (Array.isArray(proj.tech) ? proj.tech : [])
              .map((t) => `<li>${escapeHtml(t)}</li>`)
              .join('');

            return `
              <article class="project-card fade-in visible">
                <div class="card-header">
                  <div class="folder-icon"><i class="far fa-folder-open"></i></div>
                  <div class="card-links">
                    ${
                      githubUrl
                        ? `<a href="${escapeHtml(githubUrl)}" target="_blank" rel="noopener noreferrer" aria-label="GitHub"><i class="fab fa-github"></i></a>`
                        : ''
                    }
                    ${
                      liveUrl
                        ? `<a href="${escapeHtml(liveUrl)}" target="_blank" rel="noopener noreferrer" aria-label="Live Demo" class="live-link"><i class="fas fa-external-link-alt"></i></a>`
                        : ''
                    }
                  </div>
                </div>
                <h4 class="card-title">
                  <a href="${escapeHtml(cardLink)}" target="_blank" rel="noopener noreferrer">${escapeHtml(proj.title || '')}</a>
                </h4>
                <p class="card-description">${escapeHtml(proj.description || '')}</p>
                <ul class="card-tech">${techHtml}</ul>
              </article>
            `;
          })
          .join('');
      }
    }
  }

  function applyContact(contact = {}, socials = []) {
    const heading = document.querySelector('#contact .contact-text h3');
    if (heading && contact.heading) heading.textContent = contact.heading;

    const desc = document.querySelector('#contact .contact-text > p');
    if (desc && contact.description) desc.textContent = contact.description;

    const infoContainer = document.querySelector('#contact .contact-info');
    if (infoContainer) {
      const items = [];
      if (contact.email) {
        items.push(
          `<div class="contact-item"><i class="fas fa-envelope"></i><a href="mailto:${escapeHtml(contact.email)}">${escapeHtml(contact.email)}</a></div>`
        );
      }
      if (contact.location) {
        items.push(
          `<div class="contact-item"><i class="fas fa-map-marker-alt"></i><span>${escapeHtml(contact.location)}</span></div>`
        );
      }
      if (contact.phone) {
        const cleanTel = contact.phone.replace(/[^+\d]/g, '');
        items.push(
          `<div class="contact-item"><i class="fas fa-phone"></i><a href="tel:${escapeHtml(cleanTel)}">${escapeHtml(contact.phone)}</a></div>`
        );
      }
      infoContainer.innerHTML = items.join('');
    }

    renderSocialLinks(document.querySelector('#contact .contact-social'), socials, 'showInContact');

    const contactForm = document.getElementById('contact-form');
    if (contactForm) {
      contactForm.style.display = contact.showForm === false ? 'none' : '';
      const keyInput = contactForm.querySelector('input[name="access_key"]');
      if (keyInput && contact.web3formsKey) {
        keyInput.value = contact.web3formsKey;
      }
    }
  }

  function applyFooter(footer = {}, socials = [], sections = {}) {
    const logo = document.querySelector('.footer-logo');
    if (logo && footer.brandName) logo.textContent = footer.brandName;

    const tagline = document.querySelector('.footer-left p');
    if (tagline && footer.tagline) tagline.textContent = footer.tagline;

    const footerSocialList = document.querySelector('.footer-links .footer-column:nth-child(2) ul');
    if (footerSocialList && Array.isArray(socials)) {
      const filtered = socials.filter((s) => s && s.showInFooter !== false && s.url);
      footerSocialList.innerHTML = filtered
        .map((s) => {
          const safeUrl = sanitizeUrl(s.url);
          const ext = safeUrl.startsWith('http') ? ' target="_blank" rel="noopener noreferrer"' : '';
          return `<li><a href="${escapeHtml(safeUrl)}"${ext}>${escapeHtml(s.name || 'Link')}</a></li>`;
        })
        .join('');
    }

    const creditP = document.querySelector('.footer-bottom p:first-child');
    if (creditP && (footer.creditText || footer.creditName)) {
      creditP.innerHTML = `${escapeHtml(footer.creditText || 'Designed & Built by')} <a href="#home">${escapeHtml(footer.creditName || footer.brandName || '')}</a>`;
    }

    // Update footer nav visibility
    ['about', 'experience', 'projects', 'contact'].forEach((sec) => {
      const link = document.querySelector(`.footer-links a[href="#${sec}"]`);
      if (link && link.parentElement) {
        link.parentElement.style.display = sections[sec] === false ? 'none' : '';
      }
    });
  }

  function applySectionVisibilityAndNumbers(data) {
    const sectionsCfg = (data.customization && data.customization.sections) || {};
    const orderedSections = [
      { id: 'about', title: data.about && data.about.sectionTitle },
      { id: 'experience', title: data.experience && data.experience.sectionTitle },
      { id: 'certifications', title: data.certifications && data.certifications.sectionTitle },
      { id: 'projects', title: data.projects && data.projects.sectionTitle },
      { id: 'contact', title: data.contact && data.contact.sectionTitle }
    ];

    let visibleNumber = 1;
    orderedSections.forEach(({ id, title }) => {
      const isVisible = sectionsCfg[id] !== false;
      const sectionEl = document.getElementById(id);
      if (sectionEl) {
        sectionEl.style.display = isVisible ? '' : 'none';
        if (isVisible) {
          const heading = sectionEl.querySelector('.section-title');
          if (heading) {
            const numStr = String(visibleNumber).padStart(2, '0') + '.';
            const titleText = title || heading.textContent.replace(/^\d+\.\s*/, '').trim();
            heading.innerHTML = `<span class="title-number">${numStr}</span> ${escapeHtml(titleText)}`;
          }
          visibleNumber += 1;
        }
      }

      // Sync navbar link visibility
      const navLink = document.querySelector(`.nav-link[data-section="${id}"]`);
      if (navLink && navLink.parentElement) {
        navLink.parentElement.style.display = isVisible ? '' : 'none';
      }
    });
  }

  function showPreviewBanner() {
    if (document.getElementById('admin-preview-banner')) return;
    const banner = document.createElement('div');
    banner.id = 'admin-preview-banner';
    banner.style.cssText = `
      position: fixed;
      bottom: 16px;
      left: 50%;
      transform: translateX(-50%);
      z-index: 10000;
      background: rgba(15, 23, 42, 0.95);
      color: #f8fafc;
      border: 1px solid var(--color-primary);
      padding: 10px 18px;
      border-radius: 999px;
      font-size: 13px;
      font-family: var(--font-mono);
      display: flex;
      align-items: center;
      gap: 12px;
      box-shadow: 0 12px 32px rgba(0, 0, 0, 0.45);
      backdrop-filter: blur(8px);
    `;
    banner.innerHTML = `
      <span><strong style="color: var(--color-primary);">LIVE PREVIEW</strong> — Showing unsaved Admin Panel draft</span>
      <a href="/admin" style="color: #0a192f; background: var(--color-primary); padding: 4px 10px; border-radius: 999px; font-weight: 600;">Back to Admin</a>
    `;
    document.body.appendChild(banner);
  }

  function renderPortfolio(data) {
    if (!data || typeof data !== 'object') return;
    const custom = data.customization || {};
    const sections = custom.sections || {};

    applyMeta(data.meta);
    applyCustomization(custom);
    applyHero(data.hero, data.socials);
    applyAboutAndSkills(data.about, data.skills, sections.skills);
    applyExperience(data.experience);
    applyCertifications(data.certifications);
    applyProjects(data.projects, sections.otherProjects);
    applyContact(data.contact, data.socials);
    applyFooter(data.footer, data.socials, sections);
    applySectionVisibilityAndNumbers(data);

    if (typeof window.initExperienceTabs === 'function') {
      window.initExperienceTabs();
    }
    if (typeof window.initAnimations === 'function') {
      window.initAnimations();
    }
    if (typeof window.updateNavPillIndicator === 'function') {
      setTimeout(() => window.updateNavPillIndicator(), 80);
    }
  }

  async function loadPortfolioData() {
    const params = new URLSearchParams(window.location.search);
    const isPreview = params.get('preview') === '1';

    if (isPreview) {
      try {
        const draftRaw = localStorage.getItem(PREVIEW_STORAGE_KEY);
        if (draftRaw) {
          const draft = JSON.parse(draftRaw);
          renderPortfolio(draft);
          showPreviewBanner();
          return;
        }
      } catch (err) {
        console.warn('Failed to load preview draft:', err);
      }
    }

    try {
      const response = await fetch('data/portfolio.json?t=' + Date.now(), {
        cache: 'no-store'
      });
      if (!response.ok) return;
      const data = await response.json();
      renderPortfolio(data);
    } catch (err) {
      console.warn('Using static fallback HTML (portfolio.json unavailable):', err.message);
    }
  }

  window.renderPortfolioData = renderPortfolio;

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', loadPortfolioData);
  } else {
    loadPortfolioData();
  }
})();
