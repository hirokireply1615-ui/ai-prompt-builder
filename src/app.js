import {
  APP_VERSION,
  STORAGE_KEY,
  RECORDS_STORAGE_KEY,
  DRAFT_STORAGE_KEY,
  NEGATIVE_PACKS,
  DEFAULT_CONFIG
} from './data/defaultConfig.js';
import { hairSvg, outfitSvg, miniSvg, poseSvg, eyeSvg, faceSvg, bgSvg } from './data/svgHelpers.js';

// App State
let config = loadConfig();
let appState = {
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
  negativeText: config.defaultNegative,
  extractSteps: { 1: true, 2: true, 3: true },
  provisionalKeys: {},
  provisionalPrev: {},
  manualEdited: false,
  customPrefix: '',
  customSuffix: '',
  emitAspectRatio: true,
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
  }
};
const BLANK_APP_STATE = JSON.parse(JSON.stringify(appState));

function mergeWithDefaultConfig(saved) {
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
      merged.categories[catKey].items = merged.categories[catKey].items.map(it => {
        const d = defMap.get(it.id);
        return d ? { ...d, ...it, tagSdxl: it.tagSdxl || d.tagSdxl, presetLine: d.presetLine !== undefined ? d.presetLine : it.presetLine, presetFinish: d.presetFinish || it.presetFinish, genre: d.genre || it.genre, svg: d.svg || it.svg, swatch: it.swatch || d.swatch, swatches: it.swatches || d.swatches } : it;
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

  const existingPresetTitles = new Set((merged.presets || []).map(p => p.title));
  DEFAULT_CONFIG.presets.forEach(defPreset => {
    if (!existingPresetTitles.has(defPreset.title)) {
      merged.presets.push(JSON.parse(JSON.stringify(defPreset)));
    }
  });
  return merged;
}

function loadConfig() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      if (parsed && parsed.categories && parsed.presets) {
        if (parsed.version !== APP_VERSION) {
          try {
            localStorage.setItem(`${STORAGE_KEY}_backup_prev`, saved);
          } catch (e) {}
          const upgraded = mergeWithDefaultConfig(parsed);
          try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(upgraded));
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

let _storageWarnShown = false;
function notifyStorageError() {
  if (_storageWarnShown) return;
  _storageWarnShown = true;
  showToast('ブラウザ保存に失敗しました（容量上限・制限の可能性）。JSONバックアップをおすすめします', 'error');
}

function sanitizeImportedConfig(parsed) {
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
        if (/<script|on\w+\s*=|javascript:/i.test(item.svg)) {
          delete item.svg;
        }
      }
    });
  });
  return parsed;
}

function saveConfig() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(config));
  } catch (e) {
    notifyStorageError();
  }
}

function showToast(msg, type = 'success') {
  const container = document.getElementById('toast-container');
  const el = document.createElement('div');
  const bg = type === 'error' ? 'bg-rose-600' : 'bg-slate-900';
  el.className = `${bg} text-white text-xs sm:text-sm font-medium px-4 py-2.5 rounded-xl shadow-lg flex items-center gap-2 transition-all duration-200 pointer-events-auto`;
  el.textContent = msg;
  container.appendChild(el);
  if (typeof reactGuideToToast === 'function') reactGuideToToast(msg, type);
  setTimeout(() => {
    el.classList.add('opacity-0', 'translate-y-2');
    setTimeout(() => el.remove(), 200);
  }, 2600);
}

function copyText(text, successMsg) {
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(text).then(() => {
      showToast(successMsg);
    }).catch(() => fallbackCopy(text, successMsg));
  } else {
    fallbackCopy(text, successMsg);
  }
}

function fallbackCopy(text, successMsg) {
  const ta = document.createElement('textarea');
  ta.value = text;
  ta.style.position = 'fixed';
  ta.style.opacity = '0';
  document.body.appendChild(ta);
  ta.select();
  try {
    document.execCommand('copy');
    showToast(successMsg);
  } catch (e) {
    showToast('コピーに失敗しました', 'error');
  }
  ta.remove();
}

