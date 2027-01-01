// Pure guide companion logic & concise explanations (zero DOM dependencies)
import { getViewerDistanceMode } from './viewerDistance.js';

export const GUIDE_MOOD_LABELS = {
  neutral: '待機中',
  smug: '名案あり',
  wink: 'いいね！',
  excited: 'わくわく！',
  curious: 'どうする？',
  angry: '要注意',
  shy: 'てれるな…',
  shocked: 'おっと！',
  worried: '確認して',
  happy: 'ばっちり！'
};

export const GUIDE_TIPS = [
  { mood: 'curious', text: 'レンズ・余白・線や塗りなど中級設定を選ぶと、ここで1行解説するよ！' },
  { mood: 'smug', text: '色選びに迷ったら、上の「60/30/10配色バー」を見てみてね。' },
  { mood: 'curious', text: '髪色や瞳だけ🔒ロックしてガチャを回すと、キャラの軸を保ったまま遊べるよ！' },
  { mood: 'wink', text: '大切な要素はプロンプト欄の「強調度切替」で強め(1.2)にできるよ。' },
  { mood: 'happy', text: '作った設定は「作成記録」から髪・顔だけ／衣装だけ呼び出せるよ。' },
  { mood: 'shy', text: 'そんなに何度もタップされると…ちょっと照れるかも。' },
  { mood: 'neutral', text: '邪魔なときは右の「×」でたたんで、上のミニアイコンからいつでも戻せるよ！' }
];

export const INTERMEDIATE_CATEGORY_META = {
  deliverable: {
    label: '媒体解説',
    mood: 'smug',
    fallback: '成果物や媒体の形式を冒頭で宣言し、構図と完成度の方向を揃えます。'
  },
  proportion: {
    label: '頭身解説',
    mood: 'curious',
    fallback: '頭と体の比率バランスを指定し、デフォルメ度や年齢感を整えます。'
  },
  shadingBoundary: {
    label: '塗り解説',
    mood: 'smug',
    fallback: '影の境界の硬さや階調数を決め、アニメ調・厚塗り調の印象を分けます。'
  },
  linework: {
    label: '線の解説',
    mood: 'smug',
    fallback: '主線の太さや色トレスの有無を指定し、絵柄の土台となる輪郭を作ります。'
  },
  finishing: {
    label: '仕上げ解説',
    mood: 'wink',
    fallback: '紙目やフィルム粒子などの仕上げを加え、デジタル感を和らげます。'
  },
  texture: {
    label: '質感解説',
    mood: 'smug',
    fallback: '微細な傷・シワ・織り目など自然な不完全さを足して脱AI感を高めます。'
  },
  style: {
    label: '画風解説',
    mood: 'wink',
    fallback: '全体の塗り方とタッチの基準を決めます。迷ったら標準系から試せます。'
  },
  lighting: {
    label: '照明解説',
    mood: 'wink',
    fallback: '光の向きと色温度で空気感を作ります。白背景OFFでさらに映えます。'
  },
  lens: {
    label: 'レンズ解説',
    mood: 'curious',
    fallback: '焦点距離や撮影距離で遠近感と背景ボケの強さをコントロールします。'
  },
  aspectRatio: {
    label: '比率解説',
    mood: 'curious',
    fallback: '画像の縦横比です。SNS・立ち絵・背景映えなど用途に合わせて選べます。'
  },
  negativeSpace: {
    label: '余白解説',
    mood: 'smug',
    fallback: '画面にあえて静かな余白を作り、視線誘導と抜け感を整えます。'
  },
  sheetMode: {
    label: 'シート解説',
    mood: 'wink',
    fallback: '立ち絵や三面図・表情集など、キャラ資料としての並び方を指定します。'
  },
  composition: {
    label: '構図解説',
    mood: 'curious',
    fallback: '切り取る範囲やカメラ角度を決め、印象や迫力を大きく変えます。'
  },
  hairColorPattern: {
    label: '髪色詳細',
    mood: 'wink',
    fallback: 'インナーカラーやグラデなど、単色に変化を足して個性を出します。'
  },
  hairSheen: {
    label: '髪ツヤ解説',
    mood: 'wink',
    fallback: '髪の光沢や透け感を変え、画風に合った質感に馴染ませます。'
  },
  outfitColorPattern: {
    label: '服配色解説',
    mood: 'smug',
    fallback: '衣装内の色の配分ルールを決め、ごちゃつかずに統一感を出します。'
  },
  outfitMaterial: {
    label: '素材解説',
    mood: 'smug',
    fallback: '布・革・金属の質感や着崩しを足し、衣装の説得力と情報量を上げます。'
  },
  colorPalette: {
    label: '配色解説',
    mood: 'happy',
    fallback: '全体の主色・副色・差し色をまとめて指定し、色調和を整えます。'
  },
  skinTexture: {
    label: '肌質感解説',
    mood: 'curious',
    fallback: '肌のマット感やツヤを調整し、キャラの年齢感や画風に合わせます。'
  },
  skinBlush: {
    label: '血色解説',
    mood: 'wink',
    fallback: '頬や鼻先の赤み・日焼け跡で、温度感や生き生きした表情を添えます。'
  },
  gaze: {
    label: '視線解説',
    mood: 'curious',
    fallback: '視線の向きを変えると、記念写真風から自然な物語カットへ変化します。'
  },
  motionCue: {
    label: '動き解説',
    mood: 'excited',
    fallback: '風や残像など動きの気配を足し、静止画に躍動感と時間の流れを出します。'
  },
  foreground: {
    label: '前ボケ解説',
    mood: 'smug',
    fallback: 'カメラ手前にボケた要素を挟み、映画的な奥行きと臨場感を演出します。'
  }
};

