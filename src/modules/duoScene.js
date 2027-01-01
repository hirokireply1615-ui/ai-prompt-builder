// Pure 2-character (Duo) scene composer domain module (zero DOM dependencies)
import { findLabelFromConfig, findRawTagFromConfig, compactTagPhrase } from './promptBuilder.js';
import { COMPACT_TAG_OVERRIDES } from './sdxlTagMap.js';
import { pickRandomItemFromConfig } from './gacha.js';

export const DUO_CHAR_SNAPSHOT_KEYS = [
  'gender', 'ageGroup', 'bodyType', 'skinTone', 'skinTexture', 'skinBlush',
  'bodyParts', 'bodySide', 'facialHair',
  'hairColor', 'hairColorPattern', 'hairSheen', 'hairSide',
  'hairLength', 'hairBangs', 'hairArrange', 'hairTexture', 'hairAnime',
  'eyes', 'eyePupil', 'eyeColor', 'eyelashShape', 'eyelashColor',
  'eyebrowShape', 'mouthMakeup', 'charTraits', 'charExtra',
  'outfit', 'outfitColor', 'outfitColorPattern', 'outfitParts',
  'outfitBottom', 'outfitGear', 'outfitMaterial', 'heldItem',
  'expression'
];

export const DUO_LAYOUTS = [
  {
    id: 'side_by_side',
    label: '並んで立つ（左/右）',
    desc: '2人が左右に自然に並んで立つ王道構図',
    compact: 'two characters standing side by side',
    detailed: 'two distinct characters standing side by side in balanced framing, left and right separation',
    sdxl: 'side by side, two people',
    anchorA: 'on the left',
    anchorB: 'on the right',
    gptHeadingA: 'Character A (Left)',
    gptHeadingB: 'Character B (Right)',
    naiPosA: 'left (x:0.3, y:0.5)',
    naiPosB: 'right (x:0.7, y:0.5)'
  },
  {
    id: 'facing_each_other',
    label: '向かい合う（対話）',
    desc: '2人が互いに向き合い、会話や見つめ合いを演出',
    compact: 'two characters facing each other',
    detailed: 'two distinct characters standing facing each other in intimate conversation, left and right sides',
    sdxl: 'facing each other',
    anchorA: 'on the left facing right',
    anchorB: 'on the right facing left',
    gptHeadingA: 'Character A (Left, facing right)',
    gptHeadingB: 'Character B (Right, facing left)',
    naiPosA: 'left (x:0.28, y:0.5)',
    naiPosB: 'right (x:0.72, y:0.5)'
  },
  {
    id: 'back_to_back',
    label: '背中合わせ（共闘）',
    desc: '背中を預け合う相棒・共闘・ライバル構図',
    compact: 'standing back-to-back',
    detailed: 'two distinct characters standing back-to-back in dramatic partnership, left and right contrast',
    sdxl: 'back-to-back',
    anchorA: 'on the left facing outward left',
    anchorB: 'on the right facing outward right',
    gptHeadingA: 'Character A (Left, back-to-back)',
    gptHeadingB: 'Character B (Right, back-to-back)',
    naiPosA: 'left (x:0.32, y:0.5)',
    naiPosB: 'right (x:0.68, y:0.5)'
  },
  {
    id: 'front_and_back',
    label: '前後配置（主従・奥行き）',
    desc: '手前にA、斜め後ろにBを配置し奥行きを出す構図',
    compact: 'foreground and background duo framing',
    detailed: 'layered depth composition with one character in the foreground left and the second character slightly behind on the right',
    sdxl: 'foreground and background, depth',
    anchorA: 'in the foreground left',
    anchorB: 'standing slightly behind on the right',
    gptHeadingA: 'Character A (Foreground Left)',
    gptHeadingB: 'Character B (Background Right)',
    naiPosA: 'foreground-left (x:0.35, y:0.55)',
    naiPosB: 'background-right (x:0.68, y:0.42)'
  },
  {
    id: 'close_shoulder',
    label: '肩を寄せ合う（近距離）',
    desc: '肩が触れ合うほど距離が近い親密・仲良し構図',
    compact: 'close shoulder-to-shoulder framing',
    detailed: 'close two-shot framing with shoulders gently touching side by side, warm closeness',
    sdxl: 'close together, shoulder to shoulder',
    anchorA: 'on the left leaning slightly right',
    anchorB: 'on the right leaning slightly left',
    gptHeadingA: 'Character A (Left, close)',
    gptHeadingB: 'Character B (Right, close)',
    naiPosA: 'center-left (x:0.38, y:0.5)',
    naiPosB: 'center-right (x:0.62, y:0.5)'
  },
  {
    id: 'seated_together',
    label: '並んで座る（ベンチ/席）',
    desc: 'ベンチやカフェ席で隣り合って座るリラックス構図',
    compact: 'sitting side by side together',
    detailed: 'two distinct characters seated side by side on a bench or table, relaxed shared moment',
    sdxl: 'sitting side by side',
    anchorA: 'seated on the left',
    anchorB: 'seated on the right',
    gptHeadingA: 'Character A (Seated Left)',
    gptHeadingB: 'Character B (Seated Right)',
    naiPosA: 'left (x:0.32, y:0.55)',
    naiPosB: 'right (x:0.68, y:0.55)'
  }
];

