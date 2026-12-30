import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { APP_VERSION, NEGATIVE_PACKS, DEFAULT_CONFIG } from '../src/data/defaultConfig.js';
import { getActiveNegativePackIds } from '../src/modules/negativePacks.js';
import { COLOR_HEX_MAP } from '../src/modules/colorHarmony.js';
import { INTERMEDIATE_CATEGORY_META, GUIDE_MOOD_LABELS } from '../src/modules/guideCompanion.js';
import { HARMONY_SETS, MOOD_SCENE_PACKS, HAND_BUSY_POSES, HANDS_FREE_PROPS } from '../src/modules/gacha.js';

const LINT_NG = /\b(masterpiece|best quality|highly detailed|epic|beautiful|without|no shadow|no text|no watermark|no clutter|8k|4k|transparent background|checkerboard)\b/i;

test('DEFAULT_CONFIG has valid version, 56 categories, 699 items, and zero duplicate IDs', () => {
  assert.match(APP_VERSION, /^ver\d+\.\d+$/);
  const cats = Object.entries(DEFAULT_CONFIG.categories);
  assert.equal(cats.length, 56);
  const allIds = cats.flatMap(([, c]) => (c.items || []).map(i => i.id));
  assert.equal(allIds.length, 699);
  const dupIds = allIds.filter((id, idx) => allIds.indexOf(id) !== idx);
  assert.deepEqual(dupIds, []);
});

test('outfitColor (22), heldItem (34 categorized), and background (50 incl. everyday modern) are valid', () => {
  const oc = DEFAULT_CONFIG.categories.outfitColor.items;
  assert.equal(oc.length, 22);
  for (const item of oc) {
    assert.ok(item.swatch && typeof item.swatch === 'string', `missing swatch on ${item.id}`);
    assert.ok(COLOR_HEX_MAP[item.id], `missing COLOR_HEX_MAP entry for ${item.id}`);
    assert.ok(!LINT_NG.test(item.tag), `lint NG in ${item.id}: ${item.tag}`);
  }

  const hi = DEFAULT_CONFIG.categories.heldItem.items;
  assert.equal(hi.length, 34);
  const validGenres = new Set(['weapon', 'daily', 'hobby', 'japanese', 'wearable']);
  for (const item of hi) {
    assert.ok(validGenres.has(item.genre), `invalid or missing genre on ${item.id}: ${item.genre}`);
    assert.ok(!LINT_NG.test(item.tag), `lint NG in ${item.id}: ${item.tag}`);
  }

  const bgs = DEFAULT_CONFIG.categories.background.items;
  assert.equal(bgs.length, 50);
  for (let n = 39; n <= 50; n++) {
    const bg = bgs.find(b => b.id === `bg${n}`);
    assert.ok(bg, `missing bg${n}`);
    assert.equal(bg.genre, 'modern', `bg${n} should have genre modern`);
    assert.ok(bg.svg && bg.svg.startsWith('<svg') && bg.svg.endsWith('</svg>'), `bad svg on bg${n}`);
    assert.ok(!LINT_NG.test(bg.tag), `lint NG in bg${n}: ${bg.tag}`);
  }
});

test('deliverable (12) and 4 expanded style-layer categories (10 each) are complete and lint-clean', () => {
  const checks = [
    { key: 'deliverable', prefix: 'dv', count: 12, media: 'svg' },
    { key: 'linework', prefix: 'lw', count: 10, media: 'swatch' },
    { key: 'shadingBoundary', prefix: 'sb', count: 10, media: 'svg' },
    { key: 'finishing', prefix: 'fn', count: 10, media: 'swatch' },
    { key: 'texture', prefix: 'tx', count: 10, media: 'svg' }
  ];
  for (const { key, prefix, count, media } of checks) {
    const items = DEFAULT_CONFIG.categories[key].items;
    assert.equal(items.length, count, `${key} should have ${count} items`);
    assert.deepEqual(items.map(i => i.id), Array.from({ length: count }, (_, i) => `${prefix}${i + 1}`));
    for (const it of items) {
      for (const field of ['id', 'label', 'tag', 'desc', media]) {
        assert.ok(it[field] && typeof it[field] === 'string' && it[field].length > 0, `missing ${field} on ${it.id}`);
      }
      if (media === 'svg') {
        assert.ok(it.svg.startsWith('<svg') && it.svg.endsWith('</svg>'), `invalid svg on ${it.id}`);
      }
      assert.ok(!LINT_NG.test(it.tag), `lint NG in ${it.id}: ${it.tag}`);
    }
  }
});

test('NEGATIVE_PACKS has 8 unique, lint-clean packs with no false positives on defaultNegative', () => {
  assert.equal(NEGATIVE_PACKS.length, 8);
  const ids = NEGATIVE_PACKS.map(p => p.id);
  assert.equal(new Set(ids).size, 8);
  const seen = new Map();
  for (const p of NEGATIVE_PACKS) {
    for (const tok of p.tokens) {
      const key = tok.toLowerCase();
      assert.ok(!seen.has(key), `duplicate token "${tok}" in ${p.id} and ${seen.get(key)}`);
      seen.set(key, p.id);
      assert.ok(!LINT_NG.test(tok), `lint NG in pack token "${tok}"`);
    }
  }
  assert.deepEqual(getActiveNegativePackIds(DEFAULT_CONFIG.defaultNegative), []);
});

