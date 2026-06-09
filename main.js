/* ============================================================
   CORTEX — main.js
   1. Page Loader
   2. Custom Magnetic Cursor
   3. Navbar (scroll, active link, burger menu)
   4. Typewriter
   5. Pricing Toggle  ← fixed: button role=switch, data-monthly/yearly
   6. Portfolio Filter Tabs
   7. Contact Form (validation + submit)
   8. Footer Newsletter
   9. Smooth Scroll
  10. Misc (year, keyboard nav)
   ============================================================ */

(function () {
  'use strict';

  const $  = (sel, ctx = document) => ctx.querySelector(sel);
  const $$ = (sel, ctx = document) => [...ctx.querySelectorAll(sel)];
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ══════════════════════════════════════════════════════════
     1. PAGE LOADER
  ══════════════════════════════════════════════════════════ */

  const loader    = $('#loader');
  const loaderBar = $('#loaderBar');
  const loaderPct = $('#loaderPercent');

  let loadProgress = 0;
  let loadDone     = false;

  function tickLoader() {
    const increment = loadDone
      ? (100 - loadProgress) * 0.12
      : loadProgress < 85 ? Math.random() * 3 + 0.8 : 0.1;

    loadProgress = Math.min(loadProgress + increment, 100);
    if (loaderBar) loaderBar.style.width    = loadProgress + '%';
    if (loaderPct) loaderPct.textContent    = Math.floor(loadProgress) + '%';

    if (loadProgress >= 100) dismissLoader();
    else requestAnimationFrame(tickLoader);
  }

  function dismissLoader() {
    if (!loader) return;
    loader.classList.add('loader--done');
    setTimeout(() => {
      loader.setAttribute('aria-hidden', 'true');
      loader.style.display = 'none';
      document.body.classList.add('page-loaded');
      document.dispatchEvent(new CustomEvent('cortex:loaded'));
    }, 600);
  }

  window.addEventListener('load', () => { loadDone = true; }, { once: true });
  requestAnimationFrame(tickLoader);
  setTimeout(() => { loadProgress = 100; loadDone = true; }, 4000);


  /* ══════════════════════════════════════════════════════════
     2. CUSTOM MAGNETIC CURSOR
  ══════════════════════════════════════════════════════════ */

  const cursor   = $('#cursor');
  const follower = $('#cursorFollower');

  if (cursor && follower && !prefersReducedMotion && window.matchMedia('(pointer: fine)').matches) {
    initCursor();
  } else {
    if (cursor)   cursor.style.display   = 'none';
    if (follower) follower.style.display = 'none';
  }

  function initCursor() {
    let mx = -200, my = -200;
    let fx = -200, fy = -200;

    document.addEventListener('mousemove', (e) => {
      mx = e.clientX; my = e.clientY;
      cursor.style.transform = `translate(${mx}px,${my}px) translate(-50%,-50%)`;
    }, { passive: true });

    (function loop() {
      requestAnimationFrame(loop);
      fx += (mx - fx) * 0.1;
      fy += (my - fy) * 0.1;
      follower.style.transform = `translate(${fx}px,${fy}px) translate(-50%,-50%)`;
    })();

    const interactive = 'a,button,[data-magnetic],input,textarea,select,label';

    document.addEventListener('mouseover', (e) => {
      const el = e.target.closest(interactive);
      if (!el) return;
      const isText = ['INPUT','TEXTAREA','SELECT'].includes(el.tagName);
      cursor.classList.toggle('cursor--text',  isText);
      follower.classList.toggle('cursor--text', isText);
      if (!isText) { cursor.classList.add('cursor--hover'); follower.classList.add('cursor--hover'); }
    });
    document.addEventListener('mouseout', (e) => {
      if (!e.target.closest(interactive)) return;
      cursor.classList.remove('cursor--hover','cursor--text');
      follower.classList.remove('cursor--hover','cursor--text');
    });
    document.addEventListener('mousedown', () => cursor.classList.add('cursor--active'));
    document.addEventListener('mouseup',   () => cursor.classList.remove('cursor--active'));
    document.addEventListener('mouseleave',() => { cursor.classList.add('cursor--hidden');    follower.classList.add('cursor--hidden'); });
    document.addEventListener('mouseenter',() => { cursor.classList.remove('cursor--hidden'); follower.classList.remove('cursor--hidden'); });

    $$('[data-magnetic]').forEach((el) => {
      el.addEventListener('mousemove', (e) => {
        const r  = el.getBoundingClientRect();
        const dx = e.clientX - (r.left + r.width / 2);
        const dy = e.clientY - (r.top  + r.height / 2);
        el.style.transform = `translate(${dx * 0.28}px,${dy * 0.28}px)`;
      });
      el.addEventListener('mouseleave', () => { el.style.transform = ''; });
    });
  }


  /* ══════════════════════════════════════════════════════════
     3. NAVBAR
  ══════════════════════════════════════════════════════════ */

  const navbar      = $('#navbar');
  const navBurger   = $('#navBurger');
  const mobileMenu  = $('#mobileMenu');
  const navLinks    = $$('.navbar__link');
  const mobileLinks = $$('.mobile-menu__link');

  if (navbar) {
    let lastScroll = 0;
    let ticking    = false;
    window.addEventListener('scroll', () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(() => {
        const cur = window.scrollY;
        const dir = cur > lastScroll ? 'down' : 'up';
        lastScroll = cur;
        navbar.classList.toggle('navbar--scrolled', cur > 60);
        if (cur > 400) navbar.classList.toggle('navbar--hidden', dir === 'down');
        else           navbar.classList.remove('navbar--hidden');
        ticking = false;
      });
    }, { passive: true });
  }

  const sections = $$('section[id]');
  if (sections.length) {
    new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        const id = entry.target.id;
        [...navLinks, ...mobileLinks].forEach((link) => {
          link.classList.toggle('navbar__link--active', link.getAttribute('href') === `#${id}`);
        });
      });
    }, { rootMargin: '-40% 0px -55% 0px', threshold: 0 }).observe
      ? sections.forEach((s) => {
          new IntersectionObserver((entries) => {
            entries.forEach((entry) => {
              if (!entry.isIntersecting) return;
              const id = entry.target.id;
              [...navLinks, ...mobileLinks].forEach((link) => {
                link.classList.toggle('navbar__link--active', link.getAttribute('href') === `#${id}`);
              });
            });
          }, { rootMargin: '-40% 0px -55% 0px', threshold: 0 }).observe(s);
        })
      : null;
  }

  let menuOpen = false;
  function openMenu()  {
    menuOpen = true;
    navBurger.setAttribute('aria-expanded', 'true');
    mobileMenu.setAttribute('aria-hidden',  'false');
    mobileMenu.classList.add('mobile-menu--open');
    navBurger.classList.add('navbar__burger--open');
    document.body.style.overflow = 'hidden';
  }
  function closeMenu() {
    menuOpen = false;
    navBurger.setAttribute('aria-expanded', 'false');
    mobileMenu.setAttribute('aria-hidden',  'true');
    mobileMenu.classList.remove('mobile-menu--open');
    navBurger.classList.remove('navbar__burger--open');
    document.body.style.overflow = '';
  }

  if (navBurger && mobileMenu) {
    navBurger.addEventListener('click', () => menuOpen ? closeMenu() : openMenu());
    mobileLinks.forEach((l) => l.addEventListener('click', closeMenu));
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && menuOpen) closeMenu(); });
  }


  /* ══════════════════════════════════════════════════════════
     4. TYPEWRITER
  ══════════════════════════════════════════════════════════ */

  const typewriterEl = $('#typewriter');

  if (typewriterEl) {
    const WORDS        = ['impresioniraju', 'konvertuju', 'inspirišu', 'prodaju', 'žive'];
    const TYPE_SPEED   = 80;
    const DELETE_SPEED = 45;
    const HOLD_MS      = 2200;
    const PAUSE_MS     = 380;
    let wordIdx = 0, charIdx = 0, deleting = false;

    function tick() {
      const word = WORDS[wordIdx];
      typewriterEl.textContent = word.slice(0, charIdx);

      if (!deleting && charIdx < word.length) {
        charIdx++;
        setTimeout(tick, TYPE_SPEED + Math.random() * 30);
      } else if (!deleting) {
        deleting = true;
        setTimeout(tick, HOLD_MS);
      } else if (deleting && charIdx > 0) {
        charIdx--;
        setTimeout(tick, DELETE_SPEED);
      } else {
        deleting = false;
        wordIdx  = (wordIdx + 1) % WORDS.length;
        setTimeout(tick, PAUSE_MS);
      }
    }

    if (prefersReducedMotion) {
      typewriterEl.textContent = WORDS[0];
    } else {
      document.addEventListener('cortex:loaded', () => setTimeout(tick, 1800), { once: true });
      if (document.body.classList.contains('page-loaded')) setTimeout(tick, 500);
    }
  }


  /* ══════════════════════════════════════════════════════════
     5. PRICING TOGGLE
     Toggle is a <button role="switch"> — NOT a checkbox.
     Prices live in data-monthly / data-yearly on .pricing-card__amount
  ══════════════════════════════════════════════════════════ */

  const pricingToggleBtn = $('#pricingToggle');
  const toggleMonthly    = $('#toggleMonthly');
  const toggleYearly     = $('#toggleYearly');

  let isYearly = false;

  function animateNumber(el, from, to) {
    if (from === to) return;
    el.textContent = to;
  }

  function applyPrices(yearly) {
    $$('.pricing-card__amount[data-monthly]').forEach((el) => {
      const monthlyVal = parseInt(el.getAttribute('data-monthly'), 10);
      const yearlyVal  = parseInt(el.getAttribute('data-yearly'),  10);
      if (isNaN(monthlyVal) || isNaN(yearlyVal)) return;

      const from = parseInt(el.textContent, 10) || (yearly ? monthlyVal : yearlyVal);
      const to   = yearly ? yearlyVal : monthlyVal;
      animateNumber(el, from, to);
    });

    document.querySelectorAll('.pricing-card__support').forEach((li) => {
      const supportLabel = li.dataset.supportLabel || '';
      const support = parseInt(li.dataset.support || '0', 10);
      if (supportLabel) {
        li.innerHTML = `<span class="pricing-card__check">✓</span> ${supportLabel}`;
        return;
      }
      if (!Number.isNaN(support) && support > 0) {
        li.innerHTML = `<span class="pricing-card__check">✓</span> Podrška ${support} € mesečno`;
      }
    });

    if (toggleMonthly) toggleMonthly.classList.toggle('pricing__toggle-label--active', !yearly);
    if (toggleYearly)  toggleYearly.classList.toggle('pricing__toggle-label--active',   yearly);
    if (pricingToggleBtn) pricingToggleBtn.setAttribute('aria-checked', String(yearly));

    /* Move thumb */
    const thumb = pricingToggleBtn && pricingToggleBtn.querySelector('.pricing__toggle-thumb');
    if (thumb) thumb.style.transform = yearly ? 'translateX(22px)' : 'translateX(0)';
  }

  if (pricingToggleBtn) {
    pricingToggleBtn.addEventListener('click', () => {
      isYearly = !isYearly;
      applyPrices(isYearly);
    });
  }


  /* ══════════════════════════════════════════════════════════
     6. PORTFOLIO FILTER TABS
  ══════════════════════════════════════════════════════════ */

  const filterTabs     = $$('.portfolio__filter');
  const portfolioItems = $$('.portfolio-card');

  if (filterTabs.length && portfolioItems.length) {
    filterTabs.forEach((tab) => {
      tab.addEventListener('click', () => {
        const filter = tab.dataset.filter || 'all';
        filterTabs.forEach((t) => {
          t.classList.toggle('portfolio__filter--active', t === tab);
          t.setAttribute('aria-selected', t === tab ? 'true' : 'false');
        });
        portfolioItems.forEach((item) => {
          const cats    = (item.dataset.category || '').split(' ');
          const visible = filter === 'all' || cats.includes(filter);
          item.dataset.visible = visible ? 'true' : 'false';
          item.style.display = visible ? '' : 'none';
        });
        document.dispatchEvent(new CustomEvent('cortex:filter', { detail: { filter } }));
      });
    });
  }


  /* ══════════════════════════════════════════════════════════
     7. CONTACT FORM
  ══════════════════════════════════════════════════════════ */

  const contactForm   = $('#contactForm');
  const formSubmitBtn = $('#formSubmit');

  if (contactForm) {
    const RULES = {
      'cf-name':    { required: true, minLength: 2,  label: 'Ime i prezime' },
      'cf-email':   { required: true, pattern: /^[^\s@]+@[^\s@]+\.[^\s@]+$/, label: 'Email adresa' },
      'cf-message': { required: true, minLength: 10, label: 'Poruka' },
    };

    function getError(id, value) {
      const rule = RULES[id]; if (!rule) return null;
      if (rule.required && !value.trim()) return `${rule.label} je obavezno polje.`;
      if (rule.minLength && value.trim().length < rule.minLength) return `${rule.label} mora imati najmanje ${rule.minLength} znaka.`;
      if (rule.pattern  && !rule.pattern.test(value.trim())) return 'Unesite ispravnu email adresu.';
      return null;
    }

    function showError(input, msg) {
      clearError(input);
      const span = document.createElement('span');
      span.className = 'contact-form__error';
      span.setAttribute('role', 'alert');
      span.textContent = msg;
      input.parentElement.appendChild(span);
      input.classList.add('contact-form__input--error');
      input.setAttribute('aria-invalid', 'true');
    }

    function clearError(input) {
      const span = input.parentElement.querySelector('.contact-form__error');
      if (span) span.remove();
      input.classList.remove('contact-form__input--error');
      input.removeAttribute('aria-invalid');
    }

    Object.keys(RULES).forEach((id) => {
      const input = $(`#${id}`, contactForm);
      if (!input) return;
      input.addEventListener('blur',  () => { const e = getError(id, input.value); e ? showError(input, e) : clearError(input); });
      input.addEventListener('input', () => { if (input.classList.contains('contact-form__input--error')) { const e = getError(id, input.value); e ? showError(input, e) : clearError(input); } });
    });

    contactForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      let valid = true;
      Object.keys(RULES).forEach((id) => {
        const input = $(`#${id}`, contactForm);
        if (!input) return;
        const err = getError(id, input.value);
        if (err) { showError(input, err); valid = false; } else clearError(input);
      });
      if (!valid) return;

      formSubmitBtn.classList.add('contact-form__submit--loading');
      formSubmitBtn.disabled = true;
      await new Promise((r) => setTimeout(r, 1400));
      formSubmitBtn.classList.remove('contact-form__submit--loading');
      formSubmitBtn.disabled = false;

      contactForm.innerHTML = `
        <div class="contact-form__success" role="status" aria-live="polite">
          <div class="contact-form__success-icon" aria-hidden="true">✓</div>
          <h3 class="contact-form__success-title">Poruka primljena!</h3>
          <p class="contact-form__success-desc">Javićemo se u roku od 24 sata. Hvala na poverenju.</p>
        </div>`;
    });
  }


  /* ══════════════════════════════════════════════════════════
     8. FOOTER NEWSLETTER
  ══════════════════════════════════════════════════════════ */

  const newsletterForm = $('form.footer__newsletter');
  if (newsletterForm) {
    newsletterForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const input = newsletterForm.querySelector('input[type="email"]');
      const btn   = newsletterForm.querySelector('button');
      if (!input || !btn) return;
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.value.trim())) {
        input.style.borderColor = '#EF4444';
        return;
      }
      input.style.borderColor = '';
      btn.textContent  = '✓';
      input.value      = '';
      input.placeholder = 'Hvala! Pratiće te novosti.';
      input.disabled   = true;
      btn.disabled     = true;
    });
  }


  /* ══════════════════════════════════════════════════════════
     9. SMOOTH SCROLL
  ══════════════════════════════════════════════════════════ */

  document.addEventListener('click', (e) => {
    const anchor = e.target.closest('a[href^="#"]');
    if (!anchor) return;
    const targetId = anchor.getAttribute('href');
    if (targetId === '#') return;
    const target = $(targetId);
    if (!target) return;
    e.preventDefault();
    const navH = navbar ? navbar.offsetHeight : 0;
    const top  = target.getBoundingClientRect().top + window.scrollY - navH - 16;
    window.scrollTo({ top, behavior: prefersReducedMotion ? 'auto' : 'smooth' });
    if (menuOpen) closeMenu();
    target.setAttribute('tabindex', '-1');
    target.focus({ preventScroll: true });
  });


  /* ══════════════════════════════════════════════════════════
    10. MISC
  ══════════════════════════════════════════════════════════ */

  const yearEl = $('#currentYear');
  if (yearEl) yearEl.textContent = new Date().getFullYear();

  document.addEventListener('mousedown', () => document.body.classList.add('using-mouse'));
  document.addEventListener('keydown',   (e) => { if (e.key === 'Tab') document.body.classList.remove('using-mouse'); });

  window.CORTEX = window.CORTEX || {};
  window.CORTEX.closeMenu  = closeMenu;
  window.CORTEX.applyPrices = applyPrices;

})();