export const DUO_INTERACTIONS = [
  {
    id: 'duo_eye_contact',
    genre: 'romantic',
    label: '見つめ合う',
    desc: '互いの目を優しく見つめ合うロマンティックな一瞬',
    compact: 'sharing gentle eye contact',
    detailed: 'exchanging a warm tender gaze with each other',
    sdxl: 'looking at another, eye contact',
    mood: 'shy'
  },
  {
    id: 'duo_holding_hands',
    genre: 'romantic',
    label: '手をつなぐ',
    desc: '指を絡める・そっと手をつなぐ親密な仕草',
    compact: 'gently holding hands',
    detailed: 'fingers gently intertwined, holding hands softly between them',
    sdxl: 'holding hands',
    mood: 'shy'
  },
  {
    id: 'duo_sharing_umbrella',
    genre: 'romantic',
    label: '相合傘',
    desc: '1つの傘を一緒に差し合って寄り添う定番デート構図',
    compact: 'sharing a single umbrella',
    detailed: 'standing close beneath one shared umbrella held overhead',
    sdxl: 'sharing umbrella, under umbrella',
    mood: 'wink'
  },
  {
    id: 'duo_shoulder_lean',
    genre: 'romantic',
    label: '肩に頭を預ける',
    desc: '安心して相手の肩へそっと頭をもたれる親密表現',
    compact: 'resting head gently on shoulder',
    detailed: 'one character resting their head gently against the other shoulder',
    sdxl: 'head on shoulder',
    mood: 'happy'
  },
  {
    id: 'duo_bouquet_gift',
    genre: 'romantic',
    label: '花束を渡し合う',
    desc: '花束を手渡す・受け取る告白や記念日シーン',
    compact: 'offering a small flower bouquet',
    detailed: 'one character gently presenting a wrapped flower bouquet to the other',
    sdxl: 'giving bouquet, holding flowers',
    mood: 'excited'
  },
  {
    id: 'duo_walking_talk',
    genre: 'daily',
    label: '並んで歩き会話',
    desc: '帰り道や散歩中に笑い合いながら歩く日常カット',
    compact: 'walking together in conversation',
    detailed: 'walking casually together while chatting and smiling warmly',
    sdxl: 'walking together, talking',
    mood: 'happy'
  },
  {
    id: 'duo_cafe_chat',
    genre: 'daily',
    label: 'お茶・談笑',
    desc: 'カップを手に穏やかに語らうカフェや放課後シーン',
    compact: 'chatting casually over drinks',
    detailed: 'relaxed lively conversation over warm mugs at a shared moment',
    sdxl: 'talking, drinking together',
    mood: 'happy'
  },
  {
    id: 'duo_photo_peace',
    genre: 'daily',
    label: '一緒にピース（記念撮影）',
    desc: 'カメラに向かって並んでピースサインする仲良しカット',
    compact: 'posing cheerfully with peace signs',
    detailed: 'leaning close toward camera flashing cheerful peace signs together',
    sdxl: 'peace sign, looking at viewer',
    mood: 'excited'
  },
  {
    id: 'duo_battle_ready',
    genre: 'buddy',
    label: '共闘の構え',
    desc: '強敵に備えて同時に武器や魔力を構える相棒カット',
    compact: 'readying combat stances together',
    detailed: 'coordinated battle stances, alert and defending each other',
    sdxl: 'fighting stance, battle ready',
    mood: 'smug'
  },
  {
    id: 'duo_high_five',
    genre: 'buddy',
    label: 'ハイタッチ・拳合わせ',
    desc: '勝利や信頼の合図に拳や手のひらを合わせる演出',
    compact: 'exchanging a cheerful fist bump',
    detailed: 'sharing an energetic fist bump in mutual trust and triumph',
    sdxl: 'fist bump, smiling',
    mood: 'excited'
  },
  {
    id: 'duo_contrast_glare',
    genre: 'drama',
    label: '対立・睨み合い',
    desc: '緊張感をまとって視線をぶつけ合うライバル対峙',
    compact: 'tense rival standoff glare',
    detailed: 'intense rival standoff exchanging sharp determined glares',
    sdxl: 'glaring, standoff, rival',
    mood: 'angry'
  },
  {
    id: 'duo_protective',
    genre: 'drama',
    label: '庇う・寄り添い守る',
    desc: '片方がもう片方の前に立ち守るドラマチック演出',
    compact: 'standing protectively in front',
    detailed: 'one character stepping protectively ahead shielding the companion behind',
    sdxl: 'protecting, standing in front',
    mood: 'curious'
  }
];

