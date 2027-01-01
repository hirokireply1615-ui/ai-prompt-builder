// Duo (2-character) scene composer UI panel controller (strictly static Tailwind classes)
import {
  DUO_LAYOUTS,
  DUO_INTERACTIONS,
  DUO_PARTNER_TEMPLATES,
  normalizeDuoState,
  getDuoTemplate,
  getDuoInteraction,
  extractCharacterSnapshot,
  resolveDuoCharacter,
  isEmptyCharacterData,
  swapDuoSlotsCore,
  pickContrastingPartnerCore,
  detectDuoColorBleedRisk,
  buildDuoCharacterSummaryCore,
  buildDuoNaiV4PartsCore,
  buildDuoChatInstructionCore
} from '../modules/duoScene.js';
import { resolveColorBalancePalette } from '../modules/colorHarmony.js';
import {
  buildPromptBlocksCore,
  formatPromptBlocksCore,
  getEffectiveNegativeTextCore,
  findLabelFromConfig
} from '../modules/promptBuilder.js';
import { buildDuoModeGuideMessage, buildDuoInteractionGuideMessage } from '../modules/guideCompanion.js';

export function createDuoPanel(ctx) {
  let activeInteractionGenre = 'all';

  const getState = () => ctx.getState();
  const getConfig = () => ctx.getConfig();
  const findLabel = (catKey, id) => findLabelFromConfig(getConfig(), catKey, id);

  function renderSwatches(el, charData) {
    if (!el) return;
    const pal = resolveColorBalancePalette(charData || {}, { findLabel });
    el.innerHTML = '';
    [
      { hex: pal.subHex, title: `髪色: ${pal.subLabel}` },
      { hex: pal.accHex, title: `瞳色: ${pal.accLabel}` },
      { hex: pal.mainHex, title: `服色: ${pal.mainLabel}` }
    ].forEach(dot => {
      const sp = document.createElement('span');
      sp.className = 'w-3 h-3 rounded-full border border-black/15 shrink-0';
      sp.style.backgroundColor = dot.hex;
      sp.title = dot.title;
      el.appendChild(sp);
    });
  }

  function populateSourceSelect(sel, slot, slotKey) {
    if (!sel) return;
    const records = (typeof ctx.getSavedRecords === 'function' ? ctx.getSavedRecords() : []) || [];
    const currentValue = slot.source === 'current'
      ? 'current'
      : (slot.source === 'record' && slot.recordId)
        ? `record:${slot.recordId}`
        : (slot.source === 'template' && slot.recordId)
          ? `tpl:${slot.recordId}`
          : '';

    sel.innerHTML = '';
    const addOpt = (value, text) => {
      const opt = document.createElement('option');
      opt.value = value;
      opt.textContent = text;
      sel.appendChild(opt);
    };

    if (slotKey === 'A') {
      addOpt('current', '編集中のキャラ（ライブ連動）');
    } else {
      addOpt('', '— 切替先を選択 —');
    }

    if (records.length > 0) {
      const recGroup = document.createElement('optgroup');
      recGroup.label = '保存した作成記録';
      records.forEach(rec => {
        if (!rec || !rec.id) return;
        const opt = document.createElement('option');
        opt.value = `record:${rec.id}`;
        opt.textContent = `📌 ${rec.name || '記録'}`;
        recGroup.appendChild(opt);
      });
      sel.appendChild(recGroup);
    }

    const tplGroup = document.createElement('optgroup');
    tplGroup.label = '内蔵パートナーテンプレート';
    DUO_PARTNER_TEMPLATES.forEach(tpl => {
      const opt = document.createElement('option');
      opt.value = `tpl:${tpl.id}`;
      opt.textContent = `✨ ${tpl.label}`;
      tplGroup.appendChild(opt);
    });
    sel.appendChild(tplGroup);

    sel.value = Array.from(sel.options).some(o => o.value === currentValue)
      ? currentValue
      : (slotKey === 'A' ? 'current' : '');
  }

  function populateExpressionSelect(sel, value) {
    if (!sel) return;
    const config = getConfig();
    const appState = getState();
    const items = ((config.categories && config.categories.expression && config.categories.expression.items) || [])
      .filter(it => !it.extendedOnly || appState.extendedMode);
    sel.innerHTML = '';
    const defOpt = document.createElement('option');
    defOpt.value = '';
    defOpt.textContent = '元の表情のまま（上書きしない）';
    sel.appendChild(defOpt);
    items.forEach(it => {
      const opt = document.createElement('option');
      opt.value = it.id;
      opt.textContent = it.label;
      sel.appendChild(opt);
    });
    sel.value = value || '';
  }

  function ensurePartnerIfEmpty(appState) {
    appState.duo = normalizeDuoState(appState.duo);
    const charB = resolveDuoCharacter(appState, 'B');
    if (isEmptyCharacterData(charB.data)) {
      const charA = resolveDuoCharacter(appState, 'A');
      const altTpl = DUO_PARTNER_TEMPLATES.find(t => t.snapshot.hairColor !== charA.data.hairColor && t.snapshot.outfitColor !== charA.data.outfitColor)
        || DUO_PARTNER_TEMPLATES[1]
        || DUO_PARTNER_TEMPLATES[0];
      if (altTpl) {
        appState.duo.slotB = {
          source: 'template',
          recordId: altTpl.id,
          name: altTpl.label,
          snapshot: JSON.parse(JSON.stringify(altTpl.snapshot)),
          expressionOverride: '',
          poseNote: ''
        };
      }
    }
  }

  function setDuoEnabled(enabled, { enterBuilderStep = false } = {}) {
    ctx.pushHistory();
    const appState = getState();
    appState.duo = normalizeDuoState(appState.duo);
    appState.duo.enabled = Boolean(enabled);
    if (appState.duo.enabled) {
      ensurePartnerIfEmpty(appState);
      const ex = appState.extractSteps || { 1: true, 2: true, 3: true };
      if (ex[1] && !ex[2] && !ex[3]) {
        appState.extractSteps = { 1: true, 2: true, 3: true };
      }
      if (enterBuilderStep) {
        appState.step = 2;
      }
    }
    appState.manualEdited = false;
    ctx.renderAll();
    ctx.scheduleDraftSave();
    const guideMsg = buildDuoModeGuideMessage(appState.duo.enabled);
    if (guideMsg) ctx.setGuideMood(guideMsg.mood, guideMsg.text, guideMsg.label);
    ctx.showToast(appState.duo.enabled ? '👥 2人シーンモードをONにしました' : '👤 1人制作モードに戻しました');
  }

  function assignRecordToSlot(slotKey, rec) {
    if (!rec || !rec.state) return;
    ctx.pushHistory();
    const appState = getState();
    appState.duo = normalizeDuoState(appState.duo);
    appState.duo.enabled = true;
    const key = slotKey === 'B' ? 'slotB' : 'slotA';
    appState.duo[key] = {
      source: 'record',
      recordId: rec.id || '',
      name: rec.name || (slotKey === 'B' ? 'キャラB' : 'キャラA'),
      snapshot: extractCharacterSnapshot(rec.state),
      expressionOverride: '',
      poseNote: ''
    };
    const ex = appState.extractSteps || { 1: true, 2: true, 3: true };
    if (ex[1] && !ex[2] && !ex[3]) {
      appState.extractSteps = { 1: true, 2: true, 3: true };
    }
    ensurePartnerIfEmpty(appState);
    appState.manualEdited = false;
    ctx.closeModal('modal-records');
    ctx.renderAll();
    ctx.scheduleDraftSave();
    ctx.showToast(`「${rec.name || '記録'}」をキャラ${slotKey}にセットしました`);
  }

  function renderDuoUI() {
    const appState = getState();
    const config = getConfig();
    appState.duo = normalizeDuoState(appState.duo);
    const duo = appState.duo;
    const isDuo = Boolean(duo.enabled);

    const btnSolo = document.getElementById('btn-scene-mode-solo');
    const btnDuo = document.getElementById('btn-scene-mode-duo');
    if (btnSolo) {
      btnSolo.setAttribute('aria-pressed', isDuo ? 'false' : 'true');
      btnSolo.className = !isDuo
        ? 'px-2 py-1 rounded-lg bg-white text-indigo-700 shadow-sm transition-all'
        : 'px-2 py-1 rounded-lg text-slate-600 hover:text-slate-900 transition-all';
    }
    if (btnDuo) {
      btnDuo.setAttribute('aria-pressed', isDuo ? 'true' : 'false');
      btnDuo.className = isDuo
        ? 'px-2 py-1 rounded-lg bg-rose-600 text-white shadow-sm transition-all'
        : 'px-2 py-1 rounded-lg text-slate-600 hover:text-slate-900 transition-all';
    }

    const panel = document.getElementById('duo-composer-panel');
    if (panel) panel.classList.toggle('hidden', !isDuo);

    const copyHelpers = document.getElementById('duo-copy-helpers');
    if (copyHelpers) copyHelpers.classList.toggle('hidden', !isDuo);

    if (!isDuo) return;

    const charA = resolveDuoCharacter(appState, 'A');
    const charB = resolveDuoCharacter(appState, 'B');

    renderSwatches(document.getElementById('duo-slot-a-swatches'), charA.data);
    renderSwatches(document.getElementById('duo-slot-b-swatches'), charB.data);

    const nameA = document.getElementById('duo-slot-a-name');
    const nameB = document.getElementById('duo-slot-b-name');
    if (nameA) nameA.textContent = charA.name;
    if (nameB) nameB.textContent = charB.name;

    const sumA = document.getElementById('duo-slot-a-summary');
    const sumB = document.getElementById('duo-slot-b-summary');
    if (sumA) sumA.textContent = buildDuoCharacterSummaryCore(charA.data, config);
    if (sumB) sumB.textContent = buildDuoCharacterSummaryCore(charB.data, config);

    const noteA = document.getElementById('duo-slot-a-source-note');
    if (noteA) {
      noteA.textContent = duo.slotA.source === 'current'
        ? '※ 下のブロック③/④の変更にリアルタイム連動中'
        : '※ スナップショット固定中（記録または複製）';
    }

    populateSourceSelect(document.getElementById('select-duo-source-a'), duo.slotA, 'A');
    populateSourceSelect(document.getElementById('select-duo-source-b'), duo.slotB, 'B');
    populateExpressionSelect(document.getElementById('select-duo-expr-a'), duo.slotA.expressionOverride);
    populateExpressionSelect(document.getElementById('select-duo-expr-b'), duo.slotB.expressionOverride);

    const poseA = document.getElementById('input-duo-pose-a');
    const poseB = document.getElementById('input-duo-pose-b');
    if (poseA && document.activeElement !== poseA) poseA.value = duo.slotA.poseNote || '';
    if (poseB && document.activeElement !== poseB) poseB.value = duo.slotB.poseNote || '';

    const chkAntiBleed = document.getElementById('chk-duo-anti-bleed');
    if (chkAntiBleed) chkAntiBleed.checked = duo.antiBleed !== false;

    const bleedBadge = document.getElementById('duo-bleed-badge');
    if (bleedBadge) {
      const bleed = detectDuoColorBleedRisk(charA.data, charB.data);
      if (isEmptyCharacterData(charB.data)) {
        bleedBadge.textContent = '⚠ キャラB未設定';
        bleedBadge.className = 'text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 border border-amber-300';
      } else if (bleed.hasRisk) {
        bleedBadge.textContent = '⚠ 色かぶり注意';
        bleedBadge.className = 'text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 border border-amber-300';
        bleedBadge.title = bleed.reason;
      } else {
        bleedBadge.textContent = '✓ 色分離OK';
        bleedBadge.className = 'text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-200';
        bleedBadge.title = '2人の髪色・服色が分かれており混ざりにくい配色です';
      }
    }

    // Layout chips
    const layoutWrap = document.getElementById('duo-layout-chips');
    if (layoutWrap) {
      layoutWrap.innerHTML = '';
      DUO_LAYOUTS.forEach(l => {
        const isSel = duo.layout === l.id;
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = isSel
          ? 'px-2.5 py-1.5 rounded-lg bg-indigo-600 border border-indigo-600 text-white text-[11px] font-bold shadow-sm transition-colors'
          : 'px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 text-slate-700 hover:bg-indigo-50 text-[11px] font-medium transition-colors';
        btn.title = l.desc;
        btn.setAttribute('aria-pressed', isSel ? 'true' : 'false');
        btn.textContent = l.label;
        btn.addEventListener('click', () => {
          ctx.pushHistory();
          getState().duo.layout = l.id;
          getState().manualEdited = false;
          ctx.renderAll();
          ctx.scheduleDraftSave();
        });
        layoutWrap.appendChild(btn);
      });
    }

    // Interaction genre tabs
    document.querySelectorAll('.duo-inter-genre-btn').forEach(btn => {
      const isAct = btn.dataset.duoGenre === activeInteractionGenre;
      btn.className = isAct
        ? 'duo-inter-genre-btn px-2 py-0.5 rounded-md font-semibold bg-rose-600 text-white'
        : 'duo-inter-genre-btn px-2 py-0.5 rounded-md font-medium bg-slate-100 text-slate-600 hover:bg-slate-200';
    });

    // Interaction chips
    const interWrap = document.getElementById('duo-interaction-chips');
    if (interWrap) {
      interWrap.innerHTML = '';
      const noneBtn = document.createElement('button');
      noneBtn.type = 'button';
      const isNone = !duo.interaction;
      noneBtn.className = isNone
        ? 'px-2.5 py-1 rounded-lg bg-slate-700 border border-slate-700 text-white text-[11px] font-bold transition-colors'
        : 'px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-slate-600 hover:bg-slate-100 text-[11px] font-medium transition-colors';
      noneBtn.textContent = '指定なし';
      noneBtn.addEventListener('click', () => {
        ctx.pushHistory();
        getState().duo.interaction = '';
        getState().manualEdited = false;
        ctx.renderAll();
        ctx.scheduleDraftSave();
      });
      interWrap.appendChild(noneBtn);

      DUO_INTERACTIONS
        .filter(i => activeInteractionGenre === 'all' || i.genre === activeInteractionGenre)
        .forEach(inter => {
          const isSel = duo.interaction === inter.id;
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = isSel
            ? 'px-2.5 py-1 rounded-lg bg-rose-600 border border-rose-600 text-white text-[11px] font-bold shadow-sm transition-colors'
            : 'px-2.5 py-1 rounded-lg bg-white border border-rose-200 text-slate-700 hover:bg-rose-50 text-[11px] font-medium transition-colors';
          btn.title = inter.desc;
          btn.setAttribute('aria-pressed', isSel ? 'true' : 'false');
          btn.textContent = inter.label;
          btn.addEventListener('click', () => {
            ctx.pushHistory();
            const st = getState();
            st.duo.interaction = isSel ? '' : inter.id;
            st.manualEdited = false;
            ctx.renderAll();
            ctx.scheduleDraftSave();
            if (!isSel) {
              const msg = buildDuoInteractionGuideMessage(getDuoInteraction(inter.id));
              if (msg) ctx.setGuideMood(msg.mood, msg.text, msg.label);
            }
          });
          interWrap.appendChild(btn);
        });
    }

    const naiBox = document.getElementById('duo-nai-split-box');
    if (naiBox) {
      naiBox.classList.toggle('hidden', (appState.modelDialect || 'gemini_flux') !== 'sdxl_nai');
    }
  }

  function applySourceSelection(slotKey, rawVal) {
    ctx.pushHistory();
    const appState = getState();
    appState.duo = normalizeDuoState(appState.duo);
    const key = slotKey === 'B' ? 'slotB' : 'slotA';
    const records = (typeof ctx.getSavedRecords === 'function' ? ctx.getSavedRecords() : []) || [];

    if (rawVal === 'current' && slotKey === 'A') {
      appState.duo.slotA = {
        source: 'current',
        recordId: '',
        name: '現在のキャラ',
        snapshot: null,
        expressionOverride: appState.duo.slotA.expressionOverride || '',
        poseNote: appState.duo.slotA.poseNote || ''
      };
    } else if (rawVal.startsWith('record:')) {
      const recId = rawVal.slice('record:'.length);
      const rec = records.find(r => r && r.id === recId);
      if (rec && rec.state) {
        appState.duo[key] = {
          source: 'record',
          recordId: rec.id,
          name: rec.name || (slotKey === 'B' ? 'キャラB' : 'キャラA'),
          snapshot: extractCharacterSnapshot(rec.state),
          expressionOverride: '',
          poseNote: ''
        };
      }
    } else if (rawVal.startsWith('tpl:')) {
      const tplId = rawVal.slice('tpl:'.length);
      const tpl = getDuoTemplate(tplId);
      if (tpl) {
        appState.duo[key] = {
          source: 'template',
          recordId: tpl.id,
          name: tpl.label,
          snapshot: JSON.parse(JSON.stringify(tpl.snapshot)),
          expressionOverride: '',
          poseNote: ''
        };
      }
    } else if (slotKey === 'B' && !rawVal) {
      appState.duo.slotB = {
        source: 'empty',
        recordId: '',
        name: '未設定',
        snapshot: null,
        expressionOverride: '',
        poseNote: ''
      };
    }
    appState.manualEdited = false;
    ctx.renderAll();
    ctx.scheduleDraftSave();
  }

  function bindEvents() {
    document.getElementById('btn-scene-mode-solo')?.addEventListener('click', () => {
      if (!getState().duo?.enabled) return;
      setDuoEnabled(false);
    });
    document.getElementById('btn-scene-mode-duo')?.addEventListener('click', () => {
      if (getState().duo?.enabled) return;
      setDuoEnabled(true);
    });
    document.getElementById('btn-duo-exit')?.addEventListener('click', () => setDuoEnabled(false));

    document.getElementById('btn-duo-swap')?.addEventListener('click', () => {
      ctx.pushHistory();
      ctx.setState(swapDuoSlotsCore(getState()));
      ctx.renderAll();
      ctx.scheduleDraftSave();
      ctx.showToast('左右のキャラA / Bを入れ替えました');
    });

    document.getElementById('select-duo-source-a')?.addEventListener('change', e => applySourceSelection('A', e.target.value));
    document.getElementById('select-duo-source-b')?.addEventListener('change', e => applySourceSelection('B', e.target.value));

    const openRecordsForSlot = () => {
      document.getElementById('btn-open-records')?.click();
    };
    document.getElementById('btn-duo-pick-record-a')?.addEventListener('click', openRecordsForSlot);
    document.getElementById('btn-duo-pick-record-b')?.addEventListener('click', openRecordsForSlot);

    document.getElementById('btn-duo-a-use-current')?.addEventListener('click', () => {
      applySourceSelection('A', 'current');
      ctx.showToast('キャラAを現在の編集キャラへ連動させました');
    });

    document.getElementById('btn-duo-b-from-current')?.addEventListener('click', () => {
      ctx.pushHistory();
      const appState = getState();
      appState.duo = normalizeDuoState(appState.duo);
      appState.duo.slotB = {
        source: 'custom',
        recordId: '',
        name: '編集キャラの複製',
        snapshot: extractCharacterSnapshot(appState),
        expressionOverride: '',
        poseNote: ''
      };
      appState.manualEdited = false;
      ctx.renderAll();
      ctx.scheduleDraftSave();
      ctx.showToast('現在の編集キャラをキャラBへ複製しました（髪色や服色を変えると混ざり防止に◎）');
    });

    document.getElementById('btn-duo-b-random')?.addEventListener('click', () => {
      ctx.pushHistory();
      const appState = getState();
      appState.duo = normalizeDuoState(appState.duo);
      const charA = resolveDuoCharacter(appState, 'A');
      const snap = pickContrastingPartnerCore(charA.data, getConfig(), {
        extendedMode: Boolean(appState.extendedMode)
      });
      appState.duo.slotB = {
        source: 'custom',
        recordId: '',
        name: '対比ランダム相棒',
        snapshot: snap,
        expressionOverride: '',
        poseNote: ''
      };
      appState.manualEdited = false;
      ctx.renderAll();
      ctx.scheduleDraftSave();
      ctx.showToast('キャラAと別色の対比パートナーをランダム作成しました');
    });

    document.getElementById('select-duo-expr-a')?.addEventListener('change', e => {
      ctx.pushHistory();
      getState().duo.slotA.expressionOverride = e.target.value;
      getState().manualEdited = false;
      ctx.renderPromptOutput();
      ctx.scheduleDraftSave();
    });
    document.getElementById('select-duo-expr-b')?.addEventListener('change', e => {
      ctx.pushHistory();
      getState().duo.slotB.expressionOverride = e.target.value;
      getState().manualEdited = false;
      ctx.renderPromptOutput();
      ctx.scheduleDraftSave();
    });

    document.getElementById('input-duo-pose-a')?.addEventListener('input', e => {
      getState().duo.slotA.poseNote = e.target.value;
      getState().manualEdited = false;
      ctx.renderPromptOutput();
    });
    document.getElementById('input-duo-pose-b')?.addEventListener('input', e => {
      getState().duo.slotB.poseNote = e.target.value;
      getState().manualEdited = false;
      ctx.renderPromptOutput();
    });

    document.getElementById('chk-duo-anti-bleed')?.addEventListener('change', e => {
      ctx.pushHistory();
      getState().duo.antiBleed = e.target.checked;
      getState().manualEdited = false;
      ctx.renderPromptOutput();
      ctx.scheduleDraftSave();
    });

    document.querySelectorAll('.duo-inter-genre-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        activeInteractionGenre = btn.dataset.duoGenre || 'all';
        renderDuoUI();
      });
    });

    document.getElementById('btn-copy-duo-ref-chat')?.addEventListener('click', () => {
      const appState = getState();
      const config = getConfig();
      const fullPrompt = (document.getElementById('output-prompt')?.value || '').trim();
      if (!fullPrompt) return ctx.showToast('プロンプトが空です', 'error');
      const payload = buildDuoChatInstructionCore(appState, config, fullPrompt, {
        refImages: true,
        effectiveNegative: getEffectiveNegativeTextCore(appState)
      });
      ctx.copyText(payload, '設定画2枚添付用の2人指示文をコピーしました！1枚目=A、2枚目=Bとして添付してください');
    });

    const copyNaiPart = (partKey, label) => {
      const appState = getState();
      const config = getConfig();
      const blocks = buildPromptBlocksCore({ ...appState, modelDialect: 'sdxl_nai' }, config);
      const parts = buildDuoNaiV4PartsCore(appState, config, blocks, getEffectiveNegativeTextCore(appState));
      if (partKey === 'base') {
        const text = parts.basePrompt || formatPromptBlocksCore(blocks, 'sdxl_nai');
        ctx.copyText(text, `${label}をコピーしました`);
      } else if (partKey === 'c1') {
        ctx.copyText(parts.char1Prompt, `${label}（配置目安: ${parts.char1Pos}）をコピーしました`);
      } else if (partKey === 'c2') {
        ctx.copyText(parts.char2Prompt, `${label}（配置目安: ${parts.char2Pos}）をコピーしました`);
      }
    };

    document.getElementById('btn-copy-duo-nai-base')?.addEventListener('click', () => copyNaiPart('base', 'NAI V4 全体ベースプロンプト'));
    document.getElementById('btn-copy-duo-nai-c1')?.addEventListener('click', () => copyNaiPart('c1', 'NAI V4 キャラ1（左）'));
    document.getElementById('btn-copy-duo-nai-c2')?.addEventListener('click', () => copyNaiPart('c2', 'NAI V4 キャラ2（右）'));
  }

  return {
    renderDuoUI,
    setDuoEnabled,
    assignRecordToSlot,
    bindEvents
  };
}
