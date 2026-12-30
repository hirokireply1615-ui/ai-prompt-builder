// Style DNA JSON Lock core parsing & compilation module
import { hexToHsl } from './colorHarmony.js';

export const STYLE_DNA_LIBRARY_KEY = 'ai_char_style_dna_library_v1';
export const STYLE_DNA_SAMPLE_JSON = {
  overall: {
    category: 'illustration',
    rendering_technique: 'semi-painterly digital cel-shading with smooth gradient blending',
    motion_or_perspective: 'low-angle upward tilt with dynamic foreshortening'
  },
  color_palette: {
    polarity: 'high contrast',
    temperature: 'cool',
    roles: {
      primary: 'off-white, pale lavender-grey, and dark charcoal-slate',
      background: 'deep indigo, navy blue, and violet-blue gradients',
      accent: 'metallic warm gold and subtle magenta-violet glow'
    },
    hex_values: ['#181B38', '#36447D', '#6B78B8', '#E8E7F2', '#2D293A', '#D4B36A', '#A46CE6'],
    saturation: 'balanced',
    hue_range: '220-280 degrees (blue to violet) with 38-45 degrees (gold) accents',
    forbidden_colors: ['neon green', 'bright orange', 'warm yellow-green']
  },
  lighting_and_atmosphere: {
    main_light_direction: 'strong upper-left backlighting with soft frontal bounce fill',
    shadows: 'medium-high density, crisp edges blended with soft cool-tinted falloff',
    highlights_and_bloom: 'intense luminous rim lighting, localized specular glints, soft halation',
    texture_and_grain: 'clean smooth digital finish with subtle atmospheric haze and floating particles'
  },
  composition_and_camera: {
    aspect_ratio: '2:3',
    layout_logic: 'centered vertical focus with diagonal sweeping motion',
    viewing_distance: 'medium',
    depth_of_field_and_focus: 'sharp foreground focus, moderately softened distant background',
    negative_space_ratio: 'low-to-moderate (~35% outer atmospheric framing)'
  },
  materials_and_geometry: {
    surface: 'semi-glossy rigid plates, matte soft fabrics, luminous glowing edges',
    shape_and_edges: 'sharp angular paneling contrasted against flowing tapered ribbons',
    proportion_and_scale: 'elongated vertical perspective with fine high-density detailing',
    stroke_and_line_style: 'thin, crisp, tapered colored outlines matching adjacent local hues',
    patterns: 'segmented geometric paneling and scattered micro-speckles'
  },
  typography: {
    primary_font_style: null,
    secondary_and_hierarchy: null,
    pairing_and_scale: null,
    text_treatment: null
  },
  key_takeaways: {
    must_preserve: [
      'cool-toned indigo and off-white palette accented with warm metallic gold',
      'strong rim backlighting with soft atmospheric bloom and lens flare glints',
      'thin, clean colored line art paired with smooth blended cel-shading',
      'sharp angular surface detailing contrasted with flowing light strokes',
      'high contrast value separation between bright highlights and deep cool shadows'
    ],
    avoid: [
      'flat unshaded coloring',
      'thick uniform black outlines',
      'muddy warm brown or overly desaturated color grading',
      'heavy traditional paper grain or rough sketchy brushwork'
    ],
    style_prompt_seed: 'clean digital illustration style, thin colored line art, semi-painterly cel-shading, cool indigo and off-white palette with metallic gold accents, strong rim backlighting, luminous bloom, soft atmospheric haze, crisp specular highlights, smooth gradient shadows, high contrast.'
  }
};

export function defaultStyleDnaLocks() {
  return { style: true, color: true, lighting: true, composition: false, avoid: true };
}

export function normalizeStyleDna(dna) {
  if (!dna || typeof dna !== 'object') {
    return { enabled: false, name: '', rawJson: '', parsed: null, density: 'standard', locks: defaultStyleDnaLocks() };
  }
  const locks = (dna.locks && typeof dna.locks === 'object') ? dna.locks : {};
  return {
    enabled: Boolean(dna.enabled && dna.parsed && typeof dna.parsed === 'object'),
    name: typeof dna.name === 'string' ? dna.name : '',
    rawJson: typeof dna.rawJson === 'string' ? dna.rawJson : '',
    parsed: (dna.parsed && typeof dna.parsed === 'object' && !Array.isArray(dna.parsed)) ? dna.parsed : null,
    density: dna.density === 'detailed' ? 'detailed' : 'standard',
    locks: {
      style: locks.style !== false,
      color: locks.color !== false,
      lighting: locks.lighting !== false,
      composition: Boolean(locks.composition),
      avoid: locks.avoid !== false
    }
  };
}

