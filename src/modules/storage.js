// Storage persistence, config migration, sanitization, and legacy state normalization (zero DOM dependencies)
import {
  APP_VERSION,
  STORAGE_KEY,
  RECORDS_STORAGE_KEY,
  DRAFT_STORAGE_KEY,
  DEFAULT_CONFIG
} from '../data/defaultConfig.js';
import { STYLE_DNA_LIBRARY_KEY, normalizeStyleDna } from './styleDna.js';
import { findLabelFromConfig } from './promptBuilder.js';
import {
  createDefaultDuoState,
  normalizeDuoState,
  resolveDuoCharacter,
  buildDuoCharacterSummaryCore,
  getDuoInteraction,
  getDuoLayout
} from './duoScene.js';

export const RECORDS_BACKUP_KEY = `${RECORDS_STORAGE_KEY}_backup_prev`;
export const RECORDS_VER_KEY = `${RECORDS_STORAGE_KEY}_version`;

export const CHAR_STATE_KEYS = [
  'gender', 'hairColor', 'hairColorPattern', 'hairSheen', 'hairSide',
  'hairLength', 'hairBangs', 'hairArrange', 'hairTexture', 'hairAnime',
  'eyes', 'eyePupil', 'eyeColor', 'eyelashShape', 'eyelashColor',
  'eyebrowShape', 'mouthMakeup', 'ageGroup', 'bodyType', 'skinTone',
  'skinTexture', 'skinBlush', 'bodyParts', 'bodySide', 'facialHair',
  'charTraits', 'charExtra'
];

export const ACTION_STATE_KEYS = [
  'expression', 'mangaMarks', 'pose', 'outfit', 'outfitColor',
  'outfitColorPattern', 'outfitParts', 'outfitBottom', 'outfitGear',
  'outfitMaterial', 'gaze', 'motionCue', 'heldItem', 'colorPalette',
  'candidGaze', 'viewerDistance', 'actionExtra'
];

export const BG_STATE_KEYS = [
  'whiteBg', 'background', 'lighting', 'effect', 'foreground',
  'texture', 'subtractionMode', 'bgExtra', 'hexMainEnabled',
  'hexMainColor', 'hexMainTarget', 'hexAccentEnabled', 'hexAccentColor',
  'hexAccentTarget', 'atmosphereFilter'
];

export const LEGACY_HAIR_MAP = {
  hs1: { hairLength: 'hl14', hairTexture: ['ht1'] },
  hs2: { hairLength: 'hl13', hairTexture: ['ht2'] },
  hs3: { hairArrange: ['ha1'] },
  hs4: { hairArrange: ['ha4'] },
  hs5: { hairLength: 'hl7' },
  hs6: { hairLength: 'hl2', hairTexture: ['ht7'] },
  hs7: { hairArrange: ['ha7'] },
  hs8: { hairArrange: ['ha10'] },
  hs9: { hairAnime: ['hn1'] },
  hs10: { hairBangs: 'hb1' },
  hs11: { hairBangs: 'hb11' },
  hs12: { hairLength: 'hl10' },
  hs13: { hairLength: 'hl5' },
  hs14: { hairArrange: ['ha6'] },
  hs15: { hairBangs: 'hb8' },
  hs16: { hairArrange: ['ha3'] }
};

export const LEGACY_POSE_MAP = {
  ps38: 'ps32',
  ps39: 'ps13',
  ps40: 'ps34',
  ps41: 'ps7'
};

