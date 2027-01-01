import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { APP_VERSION, NEGATIVE_PACKS, DEFAULT_CONFIG } from '../src/data/defaultConfig.js';
import { getActiveNegativePackIds } from '../src/modules/negativePacks.js';
import { COLOR_HEX_MAP } from '../src/modules/colorHarmony.js';
import { STANDARD_STYLE_MAP, getActiveConflictsForState } from '../src/modules/compatibility.js';
import { INTERMEDIATE_CATEGORY_META, GUIDE_MOOD_LABELS } from '../src/modules/guideCompanion.js';
import { HARMONY_SETS, MOOD_SCENE_PACKS, HAND_BUSY_POSES, HANDS_FREE_PROPS } from '../src/modules/gacha.js';
import { createBlankAppState, buildPresetAppState, sanitizeSvgMarkup } from '../src/modules/storage.js';
import { SDXL_TAG_OVERRIDES, COMPACT_TAG_OVERRIDES } from '../src/modules/sdxlTagMap.js';
import { ACTING_COMBOS, EXPRESSION_SHEET_SETS, BATCH_EXPR_SETS } from '../src/modules/actingDirector.js';
import { VIEWER_DISTANCE_MODES, applyViewerDistanceModeCore } from '../src/modules/viewerDistance.js';
import { DUO_LAYOUTS, DUO_INTERACTIONS, DUO_PARTNER_TEMPLATES } from '../src/modules/duoScene.js';
import { buildPromptBlocksCore, formatPromptBlocksCore, evaluatePromptLintCore } from '../src/modules/promptBuilder.js';
import { LUCIDE_ICON_PATHS } from '../src/ui/icons.js';

const LINT_NG = /\b(masterpiece|best quality|highly detailed|epic|beautiful|without|no shadow|no text|no watermark|no clutter|8k|4k|transparent background|checkerboard|rule of thirds)\b/i;

function readAllUiSources() {
  const uiFiles = fs.readdirSync('src/ui').filter(f => f.endsWith('.js')).map(f => `src/ui/${f}`);
  return ['src/app.js', ...uiFiles].map(path => ({ path, code: fs.readFileSync(path, 'utf8') }));
}

test('DEFAULT_CONFIG has valid version, 56 categories, 731 items, and zero duplicate IDs', () => {
  assert.match(APP_VERSION, /^ver\d+\.\d+$/);
  const cats = Object.entries(DEFAULT_CONFIG.categories);
  assert.equal(cats.length, 56);
  const allIds = cats.flatMap(([, c]) => (c.items || []).map(i => i.id));
  assert.equal(allIds.length, 731);
  const dupIds = allIds.filter((id, idx) => allIds.indexOf(id) !== idx);
  assert.deepEqual(dupIds, []);
});

test('all 731 catalog items pass extended Lint NG and all SVGs pass sanitizeSvgMarkup', () => {
  let svgCount = 0;
  for (const [catKey, cat] of Object.entries(DEFAULT_CONFIG.categories)) {
    for (const item of cat.items || []) {
      if (item.tag) {
        assert.ok(!LINT_NG.test(item.tag), `lint NG in ${catKey}:${item.id}: ${item.tag}`);
      }
      if (item.svg) {
        svgCount++;
        const clean = sanitizeSvgMarkup(item.svg);
        assert.ok(clean && clean.startsWith('<svg'), `SVG rejected by whitelist sanitizer on ${catKey}:${item.id}`);
      }
    }
  }
  assert.ok(svgCount >= 384, `expected >= 384 SVGs, got ${svgCount}`);
});

test('STANDARD_STYLE_MAP covers all 21 styles and COLOR_HEX_MAP covers all 11 palettes', () => {
  for (const item of DEFAULT_CONFIG.categories.style.items) {
    assert.ok(STANDARD_STYLE_MAP[item.id], `missing STANDARD_STYLE_MAP entry for ${item.id}`);
  }
  for (const item of DEFAULT_CONFIG.categories.colorPalette.items) {
    assert.ok(Array.isArray(COLOR_HEX_MAP[item.id]) && COLOR_HEX_MAP[item.id].length === 3, `missing COLOR_HEX_MAP triplet for ${item.id}`);
  }
});

