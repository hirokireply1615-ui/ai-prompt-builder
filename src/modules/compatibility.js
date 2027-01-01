// Compatibility conflict rules & standard recommendation maps

export const HAND_BUSY_POSES_GENERAL = [
  'ps1', 'ps2', 'ps3', 'ps4', 'ps8', 'ps13', 'ps15', 'ps19',
  'ps30', 'ps33', 'ps35', 'ps36', 'ps37', 'ps42', 'ps44', 'ps48',
  'ps49', 'ps50', 'ps52', 'ps55', 'ps56', 'ps57', 'ps58', 'ps59'
];

export const HANDS_FREE_PROPS = ['hi10', 'hi11', 'hi31', 'hi32', 'hi33', 'hi34'];

export const COMPATIBILITY_CONFLICTS = [
  {
    when: (s) => (s.pose || []).some(id => HAND_BUSY_POSES_GENERAL.includes(id)),
    targetCat: 'heldItem',
    targetIds: ['hi1', 'hi2', 'hi3', 'hi4', 'hi5', 'hi6', 'hi7', 'hi8', 'hi9', 'hi12', 'hi13', 'hi14', 'hi15', 'hi16', 'hi17', 'hi18', 'hi19', 'hi20', 'hi21', 'hi22', 'hi23', 'hi24', 'hi25', 'hi26', 'hi27', 'hi28', 'hi29', 'hi30'],
    reason: '両手や片手を使うポーズに別の持ち物を重ねると、腕が3本になる破綻（例：楽器を弾きながら剣を持つ等）が起きやすいです'
  },
  {
    when: (s) => (s.composition || []).some(id => id === 'cp4' || id === 'cp11'),
    targetCat: 'pose',
    targetIds: ['ps33', 'ps20', 'ps44', 'ps37', 'ps42', 'ps47', 'ps10'],
    reason: '顔アップ／超接写では全身・足元の体勢が写らず構図と競合します（膝上・全身がおすすめ）'
  },
  {
    when: (s) => (s.pose || []).some(id => ['ps33', 'ps20', 'ps44', 'ps37', 'ps42', 'ps47', 'ps10'].includes(id)),
    targetCat: 'composition',
    targetIds: ['cp4', 'cp11'],
    reason: '顔アップ／超接写では全身・足元の体勢が写らず構図と競合します（膝上・全身がおすすめ）'
  },
  {
    when: (s) => (s.composition || []).some(id => id === 'cp1' || id === 'cp12'),
    targetCat: 'eyePupil',
    targetIds: ['ep1', 'ep2', 'ep3', 'ep4', 'ep5', 'ep6'],
    reason: '全身／広大情景の引き構図では、瞳の細部指定（Detail Cramming）がプロポーション崩れの原因になりやすいです'
  },
  {
    when: (s) => (s.composition || []).some(id => id === 'cp1' || id === 'cp12'),
    targetCat: 'eyelashShape',
    targetIds: ['els1', 'els2', 'els3', 'els4'],
    reason: '全身／広大情景の引き構図では、まつ毛の細部指定が顔の破綻を招きやすいです'
  },
  {
    when: (s) => s.aspectRatio === 'ar_portrait',
    targetCat: 'composition',
    targetIds: ['cp12'],
    reason: '縦長のアスペクト比に「広大情景＋小キャラ」を合わせると上下に切れやすくなります'
  },
  {
    when: (s) => s.aspectRatio === 'ar_portrait',
    targetCat: 'negativeSpace',
    targetIds: ['wide_env'],
    reason: '縦長のアスペクト比に「広大な風景＋小キャラ」は比率が食い違いやすいです'
  },
  {
    when: (s) => s.style === 'st1' || s.shadingBoundary === 'sb1',
    targetCat: 'shadingBoundary',
    targetIds: ['sb2', 'sb6'],
    reason: '「くっきり2値影」と「柔らかグラデ／水彩エッジ」は陰影境界が食い合います'
  },
  {
    when: (s) => s.style === 'st1' || s.shadingBoundary === 'sb1',
    targetCat: 'style',
    targetIds: ['st5', 'st9'],
    reason: '「くっきり2値影」と水彩・鉛筆スケッチは塗りの質感が食い合います'
  },
  {
    when: (s) => s.shadingBoundary === 'sb2' || s.style === 'st5' || s.style === 'st9',
    targetCat: 'shadingBoundary',
    targetIds: ['sb1'],
    reason: '「柔らかグラデ／水彩」と「くっきり2値影」は境界表現が食い合います'
  },
  {
    when: (s) => s.linework === 'lw1' || s.style === 'st8',
    targetCat: 'linework',
    targetIds: ['lw2', 'lw3', 'lw7', 'lw8'],
    reason: '「主線なし」と「木炭／Gペン／太線／毛筆の主線」は輪郭方針が競合します'
  },
  {
    when: (s) => ['lw2', 'lw3', 'lw7', 'lw8'].includes(s.linework),
    targetCat: 'linework',
    targetIds: ['lw1'],
    reason: '「木炭／Gペン／太線／毛筆の主線」と「主線なし」は輪郭方針が競合します'
  },
  {
    when: (s) => s.style === 'st7' || s.deliverable === 'dv4',
    targetCat: 'linework',
    targetIds: ['lw4', 'lw5'],
    reason: '「モノクロ漫画」と「色トレス線」は色設計が食い合います（Gペン主線推奨）'
  },
  {
    when: (s) => s.proportion === 'pr3',
    targetCat: 'bodyType',
    targetIds: ['bt4', 'bt12'],
    reason: '「ちびキャラSD(2.5〜3頭身)」と長身・モデル体型は比率が崩れやすくなります'
  },
  {
    when: (s) => ['bt4', 'bt12'].includes(s.bodyType),
    targetCat: 'proportion',
    targetIds: ['pr3'],
    reason: '長身・モデル体型の体格指定と「ちびキャラSD」は頭身比率が食い合います'
  },
  {
    when: (s) => s.proportion === 'pr3',
    targetCat: 'ageGroup',
    targetIds: ['ag5', 'ag6'],
    reason: '「ちびキャラSD」と中年・高齢指定を組み合わせるとデフォルメ度が揺らぎやすくなります'
  },
  {
    when: (s) => s.ageGroup === 'ag1',
    targetCat: 'facialHair',
    targetIds: ['fh1', 'fh2', 'fh3', 'fh4', 'fh5', 'fh6', 'fh7'],
    reason: '「幼児・子ども」とヒゲ指定は年齢イメージが食い合います'
  },
  {
    when: (s) => Boolean(s.facialHair),
    targetCat: 'ageGroup',
    targetIds: ['ag1'],
    reason: 'ヒゲ指定と「幼児・子ども」は年齢イメージが食い合います'
  },
  {
    when: (s) => s.gaze === 'gz1',
    targetCat: 'pose',
    targetIds: ['ps31', 'ps14', 'ps15'],
    reason: '「カメラを見る（正面固定）」と外を向く／没頭ポーズは視線が食い合います'
  },
  {
    when: (s) => (s.pose || []).some(id => ['ps31', 'ps14', 'ps15'].includes(id)),
    targetCat: 'gaze',
    targetIds: ['gz1'],
    reason: '外を向く／没頭ポーズと「カメラを見る（正面固定）」は視線が食い合います'
  },
  {
    when: (s) => (s.composition || []).includes('cp16'),
    targetCat: 'gaze',
    targetIds: ['gz1'],
    reason: '「横顔（サイドプロファイル）」と「カメラを見る（正面固定）」は顔の向きが食い合います'
  },
  {
    when: (s) => (s.composition || []).includes('cp11'),
    targetCat: 'lens',
    targetIds: ['ln4'],
    reason: '「超接写」と「全身両足まで収める」は距離指定が矛盾します'
  },
  {
    when: (s) => s.lens === 'ln4',
    targetCat: 'composition',
    targetIds: ['cp11'],
    reason: '「全身両足まで収める」と「超接写」は距離指定が矛盾します'
  },
  {
    when: (s) => (s.composition || []).includes('cp12'),
    targetCat: 'lens',
    targetIds: ['ln3'],
    reason: '「広大情景＋小キャラ」と「85mm中望遠ボケ」は遠近の意図が食い合います'
  },
  {
    when: (s) => s.style === 'st8',
    targetCat: 'texture',
    targetIds: ['tx1', 'tx2', 'tx7'],
    reason: '「主線なし・絵本フラット」にリアルな肌毛穴・泥汚れ・金属微細傷を加えると質感が混濁します'
  },
  {
    when: (s) => s.style === 'st12' || s.style === 'st16',
    targetCat: 'lighting',
    targetIds: ['lt5'],
    reason: '高コントラストのダーク・黒ベタ画風と「明るい自然光」は明暗方針が食い合います'
  }
];

