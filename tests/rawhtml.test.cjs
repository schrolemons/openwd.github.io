'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

const filters = {};
const filter = { register(name, fn) { filters[name] = fn; } };
const plugin = fs.readFileSync(require.resolve('../scripts/rawhtml-tag.js'), 'utf8');
vm.runInNewContext(plugin, { hexo: { extend: { filter } }, Buffer });

function render(content) {
  const data = filters.before_post_render({ content });
  return filters.after_post_render(data).content;
}

const plain = '{% rawhtml %}<p>第一段</p>{% endrawhtml %}';
const titled = '{% rawhtml title="第二段" height="calc(100vh - 160px)" %}正文{% endrawhtml %}';

test('an argument-free block uses the default title and preserves its body', () => {
  const html = render(plain);
  assert.match(html, /内嵌页面/);
  assert.match(html, /srcdoc="&lt;p&gt;第一段&lt;\/p&gt;"/);
});

test('adjacent blocks do not consume one another', () => {
  const html = render(plain + titled + plain);
  assert.equal(html.match(/<iframe /g).length, 3);
  assert.equal(html.match(/第一段/g).length, 2);
  assert.match(html, /第一段.*第二段.*第一段/);
  assert.ok(html.includes('height:calc(100vh - 160px)'));
});

test('inline and fenced examples stay intact before a real block', () => {
  const examples = ['`{% rawhtml %}`', '``' + plain + '``', '```html\n' + plain + '\n```', '~~~\n' + plain + '\n~~~'].join('\n');
  assert.equal(render(examples), examples);
  assert.ok(render(examples + '\n' + titled).startsWith(examples + '\n<div'));
});

test('HTML preserves JavaScript template strings and percentages', () => {
  const html = render('{%rawhtml width="95%"%}<script>let x = `ok`;</script>{%endrawhtml%}');
  assert.ok(html.includes('width:95%'));
  assert.ok(html.includes('let x = `ok`;'));
});

test('URL mode and parameter defaults still work', () => {
  const html = render("{% rawhtml src='/demo/' %}{% endrawhtml %}");
  assert.match(html, /src="\/demo\/"/);
  assert.doesNotMatch(html, /srcdoc=/);
});

test('unclosed and unrelated tags stay unchanged', () => {
  for (const text of ['{% rawhtml %}text', '{% rawhtmlx %}x{% endrawhtml %}', 'no tags']) {
    assert.equal(render(text), text);
  }
});

test('fences end only on matching lines, even with marker text in HTML', () => {
  const ticks = String.fromCharCode(96);
  for (const mark of ['~', ticks]) {
    const fence = mark.repeat(4);
    const example = ['  '+fence+'html', '<p>'+fence+'</p>', mark.repeat(3),
      fence+' trailing text', plain, ' '+mark.repeat(5)+'   '].join('\r\n');
    const html = render(example+'\r\n'+plain);
    assert.ok(html.startsWith(example+'\r\n'));
    assert.equal(html.match(/<iframe /g).length, 1);
    const unfinished = fence+'html\n'+plain;
    assert.equal(render(unfinished), unfinished);
  }
});

test('URL expansion reads the frame URL, including apostrophes and query parameters', () => {
  const url = "/books/O'Brien/?a=1&b=2";
  const html = render('{% rawhtml src="' + url + '" %}{% endrawhtml %}');
  const src = html.match(/<iframe [^>]* src="([^"]+)"/)[1];
  assert.equal(src.replaceAll('&amp;', '&'), url);
  const handler = html.match(/<button [^>]*onclick="([^"]+)"/)[1];
  const calls = [];
  const element = { closest: () => ({ querySelector: () => ({ src: url }) }) };
  vm.runInNewContext('(function(){'+handler+'}).call(element)', {
    element, window: { open: (...args) => calls.push(args) }
  });
  assert.deepEqual(calls[0].slice(0, 2), [url, '_blank']);
});
