// Shared DOM utilities (escaping, toast notifications, clipboard copy, two-step confirm, file download)

export function escapeHtml(str) {
  return String(str ?? '').replace(/[&<>"']/g, m => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[m]));
}

export function showToast(msg, type = 'success', { onToast } = {}) {
  const container = document.getElementById('toast-container');
  if (!container) return;
  const el = document.createElement('div');
  const bg = type === 'error' ? 'bg-rose-600' : 'bg-slate-900';
  el.className = `${bg} text-white text-xs sm:text-sm font-medium px-4 py-2.5 rounded-xl shadow-lg flex items-center gap-2 transition-all duration-200 pointer-events-auto`;
  el.textContent = msg;
  container.appendChild(el);
  if (typeof onToast === 'function') onToast(msg, type);
  setTimeout(() => {
    el.classList.add('opacity-0', 'translate-y-2');
    setTimeout(() => el.remove(), 200);
  }, 2600);
}

export function fallbackCopy(text, successMsg, onToast) {
  const ta = document.createElement('textarea');
  ta.value = text;
  ta.style.position = 'fixed';
  ta.style.opacity = '0';
  document.body.appendChild(ta);
  ta.select();
  try {
    document.execCommand('copy');
    showToast(successMsg, 'success', { onToast });
  } catch (e) {
    showToast('コピーに失敗しました', 'error', { onToast });
  }
  ta.remove();
}

export function copyText(text, successMsg, onToast) {
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(text).then(() => {
      showToast(successMsg, 'success', { onToast });
    }).catch(() => fallbackCopy(text, successMsg, onToast));
  } else {
    fallbackCopy(text, successMsg, onToast);
  }
}

export function setupTwoStepConfirm(btn, confirmLabel, onConfirm) {
  if (!btn) return;
  if (btn.dataset.confirming === '1') {
    clearTimeout(Number(btn.dataset.confirmTimer));
    btn.dataset.confirming = '0';
    btn.innerHTML = btn.dataset.origHtml;
    btn.classList.remove('ring-2', 'ring-rose-400', 'bg-rose-50', 'text-rose-700');
    onConfirm();
    return;
  }
  btn.dataset.origHtml = btn.innerHTML;
  btn.dataset.confirming = '1';
  btn.textContent = confirmLabel;
  btn.classList.add('ring-2', 'ring-rose-400', 'bg-rose-50', 'text-rose-700');
  const timer = setTimeout(() => {
    if (btn.dataset.confirming === '1') {
      btn.dataset.confirming = '0';
      btn.innerHTML = btn.dataset.origHtml;
      btn.classList.remove('ring-2', 'ring-rose-400', 'bg-rose-50', 'text-rose-700');
    }
  }, 3000);
  btn.dataset.confirmTimer = String(timer);
}

export function downloadBlobFile(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
