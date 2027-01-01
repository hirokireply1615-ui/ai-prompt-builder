// Prompt preview, dialect formatting, lint, patch mode, negative packs, and clipboard/share actions
import { DEFAULT_CONFIG, NEGATIVE_PACKS } from '../data/defaultConfig.js';
import {
  buildJapaneseRecipeCore,
  getStep1PartsCore,
  getEffectiveNegativeTextCore,
  buildPromptBlocksCore,
  formatPromptBlocksCore,
  buildPatchPromptDataCore,
  evaluatePromptLintCore
} from '../modules/promptBuilder.js';
import {
  getActiveNegativePackIds,
  computeNegativePackToggle
} from '../modules/negativePacks.js';
import { getActiveConflictsForState } from '../modules/compatibility.js';
import { isDnaAxisLocked } from '../modules/styleDna.js';
import { buildToggleGuideMessage, buildDialectGuideMessage, buildDensityGuideMessage } from '../modules/guideCompanion.js';
import { BATCH_EXPR_SETS, buildBatchExpressionPatchPromptsCore } from '../modules/actingDirector.js';
import { shouldDetachViewerDistance } from '../modules/viewerDistance.js';
import { buildDuoChatInstructionCore } from '../modules/duoScene.js';
import { escapeHtml } from './domUtils.js';