export const DUO_PARTNER_TEMPLATES = [
  {
    id: 'tpl_black_long_girl',
    label: '黒髪ロング少女（クール）',
    snapshot: {
      gender: 'gd1', ageGroup: 'ag3', bodyType: 'bt2',
      hairColor: 'hc3', hairLength: 'hl13', hairBangs: 'hb2', hairArrange: [], hairTexture: [], hairAnime: [],
      eyes: ['ey1'], eyeColor: ['ec2'], charTraits: [], charExtra: '',
      outfit: 'of11', outfitColor: 'oc_charcoal', outfitParts: [], outfitBottom: [], outfitGear: [], outfitMaterial: [],
      heldItem: [], expression: 'ex10'
    }
  },
  {
    id: 'tpl_blonde_boy',
    label: '金髪ショート少年（快活）',
    snapshot: {
      gender: 'gd2', ageGroup: 'ag3', bodyType: 'bt3',
      hairColor: 'hc2', hairLength: 'hl2', hairBangs: 'hb2', hairArrange: [], hairTexture: [], hairAnime: [],
      eyes: ['ey1'], eyeColor: ['ec4'], charTraits: [], charExtra: '',
      outfit: 'of18', outfitColor: 'oc_navy', outfitParts: [], outfitBottom: [], outfitGear: [], outfitMaterial: [],
      heldItem: [], expression: 'ex3'
    }
  },
  {
    id: 'tpl_silver_cool_girl',
    label: '銀髪騎士（凛々しい）',
    snapshot: {
      gender: 'gd1', ageGroup: 'ag4', bodyType: 'bt4',
      hairColor: 'hc1', hairLength: 'hl14', hairBangs: 'hb3', hairArrange: ['ha2'], hairTexture: [], hairAnime: [],
      eyes: ['ey1'], eyeColor: ['ec1'], charTraits: [], charExtra: '',
      outfit: 'of1', outfitColor: 'oc_white', outfitParts: [], outfitBottom: [], outfitGear: [], outfitMaterial: [],
      heldItem: [], expression: 'ex5'
    }
  },
  {
    id: 'tpl_brown_glasses_boy',
    label: '茶髪メガネ青年（穏やか）',
    snapshot: {
      gender: 'gd2', ageGroup: 'ag4', bodyType: 'bt2',
      hairColor: 'hc7', hairLength: 'hl4', hairBangs: 'hb8', hairArrange: [], hairTexture: [], hairAnime: [],
      eyes: ['ey2'], eyeColor: ['ec3'], charTraits: ['ct8'], charExtra: '',
      outfit: 'of17', outfitColor: 'oc_sage', outfitParts: [], outfitBottom: [], outfitGear: [], outfitMaterial: [],
      heldItem: [], expression: 'ex2'
    }
  },
  {
    id: 'tpl_pink_twintail',
    label: 'ピンクツインテ少女（キュート）',
    snapshot: {
      gender: 'gd1', ageGroup: 'ag3', bodyType: 'bt1',
      hairColor: 'hc12', hairLength: 'hl12', hairBangs: 'hb1', hairArrange: ['ha4'], hairTexture: [], hairAnime: [],
      eyes: ['ey2'], eyeColor: ['ec9'], charTraits: [], charExtra: '',
      outfit: 'of4', outfitColor: 'oc_pastel_pink', outfitParts: [], outfitBottom: [], outfitGear: [], outfitMaterial: [],
      heldItem: [], expression: 'ex20'
    }
  },
  {
    id: 'tpl_white_mysterious',
    label: '白髪・中性的（神秘）',
    snapshot: {
      gender: 'gd3', ageGroup: 'ag4', bodyType: 'bt2',
      hairColor: 'hc13', hairLength: 'hl7', hairBangs: 'hb3', hairArrange: [], hairTexture: [], hairAnime: [],
      eyes: ['ey2'], eyeColor: ['ec5'], charTraits: [], charExtra: '',
      outfit: 'of13', outfitColor: 'oc_burgundy', outfitParts: [], outfitBottom: [], outfitGear: [], outfitMaterial: [],
      heldItem: [], expression: 'ex1'
    }
  }
];

