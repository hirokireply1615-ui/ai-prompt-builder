import test from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_CONFIG, NEGATIVE_PACKS } from '../src/data/defaultConfig.js';
import { hexToHsl, diagnoseHarmony, resolveColorBalancePalette } from '../src/modules/colorHarmony.js';
import {
  STYLE_DNA_SAMPLE_JSON,
  normalizeStyleDna,
  isDnaAxisLocked,
  parseStyleDnaJson,
  mapRawAspectRatioToId,
  extractDnaHexTriplet,
  compileStyleDnaCore,
  autoNameFromDna
} from '../src/modules/styleDna.js';
import {
  parseNegativeTokens,
  getActiveNegativePackIds,
  computeNegativePackToggle
} from '../src/modules/negativePacks.js';
import {
  getConflictReasonForState,
  getActiveConflictsForState
} from '../src/modules/compatibility.js';
import {
  splitPromptSmart,
  parseWeightedToken,
  snapWeight,
  parseReversePrompt
} from '../src/modules/reverseImport.js';
import { drawRoundRect, wrapTextLines } from '../src/modules/specCardExporter.js';
import { expandSearchTerms, searchCatalogItems } from '../src/modules/searchHelper.js';
import {
  GUIDE_MOOD_LABELS,
  GUIDE_TIPS,
  INTERMEDIATE_CATEGORY_META,
  FEATURE_TOGGLE_GUIDES,
  DIALECT_GUIDES,
  formatConciseGuideText,
  buildSelectionGuideMessage,
  buildToggleGuideMessage,
  buildDialectGuideMessage,
  buildDensityGuideMessage,
  buildUiModeGuideMessage,
  buildActingComboGuideMessage,
  buildViewerDistanceGuideMessage,
  buildDuoModeGuideMessage,
  buildDuoInteractionGuideMessage
} from '../src/modules/guideCompanion.js';
import {
  DUO_LAYOUTS,
  DUO_INTERACTIONS,
  DUO_PARTNER_TEMPLATES,
  createDefaultDuoState,
  normalizeDuoState,
  extractCharacterSnapshot,
  resolveDuoCharacter,
  isEmptyCharacterData,
  swapDuoSlotsCore,
  pickContrastingPartnerCore,
  detectDuoColorBleedRisk,
  stripSoloNegativeTokens,
  synthesizeDuoCountTag,
  buildDuoNaiV4PartsCore,
  buildDuoChatInstructionCore
} from '../src/modules/duoScene.js';
import {
  ACTING_COMBOS,
  EXPRESSION_SHEET_SETS,
  BATCH_EXPR_SETS,
  resolveShortExpressionPhrase,
  buildCustomSheetTagCore,
  buildBatchExpressionPatchPromptsCore
} from '../src/modules/actingDirector.js';
import {
  VIEWER_DISTANCE_MODES,
  applyViewerDistanceModeCore,
  shouldDetachViewerDistance
} from '../src/modules/viewerDistance.js';
import { createBlankAppState } from '../src/modules/storage.js';
import { buildPromptBlocksCore } from '../src/modules/promptBuilder.js';
import { createHistoryManager } from '../src/modules/history.js';
import { computeChipGroupSignature } from '../src/ui/chipsView.js';

// --- colorHarmony.js ---
test('colorHarmony: hexToHsl, diagnoseHarmony, and resolveColorBalancePalette priority', () => {
  const red = hexToHsl('#FF0000');
  assert.ok(Math.abs(red.h - 0) < 0.01 && Math.abs(red.s - 1) < 0.01 && Math.abs(red.l - 0.5) < 0.01);
  assert.ok(diagnoseHarmony('#1B365D', '#E5E5E5', '#D4AF37').text.includes('無彩色'));
  assert.ok(diagnoseHarmony('#111827', '#1E3A8A', '#FACC15').text.length > 0);

  const findLabel = (cat, id) => {
    const it = (DEFAULT_CONFIG.categories[cat]?.items || []).find(i => i.id === id);
    return it ? it.label : '';
  };

  // Fallback to theme palette
  const fromPal = resolveColorBalancePalette({ colorPalette: 'cpal1' }, { findLabel });
  assert.equal(fromPal.mainHex, '#F8FAFC');
  assert.equal(fromPal.subHex, '#1E3A8A');
  assert.equal(fromPal.accHex, '#D4AF37');

  // Outfit / hair / eye override palette
  const fromSlots = resolveColorBalancePalette(
    { colorPalette: 'cpal1', outfitColor: 'oc_navy', hairColor: 'hc1', eyeColor: ['ec1'] },
    { findLabel }
  );
  assert.equal(fromSlots.mainHex, '#1B365D');
  assert.equal(fromSlots.subHex, '#D8DEE9');
  assert.equal(fromSlots.accHex, '#C92A2A');

  // HEX overrides outfit/eye
  const fromHex = resolveColorBalancePalette(
    {
      outfitColor: 'oc_navy',
      hexMainEnabled: true, hexMainColor: '#AA1122', hexMainTarget: 'cloak',
      hexAccentEnabled: true, hexAccentColor: '#22CC88', hexAccentTarget: 'gem'
    },
    { findLabel }
  );
  assert.equal(fromHex.mainHex, '#AA1122');
  assert.equal(fromHex.mainLabel, 'cloak');
  assert.equal(fromHex.accHex, '#22CC88');
  assert.equal(fromHex.accLabel, 'gem');

  // DNA lock overrides everything
  const fromDna = resolveColorBalancePalette(
    { hexMainEnabled: true, hexMainColor: '#AA1122' },
    { findLabel, dnaColorCompiled: { hexTriplet: { mainHex: '#112233', subHex: '#445566', accHex: '#778899' } } }
  );
  assert.equal(fromDna.mainHex, '#112233');
  assert.equal(fromDna.mainLabel, 'JSON主色');
});