export function isDnaAxisLocked(dna, axis) {
  return Boolean(dna && dna.enabled && dna.parsed && dna.locks && dna.locks[axis]);
}

export function getActiveDnaAxesLabels(dna) {
  const map = [
    ['style', '画風・塗り'],
    ['color', '配色・HEX'],
    ['lighting', '光・空気感'],
    ['composition', '構図・比率'],
    ['avoid', 'NG事項']
  ];
  return map.filter(([k]) => dna && dna.locks && dna.locks[k]).map(([, label]) => label);
}

export function stripJsonCodeFence(rawText) {
  let s = String(rawText || '').trim();
  const m = s.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
  if (m) s = m[1].trim();
  return s;
}

export function parseStyleDnaJson(rawText) {
  const cleaned = stripJsonCodeFence(rawText);
  if (!cleaned) {
    return { ok: false, error: 'JSONテキストを入力してください。' };
  }
  let parsed;
  try {
    parsed = JSON.parse(cleaned);
  } catch (err) {
    return { ok: false, error: `JSONの形式エラーです: ${err.message}` };
  }
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return { ok: false, error: 'オブジェクト形式のJSON（{ ... }）を入力してください。' };
  }
  const recognizedKeys = [
    'overall', 'color_palette', 'lighting_and_atmosphere',
    'composition_and_camera', 'materials_and_geometry', 'key_takeaways', 'style_prompt_seed'
  ];
  if (!recognizedKeys.some(k => Object.prototype.hasOwnProperty.call(parsed, k))) {
    return { ok: false, error: 'スタイル特徴JSONの形式が見つかりません（overall / color_palette / key_takeaways 等のキーが必要です）。' };
  }
  return { ok: true, parsed, cleaned };
}

export function mapRawAspectRatioToId(arStr) {
  const s = String(arStr || '').trim();
  const map = {
    '9:16': 'ar_portrait',
    '1:1': 'ar_square',
    '16:9': 'ar_landscape',
    '4:5': 'ar_4_5',
    '2:3': 'ar_2_3',
    '3:4': 'ar_3_4',
    '21:9': 'ar_21_9'
  };
  return map[s] || '';
}

export function extractDnaHexTriplet(parsed) {
  const rawList = (parsed && parsed.color_palette && Array.isArray(parsed.color_palette.hex_values))
    ? parsed.color_palette.hex_values
    : [];
  const hexes = [];
  rawList.forEach(h => {
    const val = String(h || '').trim().toUpperCase();
    if (/^#[0-9A-F]{6}$/.test(val) && !hexes.includes(val)) hexes.push(val);
  });
  if (hexes.length === 0) return null;
  if (hexes.length === 1) return { mainHex: hexes[0], subHex: '#64748B', accHex: '#D4B36A' };
  if (hexes.length === 2) return { mainHex: hexes[0], subHex: hexes[1], accHex: '#D4B36A' };

  const mainHex = hexes[0];
  const mHsl = hexToHsl(mainHex);
  const rest = hexes.slice(1);
  // Sub = largest lightness contrast against main
  let subHex = rest[0];
  let bestLumDiff = -1;
  rest.forEach(h => {
    const diff = Math.abs(hexToHsl(h).l - mHsl.l);
    if (diff > bestLumDiff) {
      bestLumDiff = diff;
      subHex = h;
    }
  });
  // Accent = largest hue difference against main among remaining
  const rem = rest.filter(h => h !== subHex);
  let accHex = rem[0] || rest[1] || hexes[2];
  let bestHueScore = -1;
  rem.forEach(h => {
    const hsl = hexToHsl(h);
    const hDiff = Math.min(Math.abs(hsl.h - mHsl.h), 360 - Math.abs(hsl.h - mHsl.h));
    const score = hDiff * (0.4 + hsl.s);
    if (score > bestHueScore) {
      bestHueScore = score;
      accHex = h;
    }
  });
  return { mainHex, subHex, accHex };
}

export function dedupePhrases(arr) {
  const seen = new Set();
  const out = [];
  arr.forEach(item => {
    const s = String(item || '').trim().replace(/[.,;]+$/, '');
    if (!s) return;
    const key = s.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      out.push(s);
    }
  });
  return out;
}