const LAYOUT_MAP = new Map(DUO_LAYOUTS.map(l => [l.id, l]));
const INTERACTION_MAP = new Map(DUO_INTERACTIONS.map(i => [i.id, i]));
const TEMPLATE_MAP = new Map(DUO_PARTNER_TEMPLATES.map(t => [t.id, t]));

const ARRAY_SNAPSHOT_KEYS = new Set([
  'bodyParts', 'hairArrange', 'hairTexture', 'hairAnime',
  'eyes', 'eyePupil', 'eyeColor', 'mouthMakeup', 'charTraits',
  'outfitParts', 'outfitBottom', 'outfitGear', 'outfitMaterial', 'heldItem'
]);

const SOLO_NEG_TOKENS = new Set([
  'multiple people', '2girls', '2boys', 'extra people'
]);

export function getDuoLayout(id) {
  return (id && LAYOUT_MAP.get(id)) || DUO_LAYOUTS[0];
}

export function getDuoInteraction(id) {
  return (id && INTERACTION_MAP.get(id)) || null;
}

export function getDuoTemplate(id) {
  return (id && TEMPLATE_MAP.get(id)) || null;
}

export function createDefaultDuoState() {
  return {
    enabled: false,
    layout: 'side_by_side',
    interaction: 'duo_eye_contact',
    antiBleed: true,
    slotA: {
      source: 'current',
      recordId: '',
      name: '現在のキャラ',
      snapshot: null,
      expressionOverride: '',
      poseNote: ''
    },
    slotB: {
      source: 'empty',
      recordId: '',
      name: '未設定',
      snapshot: null,
      expressionOverride: '',
      poseNote: ''
    }
  };
}