const LEGACY_HAIR_MAP = {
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
function migrateLegacyHairState(st) {
  if (!st) return st;
  const arrayKeys = ['finishing','texture','composition','hairArrange','hairTexture','hairAnime','eyes','eyePupil','eyeColor','pose','mangaMarks','outfitParts','outfitBottom','outfitGear','outfitMaterial','charTraits','heldItem','motionCue','lighting','effect'];
  arrayKeys.forEach(k => { if (!Array.isArray(st[k])) st[k] = []; });
  if (!st.step1OutfitMode) st.step1OutfitMode = 'fixed';
  if (st.extendedMode === undefined) st.extendedMode = false;
  if (st.autoEnrich === undefined) st.autoEnrich = true;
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

function findLabel(catKey, id) {
  const cat = config.categories[catKey];
  if (!cat || !id) return '';
  const found = cat.items.find(i => i.id === id);
  return found ? found.label : '';
}

function buildJapaneseRecipe() {
  const ex = appState.extractSteps || { 1: true, 2: true, 3: true };
  const isOnlyStep1 = ex[1] && !ex[2] && !ex[3];
  const groups = [];
  const labelsOf = (catKey, val) => (Array.isArray(val) ? val : [val]).map(id => findLabel(catKey, id)).filter(Boolean);
  if (appState.styleDna && appState.styleDna.enabled && appState.styleDna.parsed && typeof getActiveDnaAxesLabels === 'function') {
    const activeAxesLabels = getActiveDnaAxesLabels(appState.styleDna);
    groups.push(`【スタイルJSON固定】${appState.styleDna.name || 'カスタム'}（${activeAxesLabels.join('・') || '軸なし'}）`);
  }

  if (ex[1]) {
    const sLabels = [
      ...labelsOf('style', appState.style),
      ...labelsOf('linework', appState.linework),
      ...labelsOf('shadingBoundary', appState.shadingBoundary),
      ...labelsOf('proportion', appState.proportion)
    ];
    if (isOnlyStep1 && appState.sheetMode) sLabels.unshift(findLabel('sheetMode', appState.sheetMode));
    if (sLabels.length) groups.push(`【画風】${sLabels.join('・')}`);

    const cLabels = [
      ...labelsOf('gender', appState.gender),
      ...labelsOf('hairColor', appState.hairColor),
      ...labelsOf('hairLength', appState.hairLength),
      ...labelsOf('hairBangs', appState.hairBangs),
      ...labelsOf('hairArrange', appState.hairArrange),
      ...labelsOf('eyeColor', appState.eyeColor),
      ...labelsOf('ageGroup', appState.ageGroup),
      ...labelsOf('bodyType', appState.bodyType),
      ...labelsOf('facialHair', appState.facialHair),
      ...labelsOf('charTraits', appState.charTraits),
      ...labelsOf('eyePupil', appState.eyePupil),
      ...labelsOf('eyebrowShape', appState.eyebrowShape),
      ...labelsOf('mouthMakeup', appState.mouthMakeup)
    ];
    if (cLabels.length) groups.push(`【キャラ】${cLabels.join('・')}`);
  }
  if (ex[2]) {
    const aLabels = [
      ...labelsOf('composition', appState.composition),
      ...labelsOf('expression', appState.expression),
      ...labelsOf('mangaMarks', appState.mangaMarks),
      ...labelsOf('pose', appState.pose),
      ...labelsOf('outfit', appState.outfit),
      ...labelsOf('outfitParts', appState.outfitParts),
      ...labelsOf('outfitBottom', appState.outfitBottom),
      ...labelsOf('outfitGear', appState.outfitGear),
      ...labelsOf('outfitMaterial', appState.outfitMaterial),
      ...labelsOf('heldItem', appState.heldItem),
      ...labelsOf('colorPalette', appState.colorPalette)
    ];
    if (aLabels.length) groups.push(`【演技・衣装】${aLabels.join('・')}`);
  } else if (isOnlyStep1) {
    const st1Outfit = (appState.step1OutfitMode === 'selected' && appState.outfit) ? findLabel('outfit', appState.outfit) : 'シンプル固定服';
    groups.push(`【基本衣装】${st1Outfit}`);
  }
  if (ex[3]) {
    const bgLabels = appState.whiteBg
      ? ['白背景']
      : [
          ...labelsOf('background', appState.background),
          ...labelsOf('lighting', appState.lighting),
          ...labelsOf('effect', appState.effect),
          ...(appState.atmosphereFilter && typeof ATMOSPHERE_FILTERS !== 'undefined' && ATMOSPHERE_FILTERS[appState.atmosphereFilter] ? [ATMOSPHERE_FILTERS[appState.atmosphereFilter].label.replace(/^[^\wぁ-んァ-ヶ一-龥]+\s*/, '')] : [])
        ];
    if (bgLabels.length) groups.push(`【背景・光】${bgLabels.join('・')}`);
  } else if (isOnlyStep1) {
    groups.push('【背景】白背景');
  }
  if (appState.aspectRatio) {
    const arLbl = findLabel('aspectRatio', appState.aspectRatio);
    if (arLbl) groups.push(`【比率】${arLbl}`);
  }
  if (appState.customPrefix && appState.customPrefix.trim()) groups.push(`【先頭追記】${appState.customPrefix.trim()}`);
  if (appState.customSuffix && appState.customSuffix.trim()) groups.push(`【末尾追記】${appState.customSuffix.trim()}`);
  return groups.join(' ／ ') || '項目を選択するとここに日本語の要約が表示されます';
}

function findRawTag(catKey, id) {
  const cat = config.categories[catKey];
  if (!cat || !id) return '';
  const item = cat.items.find(i => i.id === id);
  if (!item) return '';
  if (appState.modelDialect === 'sdxl_nai' && item.tagSdxl) return item.tagSdxl;
  return item.tag;
}

function applyWeightFormat(rawTag, weight, dialect) {
  if (!rawTag || !weight || weight === 1) return rawTag;
  if (dialect === 'sdxl_nai') {
    return `(${rawTag}:${weight})`;
  }
  if (weight >= 1.3) return `strongly emphasized ${rawTag}`;
  if (weight > 1.0) return `prominently featuring ${rawTag}`;
  return `subtle hint of ${rawTag}`;
}

function findTag(catKey, id) {
  const raw = findRawTag(catKey, id);
  if (!raw) return '';
  const w = (appState.tagWeights && appState.tagWeights[`${catKey}:${id}`]) || 1;
  return applyWeightFormat(raw, w, appState.modelDialect || 'gemini_flux');
}

let activeOutfitGenre = 'all';
let activeBgGenre = 'all';
let activePoseGenre = 'all';
const expandedChipGroups = new Set();

const COMPATIBILITY_CONFLICTS = [
  {
    when: (s) => (s.pose || []).some(id => ['ps1', 'ps2', 'ps3', 'ps4', 'ps8', 'ps13', 'ps15', 'ps19', 'ps30', 'ps33', 'ps35', 'ps36', 'ps37', 'ps39', 'ps42'].includes(id)),
    targetCat: 'heldItem',
    targetIds: ['hi1', 'hi2', 'hi3', 'hi4', 'hi5', 'hi6', 'hi7', 'hi8', 'hi9', 'hi12', 'hi13', 'hi14', 'hi15', 'hi16', 'hi17', 'hi18', 'hi19', 'hi20', 'hi21', 'hi22', 'hi23', 'hi24', 'hi25', 'hi26', 'hi27', 'hi28', 'hi29', 'hi30'],
    reason: '両手や片手を使うポーズに別の持ち物を重ねると、腕が3本になる破綻（例：楽器を弾きながら剣を持つ等）が起きやすいです'
  },
  {
    when: (s) => (s.composition || []).some(id => id === 'cp1' || id === 'cp12'),
    targetCat: 'eyePupil',
    targetIds: ['ep1', 'ep2', 'ep3', 'ep4', 'ep5', 'ep6'],
    reason: '全身／広大情景の引き構図では、瞳の細部指定（Detail Cramming）がプロポーション崩れの原因になりやすいです'
  },
  {
    when: (s) => (s.composition || []).some(id => id === 'cp1' || id === 'cp12'),
    targetCat: 'eyelashShape',
    targetIds: ['els1', 'els2', 'els3', 'els4'],
    reason: '全身／広大情景の引き構図では、まつ毛の細部指定が顔の破綻を招きやすいです'
  },
  {
    when: (s) => s.aspectRatio === 'ar_portrait',
    targetCat: 'composition',
    targetIds: ['cp12'],
    reason: '縦長のアスペクト比に「広大情景＋小キャラ」を合わせると上下に切れやすくなります'
  },
  {
    when: (s) => s.aspectRatio === 'ar_portrait',
    targetCat: 'negativeSpace',
    targetIds: ['wide_env'],
    reason: '縦長のアスペクト比に「広大な風景＋小キャラ」は比率が食い違いやすいです'
  },
  {
    when: (s) => s.style === 'st1' || s.shadingBoundary === 'sb1',
    targetCat: 'shadingBoundary',
    targetIds: ['sb2', 'sb6'],
    reason: '「くっきり2値影」と「柔らかグラデ／水彩エッジ」は陰影境界が食い合います'
  },
  {
    when: (s) => s.style === 'st1' || s.shadingBoundary === 'sb1',
    targetCat: 'style',
    targetIds: ['st5', 'st9'],
    reason: '「くっきり2値影」と水彩・鉛筆スケッチは塗りの質感が食い合います'
  },
  {
    when: (s) => s.shadingBoundary === 'sb2' || s.style === 'st5' || s.style === 'st9',
    targetCat: 'shadingBoundary',
    targetIds: ['sb1'],
    reason: '「柔らかグラデ／水彩」と「くっきり2値影」は境界表現が食い合います'
  },
  {
    when: (s) => s.linework === 'lw1' || s.style === 'st8',
    targetCat: 'linework',
    targetIds: ['lw2', 'lw3', 'lw7', 'lw8'],
    reason: '「主線なし」と「木炭／Gペン／太線／毛筆の主線」は輪郭方針が競合します'
  },
  {
    when: (s) => ['lw2', 'lw3', 'lw7', 'lw8'].includes(s.linework),
    targetCat: 'linework',
    targetIds: ['lw1'],
    reason: '「木炭／Gペン／太線／毛筆の主線」と「主線なし」は輪郭方針が競合します'
  },
  {
    when: (s) => s.style === 'st7' || s.deliverable === 'dv4',
    targetCat: 'linework',
    targetIds: ['lw4', 'lw5'],
    reason: '「モノクロ漫画」と「色トレス線」は色設計が食い合います（Gペン主線推奨）'
  },
  {
    when: (s) => s.proportion === 'pr3',
    targetCat: 'bodyType',
    targetIds: ['bt4', 'bt12'],
    reason: '「ちびキャラSD(2.5〜3頭身)」と長身・モデル体型は比率が崩れやすくなります'
  },
  {
    when: (s) => ['bt4', 'bt12'].includes(s.bodyType),
    targetCat: 'proportion',
    targetIds: ['pr3'],
    reason: '長身・モデル体型の体格指定と「ちびキャラSD」は頭身比率が食い合います'
  },
  {
    when: (s) => s.proportion === 'pr3',
    targetCat: 'ageGroup',
    targetIds: ['ag5', 'ag6'],
    reason: '「ちびキャラSD」と中年・高齢指定を組み合わせるとデフォルメ度が揺らぎやすくなります'
  },
  {
    when: (s) => s.ageGroup === 'ag1',
    targetCat: 'facialHair',
    targetIds: ['fh1', 'fh2', 'fh3', 'fh4', 'fh5', 'fh6', 'fh7'],
    reason: '「幼児・子ども」とヒゲ指定は年齢イメージが食い合います'
  },
  {
    when: (s) => Boolean(s.facialHair),
    targetCat: 'ageGroup',
    targetIds: ['ag1'],
    reason: 'ヒゲ指定と「幼児・子ども」は年齢イメージが食い合います'
  },
  {
    when: (s) => s.gaze === 'gz1',
    targetCat: 'pose',
    targetIds: ['ps31', 'ps14', 'ps15'],
    reason: '「カメラを見る（正面固定）」と外を向く／没頭ポーズは視線が食い合います'
  },
  {
    when: (s) => (s.pose || []).some(id => ['ps31', 'ps14', 'ps15'].includes(id)),
    targetCat: 'gaze',
    targetIds: ['gz1'],
    reason: '外を向く／没頭ポーズと「カメラを見る（正面固定）」は視線が食い合います'
  },
  {
    when: (s) => (s.composition || []).includes('cp16'),
    targetCat: 'gaze',
    targetIds: ['gz1'],
    reason: '「横顔（サイドプロファイル）」と「カメラを見る（正面固定）」は顔の向きが食い合います'
  },
  {
    when: (s) => (s.composition || []).includes('cp11'),
    targetCat: 'lens',
    targetIds: ['ln4'],
    reason: '「超接写」と「全身両足まで収める」は距離指定が矛盾します'
  },
  {
    when: (s) => s.lens === 'ln4',
    targetCat: 'composition',
    targetIds: ['cp11'],
    reason: '「全身両足まで収める」と「超接写」は距離指定が矛盾します'
  },
  {
    when: (s) => (s.composition || []).includes('cp12'),
    targetCat: 'lens',
    targetIds: ['ln3'],
    reason: '「広大情景＋小キャラ」と「85mm中望遠ボケ」は遠近の意図が食い合います'
  },
  {
    when: (s) => s.style === 'st8',
    targetCat: 'texture',
    targetIds: ['tx1', 'tx2', 'tx7'],
    reason: '「主線なし・絵本フラット」にリアルな肌毛穴・泥汚れ・金属微細傷を加えると質感が混濁します'
  },
  {
    when: (s) => s.style === 'st12' || s.style === 'st16',
    targetCat: 'lighting',
    targetIds: ['lt5'],
    reason: '高コントラストのダーク・黒ベタ画風と「明るい自然光」は明暗方針が食い合います'
  }
];

function getConflictReason(catKey, itemId) {
  for (const rule of COMPATIBILITY_CONFLICTS) {
    if (rule.targetCat === catKey && rule.targetIds.includes(itemId) && rule.when(appState)) {
      return rule.reason;
    }
  }
  return '';
}

function getActiveConflicts() {
  const found = [];
  const seen = new Set();
  COMPATIBILITY_CONFLICTS.forEach(rule => {
    if (!rule.when(appState)) return;
    const val = appState[rule.targetCat];
    const selectedIds = Array.isArray(val) ? val : (val ? [val] : []);
    selectedIds.forEach(id => {
      if (rule.targetIds.includes(id)) {
        const key = `${rule.targetCat}:${id}`;
        if (!seen.has(key)) {
          seen.add(key);
          found.push({ catKey: rule.targetCat, itemId: id, reason: rule.reason });
        }
      }
    });
  });
  return found;
}

const STANDARD_STYLE_MAP = {
  st1: { linework: 'lw4', shadingBoundary: 'sb1', proportion: 'pr1', finishing: [] },
  st2: { linework: 'lw4', shadingBoundary: 'sb2', proportion: 'pr1', finishing: [] },
  st3: { linework: 'lw3', shadingBoundary: 'sb3', proportion: 'pr2', finishing: [] },
  st4: { linework: 'lw2', shadingBoundary: 'sb3', proportion: 'pr2', finishing: ['fn1'] },
  st5: { linework: 'lw2', shadingBoundary: 'sb2', proportion: 'pr1', finishing: ['fn1'] },
  st6: { linework: 'lw4', shadingBoundary: 'sb1', proportion: 'pr1', finishing: ['fn2'] },
  st7: { linework: 'lw3', shadingBoundary: 'sb4', proportion: 'pr1', finishing: [] },
  st8: { linework: 'lw1', shadingBoundary: 'sb1', proportion: 'pr6', finishing: ['fn3'] },
  st9: { linework: 'lw2', shadingBoundary: 'sb2', proportion: 'pr1', finishing: ['fn1'] },
  st10: { linework: 'lw3', shadingBoundary: 'sb4', proportion: 'pr2', finishing: ['fn3'] },
  st11: { linework: 'lw4', shadingBoundary: 'sb1', proportion: 'pr1', finishing: [] },
  st12: { linework: 'lw3', shadingBoundary: 'sb4', proportion: 'pr2', finishing: [] },
  st13: { linework: 'lw3', shadingBoundary: 'sb3', proportion: 'pr2', finishing: [] },
  st14: { linework: 'lw4', shadingBoundary: 'sb2', proportion: 'pr2', finishing: [] },
  st15: { linework: 'lw3', shadingBoundary: 'sb1', proportion: 'pr2', finishing: [] },
  st16: { linework: 'lw3', shadingBoundary: 'sb4', proportion: 'pr2', finishing: [] },
  st17: { linework: 'lw3', shadingBoundary: 'sb4', proportion: 'pr4', finishing: [] },
  st18: { linework: 'lw2', shadingBoundary: 'sb2', proportion: 'pr1', finishing: ['fn1'] },
  st19: { linework: 'lw4', shadingBoundary: 'sb2', proportion: 'pr2', finishing: [] }
};

const STANDARD_BG_GENRE_MAP = {
  fantasy: { lighting: ['lt3', 'lt1'], foreground: 'fg1' },
  sf: { lighting: ['lt4'], foreground: 'fg2' },
  japanese: { lighting: ['lt2', 'lt8'], foreground: 'fg3' },
  modern: { lighting: ['lt6', 'lt8'], foreground: 'fg4' },
  nature: { lighting: ['lt10', 'lt3'], foreground: 'fg1' },
  battle: { lighting: ['lt1', 'lt7'], foreground: 'fg3' },
  space: { lighting: ['lt1'], foreground: 'fg2' }
};

function isProvisionalKey(stateKey) {
  return Boolean(appState.provisionalKeys && appState.provisionalKeys[stateKey]);
}

function applyStandardSet(updates, label) {
  if (!appState.provisionalKeys) appState.provisionalKeys = {};
  if (!appState.provisionalPrev) appState.provisionalPrev = {};
  let applied = 0;

  Object.entries(updates).forEach(([key, val]) => {
    const current = appState[key];
    const isEmpty = Array.isArray(current) ? current.length === 0 : !current;
    if (!isEmpty && !appState.provisionalKeys[key]) return; // 手動確定済みは上書きしない
    if (!(key in appState.provisionalPrev)) {
      appState.provisionalPrev[key] = Array.isArray(current) ? [...current] : current;
    }
    appState[key] = Array.isArray(val) ? [...val] : val;
    if ((Array.isArray(val) && val.length > 0) || (!Array.isArray(val) && Boolean(val))) {
      appState.provisionalKeys[key] = true;
      applied++;
    } else {
      delete appState.provisionalKeys[key];
    }
  });

  appState.manualEdited = false;
  renderAll();
  if (applied > 0) {
    showToast(`${label}の相性良い項目を ${applied} 件「仮セット」しました（確定済みは保持）`);
  } else {
    showToast('対象項目はすでに手動選択済みのため上書きしませんでした');
  }
}

function updateProvisionalBar() {
  const bar = document.getElementById('provisional-bar');
  const txt = document.getElementById('provisional-bar-text');
  if (!bar || !txt) return;
  const keys = Object.keys(appState.provisionalKeys || {}).filter(k => appState.provisionalKeys[k]);
  if (keys.length === 0) {
    bar.classList.add('hidden');
    return;
  }
  const keyLabel = {
    linework: '線', shadingBoundary: '塗り境界', proportion: '頭身',
    finishing: '仕上げ', lighting: '照明', foreground: '手前ボケ'
  };
  bar.classList.remove('hidden');
  txt.textContent = `仮セット中（${keys.map(k => keyLabel[k] || k).join('・')}）`;
}

function applyCategorySelection(catKey, stateKey, item, isRadioSelect) {
  const cat = config.categories[catKey];
  if (!cat) return;
  let autoUnlockedWhiteBg = false;

  if (cat.multi) {
    if (!Array.isArray(appState[stateKey])) appState[stateKey] = [];
    let arr = appState[stateKey];
    const idx = arr.indexOf(item.id);
    if (idx >= 0) {
      arr.splice(idx, 1);
      if (catKey === 'eyes' && item.id === 'ey4' && Array.isArray(appState.eyeColor) && appState.eyeColor.length > 1) {
        appState.eyeColor = [appState.eyeColor[0]];
      }
    } else {
      if (Array.isArray(cat.exclusiveGroups)) {
        cat.exclusiveGroups.forEach(group => {
          if (group.includes(item.id)) {
            arr = arr.filter(id => !group.includes(id));
          }
        });
      }
      if (catKey === 'eyeColor') {
        const isOddEyes = Array.isArray(appState.eyes) && appState.eyes.includes('ey4');
        const maxColors = isOddEyes ? 2 : 1;
        if (arr.length >= maxColors) {
          arr = arr.slice(arr.length - (maxColors - 1));
        }
      }
      arr.push(item.id);
      appState[stateKey] = arr;
      if ((catKey === 'lighting') && appState.whiteBg) {
        appState.whiteBg = false;
        whiteBgManualOverride = true;
        autoUnlockedWhiteBg = true;
      }
    }
  } else {
    const nextVal = isRadioSelect ? item.id : ((appState[stateKey] === item.id) ? '' : item.id);
    if (catKey === 'ageGroup' && appState.extendedMode && (nextVal === 'ag1' || nextVal === 'ag2')) {
      showToast('拡張モードON中は未成年年齢区分を選択できません', 'error');
      return;
    }
    appState[stateKey] = nextVal;
    if (catKey === 'style' && nextVal) {
      if (item.presetLine !== undefined) appState.linework = item.presetLine;
      if (Array.isArray(item.presetFinish)) appState.finishing = [...item.presetFinish];
      appState.shadingBoundary = item.presetShading || '';
    }
    if (catKey === 'gaze' && nextVal === 'gz1' && appState.candidGaze) {
      appState.candidGaze = false;
      const chkCg = document.getElementById('chk-candid-gaze');
      if (chkCg) chkCg.checked = false;
    }
    if ((catKey === 'background' || catKey === 'foreground') && nextVal && appState.whiteBg) {
      appState.whiteBg = false;
      whiteBgManualOverride = true;
      autoUnlockedWhiteBg = true;
    }
  }

  if (appState.provisionalKeys && appState.provisionalKeys[stateKey]) {
    delete appState.provisionalKeys[stateKey];
    if (appState.provisionalPrev) delete appState.provisionalPrev[stateKey];
  }
  if (autoUnlockedWhiteBg) {
    showToast('「白背景固定」を解除し、選択した背景・光を反映しました');
  }
  appState.manualEdited = false;
  renderAll();
}

function renderChips(containerId, catKey, stateKey, activeColorClass, options = {}) {
  const container = document.getElementById(containerId);
  const cat = config.categories[catKey];
  if (!container || !cat) return;

  container.innerHTML = '';
  const useRadio = Boolean(options.radio && !cat.multi);
  const useTile = Boolean(options.tile);
  const limit = options.limit || 0;
  const genreFilter = options.genreFilter || 'all';

  if (useTile) {
    container.className = 'grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2';
  } else {
    container.className = 'flex flex-wrap gap-1.5';
  }

  if (useRadio) {
    const noneSelected = !appState[stateKey];
    const noneLabel = document.createElement('label');
    if (useTile) {
      noneLabel.className = `relative flex flex-col items-center justify-center text-center gap-1 p-2 rounded-xl text-[11px] font-medium border cursor-pointer transition-all select-none min-h-[68px] ${
        noneSelected
          ? 'bg-slate-700 border-slate-700 text-white shadow-sm'
          : 'bg-white border-slate-200 text-slate-500 hover:bg-slate-50'
      }`;
      noneLabel.innerHTML = `<input type="radio" name="radio_${catKey}" value="" class="sr-only" ${noneSelected ? 'checked' : ''} /><span class="w-7 h-7 rounded-full border border-dashed border-current opacity-50 flex items-center justify-center text-[10px]">—</span><span class="leading-tight">指定なし</span>`;
    } else {
      noneLabel.className = `inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium border cursor-pointer transition-all select-none ${
        noneSelected
          ? 'bg-slate-700 border-slate-700 text-white shadow-sm'
          : 'bg-white border-slate-200 text-slate-500 hover:bg-slate-50'
      }`;
      noneLabel.innerHTML = `<input type="radio" name="radio_${catKey}" value="" class="w-3 h-3 accent-current" ${noneSelected ? 'checked' : ''} /><span>指定なし</span>`;
    }
    noneLabel.querySelector('input').addEventListener('change', () => {
      appState[stateKey] = '';
      appState.manualEdited = false;
      renderAll();
    });
    container.appendChild(noneLabel);
  }

  const visibleItems = [];
  cat.items.forEach(item => {
    const isSelected = cat.multi
      ? Array.isArray(appState[stateKey]) && appState[stateKey].includes(item.id)
      : appState[stateKey] === item.id;
    if (item.extendedOnly && !appState.extendedMode) return;
    if (catKey === 'ageGroup' && appState.extendedMode && (item.id === 'ag1' || item.id === 'ag2')) return;
    if (genreFilter !== 'all' && item.genre && item.genre !== genreFilter && !isSelected) return;
    visibleItems.push({ item, isSelected });
  });

  const excludeIds = new Set(options.excludeIds || []);
  const filteredVisible = excludeIds.size ? visibleItems.filter(e => !excludeIds.has(e.item.id)) : visibleItems;
  const isExpanded = expandedChipGroups.has(containerId);
  let renderedList = filteredVisible;
  let hiddenCount = 0;
  if (!options.subGroups && limit > 0 && !isExpanded && filteredVisible.length > limit) {
    const kept = [];
    filteredVisible.forEach((entry, idx) => {
      if (idx < limit || entry.isSelected) kept.push(entry);
    });
    hiddenCount = filteredVisible.length - kept.length;
    renderedList = kept;
  }

  const renderOneChip = (targetContainer, { item, isSelected }) => {
    const conflictReason = getConflictReason(catKey, item.id);
    const isProvisional = isSelected && isProvisionalKey(stateKey);
    const swatchHtml = item.swatches
      ? `<span class="inline-flex items-center -space-x-1 shrink-0">${item.swatches.map(c => `<span class="w-2.5 h-2.5 rounded-full border border-black/20" style="background:${c}"></span>`).join('')}</span>`
      : (item.swatch
        ? `<span class="w-3 h-3 rounded-full border border-black/15 shrink-0" style="background:${item.swatch}"></span>`
        : '');

    const svgTileHtml = item.svg
      ? `<span class="inline-flex items-center justify-center [&_svg]:w-8 [&_svg]:h-8">${item.svg}</span>`
      : '';

    const warnBadgeTile = conflictReason ? `<span class="absolute top-1 right-1 px-1 rounded bg-amber-500 text-white text-[9px] font-bold leading-tight" title="${escapeHtml(conflictReason)}">⚠</span>` : '';
    const provBadgeTile = isProvisional ? `<span class="absolute top-1 left-1 px-1 rounded bg-sky-600 text-white text-[9px] font-bold leading-tight">仮</span>` : '';
    const warnBadgeInline = conflictReason ? `<span class="ml-0.5 text-amber-600 text-[10px] font-bold" title="${escapeHtml(conflictReason)}">⚠</span>` : '';
    const provBadgeInline = isProvisional ? `<span class="ml-0.5 px-1 rounded bg-sky-600 text-white text-[9px] font-bold">仮</span>` : '';

    const titleText = conflictReason ? `⚠ ${conflictReason}\n${item.tag}` : item.tag;
    const selClass = isProvisional
      ? `${activeColorClass} border-dashed ring-2 ring-sky-400/80 shadow-sm`
      : `${activeColorClass} shadow-sm${conflictReason ? ' ring-2 ring-amber-400' : ''}`;
    const unselClass = conflictReason
      ? 'bg-amber-50/70 border-amber-400 text-amber-950 hover:bg-amber-100/80'
      : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50 hover:border-slate-300';

    if (useRadio) {
      const lbl = document.createElement('label');
      lbl.title = titleText;
      if (useTile) {
        lbl.className = `relative flex flex-col items-center justify-center text-center gap-1.5 p-2 rounded-xl text-[11px] font-medium border cursor-pointer transition-all select-none min-h-[68px] ${
          isSelected ? selClass : unselClass
        }`;
        lbl.innerHTML = `${provBadgeTile}${warnBadgeTile}<input type="radio" name="radio_${catKey}" value="${escapeHtml(item.id)}" class="sr-only" ${isSelected ? 'checked' : ''} />${svgTileHtml || swatchHtml}<span class="leading-tight line-clamp-2">${escapeHtml(item.label)}</span>`;
      } else {
        lbl.className = `inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium border cursor-pointer transition-all select-none ${
          isSelected ? selClass : unselClass
        }`;
        lbl.innerHTML = `<input type="radio" name="radio_${catKey}" value="${escapeHtml(item.id)}" class="w-3 h-3 accent-current" ${isSelected ? 'checked' : ''} />${item.svg || ''}${swatchHtml}<span>${escapeHtml(item.label)}</span>${provBadgeInline}${warnBadgeInline}`;
      }
      lbl.querySelector('input').addEventListener('change', () => {
        applyCategorySelection(catKey, stateKey, item, true);
      });
      targetContainer.appendChild(lbl);
    } else {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.title = titleText;
      if (useTile) {
        btn.className = `relative flex flex-col items-center justify-center text-center gap-1.5 p-2 rounded-xl text-[11px] font-medium border transition-all min-h-[68px] ${
          isSelected ? selClass : unselClass
        }`;
        btn.innerHTML = `${provBadgeTile}${warnBadgeTile}${svgTileHtml || swatchHtml}<span class="leading-tight line-clamp-2">${escapeHtml(item.label)}</span>`;
      } else {
        btn.className = `inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium border transition-all ${
          isSelected ? selClass : unselClass
        }`;
        if (item.svg) {
          btn.innerHTML = `${item.svg}<span>${escapeHtml(item.label)}</span>${provBadgeInline}${warnBadgeInline}`;
        } else if (swatchHtml) {
          btn.innerHTML = `${swatchHtml}<span>${escapeHtml(item.label)}</span>${provBadgeInline}${warnBadgeInline}`;
        } else {
          btn.innerHTML = `<span>${escapeHtml(item.label)}</span>${provBadgeInline}${warnBadgeInline}`;
        }
      }

      btn.addEventListener('click', () => {
        applyCategorySelection(catKey, stateKey, item, false);
      });
      targetContainer.appendChild(btn);
    }
  };

  if (Array.isArray(options.subGroups) && options.subGroups.length > 0) {
    container.className = 'space-y-2.5';
    const usedIds = new Set();
    options.subGroups.forEach(sg => {
      const sgSet = new Set(sg.ids || []);
      const sgEntries = filteredVisible.filter(e => sgSet.has(e.item.id));
      if (!sgEntries.length) return;
      sgEntries.forEach(e => usedIds.add(e.item.id));
      const wrap = document.createElement('div');
      const lbl = document.createElement('div');
      lbl.className = 'text-[10px] font-bold text-slate-500 mb-1';
      lbl.textContent = sg.label;
      const grid = document.createElement('div');
      grid.className = useTile ? 'grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2' : 'flex flex-wrap gap-1.5';
      sgEntries.forEach(entry => renderOneChip(grid, entry));
      wrap.appendChild(lbl);
      wrap.appendChild(grid);
      container.appendChild(wrap);
    });
    const leftovers = filteredVisible.filter(e => !usedIds.has(e.item.id));
    if (leftovers.length > 0) {
      const wrap = document.createElement('div');
      const lbl = document.createElement('div');
      lbl.className = 'text-[10px] font-bold text-slate-500 mb-1';
      lbl.textContent = 'その他';
      const grid = document.createElement('div');
      grid.className = useTile ? 'grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2' : 'flex flex-wrap gap-1.5';
      leftovers.forEach(entry => renderOneChip(grid, entry));
      wrap.appendChild(lbl);
      wrap.appendChild(grid);
      container.appendChild(wrap);
    }
  } else {
    renderedList.forEach(entry => renderOneChip(container, entry));
  }

  if (limit > 0 && (hiddenCount > 0 || (isExpanded && visibleItems.length > limit))) {
    const toggleBtn = document.createElement('button');
    toggleBtn.type = 'button';
    toggleBtn.className = `${useTile ? 'col-span-full' : 'w-full'} mt-0.5 py-1.5 px-3 rounded-lg border border-dashed border-slate-300 bg-slate-50/70 hover:bg-slate-100 text-[11px] font-semibold text-slate-600 transition-colors`;
    toggleBtn.textContent = isExpanded
      ? '▲ 定番の選択肢のみに戻す'
      : `＋ 他のバリエーション（あと ${hiddenCount} 個）を見る`;
    toggleBtn.addEventListener('click', () => {
      if (isExpanded) expandedChipGroups.delete(containerId);
      else expandedChipGroups.add(containerId);
      renderAll();
    });
    container.appendChild(toggleBtn);
  }
}

function updateModelDialectOptions() {
  const sel = document.getElementById('select-model-dialect');
  const notice = document.getElementById('extended-model-notice');
  if (!sel) return;
  const isExt = Boolean(appState.extendedMode);
  Array.from(sel.options).forEach(opt => {
    const base = opt.getAttribute('data-base-label') || opt.textContent;
    const blocked = isExt && opt.value !== 'sdxl_nai';
    opt.disabled = blocked;
    opt.textContent = blocked ? `${base}（拡張モード時は選択不可）` : base;
  });
  if (isExt && appState.modelDialect !== 'sdxl_nai') {
    appState.modelDialect = 'sdxl_nai';
  }
  sel.value = appState.modelDialect || 'gemini_flux';
  if (notice) notice.classList.toggle('hidden', !isExt);
}

function clearExtendedSelections() {
  Object.entries(config.categories).forEach(([catKey, cat]) => {
    const extIds = new Set(cat.items.filter(i => i.extendedOnly).map(i => i.id));
    if (extIds.size === 0) return;
    const val = appState[catKey];
    if (Array.isArray(val)) {
      appState[catKey] = val.filter(id => !extIds.has(id));
    } else if (typeof val === 'string' && extIds.has(val)) {
      appState[catKey] = '';
    }
  });
}

function getStep1Parts() {
  const dialect = appState.modelDialect || 'gemini_flux';
  const useQualityTags = (dialect === 'sdxl_nai');
  const ex = appState.extractSteps || { 1: true, 2: true, 3: true };
  const isOnlyStep1 = ex[1] && !ex[2] && !ex[3];

  const b1Parts = [];
  // When Step 1 only, place sheetMode at the very front for strong layout adherence
  if (isOnlyStep1 && appState.sheetMode) {
    b1Parts.push(findTag('sheetMode', appState.sheetMode));
  }
  if (appState.deliverable && !isOnlyStep1) {
    // Skip "character design sheet" deliverable when Step 3 full-scene is included
    if (!(ex[3] && appState.deliverable === 'dv1')) {
      b1Parts.push(findTag('deliverable', appState.deliverable));
    }
  }
  if (appState.extendedMode && !['ag1', 'ag2'].includes(appState.ageGroup)) {
    b1Parts.push('nsfw');
  }
  if (useQualityTags && appState.baseQuality && config.baseQuality) {
    b1Parts.push(config.baseQuality);
  }
  const _dnaCompiled1 = (typeof compileStyleDna === 'function') ? compileStyleDna(appState.styleDna, dialect) : null;
  const _dnaStyleLocked = Boolean(_dnaCompiled1 && isDnaLocked('style'));
  const _dnaColorLocked = Boolean(_dnaCompiled1 && isDnaLocked('color'));
  if (_dnaStyleLocked && _dnaCompiled1.styleText) {
    b1Parts.push(_dnaCompiled1.styleText);
  } else {
    if (appState.style) b1Parts.push(findTag('style', appState.style));
    if (appState.linework) b1Parts.push(findTag('linework', appState.linework));
    if (appState.shadingBoundary) b1Parts.push(findTag('shadingBoundary', appState.shadingBoundary));
    (appState.finishing || []).forEach(id => {
      const t = findTag('finishing', id);
      if (t) b1Parts.push(t);
    });
  }
  if (appState.proportion) b1Parts.push(findTag('proportion', appState.proportion));
  if (appState.styleExtra.trim()) b1Parts.push(appState.styleExtra.trim());
  if (_dnaColorLocked && _dnaCompiled1.colorText) {
    b1Parts.push(_dnaCompiled1.colorText);
  }

  const b3Parts = [];
  if (appState.gender) b3Parts.push(findTag('gender', appState.gender));
  if (appState.hairColor) b3Parts.push(findTag('hairColor', appState.hairColor));
  if (appState.hairColorPattern) b3Parts.push(findTag('hairColorPattern', appState.hairColorPattern));
  if (appState.hairSheen) b3Parts.push(findTag('hairSheen', appState.hairSheen));
  if (appState.hairSide) {
    const hsTag = findTag('hairSide', appState.hairSide);
    if (hsTag) b3Parts.push(`asymmetrical hair accent on ${hsTag}`);
  }
  if (appState.hairLength) b3Parts.push(findTag('hairLength', appState.hairLength));
  (appState.hairTexture || []).forEach(id => { const t = findTag('hairTexture', id); if (t) b3Parts.push(t); });
  if (appState.hairBangs) b3Parts.push(findTag('hairBangs', appState.hairBangs));
  (appState.hairArrange || []).forEach(id => { const t = findTag('hairArrange', id); if (t) b3Parts.push(t); });
  (appState.hairAnime || []).forEach(id => { const t = findTag('hairAnime', id); if (t) b3Parts.push(t); });
  appState.eyes.forEach(id => {
    const t = findTag('eyes', id);
    if (t) b3Parts.push(t);
  });
  (appState.eyePupil || []).forEach(id => {
    const t = findTag('eyePupil', id);
    if (t) b3Parts.push(t);
  });
  (appState.eyeColor || []).forEach(id => {
    const t = findTag('eyeColor', id);
    if (t) b3Parts.push(t);
  });
  if (appState.eyelashShape) b3Parts.push(findTag('eyelashShape', appState.eyelashShape));
  if (appState.eyelashColor) b3Parts.push(findTag('eyelashColor', appState.eyelashColor));
  if (appState.eyebrowShape) b3Parts.push(findTag('eyebrowShape', appState.eyebrowShape));
  (appState.mouthMakeup || []).forEach(id => { const t = findTag('mouthMakeup', id); if (t) b3Parts.push(t); });
  if (appState.ageGroup) b3Parts.push(findTag('ageGroup', appState.ageGroup));
  if (appState.bodyType) b3Parts.push(findTag('bodyType', appState.bodyType));
  if (appState.skinTone) b3Parts.push(findTag('skinTone', appState.skinTone));
  if (appState.skinTexture) b3Parts.push(findTag('skinTexture', appState.skinTexture));
  if (appState.skinBlush) b3Parts.push(findTag('skinBlush', appState.skinBlush));
  (appState.bodyParts || []).forEach(id => { const t = findTag('bodyParts', id); if (t) b3Parts.push(t); });
  if (appState.bodySide) {
    const bsTag = findTag('bodySide', appState.bodySide);
    if (bsTag) b3Parts.push(`asymmetric body mark ${bsTag}`);
  }
  if (appState.facialHair) b3Parts.push(findTag('facialHair', appState.facialHair));
  (appState.charTraits || []).forEach(id => { const t = findTag('charTraits', id); if (t) b3Parts.push(t); });
  if (appState.charExtra.trim()) b3Parts.push(appState.charExtra.trim());

  return { b1Parts, b3Parts };
}

function getOutfitPartsArray() {
  const parts = [];
  const oColor = appState.outfitColor ? findTag('outfitColor', appState.outfitColor) : '';
  const oMain = appState.outfit ? findTag('outfit', appState.outfit) : '';
  if (oColor && oMain) {
    parts.push(`${oColor} ${oMain}`);
  } else {
    if (oMain) parts.push(oMain);
    if (oColor) parts.push(`${oColor} attire`);
  }
  if (appState.outfitColorPattern) parts.push(findTag('outfitColorPattern', appState.outfitColorPattern));
  (appState.outfitParts || []).forEach(id => { const t = findTag('outfitParts', id); if (t) parts.push(t); });
  (appState.outfitBottom || []).forEach(id => { const t = findTag('outfitBottom', id); if (t) parts.push(t); });
  (appState.outfitGear || []).forEach(id => { const t = findTag('outfitGear', id); if (t) parts.push(t); });
  (appState.outfitMaterial || []).forEach(id => { const t = findTag('outfitMaterial', id); if (t) parts.push(t); });
  return parts.filter(Boolean);
}

const SUBTRACTION_NEG_TOKENS = ['intricate patterns', 'excessive folds', 'airbrushed skin', 'multi-source lighting', 'noisy background', 'particles', 'flare'];
const PIXEL_ART_NEG_TOKENS = ['anti-aliasing', 'blurry edges', 'smooth gradients', 'vector art', 'photorealistic'];

function getEffectiveNegativeText() {
  const base = (appState.negativeText || '').trim();
  const extraList = [];
  if (appState.subtractionMode) extraList.push(...SUBTRACTION_NEG_TOKENS);
  if (appState.style === 'st20' || appState.style === 'st21') extraList.push(...PIXEL_ART_NEG_TOKENS);
  if (typeof isDnaLocked === 'function' && isDnaLocked('avoid') && typeof compileStyleDna === 'function') {
    const _dnaNeg = compileStyleDna(appState.styleDna, appState.modelDialect || 'gemini_flux');
    if (_dnaNeg && _dnaNeg.avoidTokens && _dnaNeg.avoidTokens.length) {
      extraList.push(..._dnaNeg.avoidTokens);
    }
  }
  if (!extraList.length) return base;
  const existing = new Set(base.split(',').map(s => s.trim().toLowerCase()).filter(Boolean));
  const extras = extraList.filter(t => !existing.has(t.toLowerCase()));
  if (!extras.length) return base;
  return base ? `${base}, ${extras.join(', ')}` : extras.join(', ');
}

function buildPromptBlocks() {
  const dialect = appState.modelDialect || 'gemini_flux';
  const ex = appState.extractSteps || { 1: true, 2: true, 3: true };
  const isOnlyStep1 = ex[1] && !ex[2] && !ex[3];
  const { b1Parts, b3Parts } = getStep1Parts();

  const dnaCompiled = (typeof compileStyleDna === 'function') ? compileStyleDna(appState.styleDna, dialect) : null;
  const dnaCompLocked = Boolean(dnaCompiled && isDnaLocked('composition'));
  const dnaColorLocked = Boolean(dnaCompiled && isDnaLocked('color'));
  const dnaLightLocked = Boolean(dnaCompiled && isDnaLocked('lighting'));
  const dnaAvoidLocked = Boolean(dnaCompiled && isDnaLocked('avoid') && dnaCompiled.avoidTokens && dnaCompiled.avoidTokens.length);

  // Block 2: Composition & Lens (Step 2 only; never mix sheetMode here)
  const b2Parts = [];
  if (dnaCompLocked && dnaCompiled.compText) {
    b2Parts.push(dnaCompiled.compText);
  } else {
    appState.composition.forEach(id => {
      const t = findTag('composition', id);
      if (t) b2Parts.push(t);
    });
    if (appState.lens) b2Parts.push(findTag('lens', appState.lens));
    if (appState.negativeSpace) {
      const nsTag = findTag('negativeSpace', appState.negativeSpace);
      if (nsTag) b2Parts.push(nsTag);
    }
  }
  if (appState.compExtra.trim()) b2Parts.push(appState.compExtra.trim());

  // Block 4: Pose, Expression, Outfit (Step 2)
  const b4Parts = [];
  if (appState.expression) b4Parts.push(findTag('expression', appState.expression));
  (appState.mangaMarks || []).forEach(id => { const t = findTag('mangaMarks', id); if (t) b4Parts.push(t); });
  appState.pose.forEach(id => {
    const t = findTag('pose', id);
    if (t) b4Parts.push(t);
  });
  b4Parts.push(...getOutfitPartsArray());
  if (appState.gaze) b4Parts.push(findTag('gaze', appState.gaze));
  (appState.motionCue || []).forEach(id => {
    const t = findTag('motionCue', id);
    if (t) b4Parts.push(t);
  });
  (appState.heldItem || []).forEach(id => { const t = findTag('heldItem', id); if (t) b4Parts.push(t); });
  if (!dnaColorLocked && appState.colorPalette) b4Parts.push(findTag('colorPalette', appState.colorPalette));
  if (appState.autoEnrich) {
    if ((appState.heldItem || []).some(id => ['hi1', 'hi2', 'hi3', 'hi5', 'hi8'].includes(id)) && !(appState.pose || []).some(p => ['ps6', 'ps7'].includes(p))) {
      b4Parts.push('natural grip with fingers wrapped around the handle');
    }
    if ((appState.pose || []).includes('ps6') || (appState.pose || []).includes('ps7')) {
      b4Parts.push('both hands gripping the hilt firmly with realistic weight');
    } else if ((appState.pose || []).includes('ps12')) {
      b4Parts.push('hands naturally holding open the pages');
    }
  }
  if (appState.candidGaze) {
    b4Parts.push('gaze averted away from camera, absorbed in action, candid unposed moment');
  }
  if (appState.actionExtra.trim()) b4Parts.push(appState.actionExtra.trim());

  // Block 5: Background, Lighting, Texture, HEX, Effects (Step 3)
  const b5Parts = [];
  const whiteBgTag = (dialect === 'sdxl_nai')
    ? 'simple white background, studio lighting, flat color background, clear silhouette, no shadow on background'
    : 'clean seamless pure white studio backdrop, even studio lighting, clear silhouette';

  if (appState.whiteBg) {
    b5Parts.push(whiteBgTag);
  } else {
    if (appState.background) {
      const bgTag = findTag('background', appState.background);
      if (bgTag) {
        b5Parts.push(dialect !== 'sdxl_nai' ? `against a backdrop of ${bgTag}` : bgTag);
      }
    }
    if (dnaLightLocked && dnaCompiled.lightingText) {
      b5Parts.push(dnaCompiled.lightingText);
    } else {
      appState.lighting.forEach(id => {
        const t = findTag('lighting', id);
        if (t) b5Parts.push(t);
      });
    }
  }
  if (!dnaLightLocked) {
    (appState.texture || []).forEach(id => {
      const t = findTag('texture', id);
      if (t) b5Parts.push(t);
    });
  }
  if (!dnaColorLocked) {
    if (appState.hexMainEnabled && appState.hexMainTarget.trim()) {
      b5Parts.push(`${appState.hexMainTarget.trim()} in ${appState.hexMainColor.toUpperCase()}`);
    }
    if (appState.hexAccentEnabled && appState.hexAccentTarget.trim()) {
      b5Parts.push(`${appState.hexAccentTarget.trim()} in ${appState.hexAccentColor.toUpperCase()}`);
    }
  } else if (!ex[1] && ex[3] && dnaCompiled.colorText) {
    b5Parts.push(dnaCompiled.colorText);
  }
  appState.effect.forEach(id => {
    if (appState.subtractionMode && (id === 'ef1' || id === 'ef2')) return;
    const t = findTag('effect', id);
    if (t) b5Parts.push(t);
  });
  if (appState.subtractionMode) {
    b5Parts.push('minimalist smooth fabric, seamless clean surfaces, featureless calm background');
  }
  if (!appState.whiteBg && appState.foreground) {
    b5Parts.push(findTag('foreground', appState.foreground));
  }
  if (appState.autoEnrich && !appState.whiteBg && appState.background) {
    if ((appState.lighting || []).length > 0) {
      b5Parts.push('light interacting naturally across the character hair, clothes, and surrounding surfaces');
    }
    const celStyles = new Set(['st1', 'st2', 'st6', 'st11', 'st12', 'st15', 'st18', 'st19']);
    if (celStyles.has(appState.style)) {
      b5Parts.push('cel-shaded crisp character sharply layered over a soft matte painted environment');
    }
  }
  if (!dnaLightLocked && !appState.whiteBg && appState.atmosphereFilter && typeof ATMOSPHERE_FILTERS !== 'undefined' && ATMOSPHERE_FILTERS[appState.atmosphereFilter]) {
    const af = ATMOSPHERE_FILTERS[appState.atmosphereFilter];
    b5Parts.push(dialect === 'sdxl_nai' ? af.sdxl : af.natural);
  }
  if (appState.bgExtra.trim()) b5Parts.push(appState.bgExtra.trim());

  const resultBlocks = [];
  if (appState.customPrefix && appState.customPrefix.trim()) {
    resultBlocks.push({ label: '先頭追記', text: appState.customPrefix.trim(), color: 'bg-indigo-100 text-indigo-800 border-indigo-200' });
  }
  if (ex[1]) {
    resultBlocks.push({ label: '① 品質・塗り', text: b1Parts.filter(Boolean).join(', '), color: 'bg-violet-100 text-violet-800 border-violet-200' });
  }
  if (ex[2]) {
    resultBlocks.push({ label: '② 構図', text: b2Parts.filter(Boolean).join(', '), color: 'bg-blue-100 text-blue-800 border-blue-200' });
  }
  if (ex[1]) {
    resultBlocks.push({ label: '③ キャラ固定', text: b3Parts.filter(Boolean).join(', '), color: 'bg-amber-100 text-amber-800 border-amber-200' });
  }
  if (ex[2]) {
    resultBlocks.push({ label: '④ 演技・衣装', text: b4Parts.filter(Boolean).join(', '), color: 'bg-rose-100 text-rose-800 border-rose-200' });
  }

  // Step 1 only defaults: fixed simple outfit + standing neutral + white studio backdrop
  if (isOnlyStep1) {
    const defaultStep1Pose = (appState.sheetMode === 'sm4')
      ? 'head-and-shoulders framing only, consistent face and hair across all 6 panels'
      : (appState.sheetMode === 'sm7')
        ? 'centered head-and-shoulders framing only, bold clear face facing camera'
        : (appState.sheetMode === 'sm6')
          ? 'aligned on a single horizontal baseline, consistent proportions across all 4 frames'
          : (appState.sheetMode === 'sm5')
            ? 'neutral standing pose, clean outer silhouette, no cast shadow'
            : (appState.sheetMode === 'sm3')
              ? 'standing straight on the left'
              : 'gentle neutral expression, standing straight';
    const defaultStep1Outfit = (appState.sheetMode === 'sm4' || appState.sheetMode === 'sm7')
      ? 'wearing a white shirt, a simple navy blue jacket collar'
      : 'wearing a white shirt, a simple navy blue jacket, gray pants, minimalist sneakers';
    const customOutfitArr = (appState.step1OutfitMode === 'selected') ? getOutfitPartsArray() : [];
    const customOutfitTag = customOutfitArr.join(', ');
    const step1OutfitText = customOutfitTag || defaultStep1Outfit;
    resultBlocks.push({
      label: customOutfitTag ? '① 基本衣装・姿勢' : '① 標準衣装・姿勢',
      text: `${defaultStep1Pose}, ${step1OutfitText}`,
      color: 'bg-slate-100 text-slate-700 border-slate-300'
    });
    resultBlocks.push({
      label: '① 白背景',
      text: whiteBgTag,
      color: 'bg-slate-100 text-slate-700 border-slate-300'
    });
  } else if (ex[3]) {
    resultBlocks.push({ label: '⑤ 背景・光', text: b5Parts.filter(Boolean).join(', '), color: 'bg-emerald-100 text-emerald-800 border-emerald-200' });
  } else if (ex[1] && ex[2] && appState.whiteBg) {
    // Step 1+2 with whiteBg enabled (Step 2 only keeps background untouched)
    resultBlocks.push({ label: '白背景', text: whiteBgTag, color: 'bg-slate-100 text-slate-700 border-slate-300' });
  }

  // Model-specific suppression suffix applies regardless of which steps are extracted
  const negClean = getEffectiveNegativeText();
  if ((appState.includeNegative || dnaAvoidLocked) && negClean) {
    if (dialect === 'midjourney') {
      const hasPacks = (typeof getActiveNegativePackIds === 'function') && getActiveNegativePackIds().length > 0;
      const limit = (dnaAvoidLocked || hasPacks) ? 10 : 5;
      const mjNeg = negClean.split(',').map(s => s.trim()).filter(Boolean).slice(0, limit).join(', ');
      if (mjNeg) {
        resultBlocks.push({ label: '抑制(--no)', text: `--no ${mjNeg}`, color: 'bg-slate-200 text-slate-700 border-slate-300' });
      }
    } else if (dialect === 'gpt_image') {
      resultBlocks.push({ label: '制約(GPT)', text: `Constraints: Do not add ${negClean}.`, color: 'bg-slate-200 text-slate-700 border-slate-300' });
    } else if (dialect === 'gemini_flux') {
      if (appState.includeNegative) {
        resultBlocks.push({
          label: dnaAvoidLocked ? '除外・DNA(NG)' : '除外(Avoid)',
          text: `Avoid: ${negClean}.`,
          color: dnaAvoidLocked ? 'bg-violet-100 text-violet-900 border-violet-200' : 'bg-slate-200 text-slate-700 border-slate-300'
        });
      } else if (dnaAvoidLocked) {
        resultBlocks.push({
          label: 'スタイルDNA(NG)',
          text: `Avoid: ${dnaCompiled.avoidTokens.join(', ')}.`,
          color: 'bg-violet-100 text-violet-900 border-violet-200'
        });
      }
    }
  }

  if (appState.emitAspectRatio !== false) {
    if (dnaCompLocked && dnaCompiled.aspectRatioRaw) {
      resultBlocks.push({
        label: dialect === 'midjourney' ? '比率(--ar)' : '比率(JSON)',
        text: dialect === 'midjourney' ? `--ar ${dnaCompiled.aspectRatioRaw}` : `${dnaCompiled.aspectRatioRaw} aspect ratio`,
        color: 'bg-violet-100 text-violet-800 border-violet-200'
      });
    } else if (appState.aspectRatio) {
      const arMap = {
        ar_portrait: { mj: '--ar 9:16', text: 'vertical 9:16 aspect ratio' },
        ar_square: { mj: '--ar 1:1', text: 'square 1:1 aspect ratio' },
        ar_landscape: { mj: '--ar 16:9', text: 'horizontal 16:9 aspect ratio' },
        ar_4_5: { mj: '--ar 4:5', text: 'vertical 4:5 aspect ratio' },
        ar_2_3: { mj: '--ar 2:3', text: 'portrait 2:3 aspect ratio' },
        ar_3_4: { mj: '--ar 3:4', text: 'portrait 3:4 aspect ratio' },
        ar_21_9: { mj: '--ar 21:9', text: 'ultrawide 21:9 cinematic aspect ratio' }
      };
      const arInfo = arMap[appState.aspectRatio];
      if (arInfo) {
        resultBlocks.push({
          label: dialect === 'midjourney' ? '比率(--ar)' : '比率',
          text: dialect === 'midjourney' ? arInfo.mj : arInfo.text,
          color: 'bg-sky-100 text-sky-800 border-sky-200'
        });
      }
    }
  }
  if (appState.customSuffix && appState.customSuffix.trim()) {
    resultBlocks.push({ label: '末尾追記', text: appState.customSuffix.trim(), color: 'bg-indigo-100 text-indigo-800 border-indigo-200' });
  }
  return resultBlocks.filter(b => b.text);
}

function updateStepUI() {
  const stepTabs = document.querySelectorAll('.step-tab');
  stepTabs.forEach(tab => {
    const s = Number(tab.dataset.step);
    const badge = tab.querySelector('.step-badge');
    if (s === appState.step) {
      tab.className = 'step-tab flex flex-col justify-between px-2.5 py-1.5 rounded-xl border text-left transition-all border-indigo-600 bg-indigo-50 text-indigo-950 shadow-sm';
      badge.className = 'step-badge w-5 h-5 rounded-md flex items-center justify-center text-[11px] font-bold shrink-0 bg-indigo-600 text-white';
    } else {
      tab.className = 'step-tab flex flex-col justify-between px-2.5 py-1.5 rounded-xl border text-left transition-all border-slate-200 bg-white text-slate-600 hover:bg-slate-50';
      badge.className = 'step-badge w-5 h-5 rounded-md flex items-center justify-center text-[11px] font-bold shrink-0 bg-slate-100 text-slate-600';
    }
  });

  const banner = document.getElementById('step-banner');
  const bTitle = document.getElementById('step-banner-title');
  const bDesc = document.getElementById('step-banner-desc');
  const sheetSection = document.getElementById('step1-sheet-modes');
  const sheetHint = document.getElementById('step1-sheet-hint');

  if (appState.step === 1) {
    banner.className = 'rounded-xl p-3.5 border flex items-start gap-3 text-sm bg-indigo-50/70 border-indigo-200 text-indigo-900';
    bTitle.textContent = 'ステップ①：キャラの顔・髪・画風を決める（基準画像づくり）';
    bDesc.textContent = 'やり方：①画風と③キャラの特徴を選ぶ → ②右の「①のみ」を押して「指示文ごとコピー」→ ③チャットに貼って画像を生成！画像が出たら「ステップ②」へ進みます。';
    sheetSection.classList.remove('hidden');
    sheetHint.classList.remove('hidden');
  } else if (appState.step === 2) {
    banner.className = 'rounded-xl p-3.5 border flex items-start gap-3 text-sm bg-amber-50/80 border-amber-200 text-amber-900';
    bTitle.textContent = 'ステップ②：さっきのキャラのままポーズや服を変える';
    bDesc.textContent = 'やり方：②構図と④ポーズ・表情・服を選ぶ → 右の「②のみ」または「②+③」でコピー → チャットに貼ると、前のキャラの顔や髪を保ったまま変化させられます。';
    sheetSection.classList.add('hidden');
    sheetHint.classList.add('hidden');
  } else {
    banner.className = 'rounded-xl p-3.5 border flex items-start gap-3 text-sm bg-emerald-50/80 border-emerald-200 text-emerald-900';
    bTitle.textContent = 'ステップ③：背景と光を加えて完成イラストにする';
    bDesc.textContent = 'やり方：「白背景」のチェックを外し、⑤背景や光を選ぶ → 右の「③のみ」または「②+③」でコピー → チャットに貼ると、背景に馴染んだ一枚絵になります。';
    sheetSection.classList.add('hidden');
    sheetHint.classList.add('hidden');
  }

  const bgWrapper = document.getElementById('bg-options-wrapper');
  if (appState.whiteBg) {
    bgWrapper.classList.add('opacity-40', 'pointer-events-none');
  } else {
    bgWrapper.classList.remove('opacity-40', 'pointer-events-none');
  }

  // Step-based locking:
  // Step 1 edits Block 1, Block 3, and Step1 sheetMode
  // Step 2 edits Block 2 (shot/angle) and Block 4
  // Step 3 edits Block 5
  const lockRules = {
    1: appState.step !== 1,
    2: appState.step !== 2,
    3: appState.step !== 1,
    4: appState.step !== 2,
    5: appState.step !== 3
  };

  const isFocus = appState.focusMode !== false;

  [1, 2, 3, 4, 5].forEach(n => {
    const sec = document.getElementById(`block-${n}`);
    const badge = document.getElementById(`lock-badge-${n}`);
    const isLocked = lockRules[n];
    if (!sec || !badge) return;

    if (n === 2) {
      const b2Body = document.getElementById('block-2-step2-body');
      sec.classList.toggle('hidden', isFocus && appState.step === 3);
      const b2TitleEl = document.getElementById('block-2-title');
      const b2DescEl = document.getElementById('block-2-desc');
      if (appState.step === 1) {
        if (b2TitleEl) b2TitleEl.textContent = '② シート形式（設定画・三面図など）';
        if (b2DescEl) b2DescEl.textContent = '設定画の並び方・全身表示を決めます（カメラ構図はStep②）';
        sec.classList.remove('locked-block');
        if (isFocus) {
          b2Body.classList.add('hidden');
        } else {
          b2Body.classList.remove('hidden');
          b2Body.classList.add('locked-block', 'locked-block-interactive', 'rounded-xl', 'p-2.5');
        }
        badge.classList.toggle('hidden', isFocus);
        badge.classList.toggle('inline-flex', !isFocus);
      } else if (appState.step === 2) {
        if (b2TitleEl) b2TitleEl.textContent = '② 構図・カメラアングル';
        if (b2DescEl) b2DescEl.textContent = '引き・角度・レンズ・余白・比率を決めます';
        sec.classList.remove('locked-block');
        b2Body.classList.remove('hidden', 'locked-block', 'locked-block-interactive', 'rounded-xl', 'p-2.5');
        badge.classList.add('hidden');
        badge.classList.remove('inline-flex');
      } else {
        b2Body.classList.remove('hidden');
        sec.classList.add('locked-block');
        b2Body.classList.add('locked-block-interactive');
        badge.classList.remove('hidden');
        badge.classList.add('inline-flex');
      }
      return;
    }

    if (isFocus && isLocked) {
      sec.classList.add('hidden');
    } else {
      sec.classList.remove('hidden');
    }

    if (isLocked) {
      sec.classList.add('locked-block');
      Array.from(sec.children).forEach((child, idx) => {
        if (idx > 0) child.classList.add('locked-block-interactive');
        else {
          const btns = child.querySelectorAll('button, input, label');
          btns.forEach(b => b.classList.add('locked-block-interactive'));
        }
      });
      badge.classList.remove('hidden');
      badge.classList.add('inline-flex');
    } else {
      sec.classList.remove('locked-block');
      Array.from(sec.children).forEach((child, idx) => {
        if (idx > 0) child.classList.remove('locked-block-interactive');
        else {
          const btns = child.querySelectorAll('button, input, label');
          btns.forEach(b => b.classList.remove('locked-block-interactive'));
        }
      });
      badge.classList.add('hidden');
      badge.classList.remove('inline-flex');
    }
  });

  const focusChk = document.getElementById('chk-focus-mode');
  if (focusChk) focusChk.checked = isFocus;

  const mobileStep = document.getElementById('mobile-bar-step');
  if (mobileStep) mobileStep.textContent = `Step ${appState.step} 編集中`;

  updateStepProgressUI();
  if (typeof syncToggleAllButtonLabel === 'function') syncToggleAllButtonLabel();
}

function updateStepProgressUI() {
  // Step 1 progress: style, gender, hair(length/color), eyes
  const s1Done = [
    Boolean(appState.style),
    Boolean(appState.gender),
    Boolean(appState.hairLength || appState.hairColor),
    Boolean(appState.eyeColor || (appState.eyes && appState.eyes.length))
  ].filter(Boolean).length;
  const s1Pct = Math.round((s1Done / 4) * 100);
  const p1 = document.getElementById('step-progress-1');
  const st1 = document.getElementById('step-status-1');
  if (p1) p1.style.width = `${s1Pct}%`;
  if (st1) st1.textContent = s1Done === 4 ? '準備OK' : `${s1Done}/4`;

  // Step 2 progress: expression/gaze, pose/composition, outfit
  const s2Done = [
    Boolean(appState.expression || appState.gaze),
    Boolean((appState.pose && appState.pose.length) || (appState.composition && appState.composition.length)),
    Boolean(appState.outfit)
  ].filter(Boolean).length;
  const s2Pct = Math.round((s2Done / 3) * 100);
  const p2 = document.getElementById('step-progress-2');
  const st2 = document.getElementById('step-status-2');
  if (p2) p2.style.width = `${s2Pct}%`;
  if (st2) st2.textContent = s2Done === 3 ? '準備OK' : `${s2Done}/3`;

  // Step 3 progress: whiteBg or background + lighting/effect
  const p3 = document.getElementById('step-progress-3');
  const st3 = document.getElementById('step-status-3');
  if (appState.whiteBg) {
    if (p3) p3.style.width = '100%';
    if (st3) st3.textContent = '白背景';
  } else {
    const s3Done = [
      Boolean(appState.background || appState.bgExtra.trim()),
      Boolean((appState.lighting && appState.lighting.length) || (appState.effect && appState.effect.length))
    ].filter(Boolean).length;
    const s3Pct = Math.round((s3Done / 2) * 100);
    if (p3) p3.style.width = `${s3Pct}%`;
    if (st3) st3.textContent = s3Done === 2 ? '準備OK' : `${s3Done}/2`;
  }
}

function renderPromptOutput() {
  const blocks = buildPromptBlocks();
  const preview = document.getElementById('prompt-visual-preview');
  preview.innerHTML = '';

  const fullText = blocks.map(b => b.text).filter(Boolean).join(', ');

  blocks.forEach(b => {
    if (!b.text) return;
    const span = document.createElement('span');
    span.className = `inline-block px-2 py-0.5 rounded-md border text-[11px] leading-snug ${b.color}`;
    span.innerHTML = `<strong class="font-bold mr-1">${b.label}:</strong>${escapeHtml(b.text)}`;
    preview.appendChild(span);
  });

  const outTa = document.getElementById('output-prompt');
  const syncBtn = document.getElementById('btn-sync-reset');
  if (!appState.manualEdited) {
    outTa.value = fullText;
    syncBtn.classList.add('hidden');
  } else {
    syncBtn.classList.remove('hidden');
  }

  const wordCount = outTa.value.trim() ? outTa.value.trim().split(/\s+/).length : 0;
  document.getElementById('prompt-char-count').textContent = `${outTa.value.length} chars / ${wordCount} words`;
  const recipeEl = document.getElementById('japanese-recipe-text');
  if (recipeEl) recipeEl.textContent = buildJapaneseRecipe();
  updatePromptLint(outTa.value, wordCount);
  updateStepProgressUI();
  const mChars = document.getElementById('mobile-bar-chars');
  if (mChars) mChars.textContent = `${outTa.value.length} chars`;
  const ex = appState.extractSteps || { 1: true, 2: true, 3: true };
  [1, 2, 3].forEach(n => {
    const chk = document.getElementById(`chk-extract-${n}`);
    if (chk) chk.checked = Boolean(ex[n]);
  });
  if (typeof renderNegativePacksUI === 'function') renderNegativePacksUI();
  scheduleDraftSave();
}

function updatePromptLint(text, wordCount) {
  const box = document.getElementById('prompt-lint-box');
  const txt = document.getElementById('prompt-lint-text');
  const dialect = appState.modelDialect || 'gemini_flux';
  const warnings = [];

  if (/\b(masterpiece|best quality|highly detailed|epic|beautiful)\b/i.test(text)) {
    warnings.push('「masterpiece / highly detailed / epic」等の抽象評価語が含まれています。物理名詞への置換を推奨します');
  }
  if (dialect !== 'sdxl_nai' && /\b(without|no shadow|no text|no watermark|no clutter)\b/i.test(text)) {
    warnings.push('自然文の否定語(without/no)が含まれています。肯定的な平滑面記述(featureless/calm)への置換を推奨します');
  }
  if (/\b(8k|4k|transparent background|checkerboard)\b/i.test(text)) {
    warnings.push('解像度(8K)や透過指定は本文ではなく生成パラメータ側での指定を推奨します');
  }
  if (/\b\d+%|rule of thirds/i.test(text)) {
    warnings.push('抽象比率(%/rule of thirds)は誤認されやすいため、領域対比（far right quarter 等）を推奨します');
  }
  if ((appState.lighting || []).length >= 3) {
    warnings.push('光源が3つ以上選択されています。単一主光源＋リムライト程度に絞ると立体感が安定します');
  }
  if (dialect === 'gemini_flux' && wordCount > 110) {
    warnings.push(`現在${wordCount}語です（FLUX/T5系は30〜80語前後が最も安定します）`);
  }
  if (appState.step === 3 && !appState.subtractionMode && (appState.effect || []).length >= 3) {
    warnings.push('エフェクトが3個以上選択されています。引き算モードで情報を絞ると主役が際立ちます');
  }
  if (appState.step >= 2 && !appState.candidGaze && /looking at viewer/i.test(text)) {
    warnings.push('Step②/③では「脱カメラ目線（没頭）」をオンにすると自然な一枚絵になります');
  }
  if (appState.aspectRatio === 'ar_landscape' && (appState.composition || []).includes('cp1')) {
    warnings.push('横長比率で全身立ち構図を指定すると頭頂・足先が切れやすくなります（膝上・横余白の併用がおすすめ）');
  }

  // Hair & outfit 4-slot / subtraction lint (revised guides)
  if ((appState.hairArrange || []).length >= 2) {
    warnings.push('髪アレンジ（結び方）が2つ以上あります。結び目の分裂を防ぐため主役1つに絞るのがおすすめです');
  }
  if ((appState.hairTexture || []).length >= 3) {
    warnings.push('髪の質感・状態が3つ以上重なっています。崩れた時は状態語を1〜2個減らしてください');
  }
  if (appState.hairColor === 'hc6' && appState.hairColorPattern) {
    warnings.push('髪色「インナーカラー」と塗り分けパターンが重複しています。ベース色＋塗り分け1つに絞ると安定します');
  }
  if ((appState.outfitMaterial || []).length >= 3) {
    warnings.push('服装の素材・状態が3つ以上あります。質感の混ざりを防ぐため主素材1つに絞るのがおすすめです');
  }
  if (((appState.outfitParts || []).length + (appState.outfitBottom || []).length) >= 5) {
    warnings.push('衣装パーツが5つ以上選ばれています。外側の核パーツへ絞ると破綻しにくくなります（4スロット目安）');
  }
  if ((appState.style === 'st20' || appState.style === 'st21') && !appState.whiteBg) {
    warnings.push('ドット絵をゲーム素材として切り抜く場合は、「白背景（切り抜き向け）」をONにすると透過処理が楽になります');
  }
  if ((appState.style === 'st20' || appState.style === 'st21') && (['sb2', 'sb6'].includes(appState.shadingBoundary) || ['lw4', 'lw5', 'lw9'].includes(appState.linework))) {
    warnings.push('2Dピクセル調に柔らかいグラデ境界・水彩エッジ・色トレス・ラフ鉛筆線を重ねるとドットが滲みやすくなります');
  }
  if ((appState.charTraits || []).length >= 4) {
    warnings.push('種族・体パーツの特徴が4つ以上あります。破綻を防ぐため「頭周り1＋背面1」等に絞るのがおすすめです');
  }
  if ((appState.composition || []).some(id => id === 'cp17' || id === 'cp18') && (appState.pose || []).length >= 2) {
    warnings.push('真上俯瞰／真下煽りの極端アングルでは、ポーズを1つに絞ると破綻しにくくなります');
  }

  // 3-layer style conflict checks
  if ((appState.style === 'st1' || appState.shadingBoundary === 'sb1') && (appState.style === 'st5' || appState.style === 'st9' || appState.shadingBoundary === 'sb2' || appState.shadingBoundary === 'sb6')) {
    warnings.push('「くっきり2値影」と「柔らかグラデ／水彩」が混在しています。どちらかに寄せると塗りが安定します');
  }
  if ((appState.linework === 'lw1' || appState.style === 'st8') && ['lw2', 'lw3', 'lw7', 'lw8'].includes(appState.linework)) {
    warnings.push('「主線なし」と「ペン／木炭／太線／毛筆の輪郭線」が競合しています。線の扱いを統一してください');
  }
  if ((appState.style === 'st7' || appState.deliverable === 'dv4') && (appState.linework === 'lw4' || appState.linework === 'lw5')) {
    warnings.push('「モノクロ漫画」に「色トレス線」が指定されています。Gペン主線(lw3)との組み合わせがおすすめです');
  }

  if (wordCount > 80 && warnings.length === 0) {
    warnings.push(`現在${wordCount}語です。装飾を減らしてスッキリさせるとAIの再現度が上がります`);
  }
  const slimBtn = document.getElementById('btn-slim-prompt');
  if (slimBtn) slimBtn.classList.toggle('hidden', wordCount <= 80);

  const activeConflicts = getActiveConflicts();
  const fixBtn = document.getElementById('btn-fix-conflict');
  if (fixBtn) fixBtn.classList.toggle('hidden', activeConflicts.length === 0);

  if (activeConflicts.length > 0) {
    box.className = 'text-[11px] px-3 py-2 rounded-lg border flex items-start justify-between gap-2 bg-rose-50 border-rose-200 text-rose-800';
    txt.textContent = `⚠ 相性警告(${activeConflicts.length}件): ${activeConflicts[0].reason}`;
  } else if (warnings.length > 0) {
    box.className = 'text-[11px] px-3 py-2 rounded-lg border flex items-start justify-between gap-2 bg-amber-50 border-amber-200 text-amber-800';
    txt.textContent = 'ヒント: ' + warnings[0];
  } else {
    box.className = 'text-[11px] px-3 py-2 rounded-lg border flex items-start justify-between gap-2 bg-emerald-50/70 border-emerald-200 text-emerald-800';
    txt.textContent = '設計チェック: 2026年12月基準（3層分離・肯定記述・モデル適合）をクリアしています';
  }

  // Token budget distribution summary (2026年12月改訂版 5区分)
  const budgetSumEl = document.getElementById('token-budget-summary');
  const budgetDetEl = document.getElementById('token-budget-detail');
  if (budgetSumEl && budgetDetEl) {
    const cntWords = (s) => (s && s.trim()) ? s.trim().split(/\s+/).length : 0;
    const sumTags = (cat, val) => {
      if (!val) return 0;
      const ids = Array.isArray(val) ? val : [val];
      return ids.reduce((acc, id) => acc + cntWords(findTag(cat, id)), 0);
    };
    const wStyle = (appState.baseQuality && config.baseQuality ? cntWords(config.baseQuality) : 0)
      + sumTags('deliverable', appState.deliverable) + sumTags('style', appState.style) + sumTags('linework', appState.linework)
      + sumTags('shadingBoundary', appState.shadingBoundary) + sumTags('proportion', appState.proportion)
      + sumTags('finishing', appState.finishing) + cntWords(appState.styleExtra);
    const wSubj = sumTags('gender', appState.gender) + sumTags('ageGroup', appState.ageGroup)
      + sumTags('bodyType', appState.bodyType) + sumTags('skinTone', appState.skinTone) + sumTags('skinTexture', appState.skinTexture) + sumTags('skinBlush', appState.skinBlush) + sumTags('bodyParts', appState.bodyParts) + sumTags('bodySide', appState.bodySide) + sumTags('facialHair', appState.facialHair)
      + sumTags('hairColor', appState.hairColor) + sumTags('hairColorPattern', appState.hairColorPattern) + sumTags('hairSheen', appState.hairSheen) + sumTags('hairSide', appState.hairSide) + sumTags('hairLength', appState.hairLength)
      + sumTags('hairTexture', appState.hairTexture) + sumTags('hairBangs', appState.hairBangs)
      + sumTags('hairArrange', appState.hairArrange) + sumTags('hairAnime', appState.hairAnime)
      + sumTags('eyes', appState.eyes) + sumTags('eyePupil', appState.eyePupil)
      + sumTags('eyeColor', appState.eyeColor) + sumTags('eyelashShape', appState.eyelashShape)
      + sumTags('eyelashColor', appState.eyelashColor) + sumTags('charTraits', appState.charTraits)
      + sumTags('expression', appState.expression) + sumTags('mangaMarks', appState.mangaMarks)
      + sumTags('pose', appState.pose) + sumTags('gaze', appState.gaze)
      + sumTags('motionCue', appState.motionCue) + sumTags('composition', appState.composition)
      + sumTags('negativeSpace', appState.negativeSpace)
      + cntWords(appState.charExtra) + cntWords(appState.compExtra) + cntWords(appState.actionExtra);
    const wOutfit = sumTags('outfitColor', appState.outfitColor) + sumTags('outfitColorPattern', appState.outfitColorPattern) + sumTags('outfit', appState.outfit) + sumTags('outfitParts', appState.outfitParts)
      + sumTags('outfitBottom', appState.outfitBottom) + sumTags('outfitGear', appState.outfitGear)
      + sumTags('outfitMaterial', appState.outfitMaterial) + sumTags('heldItem', appState.heldItem);
    const wLight = (appState.whiteBg ? 0 : sumTags('lighting', appState.lighting))
      + sumTags('colorPalette', appState.colorPalette) + sumTags('texture', appState.texture)
      + (appState.hexMainEnabled ? cntWords(appState.hexMainTarget) + 2 : 0)
      + (appState.hexAccentEnabled ? cntWords(appState.hexAccentTarget) + 2 : 0);
    const wBg = (appState.whiteBg ? 6 : sumTags('background', appState.background) + sumTags('foreground', appState.foreground))
      + sumTags('lens', appState.lens) + sumTags('effect', appState.effect) + cntWords(appState.bgExtra);
    const total = Math.max(1, wStyle + wSubj + wOutfit + wLight + wBg);
    const pct = (n) => Math.round((n / total) * 100);
    budgetSumEl.textContent = `絵柄${pct(wStyle)}% / 主役${pct(wSubj)}% / 衣装${pct(wOutfit)}% / 光${pct(wLight)}% / 背景${pct(wBg)}%`;
    budgetDetEl.innerHTML = `
      <div>推奨配分目安：媒体・絵柄・線質 20〜25% ・ 主被写体/構図 30〜35% ・ 衣装/素材 20% ・ 光/陰影/配色 15〜20% ・ 背景/レンズ 5〜10%</div>
      <div class="flex flex-wrap gap-1.5 pt-0.5">
        <span class="px-1.5 py-0.5 rounded bg-white border border-slate-200">3層分離: ${appState.style ? 'OK' : '未選択'}</span>
        <span class="px-1.5 py-0.5 rounded bg-white border border-slate-200">品質語排除: ${/\b(masterpiece|best quality)\b/i.test(text) ? '要確認' : 'OK'}</span>
        <span class="px-1.5 py-0.5 rounded bg-white border border-slate-200">光源数: ${appState.whiteBg ? '均一(白背景)' : ((appState.lighting || []).length + '灯')}</span>
        <span class="px-1.5 py-0.5 rounded bg-white border border-slate-200">比率: ${appState.aspectRatio ? (findLabel('aspectRatio', appState.aspectRatio) || '設定済') : '未指定'}</span>
        <span class="px-1.5 py-0.5 rounded bg-white border border-slate-200">引き算: ${appState.subtractionMode ? 'ON' : 'OFF'}</span>
      </div>
    `;
  }
}

function updateStyleEffectGuide() {
  const el = document.getElementById('style-effect-text');
  if (!el) return;
  const parts = [];
  const st = (config.categories.style.items || []).find(i => i.id === appState.style);
  if (st && st.desc) parts.push(`<strong>${escapeHtml(st.label)}：</strong>${escapeHtml(st.desc)}`);
  const dv = (config.categories.deliverable.items || []).find(i => i.id === appState.deliverable);
  if (dv && dv.desc) parts.push(`<strong>媒体（${escapeHtml(dv.label)}）：</strong>${escapeHtml(dv.desc)}`);
  const lw = (config.categories.linework.items || []).find(i => i.id === appState.linework);
  if (lw && lw.desc) parts.push(`<strong>線（${escapeHtml(lw.label)}）：</strong>${escapeHtml(lw.desc)}`);
  const sb = (config.categories.shadingBoundary.items || []).find(i => i.id === appState.shadingBoundary);
  if (sb && sb.desc) parts.push(`<strong>塗り境界（${escapeHtml(sb.label)}）：</strong>${escapeHtml(sb.desc)}`);
  const pr = (config.categories.proportion.items || []).find(i => i.id === appState.proportion);
  if (pr && pr.desc) parts.push(`<strong>頭身（${escapeHtml(pr.label)}）：</strong>${escapeHtml(pr.desc)}`);
  (appState.finishing || []).forEach(fid => {
    const fn = (config.categories.finishing.items || []).find(i => i.id === fid);
    if (fn && fn.desc) parts.push(`<strong>仕上げ（${escapeHtml(fn.label)}）：</strong>${escapeHtml(fn.desc)}`);
  });
  if (parts.length === 0) {
    el.innerHTML = '上の画風ボタンを押すと、選んだ塗りがどんな仕上がりになるかここに解説が表示されます。';
  } else {
    el.innerHTML = parts.join('<br>');
  }
}

function updateLightingEffectGuide() {
  const el = document.getElementById('lighting-effect-text');
  if (!el) return;
  const parts = [];
  (appState.lighting || []).forEach(lid => {
    const lt = (config.categories.lighting.items || []).find(i => i.id === lid);
    if (lt && lt.desc) parts.push(`<strong>${escapeHtml(lt.label)}：</strong>${escapeHtml(lt.desc)}`);
  });
  (appState.texture || []).forEach(tid => {
    const tx = (config.categories.texture.items || []).find(i => i.id === tid);
    if (tx && tx.desc) parts.push(`<strong>質感（${escapeHtml(tx.label)}）：</strong>${escapeHtml(tx.desc)}`);
  });
  if (parts.length === 0) {
    el.innerHTML = '上のライティングを選ぶと、光の当たり方や雰囲気の変化がここに表示されます。';
  } else {
    el.innerHTML = parts.join('<br>');
  }
}

function escapeHtml(str) {
  return str.replace(/[&<>"']/g, m => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[m]));
}

function updateStep1OutfitUI() {
  const mode = appState.step1OutfitMode || 'fixed';
  document.querySelectorAll('input[name="step1_outfit_mode"]').forEach(r => {
    r.checked = (r.value === mode);
    const card = r.closest('.step1-outfit-card');
    if (card) {
      if (r.checked) {
        card.className = 'step1-outfit-card flex items-start gap-2 p-2.5 rounded-xl border-2 border-indigo-500 bg-indigo-50/70 cursor-pointer select-none transition-colors';
      } else {
        card.className = 'step1-outfit-card flex items-start gap-2 p-2.5 rounded-xl border border-slate-200 bg-slate-50/70 hover:bg-white cursor-pointer select-none transition-colors';
      }
    }
  });
  const infoBox = document.getElementById('step1-outfit-selected-info');
  const labelEl = document.getElementById('step1-outfit-label');
  if (infoBox && labelEl) {
    infoBox.classList.toggle('hidden', mode !== 'selected');
    const found = (config.categories.outfit?.items || []).find(i => i.id === appState.outfit);
    const hasCustom = Boolean(found || (appState.outfitParts && appState.outfitParts.length));
    if (hasCustom) {
      const oLabel = found ? found.label : 'カスタム衣装パーツ';
      labelEl.textContent = `現在の衣装: ${oLabel}`;
      infoBox.className = 'flex flex-wrap items-center justify-between gap-2 text-[11px] px-3 py-2 rounded-xl border bg-indigo-50 border-indigo-200 text-indigo-900 transition-colors';
    } else {
      labelEl.textContent = '⚠ 衣装がまだ未選択です（いまは固定服で出力中）';
      infoBox.className = 'flex flex-wrap items-center justify-between gap-2 text-[11px] px-3 py-2 rounded-xl border bg-amber-50 border-amber-300 text-amber-900 transition-colors';
    }
  }
}
function buildPatchPromptData() {
  const targets = Array.from(document.querySelectorAll('.chk-patch-target:checked')).map(el => el.value);
  const note = (document.getElementById('input-patch-note')?.value || '').trim();
  if (targets.length === 0 && !note) return null;

  const targetBuilders = {
    hair: {
      label: 'hairstyle & hair color',
      preserve: 'hairstyle and hair color',
      val: () => [
        findTag('hairColor', appState.hairColor),
        findTag('hairLength', appState.hairLength),
        ...(appState.hairTexture || []).map(id => findTag('hairTexture', id)),
        findTag('hairBangs', appState.hairBangs),
        ...(appState.hairArrange || []).map(id => findTag('hairArrange', id)),
        ...(appState.hairAnime || []).map(id => findTag('hairAnime', id))
      ].filter(Boolean).join(', ')
    },
    eyes: {
      label: 'eyes & eyelashes',
      preserve: 'face and eyes',
      val: () => [
        ...(appState.eyes || []).map(id => findTag('eyes', id)),
        ...(appState.eyeColor || []).map(id => findTag('eyeColor', id)),
        findTag('eyelashShape', appState.eyelashShape),
        findTag('eyelashColor', appState.eyelashColor)
      ].filter(Boolean).join(', ')
    },
    expression: {
      label: 'facial expression & gaze',
      preserve: 'facial expression and gaze',
      val: () => [
        findTag('expression', appState.expression),
        findTag('gaze', appState.gaze)
      ].filter(Boolean).join(', ')
    },
    pose: {
      label: 'pose & composition',
      preserve: 'pose and camera angle',
      val: () => [
        ...(appState.composition || []).map(id => findTag('composition', id)),
        ...(appState.pose || []).map(id => findTag('pose', id)),
        ...(appState.motionCue || []).map(id => findTag('motionCue', id))
      ].filter(Boolean).join(', ')
    },
    outfit: {
      label: 'outfit & accessories',
      preserve: 'outfit',
      val: () => [
        ...getOutfitPartsArray(),
        ...(appState.heldItem || []).map(id => findTag('heldItem', id)),
        findTag('colorPalette', appState.colorPalette),
        appState.actionExtra.trim()
      ].filter(Boolean).join(', ')
    },
    background: {
      label: 'background, lighting & effects',
      preserve: 'background and lighting',
      val: () => {
        if (appState.whiteBg) return 'clean seamless pure white studio backdrop, even studio lighting';
        return [
          findTag('background', appState.background),
          ...(appState.lighting || []).map(id => findTag('lighting', id)),
          ...(appState.effect || []).map(id => findTag('effect', id)),
          findTag('foreground', appState.foreground),
          appState.bgExtra.trim()
        ].filter(Boolean).join(', ');
      }
    }
  };

  const preserveList = ['exact character identity', 'art style'];
  const changeLines = [];
  Object.entries(targetBuilders).forEach(([key, def]) => {
    if (targets.includes(key)) {
      const v = def.val();
      changeLines.push(`- ${def.label}: ${v || '(apply requested modification)'}`);
    } else {
      preserveList.push(def.preserve);
    }
  });
  if (note) changeLines.push(`- additional adjustment: ${note}`);

  return {
    preserveText: `${preserveList.join(', ')}, and all unmentioned details`,
    changeText: changeLines.join('\n')
  };
}

function updatePatchPreviewHint() {
  const hint = document.getElementById('patch-preview-hint');
  if (!hint) return;
  const data = buildPatchPromptData();
  if (!data) {
    hint.classList.add('hidden');
    hint.textContent = '';
  } else {
    hint.classList.remove('hidden');
    hint.textContent = `Preserve: ${data.preserveText} | Change ONLY: ${data.changeText.replace(/\n/g, ' ')}`;
  }
}

const SNIPPET_FIELDS = [
  { key: 'styleExtra', inputId: 'input-style-extra', containerId: 'snippets-style' },
  { key: 'charExtra', inputId: 'input-char-extra', containerId: 'snippets-char' },
  { key: 'actionExtra', inputId: 'input-action-extra', containerId: 'snippets-action' },
  { key: 'bgExtra', inputId: 'input-bg-extra', containerId: 'snippets-bg' }
];

function renderAllSnippets() {
  if (!config.snippets) config.snippets = JSON.parse(JSON.stringify(DEFAULT_CONFIG.snippets));
  SNIPPET_FIELDS.forEach(({ key, inputId, containerId }) => {
    const container = document.getElementById(containerId);
    if (!container) return;
    container.innerHTML = '';
    const list = config.snippets[key] || [];
    list.forEach((phrase, idx) => {
      const wrap = document.createElement('span');
      wrap.className = 'inline-flex items-center rounded-md bg-slate-100 border border-slate-200 text-[11px] text-slate-700 overflow-hidden';
      const addBtn = document.createElement('button');
      addBtn.type = 'button';
      addBtn.className = 'px-2 py-0.5 hover:bg-indigo-50 hover:text-indigo-700 transition-colors';
      addBtn.textContent = `+ ${phrase}`;
      addBtn.addEventListener('click', () => {
        const cur = (appState[key] || '').trim();
        const parts = cur ? cur.split(/[,、]/).map(s => s.trim()).filter(Boolean) : [];
        if (!parts.includes(phrase)) parts.push(phrase);
        appState[key] = parts.join(', ');
        document.getElementById(inputId).value = appState[key];
        appState.manualEdited = false;
        renderPromptOutput();
      });
      const delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.className = 'px-1 py-0.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors';
      delBtn.textContent = '×';
      delBtn.title = 'よく使うフレーズから削除';
      delBtn.addEventListener('click', () => {
        config.snippets[key].splice(idx, 1);
        saveConfig();
        renderAllSnippets();
      });
      wrap.appendChild(addBtn);
      wrap.appendChild(delBtn);
      container.appendChild(wrap);
    });

    const saveBtn = document.createElement('button');
    saveBtn.type = 'button';
    saveBtn.className = 'px-2 py-0.5 rounded-md border border-dashed border-slate-300 text-[10px] text-slate-500 hover:border-indigo-400 hover:text-indigo-600 transition-colors';
    saveBtn.textContent = '＋いまの入力を保存';
    saveBtn.addEventListener('click', () => {
      const val = (document.getElementById(inputId).value || '').trim();
      if (!val) return showToast('保存したいフレーズを入力欄に入れてください', 'error');
      if (!config.snippets[key].includes(val)) {
        config.snippets[key].push(val);
        saveConfig();
        renderAllSnippets();
        showToast(`「${val}」をよく使うフレーズに保存しました`);
      } else {
        showToast('すでに登録されています');
      }
    });
    container.appendChild(saveBtn);
  });
}

function pickRandomItem(catKey) {
  const items = (config.categories[catKey]?.items || []).filter(i => appState.extendedMode || !i.extendedOnly);
  if (items.length === 0) return '';
  return items[Math.floor(Math.random() * items.length)].id;
}

function renderAll() {
  updateStepUI();

  renderChips('chips-deliverable', 'deliverable', 'deliverable', 'bg-violet-600 border-violet-600 text-white', { radio: true });
  renderChips('chips-linework', 'linework', 'linework', 'bg-violet-600 border-violet-600 text-white', { radio: true });
  renderChips('chips-shading-boundary', 'shadingBoundary', 'shadingBoundary', 'bg-violet-600 border-violet-600 text-white', { radio: true, tile: true });
  renderChips('chips-proportion', 'proportion', 'proportion', 'bg-violet-600 border-violet-600 text-white', { radio: true, tile: true });
  renderChips('chips-finishing', 'finishing', 'finishing', 'bg-violet-600 border-violet-600 text-white');
  renderChips('chips-lens', 'lens', 'lens', 'bg-blue-600 border-blue-600 text-white', { radio: true, tile: true });
  renderChips('chips-negative-space', 'negativeSpace', 'negativeSpace', 'bg-blue-600 border-blue-600 text-white', { radio: true, tile: true });
  renderChips('chips-aspect-ratio', 'aspectRatio', 'aspectRatio', 'bg-blue-600 border-blue-600 text-white', { radio: true });
  renderChips('chips-texture', 'texture', 'texture', 'bg-emerald-600 border-emerald-600 text-white');
  renderChips('chips-style', 'style', 'style', 'bg-violet-600 border-violet-600 text-white', { radio: true, limit: 10 });
  renderChips('chips-sheet-mode', 'sheetMode', 'sheetMode', 'bg-blue-600 border-blue-600 text-white', { radio: true });
  renderChips('chips-composition', 'composition', 'composition', 'bg-blue-600 border-blue-600 text-white', {
    tile: true,
    subGroups: [
      { label: '距離・切り取り範囲（排他）', ids: ['cp1', 'cp2', 'cp3', 'cp4', 'cp11', 'cp12'] },
      { label: '向き・カメラ角度（向きは排他）', ids: ['cp15', 'cp5', 'cp16', 'cp6', 'cp7', 'cp17', 'cp18', 'cp8'] },
      { label: '演出・フレーミング', ids: ['cp9', 'cp10', 'cp13', 'cp14'] }
    ]
  });
  renderChips('chips-gender', 'gender', 'gender', 'bg-amber-600 border-amber-600 text-white', { radio: true });
  renderChips('chips-hair-color', 'hairColor', 'hairColor', 'bg-amber-600 border-amber-600 text-white', { radio: true });
  renderChips('chips-hair-color-pattern', 'hairColorPattern', 'hairColorPattern', 'bg-amber-600 border-amber-600 text-white', { radio: true });
  renderChips('chips-hair-sheen', 'hairSheen', 'hairSheen', 'bg-amber-600 border-amber-600 text-white', { radio: true });
  renderChips('chips-hair-side', 'hairSide', 'hairSide', 'bg-amber-600 border-amber-600 text-white', { radio: true });
  renderChips('chips-hair-length', 'hairLength', 'hairLength', 'bg-amber-600 border-amber-600 text-white', { radio: true, tile: true });
  renderChips('chips-hair-bangs', 'hairBangs', 'hairBangs', 'bg-amber-600 border-amber-600 text-white', { radio: true, tile: true });
  renderChips('chips-hair-arrange', 'hairArrange', 'hairArrange', 'bg-amber-600 border-amber-600 text-white', { tile: true });
  renderChips('chips-hair-texture', 'hairTexture', 'hairTexture', 'bg-amber-600 border-amber-600 text-white');
  renderChips('chips-hair-anime', 'hairAnime', 'hairAnime', 'bg-amber-600 border-amber-600 text-white');
  const animeCntEl = document.getElementById('hair-anime-count');
  if (animeCntEl) {
    const cnt = (appState.hairAnime || []).length;
    animeCntEl.textContent = `${cnt}件選択中`;
    animeCntEl.classList.toggle('hidden', cnt === 0);
  }
  renderChips('chips-eyes', 'eyes', 'eyes', 'bg-amber-600 border-amber-600 text-white', {
    tile: true,
    excludeIds: ['ey13'],
    subGroups: [
      { label: '目の基本形（排他）', ids: ['ey1', 'ey2', 'ey3', 'ey10', 'ey9', 'ey11', 'ey12'] },
      { label: '特殊状態・演出（複数可）', ids: ['ey4', 'ey5', 'ey14'] }
    ]
  });
  renderChips('chips-eye-pupil', 'eyePupil', 'eyePupil', 'bg-amber-600 border-amber-600 text-white', { tile: true });
  renderChips('chips-eye-color', 'eyeColor', 'eyeColor', 'bg-amber-600 border-amber-600 text-white');
  renderChips('chips-eyelash-shape', 'eyelashShape', 'eyelashShape', 'bg-amber-600 border-amber-600 text-white', { radio: true });
  renderChips('chips-eyelash-color', 'eyelashColor', 'eyelashColor', 'bg-amber-600 border-amber-600 text-white', { radio: true });
  renderChips('chips-eyebrow-shape', 'eyebrowShape', 'eyebrowShape', 'bg-amber-600 border-amber-600 text-white', { radio: true });
  renderChips('chips-mouth-makeup', 'mouthMakeup', 'mouthMakeup', 'bg-amber-600 border-amber-600 text-white');
  renderChips('chips-expression', 'expression', 'expression', 'bg-rose-600 border-rose-600 text-white', { radio: true, tile: true, limit: 8 });
  renderChips('chips-manga-marks', 'mangaMarks', 'mangaMarks', 'bg-rose-600 border-rose-600 text-white', { tile: true });
  renderChips('chips-pose', 'pose', 'pose', 'bg-rose-600 border-rose-600 text-white', { tile: true, limit: 8, genreFilter: activePoseGenre });
  renderChips('chips-outfit', 'outfit', 'outfit', 'bg-rose-600 border-rose-600 text-white', { radio: true, tile: true, limit: 7, genreFilter: activeOutfitGenre });
  renderChips('chips-outfit-parts', 'outfitParts', 'outfitParts', 'bg-rose-600 border-rose-600 text-white');
  renderChips('chips-outfit-bottom', 'outfitBottom', 'outfitBottom', 'bg-rose-600 border-rose-600 text-white');
  renderChips('chips-outfit-gear', 'outfitGear', 'outfitGear', 'bg-rose-600 border-rose-600 text-white');
  renderChips('chips-outfit-color', 'outfitColor', 'outfitColor', 'bg-rose-600 border-rose-600 text-white', { radio: true });
  renderChips('chips-outfit-color-pattern', 'outfitColorPattern', 'outfitColorPattern', 'bg-rose-600 border-rose-600 text-white', { radio: true });
  renderChips('chips-outfit-material', 'outfitMaterial', 'outfitMaterial', 'bg-rose-600 border-rose-600 text-white');
  const outfitCntEl = document.getElementById('outfit-custom-count');
  if (outfitCntEl) {
    const oc = (appState.outfitParts?.length || 0) + (appState.outfitBottom?.length || 0) + (appState.outfitGear?.length || 0) + (appState.outfitMaterial?.length || 0);
    outfitCntEl.textContent = `${oc}件選択中`;
    outfitCntEl.classList.toggle('hidden', oc === 0);
  }
  renderChips('chips-background', 'background', 'background', 'bg-emerald-600 border-emerald-600 text-white', { radio: true, tile: true, limit: 8, genreFilter: activeBgGenre });
  renderChips('chips-lighting', 'lighting', 'lighting', 'bg-emerald-600 border-emerald-600 text-white', { tile: true, limit: 6 });
  renderChips('chips-age-group', 'ageGroup', 'ageGroup', 'bg-amber-600 border-amber-600 text-white', { radio: true });
  renderChips('chips-body-type', 'bodyType', 'bodyType', 'bg-amber-600 border-amber-600 text-white', { radio: true });
  renderChips('chips-skin-tone', 'skinTone', 'skinTone', 'bg-amber-600 border-amber-600 text-white', { radio: true });
  renderChips('chips-skin-texture', 'skinTexture', 'skinTexture', 'bg-amber-600 border-amber-600 text-white', { radio: true });
  renderChips('chips-skin-blush', 'skinBlush', 'skinBlush', 'bg-amber-600 border-amber-600 text-white', { radio: true });
  renderChips('chips-body-parts', 'bodyParts', 'bodyParts', 'bg-amber-600 border-amber-600 text-white');
  renderChips('chips-body-side', 'bodySide', 'bodySide', 'bg-amber-600 border-amber-600 text-white', { radio: true });
  renderChips('chips-facial-hair', 'facialHair', 'facialHair', 'bg-amber-600 border-amber-600 text-white', { radio: true });
  renderChips('chips-char-traits', 'charTraits', 'charTraits', 'bg-amber-600 border-amber-600 text-white', {
    subGroups: [
      { label: '種族パーツ（耳・角・翼・尻尾）', ids: ['ct1', 'ct2', 'ct3', 'ct4', 'ct5', 'ct6', 'ct7'] },
      { label: 'メガネ・眼帯・顔の特徴', ids: ['ct8', 'ct9', 'ct10', 'ct11', 'ct12'] }
    ]
  });
  renderChips('chips-held-item', 'heldItem', 'heldItem', 'bg-rose-600 border-rose-600 text-white');
  renderChips('chips-color-palette', 'colorPalette', 'colorPalette', 'bg-rose-600 border-rose-600 text-white', { radio: true });
  renderChips('chips-gaze', 'gaze', 'gaze', 'bg-rose-600 border-rose-600 text-white', { radio: true, tile: true });
  renderChips('chips-motion-cue', 'motionCue', 'motionCue', 'bg-rose-600 border-rose-600 text-white');
  renderChips('chips-foreground', 'foreground', 'foreground', 'bg-emerald-600 border-emerald-600 text-white', { radio: true });
  renderChips('chips-effect', 'effect', 'effect', 'bg-emerald-600 border-emerald-600 text-white', { limit: 6, excludeIds: ['ef8'] });
  updateStyleEffectGuide();
  updateLightingEffectGuide();
  updateProvisionalBar();

  if (typeof syncExtendedModeCheckboxes === 'function') syncExtendedModeCheckboxes();
  else document.getElementById('chk-extended-mode').checked = Boolean(appState.extendedMode);
  updateModelDialectOptions();
  document.getElementById('chk-hex-main').checked = Boolean(appState.hexMainEnabled);
  document.getElementById('input-hex-main').value = appState.hexMainColor || '#1B365D';
  document.getElementById('input-hex-main-target').value = appState.hexMainTarget || '';
  document.getElementById('chk-hex-accent').checked = Boolean(appState.hexAccentEnabled);
  document.getElementById('input-hex-accent').value = appState.hexAccentColor || '#E08A2B';
  document.getElementById('input-hex-accent-target').value = appState.hexAccentTarget || '';
  document.getElementById('chk-candid-gaze').checked = Boolean(appState.candidGaze);
  document.getElementById('chk-subtraction-mode').checked = Boolean(appState.subtractionMode);
  document.getElementById('chk-auto-enrich').checked = appState.autoEnrich !== false;
  document.getElementById('chk-base-quality').checked = appState.baseQuality;
  document.getElementById('chk-white-bg').checked = appState.whiteBg;
  document.getElementById('chk-include-negative').checked = appState.includeNegative;

  document.getElementById('input-style-extra').value = appState.styleExtra;
  document.getElementById('input-comp-extra').value = appState.compExtra;
  document.getElementById('input-char-extra').value = appState.charExtra;
  document.getElementById('input-action-extra').value = appState.actionExtra;
  document.getElementById('input-bg-extra').value = appState.bgExtra;
  document.getElementById('output-negative').value = appState.negativeText;

  renderAllSnippets();
  updateStep1OutfitUI();
  const _ex = appState.extractSteps || { 1: true, 2: true, 3: true };
  const _c1 = document.getElementById('chk-extract-1'); if (_c1) _c1.checked = !!_ex[1];
  const _c2 = document.getElementById('chk-extract-2'); if (_c2) _c2.checked = !!_ex[2];
  const _c3 = document.getElementById('chk-extract-3'); if (_c3) _c3.checked = !!_ex[3];
  updatePatchPreviewHint();
  renderPromptOutput();
  if (typeof renderGachaLockChips === 'function') renderGachaLockChips();
  if (typeof renderAtmosphereChips === 'function') renderAtmosphereChips();
  if (typeof updateExtractPartialWarning === 'function') updateExtractPartialWarning();
  if (typeof renderColorBalanceBar === 'function') renderColorBalanceBar();
  if (typeof renderEmphasisTray === 'function') renderEmphasisTray();
  if (typeof updateDetailCountBadges === 'function') updateDetailCountBadges();
  if (typeof updateBlockSummaries === 'function') updateBlockSummaries();
  if (typeof renderSearchSelectedTray === 'function') renderSearchSelectedTray();
  if (typeof updateStyleDnaUI === 'function') updateStyleDnaUI();
  if (typeof renderNegativePacksUI === 'function') renderNegativePacksUI();
}

function renderPresetsModal() {
  const list = document.getElementById('preset-list');
  list.innerHTML = '';
  config.presets.forEach((p) => {
    const card = document.createElement('button');
    card.type = 'button';
    card.className = 'text-left p-3.5 rounded-xl border border-slate-200 hover:border-indigo-400 hover:bg-indigo-50/40 transition-all space-y-1';
    const stepBadgeColor = p.step === 1 ? 'bg-indigo-100 text-indigo-700' : p.step === 2 ? 'bg-amber-100 text-amber-800' : 'bg-emerald-100 text-emerald-700';
    card.innerHTML = `
      <div class="flex items-center justify-between gap-2">
        <span class="px-2 py-0.5 text-[10px] font-bold rounded ${stepBadgeColor}">Step ${p.step}</span>
      </div>
      <div class="text-xs sm:text-sm font-bold text-slate-900">${escapeHtml(p.title)}</div>
      <div class="text-[11px] text-slate-500">${escapeHtml(p.desc)}</div>
    `;
    card.addEventListener('click', () => {
      appState = {
        ...appState,
        step: p.step,
        extendedMode: false,
        baseQuality: true,
        deliverable: '',
        linework: '',
        shadingBoundary: '',
        proportion: '',
        finishing: [],
        lens: '',
        negativeSpace: '',
        aspectRatio: '',
        texture: [],
        hairLength: '',
        hairBangs: '',
        hairArrange: [],
        hairTexture: [],
        hairAnime: [],
        hairColorPattern: '',
        hairSheen: '',
        hairSide: '',
        eyelashShape: '',
        eyelashColor: '',
        candidGaze: false,
        subtractionMode: false,
        outfitParts: [],
        outfitBottom: [],
        outfitGear: [],
        outfitMaterial: [],
        outfitColor: '',
        outfitColorPattern: '',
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
        hexMainEnabled: false,
        hexAccentEnabled: false,
        styleExtra: '',
        compExtra: '',
        bgExtra: '',
        manualEdited: false,
        ...JSON.parse(JSON.stringify(p.state))
      };
      migrateLegacyHairState(appState);
      closeModal('modal-presets');
      renderAll();
      showToast(`「${p.title}」を読み込みました`);
    });
    list.appendChild(card);
  });
}

function renderDictManager() {
  const select = document.getElementById('dict-add-category');
  const currentVal = select.value || 'style';
  select.innerHTML = '';
  Object.entries(config.categories).forEach(([key, cat]) => {
    const opt = document.createElement('option');
    opt.value = key;
    opt.textContent = cat.name;
    select.appendChild(opt);
  });
  if (config.categories[currentVal]) select.value = currentVal;

  renderDictItemsList(select.value);
  document.getElementById('dict-json-editor').value = JSON.stringify(config, null, 2);
}

function renderDictItemsList(catKey) {
  const list = document.getElementById('dict-items-list');
  const cat = config.categories[catKey];
  if (!cat) return;

  document.getElementById('dict-item-count').textContent = `${cat.items.length} 件`;
  list.innerHTML = '';
  cat.items.forEach(item => {
    const row = document.createElement('div');
    row.className = 'flex items-center justify-between gap-2 p-2.5 rounded-lg border border-slate-200 bg-white';
    row.innerHTML = `
      <div class="min-w-0">
        <div class="text-xs font-semibold text-slate-800 truncate">${escapeHtml(item.label)}${item.extendedOnly ? ' <span class="ml-1 px-1 py-0.5 text-[9px] rounded bg-rose-100 text-rose-700 font-bold">拡張</span>' : ''}</div>
        <div class="text-[11px] font-mono text-slate-500 truncate">${escapeHtml(item.tag)}</div>
      </div>
      <button type="button" class="p-1.5 text-slate-400 hover:text-rose-600 rounded-md hover:bg-rose-50 shrink-0" title="削除">
        <i data-lucide="trash-2" class="w-3.5 h-3.5"></i>
      </button>
    `;
    const delBtn = row.querySelector('button');
    delBtn.addEventListener('click', () => {
      setupTwoStepConfirm(delBtn, '確定', () => {
        cat.items = cat.items.filter(i => i.id !== item.id);
        if (!String(item.id).startsWith('custom_')) {
          if (!Array.isArray(config.deletedDefaultIds)) config.deletedDefaultIds = [];
          if (!config.deletedDefaultIds.includes(item.id)) config.deletedDefaultIds.push(item.id);
        }
        saveConfig();
        renderDictItemsList(catKey);
        document.getElementById('dict-json-editor').value = JSON.stringify(config, null, 2);
        renderAll();
        showToast(`「${item.label}」を削除しました`);
      });
    });
    list.appendChild(row);
  });
  if (window.lucide) lucide.createIcons();
}

function setupTwoStepConfirm(btn, confirmLabel, onConfirm) {
  if (btn.dataset.confirming === '1') {
    clearTimeout(Number(btn.dataset.confirmTimer));
    btn.dataset.confirming = '0';
    btn.innerHTML = btn.dataset.origHtml;
    btn.classList.remove('ring-2', 'ring-rose-400', 'bg-rose-50', 'text-rose-700');
    onConfirm();
    return;
  }
  btn.dataset.origHtml = btn.innerHTML;
  btn.dataset.confirming = '1';
  btn.textContent = confirmLabel;
  btn.classList.add('ring-2', 'ring-rose-400', 'bg-rose-50', 'text-rose-700');
  const timer = setTimeout(() => {
    if (btn.dataset.confirming === '1') {
      btn.dataset.confirming = '0';
      btn.innerHTML = btn.dataset.origHtml;
      btn.classList.remove('ring-2', 'ring-rose-400', 'bg-rose-50', 'text-rose-700');
    }
  }, 3000);
  btn.dataset.confirmTimer = String(timer);
}

const _modalHistoryStack = [];
function openModal(id) {
  const el = document.getElementById(id);
  if (!el || !el.classList.contains('hidden')) return;
  el.classList.remove('hidden');
  el.classList.add('flex');
  _modalHistoryStack.push(id);
  try { history.pushState({ overlay: 'modal', id }, ''); } catch (e) {}
}

function closeModal(id, fromPopstate = false) {
  const el = document.getElementById(id);
  if (!el) return;
  el.classList.add('hidden');
  el.classList.remove('flex');
  const idx = _modalHistoryStack.lastIndexOf(id);
  if (idx >= 0) _modalHistoryStack.splice(idx, 1);
  if (!fromPopstate && history.state && history.state.overlay === 'modal' && history.state.id === id) {
    try { history.back(); } catch (e) {}
  }
}

// Event Bindings
let whiteBgManualOverride = false;

document.getElementById('chk-focus-mode').addEventListener('change', e => {
  appState.focusMode = e.target.checked;
  updateStepUI();
  scheduleDraftSave();
});

document.querySelectorAll('.step-tab').forEach(btn => {
  btn.addEventListener('click', () => {
    const nextStep = Number(btn.dataset.step);
    appState.step = nextStep;
    if (!whiteBgManualOverride) {
      appState.whiteBg = (nextStep !== 3);
    } else if (nextStep === 3) {
      appState.whiteBg = false;
    }
    appState.manualEdited = false;
    renderAll();
  });
});

function syncExtendedModeCheckboxes() {
  const isExt = Boolean(appState.extendedMode);
  ['chk-extended-mode', 'chk-editor-extended-mode', 'start-extended-toggle'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.checked = isExt;
  });
  const pill = document.getElementById('editor-extended-pill');
  if (pill) {
    pill.className = isExt
      ? 'inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-xl border border-rose-300 bg-rose-50 hover:bg-rose-100 text-[11px] font-bold text-rose-800 cursor-pointer select-none shrink-0 transition-colors'
      : 'inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-[11px] font-semibold text-slate-600 cursor-pointer select-none shrink-0 transition-colors';
  }
}

function setExtendedMode(enabled) {
  appState.extendedMode = Boolean(enabled);
  if (appState.extendedMode) {
    let minorCleared = false;
    if (appState.ageGroup === 'ag1' || appState.ageGroup === 'ag2') {
      appState.ageGroup = 'ag4';
      minorCleared = true;
    }
    if (appState.modelDialect !== 'sdxl_nai') {
      appState.modelDialect = 'sdxl_nai';
      showToast(minorCleared
        ? '拡張モードON：未成年年齢区分を青年(20代)へ変更し、SDXL / NovelAIに切り替えました'
        : '拡張モードON：規約上対応外モデルを除外し SDXL / NovelAI に切り替えました');
    } else if (minorCleared) {
      showToast('拡張モードON：未成年年齢区分は選択不可のため青年(20代)へ変更しました');
    } else {
      showToast('大人向け拡張モードをONにしました');
    }
  } else {
    clearExtendedSelections();
    showToast('大人向け拡張モードをOFFにしました');
  }
  syncExtendedModeCheckboxes();
  appState.manualEdited = false;
  renderAll();
  if (typeof window._syncStartScreenUIFn === 'function') window._syncStartScreenUIFn();
}

document.getElementById('chk-extended-mode').addEventListener('change', e => setExtendedMode(e.target.checked));
const _chkEditorExt = document.getElementById('chk-editor-extended-mode');
if (_chkEditorExt) _chkEditorExt.addEventListener('change', e => setExtendedMode(e.target.checked));

document.getElementById('select-model-dialect').addEventListener('change', e => {
  appState.modelDialect = e.target.value;
  appState.manualEdited = false;
  renderPromptOutput();
});

['main', 'accent'].forEach(kind => {
  const cap = kind === 'main' ? 'Main' : 'Accent';
  document.getElementById(`chk-hex-${kind}`).addEventListener('change', e => {
    appState[`hex${cap}Enabled`] = e.target.checked;
    appState.manualEdited = false;
    renderPromptOutput();
  });
  document.getElementById(`input-hex-${kind}`).addEventListener('input', e => {
    appState[`hex${cap}Color`] = e.target.value;
    appState.manualEdited = false;
    renderPromptOutput();
  });
  document.getElementById(`input-hex-${kind}-target`).addEventListener('input', e => {
    appState[`hex${cap}Target`] = e.target.value;
    appState.manualEdited = false;
    renderPromptOutput();
  });
});

document.getElementById('chk-candid-gaze').addEventListener('change', e => {
  appState.candidGaze = e.target.checked;
  if (appState.candidGaze && appState.gaze === 'gz1') {
    appState.gaze = '';
  }
  appState.manualEdited = false;
  renderAll();
});

document.getElementById('chk-auto-enrich').addEventListener('change', e => {
  appState.autoEnrich = e.target.checked;
  appState.manualEdited = false;
  renderPromptOutput();
});

document.getElementById('chk-subtraction-mode').addEventListener('change', e => {
  appState.subtractionMode = e.target.checked;
  appState.manualEdited = false;
  renderPromptOutput();
});

document.getElementById('chk-base-quality').addEventListener('change', e => {
  appState.baseQuality = e.target.checked;
  appState.manualEdited = false;
  renderPromptOutput();
});

document.getElementById('chk-white-bg').addEventListener('change', e => {
  whiteBgManualOverride = true;
  appState.whiteBg = e.target.checked;
  appState.manualEdited = false;
  renderAll();
});

document.getElementById('chk-include-negative').addEventListener('change', e => {
  appState.includeNegative = e.target.checked;
  appState.manualEdited = false;
  renderPromptOutput();
  if (typeof renderNegativePacksUI === 'function') renderNegativePacksUI();
});

const btnStyleStd = document.getElementById('btn-apply-style-standard');
if (btnStyleStd) {
  btnStyleStd.addEventListener('click', () => {
    if (!appState.style) {
      showToast('先に画風を1つ選択してください');
      return;
    }
    const preset = STANDARD_STYLE_MAP[appState.style];
    if (!preset) {
      showToast('この画風のおすすめセットは未定義です');
      return;
    }
    const stItem = (config.categories.style.items || []).find(i => i.id === appState.style);
    applyStandardSet(preset, stItem ? stItem.label : '画風');
  });
}

const btnBgStd = document.getElementById('btn-apply-bg-standard');
if (btnBgStd) {
  btnBgStd.addEventListener('click', () => {
    if (!appState.background) {
      showToast('先に背景を1つ選択してください');
      return;
    }
    const bgItem = (config.categories.background.items || []).find(i => i.id === appState.background);
    const preset = (bgItem && STANDARD_BG_GENRE_MAP[bgItem.genre]) || { lighting: ['lt5'], foreground: '' };
    if (appState.whiteBg) {
      appState.whiteBg = false;
      whiteBgManualOverride = true;
    }
    applyStandardSet(preset, bgItem ? bgItem.label : '背景');
  });
}

const btnConfirmProv = document.getElementById('btn-confirm-provisional');
if (btnConfirmProv) {
  btnConfirmProv.addEventListener('click', () => {
    appState.provisionalKeys = {};
    appState.provisionalPrev = {};
    renderAll();
    showToast('仮セットの項目をすべて確定しました');
  });
}

const btnClearProv = document.getElementById('btn-clear-provisional');
if (btnClearProv) {
  btnClearProv.addEventListener('click', () => {
    const keys = Object.keys(appState.provisionalKeys || {});
    keys.forEach(k => {
      if (appState.provisionalPrev && (k in appState.provisionalPrev)) {
        appState[k] = appState.provisionalPrev[k];
      } else {
        appState[k] = Array.isArray(appState[k]) ? [] : '';
      }
    });
    appState.provisionalKeys = {};
    appState.provisionalPrev = {};
    appState.manualEdited = false;
    renderAll();
    showToast('仮セットを元の状態に戻しました');
  });
}

const inputBindings = [
  ['input-style-extra', 'styleExtra'],
  ['input-comp-extra', 'compExtra'],
  ['input-char-extra', 'charExtra'],
  ['input-action-extra', 'actionExtra'],
  ['input-bg-extra', 'bgExtra']
];
inputBindings.forEach(([id, key]) => {
  document.getElementById(id).addEventListener('input', e => {
    appState[key] = e.target.value;
    appState.manualEdited = false;
    renderPromptOutput();
  });
});

document.getElementById('output-prompt').addEventListener('input', e => {
  appState.manualEdited = true;
  document.getElementById('btn-sync-reset').classList.remove('hidden');
  document.getElementById('prompt-char-count').textContent = `${e.target.value.length} chars`;
});

document.getElementById('output-negative').addEventListener('input', e => {
  appState.negativeText = e.target.value;
  if (appState.includeNegative) appState.manualEdited = false;
  renderPromptOutput();
  if (typeof renderNegativePacksUI === 'function') renderNegativePacksUI();
});

document.getElementById('btn-recipe-to-memo').addEventListener('click', () => {
  const recipe = buildJapaneseRecipe();
  const memoEl = document.getElementById('input-record-memo');
  if (memoEl) {
    memoEl.value = recipe;
    showToast('日本語レシピを保存用メモ欄に転記しました');
  }
});

const btnFixConflict = document.getElementById('btn-fix-conflict');
if (btnFixConflict) {
  btnFixConflict.addEventListener('click', () => {
    const active = getActiveConflicts();
    if (!active.length) return;
    const first = active[0];
    const val = appState[first.catKey];
    if (Array.isArray(val)) {
      appState[first.catKey] = val.filter(id => id !== first.itemId);
    } else if (val === first.itemId) {
      appState[first.catKey] = '';
    }
    appState.manualEdited = false;
    renderAll();
    showToast('相性の悪い組み合わせを1件解除しました');
  });
}

document.getElementById('btn-slim-prompt').addEventListener('click', () => {
  let trimmed = 0;
  const trimTo = (arr, maxLen) => {
    if (Array.isArray(arr) && arr.length > maxLen) {
      trimmed += (arr.length - maxLen);
      arr.splice(maxLen);
    }
  };
  trimTo(appState.finishing, 1);
  trimTo(appState.texture, 1);
  trimTo(appState.hairAnime, 1);
  trimTo(appState.outfitMaterial, 1);
  trimTo(appState.motionCue, 1);
  trimTo(appState.effect, 1);
  trimTo(appState.lighting, 2);
  if (trimmed === 0 && (appState.outfitGear || []).length > 1) {
    trimTo(appState.outfitGear, 1);
  }
  if (trimmed > 0) {
    appState.manualEdited = false;
    renderAll();
    showToast(`優先度の低い装飾を${trimmed}件整理してスリム化しました`);
  } else {
    showToast('これ以上自動で削れる重複装飾はありません（自由記述などを調整してください）');
  }
});

document.getElementById('btn-sync-reset').addEventListener('click', () => {
  appState.manualEdited = false;
  renderPromptOutput();
});

document.getElementById('btn-rand-char').addEventListener('click', () => {
  appState.hairColor = pickRandomItem('hairColor');
  appState.hairLength = pickRandomItem('hairLength');
  appState.hairBangs = pickRandomItem('hairBangs');
  appState.hairArrange = Math.random() < 0.5 ? [pickRandomItem('hairArrange')].filter(Boolean) : [];
  appState.hairTexture = [pickRandomItem('hairTexture')].filter(Boolean);
  appState.eyeColor = [pickRandomItem('eyeColor')].filter(Boolean);
  appState.charTraits = Math.random() < 0.6 ? [pickRandomItem('charTraits')].filter(Boolean) : [];
  appState.manualEdited = false;
  renderAll();
  showToast('キャラの髪型・瞳・特徴をおまかせで組み合わせました');
});

document.getElementById('btn-rand-action').addEventListener('click', () => {
  appState.expression = pickRandomItem('expression');
  const pickedPose = pickRandomItem('pose');
  appState.pose = [pickedPose].filter(Boolean);
  appState.outfit = pickRandomItem('outfit');
  appState.colorPalette = Math.random() < 0.7 ? pickRandomItem('colorPalette') : '';
  appState.heldItem = pickCompatibleHeldItem(pickedPose, 0.45);
  appState.gaze = pickRandomItem('gaze');
  appState.manualEdited = false;
  renderAll();
  showToast('表情・ポーズ・衣装・小道具をおまかせで組み合わせました（手ふさがり衝突回避）');
});

document.getElementById('btn-rand-bg').addEventListener('click', () => {
  appState.whiteBg = false;
  appState.background = pickRandomItem('background');
  const lightLocked = (typeof isDnaLocked === 'function') && isDnaLocked('lighting');
  if (!lightLocked) {
    appState.lighting = [pickRandomItem('lighting')].filter(Boolean);
  }
  appState.effect = Math.random() < 0.6 ? [pickRandomItem('effect')].filter(Boolean) : [];
  appState.foreground = Math.random() < 0.5 ? pickRandomItem('foreground') : '';
  appState.manualEdited = false;
  renderAll();
  showToast(lightLocked ? '背景・効果をおまかせ変更しました（光はJSON固定を維持）' : '背景・ライティング・効果をおまかせで組み合わせました');
});

document.getElementById('btn-clear-char').addEventListener('click', e => {
  setupTwoStepConfirm(e.currentTarget, '本当にリセット？', () => {
    appState.gender = '';
    appState.hairColor = '';
    appState.hairLength = '';
    appState.hairBangs = '';
    appState.hairArrange = [];
    appState.hairTexture = [];
    appState.hairAnime = [];
    appState.eyes = [];
  appState.eyePupil = [];
    appState.eyeColor = [];
    appState.eyelashShape = '';
    appState.eyelashColor = '';
    appState.eyebrowShape = '';
    appState.mouthMakeup = [];
    appState.bodyType = '';
    appState.charTraits = [];
    appState.charExtra = '';
    appState.manualEdited = false;
    renderAll();
    showToast('キャラクター固定特徴をリセットしました');
  });
});

document.getElementById('btn-clear-action').addEventListener('click', e => {
  setupTwoStepConfirm(e.currentTarget, '本当にリセット？', () => {
    appState.expression = '';
  appState.mangaMarks = [];
    appState.pose = [];
    appState.outfit = '';
    appState.outfitParts = [];
    appState.outfitBottom = [];
    appState.outfitGear = [];
    appState.outfitMaterial = [];
    appState.gaze = '';
    appState.motionCue = [];
    appState.candidGaze = false;
    appState.heldItem = [];
    appState.colorPalette = '';
    appState.actionExtra = '';
    appState.manualEdited = false;
    renderAll();
    showToast('ポーズ・表情・衣装をリセットしました');
  });
});

// Copy Actions
document.getElementById('btn-copy-raw').addEventListener('click', () => {
  const prompt = document.getElementById('output-prompt').value.trim();
  if (!prompt) return showToast('プロンプトが空です', 'error');
  copyText(prompt, '英語プロンプトをコピーしました');
});

document.getElementById('btn-copy-negative').addEventListener('click', () => {
  const neg = getEffectiveNegativeText();
  if (!neg) return showToast('ネガティブプロンプトが空です', 'error');
  copyText(neg, 'ネガティブプロンプトをコピーしました');
});

document.querySelectorAll('input[name="step1_outfit_mode"]').forEach(radio => {
  radio.addEventListener('change', e => {
    appState.step1OutfitMode = e.target.value;
    appState.manualEdited = false;
    renderAll();
  });
});

document.getElementById('btn-jump-step2-outfit').addEventListener('click', () => {
  appState.step = 2;
  renderAll();
  if (typeof setBlockExpanded === 'function') setBlockExpanded(4, true);
  setTimeout(() => {
    const outfitEl = document.getElementById('chips-outfit') || document.getElementById('block-4');
    if (outfitEl) outfitEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }, 60);
  if (typeof setGuideMood === 'function') setGuideMood('wink', '衣装を選んだら Step① に戻ってもそのまま反映されるよ！');
});

document.querySelectorAll('.chk-patch-target').forEach(chk => {
  chk.addEventListener('change', updatePatchPreviewHint);
});
document.getElementById('input-patch-note').addEventListener('input', updatePatchPreviewHint);

document.getElementById('btn-copy-patch').addEventListener('click', () => {
  const data = buildPatchPromptData();
  if (!data) {
    return showToast('修正したい項目を1つ以上選ぶか、修正メモを入力してください', 'error');
  }
  const payload = [
    '【部分修正指示（添付画像の同一性を維持して一部のみ変更）】',
    '直前に生成した画像をチャットに添付し、以下の指示で変更箇所のみを再生成してください。',
    '',
    `Preserve (Keep identical to the attached image): ${data.preserveText}`,
    '',
    'Change ONLY:',
    data.changeText
  ].join('\n');
  copyText(payload, '部分修正用プロンプトをコピーしました！変更したい画像を添付して送信してください');
});

document.getElementById('btn-copy-chat').addEventListener('click', () => {
  const ex = appState.extractSteps || { 1: true, 2: true, 3: true };
  const activeKey = [1, 2, 3].filter(n => ex[n]).join('');
  if (!activeKey) {
    return showToast('プロンプト抽出範囲で少なくとも1つのステップを選択してください', 'error');
  }

  const prompt = document.getElementById('output-prompt').value.trim();
  if (!prompt) return showToast('プロンプトが空です', 'error');

  const { b1Parts, b3Parts } = getStep1Parts();
  const charAnchor = b3Parts.filter(Boolean).join(', ');
  const styleAnchor = b1Parts.filter(Boolean).join(', ');
  const preserveAnchor = [charAnchor, styleAnchor].filter(Boolean).join(', ');

  const instructionMap = {
    '1': '【抽出範囲：ステップ①（キャラクター設定画）】\n指定されたシート形式・レイアウト構成を厳守し、以下のプロンプトで新規キャラクターの基準画像を生成してください。',
    '2': `【抽出範囲：ステップ②（ポーズ・構図・衣装展開）】\n直前のキャラクター画像を参照し、以下を厳密に維持（Preserve）した上で、今回の構図・ポーズ・衣装のみ（Change ONLY）を適用して生成してください。\nPreserve（維持する特徴）: exact face, character identity, ${preserveAnchor}`,
    '3': `【抽出範囲：ステップ③（背景・ライティング・効果の合成）】\n直前のキャラクター画像を参照し、キャラクターの造形・ポーズ・衣装・表情をそのまま維持（Preserve）した上で、以下の背景と環境光のみ（Change ONLY）を自然に馴染ませて生成してください。\nPreserve（維持する特徴）: exact character design, pose, expression, outfit, ${charAnchor}`,
    '12': '【抽出範囲：ステップ①＋②（キャラ設定＋構図・ポーズ・衣装）】\n以下のプロンプトで指定されたキャラクター・構図・ポーズ・衣装の画像を生成してください。',
    '23': `【抽出範囲：ステップ②＋③（構図・ポーズ・衣装＋背景・環境光）】\n直前のステップ①のキャラクター画像を参照し、顔立ち・髪型・絵柄を維持（Preserve）した上で、以下の構図・ポーズ・衣装および背景・環境光で一枚絵を生成してください。\nPreserve（維持する特徴）: exact face, character identity, ${preserveAnchor}`,
    '13': '【抽出範囲：ステップ①＋③（キャラ設定＋背景・環境光）】\n以下のプロンプトで指定されたキャラクターと背景・環境光を組み合わせて画像を生成してください。',
    '123': '【抽出範囲：ステップ①〜③統合（全要素）】\n以下のプロンプトでキャラクター設定から構図・ポーズ・背景・環境光までを一括して画像を生成してください。'
  };
  const stepInstruction = instructionMap[activeKey];

  let payload = `${stepInstruction}\n\nプロンプト:\n${prompt}`;
  const effNeg = getEffectiveNegativeText();
  const _hasDnaAvoid = (typeof isDnaLocked === 'function') && isDnaLocked('avoid');
  if ((appState.includeNegative || _hasDnaAvoid) && effNeg && appState.modelDialect === 'sdxl_nai') {
    payload += `\n\n避ける要素（ネガティブ指示）:\n${effNeg}`;
  }
  copyText(payload, 'チャット送信用の指示文をコピーしました！このままチャットに貼り付けてください');
});

// Modals
document.getElementById('btn-open-presets').addEventListener('click', () => {
  renderPresetsModal();
  openModal('modal-presets');
});

document.getElementById('btn-open-dict').addEventListener('click', () => {
  renderDictManager();
  openModal('modal-dict');
});

document.querySelectorAll('[data-close-modal]').forEach(btn => {
  btn.addEventListener('click', () => closeModal(btn.dataset.closeModal));
});

['modal-presets', 'modal-dict', 'modal-records', 'modal-spec-card', 'modal-style-dna'].forEach(modalId => {
  const modalEl = document.getElementById(modalId);
  if (modalEl) {
    modalEl.addEventListener('click', e => {
      if (e.target === modalEl) closeModal(modalId);
    });
  }
});

document.addEventListener('keydown', e => {
  if (e.key === 'Escape') {
    ['modal-presets', 'modal-dict', 'modal-records', 'modal-spec-card', 'modal-style-dna'].forEach(closeModal);
  }
});

document.querySelectorAll('.dict-tab').forEach(tab => {
  tab.addEventListener('click', () => {
    const target = tab.dataset.dictTab;
    document.querySelectorAll('.dict-tab').forEach(t => {
      if (t.dataset.dictTab === target) {
        t.className = 'dict-tab pb-2.5 font-semibold border-b-2 border-indigo-600 text-indigo-600';
      } else {
        t.className = 'dict-tab pb-2.5 font-medium border-b-2 border-transparent text-slate-500 hover:text-slate-800';
      }
    });
    document.getElementById('dict-panel-edit').classList.toggle('hidden', target !== 'edit');
    document.getElementById('dict-panel-json').classList.toggle('hidden', target !== 'json');
  });
});

document.getElementById('dict-add-category').addEventListener('change', e => {
  renderDictItemsList(e.target.value);
});

document.getElementById('btn-dict-add').addEventListener('click', () => {
  const catKey = document.getElementById('dict-add-category').value;
  const label = document.getElementById('dict-add-label').value.trim();
  const tag = document.getElementById('dict-add-tag').value.trim();
  if (!label || !tag) {
    return showToast('日本語ラベルと英語タグの両方を入力してください', 'error');
  }
  const newId = 'custom_' + Date.now();
  const isExtOnly = document.getElementById('dict-add-extended').checked;
  const newItem = isExtOnly ? { id: newId, label, tag, extendedOnly: true } : { id: newId, label, tag };
  config.categories[catKey].items.push(newItem);
  saveConfig();
  document.getElementById('dict-add-label').value = '';
  document.getElementById('dict-add-tag').value = '';
  document.getElementById('dict-add-extended').checked = false;
  renderDictItemsList(catKey);
  document.getElementById('dict-json-editor').value = JSON.stringify(config, null, 2);
  renderAll();
  showToast(`「${label}」を辞書に追加しました`);
});

document.getElementById('btn-json-download').addEventListener('click', () => {
  const blob = new Blob([JSON.stringify(config, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `character_prompt_dictionary.json`;
  a.click();
  URL.revokeObjectURL(url);
  showToast('辞書JSONをダウンロードしました');
});

document.getElementById('input-json-file').addEventListener('change', e => {
  const file = e.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = ev => {
    document.getElementById('dict-json-editor').value = ev.target.result;
    showToast('ファイルを読み込みました。「このJSONをアプリに反映する」を押してください');
  };
  reader.readAsText(file);
});

document.getElementById('btn-json-apply').addEventListener('click', () => {
  try {
    const parsed = sanitizeImportedConfig(JSON.parse(document.getElementById('dict-json-editor').value));
    if (!parsed.categories || !parsed.presets) {
      return showToast('JSONの形式が正しくありません（categoriesとpresetsが必要です）', 'error');
    }
    config = parsed;
    saveConfig();
    renderDictManager();
    renderAll();
    showToast('新しい辞書JSONを反映しました！');
  } catch (err) {
    showToast('JSONの構文エラーがあります', 'error');
  }
});

document.getElementById('btn-dict-reset').addEventListener('click', e => {
  setupTwoStepConfirm(e.currentTarget, '本当に初期化する？', () => {
    config = JSON.parse(JSON.stringify(DEFAULT_CONFIG));
    saveConfig();
    renderDictManager();
    renderAll();
    showToast('辞書を初期状態に戻しました');
  });
});

// Records Management
let savedRecords = loadRecords();

const RECORDS_BACKUP_KEY = `${RECORDS_STORAGE_KEY}_backup_prev`;
const RECORDS_VER_KEY = `${RECORDS_STORAGE_KEY}_version`;
let _recordsMigratedCount = 0;

function migrateRecordArray(records) {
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

function updateRecordsRestoreBtn() {
  const btn = document.getElementById('btn-records-restore-backup');
  if (!btn) return;
  let hasBackup = false;
  try { hasBackup = Boolean(localStorage.getItem(RECORDS_BACKUP_KEY)); } catch (e) {}
  btn.classList.toggle('hidden', !hasBackup);
}

function loadRecords() {
  try {
    const raw = localStorage.getItem(RECORDS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        const lastVer = localStorage.getItem(RECORDS_VER_KEY);
        if (lastVer !== APP_VERSION) {
          try { localStorage.setItem(RECORDS_BACKUP_KEY, raw); } catch (e) {}
          const { list, migrated } = migrateRecordArray(parsed);
          _recordsMigratedCount = migrated;
          try {
            localStorage.setItem(RECORDS_STORAGE_KEY, JSON.stringify(list));
            localStorage.setItem(RECORDS_VER_KEY, APP_VERSION);
          } catch (e) {}
          return list;
        }
        return parsed;
      }
    }
  } catch (e) {}
  return [];
}

function saveRecords() {
  let ok = false;
  try {
    localStorage.setItem(RECORDS_STORAGE_KEY, JSON.stringify(savedRecords));
    localStorage.setItem(RECORDS_VER_KEY, APP_VERSION);
    ok = (localStorage.getItem(RECORDS_STORAGE_KEY) !== null);
  } catch (e) {
    notifyStorageError();
  }
  updateRecordsBadge();
  return ok;
}

function updateRecordsBadge() {
  const badge = document.getElementById('records-count-badge');
  if (badge) badge.textContent = String(savedRecords.length);
  updateRecordsRestoreBtn();
}

function renderRecordsModal() {
  const list = document.getElementById('records-list');
  const countEl = document.getElementById('records-modal-count');
  countEl.textContent = `${savedRecords.length} 件`;
  list.innerHTML = '';

  if (savedRecords.length === 0) {
    list.innerHTML = '<div class="text-center py-10 text-xs sm:text-sm text-slate-400">まだ保存された作成記録はありません。右側の「この設定を記録に保存」から保存できます。</div>';
    return;
  }

  savedRecords.forEach(rec => {
    const card = document.createElement('div');
    card.className = 'p-4 rounded-xl border border-slate-200 bg-white space-y-2 shadow-sm';
    const recState = (rec && rec.state && typeof rec.state === 'object') ? rec.state : {};
    const recStep = recState.step || 1;
    const stepBadgeColor = recStep === 1 ? 'bg-indigo-100 text-indigo-700' : recStep === 2 ? 'bg-amber-100 text-amber-800' : 'bg-emerald-100 text-emerald-700';
    card.innerHTML = `
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div class="flex items-center gap-2 min-w-0">
          <span class="px-2 py-0.5 text-[10px] font-bold rounded ${stepBadgeColor}">Step ${recStep}</span>
          <span class="text-xs sm:text-sm font-bold text-slate-900 truncate">${escapeHtml(rec.name)}</span>
          <span class="text-[10px] text-slate-400">${escapeHtml(rec.version || APP_VERSION)}</span>
        </div>
        <span class="text-[11px] text-slate-400">${escapeHtml(rec.createdAt)}</span>
      </div>
      ${rec.memo ? `<p class="text-xs text-slate-600 bg-slate-50 px-2.5 py-1.5 rounded-lg border border-slate-100">${escapeHtml(rec.memo)}</p>` : ''}
      <div class="text-[11px] font-mono text-slate-500 bg-slate-50 p-2 rounded-lg border border-slate-100 line-clamp-2">${escapeHtml(rec.prompt)}</div>
      <div class="flex flex-wrap items-center gap-1.5 pt-1">
        <button type="button" class="btn-rec-load px-2.5 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-medium transition-colors">呼び出す（復元）</button>
        <button type="button" class="btn-rec-step2 px-2.5 py-1.5 rounded-lg bg-amber-100 hover:bg-amber-200 text-amber-900 text-xs font-medium transition-colors">復元してStep②へ</button>
        <button type="button" class="btn-rec-step3 px-2.5 py-1.5 rounded-lg bg-emerald-100 hover:bg-emerald-200 text-emerald-900 text-xs font-medium transition-colors">復元してStep③へ</button>
        <button type="button" class="btn-rec-part-char px-2.5 py-1.5 rounded-lg bg-white hover:bg-indigo-50 text-indigo-800 border border-indigo-200 text-xs font-medium transition-colors">髪・顔だけ</button>
        <button type="button" class="btn-rec-part-action px-2.5 py-1.5 rounded-lg bg-white hover:bg-rose-50 text-rose-800 border border-rose-200 text-xs font-medium transition-colors">衣装・ポーズだけ</button>
        <button type="button" class="btn-rec-part-bg px-2.5 py-1.5 rounded-lg bg-white hover:bg-emerald-50 text-emerald-800 border border-emerald-200 text-xs font-medium transition-colors">背景・光だけ</button>
        <button type="button" class="btn-rec-copy px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-medium transition-colors">コピー</button>
        <button type="button" class="btn-rec-del px-2 py-1.5 rounded-lg text-rose-600 hover:bg-rose-50 text-xs font-medium ml-auto transition-colors">削除</button>
      </div>
    `;

    const restoreAndGo = (targetStep) => {
      appState = migrateLegacyHairState(JSON.parse(JSON.stringify(recState)));
      if (typeof normalizeStyleDna === 'function') appState.styleDna = normalizeStyleDna(appState.styleDna);
      if (targetStep) {
        appState.step = targetStep;
        appState.manualEdited = false;
        appState.extractSteps = targetStep === 2 ? { 1: false, 2: true, 3: false } : { 1: false, 2: false, 3: true };
      } else {
        document.getElementById('output-prompt').value = rec.prompt;
      }
      closeModal('modal-records');
      renderAll();
      if (!targetStep && recState.manualEdited) {
        document.getElementById('output-prompt').value = rec.prompt;
        document.getElementById('prompt-char-count').textContent = `${rec.prompt.length} chars`;
      }
      showToast(targetStep ? `「${rec.name}」を復元し Step${targetStep === 2 ? '②' : '③'} へ進みました` : `「${rec.name}」を復元しました`);
    };
    card.querySelector('.btn-rec-load').addEventListener('click', () => restoreAndGo(0));
    card.querySelector('.btn-rec-step2').addEventListener('click', () => restoreAndGo(2));
    card.querySelector('.btn-rec-step3').addEventListener('click', () => restoreAndGo(3));

    const restorePart = (keys, partLabel) => {
      keys.forEach(k => {
        if (Object.prototype.hasOwnProperty.call(recState, k)) {
          appState[k] = JSON.parse(JSON.stringify(recState[k]));
        }
      });
      appState = migrateLegacyHairState(appState);
      appState.manualEdited = false;
      closeModal('modal-records');
      renderAll();
      scheduleDraftSave();
      showToast(`「${rec.name}」の${partLabel}を読み込みました`);
    };
    const CHAR_KEYS = ['gender','hairColor','hairColorPattern','hairSheen','hairSide','hairLength','hairBangs','hairArrange','hairTexture','hairAnime','eyes','eyeColor','eyelashShape','eyelashColor','eyebrowShape','mouthMakeup','eyePupil','ageGroup','bodyType','skinTone','skinTexture','skinBlush','bodyParts','facialHair','charTraits','bodySide','charExtra'];
    const ACTION_KEYS = ['expression','mangaMarks','pose','outfit','outfitColor','outfitColorPattern','outfitParts','outfitBottom','outfitGear','outfitMaterial','gaze','motionCue','heldItem','colorPalette','candidGaze','actionExtra'];
    const BG_KEYS = ['whiteBg','background','lighting','effect','foreground','texture','subtractionMode','bgExtra','hexMainEnabled','hexMainColor','hexMainTarget','hexAccentEnabled','hexAccentColor','hexAccentTarget'];
    card.querySelector('.btn-rec-part-char').addEventListener('click', () => restorePart(CHAR_KEYS, '髪・顔・体格'));
    card.querySelector('.btn-rec-part-action').addEventListener('click', () => restorePart(ACTION_KEYS, '衣装・ポーズ'));
    card.querySelector('.btn-rec-part-bg').addEventListener('click', () => restorePart(BG_KEYS, '背景・光'));

    card.querySelector('.btn-rec-copy').addEventListener('click', () => {
      copyText(rec.prompt, `「${rec.name}」のプロンプトをコピーしました`);
    });

    const recDelBtn = card.querySelector('.btn-rec-del');
    recDelBtn.addEventListener('click', () => {
      setupTwoStepConfirm(recDelBtn, '本当に削除？', () => {
        savedRecords = savedRecords.filter(r => r.id !== rec.id);
        saveRecords();
        renderRecordsModal();
        showToast(`「${rec.name}」を削除しました`);
      });
    });

    list.appendChild(card);
  });
}

function buildAutoRecordTitle() {
  const shortLabel = (catKey, id) => {
    const lbl = findLabel(catKey, id) || '';
    return lbl.replace(/（.*?）/g, '').trim();
  };
  const parts = [];
  const hair = [shortLabel('hairColor', appState.hairColor), shortLabel('hairLength', appState.hairLength)].filter(Boolean).join('');
  if (hair) parts.push(hair);
  const gender = shortLabel('gender', appState.gender);
  if (gender) parts.push(gender);
  const outfit = shortLabel('outfit', appState.outfit);
  const style = shortLabel('style', appState.style);
  const bg = !appState.whiteBg ? shortLabel('background', appState.background) : '';
  if (appState.step === 2 && outfit) parts.push(outfit);
  else if (appState.step === 3 && bg) parts.push(bg);
  else if (outfit) parts.push(outfit);
  else if (style) parts.push(style);
  const core = parts.slice(0, 3).join('・');
  return core ? `${core} (Step${appState.step})` : `Step${appState.step} キャラ設定`;
}

function buildAutoRecordMemo() {
  const recipe = buildJapaneseRecipe();
  return recipe && !recipe.startsWith('項目を選択すると') ? recipe : '';
}

document.getElementById('btn-auto-fill-record').addEventListener('click', () => {
  document.getElementById('input-record-name').value = buildAutoRecordTitle();
  document.getElementById('input-record-memo').value = buildAutoRecordMemo();
  showToast('名前とメモを自動入力しました');
});

document.getElementById('btn-save-record').addEventListener('click', () => {
  const prompt = document.getElementById('output-prompt').value.trim();
  if (!prompt) return showToast('プロンプトが空のため保存できません', 'error');

  const nameInput = document.getElementById('input-record-name');
  const memoInput = document.getElementById('input-record-memo');
  const now = new Date();
  const pad = n => String(n).padStart(2, '0');
  const timestamp = `${now.getFullYear()}/${pad(now.getMonth() + 1)}/${pad(now.getDate())} ${pad(now.getHours())}:${pad(now.getMinutes())}`;
  const name = nameInput.value.trim() || buildAutoRecordTitle();
  const memo = memoInput.value.trim() || buildAutoRecordMemo();

  savedRecords.unshift({
    id: 'rec_' + Date.now(),
    name,
    memo,
    version: APP_VERSION,
    createdAt: timestamp,
    prompt,
    state: JSON.parse(JSON.stringify(appState))
  });
  const persisted = saveRecords();
  nameInput.value = '';
  memoInput.value = '';
  if (persisted) {
    showToast(`「${name}」を作成記録に保存しました`);
  } else {
    showToast(`「${name}」を一時保存しました（ブラウザ保存が制限中のため、JSON書き出しをおすすめします）`, 'error');
  }
});

// --- 1-Axis Random Spin & Mood Scene Packs (ver2.30) ---
let _creativeUndoSnapshot = null;
function saveCreativeUndo() {
  _creativeUndoSnapshot = JSON.parse(JSON.stringify(appState));
  const undoBtn = document.getElementById('btn-spin-undo');
  if (undoBtn) undoBtn.classList.remove('hidden');
}
function pickRandomItemObj(catKey, excludeId) {
  const items = ((config.categories[catKey] && config.categories[catKey].items) || [])
    .filter(i => (appState.extendedMode || !i.extendedOnly) && i.id !== excludeId);
  if (!items.length) return null;
  return items[Math.floor(Math.random() * items.length)];
}
const MOOD_SCENE_PACKS = {
  dusk_farewell: { label: '夕暮れの別れ', background: 'bg10', lighting: ['lt2'], expression: 'ex9', composition: ['cp5'], effect: ['ef5'] },
  rainy_neon: { label: '雨のネオン街', background: 'bg4', lighting: ['lt4'], expression: 'ex5', composition: ['cp2'], effect: ['ef3'] },
  campfire_rest: { label: '焚き火の休息', background: 'bg1', lighting: ['lt7'], expression: 'ex2', composition: ['cp3'], effect: ['ef6'] },
  dawn_departure: { label: '朝霧の旅立ち', background: 'bg19', lighting: ['lt10'], expression: 'ex1', composition: ['cp1'], effect: ['ef5'] },
  shrine_night: { label: '神社と月夜', background: 'bg7', lighting: ['lt9'], expression: 'ex10', composition: ['cp3'], effect: ['ef2'] },
  battle_resolve: { label: '戦場の決意', background: 'bg18', lighting: ['lt1'], expression: 'ex5', composition: ['cp6'], effect: ['ef11'] }
};

const btnSpinOutfit = document.getElementById('btn-spin-outfit');
if (btnSpinOutfit) {
  btnSpinOutfit.addEventListener('click', () => {
    saveCreativeUndo();
    const o = pickRandomItemObj('outfit', appState.outfit);
    const oc = pickRandomItemObj('outfitColor', appState.outfitColor);
    if (o) appState.outfit = o.id;
    if (oc) appState.outfitColor = oc.id;
    appState.outfitColorPattern = '';
    appState.colorPalette = '';
    appState.manualEdited = false;
    renderAll();
    showToast(`衣装をランダム変更しました：${(oc ? oc.label + '・' : '') + (o ? o.label : '')}`);
  });
}
const btnSpinPose = document.getElementById('btn-spin-pose');
if (btnSpinPose) {
  btnSpinPose.addEventListener('click', () => {
    saveCreativeUndo();
    const cur = (appState.pose && appState.pose[0]) || '';
    const p = pickRandomItemObj('pose', cur);
    if (p) appState.pose = [p.id];
    appState.manualEdited = false;
    renderAll();
    showToast(`ポーズをランダム変更しました：${p ? p.label : ''}`);
  });
}
const btnSpinScene = document.getElementById('btn-spin-scene');
if (btnSpinScene) {
  btnSpinScene.addEventListener('click', () => {
    saveCreativeUndo();
    const bg = pickRandomItemObj('background', appState.background);
    const curLt = (appState.lighting && appState.lighting[0]) || '';
    const lt = pickRandomItemObj('lighting', curLt);
    appState.whiteBg = false;
    if (bg) appState.background = bg.id;
    if (lt) appState.lighting = [lt.id];
    if (appState.step === 1) {
      appState.step = 3;
      appState.extractSteps = { 1: true, 2: true, 3: true };
    }
    appState.manualEdited = false;
    renderAll();
    showToast(`光・背景をランダム変更しました：${(bg ? bg.label : '')} × ${(lt ? lt.label : '')}`);
  });
}
const btnSpinUndo = document.getElementById('btn-spin-undo');
if (btnSpinUndo) {
  btnSpinUndo.addEventListener('click', () => {
    if (!_creativeUndoSnapshot) return;
    appState = _creativeUndoSnapshot;
    _creativeUndoSnapshot = null;
    btnSpinUndo.classList.add('hidden');
    appState.manualEdited = false;
    renderAll();
    showToast('直前の状態に戻しました');
  });
}
document.querySelectorAll('.btn-mood-pack').forEach(btn => {
  btn.addEventListener('click', () => {
    const pack = MOOD_SCENE_PACKS[btn.dataset.mood];
    if (!pack) return;
    saveCreativeUndo();
    appState.whiteBg = false;
    appState.background = pack.background;
    appState.lighting = [...pack.lighting];
    appState.expression = pack.expression;
    appState.composition = [...pack.composition];
    appState.effect = [...pack.effect];
    appState.step = 3;
    appState.extractSteps = { 1: true, 2: true, 3: true };
    appState.manualEdited = false;
    renderAll();
    showToast(`ムード「${pack.label}」を適用しました`);
  });
});

    document.getElementById('btn-open-records').addEventListener('click', () => {
  renderRecordsModal();
  openModal('modal-records');
});

document.getElementById('btn-records-export').addEventListener('click', () => {
  const blob = new Blob([JSON.stringify(savedRecords, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `character_prompt_records.json`;
  a.click();
  URL.revokeObjectURL(url);
  showToast('作成記録JSONを書き出しました');
});

let pendingImportRecords = null;

function handleImportRecordsJson(rawText) {
  try {
    const parsed = JSON.parse((rawText || '').trim());
    if (!Array.isArray(parsed)) {
      return showToast('記録JSONの形式が正しくありません', 'error');
    }
    const { list: migratedList, migrated } = migrateRecordArray(parsed);
    pendingImportRecords = migratedList;
    const migNote = migrated > 0 ? `（うち旧形式 ${migrated} 件を自動移行済み）` : '';
    document.getElementById('records-import-msg').textContent = `${migratedList.length}件の記録が見つかりました${migNote}。読み込み方法を選択してください：`;
    document.getElementById('records-import-confirm').classList.remove('hidden');
    return true;
  } catch (err) {
    showToast('JSONの読み込みに失敗しました（コピー漏れ等がないか確認してください）', 'error');
    return false;
  }
}

document.getElementById('btn-records-copy-json').addEventListener('click', () => {
  if (savedRecords.length === 0) {
    return showToast('保存されている作成記録がありません', 'error');
  }
  copyText(JSON.stringify(savedRecords, null, 2), `作成記録（${savedRecords.length}件）をテキストでコピーしました！メモ帳等に貼り付けて保存できます`);
});

document.getElementById('btn-records-paste-clear').addEventListener('click', () => {
  document.getElementById('textarea-records-paste').value = '';
});

document.getElementById('btn-records-paste-import').addEventListener('click', () => {
  const raw = document.getElementById('textarea-records-paste').value.trim();
  if (!raw) return showToast('テキスト欄にJSONを貼り付けてください', 'error');
  if (handleImportRecordsJson(raw)) {
    document.getElementById('textarea-records-paste').value = '';
  }
});

document.getElementById('input-records-file').addEventListener('change', e => {
  const file = e.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = ev => {
    handleImportRecordsJson(ev.target.result);
    e.target.value = '';
  };
  reader.readAsText(file);
});

document.getElementById('btn-import-merge').addEventListener('click', () => {
  if (!pendingImportRecords) return;
  const existingIds = new Set(savedRecords.map(r => r.id));
  let added = 0;
  pendingImportRecords.forEach(rec => {
    if (rec && rec.id && !existingIds.has(rec.id)) {
      savedRecords.push(rec);
      added++;
    }
  });
  pendingImportRecords = null;
  document.getElementById('records-import-confirm').classList.add('hidden');
  saveRecords();
  renderRecordsModal();
  showToast(`${added}件の記録を追加（マージ）しました`);
});

document.getElementById('btn-import-replace').addEventListener('click', () => {
  if (!pendingImportRecords) return;
  savedRecords = pendingImportRecords;
  pendingImportRecords = null;
  document.getElementById('records-import-confirm').classList.add('hidden');
  saveRecords();
  renderRecordsModal();
  showToast(`${savedRecords.length}件の記録に置き換えました`);
});

document.getElementById('btn-import-cancel').addEventListener('click', () => {
  pendingImportRecords = null;
  document.getElementById('records-import-confirm').classList.add('hidden');
});

const btnRestoreBackup = document.getElementById('btn-records-restore-backup');
if (btnRestoreBackup) {
  btnRestoreBackup.addEventListener('click', () => {
    try {
      const raw = localStorage.getItem(RECORDS_BACKUP_KEY);
      if (!raw) return showToast('退避データが見つかりませんでした', 'error');
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) return showToast('退避データの形式が不正です', 'error');
      const { list } = migrateRecordArray(parsed);
      savedRecords = list;
      saveRecords();
      renderRecordsModal();
      showToast(`退避データから ${savedRecords.length} 件の記録を復元しました`);
    } catch (e) {
      showToast('退避データの復元に失敗しました', 'error');
    }
  });
}

if (_recordsMigratedCount > 0) {
  setTimeout(() => {
    showToast(`旧バージョンの作成記録 ${_recordsMigratedCount} 件を自動移行しました（旧データは退避済み）`);
  }, 300);
}

// Flexible step extraction bindings
[1, 2, 3].forEach(n => {
  document.getElementById(`chk-extract-${n}`).addEventListener('change', e => {
    if (!appState.extractSteps) appState.extractSteps = { 1: true, 2: true, 3: true };
    appState.extractSteps[n] = e.target.checked;
    appState.manualEdited = false;
    renderPromptOutput();
  });
});

document.querySelectorAll('.extract-preset-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    const mode = btn.dataset.extractPreset;
    if (mode === 'all') appState.extractSteps = { 1: true, 2: true, 3: true };
    else if (mode === '1') appState.extractSteps = { 1: true, 2: false, 3: false };
    else if (mode === '2') appState.extractSteps = { 1: false, 2: true, 3: false };
    else if (mode === '3') appState.extractSteps = { 1: false, 2: false, 3: true };
    else if (mode === '23') appState.extractSteps = { 1: false, 2: true, 3: true };
    appState.manualEdited = false;
    renderPromptOutput();
  });
});

// Mobile sticky bar bindings
// Mobile Preview Bottom Sheet + Android Back Gesture Support
const previewAside = document.getElementById('prompt-preview-aside');
function openPreviewSheet() {
  if (window.innerWidth >= 1024) {
    previewAside.scrollIntoView({ behavior: 'smooth' });
    return;
  }
  if (previewAside.classList.contains('sheet-open')) return;
  previewAside.classList.add('sheet-open');
  document.body.classList.add('sheet-lock');
  try { history.pushState({ overlay: 'preview-sheet' }, ''); } catch (e) {}
}
function closePreviewSheet(fromPopstate = false) {
  if (!previewAside.classList.contains('sheet-open')) return;
  previewAside.classList.remove('sheet-open');
  document.body.classList.remove('sheet-lock');
  if (!fromPopstate && history.state && history.state.overlay === 'preview-sheet') {
    try { history.back(); } catch (e) {}
  }
}
document.getElementById('btn-mobile-jump').addEventListener('click', openPreviewSheet);
const btnCloseSheet = document.getElementById('btn-close-preview-sheet');
if (btnCloseSheet) btnCloseSheet.addEventListener('click', () => closePreviewSheet());
previewAside.addEventListener('click', (e) => {
  if (e.target === previewAside && window.innerWidth < 1024) closePreviewSheet();
});
window.addEventListener('popstate', () => {
  if (_modalHistoryStack.length > 0) {
    closeModal(_modalHistoryStack[_modalHistoryStack.length - 1], true);
  } else if (previewAside.classList.contains('sheet-open')) {
    closePreviewSheet(true);
  } else if (typeof _returnToStartFromPopstate === 'function' && !document.body.classList.contains('start-active')) {
    _returnToStartFromPopstate();
  }
});

// Mobile Prev / Next Step buttons
const btnMobilePrev = document.getElementById('btn-mobile-prev');
const btnMobileNext = document.getElementById('btn-mobile-next');
if (btnMobilePrev) {
  btnMobilePrev.addEventListener('click', () => {
    const prev = Math.max(1, (appState.step || 1) - 1);
    if (prev !== appState.step) {
      appState.step = prev;
      updateStepUI();
      scheduleDraftSave();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  });
}
if (btnMobileNext) {
  btnMobileNext.addEventListener('click', () => {
    const next = Math.min(3, (appState.step || 1) + 1);
    if (next !== appState.step) {
      appState.step = next;
      updateStepUI();
      scheduleDraftSave();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  });
}

// Custom Prefix / Suffix & Aspect Ratio emit controls
const inpPrefix = document.getElementById('input-custom-prefix');
const inpSuffix = document.getElementById('input-custom-suffix');
const chkEmitAr = document.getElementById('chk-emit-aspect');
if (inpPrefix) {
  inpPrefix.addEventListener('input', (e) => {
    appState.customPrefix = e.target.value;
    appState.manualEdited = false;
    renderPromptOutput();
    scheduleDraftSave();
  });
}
if (inpSuffix) {
  inpSuffix.addEventListener('input', (e) => {
    appState.customSuffix = e.target.value;
    appState.manualEdited = false;
    renderPromptOutput();
    scheduleDraftSave();
  });
}
if (chkEmitAr) {
  chkEmitAr.addEventListener('change', (e) => {
    appState.emitAspectRatio = e.target.checked;
    appState.manualEdited = false;
    renderPromptOutput();
    scheduleDraftSave();
  });
}

// Web Share API (for Android share sheet -> image apps/chat)
const btnSharePrompt = document.getElementById('btn-share-prompt');
if (btnSharePrompt) {
  btnSharePrompt.addEventListener('click', async () => {
    const text = document.getElementById('output-prompt').value.trim();
    if (!text) {
      showToast('共有するプロンプトがありません', 'error');
      return;
    }
    if (navigator.share) {
      try {
        await navigator.share({ title: 'AIキャラ制作プロンプト', text });
      } catch (e) {
        // User cancelled share sheet
      }
    } else {
      copyText(text, '共有非対応ブラウザのためコピーしました');
    }
  });
}

// Global Chip Quick Search across all categories
const CAT_TO_STATE_KEY = {
  style: 'style', deliverable: 'deliverable', linework: 'linework', shadingBoundary: 'shadingBoundary',
  proportion: 'proportion', finishing: 'finishing', sheetMode: 'sheetMode', composition: 'composition',
  lens: 'lens', negativeSpace: 'negativeSpace', aspectRatio: 'aspectRatio', gender: 'gender',
  hairColor: 'hairColor', hairColorPattern: 'hairColorPattern', hairSheen: 'hairSheen', hairSide: 'hairSide',
  hairLength: 'hairLength', hairBangs: 'hairBangs', hairArrange: 'hairArrange', hairTexture: 'hairTexture',
  hairAnime: 'hairAnime', eyes: 'eyes', eyeColor: 'eyeColor', eyelashShape: 'eyelashShape',
  eyelashColor: 'eyelashColor', eyebrowShape: 'eyebrowShape', mouthMakeup: 'mouthMakeup', eyePupil: 'eyePupil', ageGroup: 'ageGroup', bodyType: 'bodyType',
  skinTone: 'skinTone', skinTexture: 'skinTexture', skinBlush: 'skinBlush', bodyParts: 'bodyParts',
  facialHair: 'facialHair', charTraits: 'charTraits', bodySide: 'bodySide', expression: 'expression',
  mangaMarks: 'mangaMarks', pose: 'pose', outfit: 'outfit', outfitColor: 'outfitColor',
  outfitColorPattern: 'outfitColorPattern', outfitParts: 'outfitParts', outfitBottom: 'outfitBottom',
  outfitGear: 'outfitGear', outfitMaterial: 'outfitMaterial', gaze: 'gaze', motionCue: 'motionCue',
  heldItem: 'heldItem', colorPalette: 'colorPalette', background: 'background', lighting: 'lighting',
  effect: 'effect', foreground: 'foreground', texture: 'texture'
};
const searchInput = document.getElementById('input-global-search');
const searchClearBtn = document.getElementById('btn-clear-search');
const searchResultsEl = document.getElementById('global-search-results');

function renderGlobalSearchResults() {
  if (!searchInput || !searchResultsEl) return;
  const rawQ = searchInput.value.trim().toLowerCase();
  if (searchClearBtn) searchClearBtn.classList.toggle('hidden', !rawQ);
  if (!rawQ) {
    searchResultsEl.classList.add('hidden');
    searchResultsEl.innerHTML = '';
    return;
  }

  // Split by half/full-width space, comma, Japanese comma, or middle dot
  const terms = Array.from(new Set(
    rawQ.split(/[\s　,、・]+/).map(t => t.trim()).filter(Boolean)
  ));

  const matches = [];
  Object.entries(config.categories || {}).forEach(([catKey, cat]) => {
    const stateKey = CAT_TO_STATE_KEY[catKey];
    if (!stateKey || !cat || !Array.isArray(cat.items)) return;
    cat.items.forEach(item => {
      if (!appState.extendedMode && item.extendedOnly) return;
      const hay = `${item.label || ''} ${item.tag || ''} ${cat.name || ''}`.toLowerCase();
      const hitTerms = terms.filter(t => hay.includes(t));
      if (hitTerms.length > 0) {
        const labelLower = (item.label || '').toLowerCase();
        const score = hitTerms.length * 10 + hitTerms.filter(t => labelLower.includes(t)).length * 5;
        matches.push({ catKey, catName: cat.name || catKey, stateKey, isRadio: !cat.multi, item, score });
      }
    });
  });

  matches.sort((a, b) => b.score - a.score);

  searchResultsEl.classList.remove('hidden');
  searchResultsEl.innerHTML = '';
  if (matches.length === 0) {
    searchResultsEl.innerHTML = '<div class="text-xs text-slate-400 py-2 text-center">該当するパーツが見つかりませんでした</div>';
    return;
  }

  const header = document.createElement('div');
  header.className = 'text-[11px] font-semibold text-slate-500';
  const modeHint = terms.length > 1 ? `（${terms.length}語いずれかに一致）` : '';
  header.textContent = `見つかったパーツ: ${matches.length}件${modeHint}（検索を消しても選択は保持）`;
  searchResultsEl.appendChild(header);

  const wrap = document.createElement('div');
  wrap.className = 'flex flex-wrap gap-1.5';
  const maxShow = terms.length > 1 ? 80 : 60;
  matches.slice(0, maxShow).forEach(m => {
    const curVal = appState[m.stateKey];
    const isSelected = Array.isArray(curVal) ? curVal.includes(m.item.id) : curVal === m.item.id;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = isSelected
      ? 'px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-indigo-600 text-white border border-indigo-600 transition-colors'
      : 'px-2.5 py-1.5 rounded-lg text-xs font-medium bg-slate-50 hover:bg-indigo-50 text-slate-700 border border-slate-200 transition-colors';
    const catShort = m.catName.replace(/（.*?）/g, '');
    const kindMark = m.isRadio ? '' : '＋';
    btn.innerHTML = `${isSelected ? '✓ ' : ''}<span>${escapeHtml(m.item.label)}</span> <span class="text-[10px] opacity-75">(${escapeHtml(catShort)}${kindMark})</span>`;
    btn.title = m.isRadio
      ? `${catShort}: 同カテゴリ内は1つだけ選択（入れ替え）`
      : `${catShort}: 同じカテゴリ内で複数選択OK`;
    btn.addEventListener('click', () => {
      applyCategorySelection(m.catKey, m.stateKey, m.item, m.isRadio);
      appState.manualEdited = false;
      renderAll();
      renderGlobalSearchResults();
      scheduleDraftSave();
    });
    wrap.appendChild(btn);
  });
  searchResultsEl.appendChild(wrap);
}
if (searchInput) {
  searchInput.addEventListener('input', renderGlobalSearchResults);
}
if (searchClearBtn) {
  searchClearBtn.addEventListener('click', () => {
    searchInput.value = '';
    renderGlobalSearchResults();
    searchInput.focus();
  });
}
document.getElementById('btn-mobile-copy').addEventListener('click', () => {
  document.getElementById('btn-copy-chat').click();
});

document.querySelectorAll('.pose-genre-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    activePoseGenre = btn.dataset.poseGenre;
    document.querySelectorAll('.pose-genre-btn').forEach(b => {
      const active = b.dataset.poseGenre === activePoseGenre;
      b.className = `pose-genre-btn px-2 py-0.5 rounded-md font-${active ? 'semibold bg-rose-600 text-white' : 'medium bg-slate-100 text-slate-600 hover:bg-slate-200'}`;
    });
    renderChips('chips-pose', 'pose', 'pose', 'bg-rose-600 border-rose-600 text-white', { tile: true, limit: 8, genreFilter: activePoseGenre });
  });
});

document.querySelectorAll('.outfit-genre-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    activeOutfitGenre = btn.dataset.outfitGenre;
    document.querySelectorAll('.outfit-genre-btn').forEach(b => {
      b.className = b === btn
        ? 'outfit-genre-btn px-2 py-0.5 rounded-md font-semibold bg-rose-600 text-white'
        : 'outfit-genre-btn px-2 py-0.5 rounded-md font-medium bg-slate-100 text-slate-600 hover:bg-slate-200';
    });
    renderChips('chips-outfit', 'outfit', 'outfit', 'bg-rose-600 border-rose-600 text-white', { radio: true, tile: true, limit: 7, genreFilter: activeOutfitGenre });
  });
});

document.querySelectorAll('.bg-genre-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    activeBgGenre = btn.dataset.bgGenre;
    document.querySelectorAll('.bg-genre-btn').forEach(b => {
      b.className = b === btn
        ? 'bg-genre-btn px-2 py-0.5 rounded-md font-semibold bg-emerald-600 text-white'
        : 'bg-genre-btn px-2 py-0.5 rounded-md font-medium bg-slate-100 text-slate-600 hover:bg-slate-200';
    });
    renderChips('chips-background', 'background', 'background', 'bg-emerald-600 border-emerald-600 text-white', { radio: true, tile: true, limit: 8, genreFilter: activeBgGenre });
  });
});

