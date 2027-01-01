// Character Spec Card PNG exporter (pure HTML5 Canvas rendering)
import { APP_VERSION } from '../data/defaultConfig.js';
import { diagnoseHarmony } from './colorHarmony.js';
import {
  normalizeDuoState,
  getDuoLayout,
  getDuoInteraction,
  resolveDuoCharacter
} from './duoScene.js';

export function drawRoundRect(ctx, x, y, w, h, r) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

export function wrapTextLines(ctx, text, maxWidth, byChar = false) {
  if (!text) return [];
  const paragraphs = String(text).split('\n');
  const lines = [];
  paragraphs.forEach(p => {
    const src = p.trim();
    if (!src) return;
    if (byChar) {
      let cur = '';
      for (const ch of src) {
        const test = cur + ch;
        if (ctx.measureText(test).width > maxWidth && cur) {
          lines.push(cur);
          cur = ch;
        } else {
          cur = test;
        }
      }
      if (cur) lines.push(cur);
    } else {
      const words = src.split(/\s+/);
      let cur = '';
      words.forEach(w => {
        const test = cur ? `${cur} ${w}` : w;
        if (ctx.measureText(test).width > maxWidth && cur) {
          lines.push(cur);
          cur = w;
        } else {
          cur = test;
        }
      });
      if (cur) lines.push(cur);
    }
  });
  return lines;
}