function normalizeSlot(rawSlot, defaultSource, defaultName) {
  const s = (rawSlot && typeof rawSlot === 'object') ? rawSlot : {};
  const validSources = new Set(['current', 'record', 'template', 'custom', 'empty']);
  const source = validSources.has(s.source) ? s.source : defaultSource;
  return {
    source,
    recordId: typeof s.recordId === 'string' ? s.recordId : '',
    name: typeof s.name === 'string' && s.name.trim() ? s.name.trim() : defaultName,
    snapshot: s.snapshot && typeof s.snapshot === 'object' ? JSON.parse(JSON.stringify(s.snapshot)) : null,
    expressionOverride: typeof s.expressionOverride === 'string' ? s.expressionOverride : '',
    poseNote: typeof s.poseNote === 'string' ? s.poseNote : ''
  };
}

export function normalizeDuoState(raw) {
  const def = createDefaultDuoState();
  if (!raw || typeof raw !== 'object') return def;
  return {
    enabled: Boolean(raw.enabled),
    layout: LAYOUT_MAP.has(raw.layout) ? raw.layout : def.layout,
    interaction: (raw.interaction === '' || INTERACTION_MAP.has(raw.interaction)) ? raw.interaction : def.interaction,
    antiBleed: raw.antiBleed !== false,
    slotA: normalizeSlot(raw.slotA, 'current', '現在のキャラ'),
    slotB: normalizeSlot(raw.slotB, 'empty', '未設定')
  };
}

export function extractCharacterSnapshot(sourceState) {
  const src = (sourceState && typeof sourceState === 'object') ? sourceState : {};
  const snap = {};
  for (const key of DUO_CHAR_SNAPSHOT_KEYS) {
    const val = src[key];
    if (ARRAY_SNAPSHOT_KEYS.has(key)) {
      snap[key] = Array.isArray(val) ? [...val] : [];
    } else {
      snap[key] = typeof val === 'string' ? val : '';
    }
  }
  return snap;
}

export function resolveDuoCharacter(state, slotKey = 'A') {
  const duo = normalizeDuoState(state && state.duo);
  const slot = slotKey === 'B' ? duo.slotB : duo.slotA;
  const baseData = (slotKey === 'A' && slot.source === 'current')
    ? extractCharacterSnapshot(state)
    : extractCharacterSnapshot(slot.snapshot || {});
  if (slot.expressionOverride) {
    baseData.expression = slot.expressionOverride;
  }
  return {
    name: slot.name || (slotKey === 'A' ? 'キャラA' : 'キャラB'),
    source: slot.source,
    recordId: slot.recordId,
    expressionOverride: slot.expressionOverride,
    poseNote: slot.poseNote,
    data: baseData
  };
}

export function isEmptyCharacterData(data) {
  if (!data || typeof data !== 'object') return true;
  return !data.gender
    && !data.hairColor
    && !data.hairLength
    && !(Array.isArray(data.eyeColor) && data.eyeColor.length > 0)
    && !data.outfit
    && !data.outfitColor
    && !(typeof data.charExtra === 'string' && data.charExtra.trim());
}

export function swapDuoSlotsCore(prevState) {
  const nextState = JSON.parse(JSON.stringify(prevState || {}));
  nextState.duo = normalizeDuoState(nextState.duo);
  const slotA = nextState.duo.slotA;
  const slotB = nextState.duo.slotB;

  const snapA = slotA.source === 'current'
    ? { ...slotA, source: 'custom', name: slotA.name || 'キャラA', snapshot: extractCharacterSnapshot(nextState) }
    : JSON.parse(JSON.stringify(slotA));
  const snapB = JSON.parse(JSON.stringify(slotB));

  nextState.duo.slotA = snapB;
  nextState.duo.slotB = snapA;
  nextState.manualEdited = false;
  return nextState;
}

