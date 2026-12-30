// Top-docked guide companion bar controller
import { GUIDE_MOOD_LABELS, GUIDE_TIPS } from '../modules/guideCompanion.js';

export function createGuideBar({ getActiveConflicts } = {}) {
  let guideTipIdx = 0;
  let guideHasUnread = false;
  const history = [];

  function renderHistory() {
    const listEl = document.getElementById('guide-history-list');
    if (!listEl) return;
    listEl.innerHTML = '';
    const older = history.slice(1);
    older.forEach(entry => {
      const row = document.createElement('div');
      row.className = 'flex items-start gap-1.5 leading-snug';
      const badge = document.createElement('span');
      badge.className = 'shrink-0 px-1.5 py-0.5 rounded bg-indigo-50 border border-indigo-100 text-indigo-700 text-[10px] font-semibold';
      badge.textContent = entry.label;
      const msg = document.createElement('span');
      msg.className = 'min-w-0 text-slate-600';
      msg.textContent = entry.text;
      row.appendChild(badge);
      row.appendChild(msg);
      listEl.appendChild(row);
    });
  }

  function setGuideMood(mood, text, customLabel = '') {
    const widget = document.getElementById('guide-widget');
    const img = document.getElementById('guide-avatar-img');
    const reopenImg = document.getElementById('guide-reopen-img');
    const reopenDot = document.getElementById('guide-reopen-dot');
    const txt = document.getElementById('guide-text');
    const lbl = document.getElementById('guide-mood-label');
    const btn = document.getElementById('btn-guide-avatar');
    if (!img || !txt) return;
    const safeMood = GUIDE_MOOD_LABELS[mood] ? mood : 'neutral';
    const nextSrc = `./guide/${safeMood}.webp`;
    const resolvedLabel = customLabel || GUIDE_MOOD_LABELS[safeMood];
    img.src = nextSrc;
    if (reopenImg) reopenImg.src = nextSrc;
    if (text) {
      txt.textContent = text;
      const top = history[0];
      if (!top || top.text !== text || top.label !== resolvedLabel) {
        history.unshift({ mood: safeMood, label: resolvedLabel, text });
        if (history.length > 5) history.length = 5;
        renderHistory();
      }
    }
    if (lbl) lbl.textContent = resolvedLabel;
    if (widget) {
      widget.classList.remove('guide-expanded');
      if (widget.classList.contains('guide-collapsed')) {
        guideHasUnread = true;
        if (reopenDot) reopenDot.classList.remove('hidden');
      } else {
        widget.classList.remove('guide-flash');
        void widget.offsetWidth;
        widget.classList.add('guide-flash');
      }
    }
    if (btn && (!widget || !widget.classList.contains('guide-collapsed'))) {
      btn.classList.remove('guide-bounce');
      void btn.offsetWidth;
      btn.classList.add('guide-bounce');
    }
  }

  function reactGuideToToast(msg, type) {
    if (!msg) return;
    if (type === 'error') {
      setGuideMood('shocked', msg);
      return;
    }
    if (msg.includes('コピー')) {
      setGuideMood('happy', 'コピーできたよ！そのままAIに貼り付けてね。');
    } else if (msg.includes('保存')) {
      setGuideMood('happy', '記録に残したよ。いつでも呼び出せるね！');
    } else if (msg.includes('ガチャ')) {
      setGuideMood('excited', '相性チェック済みで引けたよ！どうかな？');
    } else if (msg.includes('おまかせ')) {
      setGuideMood('excited', 'いい組み合わせになったかな？');
    } else if (msg.includes('衝突') || msg.includes('警告')) {
      setGuideMood('worried', msg);
    } else if (msg.includes('復元')) {
      setGuideMood('wink', '前回の続きから再開できるよ！');
    }
  }

  function init() {
    const widget = document.getElementById('guide-widget');
    const avatarBtn = document.getElementById('btn-guide-avatar');
    const bubble = document.getElementById('guide-bubble');
    const nextTipBtn = document.getElementById('btn-guide-next-tip');
    const closeBtn = document.getElementById('btn-guide-close');
    const reopenBtn = document.getElementById('btn-guide-reopen');
    const reopenDot = document.getElementById('guide-reopen-dot');
    if (!widget || !avatarBtn || !closeBtn) return;

    const applyGuideCollapsedState = (collapsed) => {
      widget.classList.toggle('guide-collapsed', collapsed);
      document.body.classList.toggle('guide-bar-collapsed', collapsed);
      if (reopenBtn) reopenBtn.classList.toggle('hidden', !collapsed);
      if (!collapsed && reopenDot) reopenDot.classList.add('hidden');
    };

    let initialCollapsed = false;
    try {
      initialCollapsed = localStorage.getItem('ai_char_guide_collapsed') === '1';
    } catch (e) {}
    applyGuideCollapsedState(initialCollapsed);

    const showNextGuideTip = () => {
      const conflicts = typeof getActiveConflicts === 'function' ? getActiveConflicts() : [];
      if (conflicts.length > 0) {
        setGuideMood('angry', `今「相性の衝突」が${conflicts.length}件あるみたい。プロンプト欄で解消できるよ！`);
        return;
      }
      const tip = GUIDE_TIPS[guideTipIdx % GUIDE_TIPS.length];
      guideTipIdx += 1;
      setGuideMood(tip.mood, tip.text);
    };

    closeBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      applyGuideCollapsedState(true);
      try { localStorage.setItem('ai_char_guide_collapsed', '1'); } catch (e) {}
    });

    if (reopenBtn) {
      reopenBtn.addEventListener('click', () => {
        applyGuideCollapsedState(false);
        try { localStorage.setItem('ai_char_guide_collapsed', '0'); } catch (e) {}
        if (guideHasUnread) {
          guideHasUnread = false;
        } else {
          setGuideMood('wink', 'おかえり！また一緒に作ろうね。');
        }
      });
    }

    if (bubble) {
      bubble.addEventListener('click', () => {
        widget.classList.toggle('guide-expanded');
      });
    }

    avatarBtn.addEventListener('click', showNextGuideTip);
    if (nextTipBtn) nextTipBtn.addEventListener('click', showNextGuideTip);
  }

  return {
    setGuideMood,
    reactGuideToToast,
    init
  };
}
