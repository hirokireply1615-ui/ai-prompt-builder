// Presets modal and dictionary manager modal UI module
import { DEFAULT_CONFIG } from '../data/defaultConfig.js';
import {
  sanitizeImportedConfig,
  buildPresetAppState
} from '../modules/storage.js';
import { escapeHtml, setupTwoStepConfirm, downloadBlobFile } from './domUtils.js';
import { renderIcons } from './icons.js';

export function createPresetsAndDictModal(ctx) {
  const getConfig = () => ctx.getConfig();

  function renderPresetsModal() {
    const list = document.getElementById('preset-list');
    if (!list) return;
    list.innerHTML = '';
    getConfig().presets.forEach(p => {
      const card = document.createElement('button');
      card.type = 'button';
      card.className = 'text-left p-3.5 rounded-xl border border-slate-200 hover:border-indigo-400 hover:bg-indigo-50/40 transition-all space-y-1';
      const stepBadgeColor = p.step === 1 ? 'bg-indigo-100 text-indigo-700' : p.step === 2 ? 'bg-amber-100 text-amber-800' : 'bg-emerald-100 text-emerald-700';
      const isDuoPreset = Boolean(p.state && p.state.duo && p.state.duo.enabled);
      card.innerHTML = `
        <div class="flex items-center justify-between gap-2">
          <div class="flex items-center gap-1.5">
            <span class="px-2 py-0.5 text-[10px] font-bold rounded ${stepBadgeColor}">Step ${p.step}</span>
            ${isDuoPreset ? '<span class="px-2 py-0.5 text-[10px] font-bold rounded bg-rose-100 text-rose-800">👥 2人</span>' : ''}
          </div>
        </div>
        <div class="text-xs sm:text-sm font-bold text-slate-900">${escapeHtml(p.title)}</div>
        <div class="text-[11px] text-slate-500">${escapeHtml(p.desc)}</div>
      `;
      card.addEventListener('click', () => {
        ctx.pushHistory();
        const nextState = buildPresetAppState(ctx.getState(), p, getConfig().defaultNegative);
        ctx.setState(nextState);
        ctx.closeModal('modal-presets');
        ctx.renderAll();
        ctx.showToast(`「${p.title}」を読み込みました`);
      });
      list.appendChild(card);
    });
  }

  function renderDictItemsList(catKey) {
    const list = document.getElementById('dict-items-list');
    const countEl = document.getElementById('dict-item-count');
    const config = getConfig();
    const cat = config.categories[catKey];
    if (!list || !cat) return;

    if (countEl) countEl.textContent = `${cat.items.length} 件`;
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
          ctx.bumpConfigRevision();
          ctx.saveConfig();
          renderDictItemsList(catKey);
          const ed = document.getElementById('dict-json-editor');
          if (ed) ed.value = JSON.stringify(config, null, 2);
          ctx.renderAll();
          ctx.showToast(`「${item.label}」を削除しました`);
        });
      });
      list.appendChild(row);
    });
    renderIcons(list);
  }

  function renderDictManager() {
    const select = document.getElementById('dict-add-category');
    if (!select) return;
    const config = getConfig();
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
    const ed = document.getElementById('dict-json-editor');
    if (ed) ed.value = JSON.stringify(config, null, 2);
  }

  function bindEvents() {
    const btnOpenPresets = document.getElementById('btn-open-presets');
    if (btnOpenPresets) {
      btnOpenPresets.addEventListener('click', () => {
        renderPresetsModal();
        ctx.openModal('modal-presets');
      });
    }

    const btnOpenDict = document.getElementById('btn-open-dict');
    if (btnOpenDict) {
      btnOpenDict.addEventListener('click', () => {
        renderDictManager();
        ctx.openModal('modal-dict');
      });
    }

    document.querySelectorAll('.dict-tab').forEach(tab => {
      tab.addEventListener('click', () => {
        const target = tab.dataset.dictTab;
        document.querySelectorAll('.dict-tab').forEach(t => {
          t.className = t.dataset.dictTab === target
            ? 'dict-tab pb-2.5 font-semibold border-b-2 border-indigo-600 text-indigo-600'
            : 'dict-tab pb-2.5 font-medium border-b-2 border-transparent text-slate-500 hover:text-slate-800';
        });
        document.getElementById('dict-panel-edit')?.classList.toggle('hidden', target !== 'edit');
        document.getElementById('dict-panel-json')?.classList.toggle('hidden', target !== 'json');
      });
    });

    const catSelect = document.getElementById('dict-add-category');
    if (catSelect) {
      catSelect.addEventListener('change', e => renderDictItemsList(e.target.value));
    }

    const btnAdd = document.getElementById('btn-dict-add');
    if (btnAdd) {
      btnAdd.addEventListener('click', () => {
        const config = getConfig();
        const catKey = document.getElementById('dict-add-category')?.value;
        const lblEl = document.getElementById('dict-add-label');
        const tagEl = document.getElementById('dict-add-tag');
        const extEl = document.getElementById('dict-add-extended');
        const label = (lblEl?.value || '').trim();
        const tag = (tagEl?.value || '').trim();
        if (!label || !tag) {
          return ctx.showToast('日本語ラベルと英語タグの両方を入力してください', 'error');
        }
        const newId = 'custom_' + Date.now();
        const newItem = extEl?.checked ? { id: newId, label, tag, extendedOnly: true } : { id: newId, label, tag };
        config.categories[catKey].items.push(newItem);
        ctx.bumpConfigRevision();
        ctx.saveConfig();
        if (lblEl) lblEl.value = '';
        if (tagEl) tagEl.value = '';
        if (extEl) extEl.checked = false;
        renderDictItemsList(catKey);
        const ed = document.getElementById('dict-json-editor');
        if (ed) ed.value = JSON.stringify(config, null, 2);
        ctx.renderAll();
        ctx.showToast(`「${label}」を辞書に追加しました`);
      });
    }

    const btnJsonDownload = document.getElementById('btn-json-download');
    if (btnJsonDownload) {
      btnJsonDownload.addEventListener('click', () => {
        downloadBlobFile(
          new Blob([JSON.stringify(getConfig(), null, 2)], { type: 'application/json' }),
          'character_prompt_dictionary.json'
        );
        ctx.showToast('辞書JSONをダウンロードしました');
      });
    }

    const inpJsonFile = document.getElementById('input-json-file');
    if (inpJsonFile) {
      inpJsonFile.addEventListener('change', e => {
        const file = e.target.files?.[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = ev => {
          const ed = document.getElementById('dict-json-editor');
          if (ed) ed.value = ev.target.result;
          ctx.showToast('ファイルを読み込みました。「このJSONをアプリに反映する」を押してください');
        };
        reader.readAsText(file);
      });
    }

    const btnJsonApply = document.getElementById('btn-json-apply');
    if (btnJsonApply) {
      btnJsonApply.addEventListener('click', () => {
        try {
          const raw = document.getElementById('dict-json-editor')?.value || '';
          const parsed = sanitizeImportedConfig(JSON.parse(raw));
          if (!parsed.categories || !parsed.presets) {
            return ctx.showToast('JSONの形式が正しくありません（categoriesとpresetsが必要です）', 'error');
          }
          ctx.setConfig(parsed);
          ctx.bumpConfigRevision();
          ctx.saveConfig();
          renderDictManager();
          ctx.renderAll();
          ctx.showToast('新しい辞書JSONを反映しました！');
        } catch (err) {
          ctx.showToast('JSONの構文エラーがあります', 'error');
        }
      });
    }

    const btnDictReset = document.getElementById('btn-dict-reset');
    if (btnDictReset) {
      btnDictReset.addEventListener('click', e => {
        setupTwoStepConfirm(e.currentTarget, '本当に初期化する？', () => {
          ctx.setConfig(JSON.parse(JSON.stringify(DEFAULT_CONFIG)));
          ctx.bumpConfigRevision();
          ctx.saveConfig();
          renderDictManager();
          ctx.renderAll();
          ctx.showToast('辞書を初期状態に戻しました');
        });
      });
    }
  }

  return {
    renderPresetsModal,
    renderDictManager,
    bindEvents
  };
}