export function pickContrastingPartnerCore(charAData, config, { extendedMode = false, rng = Math.random } = {}) {
  const avoidHair = charAData?.hairColor || '';
  const avoidOutfitColor = charAData?.outfitColor || '';

  const pickAvoiding = (catKey, avoidId) => {
    const items = ((config && config.categories && config.categories[catKey] && config.categories[catKey].items) || [])
      .filter(i => extendedMode || !i.extendedOnly);
    const filtered = avoidId ? items.filter(i => i.id !== avoidId) : items;
    const pool = filtered.length > 0 ? filtered : items;
    if (pool.length === 0) return '';
    return pool[Math.floor(rng() * pool.length)].id;
  };

  const genderChoices = charAData?.gender === 'gd1' ? ['gd2', 'gd1', 'gd3'] : ['gd1', 'gd2', 'gd3'];
  const gender = genderChoices[Math.floor(rng() * Math.min(2, genderChoices.length))];
  const eyeColor = pickAvoiding('eyeColor', (charAData?.eyeColor && charAData.eyeColor[0]) || '');
  const agePool = extendedMode ? ['ag3', 'ag4', 'ag5'] : ['ag2', 'ag3', 'ag4'];
  const ageGroup = agePool[Math.floor(rng() * agePool.length)];

  return extractCharacterSnapshot({
    gender,
    ageGroup,
    hairColor: pickAvoiding('hairColor', avoidHair),
    hairLength: pickRandomItemFromConfig(config, 'hairLength', { extendedMode, rng }),
    hairBangs: pickRandomItemFromConfig(config, 'hairBangs', { extendedMode, rng }),
    eyeColor: eyeColor ? [eyeColor] : [],
    outfit: pickRandomItemFromConfig(config, 'outfit', { extendedMode, rng }),
    outfitColor: pickAvoiding('outfitColor', avoidOutfitColor),
    expression: pickRandomItemFromConfig(config, 'expression', { extendedMode, rng })
  });
}

export function detectDuoColorBleedRisk(charAData, charBData) {
  const a = charAData || {};
  const b = charBData || {};
  const sameHairColor = Boolean(a.hairColor && b.hairColor && a.hairColor === b.hairColor);
  const sameOutfitColor = Boolean(a.outfitColor && b.outfitColor && a.outfitColor === b.outfitColor);
  const reasons = [];
  if (sameHairColor) reasons.push('髪色');
  if (sameOutfitColor) reasons.push('服色');
  const hasRisk = sameHairColor || sameOutfitColor;
  return {
    hasRisk,
    sameHairColor,
    sameOutfitColor,
    reason: hasRisk
      ? `2人の${reasons.join('と')}が同じため、色や特徴が混ざりやすくなっています（別色にすると安定）`
      : ''
  };
}

export function stripSoloNegativeTokens(negText) {
  if (!negText || typeof negText !== 'string') return '';
  return negText
    .split(',')
    .map(s => s.trim())
    .filter(s => s && !SOLO_NEG_TOKENS.has(s.toLowerCase()))
    .join(', ');
}

export function synthesizeDuoCountTag(charAData, charBData, dialect = 'gemini_flux', isCompact = true) {
  const gA = (charAData && charAData.gender) || '';
  const gB = (charBData && charBData.gender) || '';
  const pair = [gA, gB].sort().join('+');
  const isSdxl = dialect === 'sdxl_nai';

  if (pair === 'gd1+gd1') {
    return isSdxl ? '2girls' : (isCompact ? 'two young women' : 'two distinct female characters');
  }
  if (pair === 'gd2+gd2') {
    return isSdxl ? '2boys' : (isCompact ? 'two young men' : 'two distinct male characters');
  }
  if (pair === 'gd1+gd2') {
    return isSdxl ? '1girl, 1boy' : (isCompact ? 'a woman and a man' : 'one female character and one male character');
  }
  if (pair === 'gd1+gd3') {
    return isSdxl ? '1girl, 1other, 2people' : (isCompact ? 'a woman and an androgynous companion' : 'one female character and one androgynous character');
  }
  if (pair === 'gd2+gd3') {
    return isSdxl ? '1boy, 1other, 2people' : (isCompact ? 'a man and an androgynous companion' : 'one male character and one androgynous character');
  }
  return isSdxl ? '2people' : (isCompact ? 'two characters' : 'two distinct characters');
}