// Auto-save working appState as draft (ver2.31)
let _draftSaveTimer = null;
function scheduleDraftSave() {
  // Never overwrite a saved draft while sitting untouched on the Start Screen
  if (document.body.classList.contains('start-active')) return;
  if (_draftSaveTimer) clearTimeout(_draftSaveTimer);
  _draftSaveTimer = setTimeout(() => {
    try {
      localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify({
        version: APP_VERSION,
        savedAt: Date.now(),
        state: appState
      }));
    } catch (e) {}
  }, 250);
}
function loadDraftState() {
  try {
    const raw = localStorage.getItem(DRAFT_STORAGE_KEY);
    if (!raw) return false;
    const parsed = JSON.parse(raw);
    if (parsed && parsed.state && typeof parsed.state === 'object') {
      appState = migrateLegacyHairState({ ...appState, ...parsed.state });
      if (typeof normalizeStyleDna === 'function') appState.styleDna = normalizeStyleDna(appState.styleDna);
      return true;
    }
  } catch (e) {}
  return false;
}

// Init
window.addEventListener('DOMContentLoaded', () => {
  // Start completely blank so first-time users never hit accidental pre-filled tags.
  // Saved draft is restored only when the user clicks "前回の続きから再開".
  renderAll();
  updateRecordsBadge();
  const _inpPre = document.getElementById('input-custom-prefix');
  const _inpSuf = document.getElementById('input-custom-suffix');
  const _chkAr = document.getElementById('chk-emit-aspect');
  if (_inpPre) _inpPre.value = appState.customPrefix || '';
  if (_inpSuf) _inpSuf.value = appState.customSuffix || '';
  if (_chkAr) _chkAr.checked = appState.emitAspectRatio !== false;
  if (window.lucide) lucide.createIcons();
  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  }
});


