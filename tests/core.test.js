import test from 'node:test';
import assert from 'node:assert/strict';
import {
  APP_VERSION,
  STORAGE_KEY,
  RECORDS_STORAGE_KEY,
  DRAFT_STORAGE_KEY,
  DEFAULT_CONFIG
} from '../src/data/defaultConfig.js';
import { STYLE_DNA_LIBRARY_KEY, STYLE_DNA_SAMPLE_JSON } from '../src/modules/styleDna.js';
import { computeNegativePackToggle } from '../src/modules/negativePacks.js';
import { getActiveConflictsForState } from '../src/modules/compatibility.js';
import {
  ATMOSPHERE_FILTERS,
  COMPACT_TAG_OVERRIDES,
  applyWeightFormat,
  getOutfitPartsArrayCore,
  getEffectiveNegativeTextCore,
  buildPromptBlocksCore,
  formatPromptBlocksCore,
  buildJapaneseRecipeCore,
  buildPatchPromptDataCore,
  evaluatePromptLintCore
} from '../src/modules/promptBuilder.js';
import {
  RECORDS_BACKUP_KEY,
  RECORDS_VER_KEY,
  CHAR_STATE_KEYS,
  ACTION_STATE_KEYS,
  LEGACY_POSE_MAP,
  createBlankAppState,
  mergeWithDefaultConfig,
  sanitizeSvgMarkup,
  sanitizeImportedConfig,
  extractRecordsArrayFromImport,
  resetStateKeys,
  buildPresetAppState,
  migrateLegacyHairState,
  loadConfigFromStorage,
  saveConfigToStorage,
  loadRecordsFromStorage,
  saveRecordsToStorage,
  saveDraftToStorage,
  loadDraftFromStorage,
  loadStyleDnaLibraryFromStorage,
  saveStyleDnaLibraryToStorage,
  buildAutoRecordTitleCore
} from '../src/modules/storage.js';
import {
  HANDS_FREE_PROPS,
  pickCompatibleHeldItemForState,
  runLockedCompatibleGachaCore
} from '../src/modules/gacha.js';

function createMockStorage() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => { map.set(k, String(v)); },
    removeItem: (k) => { map.delete(k); },
    clear: () => { map.clear(); }
  };
}

function createSeededRng(seed = 123456789) {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(1664525, s) + 1013904223) >>> 0;
    return s / 0x100000000;
  };
}

function joinedText(blocks) {
  return blocks.map(b => b.text).join(', ');
}

// --- promptBuilder.js ---
test('promptBuilder: applyWeightFormat across sdxl_nai and gemini_flux', () => {
  assert.equal(applyWeightFormat('silver hair', 1, 'sdxl_nai'), 'silver hair');
  assert.equal(applyWeightFormat('silver hair', 1.2, 'sdxl_nai'), '(silver hair:1.2)');
  assert.equal(applyWeightFormat('silver hair', 1.35, 'sdxl_nai'), '(silver hair:1.35)');
  assert.equal(applyWeightFormat('silver hair', 0.85, 'sdxl_nai'), '(silver hair:0.85)');

  assert.equal(applyWeightFormat('silver hair', 1, 'gemini_flux'), 'silver hair');
  assert.equal(applyWeightFormat('silver hair', 1.2, 'gemini_flux'), 'prominently featuring silver hair');
  assert.equal(applyWeightFormat('silver hair', 1.35, 'gemini_flux'), 'strongly emphasized silver hair');
  assert.equal(applyWeightFormat('silver hair', 0.85, 'gemini_flux'), 'subtle hint of silver hair');
  assert.equal(applyWeightFormat('', 1.2, 'sdxl_nai'), '');
});

test('promptBuilder: getOutfitPartsArrayCore combines outfitColor with natural wearing grammar and SDXL fallback', () => {
  const s1 = createBlankAppState();
  s1.outfitColor = 'oc_red';
  s1.outfit = 'of1';
  const combo = getOutfitPartsArrayCore(s1, DEFAULT_CONFIG);
  assert.equal(combo.length, 1);
  assert.ok(combo[0].startsWith('wearing red '), `expected "wearing red ...", got "${combo[0]}"`);
  assert.ok(!combo[0].includes('red wearing'));

  const s1Sdxl = createBlankAppState();
  s1Sdxl.modelDialect = 'sdxl_nai';
  s1Sdxl.outfitColor = 'oc_red';
  s1Sdxl.outfit = 'of1';
  const sdxlCombo = getOutfitPartsArrayCore(s1Sdxl, DEFAULT_CONFIG);
  assert.equal(sdxlCombo.length, 1);
  assert.ok(sdxlCombo[0].startsWith('red '), `expected "red ...", got "${sdxlCombo[0]}"`);
  assert.ok(!sdxlCombo[0].includes('wearing'));

  const s2 = createBlankAppState();
  s2.outfitColor = 'oc_red';
  assert.deepEqual(getOutfitPartsArrayCore(s2, DEFAULT_CONFIG), ['red attire']);

  const s2Sdxl = createBlankAppState();
  s2Sdxl.modelDialect = 'sdxl_nai';
  s2Sdxl.outfitColor = 'oc_red';
  assert.deepEqual(getOutfitPartsArrayCore(s2Sdxl, DEFAULT_CONFIG), ['red clothes']);
});