test('all 20 presets have clean top-level schema, zero conflicts, and zero lint warnings in compact mode', () => {
  const allowedKeys = new Set(['step', 'title', 'desc', 'state']);
  assert.equal(DEFAULT_CONFIG.presets.length, 20);
  DEFAULT_CONFIG.presets.forEach((p, idx) => {
    const extraKeys = Object.keys(p).filter(k => !allowedKeys.has(k));
    assert.deepEqual(extraKeys, [], `preset[${idx}] has misplaced top-level keys: ${extraKeys.join(', ')}`);
    const st = buildPresetAppState(createBlankAppState(), p, DEFAULT_CONFIG.defaultNegative);
    const conflicts = getActiveConflictsForState(st);
    assert.deepEqual(conflicts, [], `preset[${idx}] (${p.title}) has conflicts: ${JSON.stringify(conflicts)}`);
    const text = formatPromptBlocksCore(buildPromptBlocksCore(st, DEFAULT_CONFIG), st.modelDialect);
    const wc = text.trim() ? text.trim().split(/\s+/).length : 0;
    const lint = evaluatePromptLintCore(st, DEFAULT_CONFIG, text, wc);
    assert.equal(lint.status, 'ok', `preset[${idx}] (${p.title}) lint status=${lint.status}: ${lint.warnings.join('; ')}`);
    assert.deepEqual(lint.warnings, [], `preset[${idx}] (${p.title}) lint warnings (${wc}w): ${lint.warnings.join('; ')}`);
  });
});