// --- styleDna.js ---
test('styleDna: parseStyleDnaJson strips code fence and rejects invalid/unrecognized JSON', () => {
  const fenced = '```json\n' + JSON.stringify(STYLE_DNA_SAMPLE_JSON) + '\n```';
  const ok = parseStyleDnaJson(fenced);
  assert.equal(ok.ok, true);
  assert.equal(parseStyleDnaJson('').ok, false);
  assert.equal(parseStyleDnaJson('{broken').ok, false);
  assert.equal(parseStyleDnaJson('[]').ok, false);
  assert.equal(parseStyleDnaJson('{"foo":"bar"}').ok, false);
});

test('styleDna: normalize, axis lock, hex triplet, ratio map, auto name, and whiteBg compile', () => {
  const normalized = normalizeStyleDna({ enabled: true, parsed: STYLE_DNA_SAMPLE_JSON, density: 'detailed' });
  assert.equal(isDnaAxisLocked(normalized, 'style'), true);
  assert.equal(isDnaAxisLocked(normalized, 'composition'), false);
  assert.equal(mapRawAspectRatioToId('2:3'), 'ar_2_3');
  assert.equal(mapRawAspectRatioToId('unknown'), '');
  assert.ok(autoNameFromDna(STYLE_DNA_SAMPLE_JSON).includes('cool'));

  const triplet = extractDnaHexTriplet(STYLE_DNA_SAMPLE_JSON);
  assert.equal(triplet.mainHex, '#181B38');
  assert.ok(triplet.subHex && triplet.accHex);

  const stdWithBg = compileStyleDnaCore({ ...normalized, density: 'standard' }, 'gemini_flux', { whiteBg: false });
  const stdWhiteBg = compileStyleDnaCore({ ...normalized, density: 'standard' }, 'gemini_flux', { whiteBg: true });
  assert.ok(stdWithBg.colorText.includes('background palette:'));
  assert.ok(!stdWhiteBg.colorText.includes('background palette:'));

  const det = compileStyleDnaCore(normalized, 'gemini_flux', { whiteBg: false });
  assert.ok(det.colorText.includes('palette hex:'));
  assert.ok(det.avoidTokens.length > 0);
});

// --- negativePacks.js ---
test('negativePacks: parse tokens and idempotent toggle on default, empty, and multi bases', () => {
  assert.deepEqual(parseNegativeTokens('a, b、A\n c , '), ['a', 'b', 'c']);
  for (const pack of NEGATIVE_PACKS) {
    const onDef = computeNegativePackToggle(DEFAULT_CONFIG.defaultNegative, pack.id);
    assert.equal(onDef.isNowActive, true);
    assert.ok(getActiveNegativePackIds(onDef.nextText).includes(pack.id));
    const offDef = computeNegativePackToggle(onDef.nextText, pack.id);
    assert.equal(offDef.isNowActive, false);
    assert.equal(offDef.nextText, DEFAULT_CONFIG.defaultNegative);

    const onEmpty = computeNegativePackToggle('', pack.id);
    assert.ok(getActiveNegativePackIds(onEmpty.nextText).includes(pack.id));
    const offEmpty = computeNegativePackToggle(onEmpty.nextText, pack.id);
    assert.equal(offEmpty.nextText, '');
  }

  let text = computeNegativePackToggle('', 'np_hands').nextText;
  text = computeNegativePackToggle(text, 'np_face').nextText;
  assert.deepEqual(getActiveNegativePackIds(text).sort(), ['np_face', 'np_hands']);
  text = computeNegativePackToggle(text, 'np_hands').nextText;
  assert.deepEqual(getActiveNegativePackIds(text), ['np_face']);
  assert.equal(text, NEGATIVE_PACKS.find(p => p.id === 'np_face').tokens.join(', '));
});

// --- compatibility.js ---
test('compatibility: detects key conflicts including expanded ver2.53 style layers', () => {
  assert.ok(getConflictReasonForState({ pose: ['ps1'] }, 'heldItem', 'hi1'));
  assert.ok(getConflictReasonForState({ deliverable: 'dv4' }, 'linework', 'lw5'));
  assert.ok(getConflictReasonForState({ linework: 'lw1' }, 'linework', 'lw7'));
  assert.ok(getConflictReasonForState({ linework: 'lw1' }, 'linework', 'lw8'));
  assert.ok(getConflictReasonForState({ shadingBoundary: 'sb1' }, 'shadingBoundary', 'sb6'));
  assert.ok(getConflictReasonForState({ style: 'st8' }, 'texture', 'tx7'));
  assert.equal(getConflictReasonForState({ style: 'st8' }, 'texture', 'tx3'), '');

  const list = getActiveConflictsForState({ deliverable: 'dv4', linework: 'lw5', style: 'st8', texture: ['tx7'] });
  assert.ok(list.some(c => c.catKey === 'linework' && c.itemId === 'lw5'));
  assert.ok(list.some(c => c.catKey === 'texture' && c.itemId === 'tx7'));
});

