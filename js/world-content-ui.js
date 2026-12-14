// Let existing SweetAlert handlers keep their authored text and behavior.
(function () {
  document.addEventListener('click', function (event) {
    var trigger = event.target.closest('.post-body .btn');
    if (!trigger) return;
    var owner = trigger.closest('.note,.world-content-panel,.world-content-section');
    var tone = owner && owner.dataset.tone;
    if (!tone && owner) {
      tone = owner.classList.contains('primary') ? 'violet' : owner.classList.contains('success') ? 'green' : owner.classList.contains('warning') ? 'amber' : owner.classList.contains('danger') ? 'rose' : 'blue';
    }
    if (!/^(blue|violet|green|cyan|amber|rose)$/.test(tone || '')) tone = 'blue';
    Promise.resolve().then(function () {
      var modal = document.querySelector('.swal-modal');
      if (modal) modal.style.setProperty('--dialog-accent', 'var(--tone-' + tone + ')');
    });
  }, true);
})();

// NexT's menu and search controls use non-native button elements.
document.addEventListener('DOMContentLoaded', function () {
  const overlay = document.querySelector('.search-pop-overlay');
  document.querySelectorAll('.site-nav-toggle .toggle,.popup-trigger,.popup-btn-close,.sidebar-nav li').forEach(control => {
    control.tabIndex = 0;
    control.setAttribute('role', 'button');
    control.addEventListener('keydown', event => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        control.click();
      }
    });
  });
  if (!overlay) return;
  overlay.addEventListener('keydown', event => {
    if (event.key !== 'Tab') return;
    const stops = [...overlay.querySelectorAll('input,.popup-btn-close,a[href]')];
    if (event.target === (event.shiftKey ? stops[0] : stops.at(-1))) {
      event.preventDefault();
      (event.shiftKey ? stops.at(-1) : stops[0]).focus();
    }
  });
});

// Reveal the plate once, after the reader has scrolled past the closing lines.
// The image stays visible by default for print, reduced motion and no-script reading.
document.addEventListener('DOMContentLoaded', function () {
  const plates = document.querySelectorAll('.reading-document .story-plate');
  if (!plates.length || !window.IntersectionObserver ||
      matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  function reveal(plate, animate) {
    observer.unobserve(plate);
    if (animate) plate.classList.add('plate-arriving');
    plate.classList.remove('plate-waiting');
  }

  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      const plate = entry.target;
      if (!plate.classList.contains('plate-waiting')) continue;
      if (entry.isIntersecting) reveal(plate, true);
      else if (entry.boundingClientRect.height && entry.boundingClientRect.bottom <= 0) reveal(plate, false);
    }
  }, { rootMargin: '0px 0px -36px 0px' });

  for (const plate of plates) {
    observer.observe(plate);
    plate.classList.add('plate-waiting');
    plate.addEventListener('focusin', () => reveal(plate, false), {once: true});
  }
});
