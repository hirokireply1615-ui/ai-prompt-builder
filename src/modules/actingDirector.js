// Pure acting combos, custom expression sheet builder, and batch expression patch prompts (zero DOM dependencies)
import { SDXL_TAG_OVERRIDES } from './sdxlTagMap.js';

export const ACTING_COMBOS = [
  {
    id: 'natural_glimpse',
    icon: '🍃',
    label: 'ふとした日常',
    desc: '自然体で髪を耳にかけるスナップ風カット',
    mood: 'wink',
    updates: { expression: 'ex2', pose: ['ps32', 'ps29'], gaze: 'gz4', composition: ['cp2', 'cp5'], motionCue: ['mc1'], candidGaze: true }
  },
  {
    id: 'shy_flustered',
    icon: '💓',
    label: '照れ・ドキッ',
    desc: '口元を覆って少し首をかしげる恥じらい演出',
    mood: 'shy',
    updates: { expression: 'ex7', pose: ['ps49', 'ps53'], gaze: 'gz5', composition: ['cp3', 'cp5'], mangaMarks: ['mm1'], candidGaze: true }
  },
  {
    id: 'cool_confident',
    icon: '😎',
    label: '不敵なキメ',
    desc: '壁にもたれてポケットに手、あおり気味の余裕カット',
    mood: 'smug',
    updates: { expression: 'ex4', pose: ['ps45', 'ps3'], gaze: 'gz4', composition: ['cp2', 'cp6'], candidGaze: false }
  },
  {
    id: 'bittersweet_lookback',
    icon: '🌇',
    label: '切ない振り返り',
    desc: '振り返り直前×遠い視線のエモーショナルな一瞬',
    mood: 'curious',
    updates: { expression: 'ex9', pose: ['ps14'], gaze: 'gz2', composition: ['cp3', 'cp9'], motionCue: ['mc1'], candidGaze: true }
  },
  {
    id: 'battle_ready',
    icon: '⚔️',
    label: '戦闘の覚悟',
    desc: '剣の構え×動き出す直前の溜め×ローアングル',
    mood: 'excited',
    updates: { expression: 'ex5', pose: ['ps6'], gaze: '', composition: ['cp2', 'cp6'], motionCue: ['mc2'], candidGaze: false }
  },
  {
    id: 'invite_hand',
    icon: '✨',
    label: 'こちらへ手を伸ばす',
    desc: '明るく笑いながら手を差し出す親密な演出',
    mood: 'happy',
    updates: { expression: 'ex3', pose: ['ps51', 'ps54'], gaze: '', composition: ['cp3', 'cp5'], candidGaze: false }
  },
  {
    id: 'quiet_thinking',
    icon: '☕',
    label: '静かな思案',
    desc: '椅子に座って頬杖、落ち着いた没頭カット',
    mood: 'neutral',
    updates: { expression: 'ex1', pose: ['ps5', 'ps13'], gaze: 'gz3', composition: ['cp3', 'cp5'], candidGaze: true }
  },
  {
    id: 'comic_panic',
    icon: '💥',
    label: 'コミカル大慌て',
    desc: 'ダッチアングル×冷や汗×大慌ての4コマ風リアクション',
    mood: 'shocked',
    updates: { expression: 'ex8', pose: ['ps42'], gaze: '', composition: ['cp1', 'cp8'], mangaMarks: ['mm2'], candidGaze: false }
  },
  {
    id: 'romantic_umbrella',
    icon: '☔',
    label: '相合傘の誘い',
    desc: '傘をそっと差し出して見上げる、雨の主観POVカット',
    mood: 'shy',
    updates: { viewerDistance: 'pov', expression: 'ex20', pose: ['ps55', 'ps61'], gaze: 'gz1', composition: ['cp3', 'cp13'], candidGaze: false }
  },
  {
    id: 'romantic_twilight',
    icon: '🌹',
    label: '黄昏の恋心',
    desc: '手すりにもたれて胸に手を当て、目線を外す映画スチル風',
    mood: 'wink',
    updates: { viewerDistance: 'story', expression: 'ex19', pose: ['ps62', 'ps57'], gaze: 'gz4', composition: ['cp2', 'cp5'], motionCue: ['mc1'], candidGaze: true }
  }
];

export const EXPRESSION_SHEET_SETS = {
  standard6: { label: '基本6種', ids: ['ex1', 'ex2', 'ex3', 'ex5', 'ex9', 'ex8'] },
  cool6: { label: 'クール6種', ids: ['ex10', 'ex2', 'ex4', 'ex5', 'ex9', 'ex13'] },
  cute6: { label: '元気・ツンデレ6種', ids: ['ex3', 'ex11', 'ex15', 'ex16', 'ex17', 'ex7'] },
  drama6: { label: '感情ドラマ6種', ids: ['ex2', 'ex6', 'ex12', 'ex8', 'ex9', 'ex5'] },
  romantic6: { label: 'ロマンティック6種', ids: ['ex19', 'ex20', 'ex21', 'ex22', 'ex23', 'ex24'] }
};

