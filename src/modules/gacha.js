// Pure locked compatible character gacha, random pickers, and mood scene packs (zero DOM dependencies)
import {
  getConflictReasonForState,
  getActiveConflictsForState,
  STANDARD_STYLE_MAP,
  STANDARD_BG_GENRE_MAP
} from './compatibility.js';
import { isDnaAxisLocked } from './styleDna.js';

export const GACHA_AXES = [
  { key: 'style', label: '画風' },
  { key: 'body', label: '性別・体格' },
  { key: 'hairColor', label: '髪色' },
  { key: 'hairStyle', label: '髪型' },
  { key: 'eyes', label: '瞳' },
  { key: 'outfit', label: '衣装・配色' },
  { key: 'action', label: '表情・ポーズ' },
  { key: 'scene', label: '背景・光' }
];

// Curated harmonious color trios: [hairColor, eyeColor, outfitColor, colorPalette]
export const HARMONY_SETS = [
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
  { hair: 'hc10', eye: 'ec5', outfit: 'oc_powder_blue', palette: 'cpal7' }
];

export const HAND_BUSY_POSES = new Set([
  'ps1', 'ps2', 'ps3', 'ps4', 'ps6', 'ps7', 'ps8', 'ps13', 'ps15', 'ps19',
  'ps30', 'ps33', 'ps35', 'ps36', 'ps37', 'ps42', 'ps44', 'ps48', 'ps49', 'ps50', 'ps52',
  'ps55', 'ps56', 'ps57', 'ps58', 'ps59'
]);

export const HANDS_FREE_PROPS = ['hi10', 'hi11', 'hi31', 'hi32', 'hi33', 'hi34'];

export const MOOD_SCENE_PACKS = {
  dusk_farewell: { label: '夕暮れの別れ', background: 'bg10', lighting: ['lt2'], expression: 'ex9', composition: ['cp5'], effect: ['ef5'] },
  rainy_neon: { label: '雨のネオン街', background: 'bg4', lighting: ['lt4'], expression: 'ex5', composition: ['cp2'], effect: ['ef3'] },
  campfire_rest: { label: '焚き火の休息', background: 'bg1', lighting: ['lt7'], expression: 'ex2', composition: ['cp3'], effect: ['ef6'] },
  dawn_departure: { label: '朝霧の旅立ち', background: 'bg19', lighting: ['lt10'], expression: 'ex1', composition: ['cp1'], effect: ['ef5'] },
  shrine_night: { label: '神社と月夜', background: 'bg7', lighting: ['lt9'], expression: 'ex10', composition: ['cp3'], effect: ['ef2'] },
  battle_resolve: { label: '戦場の決意', background: 'bg18', lighting: ['lt1'], expression: 'ex5', composition: ['cp6'], effect: ['ef11'] },
  sunset_beach_romance: { label: '夕焼け海辺の約束', background: 'bg51', lighting: ['lt2'], expression: 'ex19', composition: ['cp3', 'cp5'], effect: ['ef5'] },
  starry_illumination: { label: '星空と光のデート', background: 'bg54', lighting: ['lt1'], expression: 'ex20', composition: ['cp3', 'cp13'], effect: ['ef1'] }
};

function isItemAllowedInMode(catKey, item, extendedMode) {
  if (!extendedMode && item.extendedOnly) return false;
  if (catKey === 'ageGroup' && extendedMode && (item.id === 'ag1' || item.id === 'ag2')) return false;
  return true;
}

export function pickRandomItemFromConfig(config, catKey, { extendedMode = false, rng = Math.random } = {}) {
  const items = ((config && config.categories && config.categories[catKey] && config.categories[catKey].items) || [])
    .filter(i => isItemAllowedInMode(catKey, i, extendedMode));
  if (items.length === 0) return '';
  return items[Math.floor(rng() * items.length)].id;
}

export function pickRandomItemObjFromConfig(config, catKey, { extendedMode = false, excludeId = '', rng = Math.random } = {}) {
  const items = ((config && config.categories && config.categories[catKey] && config.categories[catKey].items) || [])
    .filter(i => isItemAllowedInMode(catKey, i, extendedMode) && i.id !== excludeId);
  if (items.length === 0) return null;
  return items[Math.floor(rng() * items.length)];
}

export function pickCompatibleIdForState(state, config, catKey, { excludeIds = [], rng = Math.random } = {}) {
  const extendedMode = Boolean(state && state.extendedMode);
  const items = ((config && config.categories && config.categories[catKey] && config.categories[catKey].items) || [])
    .filter(item => {
      if (!isItemAllowedInMode(catKey, item, extendedMode)) return false;
      if (excludeIds.includes(item.id)) return false;
      return !getConflictReasonForState(state, catKey, item.id);
    });
  if (items.length === 0) return pickRandomItemFromConfig(config, catKey, { extendedMode, rng });
  return items[Math.floor(rng() * items.length)].id;
}

export function pickCompatibleHeldItemForState(state, config, poseId, { freeChance = 0.4, rng = Math.random } = {}) {
  if (poseId === 'ps6' || poseId === 'ps7') {
    return [poseId === 'ps6' ? 'hi1' : 'hi2'];
  }
  if (HAND_BUSY_POSES.has(poseId)) {
    return rng() < 0.35
      ? [HANDS_FREE_PROPS[Math.floor(rng() * HANDS_FREE_PROPS.length)]]
      : [];
  }
  return rng() < freeChance
    ? [pickCompatibleIdForState(state, config, 'heldItem', { rng })].filter(Boolean)
    : [];
}

