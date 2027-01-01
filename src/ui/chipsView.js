// Differential chip rendering view, guides, snippets, provisional sets, and summaries
import { DEFAULT_CONFIG } from '../data/defaultConfig.js';
import {
  getConflictReasonForState,
  STANDARD_STYLE_MAP,
  STANDARD_BG_GENRE_MAP
} from '../modules/compatibility.js';
import { isDnaAxisLocked } from '../modules/styleDna.js';
import { findLabelFromConfig } from '../modules/promptBuilder.js';
import { buildSelectionGuideMessage, buildActingComboGuideMessage, buildViewerDistanceGuideMessage } from '../modules/guideCompanion.js';
import { ACTING_COMBOS, EXPRESSION_SHEET_SETS } from '../modules/actingDirector.js';
import {
  VIEWER_DISTANCE_MODES,
  getViewerDistanceMode,
  applyViewerDistanceModeCore,
  shouldDetachViewerDistance
} from '../modules/viewerDistance.js';
import { escapeHtml } from './domUtils.js';

export const CHIP_GROUP_SPECS = [
  { containerId: 'chips-deliverable', catKey: 'deliverable', stateKey: 'deliverable', activeColorClass: 'bg-violet-600 border-violet-600 text-white', radio: true },
  { containerId: 'chips-linework', catKey: 'linework', stateKey: 'linework', activeColorClass: 'bg-violet-600 border-violet-600 text-white', radio: true },
  { containerId: 'chips-shading-boundary', catKey: 'shadingBoundary', stateKey: 'shadingBoundary', activeColorClass: 'bg-violet-600 border-violet-600 text-white', radio: true, tile: true },
  { containerId: 'chips-proportion', catKey: 'proportion', stateKey: 'proportion', activeColorClass: 'bg-violet-600 border-violet-600 text-white', radio: true, tile: true },
  { containerId: 'chips-finishing', catKey: 'finishing', stateKey: 'finishing', activeColorClass: 'bg-violet-600 border-violet-600 text-white' },
  { containerId: 'chips-lens', catKey: 'lens', stateKey: 'lens', activeColorClass: 'bg-blue-600 border-blue-600 text-white', radio: true, tile: true },
  { containerId: 'chips-negative-space', catKey: 'negativeSpace', stateKey: 'negativeSpace', activeColorClass: 'bg-blue-600 border-blue-600 text-white', radio: true, tile: true },
  { containerId: 'chips-aspect-ratio', catKey: 'aspectRatio', stateKey: 'aspectRatio', activeColorClass: 'bg-blue-600 border-blue-600 text-white', radio: true },
  { containerId: 'chips-texture', catKey: 'texture', stateKey: 'texture', activeColorClass: 'bg-emerald-600 border-emerald-600 text-white' },
  { containerId: 'chips-style', catKey: 'style', stateKey: 'style', activeColorClass: 'bg-violet-600 border-violet-600 text-white', radio: true, limit: 10 },
  { containerId: 'chips-sheet-mode', catKey: 'sheetMode', stateKey: 'sheetMode', activeColorClass: 'bg-blue-600 border-blue-600 text-white', radio: true },
  {
    containerId: 'chips-composition', catKey: 'composition', stateKey: 'composition', activeColorClass: 'bg-blue-600 border-blue-600 text-white', tile: true,
    subGroups: [
      { label: '距離・切り取り範囲（排他）', ids: ['cp1', 'cp2', 'cp3', 'cp4', 'cp11', 'cp12'] },
      { label: '向き・カメラ角度（向きは排他）', ids: ['cp15', 'cp5', 'cp16', 'cp6', 'cp7', 'cp17', 'cp18', 'cp8'] },
      { label: '演出・フレーミング', ids: ['cp9', 'cp10', 'cp13', 'cp14'] }
    ]
  },
  { containerId: 'chips-gender', catKey: 'gender', stateKey: 'gender', activeColorClass: 'bg-amber-600 border-amber-600 text-white', radio: true },
  { containerId: 'chips-hair-color', catKey: 'hairColor', stateKey: 'hairColor', activeColorClass: 'bg-amber-600 border-amber-600 text-white', radio: true },
  { containerId: 'chips-hair-color-pattern', catKey: 'hairColorPattern', stateKey: 'hairColorPattern', activeColorClass: 'bg-amber-600 border-amber-600 text-white', radio: true },
  { containerId: 'chips-hair-sheen', catKey: 'hairSheen', stateKey: 'hairSheen', activeColorClass: 'bg-amber-600 border-amber-600 text-white', radio: true },
  { containerId: 'chips-hair-side', catKey: 'hairSide', stateKey: 'hairSide', activeColorClass: 'bg-amber-600 border-amber-600 text-white', radio: true },
  { containerId: 'chips-hair-length', catKey: 'hairLength', stateKey: 'hairLength', activeColorClass: 'bg-amber-600 border-amber-600 text-white', radio: true, tile: true },
  { containerId: 'chips-hair-bangs', catKey: 'hairBangs', stateKey: 'hairBangs', activeColorClass: 'bg-amber-600 border-amber-600 text-white', radio: true, tile: true },
  { containerId: 'chips-hair-arrange', catKey: 'hairArrange', stateKey: 'hairArrange', activeColorClass: 'bg-amber-600 border-amber-600 text-white', tile: true },
  { containerId: 'chips-hair-texture', catKey: 'hairTexture', stateKey: 'hairTexture', activeColorClass: 'bg-amber-600 border-amber-600 text-white' },
  { containerId: 'chips-hair-anime', catKey: 'hairAnime', stateKey: 'hairAnime', activeColorClass: 'bg-amber-600 border-amber-600 text-white' },
  {
    containerId: 'chips-eyes', catKey: 'eyes', stateKey: 'eyes', activeColorClass: 'bg-amber-600 border-amber-600 text-white', tile: true, excludeIds: ['ey13'],
    subGroups: [
      { label: '目の基本形（排他）', ids: ['ey1', 'ey2', 'ey3', 'ey10', 'ey9', 'ey11', 'ey12'] },
      { label: '特殊状態・演出（複数可）', ids: ['ey4', 'ey5', 'ey14'] }
    ]
  },
  { containerId: 'chips-eye-pupil', catKey: 'eyePupil', stateKey: 'eyePupil', activeColorClass: 'bg-amber-600 border-amber-600 text-white', tile: true },
  { containerId: 'chips-eye-color', catKey: 'eyeColor', stateKey: 'eyeColor', activeColorClass: 'bg-amber-600 border-amber-600 text-white' },
  { containerId: 'chips-eyelash-shape', catKey: 'eyelashShape', stateKey: 'eyelashShape', activeColorClass: 'bg-amber-600 border-amber-600 text-white', radio: true },
  { containerId: 'chips-eyelash-color', catKey: 'eyelashColor', stateKey: 'eyelashColor', activeColorClass: 'bg-amber-600 border-amber-600 text-white', radio: true },
  { containerId: 'chips-eyebrow-shape', catKey: 'eyebrowShape', stateKey: 'eyebrowShape', activeColorClass: 'bg-amber-600 border-amber-600 text-white', radio: true },
  { containerId: 'chips-mouth-makeup', catKey: 'mouthMakeup', stateKey: 'mouthMakeup', activeColorClass: 'bg-amber-600 border-amber-600 text-white' },
  {
    containerId: 'chips-expression', catKey: 'expression', stateKey: 'expression', activeColorClass: 'bg-rose-600 border-rose-600 text-white', radio: true, tile: true,
    subGroups: [
      { label: '基本・感情表現', limit: 8, ids: ['ex2', 'ex3', 'ex1', 'ex4', 'ex15', 'ex13', 'ex5', 'ex7', 'ex6', 'ex8', 'ex9', 'ex10', 'ex11', 'ex12', 'ex14', 'ex16', 'ex17', 'ex18', 'ex_ext1', 'ex_ext2'] },
      { label: '💕 ロマンティック・親密', limit: 6, ids: ['ex19', 'ex20', 'ex21', 'ex22', 'ex23', 'ex24'] }
    ]
  },
  { containerId: 'chips-manga-marks', catKey: 'mangaMarks', stateKey: 'mangaMarks', activeColorClass: 'bg-rose-600 border-rose-600 text-white', tile: true },
  {
    containerId: 'chips-pose', catKey: 'pose', stateKey: 'pose', activeColorClass: 'bg-rose-600 border-rose-600 text-white', tile: true, genreKey: 'pose',
    subGroups: [
      { label: '① 基本体勢（立ち・座り・移動 / 排他）', limit: 8, ids: ['ps32', 'ps5', 'ps43', 'ps44', 'ps45', 'ps46', 'ps33', 'ps20', 'ps17', 'ps30', 'ps31', 'ps10', 'ps47', 'ps9', 'ps37', 'ps42', 'ps_ext2', 'ps60', 'ps62'] },
      { label: '② 手・腕の仕草（重ねがけOK）', limit: 8, ids: ['ps2', 'ps1', 'ps3', 'ps4', 'ps13', 'ps11', 'ps34', 'ps29', 'ps48', 'ps49', 'ps50', 'ps51', 'ps52', 'ps28', 'ps18', 'ps23', 'ps24', 'ps12', 'ps25', 'ps26', 'ps27', 'ps6', 'ps7', 'ps8', 'ps35', 'ps19', 'ps21', 'ps22', 'ps36', 'ps15', 'ps55', 'ps56', 'ps57', 'ps58', 'ps59'] },
      { label: '③ 身体の向き・ニュアンス（重ねがけOK）', limit: 6, ids: ['ps53', 'ps54', 'ps14', 'ps_ext1', 'ps16', 'ps61'] }
    ]
  },
  { containerId: 'chips-outfit', catKey: 'outfit', stateKey: 'outfit', activeColorClass: 'bg-rose-600 border-rose-600 text-white', radio: true, tile: true, limit: 7, genreKey: 'outfit' },
  { containerId: 'chips-outfit-parts', catKey: 'outfitParts', stateKey: 'outfitParts', activeColorClass: 'bg-rose-600 border-rose-600 text-white' },
  { containerId: 'chips-outfit-bottom', catKey: 'outfitBottom', stateKey: 'outfitBottom', activeColorClass: 'bg-rose-600 border-rose-600 text-white' },
  { containerId: 'chips-outfit-gear', catKey: 'outfitGear', stateKey: 'outfitGear', activeColorClass: 'bg-rose-600 border-rose-600 text-white' },
  {
    containerId: 'chips-outfit-color', catKey: 'outfitColor', stateKey: 'outfitColor', activeColorClass: 'bg-rose-600 border-rose-600 text-white', radio: true,
    subGroups: [
      { label: '基本カラー（迷ったらここから）', ids: ['oc_red', 'oc_black', 'oc_white', 'oc_blue', 'oc_sky', 'oc_green', 'oc_yellow', 'oc_orange', 'oc_purple', 'oc_pink'] },
      { label: 'ニュアンス・くすみ・パステル色', ids: ['oc_charcoal', 'oc_ivory', 'oc_espresso', 'oc_olive', 'oc_navy', 'oc_burgundy', 'oc_pastel_pink', 'oc_dusty_pink', 'oc_powder_blue', 'oc_lavender', 'oc_sage', 'oc_antique_gold'] }
    ]
  },
  { containerId: 'chips-outfit-color-pattern', catKey: 'outfitColorPattern', stateKey: 'outfitColorPattern', activeColorClass: 'bg-rose-600 border-rose-600 text-white', radio: true },
  { containerId: 'chips-outfit-material', catKey: 'outfitMaterial', stateKey: 'outfitMaterial', activeColorClass: 'bg-rose-600 border-rose-600 text-white' },
  { containerId: 'chips-background', catKey: 'background', stateKey: 'background', activeColorClass: 'bg-emerald-600 border-emerald-600 text-white', radio: true, tile: true, limit: 8, genreKey: 'background' },
  { containerId: 'chips-lighting', catKey: 'lighting', stateKey: 'lighting', activeColorClass: 'bg-emerald-600 border-emerald-600 text-white', tile: true, limit: 6 },
  { containerId: 'chips-age-group', catKey: 'ageGroup', stateKey: 'ageGroup', activeColorClass: 'bg-amber-600 border-amber-600 text-white', radio: true },
  { containerId: 'chips-body-type', catKey: 'bodyType', stateKey: 'bodyType', activeColorClass: 'bg-amber-600 border-amber-600 text-white', radio: true },
  { containerId: 'chips-skin-tone', catKey: 'skinTone', stateKey: 'skinTone', activeColorClass: 'bg-amber-600 border-amber-600 text-white', radio: true },
  { containerId: 'chips-skin-texture', catKey: 'skinTexture', stateKey: 'skinTexture', activeColorClass: 'bg-amber-600 border-amber-600 text-white', radio: true },
  { containerId: 'chips-skin-blush', catKey: 'skinBlush', stateKey: 'skinBlush', activeColorClass: 'bg-amber-600 border-amber-600 text-white', radio: true },
  { containerId: 'chips-body-parts', catKey: 'bodyParts', stateKey: 'bodyParts', activeColorClass: 'bg-amber-600 border-amber-600 text-white' },
  { containerId: 'chips-body-side', catKey: 'bodySide', stateKey: 'bodySide', activeColorClass: 'bg-amber-600 border-amber-600 text-white', radio: true },
  { containerId: 'chips-facial-hair', catKey: 'facialHair', stateKey: 'facialHair', activeColorClass: 'bg-amber-600 border-amber-600 text-white', radio: true },
  {
    containerId: 'chips-char-traits', catKey: 'charTraits', stateKey: 'charTraits', activeColorClass: 'bg-amber-600 border-amber-600 text-white',
    subGroups: [
      { label: '種族パーツ（耳・角・翼・尻尾）', ids: ['ct1', 'ct2', 'ct3', 'ct4', 'ct5', 'ct6', 'ct7'] },
      { label: 'メガネ・眼帯・顔の特徴', ids: ['ct8', 'ct9', 'ct10', 'ct11', 'ct12'] }
    ]
  },
  {
    containerId: 'chips-held-item', catKey: 'heldItem', stateKey: 'heldItem', activeColorClass: 'bg-rose-600 border-rose-600 text-white', genreKey: 'heldItem',
    subGroups: [
      { label: '⚔️ 武器・魔法', ids: ['hi1', 'hi2', 'hi3', 'hi4', 'hi12', 'hi13', 'hi14', 'hi15', 'hi16'] },
      { label: '☕ 日常・飲食', ids: ['hi5', 'hi6', 'hi7', 'hi17', 'hi18', 'hi19', 'hi20', 'hi21'] },
      { label: '🎸 趣味・小物', ids: ['hi8', 'hi9', 'hi22', 'hi23', 'hi24', 'hi25', 'hi30'] },
      { label: '🏮 和風', ids: ['hi26', 'hi27', 'hi28', 'hi29'] },
      { label: '🎒 装着・相棒（手ふさがりポーズでも併用OK）', ids: ['hi10', 'hi11', 'hi31', 'hi32', 'hi33', 'hi34'] }
    ]
  },
  { containerId: 'chips-color-palette', catKey: 'colorPalette', stateKey: 'colorPalette', activeColorClass: 'bg-rose-600 border-rose-600 text-white', radio: true },
  { containerId: 'chips-gaze', catKey: 'gaze', stateKey: 'gaze', activeColorClass: 'bg-rose-600 border-rose-600 text-white', radio: true, tile: true },
  { containerId: 'chips-motion-cue', catKey: 'motionCue', stateKey: 'motionCue', activeColorClass: 'bg-rose-600 border-rose-600 text-white' },
  { containerId: 'chips-foreground', catKey: 'foreground', stateKey: 'foreground', activeColorClass: 'bg-emerald-600 border-emerald-600 text-white', radio: true },
  { containerId: 'chips-effect', catKey: 'effect', stateKey: 'effect', activeColorClass: 'bg-emerald-600 border-emerald-600 text-white', limit: 6, excludeIds: ['ef8'] }
];