// =====================================================================
// ver2.36 Features: Guide Character, Color Balance, Emphasis, Locked Gacha
// =====================================================================

// --- 1. Guide Character Companion ---
const GUIDE_MOOD_LABELS = {
  neutral: '待機中',
  smug: '名案あり',
  wink: 'いいね！',
  excited: 'わくわく！',
  curious: 'どうする？',
  angry: '要注意',
  shy: 'てれるな…',
  shocked: 'おっと！',
  worried: '確認して',
  happy: 'ばっちり！'
};
const GUIDE_TIPS = [
  { mood: 'smug', text: '色選びに迷ったら、上の「60/30/10配色バー」を見てみてね。' },
  { mood: 'curious', text: '髪色や瞳だけ🔒ロックしてガチャを回すと、キャラの軸を保ったまま遊べるよ！' },
  { mood: 'wink', text: '大切な要素はプロンプト欄の「強調度切替」で強め(1.2)にできるよ。' },
  { mood: 'happy', text: '作った設定は「作成記録」から髪・顔だけ／衣装だけ呼び出せるよ。' },
  { mood: 'shy', text: 'そんなに何度もタップされると…ちょっと照れるかも。' },
  { mood: 'neutral', text: '邪魔なときは右上の「×」で小さくたたんでおけるよ。' }
];
let _guideTipIdx = 0;

