import {
  APP_VERSION,
  STORAGE_KEY,
  RECORDS_STORAGE_KEY,
  DRAFT_STORAGE_KEY,
  NEGATIVE_PACKS,
  DEFAULT_CONFIG
} from './data/defaultConfig.js';
import { hairSvg, outfitSvg, miniSvg, poseSvg, eyeSvg, faceSvg, bgSvg } from './data/svgHelpers.js';
import {
  COLOR_HEX_MAP,
  diagnoseHarmony,
  resolveColorBalancePalette
} from './modules/colorHarmony.js';
import {
  STYLE_DNA_LIBRARY_KEY,
  STYLE_DNA_SAMPLE_JSON,
  defaultStyleDnaLocks,
  normalizeStyleDna,
  isDnaAxisLocked,
  getActiveDnaAxesLabels,
  parseStyleDnaJson,
  mapRawAspectRatioToId,
  compileStyleDnaCore,
  autoNameFromDna
} from './modules/styleDna.js';
import {
  getActiveNegativePackIds as getActiveNegativePackIdsCore,
  computeNegativePackToggle
} from './modules/negativePacks.js';
import {
  COMPATIBILITY_CONFLICTS,
  STANDARD_STYLE_MAP,
  STANDARD_BG_GENRE_MAP,
  getConflictReasonForState,
  getActiveConflictsForState
} from './modules/compatibility.js';
import { parseReversePrompt } from './modules/reverseImport.js';
import { generateSpecCardCanvas } from './modules/specCardExporter.js';
import { searchCatalogItems } from './modules/searchHelper.js';
import {
  GUIDE_MOOD_LABELS,
  GUIDE_TIPS,
  buildSelectionGuideMessage,
  buildToggleGuideMessage,
  buildDialectGuideMessage
} from './modules/guideCompanion.js';
import {
  ATMOSPHERE_FILTERS,
  findLabelFromConfig,
  findRawTagFromConfig,
  findTagFromConfig,
  buildJapaneseRecipeCore,
  getStep1PartsCore,
  getOutfitPartsArrayCore,
  getEffectiveNegativeTextCore,
  buildPromptBlocksCore,
  buildPatchPromptDataCore,
  evaluatePromptLintCore
} from './modules/promptBuilder.js';
import {
  RECORDS_BACKUP_KEY,
  createBlankAppState,
  sanitizeImportedConfig,
  migrateLegacyHairState,
  migrateRecordArray,
  loadConfigFromStorage,
  saveConfigToStorage,
  loadRecordsFromStorage,
  saveRecordsToStorage,
  saveDraftToStorage,
  loadDraftFromStorage,
  loadStyleDnaLibraryFromStorage,
  saveStyleDnaLibraryToStorage,
  buildAutoRecordTitleCore
} from './modules/storage.js';
import {
  GACHA_AXES,
  MOOD_SCENE_PACKS,
  pickRandomItemFromConfig,
  pickRandomItemObjFromConfig,
  pickCompatibleIdForState,
  pickCompatibleHeldItemForState,
  runLockedCompatibleGachaCore
} from './modules/gacha.js';

// App State (core logic extracted to modules/storage.js, promptBuilder.js, gacha.js)
let config = loadConfig();
let appState = createBlankAppState(config.defaultNegative);
const BLANK_APP_STATE = JSON.parse(JSON.stringify(appState));

function loadConfig() {
  return loadConfigFromStorage();
}

let _storageWarnShown = false;
function notifyStorageError() {
  if (_storageWarnShown) return;
  _storageWarnShown = true;
  showToast('ブラウザ保存に失敗しました（容量上限・制限の可能性）。JSONバックアップをおすすめします', 'error');
}

