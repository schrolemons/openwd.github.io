const $ = selector => document.querySelector(selector);
const chart = $('#chart'), track = $('.track'), index = $('#index'), panel = $('#era-info-panel');
function placeTheme() {
  const theme = $('.world-theme-toggle');
  if (theme) $('.mast').append(theme);
}
if ($('.world-theme-toggle')) placeTheme();
else document.addEventListener('DOMContentLoaded', placeTheme, {once:true});
const reader = $('#reader'), frame = $('iframe'), toggle = $('#starfield-toggle');
const chapters = $('#reader select');
const number = value => String(value).padStart(2, '0');
const escape = value => String(value ?? '').replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
const books = era => era.articles || era.branches.map(branch => branch.article);
const route = (era, entry = 0) => '#era-' + era + (entry ? '-' + entry : '');
let eras;
try {
  const response = await fetch('/menu/eras.json');
  if (!response.ok) throw new Error(response.status);
  eras = await response.json();
} catch (error) {
  panel.innerHTML = '<p>星图暂时无法载入。<a href="/posts/24.html">前往完整导读 →</a></p>';
  throw error;
}

// Coordinates are shared between the constellation and its accessible links.
const heights = [105,70,129,99,59,108,145,101,67,114,146,94,63];
const points = eras.map((era,i) => [60 + i * 90, heights[i]]);
const names = ['联邦前时代','局域时代','主神时代Ⅰ','后时代','自然时代Ⅰ','自然时代Ⅱ','元年','双子时代Ⅰ','双子时代Ⅱ','当前时间点','国都时代','主神时代Ⅱ','浮空岛时代'];
$('#bg-canvas').innerHTML = '<polyline points="' + points.join(' ') + '" />';
eras.forEach((era,i) => {
  const link = document.createElement('a');
  link.href = route(era.id);
  link.title = era.name;
  link.className = 'star' + (era.branches ? ' choice' : '') + (heights[i] < 100 ? ' high' : '');
  link.style.left = points[i][0] / 12 + '%';
  link.style.top = points[i][1] / 2.1 + '%';
  link.innerHTML = '<i></i><span><small>' + number(era.id) + '</small>' + names[i] + '</span>';
  track.append(link);
});

function filter() {
  const query = $('#index input').value.trim().toLowerCase();
  $('#index nav').innerHTML = eras.map(era => {
    const entries = books(era).map((book,i) => {
      if (!(era.name + book.name + book.catLabel).toLowerCase().includes(query)) return '';
      return `<a href="${route(era.id,i+1)}"><small>${escape(book.catLabel)}</small>${escape(book.name)}</a>`;
    }).join('');
    return entries ? `<section><h2>${number(era.id)}　${escape(era.name)}</h2>${entries}</section>` : '';
  }).join('') || '<p>没有匹配的篇目</p>';
}
function showIndex(on) {
  index.hidden = !on;
  chart.hidden = on;
  toggle.textContent = on ? '返回星图' : '篇目索引';
  toggle.setAttribute('aria-expanded', String(on));
  if (on) { filter(); $('#index input').focus(); }
  else centerStar();
}
toggle.onclick = () => showIndex(index.hidden);
$('#index input').oninput = filter;
function centerStar() {
  const active = $('.star[aria-current]');
  if (active) chart.scrollLeft = active.offsetLeft - chart.clientWidth / 2;
}
window.addEventListener('resize', centerStar);
const list = lines => '<ul>' + lines.map(line =>
  '<li>' + escape(line).replace(/\{([^{}]+)\}/g, '<strong>$1</strong>') + '</li>').join('') + '</ul>';