export function createBlankAppState(defaultNegative = DEFAULT_CONFIG.defaultNegative) {
  return {
    step: 1,
    modelDialect: 'gemini_flux',
    deliverable: '',
    linework: '',
    shadingBoundary: '',
    proportion: '',
    finishing: [],
    lens: '',
    texture: [],
    hexMainEnabled: false,
    hexMainColor: '#1B365D',
    hexMainTarget: '',
    hexAccentEnabled: false,
    hexAccentColor: '#E08A2B',
    hexAccentTarget: '',
    baseQuality: false,
    style: '',
    styleExtra: '',
    sheetMode: '',
    customSheetExpressions: [],
    composition: [],
    compExtra: '',
    gender: '',
    hairColor: '',
    hairLength: '',
    hairBangs: '',
    hairArrange: [],
    hairTexture: [],
    hairAnime: [],
    hairColorPattern: '',
    hairSheen: '',
    hairSide: '',
    eyes: [],
    eyePupil: [],
    eyeColor: [],
    eyelashShape: '',
    eyelashColor: '',
    eyebrowShape: '',
    mouthMakeup: [],
    negativeSpace: '',
    aspectRatio: '',
    candidGaze: false,
    viewerDistance: '',
    subtractionMode: false,
    autoEnrich: true,
    ageGroup: '',
    bodyType: '',
    skinTone: '',
    skinTexture: '',
    skinBlush: '',
    bodyParts: [],
    bodySide: '',
    facialHair: '',
    charTraits: [],
    heldItem: [],
    colorPalette: '',
    gaze: '',
    motionCue: [],
    foreground: '',
    charExtra: '',
    expression: '',
    mangaMarks: [],
    pose: [],
    outfit: '',
    outfitParts: [],
    outfitBottom: [],
    outfitGear: [],
    outfitMaterial: [],
    outfitColor: '',
    outfitColorPattern: '',
    actionExtra: '',
    whiteBg: false,
    background: '',
    lighting: [],
    effect: [],
    bgExtra: '',
    includeNegative: false,
    negativeText: defaultNegative,
    extractSteps: { 1: true, 2: true, 3: true },
    provisionalKeys: {},
    provisionalPrev: {},
    manualEdited: false,
    customPrefix: '',
    customSuffix: '',
    emitAspectRatio: true,
    promptDensity: 'compact',
    uiMode: 'simple',
    emitNsfwTag: false,
    syncExtractWithStep: false,
    atmosphereFilter: '',
    tagWeights: {},
    gachaLocks: {
      style: false,
      body: false,
      hairColor: false,
      hairStyle: false,
      eyes: false,
      outfit: false,
      action: false,
      scene: false
    },
    styleDna: {
      enabled: false,
      name: '',
      rawJson: '',
      parsed: null,
      density: 'standard',
      locks: {
        style: true,
        color: true,
        lighting: true,
        composition: false,
        avoid: true
      }
    },
    duo: createDefaultDuoState()
  };
}

export function mergeWithDefaultConfig(saved) {
  const merged = JSON.parse(JSON.stringify(saved));
  merged.version = APP_VERSION;
  if (!merged.baseQuality || merged.baseQuality.includes('masterpiece')) merged.baseQuality = DEFAULT_CONFIG.baseQuality;
  if (!merged.defaultNegative) {
    merged.defaultNegative = DEFAULT_CONFIG.defaultNegative;
  } else {
    const stdNeg = ['3d render', 'plastic skin', 'over-detailed lineart', 'muddy colors'];
    const curNegSet = new Set(merged.defaultNegative.split(',').map(s => s.trim().toLowerCase()).filter(Boolean));
    const addNeg = stdNeg.filter(t => !curNegSet.has(t));
    if (addNeg.length && curNegSet.has('lowres') && curNegSet.has('worst quality')) {
      merged.defaultNegative = `${merged.defaultNegative.trim()}, ${addNeg.join(', ')}`;
    }
  }
  if (!merged.snippets) merged.snippets = JSON.parse(JSON.stringify(DEFAULT_CONFIG.snippets));
  Object.keys(DEFAULT_CONFIG.snippets).forEach(k => {
    if (!Array.isArray(merged.snippets[k])) merged.snippets[k] = [...DEFAULT_CONFIG.snippets[k]];
  });

  Object.entries(DEFAULT_CONFIG.categories).forEach(([catKey, defCat]) => {
    if (!merged.categories[catKey]) {
      merged.categories[catKey] = JSON.parse(JSON.stringify(defCat));
    } else {
      if (defCat.exclusiveGroups) {
        merged.categories[catKey].exclusiveGroups = JSON.parse(JSON.stringify(defCat.exclusiveGroups));
      }
      const defMap = new Map(defCat.items.map(i => [i.id, i]));
      const retiredPoseIds = catKey === 'pose' ? new Set(Object.keys(LEGACY_POSE_MAP)) : null;
      const sourceItems = retiredPoseIds
        ? merged.categories[catKey].items.filter(it => !retiredPoseIds.has(it.id))
        : merged.categories[catKey].items;
      merged.categories[catKey].items = sourceItems.map(it => {
        const d = defMap.get(it.id);
        if (!d) return it;
        const nextItem = { ...d, ...it, desc: it.desc || d.desc, tagSdxl: it.tagSdxl || d.tagSdxl, presetLine: d.presetLine !== undefined ? d.presetLine : it.presetLine, presetFinish: d.presetFinish || it.presetFinish, genre: d.genre || it.genre, svg: d.svg || it.svg, swatch: it.swatch || d.swatch, swatches: it.swatches || d.swatches };
        if (catKey === 'gender' && (it.tag === '1girl, solo' || it.tag === '1boy, solo' || it.tag === '1other, solo')) {
          nextItem.tag = d.tag;
          nextItem.label = d.label;
        }
        return nextItem;
      });
      const existingIds = new Set(merged.categories[catKey].items.map(i => i.id));
      const deletedIds = new Set(merged.deletedDefaultIds || []);
      defCat.items.forEach(defItem => {
        if (!existingIds.has(defItem.id) && !deletedIds.has(defItem.id)) {
          merged.categories[catKey].items.push(JSON.parse(JSON.stringify(defItem)));
        }
      });
    }
  });

  const defPresetMap = new Map(DEFAULT_CONFIG.presets.map(p => [p.title, p]));
  merged.presets = (merged.presets || []).map(p => {
    const defP = defPresetMap.get(p.title);
    if (defP && defP.step === 1 && defP.state && defP.state.sheetMode && defP.state.extractSteps && p.state && !p.state.extractSteps) {
      return {
        ...p,
        state: {
          ...p.state,
          extractSteps: JSON.parse(JSON.stringify(defP.state.extractSteps)),
          ...(defP.state.step1OutfitMode && !p.state.step1OutfitMode ? { step1OutfitMode: defP.state.step1OutfitMode } : {})
        }
      };
    }
    return p;
  });
  const existingPresetTitles = new Set(merged.presets.map(p => p.title));
  DEFAULT_CONFIG.presets.forEach(defPreset => {
    if (!existingPresetTitles.has(defPreset.title)) {
      merged.presets.push(JSON.parse(JSON.stringify(defPreset)));
    }
  });
  return merged;
}