export function runLockedCompatibleGachaCore(prevState, config, { rng = Math.random } = {}) {
  const nextState = JSON.parse(JSON.stringify(prevState));
  const locks = nextState.gachaLocks || {};
  const changedLabels = [];
  const harmony = HARMONY_SETS[Math.floor(rng() * HARMONY_SETS.length)];

  const dnaStyleLock = isDnaAxisLocked(nextState.styleDna, 'style');
  const dnaColorLock = isDnaAxisLocked(nextState.styleDna, 'color');
  const dnaLightLock = isDnaAxisLocked(nextState.styleDna, 'lighting');
  const dnaCompLock = isDnaAxisLocked(nextState.styleDna, 'composition');

  const pickCompat = (catKey) => pickCompatibleIdForState(nextState, config, catKey, { rng });

  // 0. Style (Step 1) - prevents photorealistic fallback when starting fresh
  if (!dnaStyleLock && (!locks.style || !nextState.style)) {
    const pickedStyle = pickCompat('style');
    if (pickedStyle) {
      nextState.style = pickedStyle;
      const stPreset = STANDARD_STYLE_MAP[pickedStyle];
      if (stPreset) {
        nextState.linework = '';
        nextState.shadingBoundary = '';
        nextState.proportion = stPreset.proportion || '';
        nextState.finishing = [];
      }
      nextState.baseQuality = true;
      changedLabels.push('画風');
    }
  }
  if (!dnaCompLock && (!nextState.composition || nextState.composition.length === 0)) {
    nextState.composition = ['cp2'];
  }

  if (!locks.body) {
    nextState.gender = pickCompat('gender');
    nextState.ageGroup = pickCompat('ageGroup');
    nextState.bodyType = pickCompat('bodyType');
    if (nextState.gender === 'gd1') {
      nextState.facialHair = '';
    }
    changedLabels.push('性別・体格');
  }

  if (!locks.hairColor) {
    nextState.hairColor = harmony.hair;
    changedLabels.push('髪色');
  }

  if (!locks.hairStyle) {
    nextState.hairLength = pickCompat('hairLength');
    nextState.hairBangs = pickCompat('hairBangs');
    nextState.hairArrange = rng() < 0.35 ? [pickCompat('hairArrange')].filter(Boolean) : [];
    nextState.hairTexture = rng() < 0.25 ? [pickCompat('hairTexture')].filter(Boolean) : [];
    changedLabels.push('髪型');
  }

  if (!locks.eyes) {
    nextState.eyes = [pickCompat('eyes')].filter(Boolean);
    nextState.eyeColor = [harmony.eye];
    changedLabels.push('瞳');
  }

  if (!locks.outfit) {
    nextState.outfit = pickCompat('outfit');
    if (!dnaColorLock) {
      nextState.outfitColor = harmony.outfit;
      nextState.colorPalette = '';
    }
    changedLabels.push(dnaColorLock ? '衣装' : '衣装・配色');
  }

  if (!locks.action) {
    nextState.expression = pickCompat('expression');
    const pickedPose = pickCompat('pose');
    nextState.pose = [pickedPose].filter(Boolean);
    nextState.gaze = pickCompat('gaze');
    nextState.heldItem = pickCompatibleHeldItemForState(nextState, config, pickedPose, { freeChance: 0.4, rng });
    changedLabels.push('表情・ポーズ');
  }

  if (!locks.scene) {
    if (nextState.style === 'st20' || nextState.style === 'st21') {
      nextState.whiteBg = true;
      nextState.background = '';
      nextState.lighting = [];
      nextState.foreground = '';
      nextState.effect = [];
    } else {
      nextState.whiteBg = false;
      const bgId = pickCompat('background');
      nextState.background = bgId;
      const bgItem = ((config && config.categories && config.categories.background && config.categories.background.items) || [])
        .find(i => i.id === bgId);
      const matched = bgItem && bgItem.genre && STANDARD_BG_GENRE_MAP[bgItem.genre];
      if (!dnaLightLock) {
        if (matched && matched.lighting) {
          nextState.lighting = matched.lighting.slice(0, 1);
          nextState.foreground = (matched.foreground && rng() < 0.20) ? matched.foreground : '';
        } else {
          nextState.lighting = [pickCompat('lighting')].filter(Boolean);
          nextState.foreground = rng() < 0.20 ? pickCompat('foreground') : '';
        }
      } else {
        nextState.foreground = rng() < 0.20 ? pickCompat('foreground') : '';
      }
      nextState.effect = rng() < 0.25 ? [pickCompat('effect')].filter(Boolean) : [];
    }
    changedLabels.push('背景・光');
  }

  // Final conflict-scrubbing pass on unlocked axes
  const remaining = getActiveConflictsForState(nextState);
  let fixedCount = 0;
  remaining.forEach(c => {
    const isLockedCat =
      (locks.eyes && ['eyes', 'eyeColor', 'eyePupil', 'eyelashShape', 'eyelashColor'].includes(c.catKey)) ||
      (locks.outfit && ['outfit', 'outfitColor', 'colorPalette'].includes(c.catKey)) ||
      (locks.scene && ['background', 'lighting', 'effect', 'foreground'].includes(c.catKey));
    if (isLockedCat) return;
    if (Array.isArray(nextState[c.catKey])) {
      nextState[c.catKey] = nextState[c.catKey].filter(id => id !== c.itemId);
    } else if (nextState[c.catKey] === c.itemId) {
      nextState[c.catKey] = '';
    }
    fixedCount += 1;
  });

  nextState.manualEdited = false;
  return {
    nextState,
    changedLabels,
    fixedCount,
    allLocked: changedLabels.length === 0
  };
}