export function generateSpecCardCanvas({
  appState,
  title = 'オリジナルキャラクター',
  recipe = '',
  promptText = '(プロンプト未生成)',
  palette,
  atmosphereLabel = '—',
  findLabel,
  appVersion = APP_VERSION
}) {
  const W = 1080;
  const PAD = 56;
  const INNER = W - PAD * 2;
  const fontSans = '"Inter", "Noto Sans JP", "Hiragino Sans", "Yu Gothic", sans-serif';
  const fontMono = 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace';

  const diag = diagnoseHarmony(palette.mainHex, palette.subHex, palette.accHex);
  const serviceMap = {
    gemini_flux: 'Google Gemini（FLUX / Ideogram対応）',
    sdxl_nai: 'NovelAI / Stable Diffusion（SDXL）',
    midjourney: 'Midjourney / にじジャーニー',
    gpt_image: 'ChatGPT（OpenAI GPT Image）'
  };
  const serviceName = serviceMap[appState.modelDialect || 'gemini_flux'] || 'Google Gemini';
  const now = new Date();
  const dateStr = `${now.getFullYear()}/${String(now.getMonth() + 1).padStart(2, '0')}/${String(now.getDate()).padStart(2, '0')}`;

  const lbls = (cat, val) => {
    const arr = Array.isArray(val) ? val : (val ? [val] : []);
    return arr.map(id => findLabel(cat, id)).filter(Boolean).join('・') || '—';
  };

  const summaryFromFind = (charData) => {
    const lbl = (cat, id) => (findLabel(cat, id) || '').replace(/（.*?）/g, '').trim();
    const items = [];
    const g = lbl('gender', charData?.gender);
    if (g) items.push(g);
    const hair = [lbl('hairColor', charData?.hairColor), lbl('hairLength', charData?.hairLength)].filter(Boolean).join('');
    if (hair) items.push(hair);
    const eyeId = Array.isArray(charData?.eyeColor) ? charData.eyeColor[0] : '';
    const eye = lbl('eyeColor', eyeId);
    if (eye) items.push(`${eye}瞳`);
    const outfit = [lbl('outfitColor', charData?.outfitColor), lbl('outfit', charData?.outfit)].filter(Boolean).join('');
    if (outfit) items.push(outfit);
    return items.join('・') || '未設定';
  };

  const isDuo = Boolean(appState.duo && appState.duo.enabled);
  const specs = isDuo
    ? (() => {
        const duo = normalizeDuoState(appState.duo);
        const layout = getDuoLayout(duo.layout);
        const inter = getDuoInteraction(duo.interaction);
        const charA = resolveDuoCharacter(appState, 'A');
        const charB = resolveDuoCharacter(appState, 'B');
        return [
          ['画風', lbls('style', appState.style)],
          ['シーン構成', [layout.label, inter ? inter.label : ''].filter(Boolean).join(' / ') || '—'],
          [`キャラA（${charA.name}）`, summaryFromFind(charA.data)],
          [`キャラB（${charB.name}）`, summaryFromFind(charB.data)],
          ['表情A / B', `${lbls('expression', charA.data.expression)} / ${lbls('expression', charB.data.expression)}`],
          ['構図・レンズ', [lbls('composition', appState.composition), lbls('lens', appState.lens)].filter(x => x !== '—').join(' / ') || '—'],
          ['背景・光', appState.whiteBg ? '白背景（切り抜き用）' : ([lbls('background', appState.background), lbls('lighting', appState.lighting)].filter(x => x !== '—').join(' / ') || '—')],
          ['季節・比率', [atmosphereLabel, lbls('aspectRatio', appState.aspectRatio)].filter(x => x !== '—').join(' / ') || '—']
        ];
      })()
    : [
        ['画風', lbls('style', appState.style)],
        ['性別・年齢・体格', [lbls('gender', appState.gender), lbls('ageGroup', appState.ageGroup), lbls('bodyType', appState.bodyType)].filter(x => x !== '—').join(' / ') || '—'],
        ['髪色・髪型', [lbls('hairColor', appState.hairColor), lbls('hairLength', appState.hairLength), lbls('hairBangs', appState.hairBangs)].filter(x => x !== '—').join(' / ') || '—'],
        ['瞳', [lbls('eyes', appState.eyes), lbls('eyeColor', appState.eyeColor)].filter(x => x !== '—').join(' / ') || '—'],
        ['表情・ポーズ', [lbls('expression', appState.expression), lbls('pose', appState.pose)].filter(x => x !== '—').join(' / ') || '—'],
        ['衣装・配色', [lbls('outfit', appState.outfit), lbls('outfitColor', appState.outfitColor)].filter(x => x !== '—').join(' / ') || '—'],
        ['背景・光', appState.whiteBg ? '白背景（切り抜き用）' : ([lbls('background', appState.background), lbls('lighting', appState.lighting)].filter(x => x !== '—').join(' / ') || '—')],
        ['季節・比率', [atmosphereLabel, lbls('aspectRatio', appState.aspectRatio)].filter(x => x !== '—').join(' / ') || '—']
      ];

  // Active weights summary
  const weightItems = [];
  if (appState.tagWeights) {
    Object.entries(appState.tagWeights).forEach(([k, w]) => {
      if (!w || w === 1) return;
      const [catKey, id] = k.split(':');
      const l = findLabel(catKey, id);
      if (l) weightItems.push(`${l} (${w})`);
    });
  }

  // Measure dynamic text heights on a scratch canvas
  const measureCanvas = document.createElement('canvas');
  const mctx = measureCanvas.getContext('2d');
  mctx.font = `500 22px ${fontSans}`;
  const recipeLines = wrapTextLines(mctx, recipe || '設定した要素がここにまとまります', INNER - 48, true).slice(0, 6);
  mctx.font = `500 18px ${fontMono}`;
  const promptLines = wrapTextLines(mctx, promptText, INNER - 48, false).slice(0, 26);

  const headerH = 190;
  const palH = 165;
  const recipeH = 72 + recipeLines.length * 32;
  const gridRows = Math.ceil(specs.length / 2);
  const gridH = 56 + gridRows * 84;
  const weightH = weightItems.length > 0 ? 74 : 0;
  const promptH = 76 + promptLines.length * 26;
  const footerH = 70;
  const totalH = headerH + 28 + palH + 24 + recipeH + 24 + gridH + (weightH ? 20 + weightH : 0) + 24 + promptH + footerH + 24;

  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = totalH;
  const ctx = canvas.getContext('2d');

  // Background
  ctx.fillStyle = '#f1f5f9';
  ctx.fillRect(0, 0, W, totalH);

  // Header gradient
  const grad = ctx.createLinearGradient(0, 0, W, headerH);
  grad.addColorStop(0, '#312e81');
  grad.addColorStop(0.55, '#4338ca');
  grad.addColorStop(1, '#2563eb');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, headerH);

  // Decorative subtle circles in header
  ctx.fillStyle = 'rgba(255,255,255,0.08)';
  ctx.beginPath(); ctx.arc(W - 90, 40, 120, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(W - 210, 175, 70, 0, Math.PI * 2); ctx.fill();

  ctx.fillStyle = 'rgba(224,231,255,0.95)';
  ctx.font = `700 20px ${fontSans}`;
  ctx.fillText(`CHARACTER SPEC CARD  •  ${appVersion}`, PAD, 62);

  ctx.fillStyle = '#ffffff';
  ctx.font = `700 42px ${fontSans}`;
  const titleLines = wrapTextLines(ctx, title, INNER, true);
  ctx.fillText(titleLines[0] || title, PAD, 118);

  ctx.fillStyle = 'rgba(224,231,255,0.9)';
  ctx.font = `500 20px ${fontSans}`;
  ctx.fillText(`${serviceName}  ｜  ${dateStr}`, PAD, 158);

  let y = headerH + 28;

  // Color Palette Card (60 / 30 / 10)
  ctx.fillStyle = '#ffffff';
  drawRoundRect(ctx, PAD, y, INNER, palH, 20);
  ctx.fill();
  ctx.strokeStyle = '#e2e8f0';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = '#1e293b';
  ctx.font = `700 22px ${fontSans}`;
  ctx.fillText('配色バランス（60 / 30 / 10）', PAD + 26, y + 40);

  // Harmony pill
  ctx.font = `600 17px ${fontSans}`;
  const diagW = ctx.measureText(diag.text).width + 28;
  ctx.fillStyle = '#e0e7ff';
  drawRoundRect(ctx, PAD + INNER - 26 - diagW, y + 18, diagW, 32, 16);
  ctx.fill();
  ctx.fillStyle = '#3730a3';
  ctx.fillText(diag.text, PAD + INNER - 26 - diagW + 14, y + 40);

  // Segmented bar
  const barX = PAD + 26;
  const barY = y + 60;
  const barW = INNER - 52;
  const barH = 34;
  ctx.save();
  drawRoundRect(ctx, barX, barY, barW, barH, 17);
  ctx.clip();
  ctx.fillStyle = palette.mainHex;
  ctx.fillRect(barX, barY, barW * 0.6, barH);
  ctx.fillStyle = palette.subHex;
  ctx.fillRect(barX + barW * 0.6, barY, barW * 0.3, barH);
  ctx.fillStyle = palette.accHex;
  ctx.fillRect(barX + barW * 0.9, barY, barW * 0.1, barH);
  ctx.restore();
  drawRoundRect(ctx, barX, barY, barW, barH, 17);
  ctx.strokeStyle = 'rgba(15,23,42,0.12)';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Swatch legend
  const swData = [
    ['60% 主色', palette.mainHex, palette.mainLabel],
    ['30% 補助', palette.subHex, palette.subLabel],
    ['10% 差し', palette.accHex, palette.accLabel],
  ];
  const swW = barW / 3;
  swData.forEach(([role, hex, label], i) => {
    const sx = barX + i * swW;
    ctx.fillStyle = hex;
    drawRoundRect(ctx, sx, barY + 52, 22, 22, 6);
    ctx.fill();
    ctx.strokeStyle = 'rgba(15,23,42,0.18)';
    ctx.stroke();
    ctx.fillStyle = '#0f172a';
    ctx.font = `700 18px ${fontSans}`;
    ctx.fillText(role, sx + 30, barY + 69);
    ctx.fillStyle = '#64748b';
    ctx.font = `500 16px ${fontSans}`;
    ctx.fillText(`${label}  ${hex.toUpperCase()}`, sx + 30, barY + 91);
  });

  y += palH + 24;

  // Japanese Recipe Card
  ctx.fillStyle = '#ffffff';
  drawRoundRect(ctx, PAD, y, INNER, recipeH, 20);
  ctx.fill();
  ctx.strokeStyle = '#e2e8f0';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = '#3730a3';
  ctx.font = `700 22px ${fontSans}`;
  ctx.fillText('日本語レシピ要約', PAD + 26, y + 40);
  ctx.fillStyle = '#334155';
  ctx.font = `500 22px ${fontSans}`;
  recipeLines.forEach((line, i) => {
    ctx.fillText(line, PAD + 26, y + 76 + i * 32);
  });

  y += recipeH + 24;

  // Spec Grid Card
  ctx.fillStyle = '#ffffff';
  drawRoundRect(ctx, PAD, y, INNER, gridH, 20);
  ctx.fill();
  ctx.strokeStyle = '#e2e8f0';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = '#0f172a';
  ctx.font = `700 22px ${fontSans}`;
  ctx.fillText('主要スペック', PAD + 26, y + 40);

  const cellW = (INNER - 72) / 2;
  specs.forEach(([k, v], i) => {
    const col = i % 2;
    const row = Math.floor(i / 2);
    const cx = PAD + 26 + col * (cellW + 20);
    const cy = y + 58 + row * 82;
    ctx.fillStyle = '#f8fafc';
    drawRoundRect(ctx, cx, cy, cellW, 68, 12);
    ctx.fill();
    ctx.fillStyle = '#64748b';
    ctx.font = `700 16px ${fontSans}`;
    ctx.fillText(k, cx + 16, cy + 25);
    ctx.fillStyle = '#0f172a';
    ctx.font = `600 18px ${fontSans}`;
    const vLine = wrapTextLines(ctx, v, cellW - 32, true)[0] || '—';
    ctx.fillText(vLine, cx + 16, cy + 52);
  });

  y += gridH + (weightH ? 20 : 24);

  // Active weights bar (optional)
  if (weightH) {
    ctx.fillStyle = '#fffbeb';
    drawRoundRect(ctx, PAD, y, INNER, weightH, 16);
    ctx.fill();
    ctx.strokeStyle = '#fde68a';
    ctx.stroke();
    ctx.fillStyle = '#92400e';
    ctx.font = `700 18px ${fontSans}`;
    const wLine = wrapTextLines(ctx, `強調タグ: ${weightItems.join(' / ')}`, INNER - 48, true)[0] || '';
    ctx.fillText(wLine, PAD + 24, y + 44);
    y += weightH + 24;
  }

  // English Prompt Box (Dark)
  ctx.fillStyle = '#0f172a';
  drawRoundRect(ctx, PAD, y, INNER, promptH, 20);
  ctx.fill();

  ctx.fillStyle = '#94a3b8';
  ctx.font = `700 18px ${fontSans}`;
  ctx.fillText('ENGLISH PROMPT', PAD + 26, y + 38);
  ctx.fillStyle = '#f1f5f9';
  ctx.font = `500 18px ${fontMono}`;
  promptLines.forEach((line, i) => {
    ctx.fillText(line, PAD + 26, y + 72 + i * 26);
  });

  y += promptH;

  // Footer
  ctx.fillStyle = '#64748b';
  ctx.font = `500 18px ${fontSans}`;
  ctx.textAlign = 'center';
  ctx.fillText(`AIキャラ制作プロンプトビルダー ${appVersion}  •  ${dateStr}`, W / 2, y + 46);
  ctx.textAlign = 'left';

  return canvas;
}