export function createPreviewPanel(ctx) {
  const getState = () => ctx.getState();
  const getConfig = () => ctx.getConfig();
  let selectedBatchExprIds = [...BATCH_EXPR_SETS.basic4.ids];

  function buildJapaneseRecipe() {
    return buildJapaneseRecipeCore(getState(), getConfig());
  }

  function getEffectiveNegativeText() {
    return getEffectiveNegativeTextCore(getState());
  }

  function buildPatchPromptData() {
    const targets = Array.from(document.querySelectorAll('.chk-patch-target:checked')).map(el => el.value);
    const note = (document.getElementById('input-patch-note')?.value || '').trim();
    return buildPatchPromptDataCore(getState(), getConfig(), targets, note);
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

  function renderBatchExpressionPatchUI() {
    const chipsContainer = document.getElementById('batch-expr-chips');
    const copyList = document.getElementById('batch-expr-copy-list');
    const countEl = document.getElementById('batch-expr-count');
    if (!chipsContainer && !copyList && !countEl) return;

    const appState = getState();
    const config = getConfig();
    const exprItems = ((config.categories && config.categories.expression && config.categories.expression.items) || [])
      .filter(it => !it.extendedOnly || appState.extendedMode);
    const validIdSet = new Set(exprItems.map(it => it.id));
    selectedBatchExprIds = selectedBatchExprIds.filter(id => validIdSet.has(id)).slice(0, 6);
    const selectedSet = new Set(selectedBatchExprIds);

    if (countEl) {
      countEl.textContent = selectedBatchExprIds.length > 0 ? `${selectedBatchExprIds.length}種選択中` : '未選択';
    }

    document.querySelectorAll('.batch-expr-preset-btn').forEach(btn => {
      const presetKey = btn.dataset.batchExprPreset;
      const preset = BATCH_EXPR_SETS[presetKey];
      const isMatch = Boolean(
        preset &&
        preset.ids.length === selectedBatchExprIds.length &&
        preset.ids.every((id, idx) => selectedBatchExprIds[idx] === id)
      );
      btn.setAttribute('aria-pressed', isMatch ? 'true' : 'false');
      btn.className = isMatch
        ? 'batch-expr-preset-btn px-2 py-0.5 rounded-md bg-teal-600 border border-teal-600 text-white text-[10px] font-bold transition-colors'
        : 'batch-expr-preset-btn px-2 py-0.5 rounded-md bg-white border border-teal-200 text-teal-800 hover:bg-teal-100 text-[10px] font-semibold transition-colors';
    });

    if (chipsContainer) {
      chipsContainer.innerHTML = '';
      exprItems.forEach(item => {
        const isOn = selectedSet.has(item.id);
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = isOn
          ? 'px-2 py-1 rounded-lg bg-teal-600 border border-teal-600 text-white text-[11px] font-semibold shadow-sm transition-all'
          : 'px-2 py-1 rounded-lg bg-white border border-teal-200 text-slate-700 hover:bg-teal-50 text-[11px] font-medium transition-all';
        btn.setAttribute('aria-pressed', isOn ? 'true' : 'false');
        btn.textContent = `${isOn ? '✓ ' : ''}${item.label}`;
        btn.addEventListener('click', () => {
          const idx = selectedBatchExprIds.indexOf(item.id);
          if (idx >= 0) {
            selectedBatchExprIds.splice(idx, 1);
          } else {
            if (selectedBatchExprIds.length >= 6) {
              ctx.showToast('表情差分は最大6種まで選べます', 'error');
              return;
            }
            selectedBatchExprIds.push(item.id);
          }
          renderBatchExpressionPatchUI();
        });
        chipsContainer.appendChild(btn);
      });
    }

    if (copyList) {
      copyList.innerHTML = '';
      const note = (document.getElementById('input-patch-note')?.value || '').trim();
      const batch = buildBatchExpressionPatchPromptsCore(appState, config, selectedBatchExprIds, note);
      if (batch && batch.items.length > 0) {
        batch.items.forEach((entry, idx) => {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'px-2 py-1 rounded-lg bg-white border border-teal-300 text-teal-800 hover:bg-teal-50 text-[10px] font-semibold transition-colors';
          btn.textContent = `${idx + 1}. ${entry.label}をコピー`;
          btn.addEventListener('click', () => {
            ctx.copyText(entry.prompt, `表情差分「${entry.label}」をコピーしました`);
          });
          copyList.appendChild(btn);
        });
      }
    }
  }

  function updateDensityUI() {
    const appState = getState();
    const isCompact = appState.promptDensity !== 'detailed';
    const btnCompact = document.getElementById('btn-density-compact');
    const btnDetailed = document.getElementById('btn-density-detailed');
    if (btnCompact) {
      btnCompact.setAttribute('aria-pressed', isCompact ? 'true' : 'false');
      btnCompact.className = isCompact
        ? 'flex-1 px-2.5 py-1 rounded-lg bg-white text-indigo-700 border border-indigo-300 shadow-sm text-[11px] font-bold transition-all'
        : 'flex-1 px-2.5 py-1 rounded-lg bg-transparent text-slate-600 border border-transparent hover:text-slate-900 text-[11px] font-medium transition-all';
    }
    if (btnDetailed) {
      btnDetailed.setAttribute('aria-pressed', !isCompact ? 'true' : 'false');
      btnDetailed.className = !isCompact
        ? 'flex-1 px-2.5 py-1 rounded-lg bg-white text-indigo-700 border border-indigo-300 shadow-sm text-[11px] font-bold transition-all'
        : 'flex-1 px-2.5 py-1 rounded-lg bg-transparent text-slate-600 border border-transparent hover:text-slate-900 text-[11px] font-medium transition-all';
    }
    const sdxlAspectNote = document.getElementById('sdxl-aspect-note');
    if (sdxlAspectNote) {
      sdxlAspectNote.classList.toggle('hidden', (appState.modelDialect || 'gemini_flux') !== 'sdxl_nai');
    }
  }

  function updateExtractControlsUI() {
    const ex = getState().extractSteps || { 1: true, 2: true, 3: true };
    const key = [1, 2, 3].filter(n => ex[n]).join('');
    const badgeMap = {
      '123': { text: '全部（①+②+③）', preset: 'all' },
      '1': { text: '①のみ（基準画像）', preset: '1' },
      '2': { text: '②のみ（ポーズ・衣装）', preset: '2' },
      '3': { text: '③のみ（背景・光）', preset: '3' },
      '23': { text: '②+③（差分一枚絵）', preset: '23' },
      '12': { text: '①+②（背景なし）', preset: '' },
      '13': { text: '①+③（演技なし）', preset: '' },
      '': { text: '未選択', preset: '' }
    };
    const info = badgeMap[key] || { text: 'カスタム', preset: '' };
    const badgeEl = document.getElementById('extract-mode-badge');
    if (badgeEl) badgeEl.textContent = info.text;

    document.querySelectorAll('.extract-preset-btn').forEach(btn => {
      const isMatch = info.preset && btn.dataset.extractPreset === info.preset;
      btn.setAttribute('aria-pressed', isMatch ? 'true' : 'false');
      btn.className = isMatch
        ? 'extract-preset-btn px-2 py-0.5 text-[10px] font-bold rounded bg-indigo-600 border border-indigo-600 text-white shadow-sm transition-colors'
        : 'extract-preset-btn px-2 py-0.5 text-[10px] font-semibold rounded bg-white border border-indigo-200 text-indigo-700 hover:bg-indigo-100 transition-colors';
    });
  }

  function updateExtractPartialWarning() {
    const warn = document.getElementById('extract-partial-warning');
    if (!warn) return;
    const ex = getState().extractSteps || { 1: true, 2: true, 3: true };
    const isPartial = !ex[1] && (ex[2] || ex[3]);
    warn.classList.toggle('hidden', !isPartial);
  }

  function renderNegativePacksUI() {
    const appState = getState();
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

  function toggleNegativePack(packId) {
    const appState = getState();
    const config = getConfig();
    const result = computeNegativePackToggle(
      appState.negativeText,
      packId,
      config.defaultNegative || DEFAULT_CONFIG.defaultNegative
    );
    if (!result.changed || !result.pack) return;
    ctx.pushHistory();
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
      ctx.showToast(autoEnabled
        ? `「${pack.label}」を追加し、ネガティブ出力をONにしました`
        : `「${pack.label}」を追加しました`);
      ctx.setGuideMood('wink', `「${pack.label}」を除外に追加したよ！`);
    } else {
      if (negTa) negTa.value = appState.negativeText;
      appState.manualEdited = false;
      renderPromptOutput();
      renderNegativePacksUI();
      ctx.showToast(`「${pack.label}」を解除しました`);
    }
  }

  function updatePromptLint(text, wordCount) {
    const box = document.getElementById('prompt-lint-box');
    const txt = document.getElementById('prompt-lint-text');
    if (!box || !txt) return;
    const res = evaluatePromptLintCore(getState(), getConfig(), text, wordCount);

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

    const infoEl = document.getElementById('prompt-lint-info');
    if (infoEl) {
      if (res.infoNote) {
        infoEl.textContent = `ℹ️ ${res.infoNote}`;
        infoEl.classList.remove('hidden');
      } else {
        infoEl.textContent = '';
        infoEl.classList.add('hidden');
      }
    }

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

  function renderPromptOutput() {
    const appState = getState();
    const config = getConfig();
    const blocks = buildPromptBlocksCore(appState, config);
    const preview = document.getElementById('prompt-visual-preview');
    if (preview) {
      preview.innerHTML = '';
      blocks.forEach(b => {
        if (!b.text) return;
        const span = document.createElement('span');
        span.className = `inline-block px-2 py-0.5 rounded-md border text-[11px] leading-snug ${b.color}`;
        span.innerHTML = `<strong class="font-bold mr-1">${b.label}:</strong>${escapeHtml(b.text)}`;
        preview.appendChild(span);
      });
    }

    const fullText = formatPromptBlocksCore(blocks, appState.modelDialect || 'gemini_flux');
    const outTa = document.getElementById('output-prompt');
    const syncBtn = document.getElementById('btn-sync-reset');
    if (outTa) {
      if (!appState.manualEdited) {
        outTa.value = fullText;
        if (syncBtn) syncBtn.classList.add('hidden');
      } else if (syncBtn) {
        syncBtn.classList.remove('hidden');
      }
      const wordCount = outTa.value.trim() ? outTa.value.trim().split(/\s+/).length : 0;
      const cc = document.getElementById('prompt-char-count');
      if (cc) cc.textContent = `${outTa.value.length} chars / ${wordCount} words`;
      updatePromptLint(outTa.value, wordCount);
      const mChars = document.getElementById('mobile-bar-chars');
      if (mChars) mChars.textContent = `${outTa.value.length} chars`;
    }

    const recipeEl = document.getElementById('japanese-recipe-text');
    if (recipeEl) recipeEl.textContent = buildJapaneseRecipe();
    ctx.updateStepProgressUI();

    const ex = appState.extractSteps || { 1: true, 2: true, 3: true };
    [1, 2, 3].forEach(n => {
      const chk = document.getElementById(`chk-extract-${n}`);
      if (chk) chk.checked = Boolean(ex[n]);
    });
    updateExtractPartialWarning();
    updateExtractControlsUI();
    updateDensityUI();
    renderNegativePacksUI();
    ctx.scheduleDraftSave();
  }

  function syncFormControls() {
    const appState = getState();
    const setChk = (id, val) => { const el = document.getElementById(id); if (el) el.checked = Boolean(val); };
    const setVal = (id, val) => { const el = document.getElementById(id); if (el) el.value = val ?? ''; };

    setChk('chk-hex-main', appState.hexMainEnabled);
    setVal('input-hex-main', appState.hexMainColor || '#1B365D');
    setVal('input-hex-main-target', appState.hexMainTarget || '');
    setChk('chk-hex-accent', appState.hexAccentEnabled);
    setVal('input-hex-accent', appState.hexAccentColor || '#E08A2B');
    setVal('input-hex-accent-target', appState.hexAccentTarget || '');
    setChk('chk-candid-gaze', appState.candidGaze);
    setChk('chk-subtraction-mode', appState.subtractionMode);
    setChk('chk-auto-enrich', appState.autoEnrich !== false);
    setChk('chk-base-quality', appState.baseQuality);
    setChk('chk-white-bg', appState.whiteBg);
    setChk('chk-include-negative', appState.includeNegative);
    setChk('chk-emit-aspect', appState.emitAspectRatio !== false);
    setChk('chk-sync-extract-step', appState.syncExtractWithStep);
    setChk('chk-emit-nsfw', appState.emitNsfwTag);

    setVal('input-style-extra', appState.styleExtra || '');
    setVal('input-comp-extra', appState.compExtra || '');
    setVal('input-char-extra', appState.charExtra || '');
    setVal('input-action-extra', appState.actionExtra || '');
    setVal('input-bg-extra', appState.bgExtra || '');
    setVal('input-custom-prefix', appState.customPrefix || '');
    setVal('input-custom-suffix', appState.customSuffix || '');
    setVal('output-negative', appState.negativeText || '');
  }

  function bindEvents() {
    const bindDensityBtn = (id, density) => {
      const btn = document.getElementById(id);
      if (!btn) return;
      btn.addEventListener('click', () => {
        const appState = getState();
        if (appState.promptDensity === density) return;
        ctx.pushHistory();
        appState.promptDensity = density;
        appState.manualEdited = false;
        renderPromptOutput();
        const guideMsg = buildDensityGuideMessage(density);
        if (guideMsg) ctx.setGuideMood(guideMsg.mood, guideMsg.text, guideMsg.label);
      });
    };
    bindDensityBtn('btn-density-compact', 'compact');
    bindDensityBtn('btn-density-detailed', 'detailed');

    const selDialect = document.getElementById('select-model-dialect');
    if (selDialect) {
      selDialect.addEventListener('change', e => {
        ctx.pushHistory();
        const appState = getState();
        appState.modelDialect = e.target.value;
        appState.manualEdited = false;
        ctx.updateModelDialectOptions();
        renderPromptOutput();
        ctx.renderEmphasisTray();
        const guideMsg = buildDialectGuideMessage(appState.modelDialect);
        if (guideMsg) ctx.setGuideMood(guideMsg.mood, guideMsg.text, guideMsg.label);
      });
    }

    ['main', 'accent'].forEach(kind => {
      const cap = kind === 'main' ? 'Main' : 'Accent';
      const chk = document.getElementById(`chk-hex-${kind}`);
      const colorInp = document.getElementById(`input-hex-${kind}`);
      const targetInp = document.getElementById(`input-hex-${kind}-target`);
      if (chk) {
        chk.addEventListener('change', e => {
          ctx.pushHistory();
          const appState = getState();
          appState[`hex${cap}Enabled`] = e.target.checked;
          appState.manualEdited = false;
          renderPromptOutput();
          ctx.renderColorBalanceBar();
          const guideMsg = buildToggleGuideMessage(kind === 'main' ? 'hexMain' : 'hexAccent', e.target.checked);
          if (guideMsg) ctx.setGuideMood(guideMsg.mood, guideMsg.text, guideMsg.label);
        });
      }
      if (colorInp) {
        colorInp.addEventListener('input', e => {
          const appState = getState();
          appState[`hex${cap}Color`] = e.target.value;
          appState.manualEdited = false;
          renderPromptOutput();
          ctx.renderColorBalanceBar();
        });
      }
      if (targetInp) {
        targetInp.addEventListener('input', e => {
          const appState = getState();
          appState[`hex${cap}Target`] = e.target.value;
          appState.manualEdited = false;
          renderPromptOutput();
          ctx.renderColorBalanceBar();
        });
      }
    });

    const toggleBindings = [
      ['chk-candid-gaze', 'candidGaze', 'candidGaze', true],
      ['chk-auto-enrich', 'autoEnrich', 'autoEnrich', false],
      ['chk-subtraction-mode', 'subtractionMode', 'subtractionMode', false],
      ['chk-base-quality', 'baseQuality', 'baseQuality', false],
      ['chk-white-bg', 'whiteBg', 'whiteBg', true],
      ['chk-include-negative', 'includeNegative', 'includeNegative', false],
      ['chk-emit-aspect', 'emitAspectRatio', 'emitAspectRatio', false],
      ['chk-sync-extract-step', 'syncExtractWithStep', 'syncExtractWithStep', false],
      ['chk-emit-nsfw', 'emitNsfwTag', 'emitNsfwTag', false]
    ];
    toggleBindings.forEach(([id, stateKey, guideKey, fullRender]) => {
      const el = document.getElementById(id);
      if (!el) return;
      el.addEventListener('change', e => {
        ctx.pushHistory();
        const appState = getState();
        if (stateKey === 'whiteBg') ctx.setWhiteBgManualOverride(true);
        appState[stateKey] = e.target.checked;
        if (stateKey === 'candidGaze') {
          if (appState.candidGaze && appState.gaze === 'gz1') appState.gaze = '';
          if (appState.provisionalKeys && appState.provisionalKeys.candidGaze) {
            delete appState.provisionalKeys.candidGaze;
            if (appState.provisionalPrev) delete appState.provisionalPrev.candidGaze;
          }
          if (appState.viewerDistance && shouldDetachViewerDistance(appState)) {
            appState.viewerDistance = '';
          }
        }
        if (stateKey === 'syncExtractWithStep' && appState.syncExtractWithStep) {
          const curStep = appState.step || 1;
          if (curStep === 1) appState.extractSteps = { 1: true, 2: false, 3: false };
          else if (curStep === 2) appState.extractSteps = { 1: false, 2: true, 3: false };
          else appState.extractSteps = { 1: true, 2: true, 3: true };
        }
        appState.manualEdited = false;
        if (fullRender) ctx.renderAll();
        else renderPromptOutput();
        const guideMsg = buildToggleGuideMessage(guideKey, e.target.checked);
        if (guideMsg) ctx.setGuideMood(guideMsg.mood, guideMsg.text, guideMsg.label);
      });
    });

    const inputBindings = [
      ['input-style-extra', 'styleExtra'],
      ['input-comp-extra', 'compExtra'],
      ['input-char-extra', 'charExtra'],
      ['input-action-extra', 'actionExtra'],
      ['input-bg-extra', 'bgExtra'],
      ['input-custom-prefix', 'customPrefix'],
      ['input-custom-suffix', 'customSuffix']
    ];
    inputBindings.forEach(([id, key]) => {
      const el = document.getElementById(id);
      if (!el) return;
      el.addEventListener('input', e => {
        const appState = getState();
        appState[key] = e.target.value;
        appState.manualEdited = false;
        renderPromptOutput();
      });
    });

    const outPrompt = document.getElementById('output-prompt');
    if (outPrompt) {
      outPrompt.addEventListener('input', e => {
        getState().manualEdited = true;
        const syncBtn = document.getElementById('btn-sync-reset');
        if (syncBtn) syncBtn.classList.remove('hidden');
        const cc = document.getElementById('prompt-char-count');
        const wc = e.target.value.trim() ? e.target.value.trim().split(/\s+/).length : 0;
        if (cc) cc.textContent = `${e.target.value.length} chars / ${wc} words`;
      });
    }

    const outNeg = document.getElementById('output-negative');
    if (outNeg) {
      outNeg.addEventListener('input', e => {
        const appState = getState();
        appState.negativeText = e.target.value;
        if (appState.includeNegative) appState.manualEdited = false;
        renderPromptOutput();
      });
    }

    const btnRecipeMemo = document.getElementById('btn-recipe-to-memo');
    if (btnRecipeMemo) {
      btnRecipeMemo.addEventListener('click', () => {
        const memoEl = document.getElementById('input-record-memo');
        if (memoEl) {
          memoEl.value = buildJapaneseRecipe();
          ctx.showToast('日本語レシピを保存用メモ欄に転記しました');
        }
      });
    }

    const btnFixConflict = document.getElementById('btn-fix-conflict');
    if (btnFixConflict) {
      btnFixConflict.addEventListener('click', () => {
        const appState = getState();
        const active = getActiveConflictsForState(appState);
        if (!active.length) return;
        ctx.pushHistory();
        const first = active[0];
        const val = appState[first.catKey];
        if (Array.isArray(val)) {
          appState[first.catKey] = val.filter(id => id !== first.itemId);
        } else if (val === first.itemId) {
          appState[first.catKey] = '';
        }
        appState.manualEdited = false;
        ctx.renderAll();
        ctx.showToast('相性の悪い組み合わせを1件解除しました');
      });
    }

    const btnSlim = document.getElementById('btn-slim-prompt');
    if (btnSlim) {
      btnSlim.addEventListener('click', () => {
        const appState = getState();
        let trimmed = 0;
        const previewCounts = [
          [appState.finishing, 1],
          [appState.texture, 1],
          [appState.hairAnime, 1],
          [appState.outfitMaterial, 1],
          [appState.motionCue, 1],
          [appState.effect, 1],
          [appState.lighting, 2]
        ].reduce((acc, [arr, max]) => acc + (Array.isArray(arr) && arr.length > max ? arr.length - max : 0), 0);
        const gearTrim = previewCounts === 0 && (appState.outfitGear || []).length > 1;
        if (previewCounts > 0 || gearTrim) ctx.pushHistory();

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
          ctx.renderAll();
          ctx.showToast(`優先度の低い装飾を${trimmed}件整理してスリム化しました`);
        } else {
          ctx.showToast('これ以上自動で削れる重複装飾はありません（自由記述などを調整してください）');
        }
      });
    }

    const btnSyncReset = document.getElementById('btn-sync-reset');
    if (btnSyncReset) {
      btnSyncReset.addEventListener('click', () => {
        getState().manualEdited = false;
        renderPromptOutput();
      });
    }

    [1, 2, 3].forEach(n => {
      const el = document.getElementById(`chk-extract-${n}`);
      if (!el) return;
      el.addEventListener('change', e => {
        ctx.pushHistory();
        const appState = getState();
        if (!appState.extractSteps) appState.extractSteps = { 1: true, 2: true, 3: true };
        appState.extractSteps[n] = e.target.checked;
        appState.manualEdited = false;
        renderPromptOutput();
      });
    });

    document.querySelectorAll('.extract-preset-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        ctx.pushHistory();
        const appState = getState();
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

    document.querySelectorAll('.chk-patch-target').forEach(chk => {
      chk.addEventListener('change', updatePatchPreviewHint);
    });
    const inpPatchNote = document.getElementById('input-patch-note');
    if (inpPatchNote) {
      inpPatchNote.addEventListener('input', () => {
        updatePatchPreviewHint();
        renderBatchExpressionPatchUI();
      });
    }

    document.querySelectorAll('.batch-expr-preset-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const preset = BATCH_EXPR_SETS[btn.dataset.batchExprPreset];
        if (!preset) return;
        selectedBatchExprIds = [...preset.ids];
        renderBatchExpressionPatchUI();
        ctx.showToast(`表情差分プリセット「${preset.label}」をセットしました`);
      });
    });

    const btnClearBatchExpr = document.getElementById('btn-clear-batch-expr');
    if (btnClearBatchExpr) {
      btnClearBatchExpr.addEventListener('click', () => {
        selectedBatchExprIds = [];
        renderBatchExpressionPatchUI();
        ctx.showToast('表情差分の選択をクリアしました');
      });
    }

    const btnCopyBatchExprAll = document.getElementById('btn-copy-batch-expr-all');
    if (btnCopyBatchExprAll) {
      btnCopyBatchExprAll.addEventListener('click', () => {
        const note = (document.getElementById('input-patch-note')?.value || '').trim();
        const batch = buildBatchExpressionPatchPromptsCore(getState(), getConfig(), selectedBatchExprIds, note);
        if (!batch || batch.items.length === 0) {
          return ctx.showToast('作成したい表情を1つ以上選んでください', 'error');
        }
        ctx.copyText(batch.combinedText, `表情差分 ${batch.items.length}種 を一括コピーしました`);
      });
    }

    const btnCopyPatch = document.getElementById('btn-copy-patch');
    if (btnCopyPatch) {
      btnCopyPatch.addEventListener('click', () => {
        const data = buildPatchPromptData();
        if (!data) {
          return ctx.showToast('修正したい項目を1つ以上選ぶか、修正メモを入力してください', 'error');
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
        ctx.copyText(payload, '部分修正用プロンプトをコピーしました！変更したい画像を添付して送信してください');
      });
    }

    const btnCopyRaw = document.getElementById('btn-copy-raw');
    if (btnCopyRaw) {
      btnCopyRaw.addEventListener('click', () => {
        const prompt = (document.getElementById('output-prompt')?.value || '').trim();
        if (!prompt) return ctx.showToast('プロンプトが空です', 'error');
        ctx.copyText(prompt, '英語プロンプトをコピーしました');
      });
    }

    const btnCopyNeg = document.getElementById('btn-copy-negative');
    if (btnCopyNeg) {
      btnCopyNeg.addEventListener('click', () => {
        const neg = getEffectiveNegativeText();
        if (!neg) return ctx.showToast('ネガティブプロンプトが空です', 'error');
        ctx.copyText(neg, 'ネガティブプロンプトをコピーしました');
      });
    }

    const btnCopyChat = document.getElementById('btn-copy-chat');
    if (btnCopyChat) {
      btnCopyChat.addEventListener('click', () => {
        const appState = getState();
        const config = getConfig();
        const ex = appState.extractSteps || { 1: true, 2: true, 3: true };
        const activeKey = [1, 2, 3].filter(n => ex[n]).join('');
        if (!activeKey) {
          return ctx.showToast('プロンプト抽出範囲で少なくとも1つのステップを選択してください', 'error');
        }
        const prompt = (document.getElementById('output-prompt')?.value || '').trim();
        if (!prompt) return ctx.showToast('プロンプトが空です', 'error');

        if (appState.duo && appState.duo.enabled) {
          const payload = buildDuoChatInstructionCore(appState, config, prompt, {
            refImages: false,
            effectiveNegative: getEffectiveNegativeText()
          });
          ctx.copyText(payload, '2人シーン用のチャット指示文をコピーしました！このままチャットに貼り付けてください');
          return;
        }

        const { b1Parts, b3Parts } = getStep1PartsCore(appState, config);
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

        let payload = `${instructionMap[activeKey]}\n\nプロンプト:\n${prompt}`;
        const effNeg = getEffectiveNegativeText();
        const hasDnaAvoid = isDnaAxisLocked(appState.styleDna, 'avoid');
        if ((appState.includeNegative || hasDnaAvoid) && effNeg && appState.modelDialect === 'sdxl_nai') {
          payload += `\n\n避ける要素（ネガティブ指示）:\n${effNeg}`;
        }
        ctx.copyText(payload, 'チャット送信用の指示文をコピーしました！このままチャットに貼り付けてください');
      });
    }

    const btnSharePrompt = document.getElementById('btn-share-prompt');
    if (btnSharePrompt) {
      btnSharePrompt.addEventListener('click', async () => {
        const text = (document.getElementById('output-prompt')?.value || '').trim();
        if (!text) return ctx.showToast('共有するプロンプトがありません', 'error');
        if (navigator.share) {
          try {
            await navigator.share({ title: 'AIキャラ制作プロンプト', text });
          } catch (e) {}
        } else {
          ctx.copyText(text, '共有非対応ブラウザのためコピーしました');
        }
      });
    }

    const btnMobileCopy = document.getElementById('btn-mobile-copy');
    if (btnMobileCopy) {
      btnMobileCopy.addEventListener('click', () => {
        const b = document.getElementById('btn-copy-chat');
        if (b) b.click();
      });
    }

    const btnResetNeg = document.getElementById('btn-reset-negative');
    if (btnResetNeg) {
      btnResetNeg.addEventListener('click', () => {
        ctx.pushHistory();
        const appState = getState();
        const config = getConfig();
        appState.negativeText = config.defaultNegative || DEFAULT_CONFIG.defaultNegative;
        const negTa = document.getElementById('output-negative');
        if (negTa) negTa.value = appState.negativeText;
        if (appState.includeNegative) appState.manualEdited = false;
        renderPromptOutput();
        ctx.showToast('ネガティブプロンプトを標準に戻しました');
      });
    }

    const btnClearNeg = document.getElementById('btn-clear-negative');
    if (btnClearNeg) {
      btnClearNeg.addEventListener('click', () => {
        ctx.pushHistory();
        const appState = getState();
        appState.negativeText = '';
        const negTa = document.getElementById('output-negative');
        if (negTa) negTa.value = '';
        if (appState.includeNegative) appState.manualEdited = false;
        renderPromptOutput();
        ctx.showToast('ネガティブ欄を空にしました（必要なパックだけ選べます）');
      });
    }
  }

  return {
    buildJapaneseRecipe,
    getEffectiveNegativeText,
    updatePatchPreviewHint,
    renderBatchExpressionPatchUI,
    updateDensityUI,
    updateExtractControlsUI,
    updateExtractPartialWarning,
    renderNegativePacksUI,
    renderPromptOutput,
    syncFormControls,
    bindEvents
  };
}