const SNIPPET_FIELDS = [
  { key: 'styleExtra', inputId: 'input-style-extra', containerId: 'snippets-style' },
  { key: 'charExtra', inputId: 'input-char-extra', containerId: 'snippets-char' },
  { key: 'actionExtra', inputId: 'input-action-extra', containerId: 'snippets-action' },
  { key: 'bgExtra', inputId: 'input-bg-extra', containerId: 'snippets-bg' }
];

export function computeChipGroupSignature({
  spec,
  state,
  cat,
  configRevision = 0,
  isExpanded = false,
  genreFilter = 'all',
  getConflictReason = (catKey, itemId) => getConflictReasonForState(state, catKey, itemId)
}) {
  const val = state ? state[spec.stateKey] : undefined;
  const selected = Array.isArray(val) ? val : (val || '');
  const isProvisional = Boolean(state && state.provisionalKeys && state.provisionalKeys[spec.stateKey]);
  const conflicts = ((cat && cat.items) || []).map(item => getConflictReason(spec.catKey, item.id) || '');
  return JSON.stringify([
    configRevision,
    selected,
    isProvisional,
    Boolean(state && state.extendedMode),
    Boolean(isExpanded),
    genreFilter || 'all',
    conflicts
  ]);
}

export function createChipsView(ctx) {
  const signatureCache = new Map();
  const expandedChipGroups = new Set();
  const activeGenres = {
    pose: 'all',
    outfit: 'all',
    background: 'all',
    heldItem: 'all'
  };

  const getState = () => ctx.getState();
  const getConfig = () => ctx.getConfig();
  const findLabel = (catKey, id) => findLabelFromConfig(getConfig(), catKey, id);

  function isProvisionalKey(stateKey) {
    const s = getState();
    return Boolean(s.provisionalKeys && s.provisionalKeys[stateKey]);
  }

  function applyStandardSet(updates, label) {
    ctx.pushHistory();
    const appState = getState();
    if (!appState.provisionalKeys) appState.provisionalKeys = {};
    if (!appState.provisionalPrev) appState.provisionalPrev = {};
    let applied = 0;

    Object.entries(updates).forEach(([key, val]) => {
      const current = appState[key];
      const isEmpty = Array.isArray(current) ? current.length === 0 : !current;
      if (!isEmpty && !appState.provisionalKeys[key]) return;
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
    ctx.renderAll();
    if (applied > 0) {
      ctx.showToast(`${label}の相性良い項目を ${applied} 件「仮セット」しました（確定済みは保持）`);
    } else {
      ctx.showToast('対象項目はすでに手動選択済みのため上書きしませんでした');
    }
    return applied;
  }

  function applyCategorySelection(catKey, stateKey, item, isRadioSelect) {
    const config = getConfig();
    const appState = getState();
    const cat = config.categories[catKey];
    if (!cat) return;

    if (!cat.multi) {
      const nextVal = isRadioSelect ? item.id : ((appState[stateKey] === item.id) ? '' : item.id);
      if (catKey === 'ageGroup' && appState.extendedMode && (nextVal === 'ag1' || nextVal === 'ag2')) {
        ctx.showToast('拡張モードON中は未成年年齢区分を選択できません', 'error');
        return;
      }
    }

    ctx.pushHistory();
    let autoUnlockedWhiteBg = false;
    let wasAdded = false;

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
        wasAdded = true;
        if (catKey === 'lighting' && appState.whiteBg) {
          appState.whiteBg = false;
          ctx.setWhiteBgManualOverride(true);
          autoUnlockedWhiteBg = true;
        }
      }
    } else {
      const nextVal = isRadioSelect ? item.id : ((appState[stateKey] === item.id) ? '' : item.id);
      appState[stateKey] = nextVal;
      wasAdded = Boolean(nextVal && nextVal === item.id);
      if (catKey === 'style' && nextVal) {
        if (item.presetLine !== undefined) appState.linework = item.presetLine;
        if (Array.isArray(item.presetFinish)) appState.finishing = [...item.presetFinish];
        appState.shadingBoundary = item.presetShading || '';
      }
      if (catKey === 'sheetMode' && nextVal && appState.step === 1 && !(appState.duo && appState.duo.enabled)) {
        const ex = appState.extractSteps || { 1: true, 2: true, 3: true };
        const hasStep23 = (Array.isArray(appState.pose) && appState.pose.length > 0)
          || Boolean(appState.expression)
          || Boolean(appState.background)
          || Boolean(appState.outfit);
        if ((ex[2] || ex[3]) && !hasStep23) {
          appState.extractSteps = { 1: true, 2: false, 3: false };
          ctx.showToast('シート形式を反映するため抽出範囲を「①のみ」に切り替えました');
        }
      }
      if (catKey === 'gaze' && nextVal === 'gz1' && appState.candidGaze) {
        appState.candidGaze = false;
        const chkCg = document.getElementById('chk-candid-gaze');
        if (chkCg) chkCg.checked = false;
      }
      if ((catKey === 'background' || catKey === 'foreground') && nextVal && appState.whiteBg) {
        appState.whiteBg = false;
        ctx.setWhiteBgManualOverride(true);
        autoUnlockedWhiteBg = true;
      }
    }

    if (appState.provisionalKeys && appState.provisionalKeys[stateKey]) {
      delete appState.provisionalKeys[stateKey];
      if (appState.provisionalPrev) delete appState.provisionalPrev[stateKey];
    }
    if (autoUnlockedWhiteBg) {
      ctx.showToast('「白背景固定」を解除し、選択した背景・光を反映しました');
    }
    if (appState.viewerDistance && shouldDetachViewerDistance(appState)) {
      appState.viewerDistance = '';
    }
    appState.manualEdited = false;
    ctx.renderAll();
    if (wasAdded) {
      const conflictReason = getConflictReasonForState(appState, catKey, item.id);
      const guideMsg = buildSelectionGuideMessage(catKey, item, { isAdded: true, conflictReason });
      if (guideMsg) {
        ctx.setGuideMood(guideMsg.mood, guideMsg.text, guideMsg.label);
      }
    }
  }

  function renderChips(spec) {
    const { containerId, catKey, stateKey, activeColorClass } = spec;
    const container = document.getElementById(containerId);
    const config = getConfig();
    const appState = getState();
    const cat = config.categories[catKey];
    if (!container || !cat) return;

    container.innerHTML = '';
    const useRadio = Boolean(spec.radio && !cat.multi);
    const useTile = Boolean(spec.tile);
    const hasSubGroups = Array.isArray(spec.subGroups) && spec.subGroups.length > 0;
    const limit = spec.limit || 0;
    const genreFilter = spec.genreKey ? (activeGenres[spec.genreKey] || 'all') : 'all';

    if (useTile) {
      container.className = 'grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2';
    } else {
      container.className = 'flex flex-wrap gap-1.5';
    }

    if (useRadio) {
      const noneSelected = !appState[stateKey];
      const noneLabel = document.createElement('label');
      if (useTile && !hasSubGroups) {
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
        ctx.pushHistory();
        const st = getState();
        st[stateKey] = '';
        if (st.viewerDistance && shouldDetachViewerDistance(st)) {
          st.viewerDistance = '';
        }
        st.manualEdited = false;
        ctx.renderAll();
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

    const excludeIds = new Set(spec.excludeIds || []);
    const filteredVisible = excludeIds.size ? visibleItems.filter(e => !excludeIds.has(e.item.id)) : visibleItems;
    const isExpanded = expandedChipGroups.has(containerId);
    let renderedList = filteredVisible;
    let hiddenCount = 0;
    if (!spec.subGroups && genreFilter === 'all' && limit > 0 && !isExpanded && filteredVisible.length > limit) {
      const kept = [];
      filteredVisible.forEach((entry, idx) => {
        if (idx < limit || entry.isSelected) kept.push(entry);
      });
      hiddenCount = filteredVisible.length - kept.length;
      renderedList = kept;
    }

    const renderOneChip = (targetContainer, { item, isSelected }) => {
      const conflictReason = getConflictReasonForState(appState, catKey, item.id);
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

      const baseTitle = item.desc ? `${item.desc}${item.tag ? `\n[${item.tag}]` : ''}` : item.tag;
      const titleText = conflictReason ? `⚠ ${conflictReason}\n${baseTitle}` : baseTitle;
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

    if (Array.isArray(spec.subGroups) && spec.subGroups.length > 0) {
      container.className = 'space-y-2.5';
      const usedIds = new Set();
      let subGroupHiddenCount = 0;
      let subGroupHasOverflow = false;
      spec.subGroups.forEach(sg => {
        const sgSet = new Set(sg.ids || []);
        const sgEntries = filteredVisible.filter(e => sgSet.has(e.item.id));
        if (!sgEntries.length) return;
        sgEntries.forEach(e => usedIds.add(e.item.id));
        const sgLimit = (genreFilter === 'all' && sg.limit > 0) ? sg.limit : 0;
        let sgRender = sgEntries;
        if (sgLimit > 0 && sgEntries.length > sgLimit) {
          subGroupHasOverflow = true;
          if (!isExpanded) {
            const kept = [];
            sgEntries.forEach((entry, idx) => {
              if (idx < sgLimit || entry.isSelected) kept.push(entry);
            });
            subGroupHiddenCount += sgEntries.length - kept.length;
            sgRender = kept;
          }
        }
        const wrap = document.createElement('div');
        const lbl = document.createElement('div');
        lbl.className = 'text-[10px] font-bold text-slate-500 mb-1';
        lbl.textContent = sg.label;
        const grid = document.createElement('div');
        grid.className = useTile ? 'grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2' : 'flex flex-wrap gap-1.5';
        sgRender.forEach(entry => renderOneChip(grid, entry));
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
      if (genreFilter === 'all' && (subGroupHiddenCount > 0 || (isExpanded && subGroupHasOverflow))) {
        const toggleBtn = document.createElement('button');
        toggleBtn.type = 'button';
        toggleBtn.className = 'w-full mt-0.5 py-1.5 px-3 rounded-lg border border-dashed border-slate-300 bg-slate-50/70 hover:bg-slate-100 text-[11px] font-semibold text-slate-600 transition-colors';
        toggleBtn.textContent = isExpanded
          ? '▲ 定番の選択肢のみに戻す'
          : `＋ 他のバリエーション（あと ${subGroupHiddenCount} 個）を見る`;
        toggleBtn.addEventListener('click', () => {
          if (isExpanded) expandedChipGroups.delete(containerId);
          else expandedChipGroups.add(containerId);
          renderChangedCategories();
        });
        container.appendChild(toggleBtn);
      }
    } else {
      renderedList.forEach(entry => renderOneChip(container, entry));
    }

    if (!Array.isArray(spec.subGroups) && limit > 0 && (hiddenCount > 0 || (isExpanded && visibleItems.length > limit))) {
      const toggleBtn = document.createElement('button');
      toggleBtn.type = 'button';
      toggleBtn.className = `${useTile ? 'col-span-full' : 'w-full'} mt-0.5 py-1.5 px-3 rounded-lg border border-dashed border-slate-300 bg-slate-50/70 hover:bg-slate-100 text-[11px] font-semibold text-slate-600 transition-colors`;
      toggleBtn.textContent = isExpanded
        ? '▲ 定番の選択肢のみに戻す'
        : `＋ 他のバリエーション（あと ${hiddenCount} 個）を見る`;
      toggleBtn.addEventListener('click', () => {
        if (isExpanded) expandedChipGroups.delete(containerId);
        else expandedChipGroups.add(containerId);
        renderChangedCategories();
      });
      container.appendChild(toggleBtn);
    }
  }

  function renderChangedCategories({ forceAll = false } = {}) {
    const config = getConfig();
    const state = getState();
    const rev = ctx.getConfigRevision();
    let updatedCount = 0;

    CHIP_GROUP_SPECS.forEach(spec => {
      const cat = config.categories[spec.catKey];
      if (!cat) return;
      const genreFilter = spec.genreKey ? (activeGenres[spec.genreKey] || 'all') : 'all';
      const sig = computeChipGroupSignature({
        spec,
        state,
        cat,
        configRevision: rev,
        isExpanded: expandedChipGroups.has(spec.containerId),
        genreFilter
      });
      if (!forceAll && signatureCache.get(spec.containerId) === sig) {
        return;
      }
      renderChips(spec);
      signatureCache.set(spec.containerId, sig);
      updatedCount++;
    });

    return updatedCount;
  }

  const PROVISIONAL_LABELS = {
    linework: '線', shadingBoundary: '塗り境界', proportion: '頭身',
    finishing: '仕上げ', lighting: '照明', foreground: '手前ボケ',
    expression: '表情', pose: 'ポーズ', gaze: '視線',
    composition: '構図', negativeSpace: '余白', viewerDistance: '距離感',
    motionCue: '動き', mangaMarks: '漫符', candidGaze: '目線外し'
  };
  const ACTING_PROV_KEYS = new Set(['expression', 'pose', 'gaze', 'composition', 'negativeSpace', 'viewerDistance', 'motionCue', 'mangaMarks', 'candidGaze']);

  const VD_CARD_ACTIVE = {
    story: 'text-left p-2.5 rounded-xl border-2 border-blue-600 bg-blue-600 text-white shadow-sm transition-all',
    talk: 'text-left p-2.5 rounded-xl border-2 border-rose-600 bg-rose-600 text-white shadow-sm transition-all',
    pov: 'text-left p-2.5 rounded-xl border-2 border-indigo-600 bg-indigo-600 text-white shadow-sm transition-all'
  };
  const VD_CARD_INACTIVE = 'text-left p-2.5 rounded-xl border border-indigo-200/80 bg-white text-slate-800 hover:bg-indigo-50/70 hover:border-indigo-300 transition-all';
  const VD_PILL_ACTIVE = {
    story: 'inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold bg-blue-600 border border-blue-600 text-white shadow-sm transition-all',
    talk: 'inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold bg-rose-600 border border-rose-600 text-white shadow-sm transition-all',
    pov: 'inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold bg-indigo-600 border border-indigo-600 text-white shadow-sm transition-all'
  };
  const VD_PILL_INACTIVE = 'inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-white border border-indigo-200 text-indigo-900 hover:bg-indigo-100 transition-all';

  function selectViewerDistanceMode(modeId) {
    const appState = getState();
    const nextModeId = (!modeId || appState.viewerDistance === modeId) ? '' : modeId;
    ctx.pushHistory();
    const res = applyViewerDistanceModeCore(appState, nextModeId);
    ctx.setState(res.nextState);
    ctx.renderAll();

    const guideMsg = buildViewerDistanceGuideMessage(nextModeId);
    if (guideMsg) {
      ctx.setGuideMood(guideMsg.mood, guideMsg.text, guideMsg.label);
    }

    if (!nextModeId) {
      ctx.showToast('距離感モードを解除しました（現在の視線・構図は保持）');
      return;
    }

    const notes = [];
    if (res.dnaCompLocked) notes.push('構図はJSON固定を維持');
    if (res.removedConflictPoses.length > 0) {
      notes.push(`視線と競合するポーズ${res.removedConflictPoses.length}件を外しました`);
    }
    if (res.appliedKeys.length > 0) {
      notes.push(`${res.appliedKeys.map(k => PROVISIONAL_LABELS[k] || k).join('・')}を仮セット`);
    }
    const base = `${res.mode.label}に切り替えました（キャラ・衣装・背景は維持）`;
    ctx.showToast(notes.length ? `${base}／${notes.join('・')}` : base);
  }

  function renderViewerDistanceUI() {
    const appState = getState();
    const config = getConfig();
    const activeId = appState.viewerDistance || '';
    const activeMode = getViewerDistanceMode(activeId);

    const statusBadge = document.getElementById('viewer-distance-status-badge');
    const clearBtn = document.getElementById('btn-clear-viewer-distance');
    if (statusBadge) {
      if (activeMode) {
        statusBadge.textContent = `${activeMode.icon} ${activeMode.shortLabel} 適用中`;
        statusBadge.className = 'text-[10px] font-bold px-2 py-0.5 rounded-full bg-indigo-600 text-white';
      } else {
        statusBadge.textContent = '未選択（手動）';
        statusBadge.className = 'text-[10px] font-semibold px-2 py-0.5 rounded-full bg-white border border-indigo-200 text-indigo-700';
      }
    }
    if (clearBtn) clearBtn.classList.toggle('hidden', !activeMode);

    const cardsEl = document.getElementById('viewer-distance-cards');
    if (cardsEl) {
      cardsEl.innerHTML = '';
      VIEWER_DISTANCE_MODES.forEach(mode => {
        const isActive = mode.id === activeId;
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.setAttribute('aria-pressed', isActive ? 'true' : 'false');
        btn.className = isActive ? (VD_CARD_ACTIVE[mode.id] || VD_CARD_INACTIVE) : VD_CARD_INACTIVE;
        btn.innerHTML = `
          <div class="flex items-center justify-between gap-1.5">
            <span class="text-xs font-bold leading-tight">${escapeHtml(mode.icon)} ${escapeHtml(mode.shortLabel)}</span>
            <span class="text-[9px] font-semibold px-1.5 py-0.5 rounded ${isActive ? 'bg-white/20 text-white' : 'bg-indigo-50 text-indigo-700'} shrink-0">${escapeHtml(isActive ? '選択中' : '切替')}</span>
          </div>
          <div class="text-[10px] mt-1 ${isActive ? 'text-white/90' : 'text-slate-500'}">${escapeHtml(mode.useCase)}</div>
          <div class="text-[10px] mt-1 font-medium ${isActive ? 'text-white/95' : 'text-indigo-700'}">${escapeHtml(mode.summaryBadge)}</div>
        `;
        btn.addEventListener('click', () => selectViewerDistanceMode(mode.id));
        cardsEl.appendChild(btn);
      });
    }

    const pillsEl = document.getElementById('block2-viewer-distance-pills');
    if (pillsEl) {
      pillsEl.innerHTML = '';
      VIEWER_DISTANCE_MODES.forEach(mode => {
        const isActive = mode.id === activeId;
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.title = `${mode.label}：${mode.desc}`;
        btn.setAttribute('aria-pressed', isActive ? 'true' : 'false');
        btn.className = isActive ? (VD_PILL_ACTIVE[mode.id] || VD_PILL_INACTIVE) : VD_PILL_INACTIVE;
        btn.textContent = `${mode.icon} ${mode.shortLabel}`;
        btn.addEventListener('click', () => selectViewerDistanceMode(mode.id));
        pillsEl.appendChild(btn);
      });
    }

    const quickPanel = document.getElementById('viewer-distance-quick-panel');
    const quickSummary = document.getElementById('viewer-distance-quick-summary');
    const quickGroups = document.getElementById('viewer-distance-quick-groups');
    if (!quickPanel || !quickSummary || !quickGroups) return;

    quickPanel.classList.toggle('hidden', !activeMode);
    if (!activeMode) return;

    const gazeLbl = appState.gaze ? findLabel('gaze', appState.gaze) : '未指定';
    const compLbls = (appState.composition || []).map(id => findLabel('composition', id)).filter(Boolean);
    const nsLbl = appState.negativeSpace ? findLabel('negativeSpace', appState.negativeSpace) : 'なし';
    const candidTxt = appState.candidGaze ? '目線外しON' : '目線外しOFF';
    quickSummary.textContent = `現在：${candidTxt} ／ 視線：${gazeLbl} ／ 構図：${compLbls.length ? compLbls.join('・') : '未指定'} ／ 余白：${nsLbl}`;

    quickGroups.innerHTML = '';
    activeMode.quickGroups.forEach(group => {
      const cat = config.categories[group.catKey];
      if (!cat) return;
      const itemMap = new Map((cat.items || []).map(it => [it.id, it]));
      const row = document.createElement('div');
      row.className = 'flex flex-wrap items-center gap-1.5';
      const lbl = document.createElement('span');
      lbl.className = 'text-[10px] font-bold text-indigo-800 shrink-0 mr-0.5';
      lbl.textContent = `${group.label}:`;
      row.appendChild(lbl);

      group.ids.forEach(id => {
        const item = itemMap.get(id);
        if (!item || (item.extendedOnly && !appState.extendedMode)) return;
        const val = appState[group.stateKey];
        const isSel = cat.multi ? (Array.isArray(val) && val.includes(id)) : (val === id);
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.title = item.desc || item.tag || '';
        btn.setAttribute('aria-pressed', isSel ? 'true' : 'false');
        btn.className = isSel
          ? 'px-2 py-0.5 rounded-md text-[10px] font-bold bg-indigo-600 border border-indigo-600 text-white shadow-sm transition-all'
          : 'px-2 py-0.5 rounded-md text-[10px] font-medium bg-white border border-indigo-200 text-slate-700 hover:bg-indigo-100 transition-all';
        btn.textContent = `${isSel ? '✓ ' : ''}${item.label}`;
        btn.addEventListener('click', () => {
          applyCategorySelection(group.catKey, group.stateKey, item, !cat.multi);
        });
        row.appendChild(btn);
      });
      quickGroups.appendChild(row);
    });
  }

  function updateProvisionalBar() {
    const appState = getState();
    const keys = Object.keys(appState.provisionalKeys || {}).filter(k => appState.provisionalKeys[k]);
    const bar = document.getElementById('provisional-bar');
    const txt = document.getElementById('provisional-bar-text');
    if (bar && txt) {
      if (keys.length === 0) {
        bar.classList.add('hidden');
      } else {
        bar.classList.remove('hidden');
        txt.textContent = `仮セット中（${keys.map(k => PROVISIONAL_LABELS[k] || k).join('・')}）`;
      }
    }

    const actBar = document.getElementById('acting-provisional-bar');
    const actTxt = document.getElementById('acting-provisional-text');
    if (actBar && actTxt) {
      const actKeys = keys.filter(k => ACTING_PROV_KEYS.has(k));
      if (actKeys.length === 0) {
        actBar.classList.add('hidden');
      } else {
        actBar.classList.remove('hidden');
        actTxt.textContent = `演技コンボ仮セット中（${actKeys.map(k => PROVISIONAL_LABELS[k] || k).join('・')}）`;
      }
    }
  }

  function renderActingCombos() {
    const container = document.getElementById('acting-combo-chips');
    if (!container) return;
    const appState = getState();
    container.innerHTML = '';
    ACTING_COMBOS.forEach(combo => {
      const isMatched = Object.entries(combo.updates || {}).every(([key, val]) => {
        if (Array.isArray(val)) {
          if (val.length === 0) return true;
          const cur = Array.isArray(appState[key]) ? appState[key] : [];
          return val.every(id => cur.includes(id));
        }
        if (val === '' || val === false) return true;
        return appState[key] === val;
      });
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.title = combo.desc;
      btn.setAttribute('aria-pressed', isMatched ? 'true' : 'false');
      btn.className = isMatched
        ? 'inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold bg-rose-600 border border-rose-600 text-white shadow-sm transition-all'
        : 'inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-white border border-rose-200 text-rose-900 hover:bg-rose-100 hover:border-rose-300 transition-all';
      btn.textContent = `${combo.icon} ${combo.label}`;
      btn.addEventListener('click', () => {
        const applied = applyStandardSet(combo.updates, combo.label);
        const st = getState();
        if (st.viewerDistance && shouldDetachViewerDistance(st)) {
          st.viewerDistance = '';
          ctx.renderAll();
        }
        if (applied > 0) {
          const guideMsg = buildActingComboGuideMessage(combo);
          if (guideMsg) ctx.setGuideMood(guideMsg.mood, guideMsg.text, guideMsg.label);
        }
      });
      container.appendChild(btn);
    });
  }

  function renderCustomSheetExpressionUI() {
    const box = document.getElementById('custom-sheet-expr-box');
    const countEl = document.getElementById('custom-sheet-expr-count');
    const chipsContainer = document.getElementById('chips-custom-sheet-expr');
    if (!box) return;

    const appState = getState();
    const config = getConfig();
    const mode = appState.sheetMode;
    const active = (mode === 'sm3' || mode === 'sm4');
    box.classList.toggle('hidden', !active);
    if (!active) return;

    const maxCount = mode === 'sm3' ? 3 : 6;
    const exprItems = ((config.categories && config.categories.expression && config.categories.expression.items) || [])
      .filter(it => !it.extendedOnly || appState.extendedMode);
    const validIdSet = new Set(exprItems.map(it => it.id));
    if (!Array.isArray(appState.customSheetExpressions)) appState.customSheetExpressions = [];
    const current = [...new Set(appState.customSheetExpressions)].filter(id => validIdSet.has(id)).slice(0, maxCount);
    const currentSet = new Set(current);

    if (countEl) {
      if (current.length === 0) {
        countEl.textContent = '標準おまかせ';
      } else if (mode === 'sm3') {
        countEl.textContent = current.length === 3
          ? 'カスタム3種を反映中'
          : `${current.length}/3種選択（3つ選ぶと反映）`;
      } else {
        countEl.textContent = current.length >= 2
          ? `カスタム${current.length}/6種を反映中`
          : '1/6種選択（2つ以上で反映）';
      }
    }

    document.querySelectorAll('.sheet-expr-preset-btn').forEach(btn => {
      const presetKey = btn.dataset.sheetExprPreset;
      const preset = EXPRESSION_SHEET_SETS[presetKey];
      const targetIds = preset ? preset.ids.slice(0, maxCount) : [];
      const isMatch = Boolean(
        targetIds.length > 0 &&
        targetIds.length === current.length &&
        targetIds.every((id, idx) => current[idx] === id)
      );
      btn.setAttribute('aria-pressed', isMatch ? 'true' : 'false');
      btn.className = isMatch
        ? 'sheet-expr-preset-btn px-2 py-0.5 rounded-md bg-blue-600 border border-blue-600 text-white text-[10px] font-bold transition-colors'
        : 'sheet-expr-preset-btn px-2 py-0.5 rounded-md bg-white border border-blue-200 text-blue-800 hover:bg-blue-100 text-[10px] font-semibold transition-colors';
    });

    if (chipsContainer) {
      chipsContainer.innerHTML = '';
      exprItems.forEach(item => {
        const isOn = currentSet.has(item.id);
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.setAttribute('aria-pressed', isOn ? 'true' : 'false');
        btn.className = isOn
          ? 'px-2 py-1 rounded-lg bg-blue-600 border border-blue-600 text-white text-[11px] font-semibold shadow-sm transition-all'
          : 'px-2 py-1 rounded-lg bg-white border border-blue-200 text-slate-700 hover:bg-blue-50 text-[11px] font-medium transition-all';
        btn.textContent = `${isOn ? '✓ ' : ''}${item.label}`;
        btn.addEventListener('click', () => {
          const st = getState();
          const list = Array.isArray(st.customSheetExpressions) ? [...st.customSheetExpressions] : [];
          const idx = list.indexOf(item.id);
          if (idx >= 0) {
            ctx.pushHistory();
            list.splice(idx, 1);
            st.customSheetExpressions = list;
          } else {
            if (list.length >= maxCount) {
              ctx.showToast(`このシート形式では最大${maxCount}種まで選べます`, 'error');
              return;
            }
            ctx.pushHistory();
            list.push(item.id);
            st.customSheetExpressions = list;
          }
          st.manualEdited = false;
          ctx.renderAll();
        });
        chipsContainer.appendChild(btn);
      });
    }
  }

  function updateStyleEffectGuide() {
    const el = document.getElementById('style-effect-text');
    if (!el) return;
    const config = getConfig();
    const appState = getState();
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
    el.innerHTML = parts.length === 0
      ? '上の画風ボタンを押すと、選んだ塗りがどんな仕上がりになるかここに解説が表示されます。'
      : parts.join('<br>');
  }

  function updateLightingEffectGuide() {
    const el = document.getElementById('lighting-effect-text');
    if (!el) return;
    const config = getConfig();
    const appState = getState();
    const parts = [];
    (appState.lighting || []).forEach(lid => {
      const lt = (config.categories.lighting.items || []).find(i => i.id === lid);
      if (lt && lt.desc) parts.push(`<strong>${escapeHtml(lt.label)}：</strong>${escapeHtml(lt.desc)}`);
    });
    (appState.texture || []).forEach(tid => {
      const tx = (config.categories.texture.items || []).find(i => i.id === tid);
      if (tx && tx.desc) parts.push(`<strong>質感（${escapeHtml(tx.label)}）：</strong>${escapeHtml(tx.desc)}`);
    });
    el.innerHTML = parts.length === 0
      ? '上のライティングを選ぶと、光の当たり方や雰囲気の変化がここに表示されます。'
      : parts.join('<br>');
  }

  function updateOutfitComboPreview() {
    const comboPreviewEl = document.getElementById('outfit-combo-preview');
    if (!comboPreviewEl) return;
    const appState = getState();
    const colorLbl = appState.outfitColor ? findLabel('outfitColor', appState.outfitColor) : '';
    const outfitLbl = appState.outfit ? findLabel('outfit', appState.outfit) : '';
    if (colorLbl && outfitLbl) {
      comboPreviewEl.textContent = `現在：${colorLbl} ＋ ${outfitLbl}`;
    } else if (colorLbl) {
      comboPreviewEl.textContent = `現在：${colorLbl}の服（衣装なしでも反映OK）`;
    } else if (outfitLbl) {
      comboPreviewEl.textContent = `現在：${outfitLbl}（色はお好みで）`;
    } else {
      comboPreviewEl.textContent = '例：「赤」を選ぶだけで赤い服になります';
    }
  }

  function countSelectedValues(keys) {
    const appState = getState();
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
    const appState = getState();
    const animeCntEl = document.getElementById('hair-anime-count');
    if (animeCntEl) {
      const cnt = (appState.hairAnime || []).length;
      animeCntEl.textContent = `${cnt}件選択中`;
      animeCntEl.classList.toggle('hidden', cnt === 0);
    }
    setBadgeCount('badge-hair-detail', countSelectedValues(['hairArrange', 'hairTexture', 'hairAnime']));
    setBadgeCount('badge-face-detail', countSelectedValues(['eyelashShape', 'eyelashColor', 'eyePupil', 'eyebrowShape', 'mouthMakeup']));
    setBadgeCount('badge-body-detail', countSelectedValues(['skinTone', 'skinTexture', 'skinBlush', 'bodyParts', 'facialHair', 'charTraits', 'bodySide']));
    setBadgeCount('badge-action-mood', countSelectedValues(['gaze', 'motionCue']));
    const outfitCntEl = document.getElementById('outfit-custom-count');
    if (outfitCntEl) {
      const oc = (appState.outfitParts?.length || 0) + (appState.outfitBottom?.length || 0) + (appState.outfitGear?.length || 0) + (appState.outfitMaterial?.length || 0) + (appState.outfitColorPattern ? 1 : 0) + (appState.colorPalette ? 1 : 0);
      outfitCntEl.textContent = `${oc}件選択中`;
      outfitCntEl.classList.toggle('hidden', oc === 0);
    }
  }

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
    const appState = getState();
    const b1 = summarizeBlockKeys([
      ['style', appState.style], ['deliverable', appState.deliverable],
      ['linework', appState.linework], ['shadingBoundary', appState.shadingBoundary],
      ['proportion', appState.proportion], ['finishing', appState.finishing]
    ]);
    if (isDnaAxisLocked(appState.styleDna, 'style')) b1.unshift('JSON固定中');
    setBlockSummaryText(1, b1, appState.styleExtra?.trim() ? 1 : 0);

    if (appState.step === 1) {
      const b2s1 = summarizeBlockKeys([['sheetMode', appState.sheetMode]]);
      let modeTag = '固定服';
      if (appState.step1OutfitMode === 'selected') {
        const oLbl = appState.outfit ? findLabel('outfit', appState.outfit) : '';
        const cLbl = appState.outfitColor ? findLabel('outfitColor', appState.outfitColor) : '';
        if (oLbl && cLbl) modeTag = `衣装: ${cLbl}の${oLbl}`;
        else if (oLbl) modeTag = `衣装: ${oLbl}`;
        else if (cLbl) modeTag = `衣装: ${cLbl}の服`;
        else modeTag = '衣装: 未選択';
      }
      b2s1.push(modeTag);
      setBlockSummaryText(2, b2s1, 0);
    } else {
      const b2 = summarizeBlockKeys([
        ['composition', appState.composition], ['lens', appState.lens],
        ['negativeSpace', appState.negativeSpace], ['aspectRatio', appState.aspectRatio]
      ]);
      const vdMode = getViewerDistanceMode(appState.viewerDistance);
      if (vdMode) b2.unshift(`距離感:${vdMode.shortLabel}`);
      if (isDnaAxisLocked(appState.styleDna, 'composition')) b2.unshift('JSON固定中');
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
    const vdModeB4 = getViewerDistanceMode(appState.viewerDistance);
    if (vdModeB4) b4.unshift(`距離感:${vdModeB4.shortLabel}`);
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
      if (isDnaAxisLocked(appState.styleDna, 'lighting')) b5.unshift('光JSON固定');
      setBlockSummaryText(5, b5, (appState.bgExtra?.trim() ? 1 : 0) + (appState.atmosphereFilter ? 1 : 0));
    }
  }

  function updateStep1OutfitUI() {
    const appState = getState();
    const config = getConfig();
    const mode = appState.step1OutfitMode || 'fixed';
    document.querySelectorAll('input[name="step1_outfit_mode"]').forEach(r => {
      r.checked = (r.value === mode);
      const card = r.closest('.step1-outfit-card');
      if (card) {
        card.className = r.checked
          ? 'step1-outfit-card flex items-start gap-2 p-2.5 rounded-xl border-2 border-indigo-500 bg-indigo-50/70 cursor-pointer select-none transition-colors'
          : 'step1-outfit-card flex items-start gap-2 p-2.5 rounded-xl border border-slate-200 bg-slate-50/70 hover:bg-white cursor-pointer select-none transition-colors';
      }
    });
    const infoBox = document.getElementById('step1-outfit-selected-info');
    const labelEl = document.getElementById('step1-outfit-label');
    if (infoBox && labelEl) {
      infoBox.classList.toggle('hidden', mode !== 'selected');
      const found = (config.categories.outfit?.items || []).find(i => i.id === appState.outfit);
      const colorItem = (config.categories.outfitColor?.items || []).find(i => i.id === appState.outfitColor);
      const hasCustom = Boolean(
        found || colorItem ||
        (appState.outfitParts && appState.outfitParts.length) ||
        (appState.outfitBottom && appState.outfitBottom.length) ||
        (appState.outfitGear && appState.outfitGear.length) ||
        (appState.outfitMaterial && appState.outfitMaterial.length)
      );
      if (hasCustom) {
        let oLabel = 'カスタム衣装パーツ';
        if (found && colorItem) oLabel = `${colorItem.label}の${found.label}`;
        else if (colorItem) oLabel = `${colorItem.label}の服`;
        else if (found) oLabel = found.label;
        labelEl.textContent = `現在の衣装: ${oLabel}`;
        infoBox.className = 'flex flex-wrap items-center justify-between gap-2 text-[11px] px-3 py-2 rounded-xl border bg-indigo-50 border-indigo-200 text-indigo-900 transition-colors';
      } else {
        labelEl.textContent = '⚠ 衣装がまだ未選択です（いまは固定服で出力中）';
        infoBox.className = 'flex flex-wrap items-center justify-between gap-2 text-[11px] px-3 py-2 rounded-xl border bg-amber-50 border-amber-300 text-amber-900 transition-colors';
      }
    }
    const sheetNotice = document.getElementById('sheet-mode-extract-notice');
    if (sheetNotice) {
      const ex = appState.extractSteps || { 1: true, 2: true, 3: true };
      const shouldShow = !(appState.duo && appState.duo.enabled) && appState.step === 1 && Boolean(appState.sheetMode) && Boolean(ex[2] || ex[3]);
      sheetNotice.classList.toggle('hidden', !shouldShow);
    }
  }

  function renderAllSnippets() {
    const config = getConfig();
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
          ctx.pushHistory();
          const appState = getState();
          const cur = (appState[key] || '').trim();
          const parts = cur ? cur.split(/[,、]/).map(s => s.trim()).filter(Boolean) : [];
          if (!parts.includes(phrase)) parts.push(phrase);
          appState[key] = parts.join(', ');
          const inp = document.getElementById(inputId);
          if (inp) inp.value = appState[key];
          appState.manualEdited = false;
          ctx.renderPromptOutput();
        });
        const delBtn = document.createElement('button');
        delBtn.type = 'button';
        delBtn.className = 'px-1 py-0.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors';
        delBtn.textContent = '×';
        delBtn.title = 'よく使うフレーズから削除';
        delBtn.addEventListener('click', () => {
          config.snippets[key].splice(idx, 1);
          ctx.saveConfig();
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
        const inp = document.getElementById(inputId);
        const val = (inp?.value || '').trim();
        if (!val) return ctx.showToast('保存したいフレーズを入力欄に入れてください', 'error');
        if (!config.snippets[key].includes(val)) {
          config.snippets[key].push(val);
          ctx.saveConfig();
          renderAllSnippets();
          ctx.showToast(`「${val}」をよく使うフレーズに保存しました`);
        } else {
          ctx.showToast('すでに登録されています');
        }
      });
      container.appendChild(saveBtn);
    });
  }

  function bindEvents() {
    const btnStyleStd = document.getElementById('btn-apply-style-standard');
    if (btnStyleStd) {
      btnStyleStd.addEventListener('click', () => {
        const appState = getState();
        if (!appState.style) {
          ctx.showToast('先に画風を1つ選択してください');
          return;
        }
        const preset = STANDARD_STYLE_MAP[appState.style];
        if (!preset) {
          ctx.showToast('この画風のおすすめセットは未定義です');
          return;
        }
        const stItem = (getConfig().categories.style.items || []).find(i => i.id === appState.style);
        applyStandardSet(preset, stItem ? stItem.label : '画風');
      });
    }

    const btnBgStd = document.getElementById('btn-apply-bg-standard');
    if (btnBgStd) {
      btnBgStd.addEventListener('click', () => {
        const appState = getState();
        if (!appState.background) {
          ctx.showToast('先に背景を1つ選択してください');
          return;
        }
        const bgItem = (getConfig().categories.background.items || []).find(i => i.id === appState.background);
        const preset = (bgItem && STANDARD_BG_GENRE_MAP[bgItem.genre]) || { lighting: ['lt5'], foreground: '' };
        if (appState.whiteBg) {
          appState.whiteBg = false;
          ctx.setWhiteBgManualOverride(true);
        }
        applyStandardSet(preset, bgItem ? bgItem.label : '背景');
      });
    }

    const confirmProvisional = () => {
      const appState = getState();
      appState.provisionalKeys = {};
      appState.provisionalPrev = {};
      ctx.renderAll();
      ctx.showToast('仮セットの項目をすべて確定しました');
    };
    const clearProvisional = () => {
      ctx.pushHistory();
      const appState = getState();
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
      ctx.renderAll();
      ctx.showToast('仮セットを元の状態に戻しました');
    };

    const btnClearVd = document.getElementById('btn-clear-viewer-distance');
    if (btnClearVd) {
      btnClearVd.addEventListener('click', () => selectViewerDistanceMode(''));
    }

    const btnSwitchStep1 = document.getElementById('btn-switch-extract-step1');
    if (btnSwitchStep1) {
      btnSwitchStep1.addEventListener('click', () => {
        ctx.pushHistory();
        const appState = getState();
        appState.extractSteps = { 1: true, 2: false, 3: false };
        appState.manualEdited = false;
        ctx.renderAll();
        ctx.showToast('プロンプト抽出範囲を「①のみ」に切り替えました');
      });
    }

    const btnConfirmProv = document.getElementById('btn-confirm-provisional');
    if (btnConfirmProv) btnConfirmProv.addEventListener('click', confirmProvisional);
    const btnClearProv = document.getElementById('btn-clear-provisional');
    if (btnClearProv) btnClearProv.addEventListener('click', clearProvisional);
    const btnConfirmActProv = document.getElementById('btn-confirm-acting-provisional');
    if (btnConfirmActProv) btnConfirmActProv.addEventListener('click', confirmProvisional);
    const btnClearActProv = document.getElementById('btn-clear-acting-provisional');
    if (btnClearActProv) btnClearActProv.addEventListener('click', clearProvisional);

    document.querySelectorAll('.sheet-expr-preset-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const preset = EXPRESSION_SHEET_SETS[btn.dataset.sheetExprPreset];
        if (!preset) return;
        const appState = getState();
        const maxCount = appState.sheetMode === 'sm3' ? 3 : 6;
        ctx.pushHistory();
        appState.customSheetExpressions = preset.ids.slice(0, maxCount);
        appState.manualEdited = false;
        ctx.renderAll();
        ctx.showToast(
          appState.sheetMode === 'sm3'
            ? `「${preset.label}」の先頭3種を表情パネルに設定しました`
            : `「${preset.label}」を表情パネルに設定しました`
        );
      });
    });

    const btnResetSheetExpr = document.getElementById('btn-reset-sheet-expr');
    if (btnResetSheetExpr) {
      btnResetSheetExpr.addEventListener('click', () => {
        ctx.pushHistory();
        const appState = getState();
        appState.customSheetExpressions = [];
        appState.manualEdited = false;
        ctx.renderAll();
        ctx.showToast('表情パネルを標準おまかせに戻しました');
      });
    }

    const bindGenreTabs = (selector, genreKey, dataKey, activeClass, inactiveClass) => {
      const buttons = document.querySelectorAll(selector);
      buttons.forEach(btn => {
        btn.addEventListener('click', () => {
          activeGenres[genreKey] = btn.dataset[dataKey];
          buttons.forEach(b => {
            b.className = b === btn ? activeClass : inactiveClass;
          });
          renderChangedCategories();
        });
      });
    };

    bindGenreTabs(
      '.pose-genre-btn',
      'pose',
      'poseGenre',
      'pose-genre-btn px-2 py-0.5 rounded-md font-semibold bg-rose-600 text-white',
      'pose-genre-btn px-2 py-0.5 rounded-md font-medium bg-slate-100 text-slate-600 hover:bg-slate-200'
    );
    bindGenreTabs(
      '.outfit-genre-btn',
      'outfit',
      'outfitGenre',
      'outfit-genre-btn px-2 py-0.5 rounded-md font-semibold bg-rose-600 text-white',
      'outfit-genre-btn px-2 py-0.5 rounded-md font-medium bg-slate-100 text-slate-600 hover:bg-slate-200'
    );
    bindGenreTabs(
      '.bg-genre-btn',
      'background',
      'bgGenre',
      'bg-genre-btn px-2 py-0.5 rounded-md font-semibold bg-emerald-600 text-white',
      'bg-genre-btn px-2 py-0.5 rounded-md font-medium bg-slate-100 text-slate-600 hover:bg-slate-200'
    );
    bindGenreTabs(
      '.held-item-genre-btn',
      'heldItem',
      'heldGenre',
      'held-item-genre-btn px-2 py-0.5 rounded-md font-semibold bg-rose-600 text-white',
      'held-item-genre-btn px-2 py-0.5 rounded-md font-medium bg-slate-100 text-slate-600 hover:bg-slate-200'
    );
  }

  return {
    applyCategorySelection,
    renderChangedCategories,
    updateProvisionalBar,
    renderViewerDistanceUI,
    renderActingCombos,
    renderCustomSheetExpressionUI,
    updateStyleEffectGuide,
    updateLightingEffectGuide,
    updateOutfitComboPreview,
    updateDetailCountBadges,
    updateBlockSummaries,
    updateStep1OutfitUI,
    renderAllSnippets,
    bindEvents
  };
}