export const FEATURE_TOGGLE_GUIDES = {
  subtractionMode: {
    on: {
      mood: 'smug',
      label: '引き算設計',
      text: '引き算モードON：盛りすぎた装飾・質感タグを整理して主役が際立つ出力にします。'
    },
    off: {
      mood: 'neutral',
      label: '引き算設計',
      text: '引き算モードOFF：選んだすべてのディテールをそのままプロンプトへ反映します。'
    }
  },
  candidGaze: {
    on: {
      mood: 'wink',
      label: '自然な視線',
      text: 'カメラ目線を外すON：視線やポーズの自然さを優先し、スナップ写真風にします。'
    },
    off: {
      mood: 'neutral',
      label: '自然な視線',
      text: 'カメラ目線を外すOFF：指定した視線（正面など）をそのまま反映します。'
    }
  },
  autoEnrich: {
    on: {
      mood: 'happy',
      label: '自動リッチ化',
      text: '自動リッチ化ON：選んだ要素同士を自然につなぎ、手や光の描写を自動で補います。'
    },
    off: {
      mood: 'curious',
      label: '自動リッチ化',
      text: '自動リッチ化OFF：余計な自動補完を止め、選んだタグだけをシンプルに出力します。'
    }
  },
  emitAspectRatio: {
    on: {
      mood: 'curious',
      label: '比率出力',
      text: 'アスペクト比自動出力ON：選んだ比率を末尾に付けます（Midjourneyでは --ar）。'
    },
    off: {
      mood: 'neutral',
      label: '比率出力',
      text: 'アスペクト比自動出力OFF：比率はAI側で手動設定したいときに便利です。'
    }
  },
  baseQuality: {
    on: {
      mood: 'wink',
      label: '基本品質',
      text: '基本品質タグON（SDXL / NovelAI時のみ反映）：線・塗り・構図の安定を助ける最小限の品質語を先頭に添えます。'
    },
    off: {
      mood: 'neutral',
      label: '基本品質',
      text: '基本品質タグOFF：品質語を省き、画風やLoRAの純粋な効きを確認したいときに。'
    }
  },
  includeNegative: {
    on: {
      mood: 'smug',
      label: '除外設定',
      text: 'ネガティブON：手崩れやAI臭など出したくない要素を除外指示として同梱します。'
    },
    off: {
      mood: 'neutral',
      label: '除外設定',
      text: 'ネガティブOFF：除外欄は付けず、ポジティブ指示のみでスッキリ出力します。'
    }
  },
  hexMain: {
    on: {
      mood: 'happy',
      label: 'HEX指定',
      text: 'メインHEX結合ON：指定したカラーコードを主色対象に直結させ、色ブレを抑えます。'
    },
    off: {
      mood: 'neutral',
      label: 'HEX指定',
      text: 'メインHEX結合OFF：衣装やパレットなど選択チップの色指定に戻します。'
    }
  },
  hexAccent: {
    on: {
      mood: 'happy',
      label: 'HEX指定',
      text: 'アクセントHEX結合ON：差し色・逆光色などを正確なHEXコードで指定します。'
    },
    off: {
      mood: 'neutral',
      label: 'HEX指定',
      text: 'アクセントHEX結合OFF：差し色は選択中の瞳・パレットなどから決まります。'
    }
  },
  whiteBg: {
    on: {
      mood: 'neutral',
      label: '白背景固定',
      text: '白背景固定ON：キャラの切り抜きや立ち絵確認がしやすい無地背景で出力します。'
    },
    off: {
      mood: 'wink',
      label: '白背景固定',
      text: '白背景固定OFF：背景・ライティング・季節フィルターの空気がしっかり反映されます。'
    }
  },
  syncExtractWithStep: {
    on: {
      mood: 'wink',
      label: '抽出連動',
      text: '抽出範囲をステップに連動ON：Step切替に合わせて出力対象も自動で切り替わります。'
    },
    off: {
      mood: 'neutral',
      label: '抽出連動',
      text: '抽出範囲をステップに連動OFF：Stepを移動しても手動の抽出範囲を維持します。'
    }
  },
  emitNsfwTag: {
    on: {
      mood: 'worried',
      label: 'NSFW出力',
      text: 'NSFWタグ出力ON：成人年齢かつ拡張モード時のみ先頭に「nsfw」タグを付与します。'
    },
    off: {
      mood: 'neutral',
      label: 'NSFW出力',
      text: 'NSFWタグ出力OFF：大人向け衣装や雰囲気を選んでも「nsfw」タグは出力しません。'
    }
  }
};

