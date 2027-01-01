// Pure prompt assembly, recipe summary, patch prompt, and lint evaluation (zero DOM dependencies)
import {
  isDnaAxisLocked,
  getActiveDnaAxesLabels,
  compileStyleDnaCore
} from './styleDna.js';
import { getActiveNegativePackIds } from './negativePacks.js';
import { getActiveConflictsForState } from './compatibility.js';
import { SDXL_TAG_OVERRIDES, COMPACT_TAG_OVERRIDES, toSdxlTagFallback } from './sdxlTagMap.js';
import { buildCustomSheetTagCore } from './actingDirector.js';
import { getViewerDistanceMode, getViewerDistancePromptCue } from './viewerDistance.js';
import {
  normalizeDuoState,
  getDuoLayout,
  getDuoInteraction,
  resolveDuoCharacter,
  isEmptyCharacterData,
  detectDuoColorBleedRisk,
  stripSoloNegativeTokens,
  synthesizeDuoCountTag,
  buildDuoCharacterPhraseCore,
  buildDuoCharacterSummaryCore
} from './duoScene.js';
export { COMPACT_TAG_OVERRIDES };

const COMPACT_KEEP_ALL_CATS = new Set([
  'sheetMode', 'gender', 'hairColor', 'eyeColor', 'outfitColor', 'aspectRatio'
]);
const COMPACT_KEEP_TWO_CATS = new Set([
  'style', 'outfit', 'heldItem'
]);

export function compactTagPhrase(rawTag, catKey, _dialect = 'gemini_flux') {
  const s = String(rawTag || '').trim();
  if (!s || COMPACT_KEEP_ALL_CATS.has(catKey)) return s;
  const parts = s.split(',').map(p => p.trim()).filter(Boolean);
  if (parts.length <= 1) return s;
  const maxClauses = COMPACT_KEEP_TWO_CATS.has(catKey) ? 2 : 1;
  return parts.slice(0, maxClauses).join(', ');
}