test('promptBuilder: buildPromptBlocksCore handles all 4 AI dialects and negative caps', () => {
  // gemini_flux: Avoid: + natural tags
  const gm = createBlankAppState();
  gm.modelDialect = 'gemini_flux';
  gm.style = 'st2';
  gm.includeNegative = true;
  gm.negativeText = 'bad hands, blurry';
  gm.customPrefix = 'PREFIX_TOKEN';
  gm.customSuffix = 'SUFFIX_TOKEN';
  const gmBlocks = buildPromptBlocksCore(gm, DEFAULT_CONFIG);
  const gmText = joinedText(gmBlocks);
  assert.equal(gmBlocks[0].label, '先頭追記');
  assert.equal(gmBlocks[gmBlocks.length - 1].label, '末尾追記');
  assert.ok(gmText.includes('Avoid: bad hands, blurry.'));

  // sdxl_nai: tagSdxl + baseQuality
  const sd = createBlankAppState();
  sd.modelDialect = 'sdxl_nai';
  sd.style = 'st2';
  sd.baseQuality = true;
  const sdText = joinedText(buildPromptBlocksCore(sd, DEFAULT_CONFIG));
  assert.ok(sdText.includes(DEFAULT_CONFIG.baseQuality));
  assert.ok(sdText.includes('light novel illustration, cel shading with soft gradients'));

  // midjourney: 5 token cap without pack, 10 token cap with pack, plus --ar
  const mjBase = createBlankAppState();
  mjBase.modelDialect = 'midjourney';
  mjBase.includeNegative = true;
  mjBase.negativeText = 't1, t2, t3, t4, t5, t6, t7, t8, t9, t10, t11';
  mjBase.aspectRatio = 'ar_landscape';
  const mj5Blocks = buildPromptBlocksCore(mjBase, DEFAULT_CONFIG);
  const mj5Neg = mj5Blocks.find(b => b.label === '抑制(--no)').text.replace('--no ', '').split(',').map(s => s.trim());
  assert.equal(mj5Neg.length, 5);
  assert.ok(mj5Blocks.some(b => b.text === '--ar 16:9'));

  const mjPack = createBlankAppState();
  mjPack.modelDialect = 'midjourney';
  mjPack.includeNegative = true;
  mjPack.negativeText = computeNegativePackToggle('t1, t2, t3, t4, t5, t6', 'np_hands').nextText;
  const mj10Neg = buildPromptBlocksCore(mjPack, DEFAULT_CONFIG)
    .find(b => b.label === '抑制(--no)').text.replace('--no ', '').split(',').map(s => s.trim());
  assert.equal(mj10Neg.length, 10);

  // emitAspectRatio: false suppresses aspect ratio block
  mjBase.emitAspectRatio = false;
  assert.ok(!buildPromptBlocksCore(mjBase, DEFAULT_CONFIG).some(b => b.text === '--ar 16:9'));

  // gpt_image: Constraints:
  const gpt = createBlankAppState();
  gpt.modelDialect = 'gpt_image';
  gpt.includeNegative = true;
  gpt.negativeText = 'bad hands, blurry';
  assert.ok(joinedText(buildPromptBlocksCore(gpt, DEFAULT_CONFIG)).includes('Constraints: Do not add bad hands, blurry.'));
});

test('promptBuilder: Step 1 only, whiteBg/atmosphere, subtractionMode, and Style DNA locks', () => {
  // Step 1 only default vs selected outfit
  const st1 = createBlankAppState();
  st1.extractSteps = { 1: true, 2: false, 3: false };
  st1.sheetMode = 'sm2';
  const st1DefBlocks = buildPromptBlocksCore(st1, DEFAULT_CONFIG);
  assert.ok(st1DefBlocks.some(b => b.label === '① 標準衣装・姿勢'));
  assert.ok(st1DefBlocks.some(b => b.label === '① 白背景'));

  st1.step1OutfitMode = 'selected';
  st1.outfitColor = 'oc_red';
  st1.outfit = 'of1';
  const st1SelBlocks = buildPromptBlocksCore(st1, DEFAULT_CONFIG);
  assert.ok(st1SelBlocks.some(b => b.label === '① 基本衣装・姿勢' && b.text.includes('red ')));

  // Scene + atmosphere vs whiteBg
  const scene = createBlankAppState();
  scene.whiteBg = false;
  scene.background = 'bg39';
  scene.atmosphereFilter = 'autumn_dusk';
  const sceneText = joinedText(buildPromptBlocksCore(scene, DEFAULT_CONFIG));
  assert.ok(sceneText.includes(ATMOSPHERE_FILTERS.autumn_dusk.natural));

  scene.whiteBg = true;
  const whiteText = joinedText(buildPromptBlocksCore(scene, DEFAULT_CONFIG));
  assert.ok(!whiteText.includes(ATMOSPHERE_FILTERS.autumn_dusk.natural));
  assert.ok(whiteText.includes('pure white studio backdrop'));

  // subtractionMode drops ef1/ef2 and adds calm surface phrasing
  const sub = createBlankAppState();
  sub.subtractionMode = true;
  sub.effect = ['ef1', 'ef2', 'ef5'];
  sub.includeNegative = true;
  sub.negativeText = 'blurry';
  const subText = joinedText(buildPromptBlocksCore(sub, DEFAULT_CONFIG));
  assert.ok(subText.includes('smooth fabric, calm simple background'));
  assert.ok(!subText.includes('floating glowing spirit particles'));
  assert.ok(subText.includes('intricate patterns'));

  sub.promptDensity = 'detailed';
  const subDetText = joinedText(buildPromptBlocksCore(sub, DEFAULT_CONFIG));
  assert.ok(subDetText.includes('minimalist smooth fabric'));

  // Style DNA lock overrides style & color & avoid
  const dna = createBlankAppState();
  dna.style = 'st1';
  dna.styleDna = {
    enabled: true,
    name: 'Test DNA',
    rawJson: '',
    parsed: STYLE_DNA_SAMPLE_JSON,
    density: 'standard',
    locks: { style: true, color: true, lighting: true, composition: true, avoid: true }
  };
  const dnaBlocks = buildPromptBlocksCore(dna, DEFAULT_CONFIG);
  assert.ok(dnaBlocks.some(b => b.label === 'スタイルDNA(NG)'));
  assert.ok(dnaBlocks.some(b => b.label === '比率(JSON)'));
});