// --- reverseImport.js ---
test('reverseImport: splitPromptSmart, parseWeightedToken, snapWeight, and parseReversePrompt', () => {
  assert.deepEqual(splitPromptSmart('silver hair, (blue eyes, glowing:1.2), --ar 16:9'), [
    'silver hair',
    '(blue eyes, glowing:1.2)',
    '--ar 16:9'
  ]);
  assert.deepEqual(parseWeightedToken('(silver hair:1.2)'), { text: 'silver hair', weight: 1.2 });
  assert.deepEqual(parseWeightedToken('strongly emphasized silver hair'), { text: 'silver hair', weight: 1.35 });
  assert.deepEqual(parseWeightedToken('subtle hint of silver hair'), { text: 'silver hair', weight: 0.85 });
  assert.equal(snapWeight(1.02), 1);
  assert.equal(snapWeight(1.18), 1.2);
  assert.equal(snapWeight(1.32), 1.35);
  assert.equal(snapWeight(0.8), 0.85);

  const catToStateKey = { hairColor: 'hairColor', eyeColor: 'eyeColor', aspectRatio: 'aspectRatio' };
  const parsed = parseReversePrompt('(silver hair:1.2), unknown custom token, --ar 16:9', {
    categories: DEFAULT_CONFIG.categories,
    catToStateKey,
    extendedMode: false
  });
  assert.equal(parsed.radioUpdates.hairColor, 'hc1');
  assert.equal(parsed.radioUpdates.aspectRatio, 'ar_landscape');
  assert.equal(parsed.weightUpdates['hairColor:hc1'], 1.2);
  assert.equal(parsed.weightCount, 1);
  assert.deepEqual(parsed.unmatched, ['unknown custom token']);
});

// --- specCardExporter.js ---
test('specCardExporter: drawRoundRect and wrapTextLines work with mock canvas context', () => {
  const calls = [];
  const mockCtx = {
    beginPath: () => calls.push('beginPath'),
    moveTo: () => calls.push('moveTo'),
    arcTo: () => calls.push('arcTo'),
    closePath: () => calls.push('closePath'),
    measureText: (s) => ({ width: String(s).length * 10 })
  };
  drawRoundRect(mockCtx, 0, 0, 100, 40, 8);
  assert.equal(calls.filter(c => c === 'arcTo').length, 4);
  assert.deepEqual(wrapTextLines(mockCtx, 'hello world test', 110, false), ['hello world', 'test']);
  assert.deepEqual(wrapTextLines(mockCtx, 'あいうえおかきく', 40, true), ['あいうえ', 'おかきく']);
});

// --- searchHelper.js & basic outfit color ---
test('colorHarmony: basic outfit color oc_red resolves cleanly', () => {
  const pal = resolveColorBalancePalette({ outfitColor: 'oc_red' }, {
    findLabel: (cat, id) => (DEFAULT_CONFIG.categories[cat]?.items || []).find(i => i.id === id)?.label || ''
  });
  assert.equal(pal.mainHex, '#DC2626');
  assert.equal(pal.mainLabel, '赤');
});

test('searchHelper: Japanese natural phrases match colors, clothes, and everyday backgrounds', () => {
  const catToStateKey = {
    outfitColor: 'outfitColor',
    outfit: 'outfit',
    hairColor: 'hairColor',
    background: 'background',
    heldItem: 'heldItem'
  };
  const opts = { categories: DEFAULT_CONFIG.categories, catToStateKey, extendedMode: false };

  const expRed = expandSearchTerms('赤い服');
  assert.ok(expRed.expandedTerms.includes('赤'));
  assert.ok(expRed.expandedTerms.includes('服'));

  const redCloth = searchCatalogItems('赤い服', opts);
  assert.ok(redCloth.matches.length > 0);
  assert.equal(redCloth.matches[0].catKey, 'outfitColor');
  assert.equal(redCloth.matches[0].item.id, 'oc_red');

  const blueDress = searchCatalogItems('青いドレス', opts);
  assert.ok(blueDress.matches.some(m => m.catKey === 'outfitColor' && m.item.id === 'oc_blue'));
  assert.ok(blueDress.matches.some(m => m.catKey === 'outfit' && m.item.label.includes('ドレス')));

  const privateRoom = searchCatalogItems('私室', opts);
  assert.ok(privateRoom.matches.some(m => m.catKey === 'background' && m.item.id === 'bg39'));

  const room = searchCatalogItems('部屋', opts);
  assert.ok(room.matches.some(m => m.catKey === 'background' && m.item.id === 'bg39'));

  const konbini = searchCatalogItems('コンビニ', opts);
  assert.ok(konbini.matches.some(m => m.catKey === 'background' && m.item.id === 'bg46'));

  const shotengai = searchCatalogItems('商店街', opts);
  assert.ok(shotengai.matches.some(m => m.catKey === 'background' && m.item.id === 'bg44'));
});