function setGuideMood(mood, text, customLabel = '') {
  const img = document.getElementById('guide-avatar-img');
  const txt = document.getElementById('guide-text');
  const lbl = document.getElementById('guide-mood-label');
  const btn = document.getElementById('btn-guide-avatar');
  if (!img || !txt) return;
  const safeMood = GUIDE_MOOD_LABELS[mood] ? mood : 'neutral';
  img.src = `./guide/${safeMood}.webp`;
  if (text) txt.textContent = text;
  if (lbl) lbl.textContent = customLabel || GUIDE_MOOD_LABELS[safeMood];
  if (btn) {
    btn.classList.remove('guide-bounce');
    void btn.offsetWidth;
    btn.classList.add('guide-bounce');
  }
}

function reactGuideToToast(msg, type) {
  if (!msg) return;
  if (type === 'error') {
    setGuideMood('shocked', msg);
    return;
  }
  if (msg.includes('コピー')) {
    setGuideMood('happy', 'コピーできたよ！そのままAIに貼り付けてね。');
  } else if (msg.includes('保存')) {
    setGuideMood('happy', '記録に残したよ。いつでも呼び出せるね！');
  } else if (msg.includes('ガチャ')) {
    setGuideMood('excited', '相性チェック済みで引けたよ！どうかな？');
  } else if (msg.includes('おまかせ')) {
    setGuideMood('excited', 'いい組み合わせになったかな？');
  } else if (msg.includes('衝突') || msg.includes('警告')) {
    setGuideMood('worried', msg);
  } else if (msg.includes('復元')) {
    setGuideMood('wink', '前回の続きから再開できるよ！');
  }
}

(function initGuideWidget() {
  const widget = document.getElementById('guide-widget');
  const avatarBtn = document.getElementById('btn-guide-avatar');
  const closeBtn = document.getElementById('btn-guide-close');
  if (!widget || !avatarBtn || !closeBtn) return;

  try {
    if (localStorage.getItem('ai_char_guide_collapsed') === '1') {
      widget.classList.add('guide-collapsed');
    }
  } catch (e) {}

  closeBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    widget.classList.add('guide-collapsed');
    try { localStorage.setItem('ai_char_guide_collapsed', '1'); } catch (e) {}
  });

  avatarBtn.addEventListener('click', () => {
    if (widget.classList.contains('guide-collapsed')) {
      widget.classList.remove('guide-collapsed');
      try { localStorage.setItem('ai_char_guide_collapsed', '0'); } catch (e) {}
      setGuideMood('wink', 'おかえり！また一緒に作ろうね。');
      return;
    }
    const conflicts = typeof getActiveConflicts === 'function' ? getActiveConflicts() : [];
    if (conflicts.length > 0) {
      setGuideMood('angry', `今「相性の衝突」が${conflicts.length}件あるみたい。プロンプト欄で解消できるよ！`);
      return;
    }
    const tip = GUIDE_TIPS[_guideTipIdx % GUIDE_TIPS.length];
    _guideTipIdx += 1;
    setGuideMood(tip.mood, tip.text);
  });
})();