test('promptBuilder: buildJapaneseRecipeCore, buildPatchPromptDataCore, and evaluatePromptLintCore', () => {
  const blank = createBlankAppState();
  assert.ok(buildJapaneseRecipeCore(blank, DEFAULT_CONFIG).startsWith('項目を選択すると'));

  const st1 = createBlankAppState();
  st1.extractSteps = { 1: true, 2: false, 3: false };
  st1.sheetMode = 'sm1';
  const st1Recipe = buildJapaneseRecipeCore(st1, DEFAULT_CONFIG);
  assert.ok(st1Recipe.includes('【基本衣装】シンプル固定服'));
  assert.ok(st1Recipe.includes('【背景】白背景'));

  const full = createBlankAppState();
  full.style = 'st2';
  full.hairColor = 'hc1';
  full.outfit = 'of1';
  full.atmosphereFilter = 'spring_morning';
  full.styleDna = {
    enabled: true,
    name: 'MyDNA',
    rawJson: '',
    parsed: STYLE_DNA_SAMPLE_JSON,
    density: 'standard',
    locks: { style: true, color: false, lighting: false, composition: false, avoid: false }
  };
  const fullRecipe = buildJapaneseRecipeCore(full, DEFAULT_CONFIG);
  assert.ok(fullRecipe.includes('【スタイルJSON固定】MyDNA'));
  assert.ok(fullRecipe.includes('春・朝'));

  // Patch prompt
  assert.equal(buildPatchPromptDataCore(full, DEFAULT_CONFIG, [], ''), null);
  const patch = buildPatchPromptDataCore(full, DEFAULT_CONFIG, ['hair', 'outfit'], '少し明るく');
  assert.ok(patch.preserveText.includes('face and eyes'));
  assert.ok(!patch.preserveText.includes('hairstyle and hair color'));
  assert.ok(patch.changeText.includes('silver hair'));
  assert.ok(patch.changeText.includes('additional adjustment: 少し明るく'));

  // Lint evaluation
  const okLint = evaluatePromptLintCore(createBlankAppState(), DEFAULT_CONFIG, 'clean anime illustration', 3);
  assert.equal(okLint.status, 'ok');
  assert.equal(okLint.showSlimBtn, false);
  assert.equal(okLint.showFixBtn, false);
  assert.ok(okLint.budget.summaryText.includes('絵柄'));

  const warnLint = evaluatePromptLintCore(createBlankAppState(), DEFAULT_CONFIG, 'masterpiece illustration', 95);
  assert.equal(warnLint.status, 'warning');
  assert.equal(warnLint.showSlimBtn, true);
  assert.equal(warnLint.budget.qualityClean, false);

  const pxState = createBlankAppState();
  pxState.style = 'st20';
  pxState.linework = 'lw5';
  const pxLint = evaluatePromptLintCore(pxState, DEFAULT_CONFIG, 'pixel art', 2);
  assert.equal(pxLint.status, 'warning');
  assert.ok(pxLint.warnings.some(w => w.includes('ドット絵') || w.includes('ピクセル')));

  const conflictState = createBlankAppState();
  conflictState.pose = ['ps1'];
  conflictState.heldItem = ['hi1'];
  const conflictLint = evaluatePromptLintCore(conflictState, DEFAULT_CONFIG, 'sword', 1);
  assert.equal(conflictLint.status, 'conflict');
  assert.equal(conflictLint.showFixBtn, true);

  const multiLight = createBlankAppState();
  multiLight.lighting = ['lt1', 'lt2', 'lt3'];
  const mlLint = evaluatePromptLintCore(multiLight, DEFAULT_CONFIG, 'lit', 1);
  assert.ok(mlLint.warnings.some(w => w.includes('光源が3つ以上')));
});

// --- storage.js ---
test('storage: createBlankAppState returns independent copies', () => {
  const a = createBlankAppState();
  const b = createBlankAppState();
  a.pose.push('ps1');
  a.gachaLocks.style = true;
  assert.deepEqual(b.pose, []);
  assert.equal(b.gachaLocks.style, false);
});

test('storage: mergeWithDefaultConfig preserves edits, backfills fields, honors deletedDefaultIds, and strips masterpiece', () => {
  const legacy = {
    version: 'ver2.50',
    baseQuality: 'masterpiece, best quality',
    defaultNegative: 'lowres, worst quality',
    deletedDefaultIds: ['bg50'],
    categories: {
      lens: {
        name: 'レンズ',
        multi: false,
        items: [{ id: 'ln1', label: 'カスタム広角', tag: 'custom wide' }]
      },
      background: {
        name: '背景',
        multi: false,
        items: []
      }
    },
    presets: []
  };
  const merged = mergeWithDefaultConfig(legacy);
  assert.equal(merged.version, APP_VERSION);
  assert.equal(merged.baseQuality, DEFAULT_CONFIG.baseQuality);
  assert.ok(merged.defaultNegative.includes('plastic skin'));
  const ln1 = merged.categories.lens.items.find(i => i.id === 'ln1');
  assert.equal(ln1.label, 'カスタム広角');
  assert.ok(ln1.desc && ln1.desc.length > 0);
  assert.ok(merged.categories.lens.items.some(i => i.id === 'ln12'));
  assert.ok(!merged.categories.background.items.some(i => i.id === 'bg50'));
  assert.ok(merged.categories.background.items.some(i => i.id === 'bg39'));
  assert.ok(merged.presets.length >= DEFAULT_CONFIG.presets.length);
});

test('storage: sanitizeImportedConfig removes unsafe colors and SVG scripts while keeping valid values', () => {
  const dirty = {
    categories: {
      test: {
        items: [
          {
            id: 'x1',
            swatch: 'url(javascript:alert(1))',
            swatches: ['#112233', 'expression(alert(1))', 'linear-gradient(135deg,#fff,#000)'],
            svg: '<svg onload="alert(1)"><path/></svg>'
          },
          {
            id: 'x2',
            swatch: '#DC2626',
            svg: '<svg viewBox="0 0 20 20"><circle cx="10" cy="10" r="5"/></svg>'
          }
        ]
      }
    }
  };
  const clean = sanitizeImportedConfig(dirty);
  assert.equal(clean.categories.test.items[0].swatch, undefined);
  assert.deepEqual(clean.categories.test.items[0].swatches, ['#112233', 'linear-gradient(135deg,#fff,#000)']);
  assert.equal(clean.categories.test.items[0].svg, undefined);
  assert.equal(clean.categories.test.items[1].swatch, '#DC2626');
  assert.ok(clean.categories.test.items[1].svg.startsWith('<svg'));
});

test('storage: migrateLegacyHairState upgrades hairStyle, age bodyType, ey13, and ef8', () => {
  const migrated = migrateLegacyHairState({
    hairStyle: ['hs1', 'hs10', 'hs3'],
    bodyType: 'bt6',
    eyes: ['ey13'],
    effect: ['ef8']
  });
  assert.equal(migrated.hairLength, 'hl14');
  assert.equal(migrated.hairBangs, 'hb1');
  assert.deepEqual(migrated.hairArrange, ['ha1']);
  assert.deepEqual(migrated.hairTexture, ['ht1']);
  assert.equal(migrated.ageGroup, 'ag1');
  assert.equal(migrated.bodyType, '');
  assert.deepEqual(migrated.eyes, []);
  assert.equal(migrated.eyelashShape, 'els1');
  assert.deepEqual(migrated.effect, []);
  assert.deepEqual(migrated.heldItem, ['hi11']);
});

