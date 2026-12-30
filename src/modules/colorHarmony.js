// Color harmony & 60/30/10 palette resolution module

export const COLOR_HEX_MAP = {
  // Hair colors
  hc1: '#D8DEE9', hc2: '#E9C46A', hc3: '#2B2D42', hc4: '#5E4B8B',
  hc7: '#7F5539', hc8: '#B53838', hc9: '#31569A', hc10: '#72B6E8',
  hc11: '#3A7D5C', hc12: '#F2A2B8', hc13: '#F4F6FA', hc5: '#7B6CF6', hc6: '#4A5568',
  // Eye colors
  ec1: '#C92A2A', ec2: '#2B6CB0', ec3: '#D69E2E', ec4: '#2F855A',
  ec5: '#6B46C1', ec6: '#CBD5E1', ec7: '#EC6FA4', ec8: '#2D2A2E',
  ec9: '#38BDF8', ec10: '#DD6B20',
  // Outfit colors (basic 10 + nuance 12)
  oc_red: '#DC2626', oc_black: '#111827', oc_white: '#F8FAFC', oc_blue: '#2563EB', oc_sky: '#38BDF8',
  oc_green: '#16A34A', oc_yellow: '#EAB308', oc_orange: '#EA580C', oc_purple: '#7C3AED', oc_pink: '#EC4899',
  oc_charcoal: '#36393F', oc_ivory: '#F5EFE6', oc_espresso: '#4A3525', oc_olive: '#556B2F',
  oc_navy: '#1B365D', oc_burgundy: '#6E1E2A', oc_pastel_pink: '#F4C2C2', oc_dusty_pink: '#C08081',
  oc_powder_blue: '#9BB7D4', oc_lavender: '#B4A7D6', oc_sage: '#8FA89B', oc_antique_gold: '#C5A059',
  // Theme palettes [main, sub, accent]
  cpal1: ['#F8FAFC', '#1E3A8A', '#D4AF37'],
  cpal2: ['#1F2937', '#CBD5E1', '#3B82F6'],
  cpal3: ['#9B2C2C', '#5C4033', '#FFF5E1'],
  cpal4: ['#22543D', '#D6C7B2', '#D4AF37'],
  cpal5: ['#F7B2C4', '#9BD1F2', '#FFFFFF'],
  cpal6: ['#1A1A2E', '#8B1E3F', '#6B46C1'],
  cpal7: ['#111827', '#06B6D4', '#F43F5E'],
  cpal8: ['#E8B4B8', '#8FA6CB', '#F5EFE6'],
  cpal9: ['#B8A9D9', '#9DB8A5', '#FFFFFF'],
  cpal10: ['#4A3222', '#556B2F', '#B8943E'],
  cpal11: ['#1E293B', '#6D1A2C', '#B8943E'],
};

export function hexToHsl(hex) {
  const clean = (hex || '#64748b').replace('#', '');
  const r = parseInt(clean.slice(0, 2), 16) / 255;
  const g = parseInt(clean.slice(2, 4), 16) / 255;
  const b = parseInt(clean.slice(4, 6), 16) / 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  let h = 0, s = 0, l = (max + min) / 2;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    if (max === r) h = ((g - b) / d + (g < b ? 6 : 0)) / 6;
    else if (max === g) h = ((b - r) / d + 2) / 6;
    else h = ((r - g) / d + 4) / 6;
  }
  return { h: h * 360, s, l };
}

export function diagnoseHarmony(mainHex, subHex, accHex) {
  const m = hexToHsl(mainHex);
  const s = hexToHsl(subHex);
  const a = hexToHsl(accHex);
  const lumSpread = Math.max(m.l, s.l, a.l) - Math.min(m.l, s.l, a.l);
  const hueDiff = Math.min(Math.abs(m.h - a.h), 360 - Math.abs(m.h - a.h));
  if (m.s < 0.14 || s.s < 0.14) return { text: '無彩色×差し色で王道バランス', cls: 'bg-indigo-100 text-indigo-800' };
  if (lumSpread > 0.42 && hueDiff > 90) return { text: '明暗差◎ 主役がくっきり映える配色', cls: 'bg-emerald-100 text-emerald-800' };
  if (hueDiff <= 45) return { text: '同系色で統一感のある上品な配色', cls: 'bg-sky-100 text-sky-800' };
  if (lumSpread < 0.2) return { text: '明度が近め・差し色を明るくすると◎', cls: 'bg-amber-100 text-amber-800' };
  return { text: 'バランスの良い調和配色', cls: 'bg-emerald-50 text-emerald-800' };
}

export function resolveColorBalancePalette(state, { findLabel, dnaColorCompiled = null } = {}) {
  const s = state || {};
  const labelOf = (cat, id, fallback) => (typeof findLabel === 'function' ? findLabel(cat, id) : '') || fallback;

  if (dnaColorCompiled && dnaColorCompiled.hexTriplet) {
    return {
      mainHex: dnaColorCompiled.hexTriplet.mainHex,
      mainLabel: 'JSON主色',
      subHex: dnaColorCompiled.hexTriplet.subHex,
      subLabel: 'JSON補助',
      accHex: dnaColorCompiled.hexTriplet.accHex,
      accLabel: 'JSON差し'
    };
  }

  const pal = COLOR_HEX_MAP[s.colorPalette];

  // Main 60%
  let mainHex = '#334155', mainLabel = '未選択';
  if (s.hexMainEnabled && s.hexMainColor) {
    mainHex = s.hexMainColor;
    mainLabel = s.hexMainTarget?.trim() || 'HEXメイン';
  } else if (s.outfitColor && COLOR_HEX_MAP[s.outfitColor]) {
    mainHex = COLOR_HEX_MAP[s.outfitColor];
    mainLabel = labelOf('outfitColor', s.outfitColor, '衣装色');
  } else if (Array.isArray(pal)) {
    mainHex = pal[0];
    mainLabel = 'パレット主色';
  }

  // Sub 30%
  let subHex = '#64748b', subLabel = '未選択';
  if (s.hairColor && COLOR_HEX_MAP[s.hairColor]) {
    subHex = COLOR_HEX_MAP[s.hairColor];
    subLabel = labelOf('hairColor', s.hairColor, '髪色');
  } else if (Array.isArray(pal)) {
    subHex = pal[1];
    subLabel = 'パレット補助';
  }

  // Accent 10%
  let accHex = '#E08A2B', accLabel = '未選択';
  if (s.hexAccentEnabled && s.hexAccentColor) {
    accHex = s.hexAccentColor;
    accLabel = s.hexAccentTarget?.trim() || 'HEX差し色';
  } else if (Array.isArray(s.eyeColor) && s.eyeColor.length > 0 && COLOR_HEX_MAP[s.eyeColor[0]]) {
    accHex = COLOR_HEX_MAP[s.eyeColor[0]];
    accLabel = labelOf('eyeColor', s.eyeColor[0], '瞳色');
  } else if (Array.isArray(pal)) {
    accHex = pal[2];
    accLabel = 'パレット差し';
  }

  return { mainHex, mainLabel, subHex, subLabel, accHex, accLabel };
}