export const STANDARD_STYLE_MAP = {
  st1: { linework: 'lw4', shadingBoundary: 'sb1', proportion: 'pr1', finishing: [] },
  st2: { linework: 'lw4', shadingBoundary: 'sb2', proportion: 'pr1', finishing: [] },
  st3: { linework: 'lw3', shadingBoundary: 'sb3', proportion: 'pr2', finishing: [] },
  st4: { linework: 'lw2', shadingBoundary: 'sb3', proportion: 'pr2', finishing: ['fn1'] },
  st5: { linework: 'lw2', shadingBoundary: 'sb2', proportion: 'pr1', finishing: ['fn1'] },
  st6: { linework: 'lw4', shadingBoundary: 'sb1', proportion: 'pr1', finishing: ['fn2'] },
  st7: { linework: 'lw3', shadingBoundary: 'sb4', proportion: 'pr1', finishing: [] },
  st8: { linework: 'lw1', shadingBoundary: 'sb1', proportion: 'pr6', finishing: ['fn3'] },
  st9: { linework: 'lw2', shadingBoundary: 'sb2', proportion: 'pr1', finishing: ['fn1'] },
  st10: { linework: 'lw3', shadingBoundary: 'sb4', proportion: 'pr2', finishing: ['fn3'] },
  st11: { linework: 'lw4', shadingBoundary: 'sb1', proportion: 'pr1', finishing: [] },
  st12: { linework: 'lw3', shadingBoundary: 'sb4', proportion: 'pr2', finishing: [] },
  st13: { linework: 'lw3', shadingBoundary: 'sb3', proportion: 'pr2', finishing: [] },
  st14: { linework: 'lw4', shadingBoundary: 'sb2', proportion: 'pr2', finishing: [] },
  st15: { linework: 'lw3', shadingBoundary: 'sb1', proportion: 'pr2', finishing: [] },
  st16: { linework: 'lw3', shadingBoundary: 'sb4', proportion: 'pr2', finishing: [] },
  st17: { linework: 'lw3', shadingBoundary: 'sb4', proportion: 'pr4', finishing: [] },
  st18: { linework: 'lw2', shadingBoundary: 'sb2', proportion: 'pr1', finishing: ['fn1'] },
  st19: { linework: 'lw4', shadingBoundary: 'sb2', proportion: 'pr2', finishing: [] },
  st20: { linework: '', shadingBoundary: 'sb1', proportion: 'pr6', finishing: [] },
  st21: { linework: '', shadingBoundary: 'sb1', proportion: 'pr1', finishing: [] }
};

