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
      themeColorMeta.setAttribute('content', normalized === 'light' ? '#f5f2eb' : '#0b0b0b');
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
            { amp: 18, freq: 0.0075, speed: 0.015, yRatio: 0.72, color: 'rgba(184, 32, 42, 0.16)', width: 1.2 },
            { amp: 12, freq: 0.0115, speed: -0.012, yRatio: 0.76, color: 'rgba(168, 114, 18, 0.18)', width: 1.0 },
            { amp: 22, freq: 0.0055, speed: 0.009, yRatio: 0.80, color: 'rgba(40, 38, 35, 0.09)', width: 1.0 }
          ]
        : [
            { amp: 18, freq: 0.0075, speed: 0.015, yRatio: 0.72, color: 'rgba(232, 30, 43, 0.22)', width: 1.2 },
            { amp: 12, freq: 0.0115, speed: -0.012, yRatio: 0.76, color: 'rgba(244, 188, 52, 0.18)', width: 1.0 },
            { amp: 22, freq: 0.0055, speed: 0.009, yRatio: 0.80, color: 'rgba(255, 255, 255, 0.08)', width: 1.0 }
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
  const briefStartedAt = document.getElementById('briefStartedAt');
  const briefStatus = document.getElementById('briefStatus');
  const briefSubmitBtn = document.getElementById('briefSubmitBtn');

  if (briefStartedAt) {
    briefStartedAt.value = String(Date.now());
  }

  if (briefForm) {
    let isSubmitting = false;

    const fieldMap = {
      service: document.getElementById('briefService'),
      name: document.getElementById('briefName'),
      email: document.getElementById('briefEmail'),
      phone: document.getElementById('briefPhone'),
      message: document.getElementById('briefMessage')
    };

    function setFieldError(key, msg) {
      const input = fieldMap[key];
      const errEl = document.getElementById(`err-${key}`);
      if (input) {
        if (msg) input.setAttribute('aria-invalid', 'true');
        else input.removeAttribute('aria-invalid');
      }
      if (errEl) {
        errEl.textContent = msg || '';
        errEl.hidden = !msg;
      }
    }

    function clearAllErrors() {
      Object.keys(fieldMap).forEach((key) => setFieldError(key, ''));
      if (briefStatus) {
        briefStatus.hidden = true;
        briefStatus.textContent = '';
        briefStatus.className = 'form-status';
      }
    }

    function setStatus(type, msg) {
      if (!briefStatus) return;
      briefStatus.textContent = msg;
      briefStatus.className = `form-status ${type === 'success' ? 'is-success' : 'is-error'}`;
      briefStatus.hidden = false;
    }

    function setLoading(loading) {
      isSubmitting = loading;
      if (!briefSubmitBtn) return;
      briefSubmitBtn.disabled = loading;
      briefSubmitBtn.setAttribute('aria-busy', String(loading));
      const spinner = briefSubmitBtn.querySelector('.btn-spinner');
      const label = briefSubmitBtn.querySelector('.btn-label');
      if (spinner) spinner.hidden = !loading;
      if (label) label.textContent = loading ? 'Sending Inquiry...' : 'Send Inquiry';
    }

    function validateFields(values) {
      const errors = {};
      if (!values.service) {
        errors.service = 'Please select an advertising service.';
      }
      if (values.name.length < 2 || values.name.length > 80) {
        errors.name = 'Please enter your name or company (2–80 characters).';
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(values.email) || values.email.length > 120) {
        errors.email = 'Please enter a valid email address.';
      }
      const phoneDigits = values.phone.replace(/\D+/g, '');
      if (!/^\+?[0-9\s\-().]{7,25}$/.test(values.phone) || phoneDigits.length < 7) {
        errors.phone = 'Please enter a valid phone number.';
      }
      if (values.message.length < 10 || values.message.length > 1500) {
        errors.message = 'Please share campaign details (10–1,500 characters).';
      }
      return errors;
    }

    Object.entries(fieldMap).forEach(([key, input]) => {
      if (!input) return;
      input.addEventListener('input', () => setFieldError(key, ''));
      input.addEventListener('change', () => setFieldError(key, ''));
    });

    briefForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (isSubmitting) return;

      clearAllErrors();

      const payload = {
        service: (fieldMap.service?.value || '').trim(),
        name: (fieldMap.name?.value || '').trim(),
        email: (fieldMap.email?.value || '').trim(),
        phone: (fieldMap.phone?.value || '').trim(),
        message: (fieldMap.message?.value || '').trim(),
        website: (document.getElementById('briefWebsite')?.value || '').trim(),
        form_started_at: Number(briefStartedAt?.value || 0)
      };

      const errors = validateFields(payload);
      const errorKeys = Object.keys(errors);
      if (errorKeys.length > 0) {
        errorKeys.forEach((key) => setFieldError(key, errors[key]));
        setStatus('error', 'Please review the highlighted fields before sending your inquiry.');
        fieldMap[errorKeys[0]]?.focus();
        return;
      }

      setLoading(true);
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 20000);

      try {
        if (window.location.protocol === 'file:') {
          setStatus(
            'error',
            'Local preview notice: direct file:// pages cannot submit to api/send-inquiry.php. Test on a PHP server (php -S) or Yegara cPanel hosting, or contact +251 905 199 951.'
          );
          return;
        }

        const endpoint = briefForm.getAttribute('action') || 'api/send-inquiry.php';
        const response = await fetch(endpoint, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Accept': 'application/json'
          },
          body: JSON.stringify(payload),
          signal: controller.signal
        });

        const contentType = (response.headers.get('content-type') || '').toLowerCase();
        const rawText = await response.text();
        let data = null;

        if (rawText && !rawText.trimStart().startsWith('<?php')) {
          try {
            data = JSON.parse(rawText);
          } catch {
            data = null;
          }
        }

        const isStaticServerFailure =
          !contentType.includes('application/json') &&
          (response.status === 501 || response.status === 405 || response.status === 404 || rawText.trimStart().startsWith('<?php'));

        if (isStaticServerFailure) {
          const isLocalHost = ['localhost', '127.0.0.1', '[::1]'].includes(window.location.hostname);
          const diagMsg = isLocalHost
            ? `Local server notice (HTTP ${response.status}): a static server (such as python -m http.server) cannot execute PHP. Run with PHP (php -S) or deploy to Yegara cPanel so api/send-inquiry.php can deliver to momediaplc@gmail.com.`
            : 'The inquiry service is temporarily unavailable. Please try again or reach us at +251 905 199 951 or @MoMedia_Addisshow on Telegram.';
          setStatus('error', diagMsg);
          return;
        }

        if (!response.ok || !data || data.ok !== true) {
          if (data?.field && fieldMap[data.field]) {
            setFieldError(data.field, data.error || 'Please check this field.');
            fieldMap[data.field].focus();
          }
          const errMsg = data?.error || 'Delivery failed. Please try again or contact us at +251 905 199 951.';
          setStatus('error', errMsg);
          return;
        }

        const preservedService = payload.service;
        briefForm.reset();
        if (fieldMap.service && preservedService) {
          fieldMap.service.value = preservedService;
        }
        if (briefStartedAt) {
          briefStartedAt.value = String(Date.now());
        }
        setStatus('success', data.message || 'Your advertising inquiry has been sent to MoMedia PLC. We will respond shortly.');
        showToast('Inquiry sent to MoMedia PLC');
      } catch (err) {
        const timeoutMsg = err?.name === 'AbortError'
          ? 'The request timed out. Please try again or reach us at +251 905 199 951.'
          : 'Unable to reach the inquiry server. On local development, make sure a PHP server is running, or contact +251 905 199 951.';
        setStatus('error', timeoutMsg);
      } finally {
        clearTimeout(timeoutId);
        setLoading(false);
      }
    });
  }
})();
