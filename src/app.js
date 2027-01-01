// Thin application orchestrator wiring pure domain modules and src/ui/* views (ver2.62)
import {
  CHAR_STATE_KEYS,
  ACTION_STATE_KEYS,
  createBlankAppState,
  resetStateKeys,
  loadConfigFromStorage,
  saveConfigToStorage,
  saveDraftToStorage,
  loadDraftFromStorage
} from './modules/storage.js';
import { getActiveConflictsForState } from './modules/compatibility.js';
import { isDnaAxisLocked } from './modules/styleDna.js';
import {
  pickRandomItemFromConfig,
  pickCompatibleHeldItemForState
} from './modules/gacha.js';
import { createHistoryManager } from './modules/history.js';
import { renderIcons } from './ui/icons.js';
import {
  showToast as showToastDom,
  copyText as copyTextDom,
  setupTwoStepConfirm
} from './ui/domUtils.js';
import { createModalManager } from './ui/modalManager.js';
import { createGuideBar } from './ui/guideBar.js';
import { createChipsView } from './ui/chipsView.js';
import { createStepNavigation } from './ui/stepNavigation.js';
import { createStartScreen } from './ui/startScreen.js';
import { createPreviewPanel } from './ui/previewPanel.js';
import { createToolsPanel } from './ui/toolsPanel.js';
import { createRecordsModal } from './ui/recordsModal.js';
import { createPresetsAndDictModal } from './ui/presetsAndDictModal.js';
import { createStyleDnaAndSpecCard } from './ui/styleDnaAndSpecCard.js';
import { createDuoPanel } from './ui/duoPanel.js';

let config = loadConfigFromStorage();
let appState = createBlankAppState(config.defaultNegative);
let configRevision = 0;
let whiteBgManualOverride = false;
let storageWarnShown = false;
let draftSaveTimer = null;

const historyManager = createHistoryManager({ maxDepth: 40 });

function updateUndoRedoButtons() {
  const undoBtn = document.getElementById('btn-global-undo');
  const redoBtn = document.getElementById('btn-global-redo');
  const { undo } = historyManager.counts();
  if (undoBtn) {
    undoBtn.disabled = !historyManager.canUndo();
    undoBtn.title = undo > 0 ? `元に戻す (${undo}件 / Ctrl+Z)` : '元に戻す (Ctrl+Z)';
  }
  if (redoBtn) redoBtn.disabled = !historyManager.canRedo();
}

function pushHistory() {
  historyManager.push(appState);
  updateUndoRedoButtons();
}

function performUndo() {
  const prev = historyManager.undo(appState);
  if (!prev) return;
  appState = prev;
  updateUndoRedoButtons();
  renderAll();
  scheduleDraftSave();
  showToast('1つ前の状態に戻しました');
}

function performRedo() {
  const next = historyManager.redo(appState);
  if (!next) return;
  appState = next;
  updateUndoRedoButtons();
  renderAll();
  scheduleDraftSave();
  showToast('操作をやり直しました');
}

const guideBar = createGuideBar({
  getActiveConflicts: () => getActiveConflictsForState(appState)
});

function showToast(msg, type = 'success') {
  showToastDom(msg, type, { onToast: guideBar.reactGuideToToast });
}

function notifyStorageError() {
  if (storageWarnShown) return;
  storageWarnShown = true;
  showToast('ブラウザ保存に失敗しました（容量上限・制限の可能性）。JSONバックアップをおすすめします', 'error');
}

function copyText(text, successMsg) {
  copyTextDom(text, successMsg, guideBar.reactGuideToToast);
}

function saveConfig() {
  if (!saveConfigToStorage(config)) {
    notifyStorageError();
  }
}

function scheduleDraftSave() {
  if (document.body.classList.contains('start-active')) return;
  if (draftSaveTimer) clearTimeout(draftSaveTimer);
  draftSaveTimer = setTimeout(() => {
    saveDraftToStorage(appState);
  }, 250);
}

function loadDraftState() {
  const loaded = loadDraftFromStorage(appState);
  if (!loaded) return false;
  appState = loaded;
  return true;
}

let startScreen;
let stepNav;
let chipsView;
let previewPanel;
let toolsPanel;
let recordsModal;
let presetsAndDictModal;
let styleDnaAndSpecCard;
let duoPanel;

const modalManager = createModalManager({
  onReturnToStart: () => startScreen?.returnToStartFromPopstate()
});