// --- 2. Color Balance Bar (60% / 30% / 10%) ---
const COLOR_HEX_MAP = {
  // Hair colors
  hc1: '#D8DEE9', hc2: '#E9C46A', hc3: '#2B2D42', hc4: '#5E4B8B',
  hc7: '#7F5539', hc8: '#B53838', hc9: '#31569A', hc10: '#72B6E8',
  hc11: '#3A7D5C', hc12: '#F2A2B8', hc13: '#F4F6FA', hc5: '#7B6CF6', hc6: '#4A5568',
  // Eye colors
  ec1: '#C92A2A', ec2: '#2B6CB0', ec3: '#D69E2E', ec4: '#2F855A',
  ec5: '#6B46C1', ec6: '#CBD5E1', ec7: '#EC6FA4', ec8: '#2D2A2E',
  ec9: '#38BDF8', ec10: '#DD6B20',
  // Outfit colors
  oc_charcoal: '#36393F', oc_ivory: '#F5EFE6', oc_espresso: '#4A3525', oc_olive: '#556B2F',
  oc_navy: '#1B365D', oc_burgundy: '#6E1E2A', oc_pastel_pink: '#F4C2C2', oc_dusty_pink: '#C08081',
  oc_powder_blue: '#9BB7D4', oc_lavender: '#B4A7D6', oc_sage: '#8FA89B', oc_antique_gold: '#C5A059',
  // Theme palettes [main, sub, accent]
  cpal1: ['#F8FAFC', '#1E3A8A', '#D4AF37'],
  cpal2: ['#1F2937', '#CBD5E1', '#3B82F6'],
  cpal3: ['#9B2C2C', '#5C4033', '#FFF5E1'],
  cpal4: ['#22543D', '#D6C7B2', '#D4AF37'],
  cpal5: ['#F7B2C4', '#9BD1F2', '#FFFFFF'],
  cpal6: ['#1A1A2E', '#8B1E3F', '#6B46C1'],
  cpal7: ['#111827', '#06B6D4', '#F43F5E'],
  cpal8: ['#E8B4B8', '#8FA6CB', '#F5EFE6'],
  cpal9: ['#B8A9D9', '#9DB8A5', '#FFFFFF'],
};

function hexToHsl(hex) {
  const clean = (hex || '#64748b').replace('#', '');
  const r = parseInt(clean.slice(0, 2), 16) / 255;
  const g = parseInt(clean.slice(2, 4), 16) / 255;
  const b = parseInt(clean.slice(4, 6), 16) / 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  let h = 0, s = 0, l = (max + min) / 2;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    if (max === r) h = ((g - b) / d + (g < b ? 6 : 0)) / 6;
    else if (max === g) h = ((b - r) / d + 2) / 6;
    else h = ((r - g) / d + 4) / 6;
  }
  return { h: h * 360, s, l };
}

function diagnoseHarmony(mainHex, subHex, accHex) {
  const m = hexToHsl(mainHex);
  const s = hexToHsl(subHex);
  const a = hexToHsl(accHex);
  const lumSpread = Math.max(m.l, s.l, a.l) - Math.min(m.l, s.l, a.l);
  const hueDiff = Math.min(Math.abs(m.h - a.h), 360 - Math.abs(m.h - a.h));
  if (m.s < 0.14 || s.s < 0.14) return { text: '無彩色×差し色で王道バランス', cls: 'bg-indigo-100 text-indigo-800' };
  if (lumSpread > 0.42 && hueDiff > 90) return { text: '明暗差◎ 主役がくっきり映える配色', cls: 'bg-emerald-100 text-emerald-800' };
  if (hueDiff <= 45) return { text: '同系色で統一感のある上品な配色', cls: 'bg-sky-100 text-sky-800' };
  if (lumSpread < 0.2) return { text: '明度が近め・差し色を明るくすると◎', cls: 'bg-amber-100 text-amber-800' };
  return { text: 'バランスの良い調和配色', cls: 'bg-emerald-50 text-emerald-800' };
}

function renderColorBalanceBar() {
  const segMain = document.getElementById('cb-seg-main');
  const segSub = document.getElementById('cb-seg-sub');
  const segAcc = document.getElementById('cb-seg-accent');
  const legend = document.getElementById('color-balance-legend');
  const badge = document.getElementById('color-harmony-badge');
  if (!segMain || !segSub || !segAcc || !legend) return;

  const _dnaColorBar = (typeof isDnaLocked === 'function' && isDnaLocked('color') && typeof compileStyleDna === 'function')
    ? compileStyleDna(appState.styleDna, appState.modelDialect || 'gemini_flux')
    : null;
  const _dnaTrip = _dnaColorBar && _dnaColorBar.hexTriplet;
  const pal = COLOR_HEX_MAP[appState.colorPalette];
  // Main 60%
  let mainHex = '#334155', mainLabel = '未選択';
  if (_dnaTrip) {
    mainHex = _dnaTrip.mainHex;
    mainLabel = 'JSON主色';
  } else if (appState.hexMainEnabled && appState.hexMainColor) {
    mainHex = appState.hexMainColor;
    mainLabel = appState.hexMainTarget?.trim() || 'HEXメイン';
  } else if (appState.outfitColor && COLOR_HEX_MAP[appState.outfitColor]) {
    mainHex = COLOR_HEX_MAP[appState.outfitColor];
    mainLabel = findLabel('outfitColor', appState.outfitColor) || '衣装色';
  } else if (Array.isArray(pal)) {
    mainHex = pal[0];
    mainLabel = 'パレット主色';
  }
  // Sub 30%
  let subHex = '#64748b', subLabel = '未選択';
  if (_dnaTrip) {
    subHex = _dnaTrip.subHex;
    subLabel = 'JSON補助';
  } else if (appState.hairColor && COLOR_HEX_MAP[appState.hairColor]) {
    subHex = COLOR_HEX_MAP[appState.hairColor];
    subLabel = findLabel('hairColor', appState.hairColor) || '髪色';
  } else if (Array.isArray(pal)) {
    subHex = pal[1];
    subLabel = 'パレット補助';
  }
  // Accent 10%
  let accHex = '#E08A2B', accLabel = '未選択';
  if (_dnaTrip) {
    accHex = _dnaTrip.accHex;
    accLabel = 'JSON差し';
  } else if (appState.hexAccentEnabled && appState.hexAccentColor) {
    accHex = appState.hexAccentColor;
    accLabel = appState.hexAccentTarget?.trim() || 'HEX差し色';
  } else if ((appState.eyeColor || []).length > 0 && COLOR_HEX_MAP[appState.eyeColor[0]]) {
    accHex = COLOR_HEX_MAP[appState.eyeColor[0]];
    accLabel = findLabel('eyeColor', appState.eyeColor[0]) || '瞳色';
  } else if (Array.isArray(pal)) {
    accHex = pal[2];
    accLabel = 'パレット差し';
  }

  segMain.style.backgroundColor = mainHex;
  segSub.style.backgroundColor = subHex;
  segAcc.style.backgroundColor = accHex;

  if (badge) {
    const hasAny = mainLabel !== '未選択' || subLabel !== '未選択' || accLabel !== '未選択';
    if (!hasAny) {
      badge.textContent = '色を選ぶと診断します';
      badge.className = 'text-[10px] font-semibold px-2 py-0.5 rounded-full bg-slate-100 text-slate-600';
    } else {
      const diag = diagnoseHarmony(mainHex, subHex, accHex);
      badge.textContent = diag.text;
      badge.className = `text-[10px] font-semibold px-2 py-0.5 rounded-full ${diag.cls}`;
    }
  }

  legend.innerHTML = [
    { role: '60% 主色', hex: mainHex, label: mainLabel },
    { role: '30% 補助', hex: subHex, label: subLabel },
    { role: '10% 差し', hex: accHex, label: accLabel },
  ].map(x => `
    <div class="flex items-center gap-1 min-w-0 bg-slate-50 px-1.5 py-1 rounded-md border border-slate-100">
      <span class="w-2.5 h-2.5 rounded-sm shrink-0 border border-black/15" style="background-color:${x.hex}"></span>
      <span class="truncate"><b class="text-slate-700">${x.role}</b> ${escapeHtml(x.label)}</span>
    </div>
  `).join('');
}

// --- 3. Emphasis / Weight Toggle Tray ---
const WEIGHT_CYCLE = [1, 1.2, 1.35, 0.85];
const WEIGHT_TARGET_CATS = [
  ['style', 'style'], ['hairColor', 'hairColor'], ['hairLength', 'hairLength'],
  ['hairBangs', 'hairBangs'], ['hairArrange', 'hairArrange'], ['hairTexture', 'hairTexture'],
  ['eyes', 'eyes'], ['eyeColor', 'eyeColor'], ['eyebrowShape', 'eyebrowShape'], ['mouthMakeup', 'mouthMakeup'], ['charTraits', 'charTraits'],
  ['expression', 'expression'], ['pose', 'pose'], ['outfit', 'outfit'],
  ['outfitColor', 'outfitColor'], ['heldItem', 'heldItem'], ['background', 'background'],
  ['lighting', 'lighting'], ['effect', 'effect'], ['foreground', 'foreground']
];

function renderEmphasisTray() {
  const container = document.getElementById('emphasis-chips-container');
  const badge = document.getElementById('emphasis-active-badge');
  const resetBtn = document.getElementById('btn-reset-weights');
  const hint = document.getElementById('emphasis-format-hint');
  if (!container) return;
  if (!appState.tagWeights) appState.tagWeights = {};

  const dialect = appState.modelDialect || 'gemini_flux';
  if (hint) {
    hint.textContent = dialect === 'sdxl_nai'
      ? '現在の出力形式: SDXL / NAI → (tag:1.2) の数値ウェイト形式'
      : '現在の出力形式: 自然文強調 → prominently / strongly emphasized / subtle 形式';
  }

  const selectedEntries = [];
  WEIGHT_TARGET_CATS.forEach(([catKey, stateKey]) => {
    const val = appState[stateKey];
    const ids = Array.isArray(val) ? val : (val ? [val] : []);
    ids.forEach(id => {
      const label = findLabel(catKey, id);
      if (!label) return;
      const key = `${catKey}:${id}`;
      const w = appState.tagWeights[key] || 1;
      selectedEntries.push({ key, label, weight: w });
    });
  });

  const activeCount = selectedEntries.filter(e => e.weight !== 1).length;
  if (badge) {
    badge.textContent = activeCount > 0 ? `${activeCount}件 強調中` : '通常のみ';
    badge.className = activeCount > 0
      ? 'text-[10px] px-1.5 py-0.5 rounded-full bg-amber-500 text-white font-bold'
      : 'text-[10px] px-1.5 py-0.5 rounded-full bg-white border border-amber-200 text-amber-800';
  }
  if (resetBtn) resetBtn.classList.toggle('hidden', activeCount === 0);

  container.innerHTML = '';
  if (selectedEntries.length === 0) {
    container.innerHTML = '<span class="text-[11px] text-slate-400">パーツを選択するとここに表示されます</span>';
    return;
  }

  selectedEntries.forEach(entry => {
    const btn = document.createElement('button');
    btn.type = 'button';
    let cls = 'bg-white border-slate-200 text-slate-700 hover:bg-amber-50';
    let tag = '';
    if (entry.weight === 1.2) {
      cls = 'bg-amber-100 border-amber-400 text-amber-950 font-bold';
      tag = ' ▲1.2';
    } else if (entry.weight === 1.35) {
      cls = 'bg-rose-100 border-rose-500 text-rose-950 font-bold';
      tag = ' ▲▲1.35';
    } else if (entry.weight === 0.85) {
      cls = 'bg-sky-100 border-sky-400 text-sky-900 font-semibold';
      tag = ' ▼0.85';
    }
    btn.className = `px-2 py-1 rounded-lg border text-[11px] transition-colors ${cls}`;
    btn.textContent = `${entry.label}${tag}`;
    btn.addEventListener('click', () => {
      const idx = WEIGHT_CYCLE.indexOf(entry.weight);
      const next = WEIGHT_CYCLE[(idx + 1) % WEIGHT_CYCLE.length];
      if (next === 1) delete appState.tagWeights[entry.key];
      else appState.tagWeights[entry.key] = next;
      appState.manualEdited = false;
      renderEmphasisTray();
      renderPromptOutput();
      scheduleDraftSave();
      if (next > 1) setGuideMood('smug', `「${entry.label}」を強め(${next})にしたよ！`);
      else if (next < 1) setGuideMood('neutral', `「${entry.label}」を控えめ(${next})にしたよ。`);
    });
    container.appendChild(btn);
  });
}

const btnResetWeights = document.getElementById('btn-reset-weights');
if (btnResetWeights) {
  btnResetWeights.addEventListener('click', () => {
    appState.tagWeights = {};
    appState.manualEdited = false;
    renderEmphasisTray();
    renderPromptOutput();
    scheduleDraftSave();
    setGuideMood('happy', '強調度をすべて通常(1.0)に戻したよ！');
  });
}

// --- 4. Locked Compatible Character Gacha ---
const GACHA_AXES = [
  { key: 'style', label: '画風' },
  { key: 'body', label: '性別・体格' },
  { key: 'hairColor', label: '髪色' },
  { key: 'hairStyle', label: '髪型' },
  { key: 'eyes', label: '瞳' },
  { key: 'outfit', label: '衣装・配色' },
  { key: 'action', label: '表情・ポーズ' },
  { key: 'scene', label: '背景・光' },
];

// Curated harmonious color trios: [hairColor, eyeColor, outfitColor, colorPalette]
const HARMONY_SETS = [
  { hair: 'hc9', eye: 'ec2', outfit: 'oc_navy', palette: 'cpal1' },
  { hair: 'hc1', eye: 'ec5', outfit: 'oc_charcoal', palette: 'cpal2' },
  { hair: 'hc2', eye: 'ec4', outfit: 'oc_ivory', palette: 'cpal4' },
  { hair: 'hc3', eye: 'ec1', outfit: 'oc_burgundy', palette: 'cpal6' },
  { hair: 'hc7', eye: 'ec3', outfit: 'oc_espresso', palette: 'cpal3' },
  { hair: 'hc12', eye: 'ec9', outfit: 'oc_pastel_pink', palette: 'cpal5' },
  { hair: 'hc13', eye: 'ec9', outfit: 'oc_powder_blue', palette: 'cpal8' },
  { hair: 'hc4', eye: 'ec3', outfit: 'oc_lavender', palette: 'cpal9' },
  { hair: 'hc11', eye: 'ec3', outfit: 'oc_sage', palette: 'cpal4' },
  { hair: 'hc8', eye: 'ec3', outfit: 'oc_charcoal', palette: 'cpal3' },
  { hair: 'hc10', eye: 'ec5', outfit: 'oc_powder_blue', palette: 'cpal7' },
];

let _gachaUndoSnap = null;

function renderGachaLockChips() {
  const wrap = document.getElementById('gacha-lock-chips');
  if (!wrap) return;
  if (!appState.gachaLocks) {
    appState.gachaLocks = { style: false, body: false, hairColor: false, hairStyle: false, eyes: false, outfit: false, action: false, scene: false };
  }
  wrap.innerHTML = '';
  GACHA_AXES.forEach(ax => {
    const locked = !!appState.gachaLocks[ax.key];
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = locked
      ? 'px-2.5 py-1 rounded-full text-[11px] font-bold bg-amber-500 text-white border border-amber-600 shadow-sm transition-all'
      : 'px-2.5 py-1 rounded-full text-[11px] font-medium bg-white hover:bg-indigo-50 text-slate-700 border border-slate-200 transition-all';
    btn.textContent = `${locked ? '🔒' : '🔓'} ${ax.label}`;
    btn.addEventListener('click', () => {
      appState.gachaLocks[ax.key] = !locked;
      renderGachaLockChips();
      scheduleDraftSave();
      setGuideMood(
        appState.gachaLocks[ax.key] ? 'smug' : 'neutral',
        appState.gachaLocks[ax.key] ? `「${ax.label}」をロックしたよ！` : `「${ax.label}」のロックを外したよ。`
      );
    });
    wrap.appendChild(btn);
  });
}

function pickCompatibleId(catKey, excludeIds = []) {
  const items = (config.categories[catKey]?.items || []).filter(item => {
    if (!appState.extendedMode && item.extendedOnly) return false;
    if (excludeIds.includes(item.id)) return false;
    return !getConflictReason(catKey, item.id);
  });
  if (items.length === 0) return pickRandomItem(catKey);
  return items[Math.floor(Math.random() * items.length)].id;
}

function runLockedCompatibleGacha() {
  _gachaUndoSnap = JSON.parse(JSON.stringify(appState));
  const undoBtn = document.getElementById('btn-gacha-undo');
  if (undoBtn) undoBtn.classList.remove('hidden');

  const locks = appState.gachaLocks || {};
  const changedLabels = [];
  const harmony = HARMONY_SETS[Math.floor(Math.random() * HARMONY_SETS.length)];

  const dnaStyleLock = (typeof isDnaLocked === 'function') && isDnaLocked('style');
  const dnaColorLock = (typeof isDnaLocked === 'function') && isDnaLocked('color');
  const dnaLightLock = (typeof isDnaLocked === 'function') && isDnaLocked('lighting');
  const dnaCompLock = (typeof isDnaLocked === 'function') && isDnaLocked('composition');

  // 0. Style (Step 1) - prevents photorealistic fallback when starting fresh!
  if (!dnaStyleLock && (!locks.style || !appState.style)) {
    const pickedStyle = pickCompatibleId('style');
    if (pickedStyle) {
      appState.style = pickedStyle;
      const stPreset = (typeof STANDARD_STYLE_MAP !== 'undefined') && STANDARD_STYLE_MAP[pickedStyle];
      if (stPreset) {
        appState.linework = stPreset.linework || '';
        appState.shadingBoundary = stPreset.shadingBoundary || '';
        appState.proportion = stPreset.proportion || '';
        appState.finishing = Array.isArray(stPreset.finishing) ? stPreset.finishing.slice() : [];
      }
      appState.baseQuality = true;
      changedLabels.push('画風');
    }
  }
  if (!dnaCompLock && (!appState.composition || appState.composition.length === 0)) {
    appState.composition = ['cp2'];
  }

  if (!locks.body) {
    appState.gender = pickCompatibleId('gender');
    appState.ageGroup = pickCompatibleId('ageGroup');
    appState.bodyType = pickCompatibleId('bodyType');
    if (appState.gender === 'gd1') {
      appState.facialHair = '';
    }
    changedLabels.push('性別・体格');
  }

  if (!locks.hairColor) {
    appState.hairColor = harmony.hair;
    changedLabels.push('髪色');
  }

  if (!locks.hairStyle) {
    appState.hairLength = pickCompatibleId('hairLength');
    appState.hairBangs = pickCompatibleId('hairBangs');
    appState.hairArrange = Math.random() < 0.55 ? [pickCompatibleId('hairArrange')].filter(Boolean) : [];
    appState.hairTexture = [pickCompatibleId('hairTexture')].filter(Boolean);
    changedLabels.push('髪型');
  }

  if (!locks.eyes) {
    appState.eyes = [pickCompatibleId('eyes')].filter(Boolean);
    appState.eyeColor = [harmony.eye];
    changedLabels.push('瞳');
  }

  if (!locks.outfit) {
    appState.outfit = pickCompatibleId('outfit');
    if (!dnaColorLock) {
      appState.outfitColor = harmony.outfit;
      appState.colorPalette = harmony.palette;
    }
    changedLabels.push(dnaColorLock ? '衣装' : '衣装・配色');
  }

  if (!locks.action) {
    appState.expression = pickCompatibleId('expression');
    const pickedPose = pickCompatibleId('pose');
    appState.pose = [pickedPose].filter(Boolean);
    appState.gaze = pickCompatibleId('gaze');
    appState.heldItem = pickCompatibleHeldItem(pickedPose, 0.4);
    changedLabels.push('表情・ポーズ');
  }

  if (!locks.scene) {
    appState.whiteBg = false;
    const bgId = pickCompatibleId('background');
    appState.background = bgId;
    const bgItem = (config.categories.background?.items || []).find(i => i.id === bgId);
    const matched = bgItem && bgItem.genre && STANDARD_BG_GENRE_MAP && STANDARD_BG_GENRE_MAP[bgItem.genre];
    if (!dnaLightLock) {
      if (matched && matched.lighting) {
        appState.lighting = matched.lighting.slice();
        appState.foreground = matched.foreground || '';
      } else {
        appState.lighting = [pickCompatibleId('lighting')].filter(Boolean);
        appState.foreground = Math.random() < 0.45 ? pickCompatibleId('foreground') : '';
      }
    } else {
      appState.foreground = Math.random() < 0.45 ? pickCompatibleId('foreground') : '';
    }
    appState.effect = Math.random() < 0.55 ? [pickCompatibleId('effect')].filter(Boolean) : [];
    changedLabels.push('背景・光');
  }

  // Final conflict-scrubbing pass on unlocked axes
  const remaining = getActiveConflicts();
  let fixedCount = 0;
  remaining.forEach(c => {
    const isLockedCat =
      (locks.eyes && ['eyes','eyeColor','eyePupil','eyelashShape','eyelashColor'].includes(c.catKey)) ||
      (locks.outfit && ['outfit','outfitColor','colorPalette'].includes(c.catKey)) ||
      (locks.scene && ['background','lighting','effect','foreground'].includes(c.catKey));
    if (isLockedCat) return;
    if (Array.isArray(appState[c.catKey])) {
      appState[c.catKey] = appState[c.catKey].filter(id => id !== c.itemId);
    } else if (appState[c.catKey] === c.itemId) {
      appState[c.catKey] = '';
    }
    fixedCount += 1;
  });

  appState.manualEdited = false;
  renderAll();

  const note = document.getElementById('gacha-result-note');
  if (note) {
    note.classList.remove('hidden');
    if (changedLabels.length === 0) {
      note.textContent = 'すべてロック中です！外したい項目をタップしてから回してね。';
    } else {
      note.textContent = `変更: ${changedLabels.join('・')} ／ 相性チェックOK${fixedCount > 0 ? `（衝突${fixedCount}件を自動調整）` : '（衝突ゼロ）'}`;
    }
  }
  showToast(changedLabels.length === 0 ? 'ロックが全てONです' : 'ロック付きガチャを回しました！');
}

const btnRunGacha = document.getElementById('btn-run-locked-gacha');
if (btnRunGacha) btnRunGacha.addEventListener('click', runLockedCompatibleGacha);

const btnGachaUnlockAll = document.getElementById('btn-gacha-unlock-all');
if (btnGachaUnlockAll) {
  btnGachaUnlockAll.addEventListener('click', () => {
    GACHA_AXES.forEach(ax => { appState.gachaLocks[ax.key] = false; });
    renderGachaLockChips();
    scheduleDraftSave();
    setGuideMood('wink', 'ロックを全部解除したよ！思いっきり回せるね。');
  });
}

const btnGachaUndo = document.getElementById('btn-gacha-undo');
if (btnGachaUndo) {
  btnGachaUndo.addEventListener('click', () => {
    if (!_gachaUndoSnap) return;
    appState = _gachaUndoSnap;
    _gachaUndoSnap = null;
    btnGachaUndo.classList.add('hidden');
    renderAll();
    setGuideMood('neutral', 'ガチャ前の設定に戻したよ。');
  });
}


// =====================================================================
// ver2.37 Features: Atmosphere Filter, Reverse Import, Share Backup
// =====================================================================

// --- 1. Season / Time-of-Day One-Tap Filter ---
const ATMOSPHERE_FILTERS = {
  spring_morning: {
    label: '🌸 春・朝',
    natural: 'crisp spring morning atmosphere, drifting cherry blossom petals, soft pastel sunlight',
    sdxl: 'spring, morning, soft sunlight, cherry blossoms, pastel atmosphere'
  },
  summer_noon: {
    label: '☀️ 夏・真昼',
    natural: 'bright summer midday sky, high crisp sunlight, fluffy cumulonimbus clouds, vivid cool shadows',
    sdxl: 'summer, midday, bright sunlight, blue sky, cumulonimbus clouds, high contrast shadows'
  },
  autumn_dusk: {
    label: '🍁 秋・夕暮れ',
    natural: 'warm autumn golden hour dusk, floating amber maple leaves, long nostalgic shadows',
    sdxl: 'autumn, sunset, golden hour, falling maple leaves, warm lighting, long shadows'
  },
  winter_snow_night: {
    label: '❄️ 冬・雪夜',
    natural: 'serene winter snowy night, gently falling snowflakes, cool blue moonlight, faint frosted breath',
    sdxl: 'winter, night, snowing, blue lighting, cold atmosphere, moonlight'
  },
  after_rain: {
    label: '🌈 雨上がり',
    natural: 'fresh after-rain atmosphere, glistening wet surfaces, sparkling puddles, soft diffused sky light',
    sdxl: 'after rain, wet ground, reflections, puddles, clear diffused light, fresh air'
  },
  dawn_mist: {
    label: '🌅 薄明・夜明け',
    natural: 'quiet dawn twilight, pale pink and indigo horizon, thin drifting morning mist',
    sdxl: 'dawn, twilight, morning mist, gradient sky, soft rim light'
  },
  moonlit_night: {
    label: '🌙 深夜・月光',
    natural: 'deep midnight serenity, silver moonlight highlighting contours, faint twinkling stars',
    sdxl: 'night, moonlight, starry sky, dark blue lighting, rim light'
  },
  neon_midnight: {
    label: '🌃 ネオン深夜',
    natural: 'late night urban neon atmosphere, vibrant cyan and magenta reflections on edges',
    sdxl: 'night, cyberpunk, neon lights, cyan and magenta rim light, dark moody sky'
  }
};

function renderAtmosphereChips() {
  const wrap = document.getElementById('atmosphere-filter-chips');
  const clearBtn = document.getElementById('btn-clear-atmosphere');
  if (!wrap) return;
  const active = appState.atmosphereFilter || '';
  if (clearBtn) clearBtn.classList.toggle('hidden', !active);
  const wbWarn = document.getElementById('atmosphere-whitebg-warning');
  if (wbWarn) wbWarn.classList.toggle('hidden', !(active && appState.whiteBg));
  wrap.innerHTML = '';

  Object.entries(ATMOSPHERE_FILTERS).forEach(([id, info]) => {
    const isSel = active === id;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = isSel
      ? 'shrink-0 px-2.5 py-1.5 rounded-full text-[11px] font-bold bg-sky-600 text-white border border-sky-700 shadow-sm transition-all'
      : 'shrink-0 px-2.5 py-1.5 rounded-full text-[11px] font-medium bg-white hover:bg-sky-100 text-sky-900 border border-sky-200 transition-all';
    btn.textContent = info.label;
    btn.addEventListener('click', () => {
      appState.atmosphereFilter = isSel ? '' : id;
      appState.manualEdited = false;
      renderAtmosphereChips();
      renderPromptOutput();
      scheduleDraftSave();
      if (isSel) {
        if (typeof setGuideMood === 'function') setGuideMood('neutral', '季節・時間帯フィルターを外したよ。');
      } else if (appState.whiteBg) {
        if (typeof setGuideMood === 'function') setGuideMood('curious', `${info.label}にしたよ！「白背景」をOFFにすると背景にもしっかり映るよ。`);
      } else {
        if (typeof setGuideMood === 'function') setGuideMood('wink', `${info.label}の空気に切り替えたよ！`);
      }
    });
    wrap.appendChild(btn);
  });
}

const btnClearAtmo = document.getElementById('btn-clear-atmosphere');
if (btnClearAtmo) {
  btnClearAtmo.addEventListener('click', () => {
    appState.atmosphereFilter = '';
    appState.manualEdited = false;
    renderAtmosphereChips();
    renderPromptOutput();
    scheduleDraftSave();
    if (typeof setGuideMood === 'function') setGuideMood('neutral', '季節・時間帯フィルターを解除したよ。');
  });
}

// --- 2. Reverse Prompt Import (English prompt -> chips + weights + leftovers) ---
let _reverseUndoSnap = null;

function splitPromptSmart(raw) {
  const parts = [];
  let cur = '';
  let depth = 0;
  for (let i = 0; i < raw.length; i++) {
    const ch = raw[i];
    if (ch === '(' || ch === '[') depth += 1;
    else if ((ch === ')' || ch === ']') && depth > 0) depth -= 1;
    if ((ch === ',' || ch === '\n') && depth === 0) {
      const s = cur.trim();
      if (s) parts.push(s);
      cur = '';
    } else {
      cur += ch;
    }
  }
  if (cur.trim()) parts.push(cur.trim());
  return parts;
}

function parseWeightedToken(token) {
  const s = token.trim();
  // Match (some tag:1.2) or (some tag)
  const m = s.match(/^\((.+?)(?::\s*([0-9.]+))?\)$/);
  if (m) {
    const w = m[2] ? parseFloat(m[2]) : 1.1;
    return { text: m[1].trim(), weight: Number.isFinite(w) ? w : 1 };
  }
  // Match natural emphasis prefixes generated by this app
  if (/^strongly emphasized\s+/i.test(s)) {
    return { text: s.replace(/^strongly emphasized\s+/i, '').trim(), weight: 1.35 };
  }
  if (/^prominently featuring\s+/i.test(s)) {
    return { text: s.replace(/^prominently featuring\s+/i, '').trim(), weight: 1.2 };
  }
  if (/^subtle hint of\s+/i.test(s)) {
    return { text: s.replace(/^subtle hint of\s+/i, '').trim(), weight: 0.85 };
  }
  return { text: s, weight: 1 };
}

function snapWeight(w) {
  if (!w || Math.abs(w - 1) < 0.05) return 1;
  if (w >= 1.3) return 1.35;
  if (w > 1.0) return 1.2;
  return 0.85;
}

function runReversePromptImport() {
  const inp = document.getElementById('input-reverse-prompt');
  const resBox = document.getElementById('reverse-import-result');
  const undoBtn = document.getElementById('btn-reverse-undo');
  if (!inp || !resBox) return;
  const raw = inp.value.trim();
  if (!raw) {
    showToast('解析する英語プロンプトを貼り付けてください', 'error');
    return;
  }

  _reverseUndoSnap = JSON.parse(JSON.stringify(appState));
  if (undoBtn) undoBtn.classList.remove('hidden');

  // Build candidate phrase index sorted longest-first
  const candidates = [];
  Object.entries(config.categories || {}).forEach(([catKey, cat]) => {
    const stateKey = CAT_TO_STATE_KEY[catKey];
    if (!stateKey || !cat || !Array.isArray(cat.items)) return;
    cat.items.forEach(item => {
      if (!appState.extendedMode && item.extendedOnly) return;
      [item.tag, item.tagSdxl].forEach(t => {
        if (!t || !t.trim()) return;
        const norm = t.toLowerCase().trim();
        candidates.push({ catKey, stateKey, isRadio: !cat.multi, item, norm });
      });
    });
  });
  candidates.sort((a, b) => b.norm.length - a.norm.length);

  const tokens = splitPromptSmart(raw);
  const matchedLabels = [];
  const unmatched = [];
  let weightCount = 0;
  if (!appState.tagWeights) appState.tagWeights = {};

  tokens.forEach(tok => {
    const parsed = parseWeightedToken(tok);
    const normTok = parsed.text.toLowerCase().replace(/\s+/g, ' ').trim();
    if (!normTok) return;
    // Skip MJ aspect ratio directly if it matches known ar values
    if (/^--ar\s+9:16$/i.test(normTok)) { appState.aspectRatio = 'ar_portrait'; matchedLabels.push('縦長(9:16)'); return; }
    if (/^--ar\s+1:1$/i.test(normTok)) { appState.aspectRatio = 'ar_square'; matchedLabels.push('正方形(1:1)'); return; }
    if (/^--ar\s+16:9$/i.test(normTok)) { appState.aspectRatio = 'ar_landscape'; matchedLabels.push('横長(16:9)'); return; }
    if (/^--ar\s+4:5$/i.test(normTok)) { appState.aspectRatio = 'ar_4_5'; matchedLabels.push('SNS縦(4:5)'); return; }
    if (/^--ar\s+2:3$/i.test(normTok)) { appState.aspectRatio = 'ar_2_3'; matchedLabels.push('ポートレート(2:3)'); return; }
    if (/^--ar\s+3:4$/i.test(normTok)) { appState.aspectRatio = 'ar_3_4'; matchedLabels.push('イラスト縦(3:4)'); return; }
    if (/^--ar\s+21:9$/i.test(normTok)) { appState.aspectRatio = 'ar_21_9'; matchedLabels.push('シネマ横(21:9)'); return; }

    let hit = candidates.find(c => c.norm === normTok)
      || candidates.find(c => c.norm.length >= 6 && (normTok.includes(c.norm) || (normTok.length >= 6 && c.norm.includes(normTok))));

    if (hit) {
      if (hit.isRadio) {
        appState[hit.stateKey] = hit.item.id;
      } else {
        if (!Array.isArray(appState[hit.stateKey])) appState[hit.stateKey] = [];
        if (!appState[hit.stateKey].includes(hit.item.id)) {
          appState[hit.stateKey].push(hit.item.id);
        }
      }
      const snapped = snapWeight(parsed.weight);
      if (snapped !== 1) {
        appState.tagWeights[`${hit.catKey}:${hit.item.id}`] = snapped;
        weightCount += 1;
      }
      if (!matchedLabels.includes(hit.item.label)) matchedLabels.push(hit.item.label);
    } else {
      unmatched.push(tok.trim());
    }
  });

  if (unmatched.length > 0) {
    const existing = (appState.customSuffix || '').trim();
    appState.customSuffix = existing ? `${existing}, ${unmatched.join(', ')}` : unmatched.join(', ');
    const inpSuf = document.getElementById('input-custom-suffix');
    if (inpSuf) inpSuf.value = appState.customSuffix;
  }

  appState.manualEdited = false;
  renderAll();
  scheduleDraftSave();

  resBox.classList.remove('hidden');
  resBox.innerHTML = `<b>解析完了！</b> 一致チップ: <b>${matchedLabels.length}件</b> / 重み復元: <b>${weightCount}件</b> / 自由追記へ移動: <b>${unmatched.length}件</b>`
    + (matchedLabels.length ? `<div class="mt-1 text-[10px] text-teal-800">ONにした項目: ${escapeHtml(matchedLabels.slice(0, 12).join('・'))}${matchedLabels.length > 12 ? '…' : ''}</div>` : '');

  if (typeof setGuideMood === 'function') {
    setGuideMood(
      matchedLabels.length > 0 ? 'excited' : 'curious',
      matchedLabels.length > 0
        ? `${matchedLabels.length}件のチップを自動でONにしたよ！残りは自由追記に入れたよ。`
        : '一致するチップが見つからなかったから、自由追記欄へそのまま入れたよ！'
    );
  }
}

const btnRunReverse = document.getElementById('btn-run-reverse-import');
if (btnRunReverse) btnRunReverse.addEventListener('click', runReversePromptImport);

const btnReverseUndo = document.getElementById('btn-reverse-undo');
if (btnReverseUndo) {
  btnReverseUndo.addEventListener('click', () => {
    if (!_reverseUndoSnap) return;
    appState = _reverseUndoSnap;
    _reverseUndoSnap = null;
    btnReverseUndo.classList.add('hidden');
    const inpSuf = document.getElementById('input-custom-suffix');
    if (inpSuf) inpSuf.value = appState.customSuffix || '';
    renderAll();
    scheduleDraftSave();
    if (typeof setGuideMood === 'function') setGuideMood('neutral', '取り込み前の状態に戻したよ。');
  });
}

const btnReverseClear = document.getElementById('btn-reverse-clear');
if (btnReverseClear) {
  btnReverseClear.addEventListener('click', () => {
    const inp = document.getElementById('input-reverse-prompt');
    const resBox = document.getElementById('reverse-import-result');
    if (inp) inp.value = '';
    if (resBox) resBox.classList.add('hidden');
  });
}