const ALLOWED_SVG_TAGS = new Set([
  'svg', 'path', 'circle', 'ellipse', 'line', 'polygon', 'polyline', 'rect', 'g'
]);

export function sanitizeSvgMarkup(svgStr) {
  if (typeof svgStr !== 'string') return undefined;
  const trimmed = svgStr.trim();
  if (!trimmed.toLowerCase().startsWith('<svg') || !trimmed.toLowerCase().endsWith('</svg>')) {
    return undefined;
  }
  if (/<!--|<!\[CDATA\[|<!doctype|<\?/i.test(trimmed)) return undefined;
  const tagRe = /<\/?([a-zA-Z0-9:-]+)\b([^>]*)>/g;
  let match;
  let tagCount = 0;
  while ((match = tagRe.exec(trimmed)) !== null) {
    tagCount++;
    const tagName = match[1].toLowerCase();
    if (!ALLOWED_SVG_TAGS.has(tagName)) {
      return undefined;
    }
    const attrs = match[2] || '';
    if (/\bon\w+\s*=|javascript:|data:|vbscript:|\b(?:xlink:)?href\s*=|\bstyle\s*=/i.test(attrs)) {
      return undefined;
    }
  }
  if (tagCount === 0) return undefined;
  return trimmed;
}

export function sanitizeImportedConfig(parsed) {
  if (!parsed || typeof parsed !== 'object' || !parsed.categories) return parsed;
  const safeColorRe = /^(#[0-9a-fA-F]{3,8}|linear-gradient\([^;{}<>]+\)|rgba?\([^;{}<>]+\))$/;
  Object.values(parsed.categories).forEach(cat => {
    if (!cat || !Array.isArray(cat.items)) return;
    cat.items.forEach(item => {
      if (!item || typeof item !== 'object') return;
      if (typeof item.swatch === 'string' && !safeColorRe.test(item.swatch.trim())) {
        delete item.swatch;
      }
      if (Array.isArray(item.swatches)) {
        item.swatches = item.swatches.filter(c => typeof c === 'string' && safeColorRe.test(c.trim()));
      }
      if (typeof item.svg === 'string') {
        const cleanSvg = sanitizeSvgMarkup(item.svg);
        if (cleanSvg === undefined) {
          delete item.svg;
        } else {
          item.svg = cleanSvg;
        }
      }
    });
  });
  return parsed;
}

export function extractRecordsArrayFromImport(parsed) {
  if (Array.isArray(parsed)) return parsed;
  if (parsed && typeof parsed === 'object' && Array.isArray(parsed.records)) return parsed.records;
  return null;
}

export function resetStateKeys(state, keys, defaultNegative = DEFAULT_CONFIG.defaultNegative) {
  const blank = createBlankAppState(defaultNegative);
  const keySet = new Set(Array.isArray(keys) ? keys : []);
  keySet.forEach(k => {
    if (Object.prototype.hasOwnProperty.call(blank, k)) {
      const defVal = blank[k];
      state[k] = Array.isArray(defVal)
        ? [...defVal]
        : (defVal && typeof defVal === 'object' ? JSON.parse(JSON.stringify(defVal)) : defVal);
    }
  });
  if (state.tagWeights && typeof state.tagWeights === 'object') {
    Object.keys(state.tagWeights).forEach(wKey => {
      const prefix = wKey.split(':')[0];
      if (keySet.has(prefix)) delete state.tagWeights[wKey];
    });
  }
  if (state.provisionalKeys && typeof state.provisionalKeys === 'object') {
    keySet.forEach(k => { delete state.provisionalKeys[k]; });
  }
  if (state.provisionalPrev && typeof state.provisionalPrev === 'object') {
    keySet.forEach(k => { delete state.provisionalPrev[k]; });
  }
  return state;
}

export function buildPresetAppState(prevState, preset, defaultNegative = DEFAULT_CONFIG.defaultNegative) {
  const base = createBlankAppState(defaultNegative);
  const prev = (prevState && typeof prevState === 'object') ? prevState : {};
  const next = {
    ...base,
    modelDialect: prev.modelDialect || base.modelDialect,
    focusMode: prev.focusMode !== undefined ? prev.focusMode : true,
    includeNegative: Boolean(prev.includeNegative),
    negativeText: typeof prev.negativeText === 'string' ? prev.negativeText : base.negativeText,
    emitAspectRatio: prev.emitAspectRatio !== false,
    autoEnrich: prev.autoEnrich !== false,
    promptDensity: prev.promptDensity || base.promptDensity,
    uiMode: prev.uiMode || base.uiMode,
    syncExtractWithStep: Boolean(prev.syncExtractWithStep),
    gachaLocks: (prev.gachaLocks && typeof prev.gachaLocks === 'object')
      ? JSON.parse(JSON.stringify(prev.gachaLocks))
      : base.gachaLocks,
    step: (preset && preset.step) || 1,
    extendedMode: false,
    baseQuality: true,
    manualEdited: false,
    ...(preset && preset.state ? JSON.parse(JSON.stringify(preset.state)) : {})
  };
  const migrated = migrateLegacyHairState(next);
  migrated.styleDna = normalizeStyleDna(migrated.styleDna);
  migrated.duo = normalizeDuoState(migrated.duo);
  return migrated;
}

export function migrateLegacyHairState(st) {
  if (!st) return st;
  const arrayKeys = ['finishing','texture','composition','hairArrange','hairTexture','hairAnime','eyes','eyePupil','eyeColor','pose','mangaMarks','outfitParts','outfitBottom','outfitGear','outfitMaterial','charTraits','heldItem','motionCue','lighting','effect'];
  arrayKeys.forEach(k => { if (!Array.isArray(st[k])) st[k] = []; });
  if (!st.step1OutfitMode) st.step1OutfitMode = 'fixed';
  if (!Array.isArray(st.customSheetExpressions)) st.customSheetExpressions = [];
  st.duo = normalizeDuoState(st.duo);
  if (Array.isArray(st.pose) && st.pose.length > 0) {
    const remapped = [];
    const seenPose = new Set();
    st.pose.forEach(id => {
      const nextId = LEGACY_POSE_MAP[id] || id;
      if (nextId && !seenPose.has(nextId)) {
        seenPose.add(nextId);
        remapped.push(nextId);
      }
    });
    st.pose = remapped;
  }
  if (st.tagWeights && typeof st.tagWeights === 'object') {
    Object.entries(LEGACY_POSE_MAP).forEach(([oldId, newId]) => {
      const oldKey = `pose:${oldId}`;
      const newKey = `pose:${newId}`;
      if (Object.prototype.hasOwnProperty.call(st.tagWeights, oldKey)) {
        if (!Object.prototype.hasOwnProperty.call(st.tagWeights, newKey)) {
          st.tagWeights[newKey] = st.tagWeights[oldKey];
        }
        delete st.tagWeights[oldKey];
      }
    });
  }
  if (st.extendedMode === undefined) st.extendedMode = false;
  if (st.autoEnrich === undefined) st.autoEnrich = true;
  if (st.promptDensity === undefined) st.promptDensity = 'compact';
  if (st.uiMode === undefined) st.uiMode = 'simple';
  if (st.emitNsfwTag === undefined) st.emitNsfwTag = false;
  if (st.syncExtractWithStep === undefined) st.syncExtractWithStep = false;
  if (st.viewerDistance === undefined) st.viewerDistance = '';
  if (st.ageGroup === undefined) st.ageGroup = '';
  if (st.facialHair === undefined) st.facialHair = '';
  if (st.hairColorPattern === undefined) st.hairColorPattern = '';
  if (st.hairSheen === undefined) st.hairSheen = '';
  if (st.hairSide === undefined) st.hairSide = '';
  if (st.outfitColor === undefined) st.outfitColor = '';
  if (st.outfitColorPattern === undefined) st.outfitColorPattern = '';
  if (st.aspectRatio === undefined) st.aspectRatio = '';
  if (st.skinTone === undefined) st.skinTone = '';
  if (st.skinTexture === undefined) st.skinTexture = '';
  if (st.skinBlush === undefined) st.skinBlush = '';
  if (!Array.isArray(st.bodyParts)) st.bodyParts = [];
  if (st.bodySide === undefined) st.bodySide = '';
  const legacyAgeMap = { bt6: 'ag1', bt7: 'ag2', bt8: 'ag4', bt9: 'ag5', bt10: 'ag6' };
  if (legacyAgeMap[st.bodyType]) {
    if (!st.ageGroup) st.ageGroup = legacyAgeMap[st.bodyType];
    st.bodyType = '';
  }
  if (Array.isArray(st.eyes) && st.eyes.includes('ey13')) {
    st.eyes = st.eyes.filter(id => id !== 'ey13');
    if (!st.eyelashShape) st.eyelashShape = 'els1';
  }
  if (Array.isArray(st.effect) && st.effect.includes('ef8')) {
    st.effect = st.effect.filter(id => id !== 'ef8');
    if (!Array.isArray(st.heldItem)) st.heldItem = [];
    if (!st.heldItem.includes('hi11')) st.heldItem.push('hi11');
  }
  if (st.hairLength !== undefined) return st;
  st.hairLength = '';
  st.hairBangs = '';
  st.hairArrange = [];
  st.hairTexture = [];
  st.hairAnime = [];
  (st.hairStyle || []).forEach(id => {
    const m = LEGACY_HAIR_MAP[id];
    if (!m) return;
    if (m.hairLength && !st.hairLength) st.hairLength = m.hairLength;
    if (m.hairBangs && !st.hairBangs) st.hairBangs = m.hairBangs;
    if (m.hairArrange) st.hairArrange.push(...m.hairArrange);
    if (m.hairTexture) st.hairTexture.push(...m.hairTexture);
    if (m.hairAnime) st.hairAnime.push(...m.hairAnime);
  });
  return st;
}

export function migrateRecordArray(records) {
  if (!Array.isArray(records)) return { list: [], migrated: 0 };
  let migrated = 0;
  const list = records.map(rec => {
    if (!rec || typeof rec !== 'object') return rec;
    const copy = JSON.parse(JSON.stringify(rec));
    if (copy.state && typeof copy.state === 'object') {
      const before = JSON.stringify(copy.state);
      copy.state = migrateLegacyHairState(copy.state);
      if (JSON.stringify(copy.state) !== before) migrated++;
    }
    return copy;
  });
  return { list, migrated };
}

export function loadConfigFromStorage(storage = globalThis.localStorage) {
  try {
    const saved = storage.getItem(STORAGE_KEY);
    if (saved) {
      const parsed = sanitizeImportedConfig(JSON.parse(saved));
      if (parsed && parsed.categories && parsed.presets) {
        if (parsed.version !== APP_VERSION) {
          try {
            storage.setItem(`${STORAGE_KEY}_backup_prev`, saved);
          } catch (e) {}
          const upgraded = sanitizeImportedConfig(mergeWithDefaultConfig(parsed));
          try {
            storage.setItem(STORAGE_KEY, JSON.stringify(upgraded));
          } catch (e) {}
          return upgraded;
        }
        return parsed;
      }
    }
  } catch (e) {
    // Fallback to default
  }
  return JSON.parse(JSON.stringify(DEFAULT_CONFIG));
}

export function saveConfigToStorage(cfg, storage = globalThis.localStorage) {
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(cfg));
    return true;
  } catch (e) {
    return false;
  }
}

export function loadRecordsFromStorage(storage = globalThis.localStorage) {
  try {
    const raw = storage.getItem(RECORDS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        const lastVer = storage.getItem(RECORDS_VER_KEY);
        if (lastVer !== APP_VERSION) {
          try { storage.setItem(RECORDS_BACKUP_KEY, raw); } catch (e) {}
          const { list, migrated } = migrateRecordArray(parsed);
          try {
            storage.setItem(RECORDS_STORAGE_KEY, JSON.stringify(list));
            storage.setItem(RECORDS_VER_KEY, APP_VERSION);
          } catch (e) {}
          return { records: list, migratedCount: migrated };
        }
        return { records: parsed, migratedCount: 0 };
      }
    }
  } catch (e) {}
  return { records: [], migratedCount: 0 };
}

