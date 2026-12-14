// Keep one canonical document. Without JS, in print and in the atlas, all sections remain readable.
(function () {
  'use strict';
  const prose = document.querySelector('.reading-document .reading-prose:not(.reading-preview)');
  if (!prose?.querySelector(':scope > [data-page-start]') || document.documentElement.classList.contains('atlas-reading')) return;

  const pages = [];
  for (const section of prose.querySelectorAll(':scope > .world-prose-section, :scope > .plate-mount')) {
    if (!pages.length || section.hasAttribute('data-page-start')) pages.push([]);
    pages.at(-1).push(section);
  }
  if (pages.length < 2) return;
  const header = prose.closest('.reading-document').querySelector('.post-header');
  const top = document.createElement('nav');
  const bottom = document.createElement('nav');
  top.className = 'reading-pages';
  bottom.className = 'reading-pages reading-turn';
  top.setAttribute('aria-label','阅读方式与页码');
  bottom.setAttribute('aria-label','文章翻页');
  top.innerHTML = '<label><select aria-label="跳到指定页"></select></label><button type="button" data-step="-1" aria-label="上一页">←</button><button type="button" data-step="1" aria-label="下一页">→</button><button type="button" class="reading-mode"></button>';
  bottom.innerHTML = '<button type="button" data-step="-1">←　上一页</button><span aria-live="polite"></span><button type="button" data-step="1">下一页　→</button>';
  const select = top.querySelector('select');
  const mode = top.querySelector('.reading-mode');
  const steps = [...top.querySelectorAll('[data-step]'), ...bottom.querySelectorAll('button')];
  const sections = pages.flat();
  pages.forEach((group, i) => {
    const first = group[0];
    first.id ||= 'page-' + (i+1);
    const title = first.firstElementChild?.closest('h1,h2,h3,h4') || first.firstElementChild?.querySelector('h1,h2,h3,h4');
    const label = title?.textContent.trim().replace(/^[<《]|[>》]$/g,'') || '';
    const option = new Option('第' + (i+1) + '页' + (label ? '　' + label : ''), String(i));
    select.add(option);
    group.forEach(section => { section.dataset.readingPage = i; });
  });
  header.append(top);
  prose.after(bottom);
  let current = 0;
  let continuous = false;
  const pageFor = target => Number(target?.closest('[data-reading-page]')?.dataset.readingPage);
  function draw(index) {
    current = index;
    for (const section of sections) {
      const hide = !continuous && pageFor(section) !== current;
      section.hidden = hide;
      const gap = section.previousElementSibling;
      if (gap?.matches('hr')) gap.hidden = hide || (!continuous && pages[current][0] === section);
    }
    top.classList.toggle('is-continuous', continuous);
    mode.textContent = continuous ? '分页阅读' : '阅读全文';
    select.value = String(index);
    select.parentElement.dataset.position = '第 ' + (index+1) + ' / ' + pages.length + ' 页';
    select.parentElement.hidden = continuous;
    bottom.hidden = continuous;
    bottom.querySelector('span').textContent = (index+1) + ' / ' + pages.length;
    for (const button of steps) {
      button.hidden = continuous && top.contains(button);
      button.disabled = !pages[current + Number(button.dataset.step)];
    }
    window.NexT?.utils?.updateActiveNav();
  }
  function turn(index) {
    if (!pages[index]) return;
    const first = pages[index][0];
    draw(index);
    history.pushState(null,'','#' + encodeURIComponent(first.id));
    top.tabIndex = -1;
    top.focus({preventScroll:true});
    top.scrollIntoView({block:'start',behavior:'instant'});
    window.NexT?.utils?.updateActiveNav();
  }
  for (const button of steps) button.onclick = () => turn(current + Number(button.dataset.step));
  select.onchange = () => turn(Number(select.value));
  mode.onclick = () => {
    continuous = !continuous;
    draw(current);
    const hash = continuous ? '#full' : '#' + pages[current][0].id;
    history.pushState(null,'',hash);
    if (continuous && current > 0) pages[current][0].scrollIntoView({behavior:'instant'});
  };
  function restore() {
    const hash = location.hash.slice(1);
    let target;
    try { target = document.getElementById(decodeURIComponent(hash)); } catch { return; }
    const index = pageFor(target);
    if (hash && hash !== 'full' && !Number.isInteger(index)) return;
    continuous = hash === 'full';
    draw(index || 0);
    if (target) {
      const destination = target.matches('[data-reading-page]') ? top : target;
      destination.scrollIntoView({block:'start',behavior:'instant'});
    }
  }
  // NexT measures a heading before it animates a TOC jump. Reveal the page before that measurement.
  document.addEventListener('click', event => {
    const link = event.target.closest('a[href^="#"]');
    if (!link || continuous || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    let target;
    try { target = document.getElementById(decodeURIComponent(link.hash.slice(1))); } catch { return; }
    const index = pageFor(target);
    if (Number.isInteger(index) && index !== current) draw(index);
  }, true);
  window.addEventListener('hashchange',restore);
  draw(0);
  restore();
})();