const tidy = line => escape(line).replaceAll(' | ', '<br>');
function render() {
  const [,id, entry] = location.hash.match(/^#era-(\d+)(?:-(\d+))?$/) || [];
  const era = eras.find(item => item.id === Number(id)) || eras[0];
  const items = books(era);
  const pos = items[Number(entry)-1] ? Number(entry)-1 : 0;
  const book = items[pos], branch = era.branches?.[pos];
  const next = branch ? branch.nextEra : era.next;
  document.querySelectorAll('.star').forEach((link,i) => {
    if (i+1 === era.id) link.setAttribute('aria-current','step');
    else link.removeAttribute('aria-current');
  });
  showIndex(false);
  document.title = era.name + ' · 木缘桑庭';
  const heading = era.name.replace('【抉择点】','');
  const details = [['导言',book.intro],['定位',book.position],['结构',book.structure],['资料',book.meta]]
    .filter(([,text]) => text).map(([key,text]) => `<dt>${key}</dt><dd>${tidy(text)}</dd>`).join('');
  const choices = items.map((item,i) => `<a href="${route(era.id,i+1)}" ${i===pos?'aria-current="page"':''}>
    <small>${escape(era.branches?.[i].label || item.catLabel)}</small>
    <span>${escape(item.name)}${branch?'<em>'+escape(era.branches[i].hint)+'</em>':''}</span></a>`).join('');
  panel.innerHTML = `
    <aside>
      <div class="folio"><b>${number(era.id)}</b> / ${eras.length}　${branch?'抉择点':'时代'}<time>${escape(era.time)}</time></div>
      <h2 tabindex="-1">${escape(heading)}</h2>
      <p>${escape(era.summary)}</p>
      ${era.desc?.length?'<details><summary>时代纪事</summary>'+list(era.desc)+'</details>':''}
      ${items.length > 1 ? '<nav aria-label="选择篇目">'+choices+'</nav>' : ''}
    </aside>
    <article>
      <div class="kind">${escape(book.catLabel)}　·　${number(pos+1)} / ${number(items.length)}</div>
      <h2 tabindex="-1">${escape(book.name)}</h2>
      ${branch?'<div class="branch">'+list(branch.desc)+'</div>':''}
      <p>${tidy(book.outline || book.intro)}</p>
      <div class="actions"><a href="${book.link}" id="read">阅读原文　→</a><a href="${book.link}" target="_blank" rel="noopener">单独打开 ↗</a></div>
      <details><summary>导言与解读</summary><dl>${details}</dl></details>
      ${branch?.outcome?`<details class="ending"><summary>查看结局</summary><h3>${escape(branch.outcome)}</h3><p>${names.slice(0,era.id).join('　·　')}</p><a href="#era-1">重新出发 ↗</a></details>`:''}
    </article>
    <footer>${era.id>1?`<a href="${route(era.id-1)}">←　${names[era.id-2]}</a>`:'<span></span>'}
      ${next?`<a href="${route(next)}">${names[next-1]}　→</a>`:'<a href="#era-1">回到前时代　↗</a>'}
    </footer>`;
  $('#read').onclick = event => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    $('#reader strong').textContent = book.name;
    $('#reader a').href = book.link;
    chapters.hidden = true;
    frame.src = book.link + '?view=atlas';
    reader.showModal();
  };
}
function navigate() {
  const fromIndex = !index.hidden;
  render();
  const target = $(location.hash.split('-').length>2 ? 'article h2' : 'aside h2');
  target.focus({preventScroll:true});
  if (fromIndex || target.getBoundingClientRect().top < 0 || target.getBoundingClientRect().top > innerHeight * .7)
    target.scrollIntoView({block:'start'});
}
document.addEventListener('click', event => {
  const a = event.target.closest('a[href^="#era-"]');
  if (a && a.hash === location.hash) { event.preventDefault(); navigate(); }
});
window.addEventListener('hashchange', navigate);
$('#close').onclick = () => reader.close();
reader.onclick = event => { if (event.target === reader) reader.close(); };
frame.onload = () => {
  if (!reader.open || !frame.contentDocument) return;
  const doc = frame.contentDocument;
  doc.documentElement.classList.add('atlas-reading');
  const currentTitle = doc.querySelector('.post-title');
  if (currentTitle) {
    $('#reader strong').textContent = currentTitle.textContent.trim();
    $('#reader a').href = doc.location.pathname;
  }
  const titles = [...doc.querySelectorAll('.post-body :is(h2,h3,h4)[id]')];
  chapters.replaceChildren(new Option('文章目录',''));
  titles.forEach((title,i) => chapters.add(new Option(title.textContent.trim(), String(i))));
  chapters.hidden = titles.length === 0;
  chapters.onchange = () => {
    if (!chapters.value) return;
    const title = titles[Number(chapters.value)];
    for (const detail of doc.querySelectorAll('details')) {
      if (detail.contains(title)) detail.open = true;
    }
    title.scrollIntoView({block:'start'});
    chapters.value = '';
  };
  doc.querySelectorAll('a[href="/menu/"]').forEach(link => link.addEventListener('click', event => {
    event.preventDefault();
    reader.close();
  }));
  doc.addEventListener('keydown', e => {
    if (e.key === 'Escape' && !e.defaultPrevented && !frame.contentDocument.querySelector('.fancybox__container, .swal-overlay--show-modal, dialog[open]')) reader.close();
  });
};
reader.onclose = () => { frame.removeAttribute('src'); $('#read')?.focus({preventScroll:true}); };
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && !index.hidden) { showIndex(false); toggle.focus(); }
});
render();