// --- guideCompanion.js ---
test('guideCompanion: formatConciseGuideText strips SVG notes and trims cleanly', () => {
  assert.equal(
    formatConciseGuideText('  手描き感の強い線です。  [SVG最適]  '),
    '手描き感の強い線です。'
  );
  const longWithPeriod = 'これは最初の説明文で十分な長さを持っています。さらに後ろに補足の説明が長く続きます。もっともっと続きます。';
  assert.equal(
    formatConciseGuideText(longWithPeriod, 45),
    'これは最初の説明文で十分な長さを持っています。'
  );
  const longNoPeriod = 'あ'.repeat(80);
  const truncated = formatConciseGuideText(longNoPeriod, 20);
  assert.equal(truncated.length, 20);
  assert.ok(truncated.endsWith('…'));
  assert.equal(formatConciseGuideText(''), '');
});

test('guideCompanion: buildSelectionGuideMessage handles intermediate, fallback, basic, deselection, and conflict', () => {
  const ln3 = DEFAULT_CONFIG.categories.lens.items.find(i => i.id === 'ln3');
  const msg = buildSelectionGuideMessage('lens', ln3, { isAdded: true });
  assert.ok(msg);
  assert.equal(msg.mood, 'curious');
  assert.equal(msg.label, 'レンズ解説');
  assert.ok(msg.text.includes('85mm 中望遠ボケ'));
  assert.ok(msg.text.includes('ボケ'));

  // Missing desc falls back to category fallback
  const fallbackMsg = buildSelectionGuideMessage('lens', { id: 'ln_custom', label: '自作レンズ' }, { isAdded: true });
  assert.ok(fallbackMsg);
  assert.ok(fallbackMsg.text.includes(INTERMEDIATE_CATEGORY_META.lens.fallback.slice(0, 12)));

  // Basic non-intermediate categories stay quiet
  for (const basicCat of ['gender', 'hairColor', 'outfitColor', 'heldItem', 'background']) {
    assert.equal(
      buildSelectionGuideMessage(basicCat, { id: 'x', label: 'テスト' }, { isAdded: true }),
      null,
      `${basicCat} should return null without conflict`
    );
  }

  // Deselection returns null
  assert.equal(buildSelectionGuideMessage('lens', ln3, { isAdded: false }), null);

  // Conflict overrides even basic categories
  const conflictMsg = buildSelectionGuideMessage(
    'heldItem',
    { id: 'hi1', label: '剣' },
    { isAdded: true, conflictReason: '両手がふさがっています' }
  );
  assert.ok(conflictMsg);
  assert.equal(conflictMsg.mood, 'worried');
  assert.equal(conflictMsg.label, '相性注意');
  assert.ok(conflictMsg.text.includes('剣'));
  assert.ok(conflictMsg.text.includes('両手がふさがっています'));
});

test('guideCompanion: tips, toggles, and dialect guides all use valid moods and non-empty text', () => {
  assert.ok(GUIDE_TIPS.length >= 5);
  for (const tip of GUIDE_TIPS) {
    assert.ok(GUIDE_MOOD_LABELS[tip.mood]);
    assert.ok(tip.text.trim().length > 0);
  }
  for (const key of Object.keys(FEATURE_TOGGLE_GUIDES)) {
    for (const val of [true, false]) {
      const msg = buildToggleGuideMessage(key, val);
      assert.ok(msg && GUIDE_MOOD_LABELS[msg.mood] && msg.label && msg.text);
    }
  }
  assert.equal(buildToggleGuideMessage('unknownToggle', true), null);

  for (const key of Object.keys(DIALECT_GUIDES)) {
    const msg = buildDialectGuideMessage(key);
    assert.ok(msg && GUIDE_MOOD_LABELS[msg.mood] && msg.label && msg.text);
  }
  assert.equal(buildDialectGuideMessage('unknownDialect'), null);
});

// --- history.js ---
test('history: push deduplicates, undo/redo round-trips, branch clears redo, and maxDepth trims', () => {
  const hist = createHistoryManager({ maxDepth: 3 });
  assert.equal(hist.canUndo(), false);
  assert.equal(hist.canRedo(), false);

  assert.equal(hist.push({ v: 1 }), true);
  assert.equal(hist.push({ v: 1 }), false); // duplicate skipped
  hist.push({ v: 2 });
  hist.push({ v: 3 });
  hist.push({ v: 4 }); // trims v:1
  assert.deepEqual(hist.counts(), { undo: 3, redo: 0 });

  assert.deepEqual(hist.undo({ v: 5 }), { v: 4 });
  assert.deepEqual(hist.undo({ v: 4 }), { v: 3 });
  assert.equal(hist.canRedo(), true);
  assert.deepEqual(hist.redo({ v: 3 }), { v: 4 });

  // Branch push clears redo stack
  hist.push({ v: 99 });
  assert.equal(hist.canRedo(), false);
  assert.deepEqual(hist.undo({ v: 100 }), { v: 99 });

  hist.clear();
  assert.deepEqual(hist.counts(), { undo: 0, redo: 0 });
});