export function compileStyleDnaCore(dna, dialect, options = {}) {
  if (!dna || !dna.enabled || !dna.parsed || typeof dna.parsed !== 'object') return null;
  const p = dna.parsed;
  const detailed = dna.density === 'detailed';
  const ov = p.overall || {};
  const cp = p.color_palette || {};
  const roles = cp.roles || {};
  const lt = p.lighting_and_atmosphere || {};
  const cc = p.composition_and_camera || {};
  const mg = p.materials_and_geometry || {};
  const kt = p.key_takeaways || {};

  // Style
  const stylePieces = [];
  const seed = kt.style_prompt_seed || p.style_prompt_seed || '';
  if (seed) {
    stylePieces.push(seed);
  } else {
    stylePieces.push(ov.category, ov.rendering_technique, mg.stroke_and_line_style);
  }
  if (detailed) {
    stylePieces.push(
      ov.category, ov.rendering_technique,
      mg.stroke_and_line_style, mg.surface, mg.shape_and_edges, mg.proportion_and_scale, mg.patterns
    );
    if (Array.isArray(kt.must_preserve)) stylePieces.push(...kt.must_preserve);
  }
  const styleText = dedupePhrases(stylePieces).join(', ');

  // Color
  const colorPieces = [];
  if (cp.polarity) colorPieces.push(cp.polarity);
  if (cp.temperature) colorPieces.push(`${cp.temperature} color palette`);
  if (roles.primary) colorPieces.push(`primary colors: ${roles.primary}`);
  if (roles.accent) colorPieces.push(`accent colors: ${roles.accent}`);
  if (!options.whiteBg && roles.background) colorPieces.push(`background palette: ${roles.background}`);
  if (detailed) {
    if (cp.saturation) colorPieces.push(`${cp.saturation} saturation`);
    if (cp.hue_range) colorPieces.push(`hue range ${cp.hue_range}`);
    if (Array.isArray(cp.hex_values) && cp.hex_values.length) {
      colorPieces.push(`palette hex: ${cp.hex_values.slice(0, 7).join(', ')}`);
    }
  }
  const colorText = dedupePhrases(colorPieces).join(', ');

  // Lighting
  const lightPieces = [lt.main_light_direction, lt.highlights_and_bloom];
  if (detailed) lightPieces.push(lt.shadows, lt.texture_and_grain);
  const lightingText = dedupePhrases(lightPieces).join(', ');

  // Composition
  const compPieces = [ov.motion_or_perspective, cc.layout_logic];
  if (cc.viewing_distance) compPieces.push(`${cc.viewing_distance} shot distance`);
  if (detailed) compPieces.push(cc.depth_of_field_and_focus, cc.negative_space_ratio);
  const compText = dedupePhrases(compPieces).join(', ');

  // Avoid tokens
  const avoidTokens = dedupePhrases([
    ...(Array.isArray(kt.avoid) ? kt.avoid : []),
    ...(Array.isArray(cp.forbidden_colors) ? cp.forbidden_colors : [])
  ]);

  const aspectRatioRaw = String(cc.aspect_ratio || '').trim();
  const hexTriplet = extractDnaHexTriplet(p);

  return {
    styleText,
    colorText,
    lightingText,
    compText,
    aspectRatioRaw,
    avoidTokens,
    hexTriplet
  };
}

export function autoNameFromDna(parsed) {
  const cp = (parsed && parsed.color_palette) || {};
  const temp = cp.temperature ? String(cp.temperature).trim() : '';
  const ov = (parsed && parsed.overall) || {};
  const tech = ov.rendering_technique ? String(ov.rendering_technique).split(' ')[0] : '';
  if (temp && tech) return `${temp} / ${tech}`;
  if (temp) return `${temp}スタイル`;
  if (ov.category) return String(ov.category);
  return 'カスタムスタイルDNA';
}
