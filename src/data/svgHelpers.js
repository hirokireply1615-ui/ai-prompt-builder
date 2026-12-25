// 共通SVGアイコン生成ヘルパー群
// 共通頭部テンプレートを用いた3レイヤー髪型ミニSVG生成ヘルパー
export const HAIR_BASE_HEAD = '<path d="M10 34c0-4 3.5-6 8-6s8 2 8 6" fill="#e2e8f0" opacity="0.65"/><circle cx="18" cy="17" r="6.5" fill="#fef3c7" stroke="#94a3b8" stroke-width="0.9"/>';
export function hairSvg(back, front, accent = '', highlight = '') {
  const b = back ? `<path d="${back}" fill="#475569"/>` : '';
  const f = front ? `<path d="${front}" fill="#94a3b8"/>` : '';
  const a = accent ? accent : '';
  const h = highlight ? `<path d="${highlight}" fill="none" stroke="#ffffff" stroke-width="1.2" stroke-linecap="round" opacity="0.75"/>` : '';
  return `<svg viewBox="0 0 36 36" class="w-5 h-5 shrink-0 rounded bg-slate-100 border border-slate-200/80">${b}${HAIR_BASE_HEAD}${f}${a}${h}</svg>`;
}

// 共通素体マネキンを用いた4レイヤー衣装ミニSVG生成ヘルパー
export const OUTFIT_BASE_MANNEQUIN = '<circle cx="18" cy="7" r="3" fill="#cbd5e1"/><path d="M13 11h10l2 9h-2.5v13h-3v-9h-3v9h-3V20H11z" fill="#e2e8f0"/>';
export function outfitSvg(back, inner, outer, accent = '') {
  const b = back ? `<path d="${back}" fill="#334155"/>` : '';
  const i = inner ? `<path d="${inner}" fill="#64748b"/>` : '';
  const o = outer ? `<path d="${outer}" fill="#94a3b8"/>` : '';
  const a = accent ? accent : '';
  return `<svg viewBox="0 0 36 36" class="w-5 h-5 shrink-0 rounded bg-slate-100 border border-slate-200/80">${b}${OUTFIT_BASE_MANNEQUIN}${i}${o}${a}</svg>`;
}

export const miniSvg = (body) => `<svg viewBox="0 0 20 20" class="w-4 h-4 shrink-0" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;
export const poseSvg = (body) => `<svg viewBox="0 0 24 24" class="w-4 h-4 shrink-0" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;
export const eyeSvg = (body) => `<svg viewBox="0 0 24 24" class="w-4 h-4 shrink-0" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;
export const faceSvg = ({ eyes = '', brow = '', mouth = '', mark = '' }) => `<svg viewBox="0 0 24 24" class="w-4 h-4 shrink-0" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5.5 9.5c0-4 2.8-6.5 6.5-6.5s6.5 2.5 6.5 6.5v2.8c0 4.2-2.7 7.7-6.5 8.5-3.8-.8-6.5-4.3-6.5-8.5V9.5z" opacity="0.45"/>${brow}${eyes}${mouth}${mark}</svg>`;
export const bgSvg = (body) => `<svg viewBox="0 0 24 24" class="w-4 h-4 shrink-0" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2.5" y="3.5" width="19" height="17" rx="2" opacity="0.35"/>${body}</svg>`;
