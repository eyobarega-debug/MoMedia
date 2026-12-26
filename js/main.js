/**
 * MoMedia PLC — Interactive Motion & UI Controller
 * Lightweight, accessible, and prefers-reduced-motion aware.
 */
(function () {
  'use strict';

  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- 0. THEME CONTROLLER (LIGHT / DARK) ---------- */
  const THEME_STORAGE_KEY = 'momedia-theme';
  const themeToggleBtn = document.getElementById('themeToggle');
  const themeColorMeta = document.getElementById('themeColorMeta');
  const colorSchemeQuery = window.matchMedia ? window.matchMedia('(prefers-color-scheme: light)') : null;
  let onThemeChangeRedraw = null;

  function getActiveTheme() {
    return document.documentElement.getAttribute('data-theme') === 'light' ? 'light' : 'dark';
  }

  function applyTheme(theme, persist) {
    const normalized = theme === 'light' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', normalized);
    if (themeColorMeta) {
      themeColorMeta.setAttribute('content', normalized === 'light' ? '#f5f7fb' : '#080d1e');
    }
    if (themeToggleBtn) {
      const nextLabel = normalized === 'light' ? 'Switch to dark mode' : 'Switch to light mode';
      themeToggleBtn.setAttribute('aria-label', nextLabel);
      themeToggleBtn.setAttribute('title', nextLabel);
      themeToggleBtn.setAttribute('aria-pressed', String(normalized === 'light'));
    }
    if (persist) {
      try {
        localStorage.setItem(THEME_STORAGE_KEY, normalized);
      } catch {
        // Ignore storage restrictions
      }
    }
    if (typeof onThemeChangeRedraw === 'function') {
      onThemeChangeRedraw();
    }
  }

  applyTheme(getActiveTheme(), false);

  if (themeToggleBtn) {
    themeToggleBtn.addEventListener('click', () => {
      const next = getActiveTheme() === 'light' ? 'dark' : 'light';
      applyTheme(next, true);
    });
  }

  if (colorSchemeQuery && typeof colorSchemeQuery.addEventListener === 'function') {
    colorSchemeQuery.addEventListener('change', (e) => {
      try {
        if (localStorage.getItem(THEME_STORAGE_KEY)) return;
      } catch {
        // Continue to follow OS preference
      }
      applyTheme(e.matches ? 'light' : 'dark', false);
    });
  }

  requestAnimationFrame(() => {
    document.documentElement.classList.add('theme-ready');
  });

  /* ---------- 1. SCROLL PROGRESS, STICKY HEADER & MOBILE DRAWER ---------- */
  const header = document.getElementById('siteHeader');
  const scrollProgress = document.getElementById('scrollProgress');
  const menuToggle = document.getElementById('menuToggle');
  const mobileDrawer = document.getElementById('mobileDrawer');

  function setDrawerOpen(open) {
    if (!header || !menuToggle || !mobileDrawer) return;
    header.classList.toggle('menu-open', open);
    menuToggle.setAttribute('aria-expanded', String(open));
    menuToggle.setAttribute('aria-label', open ? 'Close navigation menu' : 'Open navigation menu');
    mobileDrawer.hidden = !open;
  }

  if (menuToggle && mobileDrawer) {
    menuToggle.addEventListener('click', () => {
      const isOpen = menuToggle.getAttribute('aria-expanded') === 'true';
      setDrawerOpen(!isOpen);
    });

    mobileDrawer.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', () => setDrawerOpen(false));
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && menuToggle.getAttribute('aria-expanded') === 'true') {
        setDrawerOpen(false);
        menuToggle.focus();
      }
    });
  }

  const navLinks = Array.from(document.querySelectorAll('.nav-link'));
  const trackedSections = navLinks
    .map((link) => {
      const id = link.getAttribute('href');
      return id && id.startsWith('#') ? document.querySelector(id) : null;
    })
    .filter(Boolean);

  function updateScrollState() {
    const scrollTop = window.scrollY;
    const docHeight = document.documentElement.scrollHeight - window.innerHeight;

    if (header) {
      header.classList.toggle('is-scrolled', scrollTop > 18);
    }
    if (scrollProgress && docHeight > 0) {
      const ratio = Math.min(1, Math.max(0, scrollTop / docHeight));
      scrollProgress.style.transform = `scaleX(${ratio})`;
    }

    // Active section highlight
    const marker = scrollTop + 140;
    let currentId = '';
    for (const sec of trackedSections) {
      if (sec.offsetTop <= marker) {
        currentId = sec.id;
      }
    }
    navLinks.forEach((link) => {
      link.classList.toggle('is-active', link.getAttribute('href') === `#${currentId}`);
    });
  }

  let scrollTicking = false;
  window.addEventListener('scroll', () => {
    if (!scrollTicking) {
      requestAnimationFrame(() => {
        updateScrollState();
        scrollTicking = false;
      });
      scrollTicking = true;
    }
  }, { passive: true });
  updateScrollState();

  /* ---------- 2. BROADCAST WAVE CANVAS (HERO BACKGROUND) ---------- */
  const canvas = document.getElementById('broadcastCanvas');
  if (canvas) {
    const ctx = canvas.getContext('2d');
    let rafId = null;
    let isVisible = true;
    let width = 0;
    let height = 0;
    let phase = 0;

    function resizeCanvas() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = canvas.getBoundingClientRect();
      width = rect.width;
      height = rect.height;
      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function drawBroadcastFrame(t) {
      ctx.clearRect(0, 0, width, height);

      const isLight = getActiveTheme() === 'light';
      const waveConfigs = isLight
        ? [
            { amp: 24, freq: 0.0085, speed: 0.018, yRatio: 0.64, color: 'rgba(22, 52, 130, 0.16)', width: 1.5 },
            { amp: 16, freq: 0.0125, speed: -0.014, yRatio: 0.68, color: 'rgba(196, 130, 0, 0.22)', width: 1.3 },
            { amp: 30, freq: 0.006, speed: 0.010, yRatio: 0.73, color: 'rgba(209, 32, 47, 0.13)', width: 1 }
          ]
        : [
            { amp: 24, freq: 0.0085, speed: 0.018, yRatio: 0.64, color: 'rgba(232, 30, 43, 0.24)', width: 1.5 },
            { amp: 16, freq: 0.0125, speed: -0.014, yRatio: 0.68, color: 'rgba(251, 191, 36, 0.22)', width: 1.2 },
            { amp: 30, freq: 0.006, speed: 0.010, yRatio: 0.73, color: 'rgba(72, 130, 246, 0.18)', width: 1 }
          ];

      for (const w of waveConfigs) {
        ctx.beginPath();
        ctx.strokeStyle = w.color;
        ctx.lineWidth = w.width;
        const baseY = height * w.yRatio;
        for (let x = 0; x <= width; x += 10) {
          const envelope = Math.sin((x / Math.max(1, width)) * Math.PI);
          const y = baseY + Math.sin(x * w.freq + t * w.speed * 60) * w.amp * envelope;
          if (x === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }
    }

    onThemeChangeRedraw = () => drawBroadcastFrame(phase);

    function loop() {
      if (!isVisible || document.hidden) {
        rafId = null;
        return;
      }
      phase += 0.016;
      drawBroadcastFrame(phase);
      rafId = requestAnimationFrame(loop);
    }

    resizeCanvas();
    drawBroadcastFrame(0.6);

    if (!prefersReducedMotion) {
      const heroObserver = new IntersectionObserver((entries) => {
        isVisible = entries[0].isIntersecting;
        if (isVisible && !rafId) loop();
      }, { threshold: 0.05 });
      heroObserver.observe(canvas);

      document.addEventListener('visibilitychange', () => {
        if (!document.hidden && isVisible && !rafId) loop();
      });

      window.addEventListener('resize', () => {
        resizeCanvas();
        if (prefersReducedMotion) drawBroadcastFrame(0.6);
      }, { passive: true });
    }
  }

  /* ---------- 3. SCROLL REVEAL & SUBTLE PARALLAX ---------- */
  const revealNodes = document.querySelectorAll('[data-reveal]');
  function revealElement(el) {
    if (el.classList.contains('is-visible')) return;
    const delay = Number(el.dataset.delay || 0);
    if (delay > 0) {
      el.style.transitionDelay = `${delay}ms`;
    }
    el.classList.add('is-visible');
  }

  function revealAboveFoldAndPassed() {
    const cutoff = window.innerHeight * 0.96;
    revealNodes.forEach((el) => {
      if (!el.classList.contains('is-visible') && el.getBoundingClientRect().top <= cutoff) {
        revealElement(el);
      }
    });
  }

  if (prefersReducedMotion) {
    revealNodes.forEach((el) => el.classList.add('is-visible'));
  } else {
    const revealObserver = new IntersectionObserver((entries, obs) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        revealElement(entry.target);
        obs.unobserve(entry.target);
      });
    }, { threshold: 0.08, rootMargin: '0px 0px -24px 0px' });

    revealNodes.forEach((el) => revealObserver.observe(el));
    window.addEventListener('scroll', revealAboveFoldAndPassed, { passive: true });
    revealAboveFoldAndPassed();

    // Subtle GPU parallax on desktop hero showcase
    const parallaxEl = document.querySelector('[data-parallax]');
    if (parallaxEl && window.innerWidth > 1024) {
      const speed = Number(parallaxEl.dataset.parallax || 0.05);
      let pTicking = false;
      window.addEventListener('scroll', () => {
        if (!pTicking) {
          requestAnimationFrame(() => {
            const offset = Math.min(48, Math.max(-24, window.scrollY * speed));
            parallaxEl.style.transform = `translate3d(0, ${offset.toFixed(1)}px, 0)`;
            pTicking = false;
          });
          pTicking = true;
        }
      }, { passive: true });
    }
  }

  /* ---------- 4. VERIFIED ANIMATED COUNTERS ---------- */
  const counterNodes = document.querySelectorAll('[data-counter]');
  function formatCounter(value, decimals, plain) {
    if (decimals > 0) return value.toFixed(decimals);
    const rounded = Math.round(value);
    return plain ? String(rounded) : rounded.toLocaleString('en-US');
  }

  if (!prefersReducedMotion && counterNodes.length) {
    const counterObserver = new IntersectionObserver((entries, obs) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        const el = entry.target;
        const target = Number(el.dataset.counter);
        const decimals = Number(el.dataset.decimals || 0);
        const plain = el.dataset.plain === 'true';
        if (!Number.isFinite(target)) return;

        const duration = 900;
        const start = performance.now();

        function step(now) {
          const progress = Math.min(1, (now - start) / duration);
          const eased = 1 - Math.pow(1 - progress, 3);
          el.textContent = formatCounter(target * eased, decimals, plain);
          if (progress < 1) {
            requestAnimationFrame(step);
          } else {
            el.textContent = formatCounter(target, decimals, plain);
          }
        }

        requestAnimationFrame(step);
        obs.unobserve(el);
      });
    }, { threshold: 0.35 });

    counterNodes.forEach((el) => counterObserver.observe(el));
  }

  /* ---------- 5. INTERACTIVE SERVICES EXPLORER ---------- */
  const serviceDetails = {
    radio: {
      label: 'Radio Advertising',
      summary: 'On-air spots and sponsored segments across The Addis Show\'s weekday, weekend, and nightly broadcasts on Arada FM 95.1.',
      cta: 'Inquire About Radio Advertising',
      option: 'Radio Advertising'
    },
    events: {
      label: 'Event Activations',
      summary: 'Bringing your brand face to face with listeners through live audience activations and branded experiences.',
      cta: 'Plan an Event Activation',
      option: 'Event Activations'
    },
    video: {
      label: 'Video Production & Social Media',
      summary: 'Coverage across YouTube, TikTok, Telegram, and Facebook — extending your brand story beyond radio.',
      cta: 'Book Video & Social Coverage',
      option: 'Video Production and Social Media'
    },
    branding: {
      label: 'Branding & Advertising',
      summary: 'Strategic brand identity, creative campaigns, and advertising tailored to Ethiopian audiences.',
      cta: 'Start a Branding Campaign',
      option: 'Branding and Advertising'
    }
  };

  const serviceCards = document.querySelectorAll('.service-card[data-service]');
  const spotlightText = document.getElementById('spotlightText');
  const spotlightCta = document.getElementById('spotlightCta');
  const briefService = document.getElementById('briefService');

  function selectService(key) {
    const info = serviceDetails[key];
    if (!info) return;
    serviceCards.forEach((card) => {
      card.classList.toggle('is-active', card.dataset.service === key);
    });
    if (spotlightText) {
      spotlightText.innerHTML = `<strong>${info.label}:</strong> ${info.summary}`;
    }
    if (spotlightCta) {
      spotlightCta.textContent = info.cta;
    }
    if (briefService) {
      briefService.value = info.option;
    }
  }

  serviceCards.forEach((card) => {
    card.addEventListener('click', () => selectService(card.dataset.service));
    card.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        selectService(card.dataset.service);
      }
    });
  });

  /* ---------- 6. THE ADDIS SHOW PROGRAMME FILTER ---------- */
  const showFilters = document.getElementById('showFilters');
  const progCards = document.querySelectorAll('.prog-card[data-category]');

  if (showFilters && progCards.length) {
    const chips = showFilters.querySelectorAll('.filter-chip');
    showFilters.addEventListener('click', (e) => {
      const btn = e.target.closest('.filter-chip');
      if (!btn) return;
      const filter = btn.dataset.filter;

      chips.forEach((c) => {
        const active = c === btn;
        c.classList.toggle('is-active', active);
        c.setAttribute('aria-selected', String(active));
      });

      progCards.forEach((card) => {
        const cats = (card.dataset.category || '').split(/\s+/);
        card.hidden = filter !== 'all' && !cats.includes(filter);
      });
    });
  }

  /* ---------- 7. TOAST, COPY BUTTONS & CAMPAIGN BRIEF COMPOSER ---------- */
  const toastEl = document.getElementById('toast');
  let toastTimer = null;

  function showToast(msg) {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toastEl.hidden = true;
    }, 2400);
  }

  document.querySelectorAll('[data-copy]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const value = btn.dataset.copy;
      if (!value) return;
      try {
        await navigator.clipboard.writeText(value);
        showToast(`Copied: ${value}`);
      } catch {
        showToast(value);
      }
    });
  });

  const briefForm = document.getElementById('briefForm');
  if (briefForm) {
    briefForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const service = (document.getElementById('briefService')?.value || '').trim();
      const name = (document.getElementById('briefName')?.value || '').trim();
      const contact = (document.getElementById('briefPhone')?.value || '').trim();
      const message = (document.getElementById('briefMessage')?.value || '').trim();

      const subject = `MoMedia Inquiry — ${service} (${name || 'Brand Partner'})`;
      const bodyLines = [
        `Service: ${service}`,
        `Name / Brand: ${name}`,
        contact ? `Contact: ${contact}` : null,
        '',
        'Campaign Goals:',
        message
      ].filter((line) => line !== null);

      const mailtoUrl = `mailto:momediaplc@gmail.com?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(bodyLines.join('\n'))}`;
      window.location.href = mailtoUrl;
      showToast('Opening your email client for momediaplc@gmail.com');
    });
  }
})();