test('storage: mock storage round-trips config, records migration backup, drafts, DNA library cap, and auto title', () => {
  const storage = createMockStorage();

  // Config auto-upgrade & backup
  const oldCfg = { version: 'ver2.40', categories: {}, presets: [] };
  storage.setItem(STORAGE_KEY, JSON.stringify(oldCfg));
  const loadedCfg = loadConfigFromStorage(storage);
  assert.equal(loadedCfg.version, APP_VERSION);
  assert.equal(storage.getItem(`${STORAGE_KEY}_backup_prev`), JSON.stringify(oldCfg));
  assert.equal(saveConfigToStorage(loadedCfg, storage), true);

  // Records auto-migration & backup
  const oldRecords = [{ id: 'r1', name: 'Old', state: { bodyType: 'bt6', hairStyle: ['hs10'] } }];
  storage.setItem(RECORDS_STORAGE_KEY, JSON.stringify(oldRecords));
  storage.setItem(RECORDS_VER_KEY, 'ver2.40');
  const { records, migratedCount } = loadRecordsFromStorage(storage);
  assert.equal(migratedCount, 1);
  assert.equal(records[0].state.ageGroup, 'ag1');
  assert.equal(records[0].state.hairBangs, 'hb1');
  assert.equal(storage.getItem(RECORDS_BACKUP_KEY), JSON.stringify(oldRecords));
  assert.equal(saveRecordsToStorage(records, storage), true);
  assert.equal(storage.getItem(RECORDS_VER_KEY), APP_VERSION);

  // Draft round-trip
  const draftState = createBlankAppState();
  draftState.hairColor = 'hc8';
  draftState.outfitColor = 'oc_red';
  assert.equal(saveDraftToStorage(draftState, storage), true);
  assert.ok(storage.getItem(DRAFT_STORAGE_KEY));
  const restored = loadDraftFromStorage(createBlankAppState(), storage);
  assert.equal(restored.hairColor, 'hc8');
  assert.equal(restored.outfitColor, 'oc_red');

  // DNA library cap at 20
  const many = Array.from({ length: 25 }, (_, i) => ({ id: `d${i}` }));
  assert.equal(saveStyleDnaLibraryToStorage(many, storage), true);
  const dnaLib = loadStyleDnaLibraryFromStorage(storage);
  assert.equal(dnaLib.length, 20);
  assert.ok(storage.getItem(STYLE_DNA_LIBRARY_KEY));

  // Auto record title
  const titled = createBlankAppState();
  titled.step = 2;
  titled.hairColor = 'hc1';
  titled.hairLength = 'hl14';
  titled.gender = 'gd1';
  titled.outfit = 'of1';
  const title = buildAutoRecordTitleCore(titled, DEFAULT_CONFIG);
  assert.ok(title.includes('銀髪'));
  assert.ok(title.includes('(Step2)'));
});

// --- gacha.js ---
test('gacha: pickCompatibleHeldItemForState respects sword/busy-hand pose rules', () => {
  const state = createBlankAppState();
  assert.deepEqual(pickCompatibleHeldItemForState(state, DEFAULT_CONFIG, 'ps6'), ['hi1']);
  assert.deepEqual(pickCompatibleHeldItemForState(state, DEFAULT_CONFIG, 'ps7'), ['hi2']);

  const rng = createSeededRng(42);
  for (let i = 0; i < 40; i++) {
    for (const busyPose of ['ps1', 'ps35', 'ps48', 'ps50']) {
      const picked = pickCompatibleHeldItemForState(state, DEFAULT_CONFIG, busyPose, { rng });
      for (const id of picked) {
        assert.ok(HANDS_FREE_PROPS.includes(id), `busy pose ${busyPose} got handheld item ${id}`);
      }
    }
  }
});

test('gacha: runLockedCompatibleGachaCore respects locks, Style DNA, safety filters, and yields zero conflicts', () => {
  // All 8 locks ON -> no changes
  const locked = createBlankAppState();
  locked.style = 'st2';
  locked.composition = ['cp2'];
  locked.gachaLocks = {
    style: true, body: true, hairColor: true, hairStyle: true,
    eyes: true, outfit: true, action: true, scene: true
  };
  const lockRes = runLockedCompatibleGachaCore(locked, DEFAULT_CONFIG, { rng: createSeededRng(1) });
  assert.equal(lockRes.allLocked, true);
  assert.deepEqual(lockRes.changedLabels, []);

  // Style DNA lock preserves style & color
  const dnaState = createBlankAppState();
  dnaState.style = 'st1';
  dnaState.outfitColor = 'oc_red';
  dnaState.colorPalette = 'cpal1';
  dnaState.styleDna = {
    enabled: true,
    name: 'Locked',
    rawJson: '',
    parsed: STYLE_DNA_SAMPLE_JSON,
    density: 'standard',
    locks: { style: true, color: true, lighting: true, composition: true, avoid: true }
  };
  const dnaRes = runLockedCompatibleGachaCore(dnaState, DEFAULT_CONFIG, { rng: createSeededRng(7) });
  assert.equal(dnaRes.nextState.style, 'st1');
  assert.equal(dnaRes.nextState.outfitColor, 'oc_red');
  assert.equal(dnaRes.nextState.colorPalette, 'cpal1');

  // 30-iteration fuzz test (standard mode + extended mode)
  const rng = createSeededRng(20261230);
  const extOnlyIds = new Set();
  for (const cat of Object.values(DEFAULT_CONFIG.categories)) {
    for (const item of cat.items || []) {
      if (item.extendedOnly) extOnlyIds.add(item.id);
    }
  }

  for (let i = 0; i < 30; i++) {
    const stdBase = createBlankAppState();
    stdBase.extendedMode = false;
    const { nextState: s } = runLockedCompatibleGachaCore(stdBase, DEFAULT_CONFIG, { rng });
    assert.deepEqual(getActiveConflictsForState(s), [], `conflict found on std run ${i}`);
    for (const v of Object.values(s)) {
      const ids = Array.isArray(v) ? v : (typeof v === 'string' ? [v] : []);
      for (const id of ids) {
        assert.ok(!extOnlyIds.has(id), `extendedOnly item ${id} leaked in standard mode`);
      }
    }

    const extBase = createBlankAppState();
    extBase.extendedMode = true;
    const { nextState: e } = runLockedCompatibleGachaCore(extBase, DEFAULT_CONFIG, { rng });
    assert.deepEqual(getActiveConflictsForState(e), [], `conflict found on ext run ${i}`);
    assert.ok(!['ag1', 'ag2'].includes(e.ageGroup), `minor ageGroup ${e.ageGroup} selected in extendedMode`);
  }
});

// --- ver2.58 regression tests ---
test('storage: extractRecordsArrayFromImport accepts array and share-backup wrapper object', () => {
  const sample = [{ id: 'r1', name: 'A' }];
  assert.deepEqual(extractRecordsArrayFromImport(sample), sample);
  assert.deepEqual(
    extractRecordsArrayFromImport({ version: APP_VERSION, count: 1, records: sample }),
    sample
  );
  assert.equal(extractRecordsArrayFromImport({ version: APP_VERSION }), null);
  assert.equal(extractRecordsArrayFromImport('invalid'), null);
  assert.equal(extractRecordsArrayFromImport(null), null);
});