export const ATMOSPHERE_FILTERS = {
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

export const SUBTRACTION_NEG_TOKENS = [
  'intricate patterns',
  'excessive folds',
  'airbrushed skin',
  'multi-source lighting',
  'noisy background',
  'particles',
  'flare'
];

export const PIXEL_ART_NEG_TOKENS = [
  'anti-aliasing',
  'blurry edges',
  'smooth gradients',
  'vector art',
  'photorealistic'
];

export const ASPECT_RATIO_OUTPUT_MAP = {
  ar_portrait: { mj: '--ar 9:16', text: 'vertical 9:16 aspect ratio' },
  ar_square: { mj: '--ar 1:1', text: 'square 1:1 aspect ratio' },
  ar_landscape: { mj: '--ar 16:9', text: 'horizontal 16:9 aspect ratio' },
  ar_4_5: { mj: '--ar 4:5', text: 'vertical 4:5 aspect ratio' },
  ar_2_3: { mj: '--ar 2:3', text: 'portrait 2:3 aspect ratio' },
  ar_3_4: { mj: '--ar 3:4', text: 'portrait 3:4 aspect ratio' },
  ar_21_9: { mj: '--ar 21:9', text: 'ultrawide 21:9 cinematic aspect ratio' }
};

export function findLabelFromConfig(config, catKey, id) {
  const cat = config && config.categories && config.categories[catKey];
  if (!cat || !id) return '';
  const found = (cat.items || []).find(i => i.id === id);
  return found ? found.label : '';
}

export function findRawTagFromConfig(config, catKey, id, modelDialect = 'gemini_flux') {
  const cat = config && config.categories && config.categories[catKey];
  if (!cat || !id) return '';
  const item = (cat.items || []).find(i => i.id === id);
  if (!item) return '';
  if (modelDialect === 'sdxl_nai') {
    return item.tagSdxl || SDXL_TAG_OVERRIDES[item.id] || toSdxlTagFallback(item.tag);
  }
  return item.tag;
}

export function applyWeightFormat(rawTag, weight, dialect) {
  if (!rawTag || !weight || weight === 1) return rawTag;
  if (dialect === 'sdxl_nai') {
    return `(${rawTag}:${weight})`;
  }
  if (weight >= 1.3) return `strongly emphasized ${rawTag}`;
  if (weight > 1.0) return `prominently featuring ${rawTag}`;
  return `subtle hint of ${rawTag}`;
}

export function findTagFromConfig(config, state, catKey, id) {
  const dialect = (state && state.modelDialect) || 'gemini_flux';
  let raw = findRawTagFromConfig(config, catKey, id, dialect);
  if (!raw) return '';
  if (state && state.promptDensity === 'compact') {
    if (dialect !== 'sdxl_nai' && COMPACT_TAG_OVERRIDES[id]) {
      raw = COMPACT_TAG_OVERRIDES[id];
    } else {
      raw = compactTagPhrase(raw, catKey, dialect);
    }
  }
  const w = (state && state.tagWeights && state.tagWeights[`${catKey}:${id}`]) || 1;
  return applyWeightFormat(raw, w, dialect);
}

export function buildJapaneseRecipeCore(state, config) {
  const ex = state.extractSteps || { 1: true, 2: true, 3: true };
  const isOnlyStep1 = ex[1] && !ex[2] && !ex[3];
  const groups = [];
  const labelsOf = (catKey, val) => (Array.isArray(val) ? val : [val]).map(id => findLabelFromConfig(config, catKey, id)).filter(Boolean);

  if (state.duo && state.duo.enabled) {
    const duo = normalizeDuoState(state.duo);
    const layout = getDuoLayout(duo.layout);
    const inter = getDuoInteraction(duo.interaction);
    const charA = resolveDuoCharacter(state, 'A');
    const charB = resolveDuoCharacter(state, 'B');
    groups.push(`【2人シーン】${layout.label}${inter ? `・${inter.label}` : ''}`);
    const sLabels = [
      ...labelsOf('style', state.style),
      ...labelsOf('linework', state.linework),
      ...labelsOf('shadingBoundary', state.shadingBoundary),
      ...labelsOf('proportion', state.proportion)
    ];
    if (sLabels.length) groups.push(`【画風】${sLabels.join('・')}`);
    groups.push(`【キャラA】${buildDuoCharacterSummaryCore(charA.data, config)}`);
    groups.push(`【キャラB】${buildDuoCharacterSummaryCore(charB.data, config)}`);
    const bgLabels = state.whiteBg
      ? ['白背景']
      : [
          ...labelsOf('background', state.background),
          ...labelsOf('lighting', state.lighting),
          ...labelsOf('effect', state.effect)
        ];
    if (bgLabels.length) groups.push(`【背景・光】${bgLabels.join('・')}`);
    if (state.aspectRatio) {
      const arLbl = findLabelFromConfig(config, 'aspectRatio', state.aspectRatio);
      if (arLbl) groups.push(`【比率】${arLbl}`);
    }
    return groups.join(' ／ ');
  }

  if (state.styleDna && state.styleDna.enabled && state.styleDna.parsed) {
    const activeAxesLabels = getActiveDnaAxesLabels(state.styleDna);
    groups.push(`【スタイルJSON固定】${state.styleDna.name || 'カスタム'}（${activeAxesLabels.join('・') || '軸なし'}）`);
  }

  if (ex[1]) {
    const sLabels = [
      ...labelsOf('style', state.style),
      ...labelsOf('linework', state.linework),
      ...labelsOf('shadingBoundary', state.shadingBoundary),
      ...labelsOf('proportion', state.proportion)
    ];
    if (isOnlyStep1 && state.sheetMode) {
      const hasCustomSheet = Boolean(buildCustomSheetTagCore(state.sheetMode, state.customSheetExpressions, config));
      if (hasCustomSheet) {
        const exprIdSet = new Set(((config && config.categories && config.categories.expression && config.categories.expression.items) || []).map(i => i.id));
        const validCount = [...new Set(state.customSheetExpressions || [])].filter(id => exprIdSet.has(id)).length;
        sLabels.unshift(`表情シート(カスタム${validCount}種)`);
      } else {
        sLabels.unshift(findLabelFromConfig(config, 'sheetMode', state.sheetMode));
      }
    }
    if (sLabels.length) groups.push(`【画風】${sLabels.join('・')}`);

    const cLabels = [
      ...labelsOf('gender', state.gender),
      ...labelsOf('hairColor', state.hairColor),
      ...labelsOf('hairLength', state.hairLength),
      ...labelsOf('hairBangs', state.hairBangs),
      ...labelsOf('hairArrange', state.hairArrange),
      ...labelsOf('eyeColor', state.eyeColor),
      ...labelsOf('ageGroup', state.ageGroup),
      ...labelsOf('bodyType', state.bodyType),
      ...labelsOf('facialHair', state.facialHair),
      ...labelsOf('charTraits', state.charTraits),
      ...labelsOf('eyePupil', state.eyePupil),
      ...labelsOf('eyebrowShape', state.eyebrowShape),
      ...labelsOf('mouthMakeup', state.mouthMakeup)
    ];
    if (cLabels.length) groups.push(`【キャラ】${cLabels.join('・')}`);
  }
  if (ex[2]) {
    const vdMode = getViewerDistanceMode(state.viewerDistance);
    const aLabels = [
      ...(vdMode ? [`距離感:${vdMode.shortLabel}`] : []),
      ...labelsOf('composition', state.composition),
      ...labelsOf('expression', state.expression),
      ...labelsOf('mangaMarks', state.mangaMarks),
      ...labelsOf('pose', state.pose),
      ...labelsOf('outfit', state.outfit),
      ...labelsOf('outfitParts', state.outfitParts),
      ...labelsOf('outfitBottom', state.outfitBottom),
      ...labelsOf('outfitGear', state.outfitGear),
      ...labelsOf('outfitMaterial', state.outfitMaterial),
      ...labelsOf('heldItem', state.heldItem),
      ...labelsOf('colorPalette', state.colorPalette)
    ];
    if (aLabels.length) groups.push(`【演技・衣装】${aLabels.join('・')}`);
  } else if (isOnlyStep1) {
    let st1Outfit = 'シンプル固定服';
    if (state.step1OutfitMode === 'selected') {
      const outfitLbl = state.outfit ? findLabelFromConfig(config, 'outfit', state.outfit) : '';
      const colorLbl = state.outfitColor ? findLabelFromConfig(config, 'outfitColor', state.outfitColor) : '';
      const hasCustomParts =
        (Array.isArray(state.outfitParts) && state.outfitParts.length > 0) ||
        (Array.isArray(state.outfitBottom) && state.outfitBottom.length > 0) ||
        (Array.isArray(state.outfitGear) && state.outfitGear.length > 0) ||
        (Array.isArray(state.outfitMaterial) && state.outfitMaterial.length > 0);
      if (outfitLbl && colorLbl) st1Outfit = `${colorLbl}の${outfitLbl}`;
      else if (outfitLbl) st1Outfit = outfitLbl;
      else if (colorLbl) st1Outfit = `${colorLbl}の服`;
      else if (hasCustomParts) st1Outfit = 'カスタム衣装パーツ';
    }
    groups.push(`【基本衣装】${st1Outfit}`);
  }
  if (ex[3]) {
    const bgLabels = state.whiteBg
      ? ['白背景']
      : [
          ...labelsOf('background', state.background),
          ...labelsOf('lighting', state.lighting),
          ...labelsOf('effect', state.effect),
          ...(state.atmosphereFilter && ATMOSPHERE_FILTERS[state.atmosphereFilter]
            ? [ATMOSPHERE_FILTERS[state.atmosphereFilter].label.replace(/^[^\wぁ-んァ-ヶ一-龥]+\s*/, '')]
            : [])
        ];
    if (bgLabels.length) groups.push(`【背景・光】${bgLabels.join('・')}`);
  } else if (isOnlyStep1) {
    groups.push('【背景】白背景');
  }
  if (state.aspectRatio) {
    const arLbl = findLabelFromConfig(config, 'aspectRatio', state.aspectRatio);
    if (arLbl) groups.push(`【比率】${arLbl}`);
  }
  if (state.customPrefix && state.customPrefix.trim()) groups.push(`【先頭追記】${state.customPrefix.trim()}`);
  if (state.customSuffix && state.customSuffix.trim()) groups.push(`【末尾追記】${state.customSuffix.trim()}`);
  return groups.join(' ／ ') || '項目を選択するとここに日本語の要約が表示されます';
}

export function getStep1PartsCore(state, config) {
  const dialect = state.modelDialect || 'gemini_flux';
  const isCompact = state.promptDensity === 'compact';
  const useQualityTags = (dialect === 'sdxl_nai');
  const ex = state.extractSteps || { 1: true, 2: true, 3: true };
  const isOnlyStep1 = ex[1] && !ex[2] && !ex[3];
  const tag = (catKey, id) => findTagFromConfig(config, state, catKey, id);

  const b1Parts = [];
  if (isOnlyStep1 && state.sheetMode) {
    const customSheetTag = buildCustomSheetTagCore(state.sheetMode, state.customSheetExpressions, config, dialect);
    b1Parts.push(customSheetTag || tag('sheetMode', state.sheetMode));
  }
  if (state.deliverable && !isOnlyStep1) {
    if (!(ex[3] && state.deliverable === 'dv1')) {
      b1Parts.push(tag('deliverable', state.deliverable));
    }
  }
  if (state.extendedMode && state.emitNsfwTag && !['ag1', 'ag2'].includes(state.ageGroup)) {
    b1Parts.push('nsfw');
  }
  if (useQualityTags && state.baseQuality && config.baseQuality) {
    b1Parts.push(config.baseQuality);
  }
  const dnaCompiled = compileStyleDnaCore(state.styleDna, dialect, { whiteBg: Boolean(state.whiteBg) });
  const dnaStyleLocked = Boolean(dnaCompiled && isDnaAxisLocked(state.styleDna, 'style'));
  const dnaColorLocked = Boolean(dnaCompiled && isDnaAxisLocked(state.styleDna, 'color'));
  if (dnaStyleLocked && dnaCompiled.styleText) {
    b1Parts.push(dnaCompiled.styleText);
  } else {
    const rawStyleTag = state.style ? findRawTagFromConfig(config, 'style', state.style, dialect) : '';
    if (state.style) b1Parts.push(tag('style', state.style));
    const skipLinework = isCompact && rawStyleTag && /\b(lineart|line art|ink lines?|outlines?|clean lines?|pencil-and-ink)\b/i.test(rawStyleTag);
    if (state.linework && !skipLinework) b1Parts.push(tag('linework', state.linework));
    const skipShading = isCompact && rawStyleTag && /\b(cel[- ]shad|two-tone cel|watercolor|impasto|thick paint|soft shad|painterly)/i.test(rawStyleTag);
    if (state.shadingBoundary && !skipShading) b1Parts.push(tag('shadingBoundary', state.shadingBoundary));
    (state.finishing || []).forEach(id => {
      const t = tag('finishing', id);
      if (t) b1Parts.push(t);
    });
  }
  if (state.proportion) b1Parts.push(tag('proportion', state.proportion));
  if (state.styleExtra && state.styleExtra.trim()) b1Parts.push(state.styleExtra.trim());
  if (dnaColorLocked && dnaCompiled.colorText) {
    b1Parts.push(dnaCompiled.colorText);
  }

  const b3Parts = [];
  if (state.gender) {
    const rawGenderTag = tag('gender', state.gender);
    if (rawGenderTag) {
      const cleanedGender = rawGenderTag.replace(/,\s*solo\b/gi, '').replace(/\bsolo\b,?\s*/gi, '').trim();
      if (cleanedGender) b3Parts.push(cleanedGender);
      if (!(state.duo && state.duo.enabled)) b3Parts.push('solo');
    }
  }
  if (state.hairColor) b3Parts.push(tag('hairColor', state.hairColor));
  if (state.hairColorPattern) b3Parts.push(tag('hairColorPattern', state.hairColorPattern));
  if (state.hairSheen) b3Parts.push(tag('hairSheen', state.hairSheen));
  if (state.hairSide) {
    const hsTag = tag('hairSide', state.hairSide);
    if (hsTag) b3Parts.push(`asymmetrical hair accent on ${hsTag}`);
  }
  if (state.hairLength) b3Parts.push(tag('hairLength', state.hairLength));
  (state.hairTexture || []).forEach(id => { const t = tag('hairTexture', id); if (t) b3Parts.push(t); });
  if (state.hairBangs) b3Parts.push(tag('hairBangs', state.hairBangs));
  (state.hairArrange || []).forEach(id => { const t = tag('hairArrange', id); if (t) b3Parts.push(t); });
  (state.hairAnime || []).forEach(id => { const t = tag('hairAnime', id); if (t) b3Parts.push(t); });
  (state.eyes || []).forEach(id => { const t = tag('eyes', id); if (t) b3Parts.push(t); });
  (state.eyePupil || []).forEach(id => { const t = tag('eyePupil', id); if (t) b3Parts.push(t); });
  (state.eyeColor || []).forEach(id => { const t = tag('eyeColor', id); if (t) b3Parts.push(t); });
  if (state.eyelashShape) b3Parts.push(tag('eyelashShape', state.eyelashShape));
  if (state.eyelashColor) b3Parts.push(tag('eyelashColor', state.eyelashColor));
  if (state.eyebrowShape) b3Parts.push(tag('eyebrowShape', state.eyebrowShape));
  (state.mouthMakeup || []).forEach(id => { const t = tag('mouthMakeup', id); if (t) b3Parts.push(t); });
  if (state.ageGroup) b3Parts.push(tag('ageGroup', state.ageGroup));
  if (state.bodyType) b3Parts.push(tag('bodyType', state.bodyType));
  if (state.skinTone) b3Parts.push(tag('skinTone', state.skinTone));
  if (state.skinTexture) b3Parts.push(tag('skinTexture', state.skinTexture));
  if (state.skinBlush) b3Parts.push(tag('skinBlush', state.skinBlush));
  (state.bodyParts || []).forEach(id => { const t = tag('bodyParts', id); if (t) b3Parts.push(t); });
  if (state.bodySide) {
    const bsTag = tag('bodySide', state.bodySide);
    if (bsTag) b3Parts.push(`asymmetric body mark ${bsTag}`);
  }
  if (state.facialHair) b3Parts.push(tag('facialHair', state.facialHair));
  (state.charTraits || []).forEach(id => { const t = tag('charTraits', id); if (t) b3Parts.push(t); });
  if (state.charExtra && state.charExtra.trim()) b3Parts.push(state.charExtra.trim());

  return { b1Parts, b3Parts };
}

export function getOutfitPartsArrayCore(state, config) {
  const dialect = (state && state.modelDialect) || 'gemini_flux';
  const isSdxl = dialect === 'sdxl_nai';
  const tag = (catKey, id) => findTagFromConfig(config, state, catKey, id);
  const parts = [];
  const oColor = state.outfitColor ? tag('outfitColor', state.outfitColor) : '';
  const oMain = state.outfit ? tag('outfit', state.outfit) : '';
  if (oColor && oMain) {
    const wearMatch = oMain.match(/^wearing\s+(.+)$/i);
    if (wearMatch) {
      parts.push(isSdxl ? `${oColor} ${wearMatch[1]}` : `wearing ${oColor} ${wearMatch[1]}`);
    } else {
      parts.push(`${oColor} ${oMain}`);
    }
  } else {
    if (oMain) parts.push(isSdxl ? oMain.replace(/^wearing\s+/i, '') : oMain);
    if (oColor) parts.push(`${oColor} ${isSdxl ? 'clothes' : 'attire'}`);
  }
  if (state.outfitColorPattern) parts.push(tag('outfitColorPattern', state.outfitColorPattern));
  (state.outfitParts || []).forEach(id => { const t = tag('outfitParts', id); if (t) parts.push(t); });
  (state.outfitBottom || []).forEach(id => { const t = tag('outfitBottom', id); if (t) parts.push(t); });
  (state.outfitGear || []).forEach(id => { const t = tag('outfitGear', id); if (t) parts.push(t); });
  (state.outfitMaterial || []).forEach(id => { const t = tag('outfitMaterial', id); if (t) parts.push(t); });
  return parts.filter(Boolean);
}

export function getEffectiveNegativeTextCore(state) {
  const rawBase = (state.negativeText || '').trim();
  const base = (state.duo && state.duo.enabled) ? stripSoloNegativeTokens(rawBase) : rawBase;
  const extraList = [];
  if (state.subtractionMode) extraList.push(...SUBTRACTION_NEG_TOKENS);
  if (state.style === 'st20' || state.style === 'st21') extraList.push(...PIXEL_ART_NEG_TOKENS);
  if (isDnaAxisLocked(state.styleDna, 'avoid')) {
    const dnaNeg = compileStyleDnaCore(state.styleDna, state.modelDialect || 'gemini_flux', { whiteBg: Boolean(state.whiteBg) });
    if (dnaNeg && dnaNeg.avoidTokens && dnaNeg.avoidTokens.length) {
      extraList.push(...dnaNeg.avoidTokens);
    }
  }
  if (!extraList.length) return base;
  const existing = new Set(base.split(',').map(s => s.trim().toLowerCase()).filter(Boolean));
  const extras = extraList.filter(t => !existing.has(t.toLowerCase()));
  if (!extras.length) return base;
  return base ? `${base}, ${extras.join(', ')}` : extras.join(', ');
}

export function buildPromptBlocksCore(state, config) {
  const dialect = state.modelDialect || 'gemini_flux';
  const isSdxl = dialect === 'sdxl_nai';
  const isCompact = state.promptDensity === 'compact';
  const ex = state.extractSteps || { 1: true, 2: true, 3: true };
  const isOnlyStep1 = ex[1] && !ex[2] && !ex[3];
  const tag = (catKey, id) => findTagFromConfig(config, state, catKey, id);
  const { b1Parts, b3Parts } = getStep1PartsCore(state, config);

  const dnaCompiled = compileStyleDnaCore(state.styleDna, dialect, { whiteBg: Boolean(state.whiteBg) });
  const dnaCompLocked = Boolean(dnaCompiled && isDnaAxisLocked(state.styleDna, 'composition'));
  const dnaColorLocked = Boolean(dnaCompiled && isDnaAxisLocked(state.styleDna, 'color'));
  const dnaLightLocked = Boolean(dnaCompiled && isDnaAxisLocked(state.styleDna, 'lighting'));
  const dnaAvoidLocked = Boolean(dnaCompiled && isDnaAxisLocked(state.styleDna, 'avoid') && dnaCompiled.avoidTokens && dnaCompiled.avoidTokens.length);

  // Block 2: Composition & Lens
  const b2Parts = [];
  if (dnaCompLocked && dnaCompiled.compText) {
    b2Parts.push(dnaCompiled.compText);
  } else {
    const vdCue = state.viewerDistance ? getViewerDistancePromptCue(state.viewerDistance, dialect, isCompact) : '';
    if (vdCue) b2Parts.push(vdCue);
    (state.composition || []).forEach(id => {
      const t = tag('composition', id);
      if (t) b2Parts.push(t);
    });
    if (state.lens) b2Parts.push(tag('lens', state.lens));
    if (state.negativeSpace) {
      const nsTag = tag('negativeSpace', state.negativeSpace);
      if (nsTag) b2Parts.push(nsTag);
    }
  }
  if (state.compExtra && state.compExtra.trim()) b2Parts.push(state.compExtra.trim());

  // Block 4: Pose, Expression, Outfit
  const b4Parts = [];
  if (state.expression) b4Parts.push(tag('expression', state.expression));
  (state.mangaMarks || []).forEach(id => { const t = tag('mangaMarks', id); if (t) b4Parts.push(t); });
  (state.pose || []).forEach(id => {
    const t = tag('pose', id);
    if (t) b4Parts.push(t);
  });
  b4Parts.push(...getOutfitPartsArrayCore(state, config));
  if (state.gaze) b4Parts.push(tag('gaze', state.gaze));
  (state.motionCue || []).forEach(id => {
    const t = tag('motionCue', id);
    if (t) b4Parts.push(t);
  });
  (state.heldItem || []).forEach(id => { const t = tag('heldItem', id); if (t) b4Parts.push(t); });
  if (!dnaColorLocked && state.colorPalette) b4Parts.push(tag('colorPalette', state.colorPalette));
  if (state.autoEnrich) {
    if ((state.heldItem || []).some(id => ['hi1', 'hi2', 'hi3', 'hi5', 'hi8'].includes(id)) && !(state.pose || []).some(p => ['ps6', 'ps7'].includes(p))) {
      b4Parts.push(isSdxl ? 'holding handle' : (isCompact ? 'natural grip on handle' : 'natural grip with fingers wrapped around the handle'));
    }
    if ((state.pose || []).includes('ps6') || (state.pose || []).includes('ps7')) {
      b4Parts.push(isSdxl ? 'two-handed grip' : (isCompact ? 'firm two-handed grip' : 'both hands gripping the hilt firmly with realistic weight'));
    } else if ((state.pose || []).includes('ps12')) {
      b4Parts.push(isSdxl ? 'holding open book' : (isCompact ? 'hands holding pages' : 'hands naturally holding open the pages'));
    }
  }
  if (state.candidGaze) {
    b4Parts.push(isSdxl
      ? 'looking away, candid'
      : (isCompact
          ? 'gaze averted, candid unposed moment'
          : 'gaze averted away from camera, absorbed in action, candid unposed moment'));
  }
  if (state.actionExtra && state.actionExtra.trim()) b4Parts.push(state.actionExtra.trim());

  // Block 5: Background, Lighting, Texture, HEX, Effects
  const b5Parts = [];
  const whiteBgTag = isSdxl
    ? 'simple white background, studio lighting, flat background, clear silhouette'
    : (isCompact
        ? 'pure white studio backdrop, even lighting, clear silhouette'
        : 'clean seamless pure white studio backdrop, even studio lighting, clear silhouette');

  if (state.whiteBg) {
    b5Parts.push(whiteBgTag);
  } else {
    if (state.background) {
      const bgTag = tag('background', state.background);
      if (bgTag) {
        const useLeadIn = dialect !== 'sdxl_nai' && dialect !== 'midjourney';
        b5Parts.push(useLeadIn ? `against a backdrop of ${bgTag}` : bgTag);
      }
    }
    if (dnaLightLocked && dnaCompiled.lightingText) {
      b5Parts.push(dnaCompiled.lightingText);
    } else {
      (state.lighting || []).forEach(id => {
        const t = tag('lighting', id);
        if (t) b5Parts.push(t);
      });
    }
  }
  if (!dnaLightLocked) {
    (state.texture || []).forEach(id => {
      const t = tag('texture', id);
      if (t) b5Parts.push(t);
    });
  }
  if (!dnaColorLocked) {
    if (state.hexMainEnabled && state.hexMainTarget && state.hexMainTarget.trim()) {
      b5Parts.push(`${state.hexMainTarget.trim()} in ${String(state.hexMainColor || '').toUpperCase()}`);
    }
    if (state.hexAccentEnabled && state.hexAccentTarget && state.hexAccentTarget.trim()) {
      b5Parts.push(`${state.hexAccentTarget.trim()} in ${String(state.hexAccentColor || '').toUpperCase()}`);
    }
  } else if (!ex[1] && ex[3] && dnaCompiled.colorText) {
    b5Parts.push(dnaCompiled.colorText);
  }
  (state.effect || []).forEach(id => {
    if (state.subtractionMode && (id === 'ef1' || id === 'ef2')) return;
    const t = tag('effect', id);
    if (t) b5Parts.push(t);
  });
  if (state.subtractionMode) {
    b5Parts.push(isSdxl
      ? 'clean surfaces, simple background'
      : (isCompact
          ? 'smooth fabric, calm simple background'
          : 'minimalist smooth fabric, seamless clean surfaces, featureless calm background'));
  }
  if (!state.whiteBg && state.foreground) {
    b5Parts.push(tag('foreground', state.foreground));
  }
  if (state.autoEnrich && !state.whiteBg && state.background && !isSdxl) {
    if (!isCompact && (state.lighting || []).length > 0) {
      b5Parts.push('light interacting naturally across the character hair, clothes, and surrounding surfaces');
    }
    const celStyles = new Set(['st1', 'st2', 'st6', 'st11', 'st12', 'st15', 'st18', 'st19']);
    if (!isCompact && celStyles.has(state.style)) {
      b5Parts.push('cel-shaded crisp character sharply layered over a soft matte painted environment');
    }
  }
  if (!dnaLightLocked && !state.whiteBg && state.atmosphereFilter && ATMOSPHERE_FILTERS[state.atmosphereFilter]) {
    const af = ATMOSPHERE_FILTERS[state.atmosphereFilter];
    b5Parts.push(isSdxl ? af.sdxl : af.natural);
  }
  if (state.bgExtra && state.bgExtra.trim()) b5Parts.push(state.bgExtra.trim());

  const isDuo = Boolean(state.duo && state.duo.enabled);
  const resultBlocks = [];
  if (state.customPrefix && state.customPrefix.trim()) {
    resultBlocks.push({ role: 'prefix', label: '先頭追記', text: state.customPrefix.trim(), color: 'bg-indigo-100 text-indigo-800 border-indigo-200' });
  }
  if (isDuo) {
    const duo = normalizeDuoState(state.duo);
    const layout = getDuoLayout(duo.layout);
    const interaction = getDuoInteraction(duo.interaction);
    const charA = resolveDuoCharacter(state, 'A');
    const charB = resolveDuoCharacter(state, 'B');

    // Shared style block (omit single-character sheetMode)
    const duoStyleParts = [];
    if (state.deliverable) duoStyleParts.push(tag('deliverable', state.deliverable));
    if (state.extendedMode && state.emitNsfwTag && !['ag1', 'ag2'].includes(charA.data.ageGroup) && !['ag1', 'ag2'].includes(charB.data.ageGroup)) {
      duoStyleParts.push('nsfw');
    }
    if (dialect === 'sdxl_nai' && state.baseQuality && config.baseQuality) {
      duoStyleParts.push(config.baseQuality);
    }
    if (isDnaAxisLocked(state.styleDna, 'style') && dnaCompiled && dnaCompiled.styleText) {
      duoStyleParts.push(dnaCompiled.styleText);
    } else {
      const rawStyleTag = state.style ? findRawTagFromConfig(config, 'style', state.style, dialect) : '';
      if (state.style) duoStyleParts.push(tag('style', state.style));
      const skipLinework = isCompact && rawStyleTag && /\b(lineart|line art|ink lines?|outlines?|clean lines?|pencil-and-ink)\b/i.test(rawStyleTag);
      if (state.linework && !skipLinework) duoStyleParts.push(tag('linework', state.linework));
      const skipShading = isCompact && rawStyleTag && /\b(cel[- ]shad|two-tone cel|watercolor|impasto|thick paint|soft shad|painterly)/i.test(rawStyleTag);
      if (state.shadingBoundary && !skipShading) duoStyleParts.push(tag('shadingBoundary', state.shadingBoundary));
      (state.finishing || []).forEach(id => { const t = tag('finishing', id); if (t) duoStyleParts.push(t); });
    }
    if (state.proportion) duoStyleParts.push(tag('proportion', state.proportion));
    if (state.styleExtra && state.styleExtra.trim()) duoStyleParts.push(state.styleExtra.trim());
    if (dnaColorLocked && dnaCompiled.colorText) duoStyleParts.push(dnaCompiled.colorText);
    if (duoStyleParts.filter(Boolean).length) {
      resultBlocks.push({ role: 'style', label: '① 品質・塗り', text: duoStyleParts.filter(Boolean).join(', '), color: 'bg-violet-100 text-violet-800 border-violet-200' });
    }

    if (b2Parts.filter(Boolean).length) {
      resultBlocks.push({ role: 'composition', label: '② 構図', text: b2Parts.filter(Boolean).join(', '), color: 'bg-blue-100 text-blue-800 border-blue-200' });
    }

    const countTag = synthesizeDuoCountTag(charA.data, charB.data, dialect, isCompact);
    const layoutText = isSdxl ? layout.sdxl : (isCompact ? layout.compact : layout.detailed);
    const interText = interaction ? (isSdxl ? interaction.sdxl : (isCompact ? interaction.compact : interaction.detailed)) : '';
    const duoRelParts = [countTag, layoutText, interText].filter(Boolean);
    resultBlocks.push({ role: 'subject', label: '③ 2人構成・関係', text: duoRelParts.join(', '), color: 'bg-amber-100 text-amber-800 border-amber-200' });

    const phraseA = buildDuoCharacterPhraseCore(charA.data, config, { dialect, isCompact, poseNote: charA.poseNote });
    const phraseB = buildDuoCharacterPhraseCore(charB.data, config, { dialect, isCompact, poseNote: charB.poseNote });
    const textA = isSdxl ? phraseA : `${layout.anchorA}: ${phraseA}`;
    const textB = isSdxl ? phraseB : `${layout.anchorB}: ${phraseB}`;
    resultBlocks.push({
      role: 'char_a',
      label: '👤 キャラA（左）',
      gptHeading: layout.gptHeadingA,
      text: textA,
      color: 'bg-indigo-100 text-indigo-800 border-indigo-200'
    });
    resultBlocks.push({
      role: 'char_b',
      label: '👤 キャラB（右）',
      gptHeading: layout.gptHeadingB,
      text: textB,
      color: 'bg-rose-100 text-rose-800 border-rose-200'
    });

    if (duo.antiBleed !== false && !isSdxl) {
      resultBlocks.push({
        role: 'duo_guard',
        label: '🛡 混ざり防止',
        text: isCompact
          ? 'keep both characters distinct in hair, eyes, and outfits'
          : 'keep both characters clearly distinct with separate hair colors, eye colors, faces, and outfits',
        color: 'bg-teal-100 text-teal-800 border-teal-200'
      });
    }

    if (state.whiteBg) {
      resultBlocks.push({ role: 'scene', label: '白背景', text: whiteBgTag, color: 'bg-slate-100 text-slate-700 border-slate-300' });
    } else if (b5Parts.filter(Boolean).length) {
      resultBlocks.push({ role: 'scene', label: '⑤ 背景・光', text: b5Parts.filter(Boolean).join(', '), color: 'bg-emerald-100 text-emerald-800 border-emerald-200' });
    }
  } else {
  if (ex[1]) {
    resultBlocks.push({ role: 'style', label: '① 品質・塗り', text: b1Parts.filter(Boolean).join(', '), color: 'bg-violet-100 text-violet-800 border-violet-200' });
  }
  if (ex[2]) {
    resultBlocks.push({ role: 'composition', label: '② 構図', text: b2Parts.filter(Boolean).join(', '), color: 'bg-blue-100 text-blue-800 border-blue-200' });
  }
  if (ex[1]) {
    resultBlocks.push({ role: 'subject', label: '③ キャラ固定', text: b3Parts.filter(Boolean).join(', '), color: 'bg-amber-100 text-amber-800 border-amber-200' });
  }
  if (ex[2]) {
    resultBlocks.push({ role: 'action', label: '④ 演技・衣装', text: b4Parts.filter(Boolean).join(', '), color: 'bg-rose-100 text-rose-800 border-rose-200' });
  }

  if (isOnlyStep1) {
    const sm4CustomActive = state.sheetMode === 'sm4' && Boolean(buildCustomSheetTagCore('sm4', state.customSheetExpressions, config));
    const sm4PanelCount = sm4CustomActive
      ? (() => {
          const exprIdSet = new Set(((config && config.categories && config.categories.expression && config.categories.expression.items) || []).map(i => i.id));
          const n = [...new Set(state.customSheetExpressions || [])].filter(id => exprIdSet.has(id)).length;
          return (n >= 2 && n <= 6) ? n : 6;
        })()
      : 6;
    const defaultStep1Pose = (state.sheetMode === 'sm4')
      ? `head-and-shoulders framing only, consistent face and hair across all ${sm4PanelCount} panels`
      : (state.sheetMode === 'sm7')
        ? 'centered head-and-shoulders framing only, bold clear face facing camera'
        : (state.sheetMode === 'sm6')
          ? 'aligned on a single horizontal baseline, consistent proportions across all 4 frames'
          : (state.sheetMode === 'sm5')
            ? 'neutral standing pose, clean outer silhouette, no cast shadow'
            : (state.sheetMode === 'sm3')
              ? 'standing straight on the left'
              : 'gentle neutral expression, standing straight';
    const defaultStep1Outfit = (state.sheetMode === 'sm4' || state.sheetMode === 'sm7')
      ? 'wearing a white shirt, a simple navy blue jacket collar'
      : 'wearing a white shirt, a simple navy blue jacket, gray pants, minimalist sneakers';
    const customOutfitArr = (state.step1OutfitMode === 'selected') ? getOutfitPartsArrayCore(state, config) : [];
    const customOutfitTag = customOutfitArr.join(', ');
    const step1OutfitText = customOutfitTag || defaultStep1Outfit;
    resultBlocks.push({
      role: 'step1',
      label: customOutfitTag ? '① 基本衣装・姿勢' : '① 標準衣装・姿勢',
      text: `${defaultStep1Pose}, ${step1OutfitText}`,
      color: 'bg-slate-100 text-slate-700 border-slate-300'
    });
    resultBlocks.push({
      role: 'step1',
      label: '① 白背景',
      text: whiteBgTag,
      color: 'bg-slate-100 text-slate-700 border-slate-300'
    });
  } else if (ex[3]) {
    resultBlocks.push({ role: 'scene', label: '⑤ 背景・光', text: b5Parts.filter(Boolean).join(', '), color: 'bg-emerald-100 text-emerald-800 border-emerald-200' });
  } else if (ex[1] && ex[2] && state.whiteBg) {
    resultBlocks.push({ role: 'scene', label: '白背景', text: whiteBgTag, color: 'bg-slate-100 text-slate-700 border-slate-300' });
  }
  }

  const negClean = getEffectiveNegativeTextCore(state);
  if ((state.includeNegative || dnaAvoidLocked) && negClean) {
    if (dialect === 'midjourney') {
      const hasPacks = getActiveNegativePackIds(state.negativeText || '').length > 0;
      const limit = (dnaAvoidLocked || hasPacks) ? 10 : 5;
      const mjNeg = negClean.split(',').map(s => s.trim()).filter(Boolean).slice(0, limit).join(', ');
      if (mjNeg) {
        resultBlocks.push({ role: 'negative', label: '抑制(--no)', text: `--no ${mjNeg}`, color: 'bg-slate-200 text-slate-700 border-slate-300' });
      }
    } else if (dialect === 'gpt_image') {
      resultBlocks.push({ role: 'negative', label: '制約(GPT)', text: `Constraints: Do not add ${negClean}.`, color: 'bg-slate-200 text-slate-700 border-slate-300' });
    } else if (dialect === 'gemini_flux') {
      if (state.includeNegative) {
        resultBlocks.push({
          role: 'negative',
          label: dnaAvoidLocked ? '除外・DNA(NG)' : '除外(Avoid)',
          text: `Avoid: ${negClean}.`,
          color: dnaAvoidLocked ? 'bg-violet-100 text-violet-900 border-violet-200' : 'bg-slate-200 text-slate-700 border-slate-300'
        });
      } else if (dnaAvoidLocked) {
        resultBlocks.push({
          role: 'negative',
          label: 'スタイルDNA(NG)',
          text: `Avoid: ${dnaCompiled.avoidTokens.join(', ')}.`,
          color: 'bg-violet-100 text-violet-900 border-violet-200'
        });
      }
    }
  }

  if (state.emitAspectRatio !== false && !isSdxl) {
    if (dnaCompLocked && dnaCompiled.aspectRatioRaw) {
      resultBlocks.push({
        role: 'aspect',
        label: dialect === 'midjourney' ? '比率(--ar)' : '比率(JSON)',
        text: dialect === 'midjourney' ? `--ar ${dnaCompiled.aspectRatioRaw}` : `${dnaCompiled.aspectRatioRaw} aspect ratio`,
        color: 'bg-violet-100 text-violet-800 border-violet-200'
      });
    } else if (state.aspectRatio) {
      const arInfo = ASPECT_RATIO_OUTPUT_MAP[state.aspectRatio];
      if (arInfo) {
        resultBlocks.push({
          role: 'aspect',
          label: dialect === 'midjourney' ? '比率(--ar)' : '比率',
          text: dialect === 'midjourney' ? arInfo.mj : arInfo.text,
          color: 'bg-sky-100 text-sky-800 border-sky-200'
        });
      }
    }
  }
  if (state.customSuffix && state.customSuffix.trim()) {
    resultBlocks.push({ role: 'suffix', label: '末尾追記', text: state.customSuffix.trim(), color: 'bg-indigo-100 text-indigo-800 border-indigo-200' });
  }
  return resultBlocks.filter(b => b.text);
}

const GPT_ROLE_LABELS = {
  style: 'Style',
  subject: 'Subject',
  composition: 'Composition',
  action: 'Pose & Outfit',
  char_a: 'Character A (Left)',
  char_b: 'Character B (Right)',
  duo_guard: 'Separation',
  scene: 'Scene & Lighting',
  aspect: 'Aspect Ratio'
};

export function formatPromptBlocksCore(blocks = [], dialect = 'gemini_flux') {
  const valid = (Array.isArray(blocks) ? blocks : [])
    .filter(b => b && typeof b.text === 'string' && b.text.trim())
    .map(b => ({ role: b.role || '', gptHeading: b.gptHeading || '', text: b.text.trim() }));
  if (valid.length === 0) return '';

  if (dialect === 'gpt_image') {
    const lines = [];
    const groupedStep1 = [];
    valid.forEach(b => {
      if (b.role === 'step1') {
        groupedStep1.push(b.text);
        return;
      }
      if (groupedStep1.length) {
        lines.push(`Pose & Outfit: ${groupedStep1.join(', ')}`);
        groupedStep1.length = 0;
      }
      const heading = b.gptHeading || GPT_ROLE_LABELS[b.role];
      if (heading) {
        lines.push(`${heading}: ${b.text}`);
      } else {
        lines.push(b.text);
      }
    });
    if (groupedStep1.length) {
      lines.push(`Pose & Outfit: ${groupedStep1.join(', ')}`);
    }
    return lines.join('\n');
  }

  if (dialect === 'midjourney') {
    const normal = [];
    const flags = [];
    valid.forEach(b => {
      if (b.text.startsWith('--')) flags.push(b.text);
      else normal.push(b.text);
    });
    const head = normal.join(', ');
    if (!flags.length) return head;
    if (!head) return flags.join(' ');
    return `${head} ${flags.join(' ')}`;
  }

  if (dialect === 'sdxl_nai') {
    let out = valid[0].text;
    for (let i = 1; i < valid.length; i++) {
      const next = valid[i].text;
      const sep = next.startsWith('--') ? ' ' : ', ';
      out += `${sep}${next}`;
    }
    return out;
  }

  // gemini_flux: clean period-and-space sentences (never "., "; space before "--")
  let out = '';
  for (let i = 0; i < valid.length; i++) {
    const next = valid[i].text;
    if (i === 0) {
      out = next;
    } else if (next.startsWith('--')) {
      out += ` ${next}`;
    } else if (/[.!?]$/.test(out)) {
      out += ` ${next}`;
    } else {
      out += `. ${next}`;
    }
  }
  return out;
}

export function buildPatchPromptDataCore(state, config, targets = [], note = '') {
  const safeTargets = Array.isArray(targets) ? targets : [];
  const trimmedNote = String(note || '').trim();
  if (safeTargets.length === 0 && !trimmedNote) return null;
  const tag = (catKey, id) => findTagFromConfig(config, state, catKey, id);

  const targetBuilders = {
    hair: {
      label: 'hairstyle & hair color',
      preserve: 'hairstyle and hair color',
      val: () => [
        tag('hairColor', state.hairColor),
        tag('hairLength', state.hairLength),
        ...(state.hairTexture || []).map(id => tag('hairTexture', id)),
        tag('hairBangs', state.hairBangs),
        ...(state.hairArrange || []).map(id => tag('hairArrange', id)),
        ...(state.hairAnime || []).map(id => tag('hairAnime', id))
      ].filter(Boolean).join(', ')
    },
    eyes: {
      label: 'eyes & eyelashes',
      preserve: 'face and eyes',
      val: () => [
        ...(state.eyes || []).map(id => tag('eyes', id)),
        ...(state.eyeColor || []).map(id => tag('eyeColor', id)),
        tag('eyelashShape', state.eyelashShape),
        tag('eyelashColor', state.eyelashColor)
      ].filter(Boolean).join(', ')
    },
    expression: {
      label: 'facial expression & gaze',
      preserve: 'facial expression and gaze',
      val: () => [
        tag('expression', state.expression),
        tag('gaze', state.gaze)
      ].filter(Boolean).join(', ')
    },
    pose: {
      label: 'pose & composition',
      preserve: 'pose and camera angle',
      val: () => [
        state.viewerDistance ? getViewerDistancePromptCue(state.viewerDistance, state.modelDialect || 'gemini_flux', state.promptDensity !== 'detailed') : '',
        ...(state.composition || []).map(id => tag('composition', id)),
        ...(state.pose || []).map(id => tag('pose', id)),
        ...(state.motionCue || []).map(id => tag('motionCue', id))
      ].filter(Boolean).join(', ')
    },
    outfit: {
      label: 'outfit & accessories',
      preserve: 'outfit',
      val: () => [
        ...getOutfitPartsArrayCore(state, config),
        ...(state.heldItem || []).map(id => tag('heldItem', id)),
        tag('colorPalette', state.colorPalette),
        (state.actionExtra || '').trim()
      ].filter(Boolean).join(', ')
    },
    background: {
      label: 'background, lighting & effects',
      preserve: 'background and lighting',
      val: () => {
        if (state.whiteBg) return 'clean seamless pure white studio backdrop, even studio lighting';
        return [
          tag('background', state.background),
          ...(state.lighting || []).map(id => tag('lighting', id)),
          ...(state.effect || []).map(id => tag('effect', id)),
          tag('foreground', state.foreground),
          (state.bgExtra || '').trim()
        ].filter(Boolean).join(', ');
      }
    }
  };

  const preserveList = ['exact character identity', 'art style'];
  const changeLines = [];
  Object.entries(targetBuilders).forEach(([key, def]) => {
    if (safeTargets.includes(key)) {
      const v = def.val();
      changeLines.push(`- ${def.label}: ${v || '(apply requested modification)'}`);
    } else {
      preserveList.push(def.preserve);
    }
  });
  if (trimmedNote) changeLines.push(`- additional adjustment: ${trimmedNote}`);

  return {
    preserveText: `${preserveList.join(', ')}, and all unmentioned details`,
    changeText: changeLines.join('\n')
  };
}

export function evaluatePromptLintCore(state, config, text = '', wordCount = 0) {
  const safeText = String(text || '');
  const dialect = state.modelDialect || 'gemini_flux';
  const isCompact = state.promptDensity !== 'detailed';
  const isDuo = Boolean(state.duo && state.duo.enabled);
  const fluxMax = isDuo ? (isCompact ? 160 : 230) : (isCompact ? 110 : 180);
  const generalMax = isDuo ? (isCompact ? 150 : 210) : (isCompact ? 100 : 160);
  const slimThreshold = isDuo ? (isCompact ? 130 : 210) : (isCompact ? 80 : 160);
  const warnings = [];
  const ex = state.extractSteps || { 1: true, 2: true, 3: true };
  const jpRe = /[\u3040-\u30ff\u3400-\u9fff]/;
  const freeFields = [
    state.styleExtra, state.compExtra, state.charExtra,
    state.actionExtra, state.bgExtra, state.customPrefix, state.customSuffix,
    ...(isDuo ? [state.duo?.slotA?.poseNote, state.duo?.slotB?.poseNote] : [])
  ];
  const hasJpFreeInput = freeFields.some(v => v && jpRe.test(String(v)));
  const infoNote = (dialect === 'gemini_flux' && hasJpFreeInput)
    ? '自由入力に日本語が含まれています：Gemini / ChatGPT では反映されますが、FLUX / Ideogram では英語表記を推奨します'
    : '';

  if (/\b(masterpiece|best quality|highly detailed|epic|beautiful)\b/i.test(safeText)) {
    warnings.push('「masterpiece / highly detailed / epic」等の抽象評価語が含まれています。物理名詞への置換を推奨します');
  }
  if (dialect !== 'sdxl_nai' && /\b(without|no shadow|no text|no watermark|no clutter)\b/i.test(safeText)) {
    warnings.push('自然文の否定語(without/no)が含まれています。肯定的な平滑面記述(featureless/calm)への置換を推奨します');
  }
  if (/\b(8k|4k|transparent background|checkerboard)\b/i.test(safeText)) {
    warnings.push('解像度(8K)や透過指定は本文ではなく生成パラメータ側での指定を推奨します');
  }
  if (/\b\d+%|rule of thirds/i.test(safeText)) {
    warnings.push('抽象比率(%/rule of thirds)は誤認されやすいため、領域対比（far right quarter 等）を推奨します');
  }
  if ((dialect === 'sdxl_nai' || dialect === 'midjourney') && hasJpFreeInput) {
    warnings.push('自由入力に日本語が含まれています。NovelAI / SDXL / Midjourney では英語タグで書くと反映精度が上がります');
  }
  if (!isDuo && state.step === 1 && state.sheetMode && (ex[2] || ex[3])) {
    warnings.push('「シート形式」はプロンプト抽出範囲を「①のみ」にすると反映されます');
  }
  if (isDuo) {
    const charA = resolveDuoCharacter(state, 'A');
    const charB = resolveDuoCharacter(state, 'B');
    if (isEmptyCharacterData(charB.data)) {
      warnings.push('2人目（キャラB）が未設定です。テンプレート・ランダム・作成記録からセットしてください');
    }
    if (state.includeNegative && getActiveNegativePackIds(state.negativeText || '').includes('np_solo_crop')) {
      warnings.push('2人シーン中は「人数増え・体切れ」パック（multiple people 等）の併用を解除するのがおすすめです（出力時は自動除外）');
    }
    const bleed = detectDuoColorBleedRisk(charA.data, charB.data);
    if (bleed.hasRisk) {
      warnings.push(bleed.reason);
    }
  }
  if ((state.lighting || []).length >= 3) {
    warnings.push('光源が3つ以上選択されています。単一主光源＋リムライト程度に絞ると立体感が安定します');
  }
  if (dialect === 'gemini_flux' && wordCount > fluxMax) {
    warnings.push(`現在${wordCount}語です（FLUX/T5系は${isDuo ? (isCompact ? '160語以下' : '230語以下') : (isCompact ? '30〜80語' : '180語以下')}前後が最も安定します）`);
  }
  if (state.step === 3 && !state.subtractionMode && (state.effect || []).length >= 3) {
    warnings.push('エフェクトが3個以上選択されています。引き算モードで情報を絞ると主役が際立ちます');
  }
  if (!isDuo && state.step >= 2 && !state.candidGaze && state.viewerDistance !== 'talk' && state.viewerDistance !== 'pov' && /looking at viewer/i.test(safeText)) {
    warnings.push('Step②/③では「脱カメラ目線（没頭）」をオンにすると自然な一枚絵になります');
  }
  if (state.aspectRatio === 'ar_landscape' && (state.composition || []).includes('cp1')) {
    warnings.push('横長比率で全身立ち構図を指定すると頭頂・足先が切れやすくなります（膝上・横余白の併用がおすすめ）');
  }

  if ((state.hairArrange || []).length >= 2) {
    warnings.push('髪アレンジ（結び方）が2つ以上あります。結び目の分裂を防ぐため主役1つに絞るのがおすすめです');
  }
  if ((state.hairTexture || []).length >= 3) {
    warnings.push('髪の質感・状態が3つ以上重なっています。崩れた時は状態語を1〜2個減らしてください');
  }
  if (state.hairColor === 'hc6' && state.hairColorPattern) {
    warnings.push('髪色「インナーカラー」と塗り分けパターンが重複しています。ベース色＋塗り分け1つに絞ると安定します');
  }
  if ((state.outfitMaterial || []).length >= 3) {
    warnings.push('服装の素材・状態が3つ以上あります。質感の混ざりを防ぐため主素材1つに絞るのがおすすめです');
  }
  if (((state.outfitParts || []).length + (state.outfitBottom || []).length) >= 5) {
    warnings.push('衣装パーツが5つ以上選ばれています。外側の核パーツへ絞ると破綻しにくくなります（4スロット目安）');
  }
  if ((state.style === 'st20' || state.style === 'st21') && !state.whiteBg) {
    warnings.push('ドット絵をゲーム素材として切り抜く場合は、「白背景（切り抜き向け）」をONにすると透過処理が楽になります');
  }
  if ((state.style === 'st20' || state.style === 'st21') && (['sb2', 'sb6'].includes(state.shadingBoundary) || ['lw4', 'lw5', 'lw9'].includes(state.linework))) {
    warnings.push('2Dピクセル調に柔らかいグラデ境界・水彩エッジ・色トレス・ラフ鉛筆線を重ねるとドットが滲みやすくなります');
  }
  if ((state.charTraits || []).length >= 4) {
    warnings.push('種族・体パーツの特徴が4つ以上あります。破綻を防ぐため「頭周り1＋背面1」等に絞るのがおすすめです');
  }
  if ((state.composition || []).some(id => id === 'cp17' || id === 'cp18') && (state.pose || []).length >= 2) {
    warnings.push('真上俯瞰／真下煽りの極端アングルでは、ポーズを1つに絞ると破綻しにくくなります');
  }

  if ((state.style === 'st1' || state.shadingBoundary === 'sb1') && (state.style === 'st5' || state.style === 'st9' || state.shadingBoundary === 'sb2' || state.shadingBoundary === 'sb6')) {
    warnings.push('「くっきり2値影」と「柔らかグラデ／水彩」が混在しています。どちらかに寄せると塗りが安定します');
  }
  if ((state.linework === 'lw1' || state.style === 'st8') && ['lw2', 'lw3', 'lw7', 'lw8'].includes(state.linework)) {
    warnings.push('「主線なし」と「ペン／木炭／太線／毛筆の輪郭線」が競合しています。線の扱いを統一してください');
  }
  if ((state.style === 'st7' || state.deliverable === 'dv4') && (state.linework === 'lw4' || state.linework === 'lw5')) {
    warnings.push('「モノクロ漫画」に「色トレス線」が指定されています。Gペン主線(lw3)との組み合わせがおすすめです');
  }

  if (wordCount > generalMax && warnings.length === 0) {
    warnings.push(`現在${wordCount}語です。装飾を減らしてスッキリさせるとAIの再現度が上がります`);
  }

  const activeConflicts = getActiveConflictsForState(state);
  let status = 'ok';
  let message = '設計チェック: 2026年12月基準（3層分離・肯定記述・モデル適合）をクリアしています';
  if (activeConflicts.length > 0) {
    status = 'conflict';
    message = `⚠ 相性警告(${activeConflicts.length}件): ${activeConflicts[0].reason}`;
  } else if (warnings.length > 0) {
    status = 'warning';
    message = 'ヒント: ' + warnings[0];
  }

  const cntWords = (s) => (s && s.trim()) ? s.trim().split(/\s+/).length : 0;
  const tag = (catKey, id) => findTagFromConfig(config, state, catKey, id);
  const sumTags = (cat, val) => {
    if (!val) return 0;
    const ids = Array.isArray(val) ? val : [val];
    return ids.reduce((acc, id) => acc + cntWords(tag(cat, id)), 0);
  };
  const wStyle = (state.baseQuality && config.baseQuality ? cntWords(config.baseQuality) : 0)
    + sumTags('deliverable', state.deliverable) + sumTags('style', state.style) + sumTags('linework', state.linework)
    + sumTags('shadingBoundary', state.shadingBoundary) + sumTags('proportion', state.proportion)
    + sumTags('finishing', state.finishing) + cntWords(state.styleExtra);
  let wSubj;
  let wOutfit;
  if (isDuo) {
    const charA = resolveDuoCharacter(state, 'A');
    const charB = resolveDuoCharacter(state, 'B');
    const phraseA = buildDuoCharacterPhraseCore(charA.data, config, { dialect, isCompact, poseNote: charA.poseNote });
    const phraseB = buildDuoCharacterPhraseCore(charB.data, config, { dialect, isCompact, poseNote: charB.poseNote });
    const outfitSum = (d) => sumTags('outfitColor', d.outfitColor) + sumTags('outfit', d.outfit);
    wOutfit = outfitSum(charA.data) + outfitSum(charB.data);
    wSubj = Math.max(0, cntWords(phraseA) + cntWords(phraseB) - wOutfit)
      + sumTags('composition', state.composition) + sumTags('negativeSpace', state.negativeSpace)
      + cntWords(getViewerDistancePromptCue(state.viewerDistance, dialect, isCompact))
      + cntWords(state.compExtra);
  } else {
    wSubj = sumTags('gender', state.gender) + sumTags('ageGroup', state.ageGroup)
      + sumTags('bodyType', state.bodyType) + sumTags('skinTone', state.skinTone) + sumTags('skinTexture', state.skinTexture) + sumTags('skinBlush', state.skinBlush) + sumTags('bodyParts', state.bodyParts) + sumTags('bodySide', state.bodySide) + sumTags('facialHair', state.facialHair)
      + sumTags('hairColor', state.hairColor) + sumTags('hairColorPattern', state.hairColorPattern) + sumTags('hairSheen', state.hairSheen) + sumTags('hairSide', state.hairSide) + sumTags('hairLength', state.hairLength)
      + sumTags('hairTexture', state.hairTexture) + sumTags('hairBangs', state.hairBangs)
      + sumTags('hairArrange', state.hairArrange) + sumTags('hairAnime', state.hairAnime)
      + sumTags('eyes', state.eyes) + sumTags('eyePupil', state.eyePupil)
      + sumTags('eyeColor', state.eyeColor) + sumTags('eyelashShape', state.eyelashShape)
      + sumTags('eyelashColor', state.eyelashColor) + sumTags('charTraits', state.charTraits)
      + sumTags('expression', state.expression) + sumTags('mangaMarks', state.mangaMarks)
      + sumTags('pose', state.pose) + sumTags('gaze', state.gaze)
      + sumTags('motionCue', state.motionCue) + sumTags('composition', state.composition)
      + sumTags('negativeSpace', state.negativeSpace)
      + cntWords(getViewerDistancePromptCue(state.viewerDistance, dialect, isCompact))
      + cntWords(state.charExtra) + cntWords(state.compExtra) + cntWords(state.actionExtra);
    wOutfit = sumTags('outfitColor', state.outfitColor) + sumTags('outfitColorPattern', state.outfitColorPattern) + sumTags('outfit', state.outfit) + sumTags('outfitParts', state.outfitParts)
      + sumTags('outfitBottom', state.outfitBottom) + sumTags('outfitGear', state.outfitGear)
      + sumTags('outfitMaterial', state.outfitMaterial) + sumTags('heldItem', state.heldItem);
  }
  const wLight = (state.whiteBg ? 0 : sumTags('lighting', state.lighting))
    + sumTags('colorPalette', state.colorPalette) + sumTags('texture', state.texture)
    + (state.hexMainEnabled ? cntWords(state.hexMainTarget) + 2 : 0)
    + (state.hexAccentEnabled ? cntWords(state.hexAccentTarget) + 2 : 0);
  const wBg = (state.whiteBg ? 6 : sumTags('background', state.background) + sumTags('foreground', state.foreground))
    + sumTags('lens', state.lens) + sumTags('effect', state.effect) + cntWords(state.bgExtra);
  const total = Math.max(1, wStyle + wSubj + wOutfit + wLight + wBg);
  const pct = (n) => Math.round((n / total) * 100);

  const stylePct = pct(wStyle);
  const subjPct = pct(wSubj);
  const outfitPct = pct(wOutfit);
  const lightPct = pct(wLight);
  const bgPct = pct(wBg);

  return {
    warnings,
    activeConflicts,
    status,
    message,
    infoNote,
    showSlimBtn: wordCount > slimThreshold,
    showFixBtn: activeConflicts.length > 0,
    budget: {
      stylePct,
      subjPct,
      outfitPct,
      lightPct,
      bgPct,
      summaryText: `絵柄${stylePct}% / 主役${subjPct}% / 衣装${outfitPct}% / 光${lightPct}% / 背景${bgPct}%`,
      styleSelected: Boolean(state.style),
      qualityClean: !(/\b(masterpiece|best quality)\b/i.test(safeText)),
      lightingLabel: state.whiteBg ? '均一(白背景)' : ((state.lighting || []).length + '灯'),
      aspectLabel: state.aspectRatio ? (findLabelFromConfig(config, 'aspectRatio', state.aspectRatio) || '設定済') : '未指定',
      subtractionOn: Boolean(state.subtractionMode)
    }
  };
}
