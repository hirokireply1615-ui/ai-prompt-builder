// Step navigation, block expand/collapse, focus mode, extended mode, and model dialect options

export function createStepNavigation(ctx) {
  const getState = () => ctx.getState();
  const getConfig = () => ctx.getConfig();

  function clearExtendedSelections() {
    const appState = getState();
    const config = getConfig();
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

  function updateModelDialectOptions() {
    const appState = getState();
    const sel = document.getElementById('select-model-dialect');
    const notice = document.getElementById('extended-model-notice');
    if (sel) {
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

    // Disable baseQuality checkbox outside SDXL / NovelAI to avoid misleading users
    const dialect = appState.modelDialect || 'gemini_flux';
    const isSdxl = dialect === 'sdxl_nai';
    const chkBaseQuality = document.getElementById('chk-base-quality');
    const bqHint = document.getElementById('base-quality-dialect-hint');
    if (chkBaseQuality) {
      chkBaseQuality.disabled = !isSdxl;
      const bqLabel = chkBaseQuality.closest('label');
      if (bqLabel) {
        bqLabel.classList.toggle('opacity-60', !isSdxl);
        bqLabel.classList.toggle('cursor-not-allowed', !isSdxl);
        bqLabel.classList.toggle('cursor-pointer', isSdxl);
      }
    }
    if (bqHint) {
      bqHint.textContent = isSdxl ? '' : '（SDXL/NAI時のみ反映）';
    }
  }

  function syncExtendedModeCheckboxes() {
    const isExt = Boolean(getState().extendedMode);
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
    ctx.pushHistory();
    const appState = getState();
    appState.extendedMode = Boolean(enabled);
    if (appState.extendedMode) {
      let minorCleared = false;
      if (appState.ageGroup === 'ag1' || appState.ageGroup === 'ag2') {
        appState.ageGroup = 'ag4';
        minorCleared = true;
      }
      if (appState.modelDialect !== 'sdxl_nai') {
        appState.modelDialect = 'sdxl_nai';
        ctx.showToast(minorCleared
          ? '拡張モードON：未成年年齢区分を青年(20代)へ変更し、SDXL / NovelAIに切り替えました'
          : '拡張モードON：規約上対応外モデルを除外し SDXL / NovelAI に切り替えました');
      } else if (minorCleared) {
        ctx.showToast('拡張モードON：未成年年齢区分は選択不可のため青年(20代)へ変更しました');
      } else {
        ctx.showToast('大人向け拡張モードをONにしました');
      }
    } else {
      clearExtendedSelections();
      ctx.showToast('大人向け拡張モードをOFFにしました');
    }
    syncExtendedModeCheckboxes();
    appState.manualEdited = false;
    ctx.renderAll();
    ctx.syncStartScreenUI();
  }

  function setBlockExpanded(bNum, expanded) {
    const body = document.getElementById(`block-body-${bNum}`);
    const btn = document.querySelector(`[data-block-toggle="${bNum}"]`);
    if (!body || !btn) return;
    body.classList.toggle('hidden', !expanded);
    btn.setAttribute('aria-expanded', expanded ? 'true' : 'false');
    const lbl = btn.querySelector('.block-toggle-label');
    if (lbl) lbl.textContent = expanded ? '閉じる ▲' : '開く ▼';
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

  function updateStepProgressUI() {
    const appState = getState();
    const s1Done = [
      Boolean(appState.style),
      Boolean(appState.gender),
      Boolean(appState.hairLength || appState.hairColor),
      Boolean((appState.eyeColor && appState.eyeColor.length) || (appState.eyes && appState.eyes.length))
    ].filter(Boolean).length;
    const p1 = document.getElementById('step-progress-1');
    const st1 = document.getElementById('step-status-1');
    if (p1) p1.style.width = `${Math.round((s1Done / 4) * 100)}%`;
    if (st1) st1.textContent = s1Done === 4 ? '準備OK' : `${s1Done}/4`;

    const s2Done = [
      Boolean(appState.expression || appState.gaze),
      Boolean((appState.pose && appState.pose.length) || (appState.composition && appState.composition.length)),
      Boolean(appState.outfit || appState.outfitColor)
    ].filter(Boolean).length;
    const p2 = document.getElementById('step-progress-2');
    const st2 = document.getElementById('step-status-2');
    if (p2) p2.style.width = `${Math.round((s2Done / 3) * 100)}%`;
    if (st2) st2.textContent = s2Done === 3 ? '準備OK' : `${s2Done}/3`;

    const p3 = document.getElementById('step-progress-3');
    const st3 = document.getElementById('step-status-3');
    if (appState.whiteBg) {
      if (p3) p3.style.width = '100%';
      if (st3) st3.textContent = '白背景';
    } else {
      const s3Done = [
        Boolean(appState.background || (appState.bgExtra || '').trim()),
        Boolean((appState.lighting && appState.lighting.length) || (appState.effect && appState.effect.length))
      ].filter(Boolean).length;
      if (p3) p3.style.width = `${Math.round((s3Done / 2) * 100)}%`;
      if (st3) st3.textContent = s3Done === 2 ? '準備OK' : `${s3Done}/2`;
    }
  }

  function updateStepUI() {
    const appState = getState();
    document.querySelectorAll('.step-tab').forEach(tab => {
      const s = Number(tab.dataset.step);
      const badge = tab.querySelector('.step-badge');
      if (s === appState.step) {
        tab.className = 'step-tab flex flex-col justify-between px-2.5 py-1.5 rounded-xl border text-left transition-all border-indigo-600 bg-indigo-50 text-indigo-950 shadow-sm';
        if (badge) badge.className = 'step-badge w-5 h-5 rounded-md flex items-center justify-center text-[11px] font-bold shrink-0 bg-indigo-600 text-white';
      } else {
        tab.className = 'step-tab flex flex-col justify-between px-2.5 py-1.5 rounded-xl border text-left transition-all border-slate-200 bg-white text-slate-600 hover:bg-slate-50';
        if (badge) badge.className = 'step-badge w-5 h-5 rounded-md flex items-center justify-center text-[11px] font-bold shrink-0 bg-slate-100 text-slate-600';
      }
    });

    const banner = document.getElementById('step-banner');
    const bTitle = document.getElementById('step-banner-title');
    const bDesc = document.getElementById('step-banner-desc');
    const sheetSection = document.getElementById('step1-sheet-modes');
    const sheetHint = document.getElementById('step1-sheet-hint');

    if (banner && bTitle && bDesc && sheetSection && sheetHint) {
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
    }

    const bgWrapper = document.getElementById('bg-options-wrapper');
    if (bgWrapper) {
      bgWrapper.classList.toggle('opacity-40', Boolean(appState.whiteBg));
      bgWrapper.classList.toggle('pointer-events-none', Boolean(appState.whiteBg));
    }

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
          if (b2Body) {
            if (isFocus) {
              b2Body.classList.add('hidden');
            } else {
              b2Body.classList.remove('hidden');
              b2Body.classList.add('locked-block', 'locked-block-interactive', 'rounded-xl', 'p-2.5');
            }
          }
          badge.classList.toggle('hidden', isFocus);
          badge.classList.toggle('inline-flex', !isFocus);
        } else if (appState.step === 2) {
          if (b2TitleEl) b2TitleEl.textContent = '② 構図・カメラアングル';
          if (b2DescEl) b2DescEl.textContent = '引き・角度・レンズ・余白・比率を決めます';
          sec.classList.remove('locked-block');
          if (b2Body) b2Body.classList.remove('hidden', 'locked-block', 'locked-block-interactive', 'rounded-xl', 'p-2.5');
          badge.classList.add('hidden');
          badge.classList.remove('inline-flex');
        } else {
          if (b2Body) {
            b2Body.classList.remove('hidden');
            b2Body.classList.add('locked-block-interactive');
          }
          sec.classList.add('locked-block');
          badge.classList.remove('hidden');
          badge.classList.add('inline-flex');
        }
        return;
      }

      sec.classList.toggle('hidden', isFocus && isLocked);
      if (isLocked) {
        sec.classList.add('locked-block');
        Array.from(sec.children).forEach((child, idx) => {
          if (idx > 0) child.classList.add('locked-block-interactive');
          else child.querySelectorAll('button, input, label').forEach(b => b.classList.add('locked-block-interactive'));
        });
        badge.classList.remove('hidden');
        badge.classList.add('inline-flex');
      } else {
        sec.classList.remove('locked-block');
        Array.from(sec.children).forEach((child, idx) => {
          if (idx > 0) child.classList.remove('locked-block-interactive');
          else child.querySelectorAll('button, input, label').forEach(b => b.classList.remove('locked-block-interactive'));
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
    syncToggleAllButtonLabel();
  }

  function switchStep(nextStep, { scrollTop = false, recordHistory = false } = {}) {
    const safeStep = Math.min(3, Math.max(1, Number(nextStep) || 1));
    const appState = getState();
    if (recordHistory && safeStep !== appState.step) {
      ctx.pushHistory();
    }
    appState.step = safeStep;
    if (!ctx.getWhiteBgManualOverride()) {
      appState.whiteBg = (safeStep !== 3);
    } else if (safeStep === 3) {
      appState.whiteBg = false;
    }
    appState.manualEdited = false;
    ctx.renderAll();
    ctx.scheduleDraftSave();
    if (scrollTop) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }

  function bindEvents() {
    const focusChk = document.getElementById('chk-focus-mode');
    if (focusChk) {
      focusChk.addEventListener('change', e => {
        getState().focusMode = e.target.checked;
        updateStepUI();
        ctx.scheduleDraftSave();
      });
    }

    document.querySelectorAll('.step-tab').forEach(btn => {
      btn.addEventListener('click', () => {
        switchStep(Number(btn.dataset.step));
      });
    });

    const btnMobilePrev = document.getElementById('btn-mobile-prev');
    const btnMobileNext = document.getElementById('btn-mobile-next');
    if (btnMobilePrev) {
      btnMobilePrev.addEventListener('click', () => {
        const cur = getState().step || 1;
        if (cur > 1) switchStep(cur - 1, { scrollTop: true });
      });
    }
    if (btnMobileNext) {
      btnMobileNext.addEventListener('click', () => {
        const cur = getState().step || 1;
        if (cur < 3) switchStep(cur + 1, { scrollTop: true });
      });
    }

    document.querySelectorAll('[data-block-toggle]').forEach(btn => {
      btn.addEventListener('click', () => {
        const bNum = btn.dataset.blockToggle;
        const body = document.getElementById(`block-body-${bNum}`);
        if (!body) return;
        setBlockExpanded(bNum, body.classList.contains('hidden'));
        syncToggleAllButtonLabel();
      });
    });

    const btnToggleAll = document.getElementById('btn-toggle-all-details');
    if (btnToggleAll) {
      btnToggleAll.addEventListener('click', () => {
        const visibleBodies = [1, 2, 3, 4, 5]
          .filter(n => {
            const sec = document.getElementById(`block-${n}`);
            return sec && sec.offsetParent !== null;
          })
          .map(n => ({ n, body: document.getElementById(`block-body-${n}`) }))
          .filter(x => x.body);
        const allOpen = visibleBodies.length > 0 && visibleBodies.every(x => !x.body.classList.contains('hidden'));
        visibleBodies.forEach(x => setBlockExpanded(x.n, !allOpen));
        btnToggleAll.textContent = allOpen ? 'すべて開く' : 'すべて閉じる';
        ctx.setGuideMood(allOpen ? 'neutral' : 'smug', allOpen ? 'スッキリたたんだよ！' : 'このステップの項目を開いたよ。高度な設定はまだ閉じてあるよ。');
      });
    }

    const chkExt = document.getElementById('chk-extended-mode');
    if (chkExt) chkExt.addEventListener('change', e => setExtendedMode(e.target.checked));
    const chkEditorExt = document.getElementById('chk-editor-extended-mode');
    if (chkEditorExt) chkEditorExt.addEventListener('change', e => setExtendedMode(e.target.checked));

    document.querySelectorAll('input[name="step1_outfit_mode"]').forEach(radio => {
      radio.addEventListener('change', e => {
        ctx.pushHistory();
        const appState = getState();
        appState.step1OutfitMode = e.target.value;
        appState.manualEdited = false;
        ctx.renderAll();
      });
    });

    const btnJumpOutfit = document.getElementById('btn-jump-step2-outfit');
    if (btnJumpOutfit) {
      btnJumpOutfit.addEventListener('click', () => {
        switchStep(2);
        setBlockExpanded(4, true);
        setTimeout(() => {
          const outfitEl = document.getElementById('chips-outfit') || document.getElementById('block-4');
          if (outfitEl) outfitEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }, 60);
        ctx.setGuideMood('wink', '衣装を選んだら Step① に戻ってもそのまま反映されるよ！');
      });
    }
  }

  return {
    switchStep,
    updateStepUI,
    updateStepProgressUI,
    setBlockExpanded,
    syncToggleAllButtonLabel,
    syncExtendedModeCheckboxes,
    setExtendedMode,
    updateModelDialectOptions,
    bindEvents
  };
}