function resolveTag(config, catKey, id, dialect, isCompact) {
  if (!id) return '';
  const raw = findRawTagFromConfig(config, catKey, id, dialect);
  if (!raw) return '';
  if (!isCompact) return raw;
  if (dialect !== 'sdxl_nai' && COMPACT_TAG_OVERRIDES[id]) {
    return COMPACT_TAG_OVERRIDES[id];
  }
  return compactTagPhrase(raw, catKey, dialect);
}

function genderNounForDuo(genderId, isSdxl) {
  if (genderId === 'gd1') return isSdxl ? 'girl' : 'woman';
  if (genderId === 'gd2') return isSdxl ? 'boy' : 'man';
  if (genderId === 'gd3') return isSdxl ? 'androgynous character' : 'androgynous person';
  return 'character';
}

export function buildDuoCharacterPhraseCore(charData, config, { dialect = 'gemini_flux', isCompact = true, poseNote = '' } = {}) {
  const d = charData || {};
  const isSdxl = dialect === 'sdxl_nai';
  const t = (catKey, id) => resolveTag(config, catKey, id, dialect, isCompact);
  const parts = [];

  const noun = genderNounForDuo(d.gender, isSdxl);
  parts.push(isSdxl ? noun : `a ${noun}`);

  if (d.hairColor) parts.push(t('hairColor', d.hairColor));
  if (d.hairLength) parts.push(t('hairLength', d.hairLength));
  if (!isCompact && d.hairBangs) parts.push(t('hairBangs', d.hairBangs));
  (d.hairArrange || []).slice(0, isCompact ? 1 : 2).forEach(id => {
    const v = t('hairArrange', id);
    if (v) parts.push(v);
  });
  (d.eyeColor || []).slice(0, isCompact ? 1 : 2).forEach(id => {
    const v = t('eyeColor', id);
    if (v) parts.push(v);
  });
  if (!isCompact) {
    if (d.ageGroup) parts.push(t('ageGroup', d.ageGroup));
    if (d.bodyType) parts.push(t('bodyType', d.bodyType));
    (d.eyes || []).slice(0, 1).forEach(id => { const v = t('eyes', id); if (v) parts.push(v); });
  }
  (d.charTraits || []).slice(0, isCompact ? 1 : 2).forEach(id => {
    const v = t('charTraits', id);
    if (v) parts.push(v);
  });
  if (d.charExtra && d.charExtra.trim()) parts.push(d.charExtra.trim());

  if (d.expression) parts.push(t('expression', d.expression));

  // Outfit with color grammar
  const oColor = d.outfitColor ? t('outfitColor', d.outfitColor) : '';
  const oMain = d.outfit ? t('outfit', d.outfit) : '';
  if (oColor && oMain) {
    const stripped = oMain.replace(/^wearing\s+/i, '');
    parts.push(isSdxl ? `${oColor} ${stripped}` : `wearing ${oColor} ${stripped}`);
  } else if (oMain) {
    parts.push(isSdxl ? oMain.replace(/^wearing\s+/i, '') : oMain);
  } else if (oColor) {
    parts.push(`${oColor} ${isSdxl ? 'clothes' : 'attire'}`);
  }
  if (!isCompact) {
    (d.outfitParts || []).slice(0, 2).forEach(id => { const v = t('outfitParts', id); if (v) parts.push(v); });
    (d.outfitBottom || []).slice(0, 1).forEach(id => { const v = t('outfitBottom', id); if (v) parts.push(v); });
  }

  if (poseNote && poseNote.trim()) parts.push(poseNote.trim());
  return parts.filter(Boolean).join(', ');
}

export function buildDuoCharacterSummaryCore(charData, config) {
  const d = charData || {};
  const lbl = (catKey, id) => {
    const raw = findLabelFromConfig(config, catKey, id) || '';
    return raw.replace(/（.*?）/g, '').trim();
  };
  const items = [];
  const g = lbl('gender', d.gender);
  if (g) items.push(g);
  const hair = [lbl('hairColor', d.hairColor), lbl('hairLength', d.hairLength)].filter(Boolean).join('');
  if (hair) items.push(hair);
  const eyes = (d.eyeColor || []).map(id => lbl('eyeColor', id)).filter(Boolean);
  if (eyes.length) items.push(`${eyes[0]}瞳`);
  const outfit = [lbl('outfitColor', d.outfitColor), lbl('outfit', d.outfit)].filter(Boolean).join('');
  if (outfit) items.push(outfit);
  return items.length > 0 ? items.join('・') : '未設定';
}

