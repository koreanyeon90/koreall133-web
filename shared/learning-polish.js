(function () {
  'use strict';

  const root = document.documentElement;
  root.classList.add('polish-ready');

  const reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const pagePath = window.location.pathname.replace(/\\/g, '/');
  const feedbackSelector = '.feedback, #feedback, .toast, #toast, [role="status"]';

  function addRouteClasses() {
    if (!/\/c\d+\//.test(pagePath) && (/\/index\.html$/.test(pagePath) || /\/$/.test(pagePath))) {
      root.classList.add('polish-route-home');
    }

    const routeMap = [
      [/\/c16\/index\.html$/, 'polish-route-c16-hub'],
      [/\/c16\/vocabulary\.html$/, 'polish-route-vocab'],
      [/\/c16\/vocab-support-instrument-play\.html$/, 'polish-route-instrument'],
      [/\/c15\/vocab-support-household-budget\.html$/, 'polish-route-budget'],
      [/\/c14\/farming-game\/index\.html$/, 'polish-route-farming'],
      [/\/c14\/grammar4-gradual-change\.html$/, 'polish-route-gradual'],
      [/\/c16\/grammar2-speaking-pro\.html$/, 'polish-route-speaking'],
      [/\/c17\//, 'polish-route-c17'],
      [/\/grammar\d.*\.html$/, 'polish-route-grammar'],
      [/\/grammar\d.*(?:gauge|builder|match|quiz).*\.html$/, 'polish-route-grammar-support']
    ];

    routeMap.forEach(([pattern, className]) => {
      if (pattern.test(pagePath)) root.classList.add(className);
    });
  }

  addRouteClasses();

  const revealSelectors = [
    '.sample-card',
    '.section',
    '.path-card',
    '.card',
    '.quiz-card',
    '.panel',
    '.activity-panel',
    '.practice-panel',
    '.graph-card',
    '.vocab-panel',
    '.waste-panel',
    '.result-card',
    '.journal-section'
  ];

  function addRevealMotion() {
    const nodes = Array.from(document.querySelectorAll(revealSelectors.join(',')))
      .filter((node) => !node.closest('.hud-overlay') && !node.closest('.result-overlay'));

    if (reduceMotion || !('IntersectionObserver' in window)) {
      nodes.forEach((node) => node.classList.add('is-visible'));
      return;
    }

    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-visible');
        observer.unobserve(entry.target);
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.12 });

    nodes.forEach((node, index) => {
      node.classList.add('polish-reveal');
      node.style.transitionDelay = `${Math.min(index % 5, 4) * 34}ms`;
      observer.observe(node);
    });
  }

  function addButtonRipples() {
    if (reduceMotion) return;

    document.addEventListener('pointerdown', (event) => {
      const target = event.target.closest('button, .btn, .link-btn, .open-link, .lesson-link, [role="button"]');
      if (!target || target.disabled || target.getAttribute('aria-disabled') === 'true') return;

      const rect = target.getBoundingClientRect();
      const ripple = document.createElement('span');
      ripple.className = 'polish-ripple';
      ripple.style.setProperty('--ripple-x', `${event.clientX - rect.left}px`);
      ripple.style.setProperty('--ripple-y', `${event.clientY - rect.top}px`);
      target.appendChild(ripple);
      window.setTimeout(() => ripple.remove(), 660);
    }, { passive: true });
  }

  function addScrollProgress() {
    if (document.querySelector('.polish-scroll-progress')) return;

    const bar = document.createElement('div');
    bar.className = 'polish-scroll-progress';
    bar.setAttribute('aria-hidden', 'true');
    document.body.appendChild(bar);

    const update = () => {
      const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      const progress = Math.max(0, Math.min(100, (window.scrollY / max) * 100));
      root.style.setProperty('--polish-scroll', progress.toFixed(2));
    };

    update();
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
  }

  function detectIconFallback() {
    const icon = document.querySelector('.fa, .fa-solid');
    if (!icon) return;

    const fontFamily = window.getComputedStyle(icon).fontFamily || '';
    if (!/Font Awesome/i.test(fontFamily)) {
      root.classList.add('polish-no-fa');
    }
  }

  function labelExternalState() {
    document.querySelectorAll('[data-sample-disabled="true"]').forEach((link) => {
      if (!link.getAttribute('aria-disabled')) {
        link.setAttribute('aria-disabled', 'true');
      }
      if (!link.getAttribute('tabindex')) {
        link.setAttribute('tabindex', '-1');
      }
      if (!link.dataset.polishDisabledBound) {
        link.dataset.polishDisabledBound = 'true';
        link.addEventListener('click', (event) => {
          event.preventDefault();
        });
      }
    });
  }

  function improveDynamicFeedback() {
    document.querySelectorAll(feedbackSelector).forEach((node) => {
      if (!node.getAttribute('role')) {
        node.setAttribute('role', 'status');
      }
      if (!node.getAttribute('aria-live')) {
        node.setAttribute('aria-live', 'polite');
      }
      if (!node.getAttribute('aria-atomic')) {
        node.setAttribute('aria-atomic', 'true');
      }
    });
  }

  function watchDynamicFeedback() {
    if (!('MutationObserver' in window)) return;

    let timer = 0;
    const observer = new MutationObserver((entries) => {
      const hasFeedback = entries.some((entry) => Array.from(entry.addedNodes).some((node) => {
        if (node.nodeType !== 1) return false;
        return node.matches?.(feedbackSelector) || node.querySelector?.(feedbackSelector);
      }));

      if (!hasFeedback) return;
      window.clearTimeout(timer);
      timer = window.setTimeout(improveDynamicFeedback, 40);
    });

    observer.observe(document.body, { childList: true, subtree: true });
  }

  function init() {
    addScrollProgress();
    addRevealMotion();
    addButtonRipples();
    labelExternalState();
    improveDynamicFeedback();
    watchDynamicFeedback();
    detectIconFallback();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init, { once: true });
  } else {
    init();
  }
})();
