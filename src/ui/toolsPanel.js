// Search, selected chips tray, color balance bar, emphasis tray, locked gacha, 1-axis spin, mood packs, atmosphere filter, and reverse prompt import
import { diagnoseHarmony, resolveColorBalancePalette } from '../modules/colorHarmony.js';
import { isDnaAxisLocked, compileStyleDnaCore } from '../modules/styleDna.js';
import {
  GACHA_AXES,
  MOOD_SCENE_PACKS,
  pickRandomItemObjFromConfig,
  runLockedCompatibleGachaCore
} from '../modules/gacha.js';
import { ATMOSPHERE_FILTERS, findLabelFromConfig } from '../modules/promptBuilder.js';
import { parseReversePrompt } from '../modules/reverseImport.js';
import { searchCatalogItems } from '../modules/searchHelper.js';
import { CHIP_GROUP_SPECS } from './chipsView.js';
import { escapeHtml } from './domUtils.js';

const WEIGHT_CYCLE = [1, 1.2, 1.35, 0.85];
const WEIGHT_TARGET_CATS = [
  ['style', 'style'], ['hairColor', 'hairColor'], ['hairLength', 'hairLength'],
  ['hairBangs', 'hairBangs'], ['hairArrange', 'hairArrange'], ['hairTexture', 'hairTexture'],
  ['eyes', 'eyes'], ['eyeColor', 'eyeColor'], ['eyebrowShape', 'eyebrowShape'], ['mouthMakeup', 'mouthMakeup'], ['charTraits', 'charTraits'],
  ['expression', 'expression'], ['pose', 'pose'], ['outfit', 'outfit'],
  ['outfitColor', 'outfitColor'], ['heldItem', 'heldItem'], ['background', 'background'],
  ['lighting', 'lighting'], ['effect', 'effect'], ['foreground', 'foreground']
];

export const CAT_TO_STATE_KEY = Object.fromEntries(
  CHIP_GROUP_SPECS.map(s => [s.catKey, s.stateKey])
);