test('storage: resetStateKeys clears all char/action fields and associated tagWeights/provisionals', () => {
  const st = createBlankAppState();
  st.hairColorPattern = 'hcp1';
  st.hairSheen = 'hs_s1';
  st.hairSide = 'left';
  st.ageGroup = 'ag4';
  st.skinTone = 'sk1';
  st.skinTexture = 'stx1';
  st.skinBlush = 'sb_b1';
  st.bodyParts = ['bp1'];
  st.bodySide = 'right';
  st.facialHair = 'fh1';
  st.outfitColor = 'oc_red';
  st.outfitColorPattern = 'ocp1';
  st.background = 'bg1';
  st.tagWeights = { 'hairColor:hc1': 1.2, 'outfitColor:oc_red': 1.35, 'background:bg1': 1.2 };
  st.provisionalKeys = { ageGroup: true, background: true };

  resetStateKeys(st, CHAR_STATE_KEYS);
  for (const key of ['hairColorPattern', 'hairSheen', 'hairSide', 'ageGroup', 'skinTone', 'skinTexture', 'skinBlush', 'bodySide', 'facialHair']) {
    assert.equal(st[key], '', `${key} should be reset`);
  }
  assert.deepEqual(st.bodyParts, []);
  assert.equal(st.tagWeights['hairColor:hc1'], undefined);
  assert.equal(st.tagWeights['outfitColor:oc_red'], 1.35);
  assert.equal(st.provisionalKeys.ageGroup, undefined);
  assert.equal(st.provisionalKeys.background, true);

  resetStateKeys(st, ACTION_STATE_KEYS);
  assert.equal(st.outfitColor, '');
  assert.equal(st.outfitColorPattern, '');
  assert.equal(st.tagWeights['outfitColor:oc_red'], undefined);
  assert.equal(st.background, 'bg1');
  assert.equal(st.tagWeights['background:bg1'], 1.2);
});

test('storage: buildPresetAppState clears stale fields while preserving dialect preferences', () => {
  const prev = createBlankAppState();
  prev.modelDialect = 'midjourney';
  prev.eyebrowShape = 'eb1';
  prev.mouthMakeup = ['mmk1'];
  prev.eyePupil = ['ep1'];
  prev.atmosphereFilter = 'autumn_dusk';
  prev.tagWeights = { 'style:st1': 1.35 };
  prev.customPrefix = 'OLD_PREFIX';
  prev.customSuffix = 'OLD_SUFFIX';
  prev.styleDna = {
    enabled: true,
    name: 'OldDNA',
    rawJson: '{}',
    parsed: STYLE_DNA_SAMPLE_JSON,
    density: 'standard',
    locks: { style: true, color: true, lighting: true, composition: false, avoid: true }
  };

  const next = buildPresetAppState(prev, DEFAULT_CONFIG.presets[0], DEFAULT_CONFIG.defaultNegative);
  assert.equal(next.modelDialect, 'midjourney');
  assert.equal(next.eyebrowShape, '');
  assert.deepEqual(next.mouthMakeup, []);
  assert.deepEqual(next.eyePupil, []);
  assert.equal(next.atmosphereFilter, '');
  assert.deepEqual(next.tagWeights, {});
  assert.equal(next.customPrefix, '');
  assert.equal(next.customSuffix, '');
  assert.equal(next.styleDna.enabled, false);
  assert.equal(next.style, 'st2');
});

test('promptBuilder: formatPromptBlocksCore formats all 4 AI dialects natively', () => {
  const mjText = formatPromptBlocksCore([
    { role: 'style', label: '①', text: 'anime illustration' },
    { role: 'negative', label: '抑制(--no)', text: '--no bad hands, blurry' },
    { role: 'aspect', label: '比率(--ar)', text: '--ar 9:16' },
    { role: 'suffix', label: '末尾追記', text: '--stylize 250' }
  ], 'midjourney');
  assert.equal(mjText, 'anime illustration --no bad hands, blurry --ar 9:16 --stylize 250');

  const geminiText = formatPromptBlocksCore([
    { role: 'subject', label: '①', text: 'silver hair' },
    { role: 'negative', label: '除外', text: 'Avoid: blurry, bad hands.' },
    { role: 'aspect', label: '比率', text: 'vertical 9:16 aspect ratio' }
  ], 'gemini_flux');
  assert.equal(geminiText, 'silver hair. Avoid: blurry, bad hands. vertical 9:16 aspect ratio');
  assert.ok(!geminiText.includes('., '));

  const sdxlText = formatPromptBlocksCore([
    { role: 'style', label: '①', text: 'anime style' },
    { role: 'subject', label: '③', text: 'silver hair' },
    { role: 'suffix', label: '末尾追記', text: '--seed 1' }
  ], 'sdxl_nai');
  assert.equal(sdxlText, 'anime style, silver hair --seed 1');

  const gptState = createBlankAppState();
  gptState.modelDialect = 'gpt_image';
  gptState.style = 'st2';
  gptState.hairColor = 'hc1';
  gptState.outfit = 'of1';
  gptState.background = 'bg1';
  gptState.aspectRatio = 'ar_portrait';
  gptState.includeNegative = true;
  gptState.negativeText = 'blurry';
  const gptText = formatPromptBlocksCore(buildPromptBlocksCore(gptState, DEFAULT_CONFIG), 'gpt_image');
  assert.ok(gptText.includes('\nSubject: '));
  assert.ok(gptText.includes('\nPose & Outfit: '));
  assert.ok(gptText.includes('\nScene & Lighting: '));
  assert.ok(gptText.includes('\nConstraints: Do not add blurry.'));
  assert.ok(gptText.includes('\nAspect Ratio: vertical 9:16 aspect ratio'));
});

test('promptBuilder: buildJapaneseRecipeCore handles Step1-only outfitColor-only selection', () => {
  const st = createBlankAppState();
  st.extractSteps = { 1: true, 2: false, 3: false };
  st.step1OutfitMode = 'selected';
  st.outfitColor = 'oc_red';
  st.outfit = '';
  assert.ok(buildJapaneseRecipeCore(st, DEFAULT_CONFIG).includes('【基本衣装】赤の服'));

  st.outfit = 'of1';
  const comboRecipe = buildJapaneseRecipeCore(st, DEFAULT_CONFIG);
  assert.ok(comboRecipe.includes('【基本衣装】赤の'));
});