// --- chipsView.js ---
test('chipsView: computeChipGroupSignature changes only on relevant state, conflicts, expansion, or config revision', () => {
  const spec = { catKey: 'heldItem', stateKey: 'heldItem' };
  const cat = DEFAULT_CONFIG.categories.heldItem;
  const baseState = { heldItem: [], pose: [], extendedMode: false, provisionalKeys: {} };

  const sigBase = computeChipGroupSignature({ spec, state: baseState, cat, configRevision: 0 });
  const sigUnrelated = computeChipGroupSignature({
    spec,
    state: { ...baseState, hairColor: 'hc1' },
    cat,
    configRevision: 0
  });
  assert.equal(sigBase, sigUnrelated);

  const sigSelected = computeChipGroupSignature({
    spec,
    state: { ...baseState, heldItem: ['hi1'] },
    cat,
    configRevision: 0
  });
  assert.notEqual(sigBase, sigSelected);

  const sigConflict = computeChipGroupSignature({
    spec,
    state: { ...baseState, pose: ['ps1'] },
    cat,
    configRevision: 0
  });
  assert.notEqual(sigBase, sigConflict);

  const sigExpanded = computeChipGroupSignature({
    spec,
    state: baseState,
    cat,
    configRevision: 0,
    isExpanded: true
  });
  assert.notEqual(sigBase, sigExpanded);

  const sigConfigBump = computeChipGroupSignature({
    spec,
    state: baseState,
    cat,
    configRevision: 1
  });
  assert.notEqual(sigBase, sigConfigBump);
});

// --- ver2.59 reverseImport & guideCompanion tests ---
test('reverseImport: parses all 4 dialect formats and skips negative/constraint clauses', () => {
  const catToStateKey = {
    style: 'style',
    composition: 'composition',
    hairColor: 'hairColor',
    outfit: 'outfit',
    background: 'background',
    aspectRatio: 'aspectRatio'
  };
  const opts = { categories: DEFAULT_CONFIG.categories, catToStateKey, extendedMode: false };

  // GPT Image with section headers + Constraints ignored
  const gptRaw = [
    'Style: Japanese light novel cover illustration',
    'Subject: silver hair',
    'Pose & Outfit: wearing ornate knight armor',
    'Scene & Lighting: against a backdrop of ancient ruins',
    'Aspect Ratio: vertical 9:16 aspect ratio',
    'Constraints: Do not add crimson hair, blurry.'
  ].join('\n');
  const gptParsed = parseReversePrompt(gptRaw, opts);
  assert.equal(gptParsed.radioUpdates.style, 'st2');
  assert.equal(gptParsed.radioUpdates.hairColor, 'hc1');
  assert.equal(gptParsed.radioUpdates.outfit, 'of1');
  assert.equal(gptParsed.radioUpdates.background, 'bg1');
  assert.equal(gptParsed.radioUpdates.aspectRatio, 'ar_portrait');
  assert.ok(!gptParsed.unmatched.some(u => /constraints|blurry/i.test(u)));

  // Gemini period-separated sentences + Avoid ignored
  const gemRaw = 'silver hair. against a backdrop of ancient ruins. Avoid: blurry, extra fingers. vertical 9:16 aspect ratio';
  const gemParsed = parseReversePrompt(gemRaw, opts);
  assert.equal(gemParsed.radioUpdates.hairColor, 'hc1');
  assert.equal(gemParsed.radioUpdates.background, 'bg1');
  assert.ok(!gemParsed.unmatched.some(u => /avoid|blurry|fingers/i.test(u)));

  // Midjourney space-separated flags (--no skipped, --ar parsed)
  const mjRaw = 'silver hair, ancient ruins --no bad hands, blurry --ar 16:9';
  const mjParsed = parseReversePrompt(mjRaw, opts);
  assert.equal(mjParsed.radioUpdates.hairColor, 'hc1');
  assert.equal(mjParsed.radioUpdates.background, 'bg1');
  assert.equal(mjParsed.radioUpdates.aspectRatio, 'ar_landscape');
  assert.ok(!mjParsed.unmatched.some(u => /--no|blurry/i.test(u)));

  // SDXL override tags reverse-matched
  const sdxlRaw = 'cowboy shot, ancient ruins, knight armor';
  const sdxlParsed = parseReversePrompt(sdxlRaw, opts);
  assert.ok((sdxlParsed.arrayAdds.composition || []).includes('cp2'));
  assert.equal(sdxlParsed.radioUpdates.background, 'bg1');
  assert.equal(sdxlParsed.radioUpdates.outfit, 'of1');
});

test('guideCompanion: density, UI mode, and new toggle guides return valid moods and text', () => {
  for (const d of ['compact', 'detailed']) {
    const msg = buildDensityGuideMessage(d);
    assert.ok(msg && GUIDE_MOOD_LABELS[msg.mood] && msg.label && msg.text);
  }
  assert.equal(buildDensityGuideMessage('unknown'), null);

  for (const m of ['simple', 'pro']) {
    const msg = buildUiModeGuideMessage(m);
    assert.ok(msg && GUIDE_MOOD_LABELS[msg.mood] && msg.label && msg.text);
  }
  assert.equal(buildUiModeGuideMessage('unknown'), null);

  for (const key of ['syncExtractWithStep', 'emitNsfwTag']) {
    assert.ok(buildToggleGuideMessage(key, true));
    assert.ok(buildToggleGuideMessage(key, false));
  }
});