test('outfitColor (22), heldItem (34 categorized), and background (60 incl. everyday modern & romantic) are valid', () => {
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
  assert.equal(bgs.length, 60);
  for (let n = 39; n <= 50; n++) {
    const bg = bgs.find(b => b.id === `bg${n}`);
    assert.ok(bg, `missing bg${n}`);
    assert.equal(bg.genre, 'modern', `bg${n} should have genre modern`);
    assert.ok(bg.svg && bg.svg.startsWith('<svg') && bg.svg.endsWith('</svg>'), `bad svg on bg${n}`);
    assert.ok(!LINT_NG.test(bg.tag), `lint NG in bg${n}: ${bg.tag}`);
  }
  for (let n = 51; n <= 60; n++) {
    const bg = bgs.find(b => b.id === `bg${n}`);
    assert.ok(bg, `missing bg${n}`);
    assert.equal(bg.genre, 'romantic', `bg${n} should have genre romantic`);
    assert.ok(bg.svg && bg.svg.startsWith('<svg') && bg.svg.endsWith('</svg>'), `bad svg on bg${n}`);
    assert.ok(bg.desc && bg.desc.trim().length > 0, `missing desc on bg${n}`);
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

test('index.html has zero duplicate IDs, balanced tags, dialog ARIA, and satisfies all src/app.js + src/ui/*.js getElementById refs', () => {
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

  for (const { path, code } of readAllUiSources()) {
    const missing = [...new Set(
      [...code.matchAll(/getElementById\('([^']+)'\)/g)].map(m => m[1]).filter(id => !idSet.has(id))
    )];
    assert.deepEqual(missing, [], `missing HTML IDs referenced in ${path}: ${missing.join(', ')}`);
  }

  const modals = ['modal-presets', 'modal-dict', 'modal-records', 'modal-style-dna', 'modal-spec-card'];
  for (const mId of modals) {
    const re = new RegExp(`<div[^>]*id="${mId}"[^>]*>`, 'i');
    const tagMatch = html.match(re);
    assert.ok(tagMatch, `missing modal #${mId}`);
    const tagStr = tagMatch[0];
    assert.ok(tagStr.includes('role="dialog"'), `#${mId} missing role="dialog"`);
    assert.ok(tagStr.includes('aria-modal="true"'), `#${mId} missing aria-modal="true"`);
    const labelMatch = tagStr.match(/aria-labelledby="([^"]+)"/);
    assert.ok(labelMatch && idSet.has(labelMatch[1]), `#${mId} missing valid aria-labelledby`);
  }
});

test('all data-lucide icons used in index.html and src/ui/*.js exist in LUCIDE_ICON_PATHS', () => {
  const html = fs.readFileSync('index.html', 'utf8');
  const iconNames = new Set([
    ...[...html.matchAll(/data-lucide="([^"]+)"/g)].map(m => m[1])
  ]);
  for (const { code } of readAllUiSources()) {
    for (const m of code.matchAll(/data-lucide="([^"]+)"/g)) {
      iconNames.add(m[1]);
    }
  }
  const missing = [...iconNames].filter(name => !LUCIDE_ICON_PATHS[name]);
  assert.deepEqual(missing, [], `missing icons in src/ui/icons.js: ${missing.join(', ')}`);
});

test('index.html and src/styles.css contain zero external CDN URLs', () => {
  const html = fs.readFileSync('index.html', 'utf8');
  const css = fs.readFileSync('src/styles.css', 'utf8');
  const banned = /cdn\.tailwindcss\.com|unpkg\.com|fonts\.googleapis\.com|fonts\.gstatic\.com/i;
  assert.ok(!banned.test(html), 'external CDN URL found in index.html');
  assert.ok(!banned.test(css), 'external CDN URL found in src/styles.css');
});

test('src/app.js and src/ui/*.js have no duplicate top-level declarations and no dynamic Tailwind prefix interpolation', () => {
  const dynRe = /(?:bg|text|border|ring|from|to|via|p|px|py|m|mx|my|w|h|gap|font|grid-cols|col-span)-\$\{/;
  for (const { path, code } of readAllUiSources()) {
    const fns = [...code.matchAll(/^function\s+([A-Za-z0-9_$]+)\s*\(/gm)].map(m => m[1]);
    const dups = [...new Set(fns.filter((n, idx) => fns.indexOf(n) !== idx))];
    assert.deepEqual(dups, [], `duplicate top-level functions in ${path}: ${dups.join(', ')}`);
    assert.ok(!dynRe.test(code), `dynamic Tailwind class prefix interpolation found in ${path}`);
  }
});

test('package.json version, APP_VERSION, and public/sw.js cache version stay in sync', () => {
  const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'));
  const verDigits = APP_VERSION.replace(/^ver/, '');
  assert.equal(pkg.version, `${verDigits}.0`);
  const expectedCache = `ai-char-prompt-builder-v${verDigits.replace(/\./g, '')}`;
  const sw = fs.readFileSync('public/sw.js', 'utf8');
  assert.ok(sw.includes(expectedCache), `expected sw.js to include ${expectedCache}`);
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

test('index.html contains all top-docked guide bar IDs, undo/redo IDs, and ver2.59 UX IDs', () => {
  const html = fs.readFileSync('index.html', 'utf8');
  const required = [
    'guide-widget',
    'guide-bubble',
    'guide-text',
    'guide-mood-label',
    'guide-history-list',
    'btn-guide-avatar',
    'btn-guide-next-tip',
    'btn-guide-close',
    'btn-guide-reopen',
    'guide-reopen-img',
    'guide-reopen-dot',
    'btn-global-undo',
    'btn-global-redo',
    'base-quality-dialect-hint',
    'ui-mode-toggle',
    'btn-ui-mode-simple',
    'btn-ui-mode-pro',
    'btn-switch-to-pro-hint',
    'quickstart-bar',
    'btn-density-compact',
    'btn-density-detailed',
    'extract-mode-badge',
    'chk-sync-extract-step',
    'chk-emit-nsfw',
    'emit-nsfw-row',
    'sdxl-aspect-note',
    'custom-sheet-expr-box',
    'custom-sheet-expr-count',
    'btn-reset-sheet-expr',
    'chips-custom-sheet-expr',
    'acting-combo-bar',
    'acting-combo-chips',
    'acting-provisional-bar',
    'acting-provisional-text',
    'btn-confirm-acting-provisional',
    'btn-clear-acting-provisional',
    'batch-expr-patch-box',
    'batch-expr-count',
    'btn-clear-batch-expr',
    'batch-expr-chips',
    'btn-copy-batch-expr-all',
    'batch-expr-copy-list',
    'viewer-distance-bar',
    'viewer-distance-status-badge',
    'btn-clear-viewer-distance',
    'viewer-distance-cards',
    'viewer-distance-quick-panel',
    'viewer-distance-quick-summary',
    'viewer-distance-quick-groups',
    'block2-viewer-distance-bar',
    'block2-viewer-distance-pills',
    'sheet-mode-extract-notice',
    'btn-switch-extract-step1',
    'acting-combo-details',
    'prompt-lint-info',
    'btn-start-duo',
    'scene-mode-toggle',
    'btn-scene-mode-solo',
    'btn-scene-mode-duo',
    'duo-composer-panel',
    'duo-bleed-badge',
    'btn-duo-swap',
    'btn-duo-exit',
    'duo-slot-a-swatches',
    'duo-slot-a-name',
    'duo-slot-a-summary',
    'duo-slot-a-source-note',
    'select-duo-source-a',
    'btn-duo-pick-record-a',
    'btn-duo-a-use-current',
    'select-duo-expr-a',
    'input-duo-pose-a',
    'duo-slot-b-swatches',
    'duo-slot-b-name',
    'duo-slot-b-summary',
    'select-duo-source-b',
    'btn-duo-pick-record-b',
    'btn-duo-b-from-current',
    'btn-duo-b-random',
    'select-duo-expr-b',
    'input-duo-pose-b',
    'duo-layout-chips',
    'duo-interaction-genre-tabs',
    'duo-interaction-chips',
    'chk-duo-anti-bleed',
    'duo-copy-helpers',
    'btn-copy-duo-ref-chat',
    'duo-nai-split-box',
    'btn-copy-duo-nai-base',
    'btn-copy-duo-nai-c1',
    'btn-copy-duo-nai-c2'
  ];
  for (const id of required) {
    assert.ok(html.includes(`id="${id}"`), `missing required ID #${id}`);
  }
});

test('all 16 domain modules exist under src/modules/ and all 13 UI modules exist under src/ui/', () => {
  const expectedModules = [
    'actingDirector.js',
    'colorHarmony.js',
    'compatibility.js',
    'duoScene.js',
    'gacha.js',
    'guideCompanion.js',
    'history.js',
    'negativePacks.js',
    'promptBuilder.js',
    'reverseImport.js',
    'sdxlTagMap.js',
    'searchHelper.js',
    'specCardExporter.js',
    'storage.js',
    'styleDna.js',
    'viewerDistance.js'
  ].sort();
  const actualModules = fs.readdirSync('src/modules').filter(f => f.endsWith('.js')).sort();
  assert.deepEqual(actualModules, expectedModules);

  const expectedUi = [
    'chipsView.js',
    'domUtils.js',
    'duoPanel.js',
    'guideBar.js',
    'icons.js',
    'modalManager.js',
    'presetsAndDictModal.js',
    'previewPanel.js',
    'recordsModal.js',
    'startScreen.js',
    'stepNavigation.js',
    'styleDnaAndSpecCard.js',
    'toolsPanel.js'
  ].sort();
  const actualUi = fs.readdirSync('src/ui').filter(f => f.endsWith('.js')).sort();
  assert.deepEqual(actualUi, expectedUi);
});

test('SDXL_TAG_OVERRIDES and COMPACT_TAG_OVERRIDES reference valid catalog IDs and pass LINT_NG', () => {
  const validIds = new Set(
    Object.values(DEFAULT_CONFIG.categories).flatMap(c => (c.items || []).map(i => i.id))
  );
  for (const [id, tag] of Object.entries(SDXL_TAG_OVERRIDES)) {
    assert.ok(validIds.has(id), `SDXL_TAG_OVERRIDES has unknown id: ${id}`);
    assert.ok(!LINT_NG.test(tag), `SDXL_TAG_OVERRIDES lint NG on ${id}: ${tag}`);
  }
  for (const [id, tag] of Object.entries(COMPACT_TAG_OVERRIDES)) {
    assert.ok(validIds.has(id), `COMPACT_TAG_OVERRIDES has unknown id: ${id}`);
    assert.ok(!LINT_NG.test(tag), `COMPACT_TAG_OVERRIDES lint NG on ${id}: ${tag}`);
  }
  assert.ok(Object.keys(SDXL_TAG_OVERRIDES).length >= 274);
  assert.ok(Object.keys(COMPACT_TAG_OVERRIDES).length >= 32);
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

test('ver2.61: all 60 poses & 26 expressions have SVGs and SDXL overrides, exclusiveGroups valid, and actingDirector combos are conflict- and lint-clean', () => {
  const poseCat = DEFAULT_CONFIG.categories.pose;
  assert.equal(poseCat.items.length, 60);
  const poseIdSet = new Set(poseCat.items.map(i => i.id));
  for (const retired of ['ps38', 'ps39', 'ps40', 'ps41']) {
    assert.ok(!poseIdSet.has(retired), `retired pose ${retired} should not exist`);
  }
  for (const p of poseCat.items) {
    assert.ok(p.svg && sanitizeSvgMarkup(p.svg), `missing/invalid svg on pose ${p.id}`);
    assert.ok(SDXL_TAG_OVERRIDES[p.id], `missing SDXL_TAG_OVERRIDES on pose ${p.id}`);
  }
  const exprCat = DEFAULT_CONFIG.categories.expression;
  assert.equal(exprCat.items.length, 26);
  for (const ex of exprCat.items) {
    assert.ok(ex.svg && sanitizeSvgMarkup(ex.svg), `missing/invalid svg on expression ${ex.id}`);
    assert.ok(SDXL_TAG_OVERRIDES[ex.id], `missing SDXL_TAG_OVERRIDES on expression ${ex.id}`);
  }
  for (let n = 19; n <= 24; n++) {
    const ex = exprCat.items.find(i => i.id === `ex${n}`);
    assert.ok(ex && ex.desc && ex.desc.trim().length > 0, `missing romantic expression ex${n} or desc`);
  }
  for (const catKey of ['mangaMarks', 'motionCue']) {
    for (const it of DEFAULT_CONFIG.categories[catKey].items) {
      assert.ok(SDXL_TAG_OVERRIDES[it.id], `missing SDXL_TAG_OVERRIDES on ${catKey}:${it.id}`);
    }
  }
  assert.ok(Array.isArray(poseCat.exclusiveGroups) && poseCat.exclusiveGroups.length === 1);
  for (const id of poseCat.exclusiveGroups[0]) {
    assert.ok(poseIdSet.has(id), `exclusiveGroups has unknown pose ${id}`);
  }

  const hasId = (catKey, id) =>
    (DEFAULT_CONFIG.categories[catKey]?.items || []).some(i => i.id === id);

  assert.equal(ACTING_COMBOS.length, 10);
  const exclSet = new Set(poseCat.exclusiveGroups[0]);
  for (const combo of ACTING_COMBOS) {
    assert.ok(GUIDE_MOOD_LABELS[combo.mood], `invalid mood on combo ${combo.id}`);
    const u = combo.updates || {};
    if (u.expression) assert.ok(hasId('expression', u.expression), `${combo.id}: invalid expression`);
    if (u.gaze) assert.ok(hasId('gaze', u.gaze), `${combo.id}: invalid gaze`);
    for (const id of u.pose || []) assert.ok(hasId('pose', id), `${combo.id}: invalid pose ${id}`);
    const exclHits = (u.pose || []).filter(id => exclSet.has(id));
    assert.ok(exclHits.length <= 1, `${combo.id}: violates pose exclusiveGroups (${exclHits.join(', ')})`);
    for (const id of u.composition || []) assert.ok(hasId('composition', id), `${combo.id}: invalid composition ${id}`);
    for (const id of u.motionCue || []) assert.ok(hasId('motionCue', id), `${combo.id}: invalid motionCue ${id}`);
    for (const id of u.mangaMarks || []) assert.ok(hasId('mangaMarks', id), `${combo.id}: invalid mangaMarks ${id}`);

    const st = createBlankAppState();
    st.extractSteps = { 1: false, 2: true, 3: false };
    Object.entries(u).forEach(([k, v]) => {
      st[k] = Array.isArray(v) ? [...v] : v;
    });
    assert.deepEqual(getActiveConflictsForState(st), [], `${combo.id}: has compatibility conflict`);
    const text = formatPromptBlocksCore(buildPromptBlocksCore(st, DEFAULT_CONFIG), 'gemini_flux');
    const wc = text.trim() ? text.trim().split(/\s+/).length : 0;
    const lint = evaluatePromptLintCore(st, DEFAULT_CONFIG, text, wc);
    assert.deepEqual(lint.warnings, [], `${combo.id}: lint warning: ${lint.warnings.join('; ')}`);
  }

  for (const [key, setObj] of Object.entries(EXPRESSION_SHEET_SETS)) {
    for (const id of setObj.ids) assert.ok(hasId('expression', id), `EXPRESSION_SHEET_SETS.${key}: invalid ${id}`);
  }
  for (const [key, setObj] of Object.entries(BATCH_EXPR_SETS)) {
    for (const id of setObj.ids) assert.ok(hasId('expression', id), `BATCH_EXPR_SETS.${key}: invalid ${id}`);
  }
});

test('ver2.61: VIEWER_DISTANCE_MODES quickGroups reference valid IDs and produce zero conflicts and zero lint warnings across all 4 dialects', () => {
  assert.equal(VIEWER_DISTANCE_MODES.length, 3);
  const hasId = (catKey, id) =>
    (DEFAULT_CONFIG.categories[catKey]?.items || []).some(i => i.id === id);

  for (const mode of VIEWER_DISTANCE_MODES) {
    assert.ok(GUIDE_MOOD_LABELS[mode.mood], `invalid mood on viewerDistance ${mode.id}`);
    for (const cue of Object.values(mode.promptCue)) {
      assert.ok(!LINT_NG.test(cue), `lint NG in viewerDistance ${mode.id} cue: ${cue}`);
    }
    for (const grp of mode.quickGroups) {
      for (const id of grp.ids) {
        assert.ok(hasId(grp.catKey, id), `viewerDistance ${mode.id}: invalid ${grp.catKey}:${id}`);
      }
    }

    const base = createBlankAppState();
    base.step = 3;
    const { nextState } = applyViewerDistanceModeCore(base, mode.id);
    assert.deepEqual(getActiveConflictsForState(nextState), [], `viewerDistance ${mode.id} conflict`);

    for (const dialect of ['gemini_flux', 'sdxl_nai', 'midjourney', 'gpt_image']) {
      const st = { ...nextState, modelDialect: dialect };
      const text = formatPromptBlocksCore(buildPromptBlocksCore(st, DEFAULT_CONFIG), dialect);
      const wc = text.trim() ? text.trim().split(/\s+/).length : 0;
      const lint = evaluatePromptLintCore(st, DEFAULT_CONFIG, text, wc);
      assert.deepEqual(lint.warnings, [], `viewerDistance ${mode.id} (${dialect}) lint warnings: ${lint.warnings.join('; ')}`);
    }
  }
});

test('ver2.62: gender omits hardcoded solo, Step 1 sheet presets define extractSteps, and Duo constants pass ID & LINT_NG checks', () => {
  for (const g of DEFAULT_CONFIG.categories.gender.items) {
    assert.ok(!/\bsolo\b/i.test(g.tag), `gender:${g.id} tag should not hardcode solo (${g.tag})`);
  }

  for (const idx of [0, 1, 2]) {
    const p = DEFAULT_CONFIG.presets[idx];
    assert.equal(p.step, 1);
    assert.deepEqual(p.state.extractSteps, { 1: true, 2: false, 3: false }, `preset[${idx}] missing Step 1 extractSteps`);
  }

  assert.equal(DUO_LAYOUTS.length, 6);
  for (const l of DUO_LAYOUTS) {
    for (const s of [l.compact, l.detailed, l.sdxl, l.anchorA, l.anchorB]) {
      assert.ok(!LINT_NG.test(s), `DUO_LAYOUTS ${l.id} lint NG: ${s}`);
    }
  }

  assert.equal(DUO_INTERACTIONS.length, 12);
  for (const i of DUO_INTERACTIONS) {
    assert.ok(GUIDE_MOOD_LABELS[i.mood], `DUO_INTERACTIONS ${i.id} invalid mood ${i.mood}`);
    for (const s of [i.compact, i.detailed, i.sdxl]) {
      assert.ok(!LINT_NG.test(s), `DUO_INTERACTIONS ${i.id} lint NG: ${s}`);
    }
  }

  const hasId = (catKey, id) =>
    (DEFAULT_CONFIG.categories[catKey]?.items || []).some(item => item.id === id);
  assert.equal(DUO_PARTNER_TEMPLATES.length, 6);
  for (const tpl of DUO_PARTNER_TEMPLATES) {
    const sn = tpl.snapshot;
    if (sn.gender) assert.ok(hasId('gender', sn.gender), `${tpl.id}: invalid gender ${sn.gender}`);
    if (sn.ageGroup) assert.ok(hasId('ageGroup', sn.ageGroup), `${tpl.id}: invalid ageGroup ${sn.ageGroup}`);
    if (sn.bodyType) assert.ok(hasId('bodyType', sn.bodyType), `${tpl.id}: invalid bodyType ${sn.bodyType}`);
    if (sn.hairColor) assert.ok(hasId('hairColor', sn.hairColor), `${tpl.id}: invalid hairColor ${sn.hairColor}`);
    if (sn.hairLength) assert.ok(hasId('hairLength', sn.hairLength), `${tpl.id}: invalid hairLength ${sn.hairLength}`);
    if (sn.hairBangs) assert.ok(hasId('hairBangs', sn.hairBangs), `${tpl.id}: invalid hairBangs ${sn.hairBangs}`);
    for (const id of sn.hairArrange || []) assert.ok(hasId('hairArrange', id), `${tpl.id}: invalid hairArrange ${id}`);
    for (const id of sn.eyes || []) assert.ok(hasId('eyes', id), `${tpl.id}: invalid eyes ${id}`);
    for (const id of sn.eyeColor || []) assert.ok(hasId('eyeColor', id), `${tpl.id}: invalid eyeColor ${id}`);
    for (const id of sn.charTraits || []) assert.ok(hasId('charTraits', id), `${tpl.id}: invalid charTraits ${id}`);
    if (sn.outfit) assert.ok(hasId('outfit', sn.outfit), `${tpl.id}: invalid outfit ${sn.outfit}`);
    if (sn.outfitColor) assert.ok(hasId('outfitColor', sn.outfitColor), `${tpl.id}: invalid outfitColor ${sn.outfitColor}`);
    if (sn.expression) assert.ok(hasId('expression', sn.expression), `${tpl.id}: invalid expression ${sn.expression}`);
  }
});
