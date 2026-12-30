// Style DNA JSON lock modal and Character Spec Card PNG exporter modal UI module
import { APP_VERSION } from '../data/defaultConfig.js';
import {
  STYLE_DNA_SAMPLE_JSON,
  normalizeStyleDna,
  isDnaAxisLocked,
  getActiveDnaAxesLabels,
  parseStyleDnaJson,
  mapRawAspectRatioToId,
  compileStyleDnaCore,
  autoNameFromDna
} from '../modules/styleDna.js';
import {
  loadStyleDnaLibraryFromStorage,
  saveStyleDnaLibraryToStorage
} from '../modules/storage.js';
import { resolveColorBalancePalette } from '../modules/colorHarmony.js';
import { generateSpecCardCanvas } from '../modules/specCardExporter.js';
import { ATMOSPHERE_FILTERS, findLabelFromConfig } from '../modules/promptBuilder.js';
import { escapeHtml, setupTwoStepConfirm } from './domUtils.js';

export function createStyleDnaAndSpecCard(ctx) {
  let lastSpecCardBlob = null;
  let lastSpecCardDataUrl = '';
  let lastSpecCardFilename = 'character-spec-card.png';

  const getState = () => ctx.getState();
  const getConfig = () => ctx.getConfig();
  const findLabel = (catKey, id) => findLabelFromConfig(getConfig(), catKey, id);

  function saveStyleDnaLibrary(list) {
    if (!saveStyleDnaLibraryToStorage(list)) {
      ctx.showToast('マイスタイルの保存に失敗しました（容量上限）', 'error');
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
    const appState = getState();
    const compiled = compileStyleDnaCore(
      { enabled: true, parsed: res.parsed, density: settings.density, locks: settings.locks },
      appState.modelDialect || 'gemini_flux',
      { whiteBg: Boolean(appState.whiteBg) }
    );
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
    const lib = loadStyleDnaLibraryFromStorage();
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
        ctx.showToast(`「${item.name}」を読み込みました`);
      });
      const delBtn = row.querySelector('.btn-dna-lib-del');
      delBtn.addEventListener('click', () => {
        setupTwoStepConfirm(delBtn, '本当に削除？', () => {
          saveStyleDnaLibrary(loadStyleDnaLibraryFromStorage().filter(x => x.id !== item.id));
          renderStyleDnaLibrary();
          ctx.showToast(`「${item.name}」を削除しました`);
        });
      });
      listEl.appendChild(row);
    });
  }

  function openStyleDnaModal() {
    const appState = getState();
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
    ctx.openModal('modal-style-dna');
  }

  function disableStyleDna() {
    ctx.pushHistory();
    const appState = getState();
    const dna = normalizeStyleDna(appState.styleDna);
    dna.enabled = false;
    appState.styleDna = dna;
    appState.manualEdited = false;
    ctx.renderAll();
    ctx.scheduleDraftSave();
    ctx.showToast('スタイルJSON固定を解除しました');
    ctx.setGuideMood('neutral', 'スタイルJSON固定を解除したよ。自由に選べるよ！');
  }

  function updateStyleDnaUI() {
    const appState = getState();
    const dna = normalizeStyleDna(appState.styleDna);
    appState.styleDna = dna;
    const activeAxes = getActiveDnaAxesLabels(dna);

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

    const stBanner = document.getElementById('start-style-dna-banner');
    const stSum = document.getElementById('start-style-dna-summary');
    if (stBanner) {
      stBanner.classList.toggle('hidden', !dna.enabled);
      if (dna.enabled && stSum) {
        stSum.textContent = `🎨 固定中: ${dna.name || 'カスタム'}（${activeAxes.join('・') || '軸なし'}）`;
      }
    }

    const lockMap = {
      1: isDnaAxisLocked(dna, 'style'),
      2: isDnaAxisLocked(dna, 'composition'),
      5: isDnaAxisLocked(dna, 'lighting')
    };
    Object.entries(lockMap).forEach(([n, locked]) => {
      const el = document.getElementById(`dna-lock-badge-${n}`);
      if (!el) return;
      el.classList.toggle('hidden', !locked);
      el.classList.toggle('inline-flex', locked);
    });
  }

  function openSpecCardModal() {
    const appState = getState();
    const nameInput = document.getElementById('input-record-name');
    const title = (nameInput && nameInput.value.trim())
      || ctx.buildAutoRecordTitle()
      || 'オリジナルキャラクター';
    const recipe = ctx.buildJapaneseRecipe();
    const promptText = (document.getElementById('output-prompt')?.value || '').trim() || '(プロンプト未生成)';
    const dnaColorCompiled = isDnaAxisLocked(appState.styleDna, 'color')
      ? compileStyleDnaCore(appState.styleDna, appState.modelDialect || 'gemini_flux', { whiteBg: Boolean(appState.whiteBg) })
      : null;
    const palette = resolveColorBalancePalette(appState, { findLabel, dnaColorCompiled });
    const atmosphereLabel = (appState.atmosphereFilter && ATMOSPHERE_FILTERS[appState.atmosphereFilter])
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
    lastSpecCardDataUrl = canvas.toDataURL('image/png');
    const now = new Date();
    lastSpecCardFilename = `char-spec-${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}-${String(now.getHours()).padStart(2, '0')}${String(now.getMinutes()).padStart(2, '0')}.png`;
    if (img) img.src = lastSpecCardDataUrl;
    canvas.toBlob(blob => { lastSpecCardBlob = blob; }, 'image/png');
    ctx.openModal('modal-spec-card');
    ctx.setGuideMood('happy', '綺麗な「キャラ設計書」カードができたよ！');
  }

  function bindEvents() {
    [
      'btn-start-style-dna', 'btn-start-dna-edit',
      'btn-quickstart-style-dna', 'btn-tools-open-style-dna', 'btn-banner-dna-edit'
    ].forEach(id => {
      document.getElementById(id)?.addEventListener('click', openStyleDnaModal);
    });

    ['btn-start-dna-clear', 'btn-banner-dna-disable'].forEach(id => {
      document.getElementById(id)?.addEventListener('click', disableStyleDna);
    });

    document.getElementById('btn-style-dna-disable')?.addEventListener('click', () => {
      disableStyleDna();
      ctx.closeModal('modal-style-dna');
    });

    document.getElementById('btn-style-dna-sample')?.addEventListener('click', () => {
      const inpName = document.getElementById('input-style-dna-name');
      const ta = document.getElementById('textarea-style-dna-json');
      if (inpName && !inpName.value.trim()) inpName.value = 'クール藍色×金アクセント（見本）';
      if (ta) ta.value = JSON.stringify(STYLE_DNA_SAMPLE_JSON, null, 2);
      renderStyleDnaModalPreview();
    });

    document.getElementById('btn-style-dna-clear-text')?.addEventListener('click', () => {
      const ta = document.getElementById('textarea-style-dna-json');
      if (ta) ta.value = '';
      renderStyleDnaModalPreview();
    });

    const inpDnaFile = document.getElementById('input-style-dna-file');
    if (inpDnaFile) {
      inpDnaFile.addEventListener('change', e => {
        const file = e.target.files?.[0];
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

    document.getElementById('textarea-style-dna-json')?.addEventListener('input', renderStyleDnaModalPreview);
    ['chk-dna-lock-style', 'chk-dna-lock-color', 'chk-dna-lock-lighting', 'chk-dna-lock-composition', 'chk-dna-lock-avoid'].forEach(id => {
      document.getElementById(id)?.addEventListener('change', renderStyleDnaModalPreview);
    });
    document.querySelectorAll('input[name="style_dna_density"]').forEach(r => {
      r.addEventListener('change', renderStyleDnaModalPreview);
    });

    document.getElementById('btn-style-dna-apply')?.addEventListener('click', () => {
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
      ctx.pushHistory();
      const appState = getState();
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
      if (settings.locks.composition && res.parsed.composition_and_camera?.aspect_ratio) {
        const mapped = mapRawAspectRatioToId(res.parsed.composition_and_camera.aspect_ratio);
        if (mapped) appState.aspectRatio = mapped;
      }
      appState.manualEdited = false;
      ctx.closeModal('modal-style-dna');
      ctx.renderAll();
      ctx.scheduleDraftSave();
      ctx.showToast(`スタイルJSON「${name}」を固定しました！`);
      ctx.setGuideMood('excited', `「${name}」の画風・色を固定したよ！あとはキャラや衣装を自由に選んでね。`);
    });

    document.getElementById('btn-style-dna-save-lib')?.addEventListener('click', () => {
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
      const lib = loadStyleDnaLibraryFromStorage();
      const now = new Date();
      const savedAt = `${now.getFullYear()}/${String(now.getMonth() + 1).padStart(2, '0')}/${String(now.getDate()).padStart(2, '0')} ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
      lib.unshift({ id: `dna_${Date.now()}`, name, rawJson: res.cleaned, savedAt });
      saveStyleDnaLibrary(lib);
      renderStyleDnaLibrary();
      ctx.showToast(`「${name}」をマイスタイルに保存しました！`);
    });

    document.getElementById('btn-export-spec-card')?.addEventListener('click', openSpecCardModal);

    const btnDownloadSpec = document.getElementById('btn-download-spec-card');
    if (btnDownloadSpec) {
      btnDownloadSpec.addEventListener('click', () => {
        if (!lastSpecCardDataUrl) return;
        const a = document.createElement('a');
        a.href = lastSpecCardDataUrl;
        a.download = lastSpecCardFilename;
        document.body.appendChild(a);
        a.click();
        a.remove();
        ctx.showToast('キャラ設計書PNGを保存しました！');
      });
    }

    document.getElementById('btn-share-spec-card')?.addEventListener('click', async () => {
      if (lastSpecCardBlob && navigator.canShare) {
        try {
          const file = new File([lastSpecCardBlob], lastSpecCardFilename, { type: 'image/png' });
          if (navigator.canShare({ files: [file] })) {
            await navigator.share({
              files: [file],
              title: 'キャラ設計書カード',
              text: 'AIキャラ制作プロンプトビルダーで作成した設計書カードです。'
            });
            ctx.showToast('設計書カードを共有しました！');
            return;
          }
        } catch (e) {
          if (e && e.name === 'AbortError') return;
        }
      }
      btnDownloadSpec?.click();
    });
  }

  return {
    updateStyleDnaUI,
    bindEvents
  };
}