// --- 3. One-Tap Share Backup for Saved Records JSON ---
const btnShareBackup = document.getElementById('btn-records-share-backup');
if (btnShareBackup) {
  btnShareBackup.addEventListener('click', async () => {
    if (!Array.isArray(savedRecords) || savedRecords.length === 0) {
      showToast('バックアップする作成記録がまだありません', 'error');
      return;
    }
    const now = new Date();
    const ymd = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}`;
    const filename = `ai-char-records-${ymd}.json`;
    const jsonText = JSON.stringify({
      version: APP_VERSION,
      exportedAt: now.toISOString(),
      count: savedRecords.length,
      records: savedRecords
    }, null, 2);

    try {
      const file = new File([jsonText], filename, { type: 'application/json' });
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({
          files: [file],
          title: `作成記録バックアップ (${savedRecords.length}件)`,
          text: 'AIキャラ制作プロンプトビルダーの作成記録バックアップJSONです。'
        });
        showToast('バックアップを共有しました！');
        return;
      }
      if (navigator.share) {
        await navigator.share({
          title: `作成記録バックアップ (${savedRecords.length}件)`,
          text: jsonText
        });
        showToast('バックアップテキストを共有しました！');
        return;
      }
    } catch (e) {
      if (e && e.name === 'AbortError') return;
    }

    // Fallback: download JSON file directly
    const blob = new Blob([jsonText], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    showToast(`共有非対応のため ${filename} を保存しました`);
  });
}

// --- ver2.38 Beginner Quick-Start Button Bindings ---
const btnQsGacha = document.getElementById('btn-quickstart-gacha');
if (btnQsGacha) {
  btnQsGacha.addEventListener('click', () => {
    if (typeof runLockedCompatibleGacha === 'function') runLockedCompatibleGacha();
  });
}
const btnQsPresets = document.getElementById('btn-quickstart-presets');
if (btnQsPresets) {
  btnQsPresets.addEventListener('click', () => {
    const b = document.getElementById('btn-open-presets');
    if (b) b.click();
  });
}
const btnQsTools = document.getElementById('btn-quickstart-tools');
if (btnQsTools) {
  btnQsTools.addEventListener('click', () => {
    const hub = document.getElementById('tools-hub-details');
    if (hub) {
      hub.open = true;
      hub.scrollIntoView({ behavior: 'smooth', block: 'start' });
      if (typeof setGuideMood === 'function') setGuideMood('smug', '検索や配色バー、ガチャ、季節フィルターがここにあるよ！');
    }
  });
}

// =====================================================================
// ver2.39: Simple 2-Question Start Screen Controller
// =====================================================================
(function initStartScreen() {
  const startScreen = document.getElementById('start-screen');
  const builderShell = document.getElementById('builder-shell');
  const modelBtns = document.querySelectorAll('.start-model-btn');
  const stepBtns = document.querySelectorAll('.start-step-btn');
  const extToggle = document.getElementById('start-extended-toggle');
  const extNote = document.getElementById('start-extended-note');
  const btnResume = document.getElementById('btn-start-resume');
  const btnStartGacha = document.getElementById('btn-start-gacha');
  const btnStartPresets = document.getElementById('btn-start-presets');
  const btnBackToStart = document.getElementById('btn-back-to-start');

  if (!startScreen || !builderShell) return;

  function syncStartScreenUI() {
    const extOn = Boolean(appState.extendedMode);
    if (extToggle) extToggle.checked = extOn;
    if (extNote) extNote.classList.toggle('hidden', !extOn);

    const curModel = appState.modelDialect || 'gemini_flux';
    modelBtns.forEach(btn => {
      const m = btn.dataset.startModel;
      const disabled = extOn && m !== 'sdxl_nai';
      const active = m === curModel;
      btn.disabled = disabled;
      if (disabled) {
        btn.className = 'start-model-btn text-left p-3 rounded-xl border border-slate-200 bg-slate-100 opacity-50 cursor-not-allowed transition-all';
      } else if (active) {
        btn.className = 'start-model-btn text-left p-3 rounded-xl border-2 border-indigo-500 bg-indigo-50/60 transition-all';
      } else {
        btn.className = 'start-model-btn text-left p-3 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 transition-all';
      }
    });

    if (btnResume) {
      let hasDraft = false;
      try { hasDraft = Boolean(localStorage.getItem(DRAFT_STORAGE_KEY)); } catch (e) {}
      btnResume.classList.toggle('hidden', !hasDraft);
    }
  }

  let _builderHistoryPushed = false;
  window._returnToStartFromPopstate = () => {
    _builderHistoryPushed = false;
    syncStartScreenUI();
    builderShell.classList.add('hidden');
    builderShell.classList.remove('flex');
    startScreen.classList.remove('hidden');
    document.body.classList.add('start-active');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  function enterBuilder(targetStep, runGachaAfter = false) {
    const wasStart = document.body.classList.contains('start-active');
    startScreen.classList.add('hidden');
    builderShell.classList.remove('hidden');
    builderShell.classList.add('flex');
    document.body.classList.remove('start-active');
    if (wasStart && !_builderHistoryPushed) {
      try {
        history.pushState({ overlay: 'builder' }, '');
        _builderHistoryPushed = true;
      } catch (e) {}
    }

    if (targetStep >= 1 && targetStep <= 3) {
      appState.step = targetStep;
      updateStepUI();
    }
    renderAll();
    if (runGachaAfter && typeof runLockedCompatibleGacha === 'function') {
      runLockedCompatibleGacha();
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function returnToStart() {
    if (_builderHistoryPushed && history.state && history.state.overlay === 'builder') {
      try { history.back(); return; } catch (e) {}
    }
    window._returnToStartFromPopstate();
  }

  modelBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      const m = btn.dataset.startModel;
      if (appState.extendedMode && m !== 'sdxl_nai') return;
      appState.modelDialect = m;
      const sel = document.getElementById('select-model-dialect');
      if (sel) sel.value = m;
      appState.manualEdited = false;
      syncStartScreenUI();
      renderAll();
      scheduleDraftSave();
    });
  });

  window._syncStartScreenUIFn = syncStartScreenUI;

  if (extToggle) {
    extToggle.addEventListener('change', (e) => {
      setExtendedMode(e.target.checked);
    });
  }

  stepBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      const s = Number(btn.dataset.startStep) || 1;
      enterBuilder(s, false);
    });
  });

  if (btnStartGacha) {
    btnStartGacha.addEventListener('click', () => {
      appState.extractSteps = { 1: true, 2: true, 3: true };
      enterBuilder(1, true);
    });
  }

  if (btnResume) {
    btnResume.addEventListener('click', () => {
      const ok = loadDraftState();
      enterBuilder(appState.step || 1, false);
      if (ok) showToast('前回の作業状態を復元しました');
    });
  }

  if (btnStartPresets) {
    btnStartPresets.addEventListener('click', () => {
      enterBuilder(1, false);
      const b = document.getElementById('btn-open-presets');
      if (b) b.click();
    });
  }

  if (btnBackToStart) {
    btnBackToStart.addEventListener('click', returnToStart);
  }

  // Sync after DOMContentLoaded draft load
  window.addEventListener('DOMContentLoaded', () => {
    setTimeout(syncStartScreenUI, 0);
  });
})();

// =====================================================================
// ver2.41: Character Spec Card PNG Exporter (Pure HTML5 Canvas)
// =====================================================================
let _lastSpecCardBlob = null;
let _lastSpecCardDataUrl = '';
let _lastSpecCardFilename = 'character-spec-card.png';

function drawRoundRect(ctx, x, y, w, h, r) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

function wrapTextLines(ctx, text, maxWidth, byChar = false) {
  if (!text) return [];
  const paragraphs = String(text).split('\n');
  const lines = [];
  paragraphs.forEach(p => {
    const src = p.trim();
    if (!src) return;
    if (byChar) {
      let cur = '';
      for (const ch of src) {
        const test = cur + ch;
        if (ctx.measureText(test).width > maxWidth && cur) {
          lines.push(cur);
          cur = ch;
        } else {
          cur = test;
        }
      }
      if (cur) lines.push(cur);
    } else {
      const words = src.split(/\s+/);
      let cur = '';
      words.forEach(w => {
        const test = cur ? `${cur} ${w}` : w;
        if (ctx.measureText(test).width > maxWidth && cur) {
          lines.push(cur);
          cur = w;
        } else {
          cur = test;
        }
      });
      if (cur) lines.push(cur);
    }
  });
  return lines;
}

function getSpecCardPalette() {
  const _dnaCard = (typeof isDnaLocked === 'function' && isDnaLocked('color') && typeof compileStyleDna === 'function')
    ? compileStyleDna(appState.styleDna, appState.modelDialect || 'gemini_flux')
    : null;
  if (_dnaCard && _dnaCard.hexTriplet) {
    return {
      mainHex: _dnaCard.hexTriplet.mainHex,
      mainLabel: 'JSON主色',
      subHex: _dnaCard.hexTriplet.subHex,
      subLabel: 'JSON補助',
      accHex: _dnaCard.hexTriplet.accHex,
      accLabel: 'JSON差し'
    };
  }
  const pal = COLOR_HEX_MAP[appState.colorPalette];
  let mainHex = '#334155', mainLabel = '未選択';
  if (appState.hexMainEnabled && appState.hexMainColor) {
    mainHex = appState.hexMainColor;
    mainLabel = appState.hexMainTarget?.trim() || 'HEXメイン';
  } else if (appState.outfitColor && COLOR_HEX_MAP[appState.outfitColor]) {
    mainHex = COLOR_HEX_MAP[appState.outfitColor];
    mainLabel = findLabel('outfitColor', appState.outfitColor) || '衣装色';
  } else if (Array.isArray(pal)) {
    mainHex = pal[0];
    mainLabel = 'パレット主色';
  }
  let subHex = '#64748b', subLabel = '未選択';
  if (appState.hairColor && COLOR_HEX_MAP[appState.hairColor]) {
    subHex = COLOR_HEX_MAP[appState.hairColor];
    subLabel = findLabel('hairColor', appState.hairColor) || '髪色';
  } else if (Array.isArray(pal)) {
    subHex = pal[1];
    subLabel = 'パレット補助';
  }
  let accHex = '#E08A2B', accLabel = '未選択';
  if (appState.hexAccentEnabled && appState.hexAccentColor) {
    accHex = appState.hexAccentColor;
    accLabel = appState.hexAccentTarget?.trim() || 'HEX差し色';
  } else if ((appState.eyeColor || []).length > 0 && COLOR_HEX_MAP[appState.eyeColor[0]]) {
    accHex = COLOR_HEX_MAP[appState.eyeColor[0]];
    accLabel = findLabel('eyeColor', appState.eyeColor[0]) || '瞳色';
  } else if (Array.isArray(pal)) {
    accHex = pal[2];
    accLabel = 'パレット差し';
  }
  return { mainHex, mainLabel, subHex, subLabel, accHex, accLabel };
}

function generateSpecCardCanvas() {
  const W = 1080;
  const PAD = 56;
  const INNER = W - PAD * 2;
  const fontSans = '"Inter", "Noto Sans JP", "Hiragino Sans", "Yu Gothic", sans-serif';
  const fontMono = 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace';

  const nameInput = document.getElementById('input-record-name');
  const title = (nameInput && nameInput.value.trim()) || (typeof buildAutoRecordTitle === 'function' ? buildAutoRecordTitle() : '') || 'オリジナルキャラクター';
  const recipe = typeof buildJapaneseRecipe === 'function' ? buildJapaneseRecipe() : '';
  const promptText = (document.getElementById('output-prompt')?.value || '').trim() || '(プロンプト未生成)';
  const palette = getSpecCardPalette();
  const diag = diagnoseHarmony(palette.mainHex, palette.subHex, palette.accHex);
  const serviceMap = {
    gemini_flux: 'Google Gemini（FLUX / Ideogram対応）',
    sdxl_nai: 'NovelAI / Stable Diffusion（SDXL）',
    midjourney: 'Midjourney / にじジャーニー',
    gpt_image: 'ChatGPT（OpenAI GPT Image）'
  };
  const serviceName = serviceMap[appState.modelDialect || 'gemini_flux'] || 'Google Gemini';
  const now = new Date();
  const dateStr = `${now.getFullYear()}/${String(now.getMonth() + 1).padStart(2, '0')}/${String(now.getDate()).padStart(2, '0')}`;

  const lbls = (cat, val) => {
    const arr = Array.isArray(val) ? val : (val ? [val] : []);
    return arr.map(id => findLabel(cat, id)).filter(Boolean).join('・') || '—';
  };
  const atmoLabel = (appState.atmosphereFilter && typeof ATMOSPHERE_FILTERS !== 'undefined' && ATMOSPHERE_FILTERS[appState.atmosphereFilter])
    ? ATMOSPHERE_FILTERS[appState.atmosphereFilter].label.replace(/^[^\wぁ-んァ-ヶ一-龥]+\s*/, '')
    : '—';

  const specs = [
    ['画風', lbls('style', appState.style)],
    ['性別・年齢・体格', [lbls('gender', appState.gender), lbls('ageGroup', appState.ageGroup), lbls('bodyType', appState.bodyType)].filter(x => x !== '—').join(' / ') || '—'],
    ['髪色・髪型', [lbls('hairColor', appState.hairColor), lbls('hairLength', appState.hairLength), lbls('hairBangs', appState.hairBangs)].filter(x => x !== '—').join(' / ') || '—'],
    ['瞳', [lbls('eyes', appState.eyes), lbls('eyeColor', appState.eyeColor)].filter(x => x !== '—').join(' / ') || '—'],
    ['表情・ポーズ', [lbls('expression', appState.expression), lbls('pose', appState.pose)].filter(x => x !== '—').join(' / ') || '—'],
    ['衣装・配色', [lbls('outfit', appState.outfit), lbls('outfitColor', appState.outfitColor)].filter(x => x !== '—').join(' / ') || '—'],
    ['背景・光', appState.whiteBg ? '白背景（切り抜き用）' : ([lbls('background', appState.background), lbls('lighting', appState.lighting)].filter(x => x !== '—').join(' / ') || '—')],
    ['季節・比率', [atmoLabel, lbls('aspectRatio', appState.aspectRatio)].filter(x => x !== '—').join(' / ') || '—'],
  ];

  // Active weights summary
  const weightItems = [];
  if (appState.tagWeights) {
    Object.entries(appState.tagWeights).forEach(([k, w]) => {
      if (!w || w === 1) return;
      const [catKey, id] = k.split(':');
      const l = findLabel(catKey, id);
      if (l) weightItems.push(`${l} (${w})`);
    });
  }

  // Measure dynamic text heights on a scratch canvas
  const measureCanvas = document.createElement('canvas');
  const mctx = measureCanvas.getContext('2d');
  mctx.font = `500 22px ${fontSans}`;
  const recipeLines = wrapTextLines(mctx, recipe || '設定した要素がここにまとまります', INNER - 48, true).slice(0, 6);
  mctx.font = `500 18px ${fontMono}`;
  const promptLines = wrapTextLines(mctx, promptText, INNER - 48, false).slice(0, 26);

  const headerH = 190;
  const palH = 165;
  const recipeH = 72 + recipeLines.length * 32;
  const gridRows = Math.ceil(specs.length / 2);
  const gridH = 56 + gridRows * 84;
  const weightH = weightItems.length > 0 ? 74 : 0;
  const promptH = 76 + promptLines.length * 26;
  const footerH = 70;
  const totalH = headerH + 28 + palH + 24 + recipeH + 24 + gridH + (weightH ? 20 + weightH : 0) + 24 + promptH + footerH + 24;

  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = totalH;
  const ctx = canvas.getContext('2d');

  // Background
  ctx.fillStyle = '#f1f5f9';
  ctx.fillRect(0, 0, W, totalH);

  // Header gradient
  const grad = ctx.createLinearGradient(0, 0, W, headerH);
  grad.addColorStop(0, '#312e81');
  grad.addColorStop(0.55, '#4338ca');
  grad.addColorStop(1, '#2563eb');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, headerH);

  // Decorative subtle circles in header
  ctx.fillStyle = 'rgba(255,255,255,0.08)';
  ctx.beginPath(); ctx.arc(W - 90, 40, 120, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(W - 210, 175, 70, 0, Math.PI * 2); ctx.fill();

  ctx.fillStyle = 'rgba(224,231,255,0.95)';
  ctx.font = `700 20px ${fontSans}`;
  ctx.fillText(`CHARACTER SPEC CARD  •  ${APP_VERSION}`, PAD, 62);

  ctx.fillStyle = '#ffffff';
  ctx.font = `700 42px ${fontSans}`;
  const titleLines = wrapTextLines(ctx, title, INNER, true);
  ctx.fillText(titleLines[0] || title, PAD, 118);

  ctx.fillStyle = 'rgba(224,231,255,0.9)';
  ctx.font = `500 20px ${fontSans}`;
  ctx.fillText(`${serviceName}  ｜  ${dateStr}`, PAD, 158);

  let y = headerH + 28;

  // Color Palette Card (60 / 30 / 10)
  ctx.fillStyle = '#ffffff';
  drawRoundRect(ctx, PAD, y, INNER, palH, 20);
  ctx.fill();
  ctx.strokeStyle = '#e2e8f0';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = '#1e293b';
  ctx.font = `700 22px ${fontSans}`;
  ctx.fillText('配色バランス（60 / 30 / 10）', PAD + 26, y + 40);

  // Harmony pill
  ctx.font = `600 17px ${fontSans}`;
  const diagW = ctx.measureText(diag.text).width + 28;
  ctx.fillStyle = '#e0e7ff';
  drawRoundRect(ctx, PAD + INNER - 26 - diagW, y + 18, diagW, 32, 16);
  ctx.fill();
  ctx.fillStyle = '#3730a3';
  ctx.fillText(diag.text, PAD + INNER - 26 - diagW + 14, y + 40);

  // Segmented bar
  const barX = PAD + 26;
  const barY = y + 60;
  const barW = INNER - 52;
  const barH = 34;
  ctx.save();
  drawRoundRect(ctx, barX, barY, barW, barH, 17);
  ctx.clip();
  ctx.fillStyle = palette.mainHex;
  ctx.fillRect(barX, barY, barW * 0.6, barH);
  ctx.fillStyle = palette.subHex;
  ctx.fillRect(barX + barW * 0.6, barY, barW * 0.3, barH);
  ctx.fillStyle = palette.accHex;
  ctx.fillRect(barX + barW * 0.9, barY, barW * 0.1, barH);
  ctx.restore();
  drawRoundRect(ctx, barX, barY, barW, barH, 17);
  ctx.strokeStyle = 'rgba(15,23,42,0.12)';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Swatch legend
  const swData = [
    ['60% 主色', palette.mainHex, palette.mainLabel],
    ['30% 補助', palette.subHex, palette.subLabel],
    ['10% 差し', palette.accHex, palette.accLabel],
  ];
  const swW = barW / 3;
  swData.forEach(([role, hex, label], i) => {
    const sx = barX + i * swW;
    ctx.fillStyle = hex;
    drawRoundRect(ctx, sx, barY + 52, 22, 22, 6);
    ctx.fill();
    ctx.strokeStyle = 'rgba(15,23,42,0.18)';
    ctx.stroke();
    ctx.fillStyle = '#0f172a';
    ctx.font = `700 18px ${fontSans}`;
    ctx.fillText(role, sx + 30, barY + 69);
    ctx.fillStyle = '#64748b';
    ctx.font = `500 16px ${fontSans}`;
    ctx.fillText(`${label}  ${hex.toUpperCase()}`, sx + 30, barY + 91);
  });

  y += palH + 24;

  // Japanese Recipe Card
  ctx.fillStyle = '#ffffff';
  drawRoundRect(ctx, PAD, y, INNER, recipeH, 20);
  ctx.fill();
  ctx.strokeStyle = '#e2e8f0';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = '#3730a3';
  ctx.font = `700 22px ${fontSans}`;
  ctx.fillText('日本語レシピ要約', PAD + 26, y + 40);
  ctx.fillStyle = '#334155';
  ctx.font = `500 22px ${fontSans}`;
  recipeLines.forEach((line, i) => {
    ctx.fillText(line, PAD + 26, y + 76 + i * 32);
  });

  y += recipeH + 24;

  // Spec Grid Card
  ctx.fillStyle = '#ffffff';
  drawRoundRect(ctx, PAD, y, INNER, gridH, 20);
  ctx.fill();
  ctx.strokeStyle = '#e2e8f0';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = '#0f172a';
  ctx.font = `700 22px ${fontSans}`;
  ctx.fillText('主要スペック', PAD + 26, y + 40);

  const cellW = (INNER - 72) / 2;
  specs.forEach(([k, v], i) => {
    const col = i % 2;
    const row = Math.floor(i / 2);
    const cx = PAD + 26 + col * (cellW + 20);
    const cy = y + 58 + row * 82;
    ctx.fillStyle = '#f8fafc';
    drawRoundRect(ctx, cx, cy, cellW, 68, 12);
    ctx.fill();
    ctx.fillStyle = '#64748b';
    ctx.font = `700 16px ${fontSans}`;
    ctx.fillText(k, cx + 16, cy + 25);
    ctx.fillStyle = '#0f172a';
    ctx.font = `600 18px ${fontSans}`;
    const vLine = wrapTextLines(ctx, v, cellW - 32, true)[0] || '—';
    ctx.fillText(vLine, cx + 16, cy + 52);
  });

  y += gridH + (weightH ? 20 : 24);

  // Active weights bar (optional)
  if (weightH) {
    ctx.fillStyle = '#fffbeb';
    drawRoundRect(ctx, PAD, y, INNER, weightH, 16);
    ctx.fill();
    ctx.strokeStyle = '#fde68a';
    ctx.stroke();
    ctx.fillStyle = '#92400e';
    ctx.font = `700 18px ${fontSans}`;
    const wLine = wrapTextLines(ctx, `強調タグ: ${weightItems.join(' / ')}`, INNER - 48, true)[0] || '';
    ctx.fillText(wLine, PAD + 24, y + 44);
    y += weightH + 24;
  }

  // English Prompt Box (Dark)
  ctx.fillStyle = '#0f172a';
  drawRoundRect(ctx, PAD, y, INNER, promptH, 20);
  ctx.fill();

  ctx.fillStyle = '#94a3b8';
  ctx.font = `700 18px ${fontSans}`;
  ctx.fillText('ENGLISH PROMPT', PAD + 26, y + 38);
  ctx.fillStyle = '#f1f5f9';
  ctx.font = `500 18px ${fontMono}`;
  promptLines.forEach((line, i) => {
    ctx.fillText(line, PAD + 26, y + 72 + i * 26);
  });

  y += promptH;

  // Footer
  ctx.fillStyle = '#64748b';
  ctx.font = `500 18px ${fontSans}`;
  ctx.textAlign = 'center';
  ctx.fillText(`AIキャラ制作プロンプトビルダー ${APP_VERSION}  •  ${dateStr}`, W / 2, y + 46);
  ctx.textAlign = 'left';

  return canvas;
}

function openSpecCardModal() {
  const canvas = generateSpecCardCanvas();
  const img = document.getElementById('spec-card-preview-img');
  _lastSpecCardDataUrl = canvas.toDataURL('image/png');
  const now = new Date();
  _lastSpecCardFilename = `char-spec-${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}-${String(now.getHours()).padStart(2, '0')}${String(now.getMinutes()).padStart(2, '0')}.png`;
  if (img) img.src = _lastSpecCardDataUrl;
  canvas.toBlob(blob => { _lastSpecCardBlob = blob; }, 'image/png');
  openModal('modal-spec-card');
  if (typeof setGuideMood === 'function') setGuideMood('happy', '綺麗な「キャラ設計書」カードができたよ！');
}

const btnExportSpecCard = document.getElementById('btn-export-spec-card');
if (btnExportSpecCard) {
  btnExportSpecCard.addEventListener('click', openSpecCardModal);
}

const btnDownloadSpecCard = document.getElementById('btn-download-spec-card');
if (btnDownloadSpecCard) {
  btnDownloadSpecCard.addEventListener('click', () => {
    if (!_lastSpecCardDataUrl) return;
    const a = document.createElement('a');
    a.href = _lastSpecCardDataUrl;
    a.download = _lastSpecCardFilename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    showToast('キャラ設計書PNGを保存しました！');
  });
}

const btnShareSpecCard = document.getElementById('btn-share-spec-card');
if (btnShareSpecCard) {
  btnShareSpecCard.addEventListener('click', async () => {
    if (_lastSpecCardBlob && navigator.canShare) {
      try {
        const file = new File([_lastSpecCardBlob], _lastSpecCardFilename, { type: 'image/png' });
        if (navigator.canShare({ files: [file] })) {
          await navigator.share({
            files: [file],
            title: 'キャラ設計書カード',
            text: 'AIキャラ制作プロンプトビルダーで作成した設計書カードです。'
          });
          showToast('設計書カードを共有しました！');
          return;
        }
      } catch (e) {
        if (e && e.name === 'AbortError') return;
      }
    }
    if (btnDownloadSpecCard) btnDownloadSpecCard.click();
  });
}

// =====================================================================
// ver2.44: Live Detail Count Badges & Toggle-All Accordions
// =====================================================================
function countSelectedValues(keys) {
  let total = 0;
  keys.forEach(k => {
    const v = appState[k];
    if (Array.isArray(v)) total += v.length;
    else if (v) total += 1;
  });
  return total;
}

function setBadgeCount(elId, count) {
  const el = document.getElementById(elId);
  if (!el) return;
  if (count > 0) {
    el.textContent = `${count}件選択`;
    el.classList.remove('hidden');
  } else {
    el.classList.add('hidden');
  }
}

function updateDetailCountBadges() {
  setBadgeCount('badge-hair-detail', countSelectedValues(['hairArrange', 'hairTexture', 'hairAnime']));
  setBadgeCount('badge-face-detail', countSelectedValues(['eyelashShape', 'eyelashColor', 'eyePupil', 'eyebrowShape', 'mouthMakeup']));
  setBadgeCount('badge-body-detail', countSelectedValues(['skinTone', 'skinTexture', 'skinBlush', 'bodyParts', 'facialHair', 'charTraits', 'bodySide']));
  setBadgeCount('badge-action-mood', countSelectedValues(['gaze', 'motionCue']));
  setBadgeCount('outfit-custom-count', countSelectedValues(['outfitColorPattern', 'colorPalette', 'outfitParts', 'outfitBottom', 'outfitGear', 'outfitMaterial']));
}

// =====================================================================
// ver2.45: Initial Collapsed Block Cards + Live Summaries
// =====================================================================
function setBlockExpanded(bNum, expanded) {
  const body = document.getElementById(`block-body-${bNum}`);
  const btn = document.querySelector(`[data-block-toggle="${bNum}"]`);
  if (!body || !btn) return;
  body.classList.toggle('hidden', !expanded);
  btn.setAttribute('aria-expanded', expanded ? 'true' : 'false');
  const lbl = btn.querySelector('.block-toggle-label');
  if (lbl) lbl.textContent = expanded ? '閉じる ▲' : '開く ▼';
}

document.querySelectorAll('[data-block-toggle]').forEach(btn => {
  btn.addEventListener('click', () => {
    const bNum = btn.dataset.blockToggle;
    const body = document.getElementById(`block-body-${bNum}`);
    if (!body) return;
    setBlockExpanded(bNum, body.classList.contains('hidden'));
  });
});

function summarizeBlockKeys(items) {
  const labels = [];
  items.forEach(([cat, val]) => {
    if (Array.isArray(val)) {
      val.forEach(id => {
        const l = findLabel(cat, id);
        if (l) labels.push(l);
      });
    } else if (val) {
      const l = findLabel(cat, val);
      if (l) labels.push(l);
    }
  });
  return labels;
}

function setBlockSummaryText(bNum, labels, extraCount = 0) {
  const el = document.getElementById(`block-summary-${bNum}`);
  if (!el) return;
  const total = labels.length + extraCount;
  if (total === 0) {
    el.textContent = '未選択';
    el.className = 'text-[10px] font-semibold px-2 py-0.5 rounded-full bg-slate-100 text-slate-500';
    return;
  }
  const preview = labels.slice(0, 2).join('・');
  const suffix = total > 2 ? ` ほか${total - 2}件` : '';
  el.textContent = preview ? `${preview}${suffix}` : `${total}件設定中`;
  el.className = 'text-[10px] font-semibold px-2 py-0.5 rounded-full bg-indigo-100 text-indigo-800';
}

function updateBlockSummaries() {
  const b1 = summarizeBlockKeys([
    ['style', appState.style], ['deliverable', appState.deliverable],
    ['linework', appState.linework], ['shadingBoundary', appState.shadingBoundary],
    ['proportion', appState.proportion], ['finishing', appState.finishing]
  ]);
  if (typeof isDnaLocked === 'function' && isDnaLocked('style')) b1.unshift('JSON固定中');
  setBlockSummaryText(1, b1, appState.styleExtra?.trim() ? 1 : 0);

  if (appState.step === 1) {
    const b2s1 = summarizeBlockKeys([['sheetMode', appState.sheetMode]]);
    const modeTag = (appState.step1OutfitMode === 'selected')
      ? (appState.outfit ? `衣装: ${findLabel('outfit', appState.outfit) || '選択済'}` : '衣装: 未選択')
      : '固定服';
    b2s1.push(modeTag);
    setBlockSummaryText(2, b2s1, 0);
  } else {
    const b2 = summarizeBlockKeys([
      ['composition', appState.composition], ['lens', appState.lens],
      ['negativeSpace', appState.negativeSpace], ['aspectRatio', appState.aspectRatio]
    ]);
    if (typeof isDnaLocked === 'function' && isDnaLocked('composition')) b2.unshift('JSON固定中');
    setBlockSummaryText(2, b2, appState.compExtra?.trim() ? 1 : 0);
  }

  const b3 = summarizeBlockKeys([
    ['gender', appState.gender], ['hairColor', appState.hairColor],
    ['hairLength', appState.hairLength], ['hairBangs', appState.hairBangs],
    ['hairArrange', appState.hairArrange], ['hairTexture', appState.hairTexture],
    ['eyes', appState.eyes], ['eyeColor', appState.eyeColor],
    ['eyebrowShape', appState.eyebrowShape], ['mouthMakeup', appState.mouthMakeup],
    ['ageGroup', appState.ageGroup], ['bodyType', appState.bodyType],
    ['skinTone', appState.skinTone], ['charTraits', appState.charTraits]
  ]);
  setBlockSummaryText(3, b3, appState.charExtra?.trim() ? 1 : 0);

  const b4 = summarizeBlockKeys([
    ['expression', appState.expression], ['pose', appState.pose],
    ['outfit', appState.outfit], ['outfitColor', appState.outfitColor],
    ['heldItem', appState.heldItem], ['gaze', appState.gaze],
    ['motionCue', appState.motionCue]
  ]);
  setBlockSummaryText(4, b4, appState.actionExtra?.trim() ? 1 : 0);

  if (appState.whiteBg) {
    const el5 = document.getElementById('block-summary-5');
    if (el5) {
      el5.textContent = '白背景（切り抜き用）';
      el5.className = 'text-[10px] font-semibold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800';
    }
  } else {
    const b5 = summarizeBlockKeys([
      ['background', appState.background], ['lighting', appState.lighting],
      ['effect', appState.effect], ['foreground', appState.foreground]
    ]);
    if (typeof isDnaLocked === 'function' && isDnaLocked('lighting')) b5.unshift('光JSON固定');
    setBlockSummaryText(5, b5, (appState.bgExtra?.trim() ? 1 : 0) + (appState.atmosphereFilter ? 1 : 0));
  }
}

const btnToggleAllDetails = document.getElementById('btn-toggle-all-details');
if (btnToggleAllDetails) {
  btnToggleAllDetails.addEventListener('click', () => {
    const visibleBodies = [1, 2, 3, 4, 5]
      .filter(n => {
        const sec = document.getElementById(`block-${n}`);
        return sec && sec.offsetParent !== null;
      })
      .map(n => ({ n, body: document.getElementById(`block-body-${n}`) }))
      .filter(x => x.body);
    const allOpen = visibleBodies.length > 0 && visibleBodies.every(x => !x.body.classList.contains('hidden'));
    visibleBodies.forEach(x => setBlockExpanded(x.n, !allOpen));
    btnToggleAllDetails.textContent = allOpen ? 'すべて開く' : 'すべて閉じる';
    if (typeof setGuideMood === 'function') {
      setGuideMood(allOpen ? 'neutral' : 'smug', allOpen ? 'スッキリたたんだよ！' : 'このステップの項目を開いたよ。高度な設定はまだ閉じてあるよ。');
    }
  });
}

// =====================================================================
// ver2.47: Always-Visible Selected Chips Tray under Search Bar
// =====================================================================
function renderSearchSelectedTray() {
  const tray = document.getElementById('search-selected-tray');
  const wrap = document.getElementById('search-selected-chips');
  const countEl = document.getElementById('search-selected-count');
  if (!tray || !wrap) return;

  const selected = [];
  Object.entries(CAT_TO_STATE_KEY).forEach(([catKey, stateKey]) => {
    const cat = config.categories && config.categories[catKey];
    if (!cat) return;
    const val = appState[stateKey];
    const ids = Array.isArray(val) ? val : (val ? [val] : []);
    ids.forEach(id => {
      const label = findLabel(catKey, id);
      if (label) selected.push({ catKey, stateKey, isRadio: !cat.multi, id, label });
    });
  });

  if (selected.length === 0) {
    tray.classList.add('hidden');
    wrap.innerHTML = '';
    return;
  }

  tray.classList.remove('hidden');
  if (countEl) countEl.textContent = `✓ 選択中のパーツ（${selected.length}件）`;
  wrap.innerHTML = '';

  selected.forEach(s => {
    const chip = document.createElement('button');
    chip.type = 'button';
    chip.className = 'shrink-0 inline-flex items-center gap-1 px-2 py-1 rounded-full text-[11px] font-semibold bg-indigo-50 hover:bg-rose-50 text-indigo-900 hover:text-rose-700 border border-indigo-200 hover:border-rose-200 transition-colors';
    chip.innerHTML = `<span>${escapeHtml(s.label)}</span><span class="opacity-65 text-[10px]">×</span>`;
    chip.title = 'タップして解除';
    chip.addEventListener('click', () => {
      if (Array.isArray(appState[s.stateKey])) {
        appState[s.stateKey] = appState[s.stateKey].filter(x => x !== s.id);
      } else if (appState[s.stateKey] === s.id) {
        appState[s.stateKey] = '';
      }
      appState.manualEdited = false;
      renderAll();
      if (typeof renderGlobalSearchResults === 'function') renderGlobalSearchResults();
      scheduleDraftSave();
    });
    wrap.appendChild(chip);
  });
}

// =====================================================================
// ver2.49: Shared Hand-Busy Helper, Extract Warning, Toggle-All Sync
// =====================================================================
const HAND_BUSY_POSES = new Set([
  'ps1','ps2','ps3','ps4','ps6','ps7','ps8','ps13','ps15','ps19',
  'ps30','ps33','ps35','ps36','ps37','ps39','ps41','ps42'
]);
const HANDS_FREE_PROPS = ['hi10', 'hi11', 'hi31', 'hi32', 'hi33', 'hi34'];

function pickCompatibleHeldItem(poseId, freeChance = 0.4) {
  if (poseId === 'ps6' || poseId === 'ps7' || poseId === 'ps41') {
    return [poseId === 'ps6' ? 'hi1' : 'hi2'];
  }
  if (HAND_BUSY_POSES.has(poseId)) {
    return Math.random() < 0.35
      ? [HANDS_FREE_PROPS[Math.floor(Math.random() * HANDS_FREE_PROPS.length)]]
      : [];
  }
  return Math.random() < freeChance
    ? [pickCompatibleId('heldItem')].filter(Boolean)
    : [];
}

function syncToggleAllButtonLabel() {
  const btn = document.getElementById('btn-toggle-all-details');
  if (!btn) return;
  const visibleBodies = [1, 2, 3, 4, 5]
    .filter(n => {
      const sec = document.getElementById(`block-${n}`);
      return sec && !sec.classList.contains('hidden');
    })
    .map(n => document.getElementById(`block-body-${n}`))
    .filter(Boolean);
  const allOpen = visibleBodies.length > 0 && visibleBodies.every(b => !b.classList.contains('hidden'));
  btn.textContent = allOpen ? 'すべて閉じる' : 'すべて開く';
}

function updateExtractPartialWarning() {
  const warn = document.getElementById('extract-partial-warning');
  if (!warn) return;
  const ex = appState.extractSteps || { 1: true, 2: true, 3: true };
  const isPartial = !ex[1] && (ex[2] || ex[3]);
  warn.classList.toggle('hidden', !isPartial);
}

const btnTurnOffWhiteBgAtmo = document.getElementById('btn-atmo-turnoff-whitebg');
if (btnTurnOffWhiteBgAtmo) {
  btnTurnOffWhiteBgAtmo.addEventListener('click', () => {
    appState.whiteBg = false;
    whiteBgManualOverride = true;
    appState.manualEdited = false;
    renderAll();
    scheduleDraftSave();
    if (typeof setGuideMood === 'function') {
      setGuideMood('wink', '白背景をOFFにしたよ！季節・時間帯の空気がしっかり反映されるよ。');
    }
  });
}


// =====================================================================
// ver2.51: Style DNA JSON Lock Module
// =====================================================================
const STYLE_DNA_LIBRARY_KEY = 'ai_char_style_dna_library_v1';
const STYLE_DNA_SAMPLE_JSON = {
  overall: {
    category: 'illustration',
    rendering_technique: 'semi-painterly digital cel-shading with smooth gradient blending',
    motion_or_perspective: 'low-angle upward tilt with dynamic foreshortening'
  },
  color_palette: {
    polarity: 'high contrast',
    temperature: 'cool',
    roles: {
      primary: 'off-white, pale lavender-grey, and dark charcoal-slate',
      background: 'deep indigo, navy blue, and violet-blue gradients',
      accent: 'metallic warm gold and subtle magenta-violet glow'
    },
    hex_values: ['#181B38', '#36447D', '#6B78B8', '#E8E7F2', '#2D293A', '#D4B36A', '#A46CE6'],
    saturation: 'balanced',
    hue_range: '220-280 degrees (blue to violet) with 38-45 degrees (gold) accents',
    forbidden_colors: ['neon green', 'bright orange', 'warm yellow-green']
  },
  lighting_and_atmosphere: {
    main_light_direction: 'strong upper-left backlighting with soft frontal bounce fill',
    shadows: 'medium-high density, crisp edges blended with soft cool-tinted falloff',
    highlights_and_bloom: 'intense luminous rim lighting, localized specular glints, soft halation',
    texture_and_grain: 'clean smooth digital finish with subtle atmospheric haze and floating particles'
  },
  composition_and_camera: {
    aspect_ratio: '2:3',
    layout_logic: 'centered vertical focus with diagonal sweeping motion',
    viewing_distance: 'medium',
    depth_of_field_and_focus: 'sharp foreground focus, moderately softened distant background',
    negative_space_ratio: 'low-to-moderate (~35% outer atmospheric framing)'
  },
  materials_and_geometry: {
    surface: 'semi-glossy rigid plates, matte soft fabrics, luminous glowing edges',
    shape_and_edges: 'sharp angular paneling contrasted against flowing tapered ribbons',
    proportion_and_scale: 'elongated vertical perspective with fine high-density detailing',
    stroke_and_line_style: 'thin, crisp, tapered colored outlines matching adjacent local hues',
    patterns: 'segmented geometric paneling and scattered micro-speckles'
  },
  typography: {
    primary_font_style: null,
    secondary_and_hierarchy: null,
    pairing_and_scale: null,
    text_treatment: null
  },
  key_takeaways: {
    must_preserve: [
      'cool-toned indigo and off-white palette accented with warm metallic gold',
      'strong rim backlighting with soft atmospheric bloom and lens flare glints',
      'thin, clean colored line art paired with smooth blended cel-shading',
      'sharp angular surface detailing contrasted with flowing light strokes',
      'high contrast value separation between bright highlights and deep cool shadows'
    ],
    avoid: [
      'flat unshaded coloring',
      'thick uniform black outlines',
      'muddy warm brown or overly desaturated color grading',
      'heavy traditional paper grain or rough sketchy brushwork'
    ],
    style_prompt_seed: 'clean digital illustration style, thin colored line art, semi-painterly cel-shading, cool indigo and off-white palette with metallic gold accents, strong rim backlighting, luminous bloom, soft atmospheric haze, crisp specular highlights, smooth gradient shadows, high contrast.'
  }
};

function defaultStyleDnaLocks() {
  return { style: true, color: true, lighting: true, composition: false, avoid: true };
}

function normalizeStyleDna(dna) {
  if (!dna || typeof dna !== 'object') {
    return { enabled: false, name: '', rawJson: '', parsed: null, density: 'standard', locks: defaultStyleDnaLocks() };
  }
  const locks = (dna.locks && typeof dna.locks === 'object') ? dna.locks : {};
  return {
    enabled: Boolean(dna.enabled && dna.parsed && typeof dna.parsed === 'object'),
    name: typeof dna.name === 'string' ? dna.name : '',
    rawJson: typeof dna.rawJson === 'string' ? dna.rawJson : '',
    parsed: (dna.parsed && typeof dna.parsed === 'object' && !Array.isArray(dna.parsed)) ? dna.parsed : null,
    density: dna.density === 'detailed' ? 'detailed' : 'standard',
    locks: {
      style: locks.style !== false,
      color: locks.color !== false,
      lighting: locks.lighting !== false,
      composition: Boolean(locks.composition),
      avoid: locks.avoid !== false
    }
  };
}

function isDnaLocked(axis) {
  const dna = appState.styleDna;
  return Boolean(dna && dna.enabled && dna.parsed && dna.locks && dna.locks[axis]);
}

function getActiveDnaAxesLabels(dna) {
  const map = [
    ['style', '画風・塗り'],
    ['color', '配色・HEX'],
    ['lighting', '光・空気感'],
    ['composition', '構図・比率'],
    ['avoid', 'NG事項']
  ];
  return map.filter(([k]) => dna && dna.locks && dna.locks[k]).map(([, label]) => label);
}

function stripJsonCodeFence(rawText) {
  let s = String(rawText || '').trim();
  const m = s.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
  if (m) s = m[1].trim();
  return s;
}

function parseStyleDnaJson(rawText) {
  const cleaned = stripJsonCodeFence(rawText);
  if (!cleaned) {
    return { ok: false, error: 'JSONテキストを入力してください。' };
  }
  let parsed;
  try {
    parsed = JSON.parse(cleaned);
  } catch (err) {
    return { ok: false, error: `JSONの形式エラーです: ${err.message}` };
  }
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return { ok: false, error: 'オブジェクト形式のJSON（{ ... }）を入力してください。' };
  }
  const recognizedKeys = [
    'overall', 'color_palette', 'lighting_and_atmosphere',
    'composition_and_camera', 'materials_and_geometry', 'key_takeaways', 'style_prompt_seed'
  ];
  if (!recognizedKeys.some(k => Object.prototype.hasOwnProperty.call(parsed, k))) {
    return { ok: false, error: 'スタイル特徴JSONの形式が見つかりません（overall / color_palette / key_takeaways 等のキーが必要です）。' };
  }
  return { ok: true, parsed, cleaned };
}

function mapRawAspectRatioToId(arStr) {
  const s = String(arStr || '').trim();
  const map = {
    '9:16': 'ar_portrait',
    '1:1': 'ar_square',
    '16:9': 'ar_landscape',
    '4:5': 'ar_4_5',
    '2:3': 'ar_2_3',
    '3:4': 'ar_3_4',
    '21:9': 'ar_21_9'
  };
  return map[s] || '';
}

function extractDnaHexTriplet(parsed) {
  const rawList = (parsed && parsed.color_palette && Array.isArray(parsed.color_palette.hex_values))
    ? parsed.color_palette.hex_values
    : [];
  const hexes = [];
  rawList.forEach(h => {
    const val = String(h || '').trim().toUpperCase();
    if (/^#[0-9A-F]{6}$/.test(val) && !hexes.includes(val)) hexes.push(val);
  });
  if (hexes.length === 0) return null;
  if (hexes.length === 1) return { mainHex: hexes[0], subHex: '#64748B', accHex: '#D4B36A' };
  if (hexes.length === 2) return { mainHex: hexes[0], subHex: hexes[1], accHex: '#D4B36A' };

  const mainHex = hexes[0];
  const mHsl = hexToHsl(mainHex);
  const rest = hexes.slice(1);
  // Sub = largest lightness contrast against main
  let subHex = rest[0];
  let bestLumDiff = -1;
  rest.forEach(h => {
    const diff = Math.abs(hexToHsl(h).l - mHsl.l);
    if (diff > bestLumDiff) {
      bestLumDiff = diff;
      subHex = h;
    }
  });
  // Accent = largest hue difference against main among remaining
  const rem = rest.filter(h => h !== subHex);
  let accHex = rem[0] || rest[1] || hexes[2];
  let bestHueScore = -1;
  rem.forEach(h => {
    const hsl = hexToHsl(h);
    const hDiff = Math.min(Math.abs(hsl.h - mHsl.h), 360 - Math.abs(hsl.h - mHsl.h));
    const score = hDiff * (0.4 + hsl.s);
    if (score > bestHueScore) {
      bestHueScore = score;
      accHex = h;
    }
  });
  return { mainHex, subHex, accHex };
}

function dedupePhrases(arr) {
  const seen = new Set();
  const out = [];
  arr.forEach(item => {
    const s = String(item || '').trim().replace(/[.,;]+$/, '');
    if (!s) return;
    const key = s.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      out.push(s);
    }
  });
  return out;
}

function compileStyleDna(dna, dialect) {
  if (!dna || !dna.enabled || !dna.parsed || typeof dna.parsed !== 'object') return null;
  const p = dna.parsed;
  const detailed = dna.density === 'detailed';
  const ov = p.overall || {};
  const cp = p.color_palette || {};
  const roles = cp.roles || {};
  const lt = p.lighting_and_atmosphere || {};
  const cc = p.composition_and_camera || {};
  const mg = p.materials_and_geometry || {};
  const kt = p.key_takeaways || {};

  // Style
  const stylePieces = [];
  const seed = kt.style_prompt_seed || p.style_prompt_seed || '';
  if (seed) {
    stylePieces.push(seed);
  } else {
    stylePieces.push(ov.category, ov.rendering_technique, mg.stroke_and_line_style);
  }
  if (detailed) {
    stylePieces.push(
      ov.category, ov.rendering_technique,
      mg.stroke_and_line_style, mg.surface, mg.shape_and_edges, mg.proportion_and_scale, mg.patterns
    );
    if (Array.isArray(kt.must_preserve)) stylePieces.push(...kt.must_preserve);
  }
  const styleText = dedupePhrases(stylePieces).join(', ');

  // Color
  const colorPieces = [];
  if (cp.polarity) colorPieces.push(cp.polarity);
  if (cp.temperature) colorPieces.push(`${cp.temperature} color palette`);
  if (roles.primary) colorPieces.push(`primary colors: ${roles.primary}`);
  if (roles.accent) colorPieces.push(`accent colors: ${roles.accent}`);
  if (!appState.whiteBg && roles.background) colorPieces.push(`background palette: ${roles.background}`);
  if (detailed) {
    if (cp.saturation) colorPieces.push(`${cp.saturation} saturation`);
    if (cp.hue_range) colorPieces.push(`hue range ${cp.hue_range}`);
    if (Array.isArray(cp.hex_values) && cp.hex_values.length) {
      colorPieces.push(`palette hex: ${cp.hex_values.slice(0, 7).join(', ')}`);
    }
  }
  const colorText = dedupePhrases(colorPieces).join(', ');

  // Lighting
  const lightPieces = [lt.main_light_direction, lt.highlights_and_bloom];
  if (detailed) lightPieces.push(lt.shadows, lt.texture_and_grain);
  const lightingText = dedupePhrases(lightPieces).join(', ');

  // Composition
  const compPieces = [ov.motion_or_perspective, cc.layout_logic];
  if (cc.viewing_distance) compPieces.push(`${cc.viewing_distance} shot distance`);
  if (detailed) compPieces.push(cc.depth_of_field_and_focus, cc.negative_space_ratio);
  const compText = dedupePhrases(compPieces).join(', ');

  // Avoid tokens
  const avoidTokens = dedupePhrases([
    ...(Array.isArray(kt.avoid) ? kt.avoid : []),
    ...(Array.isArray(cp.forbidden_colors) ? cp.forbidden_colors : [])
  ]);

  const aspectRatioRaw = String(cc.aspect_ratio || '').trim();
  const hexTriplet = extractDnaHexTriplet(p);

  return {
    styleText,
    colorText,
    lightingText,
    compText,
    aspectRatioRaw,
    avoidTokens,
    hexTriplet
  };
}

function autoNameFromDna(parsed) {
  const cp = (parsed && parsed.color_palette) || {};
  const temp = cp.temperature ? String(cp.temperature).trim() : '';
  const ov = (parsed && parsed.overall) || {};
  const tech = ov.rendering_technique ? String(ov.rendering_technique).split(' ')[0] : '';
  if (temp && tech) return `${temp} / ${tech}`;
  if (temp) return `${temp}スタイル`;
  if (ov.category) return String(ov.category);
  return 'カスタムスタイルDNA';
}

function loadStyleDnaLibrary() {
  try {
    const raw = localStorage.getItem(STYLE_DNA_LIBRARY_KEY);
    if (!raw) return [];
    const arr = JSON.parse(raw);
    return Array.isArray(arr) ? arr : [];
  } catch (e) {
    return [];
  }
}

function saveStyleDnaLibrary(list) {
  try {
    localStorage.setItem(STYLE_DNA_LIBRARY_KEY, JSON.stringify(list.slice(0, 20)));
  } catch (e) {
    showToast('マイスタイルの保存に失敗しました（容量上限）', 'error');
  }
}

function readModalDnaSettings() {
  const densityEl = document.querySelector('input[name="style_dna_density"]:checked');
  return {
    density: densityEl ? densityEl.value : 'standard',
    locks: {
      style: Boolean(document.getElementById('chk-dna-lock-style')?.checked),
      color: Boolean(document.getElementById('chk-dna-lock-color')?.checked),
      lighting: Boolean(document.getElementById('chk-dna-lock-lighting')?.checked),
      composition: Boolean(document.getElementById('chk-dna-lock-composition')?.checked),
      avoid: Boolean(document.getElementById('chk-dna-lock-avoid')?.checked)
    }
  };
}

function renderStyleDnaModalPreview() {
  const ta = document.getElementById('textarea-style-dna-json');
  const errEl = document.getElementById('style-dna-error');
  const box = document.getElementById('style-dna-preview-box');
  if (!ta || !errEl || !box) return;
  const raw = ta.value.trim();
  if (!raw) {
    errEl.classList.add('hidden');
    box.classList.add('hidden');
    return;
  }
  const res = parseStyleDnaJson(raw);
  if (!res.ok) {
    errEl.textContent = `⚠ ${res.error}`;
    errEl.classList.remove('hidden');
    box.classList.add('hidden');
    return;
  }
  errEl.classList.add('hidden');
  const settings = readModalDnaSettings();
  const compiled = compileStyleDna({ enabled: true, parsed: res.parsed, density: settings.density, locks: settings.locks }, appState.modelDialect || 'gemini_flux');
  const swatches = (res.parsed.color_palette && Array.isArray(res.parsed.color_palette.hex_values))
    ? res.parsed.color_palette.hex_values.filter(h => /^#[0-9a-fA-F]{6}$/.test(String(h).trim())).slice(0, 8)
    : [];
  const totalLen = [
    settings.locks.style ? compiled.styleText : '',
    settings.locks.color ? compiled.colorText : '',
    settings.locks.lighting ? compiled.lightingText : '',
    settings.locks.composition ? compiled.compText : ''
  ].filter(Boolean).join(', ').length;

  box.classList.remove('hidden');
  box.innerHTML = `
    <div class="flex flex-wrap items-center justify-between gap-2">
      <span class="font-bold text-violet-950">✓ 解析OK（${settings.density === 'detailed' ? '詳細モード' : '標準モード'}）</span>
      <span class="text-[11px] text-violet-700">固定テキスト約 ${totalLen} 文字 / NG ${compiled.avoidTokens.length} 件</span>
    </div>
    ${swatches.length ? `<div class="flex flex-wrap items-center gap-1.5 pt-1">${swatches.map(h => `<span class="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-white border border-violet-200 text-[10px] font-mono text-slate-700"><span class="w-3 h-3 rounded-sm border border-black/15" style="background:${h}"></span>${h.toUpperCase()}</span>`).join('')}</div>` : ''}
    ${compiled.aspectRatioRaw ? `<div class="text-[11px] text-violet-800">検出された比率: <b>${escapeHtml(compiled.aspectRatioRaw)}</b>（構図・比率チェックON時に適用）</div>` : ''}
  `;
}

function renderStyleDnaLibrary() {
  const listEl = document.getElementById('style-dna-library-list');
  const countEl = document.getElementById('style-dna-library-count');
  if (!listEl) return;
  const lib = loadStyleDnaLibrary();
  if (countEl) countEl.textContent = `${lib.length}件`;
  listEl.innerHTML = '';
  if (!lib.length) {
    listEl.innerHTML = '<div class="text-[11px] text-slate-400 py-2 text-center bg-slate-50 rounded-xl border border-dashed border-slate-200">まだ保存されたスタイルはありません</div>';
    return;
  }
  lib.forEach(item => {
    const row = document.createElement('div');
    row.className = 'flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-xl border border-slate-200 bg-white';
    row.innerHTML = `
      <div class="min-w-0 flex-1">
        <div class="text-xs font-bold text-slate-800 truncate">${escapeHtml(item.name || '無題スタイル')}</div>
        <div class="text-[10px] text-slate-400">${escapeHtml(item.savedAt || '')}</div>
      </div>
      <div class="flex items-center gap-1.5 shrink-0">
        <button type="button" class="btn-dna-lib-load px-2.5 py-1 rounded-lg bg-violet-600 hover:bg-violet-700 text-white text-[11px] font-semibold">読込</button>
        <button type="button" class="btn-dna-lib-del px-2 py-1 rounded-lg bg-white hover:bg-rose-50 border border-rose-200 text-rose-600 text-[11px] font-medium">削除</button>
      </div>
    `;
    row.querySelector('.btn-dna-lib-load').addEventListener('click', () => {
      const inpName = document.getElementById('input-style-dna-name');
      const ta = document.getElementById('textarea-style-dna-json');
      if (inpName) inpName.value = item.name || '';
      if (ta) ta.value = item.rawJson || '';
      renderStyleDnaModalPreview();
      showToast(`「${item.name}」を読み込みました`);
    });
    const delBtn = row.querySelector('.btn-dna-lib-del');
    delBtn.addEventListener('click', () => {
      setupTwoStepConfirm(delBtn, '本当に削除？', () => {
        saveStyleDnaLibrary(loadStyleDnaLibrary().filter(x => x.id !== item.id));
        renderStyleDnaLibrary();
        showToast(`「${item.name}」を削除しました`);
      });
    });
    listEl.appendChild(row);
  });
}

function openStyleDnaModal() {
  const dna = normalizeStyleDna(appState.styleDna);
  const inpName = document.getElementById('input-style-dna-name');
  const ta = document.getElementById('textarea-style-dna-json');
  const btnDisable = document.getElementById('btn-style-dna-disable');
  if (inpName) inpName.value = dna.name || '';
  if (ta && !ta.value.trim() && dna.rawJson) ta.value = dna.rawJson;
  const setChk = (id, v) => { const el = document.getElementById(id); if (el) el.checked = Boolean(v); };
  setChk('chk-dna-lock-style', dna.locks.style);
  setChk('chk-dna-lock-color', dna.locks.color);
  setChk('chk-dna-lock-lighting', dna.locks.lighting);
  setChk('chk-dna-lock-composition', dna.locks.composition);
  setChk('chk-dna-lock-avoid', dna.locks.avoid);
  document.querySelectorAll('input[name="style_dna_density"]').forEach(r => {
    r.checked = r.value === dna.density;
  });
  if (btnDisable) btnDisable.classList.toggle('hidden', !dna.enabled);
  renderStyleDnaModalPreview();
  renderStyleDnaLibrary();
  openModal('modal-style-dna');
}

function disableStyleDna() {
  const dna = normalizeStyleDna(appState.styleDna);
  dna.enabled = false;
  appState.styleDna = dna;
  appState.manualEdited = false;
  renderAll();
  scheduleDraftSave();
  showToast('スタイルJSON固定を解除しました');
  if (typeof setGuideMood === 'function') setGuideMood('neutral', 'スタイルJSON固定を解除したよ。自由に選べるよ！');
}

function updateStyleDnaUI() {
  const dna = normalizeStyleDna(appState.styleDna);
  appState.styleDna = dna;
  const activeAxes = getActiveDnaAxesLabels(dna);

  // Editor banner
  const banner = document.getElementById('style-dna-active-banner');
  const nameEl = document.getElementById('style-dna-active-name');
  const densityEl = document.getElementById('style-dna-active-density');
  const axesEl = document.getElementById('style-dna-active-axes');
  if (banner) {
    banner.classList.toggle('hidden', !dna.enabled);
    if (dna.enabled) {
      if (nameEl) nameEl.textContent = dna.name || 'カスタムスタイル';
      if (densityEl) densityEl.textContent = dna.density === 'detailed' ? '詳細' : '標準';
      if (axesEl) axesEl.textContent = `固定中の軸: ${activeAxes.join('・') || 'なし'}`;
    }
  }

  // Start Screen mini banner
  const stBanner = document.getElementById('start-style-dna-banner');
  const stSum = document.getElementById('start-style-dna-summary');
  if (stBanner) {
    stBanner.classList.toggle('hidden', !dna.enabled);
    if (dna.enabled && stSum) {
      stSum.textContent = `🎨 固定中: ${dna.name || 'カスタム'}（${activeAxes.join('・') || '軸なし'}）`;
    }
  }

  // Block lock badges
  const lockMap = { 1: isDnaLocked('style'), 2: isDnaLocked('composition'), 5: isDnaLocked('lighting') };
  Object.entries(lockMap).forEach(([n, locked]) => {
    const el = document.getElementById(`dna-lock-badge-${n}`);
    if (!el) return;
    el.classList.toggle('hidden', !locked);
    el.classList.toggle('inline-flex', locked);
  });
}

// Style DNA Event Bindings
[
  'btn-start-style-dna', 'btn-start-dna-edit',
  'btn-quickstart-style-dna', 'btn-tools-open-style-dna', 'btn-banner-dna-edit'
].forEach(id => {
  const el = document.getElementById(id);
  if (el) el.addEventListener('click', openStyleDnaModal);
});

['btn-start-dna-clear', 'btn-banner-dna-disable'].forEach(id => {
  const el = document.getElementById(id);
  if (el) el.addEventListener('click', disableStyleDna);
});

const btnDnaModalDisable = document.getElementById('btn-style-dna-disable');
if (btnDnaModalDisable) {
  btnDnaModalDisable.addEventListener('click', () => {
    disableStyleDna();
    closeModal('modal-style-dna');
  });
}

const btnDnaSample = document.getElementById('btn-style-dna-sample');
if (btnDnaSample) {
  btnDnaSample.addEventListener('click', () => {
    const inpName = document.getElementById('input-style-dna-name');
    const ta = document.getElementById('textarea-style-dna-json');
    if (inpName && !inpName.value.trim()) inpName.value = 'クール藍色×金アクセント（見本）';
    if (ta) ta.value = JSON.stringify(STYLE_DNA_SAMPLE_JSON, null, 2);
    renderStyleDnaModalPreview();
  });
}

const btnDnaClearText = document.getElementById('btn-style-dna-clear-text');
if (btnDnaClearText) {
  btnDnaClearText.addEventListener('click', () => {
    const ta = document.getElementById('textarea-style-dna-json');
    if (ta) ta.value = '';
    renderStyleDnaModalPreview();
  });
}

const inpDnaFile = document.getElementById('input-style-dna-file');
if (inpDnaFile) {
  inpDnaFile.addEventListener('change', e => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const ta = document.getElementById('textarea-style-dna-json');
      const inpName = document.getElementById('input-style-dna-name');
      if (ta) ta.value = String(reader.result || '');
      if (inpName && !inpName.value.trim()) inpName.value = file.name.replace(/\.json$/i, '');
      renderStyleDnaModalPreview();
    };
    reader.readAsText(file, 'utf-8');
    e.target.value = '';
  });
}

const taDnaJson = document.getElementById('textarea-style-dna-json');
if (taDnaJson) taDnaJson.addEventListener('input', renderStyleDnaModalPreview);

['chk-dna-lock-style', 'chk-dna-lock-color', 'chk-dna-lock-lighting', 'chk-dna-lock-composition', 'chk-dna-lock-avoid'].forEach(id => {
  const el = document.getElementById(id);
  if (el) el.addEventListener('change', renderStyleDnaModalPreview);
});
document.querySelectorAll('input[name="style_dna_density"]').forEach(r => {
  r.addEventListener('change', renderStyleDnaModalPreview);
});

const btnDnaApply = document.getElementById('btn-style-dna-apply');
if (btnDnaApply) {
  btnDnaApply.addEventListener('click', () => {
    const ta = document.getElementById('textarea-style-dna-json');
    const inpName = document.getElementById('input-style-dna-name');
    const res = parseStyleDnaJson(ta ? ta.value : '');
    if (!res.ok) {
      const errEl = document.getElementById('style-dna-error');
      if (errEl) {
        errEl.textContent = `⚠ ${res.error}`;
        errEl.classList.remove('hidden');
      }
      return;
    }
    const settings = readModalDnaSettings();
    const name = (inpName && inpName.value.trim()) || autoNameFromDna(res.parsed);
    appState.styleDna = {
      enabled: true,
      name,
      rawJson: res.cleaned,
      parsed: res.parsed,
      density: settings.density,
      locks: settings.locks
    };
    if (settings.locks.composition && res.parsed.composition_and_camera && res.parsed.composition_and_camera.aspect_ratio) {
      const mapped = mapRawAspectRatioToId(res.parsed.composition_and_camera.aspect_ratio);
      if (mapped) appState.aspectRatio = mapped;
    }
    appState.manualEdited = false;
    closeModal('modal-style-dna');
    renderAll();
    scheduleDraftSave();
    showToast(`スタイルJSON「${name}」を固定しました！`);
    if (typeof setGuideMood === 'function') setGuideMood('excited', `「${name}」の画風・色を固定したよ！あとはキャラや衣装を自由に選んでね。`);
  });
}

const btnDnaSaveLib = document.getElementById('btn-style-dna-save-lib');
if (btnDnaSaveLib) {
  btnDnaSaveLib.addEventListener('click', () => {
    const ta = document.getElementById('textarea-style-dna-json');
    const inpName = document.getElementById('input-style-dna-name');
    const res = parseStyleDnaJson(ta ? ta.value : '');
    if (!res.ok) {
      const errEl = document.getElementById('style-dna-error');
      if (errEl) {
        errEl.textContent = `⚠ ${res.error}`;
        errEl.classList.remove('hidden');
      }
      return;
    }
    const name = (inpName && inpName.value.trim()) || autoNameFromDna(res.parsed);
    const lib = loadStyleDnaLibrary();
    const now = new Date();
    const savedAt = `${now.getFullYear()}/${String(now.getMonth() + 1).padStart(2, '0')}/${String(now.getDate()).padStart(2, '0')} ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    lib.unshift({ id: `dna_${Date.now()}`, name, rawJson: res.cleaned, savedAt });
    saveStyleDnaLibrary(lib);
    renderStyleDnaLibrary();
    showToast(`「${name}」をマイスタイルに保存しました！`);
  });
}