export function buildDuoNaiV4PartsCore(state, config, baseBlocks = [], effectiveNegative = '') {
  const duo = normalizeDuoState(state && state.duo);
  const layout = getDuoLayout(duo.layout);
  const charA = resolveDuoCharacter(state, 'A');
  const charB = resolveDuoCharacter(state, 'B');

  const baseRoles = new Set(['prefix', 'style', 'composition', 'subject', 'scene', 'suffix']);
  const basePrompt = (Array.isArray(baseBlocks) ? baseBlocks : [])
    .filter(b => b && baseRoles.has(b.role) && b.text)
    .map(b => b.text.trim())
    .join(', ');

  const char1Prompt = buildDuoCharacterPhraseCore(charA.data, config, {
    dialect: 'sdxl_nai',
    isCompact: state?.promptDensity !== 'detailed',
    poseNote: charA.poseNote
  });
  const char2Prompt = buildDuoCharacterPhraseCore(charB.data, config, {
    dialect: 'sdxl_nai',
    isCompact: state?.promptDensity !== 'detailed',
    poseNote: charB.poseNote
  });

  return {
    basePrompt,
    char1Prompt,
    char2Prompt,
    char1Pos: layout.naiPosA,
    char2Pos: layout.naiPosB,
    negativePrompt: stripSoloNegativeTokens(effectiveNegative)
  };
}

export function buildDuoChatInstructionCore(state, config, fullPrompt, { refImages = false, effectiveNegative = '' } = {}) {
  const duo = normalizeDuoState(state && state.duo);
  const layout = getDuoLayout(duo.layout);
  const interaction = getDuoInteraction(duo.interaction);
  const charA = resolveDuoCharacter(state, 'A');
  const charB = resolveDuoCharacter(state, 'B');
  const sumA = buildDuoCharacterSummaryCore(charA.data, config);
  const sumB = buildDuoCharacterSummaryCore(charB.data, config);

  const lines = [];
  if (refImages) {
    lines.push('【2人シーン生成（設定画2枚を参照・混ざり防止）】');
    lines.push('添付1枚目を「キャラA（左）」、添付2枚目を「キャラB（右）」として厳密に参照し、2人の顔・髪色・髪型・瞳の色・衣装が入れ替わったり混ざったりしないよう描き分けて1枚に描いてください。');
    lines.push(`- 添付1枚目 = キャラA（${layout.anchorA}）: ${sumA}`);
    lines.push(`- 添付2枚目 = キャラB（${layout.anchorB}）: ${sumB}`);
    lines.push(`- 配置・関係: ${layout.label}${interaction ? ` / ${interaction.label}` : ''}`);
    lines.push('Keep each character identity, hair color, eye color, and outfit strictly distinct and true to their own reference sheet.');
  } else {
    lines.push('【2人シーン生成（新規イラスト）】');
    lines.push(`以下のプロンプトで2人のキャラクターを描き分け、配置と関係性を反映した1枚絵を生成してください。`);
    lines.push(`- キャラA（左）: ${sumA}`);
    lines.push(`- キャラB（右）: ${sumB}`);
    lines.push(`- 配置・関係: ${layout.label}${interaction ? ` / ${interaction.label}` : ''}`);
  }

  lines.push('');
  lines.push('プロンプト:');
  lines.push(String(fullPrompt || '').trim());

  const neg = stripSoloNegativeTokens(effectiveNegative);
  if (neg && state?.modelDialect === 'sdxl_nai' && state?.includeNegative) {
    lines.push('');
    lines.push('避ける要素（ネガティブ指示）:');
    lines.push(neg);
  }
  return lines.join('\n');
}