test('storage: sanitizeSvgMarkup enforces whitelist tags and rejects dangerous SVG payloads', () => {
  assert.ok(sanitizeSvgMarkup('<svg viewBox="0 0 20 20"><g><path d="M1 1h10"/></g></svg>'));
  assert.equal(sanitizeSvgMarkup('<svg viewBox="0 0 20 20"><foreignObject><div>xss</div></foreignObject></svg>'), undefined);
  assert.equal(sanitizeSvgMarkup('<svg viewBox="0 0 20 20"><use href="#x"/></svg>'), undefined);
  assert.equal(sanitizeSvgMarkup('<svg viewBox="0 0 20 20"><animate attributeName="x"/></svg>'), undefined);
  assert.equal(sanitizeSvgMarkup('<svg viewBox="0 0 20 20" onload="alert(1)"><circle/></svg>'), undefined);
  assert.equal(sanitizeSvgMarkup('<svg viewBox="0 0 20 20"><path style="fill:url(x)" d="M0 0"/></svg>'), undefined);
  assert.equal(sanitizeSvgMarkup('<div>not svg</div>'), undefined);
});

// --- ver2.59 prompt engine & gacha tests ---
test('promptBuilder: compact vs detailed density, SDXL aspect omission, and Midjourney lead-in omission', () => {
  const preset = DEFAULT_CONFIG.presets[12];
  const compactState = buildPresetAppState({ ...createBlankAppState(), promptDensity: 'compact' }, preset, DEFAULT_CONFIG.defaultNegative);
  const detailedState = buildPresetAppState({ ...createBlankAppState(), promptDensity: 'detailed' }, preset, DEFAULT_CONFIG.defaultNegative);

  const compactText = formatPromptBlocksCore(buildPromptBlocksCore(compactState, DEFAULT_CONFIG), 'gemini_flux');
  const detailedText = formatPromptBlocksCore(buildPromptBlocksCore(detailedState, DEFAULT_CONFIG), 'gemini_flux');
  const wc = s => s.trim().split(/\s+/).length;
  assert.ok(wc(compactText) < wc(detailedText), `expected compact (${wc(compactText)}w) < detailed (${wc(detailedText)}w)`);

  // SDXL omits natural-language aspect ratio block
  const sdxlAr = createBlankAppState();
  sdxlAr.modelDialect = 'sdxl_nai';
  sdxlAr.aspectRatio = 'ar_portrait';
  sdxlAr.emitAspectRatio = true;
  assert.ok(!buildPromptBlocksCore(sdxlAr, DEFAULT_CONFIG).some(b => b.role === 'aspect'));

  // Midjourney omits "against a backdrop of"
  const mjBg = createBlankAppState();
  mjBg.modelDialect = 'midjourney';
  mjBg.background = 'bg1';
  const mjText = formatPromptBlocksCore(buildPromptBlocksCore(mjBg, DEFAULT_CONFIG), 'midjourney');
  assert.ok(!mjText.includes('against a backdrop of'));
  assert.ok(mjText.includes('ancient ruins'));
});

test('promptBuilder: emitNsfwTag gates nsfw output and minor ageGroups stay blocked', () => {
  const s = createBlankAppState();
  s.modelDialect = 'sdxl_nai';
  s.extendedMode = true;
  s.ageGroup = 'ag4';
  s.emitNsfwTag = false;
  assert.ok(!joinedText(buildPromptBlocksCore(s, DEFAULT_CONFIG)).split(/,\s*/).includes('nsfw'));

  s.emitNsfwTag = true;
  assert.ok(joinedText(buildPromptBlocksCore(s, DEFAULT_CONFIG)).split(/,\s*/).includes('nsfw'));

  s.ageGroup = 'ag1';
  assert.ok(!joinedText(buildPromptBlocksCore(s, DEFAULT_CONFIG)).split(/,\s*/).includes('nsfw'));
  s.ageGroup = 'ag2';
  assert.ok(!joinedText(buildPromptBlocksCore(s, DEFAULT_CONFIG)).split(/,\s*/).includes('nsfw'));
});

test('promptBuilder: JP free-input lint hint triggers only on sdxl_nai and midjourney', () => {
  const jpState = createBlankAppState();
  jpState.charExtra = '銀の髪飾り';

  jpState.modelDialect = 'gemini_flux';
  assert.ok(!evaluatePromptLintCore(jpState, DEFAULT_CONFIG, 'silver hair', 2).warnings.some(w => w.includes('日本語')));

  jpState.modelDialect = 'sdxl_nai';
  assert.ok(evaluatePromptLintCore(jpState, DEFAULT_CONFIG, 'silver hair', 2).warnings.some(w => w.includes('日本語')));

  jpState.modelDialect = 'midjourney';
  assert.ok(evaluatePromptLintCore(jpState, DEFAULT_CONFIG, 'silver hair', 2).warnings.some(w => w.includes('日本語')));
});

test('gacha: 50-run fuzz produces zero conflicts and zero lint warnings in compact gemini_flux mode', () => {
  const rng = createSeededRng(20261230);
  for (let i = 0; i < 50; i++) {
    const { nextState } = runLockedCompatibleGachaCore(createBlankAppState(), DEFAULT_CONFIG, { rng });
    const text = formatPromptBlocksCore(buildPromptBlocksCore(nextState, DEFAULT_CONFIG), nextState.modelDialect);
    const wc = text.trim() ? text.trim().split(/\s+/).length : 0;
    const lint = evaluatePromptLintCore(nextState, DEFAULT_CONFIG, text, wc);
    assert.deepEqual(lint.activeConflicts, [], `gacha run ${i} conflict: ${JSON.stringify(lint.activeConflicts)}`);
    assert.deepEqual(lint.warnings, [], `gacha run ${i} warning (${wc}w): ${lint.warnings.join('; ')}`);
    if (nextState.style === 'st20' || nextState.style === 'st21') {
      assert.equal(nextState.whiteBg, true, `pixel art style ${nextState.style} should default to whiteBg=true`);
    }
  }
});