export const DIALECT_GUIDES = {
  gemini_flux: {
    mood: 'wink',
    label: 'AI最適化',
    text: 'Google Gemini / FLUX形式：自然な英文と「Avoid:」の除外表現で読みやすく整理します。'
  },
  sdxl_nai: {
    mood: 'smug',
    label: 'AI最適化',
    text: 'NovelAI / SDXL形式：カンマ区切りタグと重み構文 (tag:1.2) を使って精密に制御します。'
  },
  midjourney: {
    mood: 'excited',
    label: 'AI最適化',
    text: 'Midjourney形式：末尾に --ar / --no を付けた構文で、少ない語数でも狙いを伝えます。'
  },
  gpt_image: {
    mood: 'happy',
    label: 'AI最適化',
    text: 'ChatGPT (GPT Image)形式：情景文と「Constraints:」の制約枠を分けて誤解を防ぎます。'
  }
};

export const DENSITY_GUIDES = {
  compact: {
    mood: 'wink',
    label: '語数モード',
    text: '簡潔モード：各要素の要点を1〜2句に絞り、AIに伝わりやすい80語前後を目指します。'
  },
  detailed: {
    mood: 'smug',
    label: '語数モード',
    text: '詳細モード：全修飾句と補助描写をそのまま出力します。細部を作り込みたいときに。'
  }
};

export const UI_MODE_GUIDES = {
  simple: {
    mood: 'happy',
    label: 'UIモード',
    text: 'かんたん表示：まずは必須のブロックだけを表示してスッキリ作れます。'
  },
  pro: {
    mood: 'smug',
    label: 'UIモード',
    text: 'こだわり表示：線・塗り3層や質感・HEX・詳細アコーディオンをすべて表示します。'
  }
};