export function createToolsPanel(ctx) {
  let creativeUndoSnapshot = null;
  let gachaUndoSnap = null;
  let reverseUndoSnap = null;

  const getState = () => ctx.getState();
  const getConfig = () => ctx.getConfig();
  const findLabel = (catKey, id) => findLabelFromConfig(getConfig(), catKey, id);

  function saveCreativeUndo() {
    creativeUndoSnapshot = JSON.parse(JSON.stringify(getState()));
    const undoBtn = document.getElementById('btn-spin-undo');
    if (undoBtn) undoBtn.classList.remove('hidden');
  }

  function renderColorBalanceBar() {
    const segMain = document.getElementById('cb-seg-main');
    const segSub = document.getElementById('cb-seg-sub');
    const segAcc = document.getElementById('cb-seg-accent');
    const legend = document.getElementById('color-balance-legend');
    const badge = document.getElementById('color-harmony-badge');
    if (!segMain || !segSub || !segAcc || !legend) return;

    const appState = getState();
    const dnaColorCompiled = isDnaAxisLocked(appState.styleDna, 'color')
      ? compileStyleDnaCore(appState.styleDna, appState.modelDialect || 'gemini_flux', { whiteBg: Boolean(appState.whiteBg) })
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
      { role: '10% 差し', hex: accHex, label: accLabel }
    ].map(x => `
      <div class="flex items-center gap-1 min-w-0 bg-slate-50 px-1.5 py-1 rounded-md border border-slate-100">
        <span class="w-2.5 h-2.5 rounded-sm shrink-0 border border-black/15" style="background-color:${x.hex}"></span>
        <span class="truncate"><b class="text-slate-700">${x.role}</b> ${escapeHtml(x.label)}</span>
      </div>
    `).join('');
  }

  function renderEmphasisTray() {
    const container = document.getElementById('emphasis-chips-container');
    const badge = document.getElementById('emphasis-active-badge');
    const resetBtn = document.getElementById('btn-reset-weights');
    const hint = document.getElementById('emphasis-format-hint');
    if (!container) return;

    const appState = getState();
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
        ctx.pushHistory();
        const st = getState();
        const idx = WEIGHT_CYCLE.indexOf(entry.weight);
        const next = WEIGHT_CYCLE[(idx + 1) % WEIGHT_CYCLE.length];
        if (next === 1) delete st.tagWeights[entry.key];
        else st.tagWeights[entry.key] = next;
        st.manualEdited = false;
        renderEmphasisTray();
        ctx.renderPromptOutput();
        ctx.scheduleDraftSave();
        if (next > 1) ctx.setGuideMood('smug', `「${entry.label}」を強め(${next})にしたよ！`);
        else if (next < 1) ctx.setGuideMood('neutral', `「${entry.label}」を控えめ(${next})にしたよ。`);
      });
      container.appendChild(btn);
    });
  }

  function renderGachaLockChips() {
    const wrap = document.getElementById('gacha-lock-chips');
    if (!wrap) return;
    const appState = getState();
    if (!appState.gachaLocks) {
      appState.gachaLocks = { style: false, body: false, hairColor: false, hairStyle: false, eyes: false, outfit: false, action: false, scene: false };
    }
    wrap.innerHTML = '';
    GACHA_AXES.forEach(ax => {
      const locked = Boolean(appState.gachaLocks[ax.key]);
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = locked
        ? 'px-2.5 py-1 rounded-full text-[11px] font-bold bg-amber-500 text-white border border-amber-600 shadow-sm transition-all'
        : 'px-2.5 py-1 rounded-full text-[11px] font-medium bg-white hover:bg-indigo-50 text-slate-700 border border-slate-200 transition-all';
      btn.textContent = `${locked ? '🔒' : '🔓'} ${ax.label}`;
      btn.addEventListener('click', () => {
        appState.gachaLocks[ax.key] = !locked;
        renderGachaLockChips();
        ctx.scheduleDraftSave();
        ctx.setGuideMood(
          appState.gachaLocks[ax.key] ? 'smug' : 'neutral',
          appState.gachaLocks[ax.key] ? `「${ax.label}」をロックしたよ！` : `「${ax.label}」のロックを外したよ。`
        );
      });
      wrap.appendChild(btn);
    });
  }

  function runLockedCompatibleGacha() {
    const prev = getState();
    gachaUndoSnap = JSON.parse(JSON.stringify(prev));
    ctx.pushHistory();
    const undoBtn = document.getElementById('btn-gacha-undo');
    if (undoBtn) undoBtn.classList.remove('hidden');

    const { nextState, changedLabels, fixedCount, allLocked } = runLockedCompatibleGachaCore(prev, getConfig());
    ctx.setState(nextState);
    ctx.renderAll();

    const note = document.getElementById('gacha-result-note');
    if (note) {
      note.classList.remove('hidden');
      note.textContent = allLocked
        ? 'すべてロック中です！外したい項目をタップしてから回してね。'
        : `変更: ${changedLabels.join('・')} ／ 相性チェックOK${fixedCount > 0 ? `（衝突${fixedCount}件を自動調整）` : '（衝突ゼロ）'}`;
    }
    ctx.showToast(allLocked ? 'ロックが全てONです' : 'ロック付きガチャを回しました！');
  }

  function renderAtmosphereChips() {
    const wrap = document.getElementById('atmosphere-filter-chips');
    const clearBtn = document.getElementById('btn-clear-atmosphere');
    if (!wrap) return;
    const appState = getState();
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
        ctx.pushHistory();
        const st = getState();
        st.atmosphereFilter = isSel ? '' : id;
        st.manualEdited = false;
        renderAtmosphereChips();
        ctx.renderPromptOutput();
        ctx.scheduleDraftSave();
        if (isSel) {
          ctx.setGuideMood('neutral', '季節・時間帯フィルターを外したよ。');
        } else if (st.whiteBg) {
          ctx.setGuideMood('curious', `${info.label}にしたよ！「白背景」をOFFにすると背景にもしっかり映るよ。`);
        } else {
          ctx.setGuideMood('wink', `${info.label}の空気に切り替えたよ！`);
        }
      });
      wrap.appendChild(btn);
    });
  }

  function renderGlobalSearchResults() {
    const searchInput = document.getElementById('input-global-search');
    const searchClearBtn = document.getElementById('btn-clear-search');
    const searchResultsEl = document.getElementById('global-search-results');
    if (!searchInput || !searchResultsEl) return;
    const rawQ = searchInput.value.trim().toLowerCase();
    if (searchClearBtn) searchClearBtn.classList.toggle('hidden', !rawQ);
    if (!rawQ) {
      searchResultsEl.classList.add('hidden');
      searchResultsEl.innerHTML = '';
      return;
    }

    const appState = getState();
    const { terms, matches } = searchCatalogItems(rawQ, {
      categories: getConfig().categories,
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
      const curVal = getState()[m.stateKey];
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
        ctx.applyCategorySelection(m.catKey, m.stateKey, m.item, m.isRadio);
        renderGlobalSearchResults();
        ctx.scheduleDraftSave();
      });
      wrap.appendChild(btn);
    });
    searchResultsEl.appendChild(wrap);
  }

  function renderSearchSelectedTray() {
    const tray = document.getElementById('search-selected-tray');
    const wrap = document.getElementById('search-selected-chips');
    const countEl = document.getElementById('search-selected-count');
    if (!tray || !wrap) return;

    const appState = getState();
    const config = getConfig();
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
        ctx.pushHistory();
        const st = getState();
        if (Array.isArray(st[s.stateKey])) {
          st[s.stateKey] = st[s.stateKey].filter(x => x !== s.id);
        } else if (st[s.stateKey] === s.id) {
          st[s.stateKey] = '';
        }
        st.manualEdited = false;
        ctx.renderAll();
        renderGlobalSearchResults();
        ctx.scheduleDraftSave();
      });
      wrap.appendChild(chip);
    });
  }

  function runReversePromptImport() {
    const inp = document.getElementById('input-reverse-prompt');
    const resBox = document.getElementById('reverse-import-result');
    const undoBtn = document.getElementById('btn-reverse-undo');
    if (!inp || !resBox) return;
    const raw = inp.value.trim();
    if (!raw) {
      ctx.showToast('解析する英語プロンプトを貼り付けてください', 'error');
      return;
    }

    const appState = getState();
    reverseUndoSnap = JSON.parse(JSON.stringify(appState));
    ctx.pushHistory();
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
      categories: getConfig().categories,
      catToStateKey: CAT_TO_STATE_KEY,
      extendedMode: Boolean(appState.extendedMode)
    });

    Object.entries(radioUpdates).forEach(([k, v]) => { appState[k] = v; });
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
    }

    appState.manualEdited = false;
    ctx.renderAll();
    ctx.scheduleDraftSave();

    resBox.classList.remove('hidden');
    resBox.innerHTML = `<b>解析完了！</b> 一致チップ: <b>${matchedLabels.length}件</b> / 重み復元: <b>${weightCount}件</b> / 自由追記へ移動: <b>${unmatched.length}件</b>`
      + (matchedLabels.length ? `<div class="mt-1 text-[10px] text-teal-800">ONにした項目: ${escapeHtml(matchedLabels.slice(0, 12).join('・'))}${matchedLabels.length > 12 ? '…' : ''}</div>` : '');

    ctx.setGuideMood(
      matchedLabels.length > 0 ? 'excited' : 'curious',
      matchedLabels.length > 0
        ? `${matchedLabels.length}件のチップを自動でONにしたよ！残りは自由追記に入れたよ。`
        : '一致するチップが見つからなかったから、自由追記欄へそのまま入れたよ！'
    );
  }

  function bindEvents() {
    const searchInput = document.getElementById('input-global-search');
    const searchClearBtn = document.getElementById('btn-clear-search');
    if (searchInput) searchInput.addEventListener('input', renderGlobalSearchResults);
    if (searchClearBtn && searchInput) {
      searchClearBtn.addEventListener('click', () => {
        searchInput.value = '';
        renderGlobalSearchResults();
        searchInput.focus();
      });
    }

    const btnResetWeights = document.getElementById('btn-reset-weights');
    if (btnResetWeights) {
      btnResetWeights.addEventListener('click', () => {
        ctx.pushHistory();
        const appState = getState();
        appState.tagWeights = {};
        appState.manualEdited = false;
        renderEmphasisTray();
        ctx.renderPromptOutput();
        ctx.scheduleDraftSave();
        ctx.setGuideMood('happy', '強調度をすべて通常(1.0)に戻したよ！');
      });
    }

    const btnRunGacha = document.getElementById('btn-run-locked-gacha');
    if (btnRunGacha) btnRunGacha.addEventListener('click', runLockedCompatibleGacha);

    const btnGachaUnlockAll = document.getElementById('btn-gacha-unlock-all');
    if (btnGachaUnlockAll) {
      btnGachaUnlockAll.addEventListener('click', () => {
        const appState = getState();
        GACHA_AXES.forEach(ax => { appState.gachaLocks[ax.key] = false; });
        renderGachaLockChips();
        ctx.scheduleDraftSave();
        ctx.setGuideMood('wink', 'ロックを全部解除したよ！思いっきり回せるね。');
      });
    }

    const btnGachaUndo = document.getElementById('btn-gacha-undo');
    if (btnGachaUndo) {
      btnGachaUndo.addEventListener('click', () => {
        if (!gachaUndoSnap) return;
        ctx.setState(gachaUndoSnap);
        gachaUndoSnap = null;
        btnGachaUndo.classList.add('hidden');
        ctx.renderAll();
        ctx.setGuideMood('neutral', 'ガチャ前の設定に戻したよ。');
      });
    }

    const pickObj = (catKey, excludeId) =>
      pickRandomItemObjFromConfig(getConfig(), catKey, {
        extendedMode: Boolean(getState().extendedMode),
        excludeId
      });

    const btnSpinOutfit = document.getElementById('btn-spin-outfit');
    if (btnSpinOutfit) {
      btnSpinOutfit.addEventListener('click', () => {
        saveCreativeUndo();
        ctx.pushHistory();
        const appState = getState();
        const o = pickObj('outfit', appState.outfit);
        const oc = pickObj('outfitColor', appState.outfitColor);
        if (o) appState.outfit = o.id;
        if (oc) appState.outfitColor = oc.id;
        appState.outfitColorPattern = '';
        appState.colorPalette = '';
        appState.manualEdited = false;
        ctx.renderAll();
        ctx.showToast(`衣装をランダム変更しました：${(oc ? oc.label + '・' : '') + (o ? o.label : '')}`);
      });
    }

    const btnSpinPose = document.getElementById('btn-spin-pose');
    if (btnSpinPose) {
      btnSpinPose.addEventListener('click', () => {
        saveCreativeUndo();
        ctx.pushHistory();
        const appState = getState();
        const cur = (appState.pose && appState.pose[0]) || '';
        const p = pickObj('pose', cur);
        if (p) appState.pose = [p.id];
        appState.manualEdited = false;
        ctx.renderAll();
        ctx.showToast(`ポーズをランダム変更しました：${p ? p.label : ''}`);
      });
    }

    const btnSpinScene = document.getElementById('btn-spin-scene');
    if (btnSpinScene) {
      btnSpinScene.addEventListener('click', () => {
        saveCreativeUndo();
        ctx.pushHistory();
        const appState = getState();
        const bg = pickObj('background', appState.background);
        const curLt = (appState.lighting && appState.lighting[0]) || '';
        const lt = pickObj('lighting', curLt);
        appState.whiteBg = false;
        if (bg) appState.background = bg.id;
        if (lt) appState.lighting = [lt.id];
        if (appState.step === 1) {
          appState.step = 3;
          appState.extractSteps = { 1: true, 2: true, 3: true };
        }
        appState.manualEdited = false;
        ctx.renderAll();
        ctx.showToast(`光・背景をランダム変更しました：${(bg ? bg.label : '')} × ${(lt ? lt.label : '')}`);
      });
    }

    const btnSpinUndo = document.getElementById('btn-spin-undo');
    if (btnSpinUndo) {
      btnSpinUndo.addEventListener('click', () => {
        if (!creativeUndoSnapshot) return;
        ctx.setState(creativeUndoSnapshot);
        creativeUndoSnapshot = null;
        btnSpinUndo.classList.add('hidden');
        getState().manualEdited = false;
        ctx.renderAll();
        ctx.showToast('直前の状態に戻しました');
      });
    }

    document.querySelectorAll('.btn-mood-pack').forEach(btn => {
      btn.addEventListener('click', () => {
        const pack = MOOD_SCENE_PACKS[btn.dataset.mood];
        if (!pack) return;
        saveCreativeUndo();
        ctx.pushHistory();
        const appState = getState();
        appState.whiteBg = false;
        appState.background = pack.background;
        appState.lighting = [...pack.lighting];
        appState.expression = pack.expression;
        appState.composition = [...pack.composition];
        appState.effect = [...pack.effect];
        appState.step = 3;
        appState.extractSteps = { 1: true, 2: true, 3: true };
        appState.manualEdited = false;
        ctx.renderAll();
        ctx.showToast(`ムード「${pack.label}」を適用しました`);
      });
    });

    const btnClearAtmo = document.getElementById('btn-clear-atmosphere');
    if (btnClearAtmo) {
      btnClearAtmo.addEventListener('click', () => {
        ctx.pushHistory();
        const appState = getState();
        appState.atmosphereFilter = '';
        appState.manualEdited = false;
        renderAtmosphereChips();
        ctx.renderPromptOutput();
        ctx.scheduleDraftSave();
        ctx.setGuideMood('neutral', '季節・時間帯フィルターを解除したよ。');
      });
    }

    const btnTurnOffWhiteBgAtmo = document.getElementById('btn-atmo-turnoff-whitebg');
    if (btnTurnOffWhiteBgAtmo) {
      btnTurnOffWhiteBgAtmo.addEventListener('click', () => {
        ctx.pushHistory();
        const appState = getState();
        appState.whiteBg = false;
        ctx.setWhiteBgManualOverride(true);
        appState.manualEdited = false;
        ctx.renderAll();
        ctx.scheduleDraftSave();
        ctx.setGuideMood('wink', '白背景をOFFにしたよ！季節・時間帯の空気がしっかり反映されるよ。');
      });
    }

    const btnRunReverse = document.getElementById('btn-run-reverse-import');
    if (btnRunReverse) btnRunReverse.addEventListener('click', runReversePromptImport);

    const btnReverseUndo = document.getElementById('btn-reverse-undo');
    if (btnReverseUndo) {
      btnReverseUndo.addEventListener('click', () => {
        if (!reverseUndoSnap) return;
        ctx.setState(reverseUndoSnap);
        reverseUndoSnap = null;
        btnReverseUndo.classList.add('hidden');
        ctx.renderAll();
        ctx.scheduleDraftSave();
        ctx.setGuideMood('neutral', '取り込み前の状態に戻したよ。');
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

    const btnQsGacha = document.getElementById('btn-quickstart-gacha');
    if (btnQsGacha) btnQsGacha.addEventListener('click', runLockedCompatibleGacha);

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
          ctx.setGuideMood('smug', '検索や配色バー、ガチャ、季節フィルターがここにあるよ！');
        }
      });
    }
  }

  return {
    renderColorBalanceBar,
    renderEmphasisTray,
    renderGachaLockChips,
    renderAtmosphereChips,
    renderGlobalSearchResults,
    renderSearchSelectedTray,
    runLockedCompatibleGacha,
    bindEvents
  };
}