// --- ver2.60 pose conflicts, actingDirector & guideCompanion tests ---
test('compatibility: detects pose x framing conflicts and new hand-busy poses (ps48/ps50)', () => {
  for (const framing of ['cp4', 'cp11']) {
    for (const fullPose of ['ps33', 'ps44', 'ps47', 'ps10']) {
      assert.ok(
        getConflictReasonForState({ composition: [framing] }, 'pose', fullPose),
        `expected conflict for ${framing} x pose:${fullPose}`
      );
      assert.ok(
        getConflictReasonForState({ pose: [fullPose] }, 'composition', framing),
        `expected reverse conflict for pose:${fullPose} x composition:${framing}`
      );
    }
  }
  for (const busyPose of ['ps48', 'ps50']) {
    assert.ok(getConflictReasonForState({ pose: [busyPose] }, 'heldItem', 'hi1'));
  }
  assert.equal(getConflictReasonForState({ composition: ['cp2'] }, 'pose', 'ps48'), '');
});

test('actingDirector: resolves short phrases, builds custom sm3/sm4 sheet tags, and creates batch expression patches', () => {
  const natPhrase = resolveShortExpressionPhrase('ex2', DEFAULT_CONFIG, 'gemini_flux');
  const sdxlPhrase = resolveShortExpressionPhrase('ex2', DEFAULT_CONFIG, 'sdxl_nai');
  assert.ok(natPhrase.length > 0);
  assert.ok(sdxlPhrase.length > 0);

  // sm4 4-panel -> 2x2 grid, 6-panel -> 3x2 grid
  const sm4Four = buildCustomSheetTagCore('sm4', ['ex1', 'ex2', 'ex3', 'ex5'], DEFAULT_CONFIG, 'gemini_flux');
  assert.ok(sm4Four && sm4Four.includes('2x2 grid') && sm4Four.includes('4'));
  const sm4SixSdxl = buildCustomSheetTagCore('sm4', EXPRESSION_SHEET_SETS.standard6.ids, DEFAULT_CONFIG, 'sdxl_nai');
  assert.ok(sm4SixSdxl && sm4SixSdxl.includes('3x2 grid') && sm4SixSdxl.includes('6 portraits'));
  // invalid count / empty fallback
  assert.equal(buildCustomSheetTagCore('sm4', ['ex1'], DEFAULT_CONFIG), null);
  assert.equal(buildCustomSheetTagCore('sm4', [], DEFAULT_CONFIG), null);

  // sm3 requires exactly 3
  const sm3 = buildCustomSheetTagCore('sm3', ['ex2', 'ex5', 'ex8'], DEFAULT_CONFIG, 'gemini_flux');
  assert.ok(sm3 && sm3.includes('three expression close-up portraits'));
  assert.equal(buildCustomSheetTagCore('sm3', ['ex2', 'ex5'], DEFAULT_CONFIG), null);

  // Batch expression patch prompts (max 6, deduped, note included)
  const batch = buildBatchExpressionPatchPromptsCore(
    { modelDialect: 'gemini_flux', promptDensity: 'compact' },
    DEFAULT_CONFIG,
    [...BATCH_EXPR_SETS.basic6.ids, 'ex1', 'ex4'],
    '少し赤面'
  );
  assert.equal(batch.items.length, 6);
  assert.ok(batch.items[0].prompt.includes('【表情差分 1/6：'));
  assert.ok(batch.items[0].prompt.includes('少し赤面'));
  assert.ok(batch.combinedText.includes('---'));
  assert.equal(buildBatchExpressionPatchPromptsCore({}, DEFAULT_CONFIG, []), null);
});

test('guideCompanion: buildActingComboGuideMessage returns valid mood/label/text for all 10 combos', () => {
  assert.equal(ACTING_COMBOS.length, 10);
  for (const combo of ACTING_COMBOS) {
    const msg = buildActingComboGuideMessage(combo);
    assert.ok(msg && GUIDE_MOOD_LABELS[msg.mood] && msg.label && msg.text.includes(combo.label));
  }
  assert.equal(buildActingComboGuideMessage(null), null);
});

