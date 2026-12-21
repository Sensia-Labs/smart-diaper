/* CINI landing page interactions — vanilla JS, no dependencies, no backend. */
(() => {
  'use strict';

  const doc = document;
  const root = doc.documentElement;
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const scrollBehavior = () => (reduceMotion.matches ? 'auto' : 'smooth');

  /* ------------------------------------------------------------------
     1. Point "Open the app" links at the CINI frontend when configured.
        Change data-app-url on <html> (or set window.CINI_APP_URL before
        this script loads) to match where the existing app is served.
     ------------------------------------------------------------------ */
  const hasConfiguredBase = typeof window.CINI_APP_URL === 'string' || root.hasAttribute('data-app-url');
  const configuredBase = String(window.CINI_APP_URL ?? root.dataset.appUrl ?? '').replace(/\/+$/, '');
  if (hasConfiguredBase) {
    doc.querySelectorAll('[data-app-path]').forEach((link) => {
      link.setAttribute('href', configuredBase + link.dataset.appPath);
    });
  }

  /* ------------------------------------------------------------------
     2. Sticky header state
     ------------------------------------------------------------------ */
  const header = doc.querySelector('[data-header]');
  const updateHeader = () => {
    if (!header) return;
    header.classList.toggle('is-scrolled', window.scrollY > 12);
  };
  updateHeader();
  window.addEventListener('scroll', updateHeader, { passive: true });

  /* ------------------------------------------------------------------
     3. Mobile navigation
     ------------------------------------------------------------------ */
  const navToggle = doc.querySelector('[data-nav-toggle]');
  const siteNav = doc.getElementById('site-nav');

  const setNavOpen = (open) => {
    if (!header || !navToggle) return;
    header.classList.toggle('is-nav-open', open);
    navToggle.setAttribute('aria-expanded', String(open));
    navToggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  };

  if (navToggle && header) {
    navToggle.addEventListener('click', () => {
      setNavOpen(!header.classList.contains('is-nav-open'));
    });
    if (siteNav) {
      siteNav.addEventListener('click', (event) => {
        if (event.target.closest('a')) setNavOpen(false);
      });
    }
    doc.addEventListener('click', (event) => {
      if (!header.classList.contains('is-nav-open')) return;
      if (!header.contains(event.target)) setNavOpen(false);
    });
    doc.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && header.classList.contains('is-nav-open')) {
        setNavOpen(false);
        navToggle.focus();
      }
    });
    window.addEventListener('resize', () => {
      if (window.innerWidth > 980) setNavOpen(false);
    });
  }

  /* ------------------------------------------------------------------
     4. Scroll reveals
     ------------------------------------------------------------------ */
  const revealItems = Array.from(doc.querySelectorAll('.reveal'));
  if ('IntersectionObserver' in window && !reduceMotion.matches) {
    const revealObserver = new IntersectionObserver((entries, observer) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-visible');
        observer.unobserve(entry.target);
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
    revealItems.forEach((item) => revealObserver.observe(item));
  } else {
    revealItems.forEach((item) => item.classList.add('is-visible'));
  }

  /* ------------------------------------------------------------------
     5. App preview tabs (ARIA tabs, arrow-key navigation)
     ------------------------------------------------------------------ */
  const tabs = Array.from(doc.querySelectorAll('.view-tab'));
  const screens = Array.from(doc.querySelectorAll('.app-screen[role="tabpanel"]'));

  const selectView = (view, { focusTab = false } = {}) => {
    if (!tabs.some((tab) => tab.dataset.view === view)) return;
    tabs.forEach((tab) => {
      const active = tab.dataset.view === view;
      tab.classList.toggle('is-active', active);
      tab.setAttribute('aria-selected', String(active));
      tab.tabIndex = active ? 0 : -1;
      if (active && focusTab) tab.focus({ preventScroll: true });
    });
    screens.forEach((screen) => {
      const active = screen.id === `panel-${view}`;
      screen.classList.toggle('is-active', active);
      screen.setAttribute('aria-hidden', String(!active));
      screen.inert = !active;
    });
  };

  tabs.forEach((tab, index) => {
    tab.addEventListener('click', () => selectView(tab.dataset.view));
    tab.addEventListener('keydown', (event) => {
      let nextIndex = null;
      if (event.key === 'ArrowDown' || event.key === 'ArrowRight') {
        nextIndex = (index + 1) % tabs.length;
      } else if (event.key === 'ArrowUp' || event.key === 'ArrowLeft') {
        nextIndex = (index - 1 + tabs.length) % tabs.length;
      } else if (event.key === 'Home') {
        nextIndex = 0;
      } else if (event.key === 'End') {
        nextIndex = tabs.length - 1;
      }
      if (nextIndex === null) return;
      event.preventDefault();
      selectView(tabs[nextIndex].dataset.view, { focusTab: true });
    });
  });

  // Initial state: first tab.
  if (tabs.length) selectView(tabs[0].dataset.view);

  // "Explore the parent app" / "Explore the NICU workspace" buttons.
  doc.querySelectorAll('[data-open-view]').forEach((button) => {
    button.addEventListener('click', () => {
      selectView(button.dataset.openView);
      const target = doc.getElementById('app');
      if (!target) return;
      target.scrollIntoView({ behavior: scrollBehavior(), block: 'start' });
    });
  });

  /* ------------------------------------------------------------------
     6. FAQ accordion — one answer open at a time
     ------------------------------------------------------------------ */
  const faqItems = Array.from(doc.querySelectorAll('.faq-item'));
  faqItems.forEach((item) => {
    item.addEventListener('toggle', () => {
      if (!item.open) return;
      faqItems.forEach((other) => {
        if (other !== item) other.open = false;
      });
    });
  });

  /* ------------------------------------------------------------------
     7. Start / sign in dialogs
     ------------------------------------------------------------------ */
  const dialogs = Array.from(doc.querySelectorAll('dialog.modal'));
  let lastTrigger = null;

  const syncModalClass = () => {
    const anyOpen = dialogs.some((dialog) => dialog.open);
    doc.body.classList.toggle('modal-open', anyOpen);
  };

  const openDialog = (id, trigger = doc.activeElement) => {
    const dialog = doc.getElementById(id);
    if (!(dialog instanceof HTMLDialogElement)) return;
    lastTrigger = trigger instanceof HTMLElement ? trigger : null;
    dialogs.forEach((other) => {
      if (other !== dialog && other.open) other.close();
    });
    if (!dialog.open) dialog.showModal();
    syncModalClass();
    const focusTarget = dialog.querySelector('.modal__close');
    if (focusTarget instanceof HTMLElement) focusTarget.focus({ preventScroll: true });
  };

  const closeDialog = (dialog) => {
    if (!(dialog instanceof HTMLDialogElement) || !dialog.open) return;
    dialog.close();
  };

  doc.querySelectorAll('[data-dialog-open]').forEach((trigger) => {
    trigger.addEventListener('click', () => {
      if (header && header.classList.contains('is-nav-open')) setNavOpen(false);
      openDialog(trigger.dataset.dialogOpen, trigger);
    });
  });

  doc.querySelectorAll('[data-dialog-close]').forEach((button) => {
    button.addEventListener('click', () => closeDialog(button.closest('dialog')));
  });

  doc.querySelectorAll('[data-dialog-switch]').forEach((button) => {
    button.addEventListener('click', () => {
      const current = button.closest('dialog');
      const targetId = button.dataset.dialogSwitch;
      const target = doc.getElementById(targetId);
      if (!(target instanceof HTMLDialogElement)) return;
      if (current && current.open) current.close();
      openDialog(targetId, lastTrigger);
    });
  });

  dialogs.forEach((dialog) => {
    // Click on the backdrop (the dialog element itself) closes it.
    dialog.addEventListener('click', (event) => {
      if (event.target === dialog) dialog.close();
    });
    dialog.addEventListener('close', () => {
      syncModalClass();
      if (lastTrigger && doc.contains(lastTrigger)) {
        lastTrigger.focus({ preventScroll: true });
      }
    });
  });

  /* ------------------------------------------------------------------
     8. Small nicety: keep footer year current if a data-year element exists
     ------------------------------------------------------------------ */
  doc.querySelectorAll('[data-year]').forEach((el) => {
    el.textContent = String(new Date().getFullYear());
  });
})();
