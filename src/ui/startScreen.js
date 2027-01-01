// Simple 2-question Start Screen controller (preserving flex icon+text layout on .start-model-btn)
import { DRAFT_STORAGE_KEY } from '../data/defaultConfig.js';

export function createStartScreen(ctx) {
  let builderHistoryPushed = false;

  function syncStartScreenUI() {
    const startScreen = document.getElementById('start-screen');
    if (!startScreen) return;
    const appState = ctx.getState();
    const extOn = Boolean(appState.extendedMode);
    const extToggle = document.getElementById('start-extended-toggle');
    const extNote = document.getElementById('start-extended-note');
    const btnResume = document.getElementById('btn-start-resume');
    const modelBtns = document.querySelectorAll('.start-model-btn');

    if (extToggle) extToggle.checked = extOn;
    if (extNote) extNote.classList.toggle('hidden', !extOn);

    const curModel = appState.modelDialect || 'gemini_flux';
    modelBtns.forEach(btn => {
      const m = btn.dataset.startModel;
      const disabled = extOn && m !== 'sdxl_nai';
      const active = m === curModel;
      btn.disabled = disabled;
      if (disabled) {
        btn.className = 'start-model-btn flex items-center gap-3 text-left p-3 rounded-xl border border-slate-200 bg-slate-100 opacity-50 cursor-not-allowed transition-all';
      } else if (active) {
        btn.className = 'start-model-btn flex items-center gap-3 text-left p-3 rounded-xl border-2 border-indigo-500 bg-indigo-50/60 transition-all';
      } else {
        btn.className = 'start-model-btn flex items-center gap-3 text-left p-3 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 transition-all';
      }
    });

    if (btnResume) {
      let hasDraft = false;
      try { hasDraft = Boolean(localStorage.getItem(DRAFT_STORAGE_KEY)); } catch (e) {}
      btnResume.classList.toggle('hidden', !hasDraft);
    }
  }

  function returnToStartFromPopstate() {
    const startScreen = document.getElementById('start-screen');
    const builderShell = document.getElementById('builder-shell');
    if (!startScreen || !builderShell) return;
    builderHistoryPushed = false;
    syncStartScreenUI();
    builderShell.classList.add('hidden');
    builderShell.classList.remove('flex');
    startScreen.classList.remove('hidden');
    document.body.classList.add('start-active');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function enterBuilder(targetStep, runGachaAfter = false) {
    const startScreen = document.getElementById('start-screen');
    const builderShell = document.getElementById('builder-shell');
    if (!startScreen || !builderShell) return;
    const wasStart = document.body.classList.contains('start-active');
    startScreen.classList.add('hidden');
    builderShell.classList.remove('hidden');
    builderShell.classList.add('flex');
    document.body.classList.remove('start-active');
    if (wasStart && !builderHistoryPushed) {
      try {
        history.pushState({ overlay: 'builder' }, '');
        builderHistoryPushed = true;
      } catch (e) {}
    }

    if (targetStep >= 1 && targetStep <= 3) {
      ctx.getState().step = targetStep;
      ctx.updateStepUI();
    }
    ctx.renderAll();
    if (typeof ctx.autoExpandPrimaryBlockForStep === 'function') {
      ctx.autoExpandPrimaryBlockForStep(targetStep || ctx.getState().step || 1);
    }
    if (runGachaAfter) {
      ctx.runLockedCompatibleGacha();
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function returnToStart() {
    if (builderHistoryPushed && history.state && history.state.overlay === 'builder') {
      try { history.back(); return; } catch (e) {}
    }
    returnToStartFromPopstate();
  }

  function bindEvents() {
    const modelBtns = document.querySelectorAll('.start-model-btn');
    const stepBtns = document.querySelectorAll('.start-step-btn');
    const extToggle = document.getElementById('start-extended-toggle');
    const btnResume = document.getElementById('btn-start-resume');
    const btnStartGacha = document.getElementById('btn-start-gacha');
    const btnStartPresets = document.getElementById('btn-start-presets');
    const btnBackToStart = document.getElementById('btn-back-to-start');

    modelBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        const m = btn.dataset.startModel;
        const appState = ctx.getState();
        if (appState.extendedMode && m !== 'sdxl_nai') return;
        appState.modelDialect = m;
        const sel = document.getElementById('select-model-dialect');
        if (sel) sel.value = m;
        appState.manualEdited = false;
        syncStartScreenUI();
        ctx.renderAll();
        ctx.scheduleDraftSave();
      });
    });

    if (extToggle) {
      extToggle.addEventListener('change', e => ctx.setExtendedMode(e.target.checked));
    }

    stepBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        enterBuilder(Number(btn.dataset.startStep) || 1, false);
      });
    });

    if (btnStartGacha) {
      btnStartGacha.addEventListener('click', () => {
        ctx.getState().extractSteps = { 1: true, 2: true, 3: true };
        enterBuilder(1, true);
      });
    }

    if (btnResume) {
      btnResume.addEventListener('click', () => {
        const ok = ctx.loadDraftState();
        enterBuilder(ctx.getState().step || 1, false);
        if (ok) ctx.showToast('前回の作業状態を復元しました');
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

    const btnStartDuo = document.getElementById('btn-start-duo');
    if (btnStartDuo) {
      btnStartDuo.addEventListener('click', () => {
        ctx.getState().extractSteps = { 1: true, 2: true, 3: true };
        if (typeof ctx.setDuoEnabled === 'function') {
          ctx.setDuoEnabled(true, { enterBuilderStep: true });
        }
        enterBuilder(2, false);
      });
    }
  }

  return {
    syncStartScreenUI,
    enterBuilder,
    returnToStart,
    returnToStartFromPopstate,
    bindEvents
  };
}