test('index.html has zero duplicate IDs, balanced structural tags, and satisfies all app.js getElementById refs', () => {
  const html = fs.readFileSync('index.html', 'utf8');
  const ids = [...html.matchAll(/\bid="([^"]+)"/g)].map(m => m[1]);
  const dupIds = ids.filter((id, idx) => ids.indexOf(id) !== idx);
  assert.deepEqual(dupIds, []);
  const idSet = new Set(ids);

  const stripped = html
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<script\b[\s\S]*?<\/script>/gi, '')
    .replace(/<style\b[\s\S]*?<\/style>/gi, '');
  for (const tag of ['div', 'details', 'summary', 'span', 'button', 'label']) {
    const opens = (stripped.match(new RegExp(`<${tag}(?:\\s|>)`, 'gi')) || []).length;
    const closes = (stripped.match(new RegExp(`</${tag}\\s*>`, 'gi')) || []).length;
    assert.equal(opens, closes, `unbalanced <${tag}> (${opens} vs ${closes})`);
  }

  const appJs = fs.readFileSync('src/app.js', 'utf8');
  const missing = [...new Set(
    [...appJs.matchAll(/getElementById\('([^']+)'\)/g)].map(m => m[1]).filter(id => !idSet.has(id))
  )];
  assert.deepEqual(missing, [], `missing HTML IDs referenced in app.js: ${missing.join(', ')}`);
});

test('src/app.js has no duplicate top-level function declarations', () => {
  const appJs = fs.readFileSync('src/app.js', 'utf8');
  const fns = [...appJs.matchAll(/^function\s+([A-Za-z0-9_$]+)\s*\(/gm)].map(m => m[1]);
  const dups = [...new Set(fns.filter((n, idx) => fns.indexOf(n) !== idx))];
  assert.deepEqual(dups, []);
});

test('public/sw.js cache version matches APP_VERSION', () => {
  const expected = `ai-char-prompt-builder-v${APP_VERSION.replace(/^ver/, '').replace(/\./g, '')}`;
  const sw = fs.readFileSync('public/sw.js', 'utf8');
  assert.ok(sw.includes(expected), `expected sw.js to include ${expected}`);
});

test('all 23 intermediate categories have valid moods, 100% desc coverage, and lint-clean tags', () => {
  const keys = Object.keys(INTERMEDIATE_CATEGORY_META);
  assert.equal(keys.length, 23);
  for (const key of keys) {
    const meta = INTERMEDIATE_CATEGORY_META[key];
    assert.ok(GUIDE_MOOD_LABELS[meta.mood], `invalid mood "${meta.mood}" for ${key}`);
    assert.ok(meta.label && meta.fallback, `missing label/fallback for ${key}`);
    const cat = DEFAULT_CONFIG.categories[key];
    assert.ok(cat && Array.isArray(cat.items) && cat.items.length > 0, `missing category ${key}`);
    for (const item of cat.items) {
      assert.ok(typeof item.desc === 'string' && item.desc.trim().length > 0, `missing desc on ${key}:${item.id}`);
      assert.ok(!LINT_NG.test(item.tag), `lint NG in ${key}:${item.id}: ${item.tag}`);
    }
  }
});

test('index.html contains all top-docked guide bar IDs', () => {
  const html = fs.readFileSync('index.html', 'utf8');
  const required = [
    'guide-widget',
    'guide-bubble',
    'guide-text',
    'guide-mood-label',
    'btn-guide-avatar',
    'btn-guide-next-tip',
    'btn-guide-close',
    'btn-guide-reopen',
    'guide-reopen-img',
    'guide-reopen-dot'
  ];
  for (const id of required) {
    assert.ok(html.includes(`id="${id}"`), `missing required guide ID #${id}`);
  }
});

test('all 11 modules exist under src/modules/', () => {
  const expected = [
    'colorHarmony.js',
    'compatibility.js',
    'gacha.js',
    'guideCompanion.js',
    'negativePacks.js',
    'promptBuilder.js',
    'reverseImport.js',
    'searchHelper.js',
    'specCardExporter.js',
    'storage.js',
    'styleDna.js'
  ];
  const actual = fs.readdirSync('src/modules').filter(f => f.endsWith('.js')).sort();
  assert.deepEqual(actual, expected.sort());
});

test('HARMONY_SETS, MOOD_SCENE_PACKS, HAND_BUSY_POSES, and HANDS_FREE_PROPS reference valid item IDs', () => {
  const hasId = (catKey, id) =>
    (DEFAULT_CONFIG.categories[catKey]?.items || []).some(i => i.id === id);

  for (const h of HARMONY_SETS) {
    assert.ok(hasId('hairColor', h.hair), `invalid hairColor ${h.hair}`);
    assert.ok(hasId('eyeColor', h.eye), `invalid eyeColor ${h.eye}`);
    assert.ok(hasId('outfitColor', h.outfit), `invalid outfitColor ${h.outfit}`);
    assert.ok(hasId('colorPalette', h.palette), `invalid colorPalette ${h.palette}`);
  }
  for (const [key, pack] of Object.entries(MOOD_SCENE_PACKS)) {
    assert.ok(hasId('background', pack.background), `${key}: invalid background ${pack.background}`);
    assert.ok(hasId('expression', pack.expression), `${key}: invalid expression ${pack.expression}`);
    for (const id of pack.lighting) assert.ok(hasId('lighting', id), `${key}: invalid lighting ${id}`);
    for (const id of pack.composition) assert.ok(hasId('composition', id), `${key}: invalid composition ${id}`);
    for (const id of pack.effect) assert.ok(hasId('effect', id), `${key}: invalid effect ${id}`);
  }
  for (const id of HAND_BUSY_POSES) assert.ok(hasId('pose', id), `invalid HAND_BUSY_POSES ${id}`);
  for (const id of HANDS_FREE_PROPS) assert.ok(hasId('heldItem', id), `invalid HANDS_FREE_PROPS ${id}`);
});