// --- ver2.60 pose migration & custom expression sheet tests ---
test('storage: LEGACY_POSE_MAP migrates retired poses and tagWeights, and mergeWithDefaultConfig drops retired pose items', () => {
  assert.deepEqual(LEGACY_POSE_MAP, { ps38: 'ps32', ps39: 'ps13', ps40: 'ps34', ps41: 'ps7' });

  const migrated = migrateLegacyHairState({
    hairLength: 'hl5',
    pose: ['ps38', 'ps32', 'ps39', 'ps40', 'ps41', 'ps5'],
    tagWeights: { 'pose:ps38': 1.2, 'pose:ps39': 1.35, 'pose:ps13': 0.85 }
  });
  assert.deepEqual(migrated.pose, ['ps32', 'ps13', 'ps34', 'ps7', 'ps5']);
  assert.deepEqual(migrated.customSheetExpressions, []);
  assert.equal(migrated.tagWeights['pose:ps38'], undefined);
  assert.equal(migrated.tagWeights['pose:ps39'], undefined);
  assert.equal(migrated.tagWeights['pose:ps32'], 1.2);
  // Existing destination weight is preserved
  assert.equal(migrated.tagWeights['pose:ps13'], 0.85);

  const oldCfg = {
    version: 'ver2.59',
    categories: {
      pose: {
        name: 'ポーズ・動作',
        multi: true,
        items: [
          { id: 'ps38', genre: 'basic', label: 'old', tag: 'old' },
          { id: 'ps39', genre: 'daily', label: 'old', tag: 'old' },
          { id: 'ps40', genre: 'daily', label: 'old', tag: 'old' },
          { id: 'ps41', genre: 'action', label: 'old', tag: 'old' },
          { id: 'ps1', genre: 'basic', label: '腕組み', tag: 'standing confidently' }
        ]
      }
    },
    presets: []
  };
  const merged = mergeWithDefaultConfig(oldCfg);
  const mergedPoseIds = new Set(merged.categories.pose.items.map(i => i.id));
  for (const retired of ['ps38', 'ps39', 'ps40', 'ps41']) {
    assert.ok(!mergedPoseIds.has(retired), `retired pose ${retired} should be dropped on merge`);
  }
  assert.equal(merged.categories.pose.items.length, 60);
});

test('promptBuilder: custom sm4 (4/6 panels) and sm3 (3 panels) work across gemini_flux and sdxl_nai with empty fallback', () => {
  const st = createBlankAppState();
  st.extractSteps = { 1: true, 2: false, 3: false };
  st.sheetMode = 'sm4';
  st.customSheetExpressions = ['ex1', 'ex2', 'ex3', 'ex5'];

  const gem4 = formatPromptBlocksCore(buildPromptBlocksCore(st, DEFAULT_CONFIG), 'gemini_flux');
  assert.ok(gem4.includes('2x2 grid'));
  assert.ok(gem4.includes('across all 4 panels'));
  assert.ok(buildJapaneseRecipeCore(st, DEFAULT_CONFIG).includes('表情シート(カスタム4種)'));

  st.modelDialect = 'sdxl_nai';
  st.customSheetExpressions = ['ex1', 'ex2', 'ex3', 'ex5', 'ex9', 'ex8'];
  const sdxl6 = formatPromptBlocksCore(buildPromptBlocksCore(st, DEFAULT_CONFIG), 'sdxl_nai');
  assert.ok(sdxl6.includes('3x2 grid'));
  assert.ok(sdxl6.includes('6 portraits'));
  assert.ok(sdxl6.includes('across all 6 panels'));

  // Fallback when empty
  st.customSheetExpressions = [];
  st.modelDialect = 'gemini_flux';
  const gemFallback = formatPromptBlocksCore(buildPromptBlocksCore(st, DEFAULT_CONFIG), 'gemini_flux');
  assert.ok(gemFallback.includes('across all 6 panels'));
  assert.ok(!buildJapaneseRecipeCore(st, DEFAULT_CONFIG).includes('カスタム'));

  // sm3 with 3 expressions
  st.sheetMode = 'sm3';
  st.customSheetExpressions = ['ex2', 'ex4', 'ex8'];
  const sm3Gem = formatPromptBlocksCore(buildPromptBlocksCore(st, DEFAULT_CONFIG), 'gemini_flux');
  assert.ok(sm3Gem.includes('three expression close-up portraits'));
  assert.ok(buildJapaneseRecipeCore(st, DEFAULT_CONFIG).includes('表情シート(カスタム3種)'));

  st.modelDialect = 'sdxl_nai';
  const sm3Sdxl = formatPromptBlocksCore(buildPromptBlocksCore(st, DEFAULT_CONFIG), 'sdxl_nai');
  assert.ok(sm3Sdxl.includes('3 expression portraits right'));
});

// --- ver2.61 viewerDistance prompt, lint, recipe, reset & migration tests ---
test('ver2.61: viewerDistance emits dialect-aware cues, updates recipe/patch, suppresses candidGaze lint for talk/pov, and migrates/resets cleanly', () => {
  const migrated = migrateLegacyHairState({ hairLength: 'hl5' });
  assert.equal(migrated.viewerDistance, '');

  const base = createBlankAppState();
  base.step = 3;
  base.viewerDistance = 'pov';
  base.gaze = 'gz1';
  base.candidGaze = false;
  base.composition = ['cp3', 'cp13'];
  base.pose = ['ps55', 'ps61'];
  base.expression = 'ex20';
  base.background = 'bg59';

  // Compact gemini_flux
  const gemText = formatPromptBlocksCore(buildPromptBlocksCore(base, DEFAULT_CONFIG), 'gemini_flux');
  assert.ok(gemText.includes('first-person POV, close viewer interaction'));
  const gemLint = evaluatePromptLintCore(base, DEFAULT_CONFIG, gemText, gemText.split(/\s+/).length);
  assert.equal(gemLint.warnings.some(w => w.includes('脱カメラ目線')), false);

  // Detailed gemini_flux
  const det = { ...base, promptDensity: 'detailed' };
  const detText = formatPromptBlocksCore(buildPromptBlocksCore(det, DEFAULT_CONFIG), 'gemini_flux');
  assert.ok(detText.includes('immersive first-person POV perspective'));

  // SDXL
  const sdxl = { ...base, modelDialect: 'sdxl_nai' };
  const sdxlText = formatPromptBlocksCore(buildPromptBlocksCore(sdxl, DEFAULT_CONFIG), 'sdxl_nai');
  assert.ok(sdxlText.includes('pov, close viewer interaction, looking at viewer'));

  // Midjourney & GPT Image
  const mjText = formatPromptBlocksCore(buildPromptBlocksCore({ ...base, modelDialect: 'midjourney' }, DEFAULT_CONFIG), 'midjourney');
  assert.ok(mjText.includes('first-person POV, close viewer interaction'));
  const gptText = formatPromptBlocksCore(buildPromptBlocksCore({ ...base, modelDialect: 'gpt_image' }, DEFAULT_CONFIG), 'gpt_image');
  assert.ok(gptText.includes('Composition: first-person POV, close viewer interaction'));

  // talk mode also suppresses candidGaze warning
  const talkState = { ...base, viewerDistance: 'talk', composition: ['cp3', 'cp5'], pose: ['ps11'] };
  const talkText = formatPromptBlocksCore(buildPromptBlocksCore(talkState, DEFAULT_CONFIG), 'gemini_flux');
  const talkLint = evaluatePromptLintCore(talkState, DEFAULT_CONFIG, talkText, talkText.split(/\s+/).length);
  assert.equal(talkLint.warnings.some(w => w.includes('脱カメラ目線')), false);

  // Japanese recipe includes mode label
  assert.ok(buildJapaneseRecipeCore(base, DEFAULT_CONFIG).includes('距離感:主観視点 POV'));

  // Patch prompt pose builder includes viewerDistance cue
  const patch = buildPatchPromptDataCore(base, DEFAULT_CONFIG, ['pose'], '');
  assert.ok(patch && patch.changeText.includes('first-person POV, close viewer interaction'));

  // ACTION_STATE_KEYS reset clears viewerDistance
  assert.ok(ACTION_STATE_KEYS.includes('viewerDistance'));
  resetStateKeys(base, ACTION_STATE_KEYS);
  assert.equal(base.viewerDistance, '');
});