export const BATCH_EXPR_SETS = {
  basic4: { label: '基本4種', ids: ['ex2', 'ex3', 'ex5', 'ex8'] },
  basic6: { label: '基本6種', ids: ['ex1', 'ex2', 'ex3', 'ex5', 'ex9', 'ex8'] },
  cool4: { label: 'クール4種', ids: ['ex10', 'ex4', 'ex5', 'ex9'] },
  cute4: { label: '元気4種', ids: ['ex3', 'ex11', 'ex15', 'ex7'] },
  romantic4: { label: 'ロマンティック4種', ids: ['ex19', 'ex20', 'ex21', 'ex24'] }
};

function getExpressionItemMap(config) {
  const items = (config && config.categories && config.categories.expression && config.categories.expression.items) || [];
  return new Map(items.map(it => [it.id, it]));
}

export function resolveShortExpressionPhrase(id, config, dialect = 'gemini_flux') {
  const item = getExpressionItemMap(config).get(id);
  if (!item) return '';
  if (dialect === 'sdxl_nai') {
    const base = item.tagSdxl || SDXL_TAG_OVERRIDES[id] || item.tag || '';
    return base.split(',').map(s => s.trim()).filter(Boolean).slice(0, 2).join(', ');
  }
  return String(item.tag || '').split(',')[0].trim();
}

export function buildCustomSheetTagCore(sheetMode, customIds, config, dialect = 'gemini_flux') {
  if (sheetMode !== 'sm3' && sheetMode !== 'sm4') return null;
  if (!Array.isArray(customIds) || customIds.length === 0) return null;
  const itemMap = getExpressionItemMap(config);
  const valid = [];
  const seen = new Set();
  for (const id of customIds) {
    if (!seen.has(id) && itemMap.has(id)) {
      seen.add(id);
      valid.push(id);
    }
  }
  const phrases = valid.map(id => resolveShortExpressionPhrase(id, config, dialect)).filter(Boolean);
  if (sheetMode === 'sm4' && valid.length >= 2 && valid.length <= 6 && phrases.length === valid.length) {
    const n = valid.length;
    const gridLabel = n === 6 ? '3x2 grid' : (n === 4 ? '2x2 grid' : 'clean grid');
    if (dialect === 'sdxl_nai') {
      return `character expression sheet, ${n} portraits, ${gridLabel}, consistent face and hair, ${phrases.join(', ')}`;
    }
    return `character expression sheet only, strictly ${n} head-and-shoulders close-up portraits arranged in a clean ${gridLabel}, consistent face and hair design, front view facing the camera, ${n} distinct expressions (${phrases.join(', ')})`;
  }
  if (sheetMode === 'sm3' && valid.length === 3 && phrases.length === 3) {
    if (dialect === 'sdxl_nai') {
      return `character concept sheet, full body standing left, 3 expression portraits right, ${phrases.join(', ')}`;
    }
    return `character concept layout, one full-body standing figure on the left facing the camera directly, direct eye contact, three expression close-up portraits on the right (${phrases.join(', ')})`;
  }
  return null;
}

export function buildBatchExpressionPatchPromptsCore(state, config, expressionIds = [], note = '') {
  if (!Array.isArray(expressionIds) || expressionIds.length === 0) return null;
  const dialect = (state && state.modelDialect) || 'gemini_flux';
  const isCompact = !(state && state.promptDensity === 'detailed');
  const itemMap = getExpressionItemMap(config);
  const validItems = [];
  const seen = new Set();
  for (const id of expressionIds) {
    if (validItems.length >= 6) break;
    if (!seen.has(id) && itemMap.has(id)) {
      seen.add(id);
      validItems.push(itemMap.get(id));
    }
  }
  if (validItems.length === 0) return null;

  const trimmedNote = String(note || '').trim();
  const preserveText = 'exact character identity, art style, hairstyle and hair color, eye color, outfit, pose, camera angle, background and lighting, and all unmentioned details';
  const total = validItems.length;

  const items = validItems.map((item, idx) => {
    let exprPhrase = '';
    if (dialect === 'sdxl_nai') {
      const sdxlBase = item.tagSdxl || SDXL_TAG_OVERRIDES[item.id] || item.tag || '';
      exprPhrase = isCompact ? sdxlBase.split(',').map(s => s.trim()).filter(Boolean).slice(0, 2).join(', ') : sdxlBase;
    } else {
      exprPhrase = isCompact ? String(item.tag || '').split(',')[0].trim() : String(item.tag || '').trim();
    }
    const prompt = [
      `【表情差分 ${idx + 1}/${total}：${item.label}】`,
      '直前の画像を添付したまま、以下の指示で表情のみ変更して再生成してください。',
      '',
      `Preserve (Keep identical to the attached image): ${preserveText}`,
      '',
      'Change ONLY:',
      `- facial expression: ${exprPhrase}${trimmedNote ? `\n- additional adjustment: ${trimmedNote}` : ''}`
    ].join('\n');
    return { id: item.id, label: item.label, prompt };
  });

  return {
    items,
    combinedText: items.map(x => x.prompt).join('\n\n---\n\n')
  };
}