export function formatConciseGuideText(rawText, maxLen = 68) {
  const cleaned = String(rawText || '')
    .replace(/\s*\[SVG[^\]]*\]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  if (!cleaned) return '';
  if (cleaned.length <= maxLen) return cleaned;
  const periodIdx = cleaned.indexOf('。');
  if (periodIdx >= 14 && periodIdx < maxLen) {
    return cleaned.slice(0, periodIdx + 1);
  }
  return `${cleaned.slice(0, Math.max(1, maxLen - 1))}…`;
}

export function buildSelectionGuideMessage(catKey, item, options = {}) {
  const { isAdded = true, conflictReason = '' } = options;
  if (!item || !isAdded) return null;

  const itemLabel = String(item.label || '').trim();
  if (conflictReason) {
    return {
      mood: 'worried',
      label: '相性注意',
      text: formatConciseGuideText(`「${itemLabel}」は今の設定と相性注意：${conflictReason}`, 74)
    };
  }

  const meta = INTERMEDIATE_CATEGORY_META[catKey];
  if (!meta) return null;

  const rawDesc = (item.desc && String(item.desc).trim()) || meta.fallback;
  const body = formatConciseGuideText(rawDesc, 58);
  return {
    mood: meta.mood,
    label: meta.label,
    text: `「${itemLabel}」：${body}`
  };
}

export function buildToggleGuideMessage(toggleKey, enabled) {
  const entry = FEATURE_TOGGLE_GUIDES[toggleKey];
  if (!entry) return null;
  const picked = enabled ? entry.on : entry.off;
  return { mood: picked.mood, label: picked.label, text: picked.text };
}

export function buildDialectGuideMessage(dialect) {
  const picked = DIALECT_GUIDES[dialect];
  if (!picked) return null;
  return { mood: picked.mood, label: picked.label, text: picked.text };
}

export function buildDensityGuideMessage(density) {
  const picked = DENSITY_GUIDES[density];
  if (!picked) return null;
  return { mood: picked.mood, label: picked.label, text: picked.text };
}

export function buildUiModeGuideMessage(uiMode) {
  const picked = UI_MODE_GUIDES[uiMode];
  if (!picked) return null;
  return { mood: picked.mood, label: picked.label, text: picked.text };
}

export function buildActingComboGuideMessage(combo) {
  if (!combo || !combo.label) return null;
  const mood = GUIDE_MOOD_LABELS[combo.mood] ? combo.mood : 'excited';
  const desc = combo.desc ? `：${combo.desc}` : 'を適用しました。';
  return {
    mood,
    label: '演技コンボ',
    text: formatConciseGuideText(`「${combo.label}」を仮セット${desc}`, 72)
  };
}

export function buildViewerDistanceGuideMessage(modeId) {
  if (!modeId) {
    return {
      mood: 'neutral',
      label: '距離感モード',
      text: '距離感モードを解除しました。現在の視線・構図設定はそのまま維持しています。'
    };
  }
  const mode = getViewerDistanceMode(modeId);
  if (!mode) return null;
  const mood = GUIDE_MOOD_LABELS[mode.mood] ? mode.mood : 'curious';
  return {
    mood,
    label: '距離感モード',
    text: formatConciseGuideText(`${mode.label}：${mode.desc}`, 74)
  };
}

export function buildDuoModeGuideMessage(enabled) {
  if (enabled) {
    return {
      mood: 'excited',
      label: '2人シーン',
      text: '2人シーンモードON！左右スロットにキャラA/Bをセットすると、混ざり防止アンカー付きで描き分けられるよ。'
    };
  }
  return {
    mood: 'neutral',
    label: '1人モード',
    text: '1人制作モードに戻したよ。2人スロットの選択内容は保持されているから、いつでもまた切り替えられるよ。'
  };
}

export function buildDuoInteractionGuideMessage(interaction) {
  if (!interaction || !interaction.label) return null;
  const mood = GUIDE_MOOD_LABELS[interaction.mood] ? interaction.mood : 'happy';
  return {
    mood,
    label: '2人関係',
    text: formatConciseGuideText(`「${interaction.label}」：${interaction.desc || ''}`, 72)
  };
}