export const STANDARD_BG_GENRE_MAP = {
  fantasy: { lighting: ['lt3', 'lt1'], foreground: 'fg1' },
  sf: { lighting: ['lt4'], foreground: 'fg2' },
  japanese: { lighting: ['lt2', 'lt8'], foreground: 'fg3' },
  modern: { lighting: ['lt6', 'lt8'], foreground: 'fg4' },
  romantic: { lighting: ['lt1', 'lt2'], foreground: 'fg2' },
  nature: { lighting: ['lt10', 'lt3'], foreground: 'fg1' },
  battle: { lighting: ['lt1', 'lt7'], foreground: 'fg3' },
  space: { lighting: ['lt1'], foreground: 'fg2' }
};

export function getConflictReasonForState(state, catKey, itemId) {
  for (const rule of COMPATIBILITY_CONFLICTS) {
    if (rule.targetCat === catKey && rule.targetIds.includes(itemId) && rule.when(state)) {
      return rule.reason;
    }
  }
  return '';
}

export function getActiveConflictsForState(state) {
  const found = [];
  const seen = new Set();
  COMPATIBILITY_CONFLICTS.forEach(rule => {
    if (!rule.when(state)) return;
    const val = state[rule.targetCat];
    const selectedIds = Array.isArray(val) ? val : (val ? [val] : []);
    selectedIds.forEach(id => {
      if (rule.targetIds.includes(id)) {
        const key = `${rule.targetCat}:${id}`;
        if (!seen.has(key)) {
          seen.add(key);
          found.push({ catKey: rule.targetCat, itemId: id, reason: rule.reason });
        }
      }
    });
  });
  return found;
}
