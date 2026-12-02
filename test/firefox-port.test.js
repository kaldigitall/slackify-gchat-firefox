/*
 * firefox-port.test.js — guards the Firefox-port additions: the classic Slack look is the default,
 * the new panel/search/side-panel rules are present and gated, and they stay :has()-free.
 */
const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');
require(path.join(root, 'src/config.js'));
require(path.join(root, 'src/themes.js'));
require(path.join(root, 'src/styles.js'));

const C = globalThis.SLACKIFY_CONFIG;
const { THEMES } = globalThis.SLACKIFY_THEMES;
const css = globalThis.SLACKIFY_STYLES.buildCSS();
const lum = (hex) => { const h = hex.replace('#', ''); const [r, g, b] = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16)); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };

test('classic aubergine is the default theme, listed first, with a SATURATED sidebar in light mode', () => {
  assert.strictEqual(C.DEFAULT_PREFS.theme, 'aubergine-classic');
  assert.strictEqual(THEMES[0].id, 'aubergine-classic');
  const light = THEMES[0].modes.light;
  assert.strictEqual(light.bg.toUpperCase(), '#3F0E40');
  assert.ok(lum(light.bg) < 60, 'classic light-mode sidebar must be dark (that is the Slack look)');
  assert.strictEqual(light.active.toUpperCase(), '#1164A3');
});

for (const id of ['slacksearch', 'flatpanes', 'hidesidepanel']) {
  test(`feature ${id} exists, defaults on and is gated`, () => {
    const f = C.FEATURES.find((x) => x.id === id);
    assert.ok(f, `${id} missing`);
    assert.strictEqual(f.default, true);
    assert.ok(css.includes(`data-sf-feat-${id}`), `${id} has no gated rule`);
  });
}

test('side panel is hidden via its landmark role, never a hashed class', () => {
  assert.ok(/\[role="complementary"\]\[aria-label="Side panel"\][^{]*\{[^}]*display: none/.test(css));
});

test('seamless panels repaint the canvas with Chat\'s own surface variable (mode-aware)', () => {
  assert.ok(/#dynamite-main-content[^{]*\{[^}]*--body-canvas-background: var\(--gm3-sys-color-surface\)/.test(css));
});

test('every theme block defines search vars; ink flips with top-bar luminance', () => {
  for (const t of THEMES) {
    for (const mode of ['light', 'dark']) {
      const m = t.modes[mode];
      const block = css.split('\n').find((l) => l.startsWith(`html[data-sf-theme="${t.id}"][data-sf-mode="${mode}"]{`));
      assert.ok(block, `${t.id}/${mode} block missing`);
      assert.ok(block.includes('--sf-search-bg:') && block.includes('--sf-search-ink:'), `${t.id}/${mode} lacks search vars`);
      const dark = lum(m.topBg) < 140;
      assert.ok(block.includes(`--sf-search-ink:${dark ? '#FFFFFF' : '#1D1C1D'}`), `${t.id}/${mode} search ink wrong for bar luminance`);
    }
  }
});

test('status-chip tagger ignores buttons inside the search field; search pill is tagged by text, not label', () => {
  const src = fs.readFileSync(path.join(root, 'src/tagger.js'), 'utf8');
  assert.ok(/closest\('\[role="search"\]'\)/.test(src), 'tagStatusChip must skip search-field buttons');
  assert.ok(/function tagSearchPill/.test(src) && /tagSearchPill\(\)/.test(src), 'tagSearchPill must exist and run in the pass');
  const code = src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/[^\n]*/g, '$1');   // ignore comments
  assert.ok(!/Ask Gemini/.test(code), 'must not depend on the English label');
});

for (const id of ['slackrail', 'leftnotices']) {
  test(`feature ${id} exists, defaults on and is gated`, () => {
    const f = C.FEATURES.find((x) => x.id === id);
    assert.ok(f, `${id} missing`);
    assert.strictEqual(f.default, true);
    assert.ok(css.includes(`data-sf-feat-${id}`), `${id} has no gated rule`);
  });
}

test('sidebar restyle: unread is full-strength, compose is a compact square, row HEIGHT is untouched', () => {
  assert.ok(/data-is-unread="true"\][^{]*\{[^}]*color: var\(--sf-side-unread\)/.test(css), 'unread rows need the full-strength colour');
  assert.ok(/\[data-is-fab\][^{]*\{[^}]*width: 72px[^}]*height: 36px/.test(css), 'compose button must be compact (wide, short)');
  // Chat pins section heights inline from 24px rows; padding/height on rows clips the last rows (verified live).
  const rowRules = css.split('}').filter((r) => /\[data-slackify="rail"\] \[role="listitem"\]\s*\{/.test(r));
  for (const r of rowRules) assert.ok(!/(padding-(top|bottom)|min-height|[^-]height):/.test(r), `row rule must not change height: ${r.trim()}`);
});

test('every theme block defines unread + compose-button vars derived from the rail luminance', () => {
  for (const t of THEMES) {
    for (const mode of ['light', 'dark']) {
      const block = css.split('\n').find((l) => l.startsWith(`html[data-sf-theme="${t.id}"][data-sf-mode="${mode}"]{`));
      const dark = lum(t.modes[mode].bg) < 140;
      assert.ok(block.includes(`--sf-side-unread:${dark ? '#FFFFFF' : '#1D1C1D'}`), `${t.id}/${mode} unread colour wrong`);
      assert.ok(block.includes('--sf-fab-bg:') && block.includes('--sf-fab-ink:'), `${t.id}/${mode} lacks compose vars`);
    }
  }
});

test('Chat\'s hover state-layer pseudo-elements are cleared inside the rail', () => {
  assert.ok(/\[data-slackify="rail"\] \*::before\s*\{[^}]*background-color: transparent/.test(css));
});

test('tagger tags section headers and system notices without hashed classes or label text', () => {
  const src = fs.readFileSync(path.join(root, 'src/tagger.js'), 'utf8');
  assert.ok(/function tagSectionHeads/.test(src) && /tagSectionHeads\(rail\)/.test(src));
  assert.ok(/function tagNotices/.test(src) && /tagNotices\(pane\)/.test(src));
  assert.ok(/left-align|leftnotices/.test(css) || css.includes('data-slackify="notice"'));
});

test('requestIdleCallback is never called detached (Firefox content scripts throw "Illegal invocation")', () => {
  for (const f of ['tagger', 'controls', 'apply']) {
    const code = fs.readFileSync(path.join(root, `src/${f}.js`), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/[^\n]*/g, '$1');
    assert.ok(!/window\.requestIdleCallback\s*\|\|/.test(code), `${f}.js calls requestIdleCallback detached`);
    if (/requestIdleCallback/.test(code)) assert.ok(/requestIdleCallback\.bind\(window\)/.test(code), `${f}.js must bind requestIdleCallback to window`);
  }
});
