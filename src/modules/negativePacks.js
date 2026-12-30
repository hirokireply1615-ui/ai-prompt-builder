// Negative preset packs pure logic module
import { NEGATIVE_PACKS, DEFAULT_CONFIG } from '../data/defaultConfig.js';

export function parseNegativeTokens(text) {
  if (!text || typeof text !== 'string') return [];
  const seen = new Set();
  const out = [];
  text.split(/[,、\n]+/).forEach(raw => {
    const t = raw.trim();
    if (!t) return;
    const key = t.toLowerCase();
    if (seen.has(key)) return;
    seen.add(key);
    out.push(t);
  });
  return out;
}

export function getActiveNegativePackIds(text, packs = NEGATIVE_PACKS) {
  const tokenSet = new Set(parseNegativeTokens(text).map(t => t.toLowerCase()));
  if (!tokenSet.size || !Array.isArray(packs)) return [];
  return packs
    .filter(pack => Array.isArray(pack.tokens) && pack.tokens.length > 0 && pack.tokens.every(t => tokenSet.has(t.toLowerCase())))
    .map(pack => pack.id);
}

export function computeNegativePackToggle(
  currentText,
  packId,
  defaultNegative = DEFAULT_CONFIG.defaultNegative,
  packs = NEGATIVE_PACKS
) {
  const pack = (packs || []).find(p => p.id === packId);
  if (!pack) {
    return { changed: false, isNowActive: false, pack: null, nextText: currentText || '' };
  }
  const curTokens = parseNegativeTokens(currentText);
  const curLowerSet = new Set(curTokens.map(t => t.toLowerCase()));
  const activeIds = getActiveNegativePackIds(currentText, packs);
  const isActive = activeIds.includes(packId);

  if (!isActive) {
    const missing = pack.tokens.filter(t => !curLowerSet.has(t.toLowerCase()));
    const nextTokens = [...missing, ...curTokens];
    return { changed: true, isNowActive: true, pack, nextText: nextTokens.join(', ') };
  }

  const otherPackSet = new Set();
  packs.forEach(p => {
    if (p.id !== packId && activeIds.includes(p.id)) {
      p.tokens.forEach(t => otherPackSet.add(t.toLowerCase()));
    }
  });
  const defTokens = parseNegativeTokens(defaultNegative);
  const defSet = new Set(defTokens.map(t => t.toLowerCase()));
  const hasDefaultBase = curLowerSet.has('lowres') && curLowerSet.has('worst quality');
  const removeSet = new Set(
    pack.tokens
      .map(t => t.toLowerCase())
      .filter(tl => !otherPackSet.has(tl) && !(hasDefaultBase && defSet.has(tl)))
  );
  const nextTokens = curTokens.filter(t => !removeSet.has(t.toLowerCase()));
  return { changed: true, isNowActive: false, pack, nextText: nextTokens.join(', ') };
}