function saveConfig() {
  if (!saveConfigToStorage(config)) {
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

function findLabel(catKey, id) {
  return findLabelFromConfig(config, catKey, id);
}

function buildJapaneseRecipe() {
  return buildJapaneseRecipeCore(appState, config);
}

function findRawTag(catKey, id) {
  return findRawTagFromConfig(config, catKey, id, appState.modelDialect || 'gemini_flux');
}

function findTag(catKey, id) {
  return findTagFromConfig(config, appState, catKey, id);
}

let activeOutfitGenre = 'all';
let activeBgGenre = 'all';
let activePoseGenre = 'all';
let activeHeldItemGenre = 'all';
const expandedChipGroups = new Set();

// Compatibility rules & maps extracted to modules/compatibility.js
function getConflictReason(catKey, itemId) {
  return getConflictReasonForState(appState, catKey, itemId);
}

function getActiveConflicts() {
  return getActiveConflictsForState(appState);
}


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
    wasAdded = Boolean(nextVal && nextVal === item.id);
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
  if (wasAdded) {
    const conflictReason = getConflictReason(catKey, item.id);
    const guideMsg = buildSelectionGuideMessage(catKey, item, { isAdded: true, conflictReason });
    if (guideMsg && typeof setGuideMood === 'function') {
      setGuideMood(guideMsg.mood, guideMsg.text, guideMsg.label);
    }
  }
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
  return getStep1PartsCore(appState, config);
}

function getOutfitPartsArray() {
  return getOutfitPartsArrayCore(appState, config);
}

function getEffectiveNegativeText() {
  return getEffectiveNegativeTextCore(appState);
}

function buildPromptBlocks() {
  return buildPromptBlocksCore(appState, config);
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
  const res = evaluatePromptLintCore(appState, config, text, wordCount);

  const slimBtn = document.getElementById('btn-slim-prompt');
  if (slimBtn) slimBtn.classList.toggle('hidden', !res.showSlimBtn);

  const fixBtn = document.getElementById('btn-fix-conflict');
  if (fixBtn) fixBtn.classList.toggle('hidden', !res.showFixBtn);

  if (res.status === 'conflict') {
    box.className = 'text-[11px] px-3 py-2 rounded-lg border flex items-start justify-between gap-2 bg-rose-50 border-rose-200 text-rose-800';
  } else if (res.status === 'warning') {
    box.className = 'text-[11px] px-3 py-2 rounded-lg border flex items-start justify-between gap-2 bg-amber-50 border-amber-200 text-amber-800';
  } else {
    box.className = 'text-[11px] px-3 py-2 rounded-lg border flex items-start justify-between gap-2 bg-emerald-50/70 border-emerald-200 text-emerald-800';
  }
  txt.textContent = res.message;

  const budgetSumEl = document.getElementById('token-budget-summary');
  const budgetDetEl = document.getElementById('token-budget-detail');
  if (budgetSumEl && budgetDetEl) {
    const b = res.budget;
    budgetSumEl.textContent = b.summaryText;
    budgetDetEl.innerHTML = `
      <div>推奨配分目安：媒体・絵柄・線質 20〜25% ・ 主被写体/構図 30〜35% ・ 衣装/素材 20% ・ 光/陰影/配色 15〜20% ・ 背景/レンズ 5〜10%</div>
      <div class="flex flex-wrap gap-1.5 pt-0.5">
        <span class="px-1.5 py-0.5 rounded bg-white border border-slate-200">3層分離: ${b.styleSelected ? 'OK' : '未選択'}</span>
        <span class="px-1.5 py-0.5 rounded bg-white border border-slate-200">品質語排除: ${b.qualityClean ? 'OK' : '要確認'}</span>
        <span class="px-1.5 py-0.5 rounded bg-white border border-slate-200">光源数: ${escapeHtml(b.lightingLabel)}</span>
        <span class="px-1.5 py-0.5 rounded bg-white border border-slate-200">比率: ${escapeHtml(b.aspectLabel)}</span>
        <span class="px-1.5 py-0.5 rounded bg-white border border-slate-200">引き算: ${b.subtractionOn ? 'ON' : 'OFF'}</span>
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
    const colorItem = (config.categories.outfitColor?.items || []).find(i => i.id === appState.outfitColor);
    const hasCustom = Boolean(found || colorItem || (appState.outfitParts && appState.outfitParts.length));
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
}
function buildPatchPromptData() {
  const targets = Array.from(document.querySelectorAll('.chk-patch-target:checked')).map(el => el.value);
  const note = (document.getElementById('input-patch-note')?.value || '').trim();
  return buildPatchPromptDataCore(appState, config, targets, note);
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
  return pickRandomItemFromConfig(config, catKey, { extendedMode: Boolean(appState.extendedMode) });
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
  renderChips('chips-outfit-color', 'outfitColor', 'outfitColor', 'bg-rose-600 border-rose-600 text-white', {
    radio: true,
    subGroups: [
      { label: '基本カラー（迷ったらここから）', ids: ['oc_red', 'oc_black', 'oc_white', 'oc_blue', 'oc_sky', 'oc_green', 'oc_yellow', 'oc_orange', 'oc_purple', 'oc_pink'] },
      { label: 'ニュアンス・くすみ・パステル色', ids: ['oc_charcoal', 'oc_ivory', 'oc_espresso', 'oc_olive', 'oc_navy', 'oc_burgundy', 'oc_pastel_pink', 'oc_dusty_pink', 'oc_powder_blue', 'oc_lavender', 'oc_sage', 'oc_antique_gold'] }
    ]
  });
  const comboPreviewEl = document.getElementById('outfit-combo-preview');
  if (comboPreviewEl) {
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
  renderHeldItemChips();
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
  const guideMsg = buildDialectGuideMessage(appState.modelDialect);
  if (guideMsg && typeof setGuideMood === 'function') setGuideMood(guideMsg.mood, guideMsg.text, guideMsg.label);
});

['main', 'accent'].forEach(kind => {
  const cap = kind === 'main' ? 'Main' : 'Accent';
  document.getElementById(`chk-hex-${kind}`).addEventListener('change', e => {
    appState[`hex${cap}Enabled`] = e.target.checked;
    appState.manualEdited = false;
    renderPromptOutput();
    const guideMsg = buildToggleGuideMessage(kind === 'main' ? 'hexMain' : 'hexAccent', e.target.checked);
    if (guideMsg && typeof setGuideMood === 'function') setGuideMood(guideMsg.mood, guideMsg.text, guideMsg.label);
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
  const guideMsg = buildToggleGuideMessage('candidGaze', e.target.checked);
  if (guideMsg && typeof setGuideMood === 'function') setGuideMood(guideMsg.mood, guideMsg.text, guideMsg.label);
});

document.getElementById('chk-auto-enrich').addEventListener('change', e => {
  appState.autoEnrich = e.target.checked;
  appState.manualEdited = false;
  renderPromptOutput();
  const guideMsg = buildToggleGuideMessage('autoEnrich', e.target.checked);
  if (guideMsg && typeof setGuideMood === 'function') setGuideMood(guideMsg.mood, guideMsg.text, guideMsg.label);
});

document.getElementById('chk-subtraction-mode').addEventListener('change', e => {
  appState.subtractionMode = e.target.checked;
  appState.manualEdited = false;
  renderPromptOutput();
  const guideMsg = buildToggleGuideMessage('subtractionMode', e.target.checked);
  if (guideMsg && typeof setGuideMood === 'function') setGuideMood(guideMsg.mood, guideMsg.text, guideMsg.label);
});

document.getElementById('chk-base-quality').addEventListener('change', e => {
  appState.baseQuality = e.target.checked;
  appState.manualEdited = false;
  renderPromptOutput();
  const guideMsg = buildToggleGuideMessage('baseQuality', e.target.checked);
  if (guideMsg && typeof setGuideMood === 'function') setGuideMood(guideMsg.mood, guideMsg.text, guideMsg.label);
});

document.getElementById('chk-white-bg').addEventListener('change', e => {
  whiteBgManualOverride = true;
  appState.whiteBg = e.target.checked;
  appState.manualEdited = false;
  renderAll();
  const guideMsg = buildToggleGuideMessage('whiteBg', e.target.checked);
  if (guideMsg && typeof setGuideMood === 'function') setGuideMood(guideMsg.mood, guideMsg.text, guideMsg.label);
});

document.getElementById('chk-include-negative').addEventListener('change', e => {
  appState.includeNegative = e.target.checked;
  appState.manualEdited = false;
  renderPromptOutput();
  if (typeof renderNegativePacksUI === 'function') renderNegativePacksUI();
  const guideMsg = buildToggleGuideMessage('includeNegative', e.target.checked);
  if (guideMsg && typeof setGuideMood === 'function') setGuideMood(guideMsg.mood, guideMsg.text, guideMsg.label);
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
let _recordsMigratedCount = 0;
let savedRecords = loadRecords();

function updateRecordsRestoreBtn() {
  const btn = document.getElementById('btn-records-restore-backup');
  if (!btn) return;
  let hasBackup = false;
  try { hasBackup = Boolean(localStorage.getItem(RECORDS_BACKUP_KEY)); } catch (e) {}
  btn.classList.toggle('hidden', !hasBackup);
}

function loadRecords() {
  const { records, migratedCount } = loadRecordsFromStorage();
  _recordsMigratedCount = migratedCount;
  return records;
}

function saveRecords() {
  const ok = saveRecordsToStorage(savedRecords);
  if (!ok) {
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
  return buildAutoRecordTitleCore(appState, config);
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
  return pickRandomItemObjFromConfig(config, catKey, {
    extendedMode: Boolean(appState.extendedMode),
    excludeId
  });
}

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
    const guideMsg = buildToggleGuideMessage('emitAspectRatio', e.target.checked);
    if (guideMsg && typeof setGuideMood === 'function') setGuideMood(guideMsg.mood, guideMsg.text, guideMsg.label);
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

  const { terms, matches } = searchCatalogItems(rawQ, {
    categories: config.categories,
    catToStateKey: CAT_TO_STATE_KEY,
    extendedMode: Boolean(appState.extendedMode)
  });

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

function renderHeldItemChips() {
  renderChips('chips-held-item', 'heldItem', 'heldItem', 'bg-rose-600 border-rose-600 text-white', {
    genreFilter: activeHeldItemGenre,
    subGroups: [
      { label: '⚔️ 武器・魔法', ids: ['hi1', 'hi2', 'hi3', 'hi4', 'hi12', 'hi13', 'hi14', 'hi15', 'hi16'] },
      { label: '☕ 日常・飲食', ids: ['hi5', 'hi6', 'hi7', 'hi17', 'hi18', 'hi19', 'hi20', 'hi21'] },
      { label: '🎸 趣味・小物', ids: ['hi8', 'hi9', 'hi22', 'hi23', 'hi24', 'hi25', 'hi30'] },
      { label: '🏮 和風', ids: ['hi26', 'hi27', 'hi28', 'hi29'] },
      { label: '🎒 装着・相棒（手ふさがりポーズでも併用OK）', ids: ['hi10', 'hi11', 'hi31', 'hi32', 'hi33', 'hi34'] }
    ]
  });
}

document.querySelectorAll('.held-item-genre-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    activeHeldItemGenre = btn.dataset.heldGenre;
    document.querySelectorAll('.held-item-genre-btn').forEach(b => {
      b.className = b === btn
        ? 'held-item-genre-btn px-2 py-0.5 rounded-md font-semibold bg-rose-600 text-white'
        : 'held-item-genre-btn px-2 py-0.5 rounded-md font-medium bg-slate-100 text-slate-600 hover:bg-slate-200';
    });
    renderHeldItemChips();
  });
});

// Auto-save working appState as draft (ver2.31)
let _draftSaveTimer = null;
function scheduleDraftSave() {
  // Never overwrite a saved draft while sitting untouched on the Start Screen
  if (document.body.classList.contains('start-active')) return;
  if (_draftSaveTimer) clearTimeout(_draftSaveTimer);
  _draftSaveTimer = setTimeout(() => {
    saveDraftToStorage(appState);
  }, 250);
}
function loadDraftState() {
  const loaded = loadDraftFromStorage(appState);
  if (!loaded) return false;
  appState = loaded;
  return true;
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

// --- 1. Guide Character Companion (ver2.56 top-docked bar; constants/builders in modules/guideCompanion.js) ---
let _guideTipIdx = 0;
let _guideHasUnread = false;

function setGuideMood(mood, text, customLabel = '') {
  const widget = document.getElementById('guide-widget');
  const img = document.getElementById('guide-avatar-img');
  const reopenImg = document.getElementById('guide-reopen-img');
  const reopenDot = document.getElementById('guide-reopen-dot');
  const txt = document.getElementById('guide-text');
  const lbl = document.getElementById('guide-mood-label');
  const btn = document.getElementById('btn-guide-avatar');
  if (!img || !txt) return;
  const safeMood = GUIDE_MOOD_LABELS[mood] ? mood : 'neutral';
  const nextSrc = `./guide/${safeMood}.webp`;
  img.src = nextSrc;
  if (reopenImg) reopenImg.src = nextSrc;
  if (text) txt.textContent = text;
  if (lbl) lbl.textContent = customLabel || GUIDE_MOOD_LABELS[safeMood];
  if (widget) {
    widget.classList.remove('guide-expanded');
    if (widget.classList.contains('guide-collapsed')) {
      _guideHasUnread = true;
      if (reopenDot) reopenDot.classList.remove('hidden');
    } else {
      widget.classList.remove('guide-flash');
      void widget.offsetWidth;
      widget.classList.add('guide-flash');
    }
  }
  if (btn && (!widget || !widget.classList.contains('guide-collapsed'))) {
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
  const bubble = document.getElementById('guide-bubble');
  const nextTipBtn = document.getElementById('btn-guide-next-tip');
  const closeBtn = document.getElementById('btn-guide-close');
  const reopenBtn = document.getElementById('btn-guide-reopen');
  const reopenDot = document.getElementById('guide-reopen-dot');
  if (!widget || !avatarBtn || !closeBtn) return;

  const applyGuideCollapsedState = (collapsed) => {
    widget.classList.toggle('guide-collapsed', collapsed);
    document.body.classList.toggle('guide-bar-collapsed', collapsed);
    if (reopenBtn) reopenBtn.classList.toggle('hidden', !collapsed);
    if (!collapsed && reopenDot) reopenDot.classList.add('hidden');
  };

  let initialCollapsed = false;
  try {
    initialCollapsed = localStorage.getItem('ai_char_guide_collapsed') === '1';
  } catch (e) {}
  applyGuideCollapsedState(initialCollapsed);

  const showNextGuideTip = () => {
    const conflicts = typeof getActiveConflicts === 'function' ? getActiveConflicts() : [];
    if (conflicts.length > 0) {
      setGuideMood('angry', `今「相性の衝突」が${conflicts.length}件あるみたい。プロンプト欄で解消できるよ！`);
      return;
    }
    const tip = GUIDE_TIPS[_guideTipIdx % GUIDE_TIPS.length];
    _guideTipIdx += 1;
    setGuideMood(tip.mood, tip.text);
  };

  closeBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    applyGuideCollapsedState(true);
    try { localStorage.setItem('ai_char_guide_collapsed', '1'); } catch (e) {}
  });

  if (reopenBtn) {
    reopenBtn.addEventListener('click', () => {
      applyGuideCollapsedState(false);
      try { localStorage.setItem('ai_char_guide_collapsed', '0'); } catch (e) {}
      if (_guideHasUnread) {
        _guideHasUnread = false;
      } else {
        setGuideMood('wink', 'おかえり！また一緒に作ろうね。');
      }
    });
  }

  if (bubble) {
    bubble.addEventListener('click', () => {
      widget.classList.toggle('guide-expanded');
    });
  }

  avatarBtn.addEventListener('click', showNextGuideTip);
  if (nextTipBtn) nextTipBtn.addEventListener('click', showNextGuideTip);
})();

// --- 2. Color Balance Bar (60% / 30% / 10%; core logic extracted to modules/colorHarmony.js) ---
function renderColorBalanceBar() {
  const segMain = document.getElementById('cb-seg-main');
  const segSub = document.getElementById('cb-seg-sub');
  const segAcc = document.getElementById('cb-seg-accent');
  const legend = document.getElementById('color-balance-legend');
  const badge = document.getElementById('color-harmony-badge');
  if (!segMain || !segSub || !segAcc || !legend) return;

  const dnaColorCompiled = (typeof isDnaLocked === 'function' && isDnaLocked('color') && typeof compileStyleDna === 'function')
    ? compileStyleDna(appState.styleDna, appState.modelDialect || 'gemini_flux')
    : null;
  const { mainHex, mainLabel, subHex, subLabel, accHex, accLabel } = resolveColorBalancePalette(appState, {
    findLabel,
    dnaColorCompiled
  });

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

// --- 4. Locked Compatible Character Gacha (core logic extracted to modules/gacha.js) ---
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
  return pickCompatibleIdForState(appState, config, catKey, { excludeIds });
}

function runLockedCompatibleGacha() {
  _gachaUndoSnap = JSON.parse(JSON.stringify(appState));
  const undoBtn = document.getElementById('btn-gacha-undo');
  if (undoBtn) undoBtn.classList.remove('hidden');

  const { nextState, changedLabels, fixedCount, allLocked } = runLockedCompatibleGachaCore(appState, config);
  appState = nextState;
  renderAll();

  const note = document.getElementById('gacha-result-note');
  if (note) {
    note.classList.remove('hidden');
    if (allLocked) {
      note.textContent = 'すべてロック中です！外したい項目をタップしてから回してね。';
    } else {
      note.textContent = `変更: ${changedLabels.join('・')} ／ 相性チェックOK${fixedCount > 0 ? `（衝突${fixedCount}件を自動調整）` : '（衝突ゼロ）'}`;
    }
  }
  showToast(allLocked ? 'ロックが全てONです' : 'ロック付きガチャを回しました！');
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

// --- 1. Season / Time-of-Day One-Tap Filter (definitions extracted to modules/promptBuilder.js) ---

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

// --- 2. Reverse Prompt Import (parsing extracted to modules/reverseImport.js) ---
let _reverseUndoSnap = null;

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

  if (!appState.tagWeights) appState.tagWeights = {};
  const {
    radioUpdates,
    arrayAdds,
    weightUpdates,
    matchedLabels,
    unmatched,
    weightCount
  } = parseReversePrompt(raw, {
    categories: config.categories,
    catToStateKey: CAT_TO_STATE_KEY,
    extendedMode: Boolean(appState.extendedMode)
  });

  Object.entries(radioUpdates).forEach(([k, v]) => {
    appState[k] = v;
  });
  Object.entries(arrayAdds).forEach(([k, ids]) => {
    if (!Array.isArray(appState[k])) appState[k] = [];
    ids.forEach(id => {
      if (!appState[k].includes(id)) appState[k].push(id);
    });
  });
  Object.entries(weightUpdates).forEach(([k, w]) => {
    appState.tagWeights[k] = w;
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
// ver2.41: Character Spec Card PNG Exporter (rendering extracted to modules/specCardExporter.js)
// =====================================================================
let _lastSpecCardBlob = null;
let _lastSpecCardDataUrl = '';
let _lastSpecCardFilename = 'character-spec-card.png';

function getSpecCardPalette() {
  const dnaColorCompiled = isDnaLocked('color')
    ? compileStyleDna(appState.styleDna, appState.modelDialect || 'gemini_flux')
    : null;
  return resolveColorBalancePalette(appState, { findLabel, dnaColorCompiled });
}

function openSpecCardModal() {
  const nameInput = document.getElementById('input-record-name');
  const title = (nameInput && nameInput.value.trim())
    || (typeof buildAutoRecordTitle === 'function' ? buildAutoRecordTitle() : '')
    || 'オリジナルキャラクター';
  const recipe = typeof buildJapaneseRecipe === 'function' ? buildJapaneseRecipe() : '';
  const promptText = (document.getElementById('output-prompt')?.value || '').trim() || '(プロンプト未生成)';
  const palette = getSpecCardPalette();
  const atmosphereLabel = (appState.atmosphereFilter && typeof ATMOSPHERE_FILTERS !== 'undefined' && ATMOSPHERE_FILTERS[appState.atmosphereFilter])
    ? ATMOSPHERE_FILTERS[appState.atmosphereFilter].label.replace(/^[^\wぁ-んァ-ヶ一-龥]+\s*/, '')
    : '—';

  const canvas = generateSpecCardCanvas({
    appState,
    title,
    recipe,
    promptText,
    palette,
    atmosphereLabel,
    findLabel,
    appVersion: APP_VERSION
  });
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
function pickCompatibleHeldItem(poseId, freeChance = 0.4) {
  return pickCompatibleHeldItemForState(appState, config, poseId, { freeChance });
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
// ver2.51: Style DNA JSON Lock Module (core logic extracted to modules/styleDna.js)
// =====================================================================
function isDnaLocked(axis) {
  return isDnaAxisLocked(appState.styleDna, axis);
}

function compileStyleDna(dna, dialect) {
  return compileStyleDnaCore(dna, dialect, { whiteBg: Boolean(appState.whiteBg) });
}


function loadStyleDnaLibrary() {
  return loadStyleDnaLibraryFromStorage();
}

function saveStyleDnaLibrary(list) {
  if (!saveStyleDnaLibraryToStorage(list)) {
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
// ver2.52: Negative Preset Packs Module (logic extracted to modules/negativePacks.js)
// =====================================================================
function getActiveNegativePackIds(text = appState.negativeText) {
  return getActiveNegativePackIdsCore(text);
}

function toggleNegativePack(packId) {
  const result = computeNegativePackToggle(
    appState.negativeText,
    packId,
    config.defaultNegative || DEFAULT_CONFIG.defaultNegative
  );
  if (!result.changed || !result.pack) return;
  const pack = result.pack;
  appState.negativeText = result.nextText;

  const negTa = document.getElementById('output-negative');
  const negChk = document.getElementById('chk-include-negative');

  if (result.isNowActive) {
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