const ctx = {
  getState: () => appState,
  setState: (next) => { appState = next; },
  getConfig: () => config,
  setConfig: (next) => { config = next; },
  getConfigRevision: () => configRevision,
  bumpConfigRevision: () => { configRevision += 1; },
  getWhiteBgManualOverride: () => whiteBgManualOverride,
  setWhiteBgManualOverride: (val) => { whiteBgManualOverride = Boolean(val); },
  saveConfig,
  showToast,
  notifyStorageError,
  copyText,
  scheduleDraftSave,
  loadDraftState,
  pushHistory,
  performUndo,
  canUndo: () => historyManager.canUndo(),
  openModal: modalManager.openModal,
  closeModal: modalManager.closeModal,
  setGuideMood: guideBar.setGuideMood,
  updateStepUI: () => stepNav.updateStepUI(),
  updateStepProgressUI: () => stepNav.updateStepProgressUI(),
  updateModelDialectOptions: () => stepNav.updateModelDialectOptions(),
  setExtendedMode: (enabled) => stepNav.setExtendedMode(enabled),
  autoExpandPrimaryBlockForStep: (step) => stepNav.autoExpandPrimaryBlockForStep(step),
  syncStartScreenUI: () => startScreen.syncStartScreenUI(),
  applyCategorySelection: (catKey, stateKey, item, isRadio) => chipsView.applyCategorySelection(catKey, stateKey, item, isRadio),
  buildJapaneseRecipe: () => previewPanel.buildJapaneseRecipe(),
  renderPromptOutput: () => previewPanel.renderPromptOutput(),
  renderColorBalanceBar: () => toolsPanel.renderColorBalanceBar(),
  renderEmphasisTray: () => toolsPanel.renderEmphasisTray(),
  runLockedCompatibleGacha: () => toolsPanel.runLockedCompatibleGacha(),
  buildAutoRecordTitle: () => recordsModal.buildAutoRecordTitle(),
  getSavedRecords: () => recordsModal?.getSavedRecords() || [],
  setDuoEnabled: (enabled, opts) => duoPanel?.setDuoEnabled(enabled, opts),
  assignRecordToDuoSlot: (slotKey, rec) => duoPanel?.assignRecordToSlot(slotKey, rec),
  renderAll: (opts) => renderAll(opts)
};

function renderAll({ forceChips = false } = {}) {
  stepNav.updateStepUI();
  stepNav.syncUiModeButtons();
  chipsView.renderChangedCategories({ forceAll: forceChips });
  chipsView.updateOutfitComboPreview();
  chipsView.updateStyleEffectGuide();
  chipsView.updateLightingEffectGuide();
  chipsView.updateProvisionalBar();
  chipsView.renderViewerDistanceUI();
  chipsView.renderActingCombos();
  chipsView.renderCustomSheetExpressionUI();

  stepNav.syncExtendedModeCheckboxes();
  stepNav.updateModelDialectOptions();
  previewPanel.syncFormControls();
  previewPanel.updateDensityUI();

  chipsView.renderAllSnippets();
  chipsView.updateStep1OutfitUI();
  duoPanel.renderDuoUI();
  previewPanel.updatePatchPreviewHint();
  previewPanel.renderBatchExpressionPatchUI();
  previewPanel.renderPromptOutput();

  toolsPanel.renderGachaLockChips();
  toolsPanel.renderAtmosphereChips();
  previewPanel.updateExtractPartialWarning();
  previewPanel.updateExtractControlsUI();
  toolsPanel.renderColorBalanceBar();
  toolsPanel.renderEmphasisTray();
  chipsView.updateDetailCountBadges();
  chipsView.updateBlockSummaries();
  toolsPanel.renderSearchSelectedTray();
  styleDnaAndSpecCard.updateStyleDnaUI();
  previewPanel.renderNegativePacksUI();
  updateUndoRedoButtons();
}