// =====================================================================
// ver2.52: Negative Preset Packs Module
// =====================================================================
function parseNegativeTokens(text) {
  if (!text || typeof text !== 'string') return [];
  const seen = new Set();
  const out = [];
  text.split(/[,、\n]+/).forEach(raw => {
    const t = raw.trim();
    if (!t) return;
    const key = t.toLowerCase();
    if (seen.has(key)) return;
    seen.add(key);
    out.push(t);
  });
  return out;
}

function getActiveNegativePackIds(text = appState.negativeText) {
  const tokenSet = new Set(parseNegativeTokens(text).map(t => t.toLowerCase()));
  if (!tokenSet.size || !Array.isArray(NEGATIVE_PACKS)) return [];
  return NEGATIVE_PACKS
    .filter(pack => Array.isArray(pack.tokens) && pack.tokens.length > 0 && pack.tokens.every(t => tokenSet.has(t.toLowerCase())))
    .map(pack => pack.id);
}

function toggleNegativePack(packId) {
  const pack = (NEGATIVE_PACKS || []).find(p => p.id === packId);
  if (!pack) return;
  const curTokens = parseNegativeTokens(appState.negativeText);
  const curLowerSet = new Set(curTokens.map(t => t.toLowerCase()));
  const activeIds = getActiveNegativePackIds(appState.negativeText);
  const isActive = activeIds.includes(packId);

  const negTa = document.getElementById('output-negative');
  const negChk = document.getElementById('chk-include-negative');

  if (!isActive) {
    const missing = pack.tokens.filter(t => !curLowerSet.has(t.toLowerCase()));
    const nextTokens = [...missing, ...curTokens];
    appState.negativeText = nextTokens.join(', ');
    const autoEnabled = !appState.includeNegative;
    appState.includeNegative = true;
    if (negTa) negTa.value = appState.negativeText;
    if (negChk) negChk.checked = true;
    appState.manualEdited = false;
    renderPromptOutput();
    renderNegativePacksUI();
    showToast(autoEnabled
      ? `「${pack.label}」を追加し、ネガティブ出力をONにしました`
      : `「${pack.label}」を追加しました`);
    if (typeof setGuideMood === 'function') {
      setGuideMood('wink', `「${pack.label}」を除外に追加したよ！`);
    }
  } else {
    const otherPackSet = new Set();
    NEGATIVE_PACKS.forEach(p => {
      if (p.id !== packId && activeIds.includes(p.id)) {
        p.tokens.forEach(t => otherPackSet.add(t.toLowerCase()));
      }
    });
    const defTokens = parseNegativeTokens(config.defaultNegative || DEFAULT_CONFIG.defaultNegative);
    const defSet = new Set(defTokens.map(t => t.toLowerCase()));
    const hasDefaultBase = curLowerSet.has('lowres') && curLowerSet.has('worst quality');
    const removeSet = new Set(
      pack.tokens
        .map(t => t.toLowerCase())
        .filter(tl => !otherPackSet.has(tl) && !(hasDefaultBase && defSet.has(tl)))
    );
    const nextTokens = curTokens.filter(t => !removeSet.has(t.toLowerCase()));
    appState.negativeText = nextTokens.join(', ');
    if (negTa) negTa.value = appState.negativeText;
    appState.manualEdited = false;
    renderPromptOutput();
    renderNegativePacksUI();
    showToast(`「${pack.label}」を解除しました`);
  }
}

function renderNegativePacksUI() {
  const container = document.getElementById('negative-pack-chips');
  const activeIds = getActiveNegativePackIds(appState.negativeText);
  const activeSet = new Set(activeIds);

  if (container && Array.isArray(NEGATIVE_PACKS)) {
    container.innerHTML = '';
    NEGATIVE_PACKS.forEach(pack => {
      const isOn = activeSet.has(pack.id);
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-medium border transition-all cursor-pointer select-none ${
        isOn
          ? 'bg-rose-600 border-rose-600 text-white shadow-sm'
          : 'bg-white border-slate-200 text-slate-700 hover:bg-rose-50 hover:border-rose-300'
      }`;
      btn.title = `${pack.desc}\n[${pack.tokens.join(', ')}]`;
      btn.setAttribute('aria-pressed', isOn ? 'true' : 'false');
      btn.textContent = `${isOn ? '✓ ' : ''}${pack.icon} ${pack.label}`;
      btn.addEventListener('click', () => toggleNegativePack(pack.id));
      container.appendChild(btn);
    });
  }

  const countBadge = document.getElementById('neg-pack-count-badge');
  if (countBadge) {
    if (activeIds.length > 0) {
      countBadge.textContent = `パック${activeIds.length}件ON`;
      countBadge.classList.remove('hidden');
    } else {
      countBadge.classList.add('hidden');
    }
  }

  const advBadge = document.getElementById('advanced-neg-badge');
  if (advBadge) {
    if (appState.includeNegative) {
      advBadge.textContent = activeIds.length > 0 ? `除外ON・パック${activeIds.length}件` : '除外ON';
      advBadge.classList.remove('hidden');
    } else {
      advBadge.classList.add('hidden');
    }
  }

  const hintEl = document.getElementById('negative-dialect-hint');
  if (hintEl) {
    const dialect = appState.modelDialect || 'gemini_flux';
    const hintMap = {
      gemini_flux: 'Gemini / FLUX：ON時は末尾へ「Avoid: ...」を自動付与します（短く効かせたい時は「空にする」→パック選択がおすすめ）',
      gpt_image: 'ChatGPT (GPT Image)：ON時は末尾へ「Constraints: Do not add ...」を自動付与します',
      midjourney: 'Midjourney：ON時は先頭最大10語を「--no ...」として自動付与します（追加パックを優先配置）',
      sdxl_nai: 'NovelAI / SDXL：「コピー」で専用Negative欄へ貼付（チャット用コピー時は末尾へ自動添付）'
    };
    hintEl.textContent = hintMap[dialect] || hintMap.gemini_flux;
  }
}

const btnResetNegative = document.getElementById('btn-reset-negative');
if (btnResetNegative) {
  btnResetNegative.addEventListener('click', () => {
    appState.negativeText = config.defaultNegative || DEFAULT_CONFIG.defaultNegative;
    const negTa = document.getElementById('output-negative');
    if (negTa) negTa.value = appState.negativeText;
    if (appState.includeNegative) appState.manualEdited = false;
    renderPromptOutput();
    renderNegativePacksUI();
    showToast('ネガティブプロンプトを標準に戻しました');
  });
}

const btnClearNegative = document.getElementById('btn-clear-negative');
if (btnClearNegative) {
  btnClearNegative.addEventListener('click', () => {
    appState.negativeText = '';
    const negTa = document.getElementById('output-negative');
    if (negTa) negTa.value = '';
    if (appState.includeNegative) appState.manualEdited = false;
    renderPromptOutput();
    renderNegativePacksUI();
    showToast('ネガティブ欄を空にしました（必要なパックだけ選べます）');
  });
}