export function saveRecordsToStorage(records, storage = globalThis.localStorage) {
  try {
    storage.setItem(RECORDS_STORAGE_KEY, JSON.stringify(records));
    storage.setItem(RECORDS_VER_KEY, APP_VERSION);
    return storage.getItem(RECORDS_STORAGE_KEY) !== null;
  } catch (e) {
    return false;
  }
}

export function saveDraftToStorage(state, storage = globalThis.localStorage) {
  try {
    storage.setItem(DRAFT_STORAGE_KEY, JSON.stringify({
      version: APP_VERSION,
      savedAt: Date.now(),
      state
    }));
    return true;
  } catch (e) {
    return false;
  }
}

export function loadDraftFromStorage(baseState, storage = globalThis.localStorage) {
  try {
    const raw = storage.getItem(DRAFT_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed && parsed.state && typeof parsed.state === 'object') {
      const merged = migrateLegacyHairState({ ...baseState, ...parsed.state });
      merged.styleDna = normalizeStyleDna(merged.styleDna);
      return merged;
    }
  } catch (e) {}
  return null;
}

export function loadStyleDnaLibraryFromStorage(storage = globalThis.localStorage) {
  try {
    const raw = storage.getItem(STYLE_DNA_LIBRARY_KEY);
    if (!raw) return [];
    const arr = JSON.parse(raw);
    return Array.isArray(arr) ? arr : [];
  } catch (e) {
    return [];
  }
}

