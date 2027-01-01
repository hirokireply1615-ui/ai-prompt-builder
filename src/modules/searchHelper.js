// Japanese natural-phrase catalog search helper

const COLOR_ALIASES = [
  ['水色', '水色'],
  ['オレンジ', 'オレンジ'],
  ['ピンク', 'ピンク'],
  ['黄色い', '黄'],
  ['黄色', '黄'],
  ['茶色い', '茶'],
  ['茶色', '茶'],
  ['赤い', '赤'],
  ['黒い', '黒'],
  ['白い', '白'],
  ['青い', '青'],
  ['緑の', '緑'],
  ['紫の', '紫'],
  ['銀の', '銀'],
  ['金の', '金'],
  ['赤', '赤'],
  ['黒', '黒'],
  ['白', '白'],
  ['青', '青'],
  ['緑', '緑'],
  ['黄', '黄'],
  ['紫', '紫'],
  ['銀', '銀'],
  ['金', '金'],
  ['茶', '茶']
];

const PART_KEYWORDS = [
  '服', '衣装', 'ドレス', '髪', '目', '瞳',
  '部屋', '自室', '私室', '街', '背景',
  '剣', '刀', '猫', '耳', '翼', 'メガネ',
  'ロマンティック', 'デート', '告白', '相合傘', '花束', '星空', '夕焼け', '海辺'
];

const SYNONYM_MAP = {
  私室: ['部屋', '自室'],
  ロマンティック: ['恋', '花', '星', '夕焼け', '相合傘', 'バルコニー', 'うっとり'],
  デート: ['観覧車', '海辺', 'カフェ', 'イルミネーション', 'ベンチ'],
  告白: ['恋', '花束', 'ときめき', '愛おし']
};

export function expandSearchTerms(rawQuery) {
  const raw = String(rawQuery || '').trim().toLowerCase();
  if (!raw) return { rawTerms: [], expandedTerms: [] };

  const rawTerms = Array.from(new Set(
    raw.split(/[\s　,、・]+/).map(t => t.trim()).filter(Boolean)
  ));

  const expandedSet = new Set();
  for (const term of rawTerms) {
    expandedSet.add(term);

    // Normalize common trailing adjective/particle suffixes for colors
    if (term.endsWith('い') || term.endsWith('の')) {
      const stem = term.slice(0, -1);
      if (stem && COLOR_ALIASES.some(([pat]) => pat === stem)) {
        expandedSet.add(stem);
      }
    }

    // Extract color stems contained in compound phrases (e.g., 赤い服 -> 赤)
    for (const [pat, norm] of COLOR_ALIASES) {
      if (term.includes(pat)) {
        expandedSet.add(norm);
        if (norm === '黄' || norm === '茶') break;
      }
    }

    // Extract target/part keywords and simple synonyms
    for (const kw of PART_KEYWORDS) {
      if (term.includes(kw)) {
        expandedSet.add(kw);
        if (SYNONYM_MAP[kw]) {
          SYNONYM_MAP[kw].forEach(syn => expandedSet.add(syn));
        }
      }
    }
  }

  return { rawTerms, expandedTerms: Array.from(expandedSet) };
}

export function searchCatalogItems(rawQuery, { categories = {}, catToStateKey = {}, extendedMode = false } = {}) {
  const { rawTerms, expandedTerms } = expandSearchTerms(rawQuery);
  if (expandedTerms.length === 0) {
    return { rawTerms: [], terms: [], matches: [] };
  }

  const matches = [];
  Object.entries(categories || {}).forEach(([catKey, cat]) => {
    const stateKey = catToStateKey[catKey];
    if (!stateKey || !cat || !Array.isArray(cat.items)) return;

    const catName = cat.name || catKey;
    cat.items.forEach(item => {
      if (!extendedMode && item.extendedOnly) return;
      const hay = `${item.label || ''} ${item.tag || ''} ${item.desc || ''} ${catName}`.toLowerCase();
      const hitTerms = expandedTerms.filter(t => hay.includes(t));
      if (hitTerms.length === 0) return;

      const labelLower = (item.label || '').toLowerCase();
      const labelHits = hitTerms.filter(t => labelLower.includes(t)).length;
      const exactLabel = hitTerms.some(t => labelLower === t);
      const compoundBonus = hitTerms.length >= 2 ? 25 : 0;
      const score = hitTerms.length * 10 + labelHits * 6 + compoundBonus + (exactLabel ? 8 : 0);

      matches.push({
        catKey,
        catName,
        stateKey,
        isRadio: !cat.multi,
        item,
        score
      });
    });
  });

  matches.sort((a, b) => b.score - a.score);
  return { rawTerms, terms: expandedTerms, matches };
}