// --- ver2.61 viewerDistance, romantic search, conflicts & sets tests ---
test('viewerDistance: preserves char/outfit/bg across story -> talk -> pov -> story switches and respects manual/locked state', () => {
  const base = createBlankAppState();
  base.gender = 'gd1';
  base.hairColor = 'hc7';
  base.hairLength = 'hl13';
  base.eyeColor = ['ec3'];
  base.outfit = 'of18';
  base.outfitColor = 'oc_navy';
  base.background = 'bg51';
  base.lighting = ['lt2'];

  const s1 = applyViewerDistanceModeCore(base, 'story');
  assert.equal(s1.nextState.viewerDistance, 'story');
  assert.equal(s1.nextState.candidGaze, true);
  assert.equal(s1.nextState.gaze, 'gz4');
  assert.equal(s1.nextState.negativeSpace, 'golden_offcenter');
  assert.ok(s1.nextState.composition.includes('cp2') && s1.nextState.composition.includes('cp5'));
  assert.equal(s1.nextState.hairColor, 'hc7');
  assert.equal(s1.nextState.outfit, 'of18');
  assert.equal(s1.nextState.background, 'bg51');

  const s2 = applyViewerDistanceModeCore(s1.nextState, 'talk');
  assert.equal(s2.nextState.viewerDistance, 'talk');
  assert.equal(s2.nextState.candidGaze, false);
  assert.equal(s2.nextState.gaze, 'gz1');
  assert.equal(s2.nextState.negativeSpace, '');
  assert.ok(s2.nextState.composition.includes('cp3') && s2.nextState.composition.includes('cp5'));
  assert.equal(s2.nextState.hairColor, 'hc7');
  assert.equal(s2.nextState.outfit, 'of18');
  assert.equal(s2.nextState.background, 'bg51');

  const s3 = applyViewerDistanceModeCore(s2.nextState, 'pov');
  assert.equal(s3.nextState.viewerDistance, 'pov');
  assert.equal(s3.nextState.candidGaze, false);
  assert.equal(s3.nextState.gaze, 'gz1');
  assert.ok(s3.nextState.composition.includes('cp13'));
  assert.equal(s3.nextState.hairColor, 'hc7');
  assert.equal(s3.nextState.outfit, 'of18');
  assert.equal(s3.nextState.background, 'bg51');

  const s4 = applyViewerDistanceModeCore(s3.nextState, 'story');
  assert.equal(s4.nextState.candidGaze, true);
  assert.equal(s4.nextState.gaze, 'gz4');
  assert.equal(s4.nextState.negativeSpace, 'golden_offcenter');
  assert.ok(!s4.nextState.composition.includes('cp13'));

  // Manual (non-provisional) expression & pose are preserved unless conflicting with gz1
  const manual = createBlankAppState();
  manual.expression = 'ex5';
  manual.pose = ['ps45'];
  const manualPov = applyViewerDistanceModeCore(manual, 'pov');
  assert.equal(manualPov.nextState.expression, 'ex5');
  assert.deepEqual(manualPov.nextState.pose, ['ps45']);

  // Conflicting pose with gz1 is removed and replaced with provisional suggestion
  const conflictPose = createBlankAppState();
  conflictPose.pose = ['ps14'];
  const resolved = applyViewerDistanceModeCore(conflictPose, 'talk');
  assert.deepEqual(resolved.removedConflictPoses, ['ps14']);
  assert.ok(!resolved.nextState.pose.includes('ps14'));
  assert.deepEqual(resolved.nextState.pose, ['ps11']);

  // Style DNA composition lock is respected
  const locked = createBlankAppState();
  locked.composition = ['cp1'];
  locked.negativeSpace = 'top_space';
  locked.styleDna = { enabled: true, parsed: { composition: { angle: 'low' } }, locks: { composition: true } };
  const dnaRes = applyViewerDistanceModeCore(locked, 'pov');
  assert.equal(dnaRes.dnaCompLocked, true);
  assert.deepEqual(dnaRes.nextState.composition, ['cp1']);
  assert.equal(dnaRes.nextState.negativeSpace, 'top_space');

  // Clear mode preserves selections
  const cleared = applyViewerDistanceModeCore(s3.nextState, '');
  assert.equal(cleared.nextState.viewerDistance, '');
  assert.equal(cleared.nextState.gaze, 'gz1');
});

test('viewerDistance: shouldDetachViewerDistance and buildViewerDistanceGuideMessage behave accurately', () => {
  assert.equal(shouldDetachViewerDistance({ viewerDistance: 'story', candidGaze: true, gaze: 'gz4' }), false);
  assert.equal(shouldDetachViewerDistance({ viewerDistance: 'story', candidGaze: false, gaze: 'gz4' }), true);
  assert.equal(shouldDetachViewerDistance({ viewerDistance: 'story', candidGaze: true, gaze: 'gz1' }), true);
  assert.equal(shouldDetachViewerDistance({ viewerDistance: 'talk', candidGaze: false, gaze: 'gz1', composition: ['cp3'] }), false);
  assert.equal(shouldDetachViewerDistance({ viewerDistance: 'talk', candidGaze: true, gaze: 'gz1', composition: ['cp3'] }), true);
  assert.equal(shouldDetachViewerDistance({ viewerDistance: 'pov', candidGaze: false, gaze: 'gz4', composition: ['cp13'] }), true);
  assert.equal(shouldDetachViewerDistance({ viewerDistance: 'pov', candidGaze: false, gaze: 'gz1', composition: ['cp16'] }), true);

  for (const mode of VIEWER_DISTANCE_MODES) {
    const msg = buildViewerDistanceGuideMessage(mode.id);
    assert.ok(msg && GUIDE_MOOD_LABELS[msg.mood] && msg.label === '距離感モード' && msg.text.length > 0);
  }
  const offMsg = buildViewerDistanceGuideMessage('');
  assert.ok(offMsg && offMsg.mood === 'neutral');
  assert.equal(buildViewerDistanceGuideMessage('invalid_mode'), null);
});

test('compatibility, searchHelper, and romantic expression sets work for ver2.61 items', () => {
  for (const busyPose of ['ps55', 'ps56', 'ps57', 'ps58', 'ps59']) {
    assert.ok(getConflictReasonForState({ pose: [busyPose] }, 'heldItem', 'hi1'), `expected conflict for ${busyPose}`);
  }
  const catToStateKey = { expression: 'expression', pose: 'pose', background: 'background' };
  const romSearch = searchCatalogItems('ロマンティック デート', { categories: DEFAULT_CONFIG.categories, catToStateKey });
  assert.ok(romSearch.matches.length >= 5);
  assert.ok(romSearch.matches.some(m => m.item.id === 'bg51' || m.item.id === 'bg55' || m.item.id === 'ps55'));

  assert.equal(EXPRESSION_SHEET_SETS.romantic6.ids.length, 6);
  assert.equal(BATCH_EXPR_SETS.romantic4.ids.length, 4);
});

