// ProjectForge AI - Animations, Motion & Accessibility Helper
// Uses local Motion (window.Motion, formerly Framer Motion) when available,
// with lightweight CSS fallbacks and full prefers-reduced-motion respect.

const PFAnimations = {
  reducedMotion: window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  observer: null,

  init() {
    this.initScrollReveal();
    this.initPageTransitions();
    this.initKeyboardA11y();
    this.observeStaticSections();
  },

  // Close modals and mobile drawer cleanly with Escape key
  initKeyboardA11y() {
    document.addEventListener('keydown', (e) => {
      if (e.key !== 'Escape') return;
      const modal = document.querySelector('.modal-overlay.active');
      if (modal) {
        modal.classList.remove('active');
        return;
      }
      const nav = document.querySelector('.navbar.open');
      if (nav) {
        nav.classList.remove('open');
        const backdrop = document.querySelector('.sidebar-backdrop.open');
        if (backdrop) backdrop.classList.remove('open');
      }
    });
  },

  // One-shot scroll reveal via IntersectionObserver (progressive Motion support)
  initScrollReveal() {
    if (this.reducedMotion || !('IntersectionObserver' in window)) {
      document.querySelectorAll('.pf-reveal').forEach(el => el.classList.add('pf-revealed'));
      return;
    }

    this.observer = new IntersectionObserver((entries, obs) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('pf-revealed');
          obs.unobserve(entry.target);
        }
      });
    }, {
      threshold: 0.08,
      rootMargin: '0px 0px -24px 0px'
    });
  },

  observeStaticSections() {
    const targets = document.querySelectorAll(
      '#landingView .pipeline-card, #landingView .feature-card, #landingView .cta-banner, ' +
      '.stores-price-match-card, .events-ai-rec-banner, .seller-form-card, .seller-inventory-card'
    );

    targets.forEach((el, idx) => {
      if (this.reducedMotion || !this.observer) {
        el.classList.add('pf-revealed');
        return;
      }
      el.classList.add('pf-reveal');
      const delay = Math.min((idx % 6) * 45, 225);
      el.style.setProperty('--pf-delay', `${delay}ms`);
      this.observer.observe(el);
    });
  },

  // Smooth card/row stagger powered by Motion when loaded, CSS fallback otherwise
  staggerItems(containerOrSelector, itemSelector, maxDelay = 240, step = 35) {
    const root = typeof containerOrSelector === 'string'
      ? document.querySelector(containerOrSelector)
      : containerOrSelector;
    if (!root) return;

    const items = root.querySelectorAll(itemSelector);
    if (this.reducedMotion || items.length === 0) return;

    if (window.Motion && typeof window.Motion.animate === 'function' && items.length <= 24) {
      try {
        const staggerDelay = window.Motion.stagger
          ? window.Motion.stagger(Math.min(step, 40) / 1000)
          : 0;
        window.Motion.animate(
          items,
          { opacity: [0, 1], transform: ['translateY(6px)', 'translateY(0px)'] },
          { duration: 0.22, delay: staggerDelay, easing: [0.22, 1, 0.36, 1] }
        );
        return;
      } catch (err) {
        // Fall through to CSS animation
      }
    }

    items.forEach((el, idx) => {
      const delay = Math.min(idx * step, maxDelay);
      el.style.setProperty('--pf-delay', `${delay}ms`);
      el.classList.remove('pf-card-enter');
      void el.offsetWidth;
      el.classList.add('pf-card-enter');
    });
  },

  // Smooth fade when navigating across multi-page routes
  initPageTransitions() {
    if (this.reducedMotion) return;

    window.addEventListener('pageshow', () => {
      document.body.classList.remove('pf-nav-leaving');
    });

    document.addEventListener('click', (e) => {
      const link = e.target.closest('a[href]');
      if (!link) return;
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
      if (link.hasAttribute('target') || link.hasAttribute('download')) return;
      if (link.hasAttribute('onclick')) return;

      const href = link.getAttribute('href') || '';
      if (
        !href ||
        href.startsWith('#') ||
        href.startsWith('tel:') ||
        href.startsWith('mailto:') ||
        href.startsWith('javascript:')
      ) {
        return;
      }

      try {
        const dest = new URL(href, window.location.origin);
        if (dest.origin !== window.location.origin) return;
        if (dest.pathname === window.location.pathname && dest.search === window.location.search && dest.hash) {
          return;
        }
        e.preventDefault();
        document.body.classList.add('pf-nav-leaving');
        setTimeout(() => {
          window.location.href = dest.href;
        }, 135);
      } catch (err) {
        // Fallback to native navigation
      }
    });
  },

  // Subtle status text swap animation
  setStatusText(el, text) {
    if (!el) return;
    if (el.textContent === text) return;
    el.textContent = text;
    if (this.reducedMotion) return;
    el.classList.remove('pf-status-swap');
    void el.offsetWidth;
    el.classList.add('pf-status-swap');
  },

  // Brief soft highlight pulse when data updates
  pulseElement(el) {
    if (!el || this.reducedMotion) return;
    el.classList.remove('pf-soft-flash');
    void el.offsetWidth;
    el.classList.add('pf-soft-flash');
  },

  // Subtle fast number count-up preserving exact formatting
  animateNumber(el, target, formatFn, duration = 320) {
    if (!el || !Number.isFinite(target)) return;
    if (this.reducedMotion) {
      el.textContent = formatFn(target);
      return;
    }

    const start = performance.now();
    const step = (now) => {
      const progress = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      const current = Math.round(target * eased);
      el.textContent = formatFn(current);
      if (progress < 1) {
        requestAnimationFrame(step);
      } else {
        el.textContent = formatFn(target);
      }
    };
    requestAnimationFrame(step);
  }
};

window.PFAnimations = PFAnimations;
document.addEventListener('DOMContentLoaded', () => {
  PFAnimations.init();
});