// --- ver2.62 review fixes & Duo prompt assembly tests ---
test('ver2.62: COMPACT_TAG_OVERRIDES preserves gz1/ex16/cp9/cp12/lt1 semantics, solo decouples from gender, and Step1 merge backfills extractSteps', () => {
  const st = createBlankAppState();
  st.promptDensity = 'compact';
  st.gender = 'gd1';
  st.gaze = 'gz1';
  st.expression = 'ex16';
  st.composition = ['cp9', 'cp12'];
  st.lighting = ['lt1'];
  st.whiteBg = false;
  st.tagWeights = { 'gender:gd1': 1.2 };
  st.modelDialect = 'sdxl_nai';
  const sdxlText = formatPromptBlocksCore(buildPromptBlocksCore(st, DEFAULT_CONFIG), 'sdxl_nai');
  assert.ok(sdxlText.includes('(1girl:1.2), solo'), `expected weighted gender + separate solo, got: ${sdxlText}`);

  st.tagWeights = {};
  st.modelDialect = 'gemini_flux';
  const gemText = formatPromptBlocksCore(buildPromptBlocksCore(st, DEFAULT_CONFIG), 'gemini_flux');
  assert.ok(gemText.includes(COMPACT_TAG_OVERRIDES.gz1));
  assert.ok(gemText.includes('fang'));
  assert.ok(gemText.includes('over the shoulder'));
  assert.ok(gemText.includes('vast landscape'));
  assert.ok(gemText.includes('rim light'));
  assert.ok(gemText.includes('1girl, solo'));

  // mergeWithDefaultConfig migrates legacy gender tag with solo and backfills Step 1 preset extractSteps
  const legacyCfg = {
    version: 'ver2.61',
    categories: {
      gender: {
        name: '性別',
        multi: false,
        items: [{ id: 'gd1', label: '女性（1人）', tag: '1girl, solo' }]
      }
    },
    presets: [
      { step: 1, title: DEFAULT_CONFIG.presets[0].title, desc: 'old', state: { sheetMode: 'sm1', gender: 'gd1' } }
    ]
  };
  const merged = mergeWithDefaultConfig(legacyCfg);
  assert.equal(merged.categories.gender.items.find(i => i.id === 'gd1').tag, '1girl');
  assert.deepEqual(merged.presets[0].state.extractSteps, { 1: true, 2: false, 3: false });
});

test('ver2.62: sheetMode x extractSteps lint warning and gemini_flux JP infoNote work cleanly', () => {
  const st = createBlankAppState();
  st.step = 1;
  st.sheetMode = 'sm2';
  st.extractSteps = { 1: true, 2: true, 3: true };
  const lintWarn = evaluatePromptLintCore(st, DEFAULT_CONFIG, 'test', 1);
  assert.ok(lintWarn.warnings.some(w => w.includes('シート形式') && w.includes('①のみ')));

  st.extractSteps = { 1: true, 2: false, 3: false };
  const lintOk = evaluatePromptLintCore(st, DEFAULT_CONFIG, 'test', 1);
  assert.ok(!lintOk.warnings.some(w => w.includes('シート形式')));

  const jp = createBlankAppState();
  jp.modelDialect = 'gemini_flux';
  jp.charExtra = '銀の髪飾り';
  const jpLint = evaluatePromptLintCore(jp, DEFAULT_CONFIG, 'silver hair', 2);
  assert.ok(jpLint.infoNote.includes('FLUX / Ideogram'));
  assert.ok(!jpLint.warnings.some(w => w.includes('日本語')));
});

test('ver2.62: Duo mode emits distinct 2-char blocks across 4 dialects, omits solo, strips solo negatives, and updates recipe & auto title', () => {
  const duoPreset = DEFAULT_CONFIG.presets[18];
  const st = buildPresetAppState(createBlankAppState(), duoPreset, DEFAULT_CONFIG.defaultNegative);
  st.includeNegative = true;
  st.negativeText = 'multiple people, 2girls, blurry, bad hands';
  assert.equal(st.duo.enabled, true);

  const effNeg = getEffectiveNegativeTextCore(st);
  assert.ok(!effNeg.includes('multiple people'));
  assert.ok(!effNeg.includes('2girls'));
  assert.ok(effNeg.includes('blurry'));

  const gem = formatPromptBlocksCore(buildPromptBlocksCore(st, DEFAULT_CONFIG), 'gemini_flux');
  assert.ok(gem.includes('a woman and a man'));
  assert.ok(gem.includes('keep both characters distinct'));
  assert.ok(!/\bsolo\b/i.test(gem));

  const sdxl = formatPromptBlocksCore(buildPromptBlocksCore({ ...st, modelDialect: 'sdxl_nai' }, DEFAULT_CONFIG), 'sdxl_nai');
  assert.ok(sdxl.includes('1girl, 1boy'));
  assert.ok(!/\bsolo\b/i.test(sdxl));

  const mj = formatPromptBlocksCore(buildPromptBlocksCore({ ...st, modelDialect: 'midjourney' }, DEFAULT_CONFIG), 'midjourney');
  assert.ok(mj.includes('--ar 16:9'));
  assert.ok(!mj.includes('multiple people'));

  const gpt = formatPromptBlocksCore(buildPromptBlocksCore({ ...st, modelDialect: 'gpt_image' }, DEFAULT_CONFIG), 'gpt_image');
  assert.ok(gpt.includes('Character A ('));
  assert.ok(gpt.includes('Character B ('));
  assert.ok(gpt.includes('Separation:'));

  const recipe = buildJapaneseRecipeCore(st, DEFAULT_CONFIG);
  assert.ok(recipe.includes('【2人シーン】'));
  assert.ok(recipe.includes('【キャラA】'));
  assert.ok(recipe.includes('【キャラB】'));

  const title = buildAutoRecordTitleCore(st, DEFAULT_CONFIG);
  assert.ok(title.startsWith('【2人】'));
});