function bindQuickActionsAndUndo() {
  const pickRandom = (catKey) => pickRandomItemFromConfig(config, catKey, {
    extendedMode: Boolean(appState.extendedMode)
  });

  document.getElementById('btn-rand-char')?.addEventListener('click', () => {
    pushHistory();
    appState.hairColor = pickRandom('hairColor');
    appState.hairLength = pickRandom('hairLength');
    appState.hairBangs = pickRandom('hairBangs');
    appState.hairArrange = Math.random() < 0.5 ? [pickRandom('hairArrange')].filter(Boolean) : [];
    appState.hairTexture = [pickRandom('hairTexture')].filter(Boolean);
    appState.eyeColor = [pickRandom('eyeColor')].filter(Boolean);
    appState.charTraits = Math.random() < 0.6 ? [pickRandom('charTraits')].filter(Boolean) : [];
    appState.manualEdited = false;
    renderAll();
    showToast('キャラの髪型・瞳・特徴をおまかせで組み合わせました');
  });

  document.getElementById('btn-rand-action')?.addEventListener('click', () => {
    pushHistory();
    appState.expression = pickRandom('expression');
    const pickedPose = pickRandom('pose');
    appState.pose = [pickedPose].filter(Boolean);
    appState.outfit = pickRandom('outfit');
    appState.colorPalette = Math.random() < 0.7 ? pickRandom('colorPalette') : '';
    appState.heldItem = pickCompatibleHeldItemForState(appState, config, pickedPose, { freeChance: 0.45 });
    appState.gaze = pickRandom('gaze');
    appState.manualEdited = false;
    renderAll();
    showToast('表情・ポーズ・衣装・小道具をおまかせで組み合わせました（手ふさがり衝突回避）');
  });

  document.getElementById('btn-rand-bg')?.addEventListener('click', () => {
    pushHistory();
    appState.whiteBg = false;
    appState.background = pickRandom('background');
    const lightLocked = isDnaAxisLocked(appState.styleDna, 'lighting');
    if (!lightLocked) {
      appState.lighting = [pickRandom('lighting')].filter(Boolean);
    }
    appState.effect = Math.random() < 0.6 ? [pickRandom('effect')].filter(Boolean) : [];
    appState.foreground = Math.random() < 0.5 ? pickRandom('foreground') : '';
    appState.manualEdited = false;
    renderAll();
    showToast(lightLocked ? '背景・効果をおまかせ変更しました（光はJSON固定を維持）' : '背景・ライティング・効果をおまかせで組み合わせました');
  });

  document.getElementById('btn-clear-char')?.addEventListener('click', e => {
    setupTwoStepConfirm(e.currentTarget, '本当にリセット？', () => {
      pushHistory();
      resetStateKeys(appState, CHAR_STATE_KEYS, config.defaultNegative);
      appState.manualEdited = false;
      renderAll();
      showToast('キャラクター固定特徴をリセットしました');
    });
  });

  document.getElementById('btn-clear-action')?.addEventListener('click', e => {
    setupTwoStepConfirm(e.currentTarget, '本当にリセット？', () => {
      pushHistory();
      resetStateKeys(appState, ACTION_STATE_KEYS, config.defaultNegative);
      appState.manualEdited = false;
      renderAll();
      showToast('ポーズ・表情・衣装をリセットしました');
    });
  });

  document.getElementById('btn-global-undo')?.addEventListener('click', performUndo);
  document.getElementById('btn-global-redo')?.addEventListener('click', performRedo);

  document.addEventListener('keydown', e => {
    const target = e.target;
    const isEditable = target && (
      target.tagName === 'INPUT' ||
      target.tagName === 'TEXTAREA' ||
      target.tagName === 'SELECT' ||
      target.isContentEditable
    );
    if (isEditable || modalManager.getTopModalId()) return;

    const isMod = e.ctrlKey || e.metaKey;
    if (!isMod) return;
    const key = e.key.toLowerCase();
    if (key === 'z' && !e.shiftKey) {
      if (historyManager.canUndo()) {
        e.preventDefault();
        performUndo();
      }
    } else if ((key === 'z' && e.shiftKey) || key === 'y') {
      if (historyManager.canRedo()) {
        e.preventDefault();
        performRedo();
      }
    }
  });
}

// Instantiate UI modules
stepNav = createStepNavigation(ctx);
chipsView = createChipsView(ctx);
previewPanel = createPreviewPanel(ctx);
toolsPanel = createToolsPanel(ctx);
startScreen = createStartScreen(ctx);
recordsModal = createRecordsModal(ctx);
presetsAndDictModal = createPresetsAndDictModal(ctx);
styleDnaAndSpecCard = createStyleDnaAndSpecCard(ctx);
duoPanel = createDuoPanel(ctx);

// Wire DOM events
guideBar.init();
modalManager.bindOverlayHandlers();
stepNav.bindEvents();
chipsView.bindEvents();
previewPanel.bindEvents();
toolsPanel.bindEvents();
startScreen.bindEvents();
recordsModal.bindEvents();
presetsAndDictModal.bindEvents();
styleDnaAndSpecCard.bindEvents();
duoPanel.bindEvents();
bindQuickActionsAndUndo();

window.addEventListener('DOMContentLoaded', () => {
  let savedUiMode = 'simple';
  try {
    const raw = localStorage.getItem('ai_char_ui_mode');
    if (raw === 'pro' || raw === 'simple') savedUiMode = raw;
  } catch (e) {}
  stepNav.applyUiMode(savedUiMode, { persist: false, silent: true });
  renderAll({ forceChips: true });
  recordsModal.updateRecordsBadge();
  startScreen.syncStartScreenUI();
  renderIcons(document);
  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  }
});
