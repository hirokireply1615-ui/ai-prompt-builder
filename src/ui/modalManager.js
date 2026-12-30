// Accessible modal dialog & mobile bottom-sheet manager with focus trap and unified popstate handling

const ALL_MODAL_IDS = [
  'modal-presets',
  'modal-dict',
  'modal-records',
  'modal-spec-card',
  'modal-style-dna'
];

const FOCUSABLE_SELECTOR = [
  'a[href]',
  'button:not([disabled])',
  'input:not([disabled]):not([type="hidden"])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  'summary',
  '[tabindex]:not([tabindex="-1"])'
].join(',');

function getFocusableElements(container) {
  if (!container) return [];
  return Array.from(container.querySelectorAll(FOCUSABLE_SELECTOR)).filter(el => {
    if (el.offsetParent === null && el !== document.activeElement) return false;
    return true;
  });
}

export function createModalManager({ onReturnToStart } = {}) {
  const modalHistoryStack = [];
  const lastFocusedMap = new Map();

  function openModal(id) {
    const el = document.getElementById(id);
    if (!el || !el.classList.contains('hidden')) return;
    if (document.activeElement && document.activeElement !== document.body) {
      lastFocusedMap.set(id, document.activeElement);
    }
    el.classList.remove('hidden');
    el.classList.add('flex');
    modalHistoryStack.push(id);
    try { history.pushState({ overlay: 'modal', id }, ''); } catch (e) {}
    const focusables = getFocusableElements(el);
    if (focusables.length > 0) {
      focusables[0].focus();
    }
  }

  function closeModal(id, fromPopstate = false) {
    const el = document.getElementById(id);
    if (!el || el.classList.contains('hidden')) return;
    el.classList.add('hidden');
    el.classList.remove('flex');
    const idx = modalHistoryStack.lastIndexOf(id);
    if (idx >= 0) modalHistoryStack.splice(idx, 1);
    const prevFocus = lastFocusedMap.get(id);
    lastFocusedMap.delete(id);
    if (prevFocus && typeof prevFocus.focus === 'function' && document.contains(prevFocus)) {
      try { prevFocus.focus(); } catch (e) {}
    }
    if (!fromPopstate && history.state && history.state.overlay === 'modal' && history.state.id === id) {
      try { history.back(); } catch (e) {}
    }
  }

  function openPreviewSheet() {
    const previewAside = document.getElementById('prompt-preview-aside');
    if (!previewAside) return;
    if (window.innerWidth >= 1024) {
      previewAside.scrollIntoView({ behavior: 'smooth' });
      return;
    }
    if (previewAside.classList.contains('sheet-open')) return;
    if (document.activeElement && document.activeElement !== document.body) {
      lastFocusedMap.set('preview-sheet', document.activeElement);
    }
    previewAside.classList.add('sheet-open');
    document.body.classList.add('sheet-lock');
    try { history.pushState({ overlay: 'preview-sheet' }, ''); } catch (e) {}
  }

  function closePreviewSheet(fromPopstate = false) {
    const previewAside = document.getElementById('prompt-preview-aside');
    if (!previewAside || !previewAside.classList.contains('sheet-open')) return;
    previewAside.classList.remove('sheet-open');
    document.body.classList.remove('sheet-lock');
    const prevFocus = lastFocusedMap.get('preview-sheet');
    lastFocusedMap.delete('preview-sheet');
    if (prevFocus && typeof prevFocus.focus === 'function' && document.contains(prevFocus)) {
      try { prevFocus.focus(); } catch (e) {}
    }
    if (!fromPopstate && history.state && history.state.overlay === 'preview-sheet') {
      try { history.back(); } catch (e) {}
    }
  }

  function getTopModalId() {
    return modalHistoryStack.length > 0 ? modalHistoryStack[modalHistoryStack.length - 1] : null;
  }

  function bindOverlayHandlers() {
    document.querySelectorAll('[data-close-modal]').forEach(btn => {
      btn.addEventListener('click', () => closeModal(btn.dataset.closeModal));
    });

    ALL_MODAL_IDS.forEach(modalId => {
      const modalEl = document.getElementById(modalId);
      if (modalEl) {
        modalEl.addEventListener('click', e => {
          if (e.target === modalEl) closeModal(modalId);
        });
      }
    });

    const previewAside = document.getElementById('prompt-preview-aside');
    const btnMobileJump = document.getElementById('btn-mobile-jump');
    if (btnMobileJump) btnMobileJump.addEventListener('click', openPreviewSheet);
    const btnCloseSheet = document.getElementById('btn-close-preview-sheet');
    if (btnCloseSheet) btnCloseSheet.addEventListener('click', () => closePreviewSheet());
    if (previewAside) {
      previewAside.addEventListener('click', e => {
        if (e.target === previewAside && window.innerWidth < 1024) closePreviewSheet();
      });
    }

    document.addEventListener('keydown', e => {
      const topId = getTopModalId();
      if (e.key === 'Escape') {
        if (topId) {
          closeModal(topId);
        } else if (previewAside && previewAside.classList.contains('sheet-open')) {
          closePreviewSheet();
        }
        return;
      }

      if (e.key === 'Tab' && topId) {
        const modalEl = document.getElementById(topId);
        const focusables = getFocusableElements(modalEl);
        if (focusables.length === 0) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey) {
          if (document.activeElement === first || !modalEl.contains(document.activeElement)) {
            e.preventDefault();
            last.focus();
          }
        } else if (document.activeElement === last || !modalEl.contains(document.activeElement)) {
          e.preventDefault();
          first.focus();
        }
      }
    });

    window.addEventListener('popstate', () => {
      if (modalHistoryStack.length > 0) {
        closeModal(modalHistoryStack[modalHistoryStack.length - 1], true);
      } else if (previewAside && previewAside.classList.contains('sheet-open')) {
        closePreviewSheet(true);
      } else if (typeof onReturnToStart === 'function' && !document.body.classList.contains('start-active')) {
        onReturnToStart();
      }
    });
  }

  return {
    openModal,
    closeModal,
    openPreviewSheet,
    closePreviewSheet,
    getTopModalId,
    bindOverlayHandlers
  };
}