// --- ver2.62 duoScene, reverseImport solo skip, and guideCompanion Duo tests ---
test('reverseImport: skips bare solo token cleanly when parsing 1girl, solo', () => {
  const res = parseReversePrompt('1girl, solo, silver hair', {
    categories: DEFAULT_CONFIG.categories,
    catToStateKey: { gender: 'gender', hairColor: 'hairColor' },
    extendedMode: false
  });
  assert.equal(res.radioUpdates.gender, 'gd1');
  assert.equal(res.radioUpdates.hairColor, 'hc1');
  assert.deepEqual(res.unmatched, []);
});

test('duoScene: normalization, swap preserving live slot A, contrasting partner, color bleed, count tags, NAI V4 split, and chat instructions', () => {
  assert.equal(createDefaultDuoState().enabled, false);
  const norm = normalizeDuoState({ enabled: true, layout: 'invalid', interaction: 'invalid' });
  assert.equal(norm.layout, DUO_LAYOUTS[0].id);
  assert.equal(norm.interaction, 'duo_eye_contact');

  const st = createBlankAppState();
  st.gender = 'gd1';
  st.hairColor = 'hc1';
  st.outfitColor = 'oc_white';
  st.outfit = 'of1';
  st.duo.enabled = true;
  st.duo.slotB = {
    source: 'template',
    recordId: DUO_PARTNER_TEMPLATES[1].id,
    name: DUO_PARTNER_TEMPLATES[1].label,
    snapshot: DUO_PARTNER_TEMPLATES[1].snapshot,
    expressionOverride: '',
    poseNote: ''
  };

  assert.equal(isEmptyCharacterData(extractCharacterSnapshot(st)), false);
  assert.equal(isEmptyCharacterData({}), true);

  const swapped = swapDuoSlotsCore(st);
  assert.equal(resolveDuoCharacter(swapped, 'A').data.hairColor, 'hc2');
  assert.equal(resolveDuoCharacter(swapped, 'B').data.hairColor, 'hc1');
  assert.equal(swapped.duo.slotB.source, 'custom');

  // Contrasting partner avoids hairColor & outfitColor
  const partner = pickContrastingPartnerCore({ gender: 'gd1', hairColor: 'hc1', outfitColor: 'oc_white', eyeColor: ['ec1'] }, DEFAULT_CONFIG);
  assert.notEqual(partner.hairColor, 'hc1');
  assert.notEqual(partner.outfitColor, 'oc_white');

  // Color bleed detection
  assert.equal(detectDuoColorBleedRisk({ hairColor: 'hc1', outfitColor: 'oc_red' }, { hairColor: 'hc1', outfitColor: 'oc_navy' }).hasRisk, true);
  assert.equal(detectDuoColorBleedRisk({ hairColor: 'hc1', outfitColor: 'oc_red' }, { hairColor: 'hc3', outfitColor: 'oc_navy' }).hasRisk, false);

  // Negative solo token stripping
  assert.equal(stripSoloNegativeTokens('multiple people, 2girls, blurry, 2boys, bad hands'), 'blurry, bad hands');

  // Count tag synthesis
  assert.equal(synthesizeDuoCountTag({ gender: 'gd1' }, { gender: 'gd1' }, 'sdxl_nai'), '2girls');
  assert.equal(synthesizeDuoCountTag({ gender: 'gd2' }, { gender: 'gd2' }, 'sdxl_nai'), '2boys');
  assert.equal(synthesizeDuoCountTag({ gender: 'gd1' }, { gender: 'gd2' }, 'sdxl_nai'), '1girl, 1boy');
  assert.equal(synthesizeDuoCountTag({ gender: 'gd1' }, { gender: 'gd2' }, 'gemini_flux'), 'a woman and a man');

  // NAI V4 split copy
  const blocks = buildPromptBlocksCore({ ...st, modelDialect: 'sdxl_nai' }, DEFAULT_CONFIG);
  const nai = buildDuoNaiV4PartsCore(st, DEFAULT_CONFIG, blocks, 'multiple people, blurry');
  assert.ok(nai.char1Prompt.includes('silver hair'));
  assert.ok(nai.char2Prompt.includes('blonde hair'));
  assert.ok(!nai.negativePrompt.includes('multiple people'));
  assert.ok(nai.char1Pos.includes('left'));
  assert.ok(nai.char2Pos.includes('right'));

  // Chat instruction (with 2 reference images)
  const chatRef = buildDuoChatInstructionCore(st, DEFAULT_CONFIG, 'test prompt', { refImages: true });
  assert.ok(chatRef.includes('添付1枚目'));
  assert.ok(chatRef.includes('添付2枚目'));
  assert.ok(chatRef.includes('test prompt'));

  // Guide companion helpers
  assert.ok(buildDuoModeGuideMessage(true).mood === 'excited');
  assert.ok(buildDuoModeGuideMessage(false).mood === 'neutral');
  assert.ok(buildDuoInteractionGuideMessage(DUO_INTERACTIONS[0]).label === '2人関係');
  assert.equal(buildDuoInteractionGuideMessage(null), null);
});