export function saveStyleDnaLibraryToStorage(list, storage = globalThis.localStorage) {
  try {
    storage.setItem(STYLE_DNA_LIBRARY_KEY, JSON.stringify((Array.isArray(list) ? list : []).slice(0, 20)));
    return true;
  } catch (e) {
    return false;
  }
}

export function buildAutoRecordTitleCore(state, config) {
  if (state && state.duo && state.duo.enabled) {
    const charA = resolveDuoCharacter(state, 'A');
    const charB = resolveDuoCharacter(state, 'B');
    const labelA = charA.name && charA.name !== '現在のキャラ'
      ? charA.name
      : buildDuoCharacterSummaryCore(charA.data, config).split('・').slice(0, 2).join('');
    const labelB = charB.name && charB.name !== '未設定'
      ? charB.name
      : buildDuoCharacterSummaryCore(charB.data, config).split('・').slice(0, 2).join('');
    const inter = getDuoInteraction(state.duo.interaction);
    const layout = getDuoLayout(state.duo.layout);
    const ctxLabel = (inter && inter.label) || (layout && layout.label) || '2人';
    return `【2人】${labelA || 'キャラA'}×${labelB || 'キャラB'}（${ctxLabel}）`;
  }
  const shortLabel = (catKey, id) => {
    const lbl = findLabelFromConfig(config, catKey, id) || '';
    return lbl.replace(/（.*?）/g, '').trim();
  };
  const parts = [];
  const hair = [shortLabel('hairColor', state.hairColor), shortLabel('hairLength', state.hairLength)].filter(Boolean).join('');
  if (hair) parts.push(hair);
  const gender = shortLabel('gender', state.gender);
  if (gender) parts.push(gender);
  const outfit = shortLabel('outfit', state.outfit);
  const style = shortLabel('style', state.style);
  const bg = !state.whiteBg ? shortLabel('background', state.background) : '';
  if (state.step === 2 && outfit) parts.push(outfit);
  else if (state.step === 3 && bg) parts.push(bg);
  else if (outfit) parts.push(outfit);
  else if (style) parts.push(style);
  const core = parts.slice(0, 3).join('・');
  return core ? `${core} (Step${state.step})` : `Step${state.step} キャラ設定`;
}
