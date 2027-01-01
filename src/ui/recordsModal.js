// Saved records modal & backup import/export controller (supports both array and wrapper-object backups)
import { APP_VERSION } from '../data/defaultConfig.js';
import {
  RECORDS_BACKUP_KEY,
  CHAR_STATE_KEYS,
  ACTION_STATE_KEYS,
  BG_STATE_KEYS,
  extractRecordsArrayFromImport,
  migrateLegacyHairState,
  migrateRecordArray,
  loadRecordsFromStorage,
  saveRecordsToStorage,
  buildAutoRecordTitleCore
} from '../modules/storage.js';
import { normalizeStyleDna } from '../modules/styleDna.js';
import { resolveColorBalancePalette } from '../modules/colorHarmony.js';
import { findLabelFromConfig } from '../modules/promptBuilder.js';
import { escapeHtml, setupTwoStepConfirm, downloadBlobFile } from './domUtils.js';

export function createRecordsModal(ctx) {
  const { records: initialRecords, migratedCount } = loadRecordsFromStorage();
  let savedRecords = initialRecords;
  let pendingImportRecords = null;

  const getState = () => ctx.getState();
  const getConfig = () => ctx.getConfig();

  function updateRecordsRestoreBtn() {
    const btn = document.getElementById('btn-records-restore-backup');
    if (!btn) return;
    let hasBackup = false;
    try { hasBackup = Boolean(localStorage.getItem(RECORDS_BACKUP_KEY)); } catch (e) {}
    btn.classList.toggle('hidden', !hasBackup);
  }

  function updateRecordsBadge() {
    const badge = document.getElementById('records-count-badge');
    if (badge) badge.textContent = String(savedRecords.length);
    updateRecordsRestoreBtn();
  }

  function saveRecords() {
    const ok = saveRecordsToStorage(savedRecords);
    if (!ok) ctx.notifyStorageError();
    updateRecordsBadge();
    return ok;
  }

  function buildAutoRecordTitle() {
    return buildAutoRecordTitleCore(getState(), getConfig());
  }

  function buildAutoRecordMemo() {
    const recipe = ctx.buildJapaneseRecipe();
    return recipe && !recipe.startsWith('項目を選択すると') ? recipe : '';
  }

  function renderRecordsModal() {
    const list = document.getElementById('records-list');
    const countEl = document.getElementById('records-modal-count');
    if (!list || !countEl) return;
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
      const isDuoRec = Boolean(recState.duo && recState.duo.enabled);
      const pal = resolveColorBalancePalette(recState, {
        findLabel: (cat, id) => findLabelFromConfig(getConfig(), cat, id)
      });
      card.innerHTML = `
        <div class="flex flex-wrap items-center justify-between gap-2">
          <div class="flex items-center gap-2 min-w-0">
            <span class="inline-flex items-center gap-0.5 shrink-0" title="配色スウォッチ（髪・瞳・服）">
              <span class="w-2.5 h-2.5 rounded-full border border-black/15" style="background-color:${pal.subHex}"></span>
              <span class="w-2.5 h-2.5 rounded-full border border-black/15" style="background-color:${pal.accHex}"></span>
              <span class="w-2.5 h-2.5 rounded-full border border-black/15" style="background-color:${pal.mainHex}"></span>
            </span>
            <span class="px-2 py-0.5 text-[10px] font-bold rounded ${stepBadgeColor}">Step ${recStep}</span>
            ${isDuoRec ? '<span class="px-1.5 py-0.5 text-[10px] font-bold rounded bg-rose-100 text-rose-800">👥 2人</span>' : ''}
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
          <button type="button" class="btn-rec-duo-a px-2.5 py-1.5 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-800 border border-indigo-200 text-xs font-semibold transition-colors">👥 キャラAにセット</button>
          <button type="button" class="btn-rec-duo-b px-2.5 py-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-800 border border-rose-200 text-xs font-semibold transition-colors">👥 キャラBにセット</button>
          <button type="button" class="btn-rec-part-char px-2.5 py-1.5 rounded-lg bg-white hover:bg-indigo-50 text-indigo-800 border border-indigo-200 text-xs font-medium transition-colors">髪・顔だけ</button>
          <button type="button" class="btn-rec-part-action px-2.5 py-1.5 rounded-lg bg-white hover:bg-rose-50 text-rose-800 border border-rose-200 text-xs font-medium transition-colors">衣装・ポーズだけ</button>
          <button type="button" class="btn-rec-part-bg px-2.5 py-1.5 rounded-lg bg-white hover:bg-emerald-50 text-emerald-800 border border-emerald-200 text-xs font-medium transition-colors">背景・光だけ</button>
          <button type="button" class="btn-rec-copy px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-medium transition-colors">コピー</button>
          <button type="button" class="btn-rec-del px-2 py-1.5 rounded-lg text-rose-600 hover:bg-rose-50 text-xs font-medium ml-auto transition-colors">削除</button>
        </div>
      `;

      const restoreAndGo = (targetStep) => {
        ctx.pushHistory();
        const nextState = migrateLegacyHairState(JSON.parse(JSON.stringify(recState)));
        nextState.styleDna = normalizeStyleDna(nextState.styleDna);
        if (targetStep) {
          nextState.step = targetStep;
          nextState.manualEdited = false;
          nextState.extractSteps = targetStep === 2 ? { 1: false, 2: true, 3: false } : { 1: false, 2: false, 3: true };
        }
        ctx.setState(nextState);
        ctx.closeModal('modal-records');
        ctx.renderAll();
        if (!targetStep && recState.manualEdited) {
          const outTa = document.getElementById('output-prompt');
          const cc = document.getElementById('prompt-char-count');
          if (outTa) outTa.value = rec.prompt;
          if (cc) cc.textContent = `${rec.prompt.length} chars`;
        }
        ctx.showToast(targetStep ? `「${rec.name}」を復元し Step${targetStep === 2 ? '②' : '③'} へ進みました` : `「${rec.name}」を復元しました`);
      };

      card.querySelector('.btn-rec-load').addEventListener('click', () => restoreAndGo(0));
      card.querySelector('.btn-rec-step2').addEventListener('click', () => restoreAndGo(2));
      card.querySelector('.btn-rec-step3').addEventListener('click', () => restoreAndGo(3));
      card.querySelector('.btn-rec-duo-a').addEventListener('click', () => {
        if (typeof ctx.assignRecordToDuoSlot === 'function') ctx.assignRecordToDuoSlot('A', rec);
      });
      card.querySelector('.btn-rec-duo-b').addEventListener('click', () => {
        if (typeof ctx.assignRecordToDuoSlot === 'function') ctx.assignRecordToDuoSlot('B', rec);
      });

      const restorePart = (keys, partLabel) => {
        ctx.pushHistory();
        const appState = getState();
        keys.forEach(k => {
          if (Object.prototype.hasOwnProperty.call(recState, k)) {
            appState[k] = JSON.parse(JSON.stringify(recState[k]));
          }
        });
        ctx.setState(migrateLegacyHairState(appState));
        getState().manualEdited = false;
        ctx.closeModal('modal-records');
        ctx.renderAll();
        ctx.scheduleDraftSave();
        ctx.showToast(`「${rec.name}」の${partLabel}を読み込みました`);
      };

      card.querySelector('.btn-rec-part-char').addEventListener('click', () => restorePart(CHAR_STATE_KEYS, '髪・顔・体格'));
      card.querySelector('.btn-rec-part-action').addEventListener('click', () => restorePart(ACTION_STATE_KEYS, '衣装・ポーズ'));
      card.querySelector('.btn-rec-part-bg').addEventListener('click', () => restorePart(BG_STATE_KEYS, '背景・光'));

      card.querySelector('.btn-rec-copy').addEventListener('click', () => {
        ctx.copyText(rec.prompt, `「${rec.name}」のプロンプトをコピーしました`);
      });

      const recDelBtn = card.querySelector('.btn-rec-del');
      recDelBtn.addEventListener('click', () => {
        setupTwoStepConfirm(recDelBtn, '本当に削除？', () => {
          savedRecords = savedRecords.filter(r => r.id !== rec.id);
          saveRecords();
          renderRecordsModal();
          ctx.showToast(`「${rec.name}」を削除しました`);
        });
      });

      list.appendChild(card);
    });
  }

  function handleImportRecordsJson(rawText) {
    try {
      const parsed = JSON.parse((rawText || '').trim());
      const recordsArr = extractRecordsArrayFromImport(parsed);
      if (!recordsArr) {
        ctx.showToast('記録JSONの形式が正しくありません', 'error');
        return false;
      }
      const { list: migratedList, migrated } = migrateRecordArray(recordsArr);
      pendingImportRecords = migratedList;
      const migNote = migrated > 0 ? `（うち旧形式 ${migrated} 件を自動移行済み）` : '';
      const msgEl = document.getElementById('records-import-msg');
      const confEl = document.getElementById('records-import-confirm');
      if (msgEl) msgEl.textContent = `${migratedList.length}件の記録が見つかりました${migNote}。読み込み方法を選択してください：`;
      if (confEl) confEl.classList.remove('hidden');
      return true;
    } catch (err) {
      ctx.showToast('JSONの読み込みに失敗しました（コピー漏れ等がないか確認してください）', 'error');
      return false;
    }
  }

  function bindEvents() {
    const btnAutoFill = document.getElementById('btn-auto-fill-record');
    if (btnAutoFill) {
      btnAutoFill.addEventListener('click', () => {
        const nameEl = document.getElementById('input-record-name');
        const memoEl = document.getElementById('input-record-memo');
        if (nameEl) nameEl.value = buildAutoRecordTitle();
        if (memoEl) memoEl.value = buildAutoRecordMemo();
        ctx.showToast('名前とメモを自動入力しました');
      });
    }

    const btnSave = document.getElementById('btn-save-record');
    if (btnSave) {
      btnSave.addEventListener('click', () => {
        const prompt = (document.getElementById('output-prompt')?.value || '').trim();
        if (!prompt) return ctx.showToast('プロンプトが空のため保存できません', 'error');

        const nameInput = document.getElementById('input-record-name');
        const memoInput = document.getElementById('input-record-memo');
        const now = new Date();
        const pad = n => String(n).padStart(2, '0');
        const timestamp = `${now.getFullYear()}/${pad(now.getMonth() + 1)}/${pad(now.getDate())} ${pad(now.getHours())}:${pad(now.getMinutes())}`;
        const name = (nameInput?.value || '').trim() || buildAutoRecordTitle();
        const memo = (memoInput?.value || '').trim() || buildAutoRecordMemo();

        savedRecords.unshift({
          id: 'rec_' + Date.now(),
          name,
          memo,
          version: APP_VERSION,
          createdAt: timestamp,
          prompt,
          state: JSON.parse(JSON.stringify(getState()))
        });
        const persisted = saveRecords();
        if (nameInput) nameInput.value = '';
        if (memoInput) memoInput.value = '';
        if (persisted) {
          ctx.showToast(`「${name}」を作成記録に保存しました`);
        } else {
          ctx.showToast(`「${name}」を一時保存しました（ブラウザ保存が制限中のため、JSON書き出しをおすすめします）`, 'error');
        }
      });
    }

    const btnOpen = document.getElementById('btn-open-records');
    if (btnOpen) {
      btnOpen.addEventListener('click', () => {
        renderRecordsModal();
        ctx.openModal('modal-records');
      });
    }

    const btnExport = document.getElementById('btn-records-export');
    if (btnExport) {
      btnExport.addEventListener('click', () => {
        downloadBlobFile(
          new Blob([JSON.stringify(savedRecords, null, 2)], { type: 'application/json' }),
          'character_prompt_records.json'
        );
        ctx.showToast('作成記録JSONを書き出しました');
      });
    }

    const btnCopyJson = document.getElementById('btn-records-copy-json');
    if (btnCopyJson) {
      btnCopyJson.addEventListener('click', () => {
        if (savedRecords.length === 0) return ctx.showToast('保存されている作成記録がありません', 'error');
        ctx.copyText(JSON.stringify(savedRecords, null, 2), `作成記録（${savedRecords.length}件）をテキストでコピーしました！メモ帳等に貼り付けて保存できます`);
      });
    }

    const btnPasteClear = document.getElementById('btn-records-paste-clear');
    if (btnPasteClear) {
      btnPasteClear.addEventListener('click', () => {
        const ta = document.getElementById('textarea-records-paste');
        if (ta) ta.value = '';
      });
    }

    const btnPasteImport = document.getElementById('btn-records-paste-import');
    if (btnPasteImport) {
      btnPasteImport.addEventListener('click', () => {
        const ta = document.getElementById('textarea-records-paste');
        const raw = (ta?.value || '').trim();
        if (!raw) return ctx.showToast('テキスト欄にJSONを貼り付けてください', 'error');
        if (handleImportRecordsJson(raw) && ta) ta.value = '';
      });
    }

    const inpFile = document.getElementById('input-records-file');
    if (inpFile) {
      inpFile.addEventListener('change', e => {
        const file = e.target.files?.[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = ev => {
          handleImportRecordsJson(ev.target.result);
          e.target.value = '';
        };
        reader.readAsText(file);
      });
    }

    const btnMerge = document.getElementById('btn-import-merge');
    if (btnMerge) {
      btnMerge.addEventListener('click', () => {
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
        document.getElementById('records-import-confirm')?.classList.add('hidden');
        saveRecords();
        renderRecordsModal();
        ctx.showToast(`${added}件の記録を追加（マージ）しました`);
      });
    }

    const btnReplace = document.getElementById('btn-import-replace');
    if (btnReplace) {
      btnReplace.addEventListener('click', () => {
        if (!pendingImportRecords) return;
        savedRecords = pendingImportRecords;
        pendingImportRecords = null;
        document.getElementById('records-import-confirm')?.classList.add('hidden');
        saveRecords();
        renderRecordsModal();
        ctx.showToast(`${savedRecords.length}件の記録に置き換えました`);
      });
    }

    const btnCancel = document.getElementById('btn-import-cancel');
    if (btnCancel) {
      btnCancel.addEventListener('click', () => {
        pendingImportRecords = null;
        document.getElementById('records-import-confirm')?.classList.add('hidden');
      });
    }

    const btnRestore = document.getElementById('btn-records-restore-backup');
    if (btnRestore) {
      btnRestore.addEventListener('click', () => {
        try {
          const raw = localStorage.getItem(RECORDS_BACKUP_KEY);
          if (!raw) return ctx.showToast('退避データが見つかりませんでした', 'error');
          const parsed = JSON.parse(raw);
          const recordsArr = extractRecordsArrayFromImport(parsed);
          if (!recordsArr) return ctx.showToast('退避データの形式が不正です', 'error');
          const { list } = migrateRecordArray(recordsArr);
          savedRecords = list;
          saveRecords();
          renderRecordsModal();
          ctx.showToast(`退避データから ${savedRecords.length} 件の記録を復元しました`);
        } catch (e) {
          ctx.showToast('退避データの復元に失敗しました', 'error');
        }
      });
    }

    const btnShareBackup = document.getElementById('btn-records-share-backup');
    if (btnShareBackup) {
      btnShareBackup.addEventListener('click', async () => {
        if (!Array.isArray(savedRecords) || savedRecords.length === 0) {
          ctx.showToast('バックアップする作成記録がまだありません', 'error');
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
            ctx.showToast('バックアップを共有しました！');
            return;
          }
          if (navigator.share) {
            await navigator.share({
              title: `作成記録バックアップ (${savedRecords.length}件)`,
              text: jsonText
            });
            ctx.showToast('バックアップテキストを共有しました！');
            return;
          }
        } catch (e) {
          if (e && e.name === 'AbortError') return;
        }

        downloadBlobFile(new Blob([jsonText], { type: 'application/json' }), filename);
        ctx.showToast(`共有非対応のため ${filename} を保存しました`);
      });
    }

    if (migratedCount > 0) {
      setTimeout(() => {
        ctx.showToast(`旧バージョンの作成記録 ${migratedCount} 件を自動移行しました（旧データは退避済み）`);
      }, 300);
    }
  }

  return {
    getSavedRecords: () => savedRecords,
    updateRecordsBadge,
    buildAutoRecordTitle,
    renderRecordsModal,
    bindEvents
  };
}
