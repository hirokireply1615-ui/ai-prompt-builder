import { hairSvg, outfitSvg, miniSvg, poseSvg, eyeSvg, faceSvg, bgSvg } from './svgHelpers.js';

export const APP_VERSION = 'ver2.62';
export const STORAGE_KEY = 'ai_char_prompt_builder_v1';
export const RECORDS_STORAGE_KEY = 'ai_char_prompt_records_v1';
export const DRAFT_STORAGE_KEY = 'ai_char_prompt_draft_v1';

export const NEGATIVE_PACKS = [
  {
    id: 'np_hands',
    icon: '✋',
    label: '手・指・骨格崩れ',
    desc: '指の本数異常・関節のねじれ・不自然な手首を重点的に抑えます',
    tokens: ['bad hands', 'missing fingers', 'fused fingers', 'malformed hands', 'extra limbs', 'twisted limbs']
  },
  {
    id: 'np_face',
    icon: '👀',
    label: '顔・瞳の破綻',
    desc: '左右非対称な目・濁った瞳・不自然な口元を抑えます',
    tokens: ['asymmetric eyes', 'crossed eyes', 'deformed iris', 'uneven pupils', 'distorted face', 'uncanny mouth']
  },
  {
    id: 'np_de_ai',
    icon: '✨',
    label: '脱AI臭・プラ肌除去',
    desc: '過度なエアブラシ艶・CG感・不自然な光のテカリを抑えます',
    tokens: ['plastic skin', '3d render', 'airbrushed skin', 'overly smooth shading', 'generic AI face', 'synthetic sheen']
  },
  {
    id: 'np_no_text',
    icon: '🚫',
    label: '文字・ロゴ・枠線混入',
    desc: '意図しない字幕・ロゴ・吹き出し・画像周りの枠線を防ぎます',
    tokens: ['text', 'watermark', 'signature', 'logo', 'speech bubble', 'caption', 'frame border']
  },
  {
    id: 'np_solo_crop',
    icon: '👤',
    label: '人数増え・体切れ',
    desc: '勝手なモブ増え・双子分裂・頭頂や足先の見切れを防ぎます',
    tokens: ['cropped', 'multiple people', 'duplicate character', 'crowd', 'out of frame', 'cut off head']
  },
  {
    id: 'np_clean_bg',
    icon: '🧹',
    label: '背景ノイズ・色濁り',
    desc: '情報過多な背景・不要なパーティクル・濁った暗色を抑えます',
    tokens: ['muddy colors', 'cluttered background', 'visual noise', 'excessive particles', 'oversaturated colors', 'flat dull lighting']
  },
  {
    id: 'np_outfit_fix',
    icon: '👗',
    label: '衣装・装飾の崩れ',
    desc: '謎のベルト増殖・左右非対称の崩れ・服と肌の境界溶けを防ぎます',
    tokens: ['melted clothing', 'fused accessories', 'asymmetrical collar', 'floating straps', 'garbled patterns', 'messy folds']
  },
  {
    id: 'np_pixel_clean',
    icon: '👾',
    label: 'ドット絵・線滲み防止',
    desc: 'ドット絵やパキッとしたセル塗りのアンチエイリアス滲み・ぼけを防ぎます',
    tokens: ['anti-aliasing', 'blurry edges', 'soft airbrush gradient', 'painterly smudge', 'photorealistic texture']
  }
];

export const DEFAULT_CONFIG = {
  version: APP_VERSION,
  deletedDefaultIds: [],
  baseQuality: 'clean lineart, crisp color separation, balanced composition',
  snippets: {
    styleExtra: ['透明感のある空気', '手描き風の温かみ'],
    charExtra: ['髪飾り', '八重歯', '泣きぼくろ'],
    actionExtra: ['赤いマフラー', '少し照れた笑顔'],
    bgExtra: ['やわらかい朝の日差し', '遠くに山が見える', '花びらが舞う']
  },
  defaultNegative: 'lowres, bad anatomy, bad hands, text, error, missing fingers, extra digit, fewer digits, cropped, worst quality, low quality, normal quality, jpeg artifacts, signature, watermark, username, blurry, 3d render, plastic skin, over-detailed lineart, muddy colors, realistic',
  categories: {
    deliverable: {
      name: '成果物・媒体宣言',
      multi: false,
      items: [
        { id: 'dv1', label: 'キャラ設定画', desc: 'キャラクターの衣装・特徴を資料として見やすく整理した設定画フォーマットです（Step③統合時は自動スキップされます）。', tag: 'character design sheet', svg: miniSvg('<rect x="3" y="3" width="14" height="14" rx="1.5"/><circle cx="7.5" cy="7.5" r="1.5"/><path d="M5.5 14c0-1.5 1-2.5 2-2.5s2 1 2 2.5M12 7.5h3M12 10.5h3M12 13.5h2"/>') },
        { id: 'dv2', label: 'カードイラスト', desc: '重厚なファンタジーTCG・ゲームカード風の密度感ある一枚絵として構成します。', tag: 'dark fantasy card illustration', svg: miniSvg('<rect x="4" y="2.5" width="12" height="15" rx="1.5"/><rect x="6" y="4.5" width="8" height="7" rx="0.5"/><path d="M6.5 14h7M7.5 15.8h5"/>') },
        { id: 'dv3', label: '90年代セル映画', desc: '劇場版セルアニメの1シーンを切り取ったような懐かしくシネマティックな画作りにします。', tag: '1990s cel-animated film still', svg: miniSvg('<rect x="2" y="4" width="16" height="12" rx="1.2"/><path d="M2 7h16M2 13h16M5.5 4v3M10 4v3M14.5 4v3M5.5 13v3M10 13v3M14.5 13v3"/>') },
        { id: 'dv4', label: 'モノクロ漫画', desc: '黒インクと白のコントラストで魅せる本格的な白黒漫画イラスト仕様です。', tag: 'pure black-and-white sumi ink manga illustration', svg: miniSvg('<rect x="3" y="2.5" width="14" height="15" rx="1"/><path d="M3 9h14M10 9v8.5M5 4.8l10 2.2"/>') },
        { id: 'dv5', label: '書籍装画', desc: '文芸書・エッセイ表紙のように洗練された余白と上品な構成を意識した装画調です。', tag: 'modern editorial book-cover illustration', svg: miniSvg('<path d="M4.5 3.5h9.5a1.5 1.5 0 0 1 1.5 1.5v11.5H6A1.5 1.5 0 0 1 4.5 15V3.5z"/><path d="M4.5 14.5h11M7.5 7h5M7.5 9.5h3.5"/>') },
        { id: 'dv6', label: 'ラノベ表紙', desc: 'キャラクターの魅力と華やかな視線誘導を最優先した商業ライトノベル表紙風の仕上げです。', tag: 'Japanese light novel cover illustration, dynamic character centerpiece', svg: miniSvg('<rect x="4" y="2.5" width="12" height="15" rx="1.2"/><circle cx="10" cy="8.5" r="2"/><path d="M7.2 14.5c.6-2 1.7-3 2.8-3s2.2 1 2.8 3M6.5 4.8h7"/>') },
        { id: 'dv7', label: 'アニメキービジュアル', desc: '放送・映画告知ポスターのようにドラマチックな構図と高い完成度を狙うキービジュアル仕様です。', tag: 'theatrical anime key visual poster illustration, cinematic focal framing', svg: miniSvg('<rect x="3" y="2.5" width="14" height="15" rx="1"/><path d="M10 5l1.2 2.4 2.6.4-1.9 1.8.5 2.6L10 11l-2.4 1.2.5-2.6-1.9-1.8 2.6-.4L10 5zM6 15h8"/>') },
        { id: 'dv8', label: 'ノベルゲームスチル', desc: 'アドベンチャーゲームの印象的なイベントCGのように、感情と情景が伝わる演出です。', tag: 'visual novel event CG still, storytelling scene framing', svg: miniSvg('<rect x="2" y="4" width="16" height="12" rx="1.5"/><path d="M4 11.5h12v2.5H4z"/><circle cx="10" cy="7.8" r="1.5"/><path d="M7.5 10.5c.5-.8 1.4-1.2 2.5-1.2s2 .4 2.5 1.2"/>') },
        { id: 'dv9', label: '立ち絵素材・VTuber', desc: 'ゲーム会話立ち絵やLive2Dモデル原画のように、輪郭・衣装のパーツ境界が明瞭な立ち絵仕様です。', tag: 'clean character standing art for Live2D and game dialogue asset', svg: miniSvg('<rect x="4" y="2.5" width="12" height="15" rx="1.5" stroke-dasharray="2.2 1.8"/><circle cx="10" cy="6.8" r="1.8"/><path d="M7.5 15.5v-4.2c0-1 1.1-1.8 2.5-1.8s2.5.8 2.5 1.8v4.2"/>') },
        { id: 'dv10', label: 'CD・配信ジャケット', desc: '音楽配信やボカロ曲のジャケット映えを意識したおしゃれなグラフィック表現です（比率はアスペクト比で指定）。', tag: 'music album and streaming cover art illustration, stylish graphic mood', svg: miniSvg('<rect x="3" y="3" width="14" height="14" rx="1.5"/><circle cx="10" cy="10" r="4"/><circle cx="10" cy="10" r="1"/>') },
        { id: 'dv11', label: '絵本・児童書挿絵', desc: '物語の温もりと親しみやすさを大切にした、絵本・児童書の挿絵向けレイアウトです。', tag: 'warm picture book spread illustration, gentle narrative charm', svg: miniSvg('<path d="M2.5 5.5c1.8-1 4.8-1 7.5 0 2.7-1 5.7-1 7.5 0v10c-2.2-1-4.8-1-7.5 0-2.7-1-5.3-1-7.5 0v-10zM10 5.5v10"/>') },
        { id: 'dv12', label: 'ゲームUI・ガチャバナー', desc: 'ソーシャルゲームのキャラ実装バナーのように、一目で主役が映える華やかなスプラッシュアート仕様です。', tag: 'polished mobile RPG character gacha splash art, vivid focal impact', svg: miniSvg('<rect x="2" y="4.5" width="16" height="11" rx="1.5"/><path d="M10 6.5l1.3 2.5 2.7.5-2 2 .5 2.7-2.5-1.3-2.5 1.3.5-2.7-2-2 2.7-.5L10 6.5z"/>') }
      ]
    },
    proportion: {
      name: '頭身・体格バランス',
      multi: false,
      items: [
        { id: 'pr1', label: '等身大アニメ (6.5頭身)', desc: 'バランスの良い標準的なアニメ・ラノベの頭身です。', tag: 'standard anime proportions, 6.5 heads tall', svg: miniSvg('<circle cx="10" cy="4.5" r="2"/><path d="M7.5 8h5l-.6 5.5H8.1L7.5 8zM8.5 13.5v4.5M11.5 13.5v4.5"/>') },
        { id: 'pr2', label: 'スタイリッシュ長身 (7.5頭身)', desc: '脚が長く洗練された大人っぽい頭身バランスです。', tag: 'sleek tall anime proportions, 7.5 heads tall', svg: miniSvg('<circle cx="10" cy="3.5" r="1.6"/><path d="M7.5 6.2h5l-.7 5.3H8.2l-.7-5.3zM8.6 11.5v6.5M11.4 11.5v6.5"/>') },
        { id: 'pr3', label: 'ちびキャラ・4コマSD', desc: '頭が大きくデフォルメされた2.5〜3頭身の可愛い体型です。', tag: 'chibi SD proportions, 2.5 to 3 heads tall, cute big head', svg: miniSvg('<circle cx="10" cy="7" r="4.2"/><path d="M7.5 12.2h5l-.5 3.5H8l-.5-3.5zM8.5 15.7v2.3M11.5 15.7v2.3"/>') },
        { id: 'pr4', label: 'ヒロイック (7〜7.5頭身)', desc: '英雄・武人向けの堂々としたやや高めの頭身バランスです（体格の厚みは「体格」で設定）。', tag: 'heroic balanced proportions, 7 to 7.5 heads tall', svg: miniSvg('<circle cx="10" cy="4" r="1.8"/><path d="M5.5 7h9l-1.5 6H7L5.5 7zM8 13v5M12 13v5"/>') },
        { id: 'pr5', label: 'スラリ8頭身（モデル）', desc: '手足が長く洗練された大人・モデル向けの8頭身バランスです。', tag: 'tall elegant proportions, 8 heads tall, long slender limbs', svg: miniSvg('<circle cx="10" cy="3" r="1.4"/><path d="M7.8 5.2h4.4l-.6 5.6H8.4l-.6-5.6zM8.7 10.8v7.4M11.3 10.8v7.4"/>') },
        { id: 'pr6', label: 'コンパクト5頭身', desc: '子ども〜少年少女に合う少し丸みのある5頭身バランスです。', tag: 'compact stylized proportions, 5 heads tall, youthful balance', svg: miniSvg('<circle cx="10" cy="5.5" r="2.7"/><path d="M7.5 9h5l-.6 5H8.1L7.5 9zM8.6 14v4M11.4 14v4"/>') }
      ]
    },
    shadingBoundary: {
      name: '影の境界・塗り(第2層)',
      multi: false,
      items: [
        { id: 'sb1', label: 'くっきり2値影', desc: '光と影の境界がはっきりしたアニメ調の塗り分けです。', tag: 'hard-edged two-tone cel shadow boundaries', svg: miniSvg('<circle cx="10" cy="10" r="6.5"/><path d="M10 3.5a6.5 6.5 0 0 1 0 13z" fill="currentColor" opacity="0.45" stroke="none"/>') },
        { id: 'sb2', label: '柔らかグラデ塗り', desc: '肌の境界をふんわり溶かした透明感のある塗りです。', tag: 'soft blended gradient shading with smooth skin transitions', svg: miniSvg('<circle cx="10" cy="10" r="6.5"/><circle cx="8" cy="8" r="3" fill="currentColor" opacity="0.22" stroke="none"/>') },
        { id: 'sb3', label: 'ハイブリッド厚塗り', desc: 'アニメの明快さと厚塗りの立体感を両立した仕上げです。', tag: 'hybrid cel-shaded and painterly rendering', svg: miniSvg('<circle cx="10" cy="10" r="6.5"/><path d="M11 4a6.2 6.2 0 0 1 4.5 9.5" stroke-width="2" opacity="0.5"/><circle cx="7.5" cy="7.5" r="1.5" fill="currentColor" stroke="none"/>') },
        { id: 'sb4', label: '黒ベタ強コントラスト', desc: '濃い黒ベタと強いハイライトで劇的に見せる塗りです。', tag: 'bold black ink shadow blocks with stark high contrast', svg: miniSvg('<circle cx="10" cy="10" r="6.5"/><path d="M8.5 3.7a6.5 6.5 0 0 1 1.5 12.6z" fill="currentColor" opacity="0.8" stroke="none"/>') },
        { id: 'sb5', label: '3段階アニメセル塗り', desc: '1号影と深い2号影の2層で立体感を出す、劇場版・高品質テレビアニメ仕様の緻密なセル塗りです。', tag: 'three-tone layered anime cel shading with distinct primary and deep secondary shadow steps', svg: miniSvg('<circle cx="10" cy="10" r="6.5"/><path d="M9.5 3.5a6.5 6.5 0 0 1 0 13z" fill="currentColor" opacity="0.28" stroke="none"/><path d="M12.2 4a6.5 6.5 0 0 1 0 12z" fill="currentColor" opacity="0.58" stroke="none"/>') },
        { id: 'sb6', label: '水彩エッジ・色溜まり', desc: '影のフチに絵具が濃く集まる水彩特有のバックラン・にじみ境界を作り、アナログ透明感を出します。', tag: 'transparent watercolor shading with crisp pigment-pooled wet edges and soft blooms', svg: miniSvg('<circle cx="10" cy="10" r="6.5" stroke-dasharray="3 1.5"/><path d="M10.5 4.2a5.8 5.8 0 0 1 2 11.2" fill="currentColor" opacity="0.22" stroke="none"/><path d="M10.5 4.2a5.8 5.8 0 0 1 2 11.2" stroke-width="1.8" opacity="0.65"/>') },
        { id: 'sb7', label: '不透明ガッシュ・筆跡塗り', desc: '不透明絵具を重ねたようなマットで乾いた筆の面を残し、手描きポスター美術のような味わいにします。', tag: 'opaque matte gouache brushwork shading with visible flat painterly strokes', svg: miniSvg('<circle cx="10" cy="10" r="6.5"/><path d="M6 8.5l6-2M5.5 11.5l8-2.5M7 14l6.5-2" stroke-width="1.9" opacity="0.6"/>') },
        { id: 'sb8', label: '色温度シフト影（青影・暖光）', desc: '影に黒やグレーを混ぜず、青紫や寒色へ色相をずらして塗ることで、濁りのない澄んだ色彩にします。', tag: 'hue-shifted cool-toned shadow blocks contrasting against warm sunlit highlights, clean chromatic shadows', svg: miniSvg('<circle cx="10" cy="10" r="6.5"/><circle cx="7.2" cy="7.2" r="2.2" fill="currentColor" opacity="0.2" stroke="none"/><path d="M10 3.5a6.5 6.5 0 0 1 0 13z" fill="currentColor" opacity="0.45" stroke="none"/><path d="M6 10h2.5M7.25 8.75v2.5" stroke-width="1.2"/>') },
        { id: 'sb9', label: '斜線ハッチング・網点影', desc: 'ベタやぼかしではなくペンの斜線やスクリーントーン網点で陰影を描く、漫画・版画風の表現です。', tag: 'graphic ink crosshatching and halftone dot shading for shadow depth', svg: miniSvg('<circle cx="10" cy="10" r="6.5"/><path d="M10.5 4.2l4.8 4.8M9.5 6.8l6 6M9.5 10.4l4.6 4.6M10.5 13.8l2 2" opacity="0.75"/>') },
        { id: 'sb10', label: '影ほぼなし・フラット配色', desc: '立体的な陰影を極力省き、色の面と図形的なシルエットだけで魅せるモダンなフラットデザイン調です。', tag: 'minimal flat unshaded color fills with clean graphic silhouettes and restrained minimal shadows', svg: miniSvg('<circle cx="10" cy="10" r="6.5" fill="currentColor" opacity="0.14" stroke="none"/><circle cx="10" cy="10" r="6.5"/>') }
      ]
    },
    linework: {
      name: '線の扱い(第1層)',
      multi: false,
      items: [
        { id: 'lw1', label: '主線なし（フラット）', swatch: 'linear-gradient(135deg,#38bdf8 50%,#fde047 50%)', desc: '黒い輪郭線をなくし、色の面だけで形を作るおしゃれな絵本・デザイン風の線表現です。', tag: 'lineless flat color-block shapes defined by crisp color boundaries' },
        { id: 'lw2', label: '木炭・鉛筆の強弱', swatch: 'linear-gradient(135deg,#475569,#cbd5e1)', desc: '手描きのかすれや太さの強弱が残り、力強くアナログ感のある線になります。', tag: 'expressive varied charcoal outlines' },
        { id: 'lw3', label: 'Gペン鋭い強弱線', swatch: 'linear-gradient(135deg,#0f172a,#64748b)', desc: '日本の漫画原稿のようにメリハリのある鋭いペン線になります。', tag: 'crisp G-pen ink lines with sharp weight variation' },
        { id: 'lw4', label: '茶色の色トレス線', swatch: 'linear-gradient(135deg,#92400e,#fed7aa)', desc: '黒ではなく茶色系の優しい主線になり、柔らかいセルアニメ調に馴染みます。', tag: 'delicate brown-tinted ink outlines' },
        { id: 'lw5', label: '繊細カラー色トレス', swatch: 'linear-gradient(135deg,#818cf8,#f472b6)', desc: 'パーツの固有色に合わせて主線の色を馴染ませる、現代アニメ・ラノベ調の上品な繊細線です。', tag: 'ultra-fine colored lineart tinted to match adjacent local hues' },
        { id: 'lw6', label: '均一な細いミリペン線', swatch: 'linear-gradient(135deg,#334155,#94a3b8)', desc: '太さの揺れが少ない均一な極細線で、すっきり知的な現代イラスト・バンドデシネ風の印象にします。', tag: 'clean uniform fine-liner technical pen outlines, ligne claire precision' },
        { id: 'lw7', label: '太めポップ・グラフィック線', swatch: 'linear-gradient(135deg,#0f172a,#facc15)', desc: '外周をはっきり囲む力強い太線で、ステッカーやアニメOP・コミック調の強いシルエットを作ります。', tag: 'bold confident outer ink outlines with strong silhouette definition' },
        { id: 'lw8', label: '毛筆・墨絵のかすれ線', swatch: 'linear-gradient(135deg,#18181b,#a1a1aa)', desc: '穂先の強弱やかすれが生きる筆致で、和風・時代劇・水墨アクションの迫力を引き出します。', tag: 'calligraphic sumi brush ink outlines with dry-brush tapered strokes' },
        { id: 'lw9', label: 'ラフ鉛筆・下描き残し', swatch: 'linear-gradient(135deg,#cbd5e1,#64748b)', desc: 'あえてアタリ線や重ね描きの鉛筆タッチを残し、イラスト集の描き下ろしのような生きた温もりを出します。', tag: 'loose graphite sketch linework with visible overlapping construction strokes' },
        { id: 'lw10', label: 'ボールペン・クロッキー線', swatch: 'linear-gradient(135deg,#1d4ed8,#93c5fd)', desc: 'インクの軽い引っかかりと細かい斜線ハッチングが心地よい、手帳スケッチ風のアナログ線です。', tag: 'fine ballpoint pen sketching lines with light directional crosshatching' }
      ]
    },
    finishing: {
      name: '仕上げ質感(第3層)',
      multi: true,
      items: [
        { id: 'fn1', label: 'コールドプレス水彩紙', swatch: '#f5f5f4', desc: '画用紙のざらっとした紙目を加え、デジタル特有のツルツル感を消します。', tag: 'textured cold-press watercolor paper, matte paper grain' },
        { id: 'fn2', label: '35mmフィルム粒子', swatch: '#cbd5e1', desc: '映画フィルムのような細かい粒感を加え、空気感のあるレトロな仕上げにします。', tag: 'subtle 35mm film grain, slight chromatic aberration at frame edges' },
        { id: 'fn3', label: 'リソグラフ版ズレ', swatch: 'linear-gradient(135deg,#fb7185,#38bdf8)', desc: '印刷物のようなわずかな色ズレと紙の繊維感を加えたアート風の仕上げです。', tag: 'risograph print texture with subtle ink misregistration and visible paper fibers' },
        { id: 'fn4', label: '和紙にインク滲み', swatch: '#e2e8f0', desc: '和紙に墨やインクがほんのり滲んだような趣のある質感を加えます。', tag: 'subtle ink bleed on textured paper' },
        { id: 'fn5', label: 'キャンバス布目・油絵具肌', swatch: '#e7e5e4', desc: '麻キャンバスの織り目と絵具のわずかな凹凸を残し、絵画らしい重みと物質感を与えます。', tag: 'subtle woven linen canvas tooth and tactile matte paint surface' },
        { id: 'fn6', label: 'アナログ印刷・微細網点', swatch: 'linear-gradient(135deg,#f8fafc,#94a3b8)', desc: '雑誌や画集のオフセット印刷のような繊細なハーフトーン粒感と落ち着いたインク定着を加えます。', tag: 'vintage offset print finish with subtle halftone micro-dots and matte ink absorption' },
        { id: 'fn7', label: 'セル画の微細フレア・透過光', swatch: 'linear-gradient(135deg,#fef08a,#fb923c)', desc: 'フィルム撮影台を通したセルアニメ特有の柔らかなハイライト滲み（ハレーション）を加えます。', tag: 'gentle analog cel halation and soft optical highlight bloom' },
        { id: 'fn8', label: '色鉛筆・パステル粉感', swatch: 'linear-gradient(135deg,#fbcfe8,#fde68a)', desc: '紙の凹凸に引っかかる乾いたパステルや色鉛筆の粉っぽさを足し、優しく絵本的な手触りにします。', tag: 'dry colored pencil and soft chalk pastel tooth grain over matte paper' },
        { id: 'fn9', label: 'マット低光沢・脱ツルツル', swatch: '#d6d3d1', desc: 'デジタル特有のギラついた艶やエアブラシ光沢を抑え、落ち着いた艶消しアートプリント調に整えます。', tag: 'velvety matte art-print finish with restrained specular glare and flat tonal calm' },
        { id: 'fn10', label: 'ヴィンテージ紙焼け・退色調', swatch: 'linear-gradient(135deg,#fef3c7,#d97706)', desc: '古書や昭和ポスターのようにわずかに黄み帯びた紙色と控えめな退色感でノスタルジーを演出します。', tag: 'subtle aged archival paper warmth with softly faded vintage print ink' }
      ]
    },
    lens: {
      name: 'レンズ・撮影距離',
      multi: false,
      items: [
        { id: 'ln1', label: '24mm 広角パース', tag: '24mm wide-angle perspective', svg: miniSvg('<polygon points="2,4 18,2 18,18 2,16"/><circle cx="10" cy="8" r="2.2" fill="currentColor" stroke="none"/><path d="M7 15c0-2 1.3-3 3-3s3 1 3 3"/>'), desc: '手前を大きく遠くを小さく描き、奥行きと臨場感を出します。' },
        { id: 'ln2', label: '35-50mm 自然視野', tag: '35mm cinematic natural perspective', svg: miniSvg('<rect x="2.5" y="3.5" width="15" height="13" rx="1.5"/><circle cx="10" cy="8.5" r="2.2" fill="currentColor" stroke="none"/><path d="M6.5 16c0-2 1.5-3.2 3.5-3.2s3.5 1.2 3.5 3.2"/>'), desc: '人の目に近い自然な遠近感で、日常シーンや会話絵に最適です。' },
        { id: 'ln3', label: '85mm 中望遠ボケ', tag: '85mm portrait lens, shallow depth of field, f/1.8', svg: miniSvg('<circle cx="4.5" cy="5.5" r="1.5" opacity="0.35" fill="currentColor" stroke="none"/><circle cx="15.5" cy="5" r="1.8" opacity="0.35" fill="currentColor" stroke="none"/><circle cx="10" cy="8" r="2.8" fill="currentColor" stroke="none"/><path d="M5.5 17c0-2.5 2-4 4.5-4s4.5 1.5 4.5 4"/>'), desc: '背景がふわっとボケて主役が際立つ、ポートレートの王道レンズです。' },
        { id: 'ln4', label: '全身両足まで収める', tag: 'full body visible, including both feet', svg: miniSvg('<rect x="4" y="2" width="12" height="16" rx="1.5" opacity="0.45"/><circle cx="10" cy="5.5" r="1.6" fill="currentColor" stroke="none"/><path d="M10 7.5v4.5m-2.5-3l2.5 1 2.5-1M10 12l-2 4.5M10 12l2 4.5"/>'), desc: '頭から靴先まで見切れず収めたい立ち絵・全身構図向けの指定です。' },
        { id: 'ln5', label: '16mm 超広角ダイナミック', tag: '16mm ultra-wide-angle lens, dramatic perspective', desc: '強いパースで空間の広さやアクションの迫力を強調します。' },
        { id: 'ln6', label: '50mm 標準ポートレート', tag: '50mm standard portrait lens, balanced depth of field', desc: '歪みが少なく端正に写る標準距離。バストアップや上半身に万能です。' },
        { id: 'ln7', label: '135mm 望遠圧縮効果', tag: '135mm telephoto lens, compressed background perspective, creamy bokeh', desc: '背景を近くに引き寄せて圧縮し、映画のように滑らかなボケを作ります。' },
        { id: 'ln8', label: 'マクロ接写（瞳・小物）', tag: 'macro close-up shot, razor-sharp fine focus', desc: '瞳の輝きや手元の小物を極端に寄り、細部の質感を主役に見せます。' },
        { id: 'ln9', label: '魚眼パース', tag: 'fisheye lens distortion, playful curved perspective', desc: '画面端が大きく湾曲する遊び心のある表現。MVやポップな1枚に。' },
        { id: 'ln10', label: 'チルトシフト（ミニチュア風）', tag: 'tilt-shift lens effect, miniature depth of field', desc: '上下を大きくボカして模型・箱庭のような可愛らしい縮尺感を出します。' },
        { id: 'ln11', label: '上空ドローン俯瞰', tag: 'aerial drone top-down perspective, sweeping scale', desc: '高い上空から見下ろす俯瞰で、街並みや自然のスケールを伝えます。' },
        { id: 'ln12', label: '鏡・ガラス越しの撮影', tag: 'shot through glass or mirror reflection, cinematic framing', desc: 'ガラス反射や鏡越しに覗く演出で、物語性と切なさを添えます。' }
      ]
    },
    aspectRatio: {
      name: 'アスペクト比（目安）',
      multi: false,
      items: [
        { id: 'ar_portrait', label: '縦長 (9:16 / 2:3)', tag: '', desc: 'スマホ壁紙やSNS縦投稿に向く、人物が主役になりやすい縦長です。' },
        { id: 'ar_square', label: '正方形 (1:1)', tag: '', desc: 'アイコン・ジャケット・中央配置の構図に収まりが良い比率です。' },
        { id: 'ar_landscape', label: '横長 (16:9 / 3:2)', tag: '', desc: 'PC壁紙や背景美術を見せるシネマ風イラストに定番の横長です。' },
        { id: 'ar_4_5', label: 'SNS縦 (4:5)', tag: '', desc: 'Instagram等のフィードで画面占有率が高く見やすい縦長比率です。' },
        { id: 'ar_2_3', label: 'ポートレート (2:3)', tag: '', desc: '全身の立ち絵やポスター・書籍表紙と相性が良い王道ポートレート比です。' },
        { id: 'ar_3_4', label: 'イラスト縦 (3:4)', tag: '', desc: '縦長すぎず背景も適度に映る、イラスト全般で扱いやすい比率です。' },
        { id: 'ar_21_9', label: 'シネマ横 (21:9)', tag: '', desc: '劇場版アニメのワイド画面のような、壮大な横長シネマ比率です。' }
      ]
    },
    negativeSpace: {
      name: '画面の余白（抜け感）',
      multi: false,
      items: [
        { id: 'left_space', label: '左に余白（キャラ右）', tag: 'subject standing in the far right quarter; the left two-thirds of the frame is completely empty flat open space', svg: miniSvg('<rect x="2" y="3.5" width="16" height="13" rx="1.5"/><rect x="3.5" y="5" width="6.5" height="10" rx="0.5" fill="currentColor" opacity="0.12" stroke="none"/><circle cx="14" cy="8.5" r="1.8" fill="currentColor" stroke="none"/><path d="M11.5 15.5c0-1.8 1.1-2.8 2.5-2.8s2.5 1 2.5 2.8"/>'), desc: 'キャラを右に寄せ、左に空や壁の余白を作ります。文字入れにも便利です。' },
        { id: 'right_space', label: '右に余白（キャラ左）', tag: 'subject standing in the far left quarter; the right two-thirds of the frame is completely empty flat open space', svg: miniSvg('<rect x="2" y="3.5" width="16" height="13" rx="1.5"/><rect x="10" y="5" width="6.5" height="10" rx="0.5" fill="currentColor" opacity="0.12" stroke="none"/><circle cx="6" cy="8.5" r="1.8" fill="currentColor" stroke="none"/><path d="M3.5 15.5c0-1.8 1.1-2.8 2.5-2.8s2.5 1 2.5 2.8"/>'), desc: 'キャラを左に寄せ、右に静かな余白を作ります。視線や動きの先に最適です。' },
        { id: 'top_space', label: '上部に広い余白（空）', tag: 'subject positioned in the lower quarter; the upper two-thirds of the frame is completely empty flat sky or open wall', svg: miniSvg('<rect x="2" y="3.5" width="16" height="13" rx="1.5"/><rect x="3.5" y="5" width="13" height="5.5" rx="0.5" fill="currentColor" opacity="0.12" stroke="none"/><circle cx="10" cy="12.2" r="1.6" fill="currentColor" stroke="none"/><path d="M7.5 16.5c0-1.4 1.1-2.2 2.5-2.2s2.5.8 2.5 2.2"/>'), desc: '下側にキャラを置き上を広く空け、空の広がりやタイトル枠を作ります。' },
        { id: 'wide_env', label: '広大な風景＋小キャラ', tag: 'wide landscape shot, character shown small against a vast environment', svg: miniSvg('<rect x="2" y="3.5" width="16" height="13" rx="1.5"/><path d="M2.5 13l4-4 3 2.5 3.5-3.5 4.5 5" opacity="0.45"/><circle cx="10" cy="13.5" r="1" fill="currentColor" stroke="none"/><path d="M10 14.5v2"/>'), desc: '景色を主役にしキャラを小さく置いて、世界観や孤独感を引き立てます。' },
        { id: 'bottom_space', label: '下部に広い余白', tag: 'subject positioned in the upper area with clean open negative space below', desc: '上側にキャラを配置し下をスッキリ空け、字幕やUI枠に活かせます。' },
        { id: 'golden_offcenter', label: '黄金比オフセンター', tag: 'off-center asymmetric subject placement with generous calm breathing space', desc: '中央から少しずらす三分割配置で、プロっぽい抜け感を出します。' },
        { id: 'headroom_sky', label: '頭上たっぷり空抜け', tag: 'low subject placement with expansive calm sky headroom', desc: '頭上に広い空を取って開放感や静かな余韻を強調する構図です。' },
        { id: 'symmetric_margin', label: '左右対称・静かな余白', tag: 'centered symmetrical composition with balanced calm negative space', desc: '左右均等の余白で中央のキャラを際立たせ、端正で静かな印象にします。' }
      ]
    },
    texture: {
      name: '脱AI質感・不完全さ',
      multi: true,
      items: [
        { id: 'tx1', label: '自然な肌・毛穴', desc: '過度に補正されたプラスチック肌を避け、自然なきめと人間らしい肌質を残します。', tag: 'unposed, visible skin pores, natural unretouched skin', svg: miniSvg('<circle cx="10" cy="10" r="6.5"/><circle cx="7.5" cy="8.5" r="0.7" fill="currentColor" stroke="none"/><circle cx="11.5" cy="7.5" r="0.7" fill="currentColor" stroke="none"/><circle cx="12.5" cy="11" r="0.7" fill="currentColor" stroke="none"/><circle cx="8.5" cy="12.5" r="0.7" fill="currentColor" stroke="none"/>') },
        { id: 'tx2', label: '擦り切れ・泥汚れ', desc: '装備や靴に小さな傷・擦れ・泥ハネを加え、実際に旅や戦闘を経たリアリティを出します。', tag: 'dents, mud splatters, frayed leather straps, weathered texture', svg: miniSvg('<path d="M4 13l4-8 4 4 4-3v9H4v-2z"/><path d="M6.5 14.5h1M11 13.5h2M13.5 11.5h1"/>') },
        { id: 'tx3', label: '着古した布のシワ', desc: '新品すぎるツルッとした服ではなく、肘や袖に自然な生活シワと布の重みを持たせます。', tag: 'worn fabric with creased elbows', svg: miniSvg('<path d="M5 3.5h10l1.5 13h-13L5 3.5z"/><path d="M7 7.5c2 1.2 4 .2 6 1.2M6.5 12c2.2 1 4.4-.2 6.8.8"/>') },
        { id: 'tx4', label: '手描き背景美術', desc: 'CG的な均一背景を避け、ポスターカラーや筆跡が残るアニメ背景美術の温もりを加えます。', tag: 'hand-painted poster-color background art', svg: miniSvg('<rect x="2.5" y="4" width="15" height="12" rx="1.2"/><path d="M4 13l4-4 3 3 3-3 2 2M6.5 7.5h3"/>') },
        { id: 'tx5', label: 'おくれ毛・自然な乱れ髪', desc: '完璧に揃いすぎたAI髪型を崩し、首元やこめかみの細いおくれ毛で自然な実在感を出します。', tag: 'natural stray hair wisps and imperfect loose flyaway strands', svg: miniSvg('<path d="M6 16c1.5-4.5 1-8 3-11.5M10 16.5c0-4 2.5-7 1-11.5M13.5 15.5c1-2.5 1.8-4.5 1-7.5"/>') },
        { id: 'tx6', label: '布の織り目・ステッチ糸', desc: '服の表面に生地の織り目や縫い目のステッチを控えめに描写し、衣装の安っぽさを防ぎます。', tag: 'subtle woven fabric grain, visible garment stitching seams, tactile cloth weave', svg: miniSvg('<rect x="3.5" y="3.5" width="13" height="13" rx="1.5"/><path d="M3.5 8h13M3.5 12h13M8 3.5v13M12 3.5v13" stroke-dasharray="1.8 1.6"/>') },
        { id: 'tx7', label: '金属のヘアライン・微細傷', desc: '鏡のようにピカピカすぎるCG金属を避け、使い込んだ微細な擦り傷とくすんだ鈍い反射を与えます。', tag: 'brushed metal patina with fine hairline scratches and restrained matte reflections', svg: miniSvg('<rect x="3.5" y="4" width="13" height="12" rx="1.5"/><path d="M5.5 7.5l9-1.5M5 10.5l10-1.2M6 13.5l8.5-1.5"/>') },
        { id: 'tx8', label: '塗りムラ・筆の塗り残し', desc: 'ところどころ絵具の濃度ムラや小さな白残しを残し、人が手で描いたイラスト特有の呼吸感を出します。', tag: 'subtle human hand-painted color unevenness and tiny raw paper edge skips', svg: miniSvg('<path d="M4 6.5c3-1.5 8.5-.5 12-1M3.5 10.5c4 1 9-.8 13-.5M4.5 14c3-.8 7.5.5 11-.8" stroke-width="2" opacity="0.7"/><circle cx="12.5" cy="9.5" r="1.2" fill="currentColor" stroke="none" opacity="0.35"/>') },
        { id: 'tx9', label: '空気の塵・生活感のディテール', desc: '光に浮かぶ微細なほこりや机・床の小さな使用感など、作り物っぽさを消すさりげない日常感を加えます。', tag: 'lived-in everyday imperfections, subtle dust motes in light, organic surface wear', svg: miniSvg('<path d="M3 16l10-12"/><circle cx="13.5" cy="11.5" r="0.9" fill="currentColor" stroke="none"/><circle cx="10.5" cy="13.5" r="0.7" fill="currentColor" stroke="none"/><circle cx="15.5" cy="8" r="0.7" fill="currentColor" stroke="none"/><circle cx="7.5" cy="9.5" r="0.8" fill="currentColor" stroke="none"/>') },
        { id: 'tx10', label: '左右のわずかな非対称性', desc: '左右コピーのような不自然な対称感を避け、髪・襟・表情に人間らしい自然な揺らぎを持たせます。', tag: 'natural subtle asymmetry in posture, collar folds, and hair fall, unpolished candid charm', svg: miniSvg('<line x1="10" y1="3" x2="10" y2="17" stroke-dasharray="1.6 1.6" opacity="0.45"/><path d="M4 13c1.5-5 4-7 6-7M10 6c2 0 4.5 2.5 5.5 7.5"/>') }
      ]
    },
    style: {
      name: '塗り・画風',
      multi: false,
      items: [
        { id: 'st1', label: '2階調パキッとアニメ塗り', swatch: 'linear-gradient(135deg,#60a5fa 50%,#1e40af 50%)', svg: miniSvg('<circle cx="10" cy="10" r="6.5"/><path d="M10 3.5a6.5 6.5 0 0 1 0 13z" fill="currentColor" opacity="0.45" stroke="none"/>'), presetLine: 'lw4', presetFinish: [], desc: 'グラデーションを抑え、光と影の境界をくっきり2段階で塗り分けたテレビアニメ調です。（設定画・立ち絵向け）', tag: 'flat two-tone cel shading with hard crisp shadow edges, crisp flat cel boundaries, clean anime broadcast aesthetic', tagSdxl: 'anime style, flat cel shading, crisp lineart, hard shadows' },
        { id: 'st2', label: 'ラノベ表紙・透明感', swatch: 'linear-gradient(135deg,#f472b6,#818cf8)', svg: miniSvg('<circle cx="10" cy="10" r="6.5"/><circle cx="7.5" cy="7.5" r="2.2" fill="currentColor" opacity="0.25" stroke="none"/><path d="M11.5 4.2a6 6 0 0 1 3.8 9" opacity="0.5"/>'), presetLine: 'lw4', presetFinish: [], desc: '水彩のような透明感のある肌と繊細な瞳のハイライトを備えた華やかな商業イラスト調です。（迷ったらこれ）', tag: 'Japanese light novel cover illustration, luminous watercolor-like skin gradients, delicate colored highlights in eyes, soft atmospheric depth', tagSdxl: 'light novel illustration, cel shading with soft gradients, translucent skin, detailed eyes' },
        { id: 'st3', label: '重厚ゲーム・劇的陰影', swatch: 'linear-gradient(135deg,#f59e0b,#7c3aed)', svg: miniSvg('<circle cx="10" cy="10" r="6.5"/><path d="M8.5 3.7a6.5 6.5 0 0 1 1.5 12.6z" fill="currentColor" opacity="0.6" stroke="none"/><path d="M4.5 6.5a6.5 6.5 0 0 0 0 7" stroke-width="2"/>'), presetLine: '', presetFinish: [], desc: '明暗のコントラストと力強いリムライト、質感の描き込みを重視した迫力のある一枚絵向け画風です。', tag: 'high-contrast digital gouache splash art, bold directional rim lighting, rich painterly brushwork on armor and cloth, dramatic chiaroscuro', tagSdxl: 'game splash art, dramatic lighting, painterly, high contrast' },
        { id: 'st4', label: '油彩厚塗り・筆跡強調', swatch: 'linear-gradient(135deg,#78350f,#1e293b)', svg: miniSvg('<circle cx="10" cy="10" r="6.5"/><path d="M6 8l4-2 4 3M5.5 12l5-2 4.5 2.5" stroke-width="1.8" opacity="0.65"/>'), presetLine: 'lw2', presetFinish: ['fn1'], desc: '油絵具の厚みやナイフの筆跡をわざと残し、AI特有のツルツル感を消す重厚なアナログ画風です。', tag: 'oil painting with thick visible impasto brushstrokes and palette knife textures, muted earthy color harmony, unpolished traditional canvas feel', tagSdxl: 'impasto, oil painting, painterly, visible brushstrokes, muted colors' },
        { id: 'st5', label: '透明水彩・にじみ表現', swatch: 'linear-gradient(135deg,#bae6fd,#fbcfe8)', svg: miniSvg('<circle cx="10" cy="10" r="6.5" stroke-dasharray="3 1.5"/><circle cx="11" cy="11" r="3.5" fill="currentColor" opacity="0.2" stroke="none"/>'), presetLine: 'lw2', presetFinish: ['fn1'], desc: '水彩紙の上で絵具が自然に滲み、白い紙の塗り残しを活かした優しく繊細なアナログ画風です。', tag: 'traditional transparent watercolor illustration, organic wet-on-wet pigment bleeds, uncolored white paper highlights, soft pastel washes', tagSdxl: 'watercolor (medium), pastel colors, soft edges, wet-on-wet' },
        { id: 'st6', label: '90年代レトロセル画', swatch: 'linear-gradient(135deg,#fb923c,#475569)', svg: miniSvg('<rect x="3" y="4" width="14" height="12" rx="1.5" opacity="0.5"/><circle cx="10" cy="10" r="4"/><path d="M10 6a4 4 0 0 1 0 8z" fill="currentColor" opacity="0.4" stroke="none"/>'), presetLine: 'lw4', presetFinish: ['fn2'], desc: '少し乾いた色調とアナログフィルムの空気感、背景の手描き絵具感が特徴の懐かしいセルアニメ調です。', tag: '1990s theatrical anime cel aesthetic, slightly muted analog color palette, hand-painted gouache background feel, subtle vintage halation', tagSdxl: '1990s (style), retro artstyle, cel shading, anime screencap' },
        { id: 'st7', label: 'モノクロ漫画・ペン画', swatch: 'linear-gradient(135deg,#ffffff 50%,#0f172a 50%)', svg: miniSvg('<circle cx="10" cy="10" r="6.5"/><path d="M11 4.5l4 4M10 6.5l5 5M9.5 9l4.5 4.5M10 12l2.5 2.5" opacity="0.7"/>'), presetLine: 'lw3', presetFinish: [], desc: '黒インクのGペン主線とスクリーントーン、斜線ハッチングで構成する本格的な白黒漫画調です。', tag: 'black and white Japanese manga manuscript, stark monochrome ink contrast, hand-drawn crosshatching and screentone dots', tagSdxl: 'monochrome, manga (style), greyscale, screentones, ink' },
        { id: 'st8', label: '主線なし・絵本フラット', swatch: 'linear-gradient(135deg,#34d399 50%,#fbbf24 50%)', svg: miniSvg('<circle cx="10" cy="10" r="6.5" fill="currentColor" opacity="0.25" stroke="none"/><circle cx="12" cy="11" r="4" fill="currentColor" opacity="0.3" stroke="none"/>'), presetLine: 'lw1', presetFinish: ['fn3'], desc: '黒い輪郭線をなくし、色の面の重なりと印刷の風合いだけで見せるおしゃれな絵本・デザイン風です。', tag: 'lineless flat gouache storybook illustration, bold geometric color blocks, minimal shading, matte tactile print feel', tagSdxl: 'lineless, flat color, storybook illustration, vector art' },
        { id: 'st9', label: '鉛筆・水彩スケッチ', swatch: 'linear-gradient(135deg,#e2e8f0,#94a3b8)', svg: miniSvg('<circle cx="10" cy="10" r="6.2" stroke-dasharray="4 1.5"/><path d="M4.5 14.5l11-9" opacity="0.55"/>'), presetLine: 'lw2', presetFinish: ['fn1'], desc: 'ラフな鉛筆の描き線と淡い水彩のウォッシュを残した、手描きイラスト集のような温かみのある画風です。', tag: 'loose hand-drawn graphite pencil sketch with light translucent watercolor washes, visible construction lines and rough paper texture', tagSdxl: 'sketch, graphite (medium), watercolor wash, rough lineart' },
        { id: 'st10', label: '太線ポップ・コミック', swatch: 'linear-gradient(135deg,#ef4444 50%,#facc15 50%)', svg: miniSvg('<circle cx="10" cy="10" r="6.5" stroke-width="2.2"/><circle cx="12" cy="9" r="1.2" fill="currentColor" stroke="none"/><circle cx="13.5" cy="12" r="1.2" fill="currentColor" stroke="none"/>'), presetLine: 'lw3', presetFinish: ['fn3'], desc: '太い黒インクの影（ベタ）と網点ドット、鮮やかなポップ配色で描くアメコミ・グラフィック調です。', tag: 'bold western comic book ink art, heavy black ink shadows, graphic halftone dot shading, dynamic high-saturation pop palette', tagSdxl: 'comic style, heavy black ink, halftone dots, pop art' },
        { id: 'st11', label: '透明感・学園クリア調', swatch: 'linear-gradient(135deg,#38bdf8,#e0f2fe)', svg: miniSvg('<circle cx="10" cy="10" r="6.5"/><circle cx="7.5" cy="7.5" r="2" fill="currentColor" opacity="0.25" stroke="none"/><path d="M13 3.5l1 2 2 1-2 1-1 2-1-2-2-1 2-1z" fill="currentColor" stroke="none" opacity="0.6"/>'), presetLine: 'lw4', presetFinish: [], desc: '澄んだ青空のような透明感、柔らかな2値セル影、カラー主線が特徴の爽やかな学園イラスト調です。[SVG最適]', tag: 'digital anime illustration, clean colored lineart, youthful balanced proportions, expressive eyes, soft two-tone cel shading, clear pastel-tinted palette, gentle natural daylight', tagSdxl: 'anime style, clean colored lineart, soft two-tone cel shading, pastel palette' },
        { id: 'st12', label: '黒ベタ×赤グラフィック調', swatch: 'linear-gradient(135deg,#dc2626 45%,#0f172a 55%)', svg: miniSvg('<circle cx="10" cy="10" r="6.5" stroke-width="2"/><path d="M10 3.5a6.5 6.5 0 0 1 0 13z" fill="currentColor" opacity="0.85" stroke="none"/><path d="M3 16l14-12" opacity="0.5"/>'), presetLine: 'lw3', presetFinish: [], desc: '鋭い角張った線と大胆な黒ベタの2値影、深紅(#D91E2B)の差し色で構成するポスター調です。[SVG最適]', tag: 'stylish graphic anime art, sharp angular ink lineart, sleek tall proportions, hard-edged two-tone cel shading, bold black ink blocks, vivid crimson accent (#D91E2B), high contrast', tagSdxl: 'stylish graphic anime, sharp ink lineart, bold black ink blocks, crimson accent, high contrast' },
        { id: 'st13', label: '星辰ハイエンドゲーム調', swatch: 'linear-gradient(135deg,#6366f1,#f43f5e)', svg: miniSvg('<circle cx="10" cy="10" r="6.5"/><circle cx="7.5" cy="7.5" r="1.4" fill="currentColor" stroke="none"/><circle cx="14" cy="5.5" r="1.1" fill="currentColor" stroke="none"/><path d="M4 13a6.5 6.5 0 0 0 12 0" opacity="0.45"/>'), presetLine: '', presetFinish: [], desc: '宝石のように緻密な多層瞳と、セル塗り×金属厚塗りを融合させた高精細ゲームスチル調です。[SVG工夫可]', tag: 'high-end game splash art, fine sharp lineart, sleek tall proportions, jewel-like layered eyes, hybrid cel and painterly shading, silk and gold metallic textures, deep contrast, strong rim light', tagSdxl: 'game splash art, jewel eyes, hybrid cel painterly shading, metallic textures, strong rim light' },
        { id: 'st14', label: '王道ファンタジーRPG調', swatch: 'linear-gradient(135deg,#0ea5e9,#fde047)', svg: miniSvg('<circle cx="10" cy="10" r="6.5"/><path d="M10 4v2m0 8v2M4 10h2m8 0h2" opacity="0.6"/><circle cx="8" cy="8" r="2.2" fill="currentColor" opacity="0.2" stroke="none"/>'), presetLine: 'lw4', presetFinish: [], desc: '繊細な主線と豊かなグラデーション、マットな空と雲の背景美術が映える王道RPG調です。[SVG工夫可]', tag: 'high-fantasy RPG illustration, delicate refined lineart, graceful tall proportions, luminous detailed eyes, layered soft gradient shading, matte painted sky backdrop, bright atmospheric light', tagSdxl: 'fantasy RPG illustration, delicate lineart, soft gradient shading, matte sky backdrop' },
        { id: 'st15', label: 'シネマティック現代異能調', swatch: 'linear-gradient(135deg,#06b6d4,#1e293b)', svg: miniSvg('<circle cx="10" cy="10" r="6.5"/><path d="M11 3.6a6.5 6.5 0 0 1 0 12.8z" fill="currentColor" opacity="0.55" stroke="none"/><path d="M3.5 10h13" opacity="0.35"/>'), presetLine: 'lw3', presetFinish: [], desc: '鋭利な主線と強烈なリムライト、深い被写界深度で描く劇場版アクションアニメ調です。[SVG工夫可]', tag: 'cinematic action anime art, crisp sharp lineart, poised athletic proportions, crisp cel shading, heavy dramatic chiaroscuro, intense rim light, deep depth of field', tagSdxl: 'cinematic action anime, sharp lineart, crisp cel shading, intense rim light, depth of field' },
        { id: 'st16', label: 'ダークオカルト都市調', swatch: 'linear-gradient(135deg,#334155,#020617)', svg: miniSvg('<circle cx="10" cy="10" r="6.5"/><path d="M7 4a6.5 6.5 0 0 1 3 12.5z" fill="currentColor" opacity="0.75" stroke="none"/>'), presetLine: 'lw3', presetFinish: [], desc: 'キアロスクーロの徹底的な黒ベタと冷たい低彩度トーン、鋭い蒼白ハイライトの都市オカルト調です。[SVG最適]', tag: 'dark urban occult illustration, crisp angular ink lineart, slim realistic proportions, hard-edged chiaroscuro shading, deep solid black shadows, cool muted palette, stark pale highlights', tagSdxl: 'dark urban occult, chiaroscuro, deep black shadows, cool muted palette' },
        { id: 'st17', label: 'ヒロイック武人アクション調', swatch: 'linear-gradient(135deg,#b45309,#451a03)', svg: miniSvg('<circle cx="10" cy="10" r="6.5" stroke-width="1.8"/><path d="M5 14l10-8M11 4a6.2 6.2 0 0 1 4.5 9.5" opacity="0.65"/>'), presetLine: 'lw3', presetFinish: [], desc: '堂々とした英雄的骨格と金属の鋭い反射光、布の深い陰影が映える歴史アクション調です。[SVG不向き]', tag: 'heroic historical action art, bold varied ink lineart, powerful 7-head proportions, sharp metallic specular highlights, deep fabric fold shadows, high-contrast shading, dynamic rim light', tagSdxl: 'heroic action art, metallic specular highlights, high-contrast shading, rim light' },
        { id: 'st18', label: 'ラノベ挿絵・軽快ペン調', swatch: 'linear-gradient(135deg,#f9a8d4,#bae6fd)', svg: miniSvg('<circle cx="10" cy="10" r="6.5"/><path d="M6 14.5l8-9" opacity="0.4"/><circle cx="7.5" cy="7.5" r="2" fill="currentColor" opacity="0.25" stroke="none"/>'), presetLine: 'lw2', presetFinish: ['fn1'], desc: 'ペン＆鉛筆調の軽快な線とシャープな影・柔らかなぼかしを両立した学園都市ラノベ挿絵調です。[SVG最適]', tag: 'light novel illustration, crisp pencil-and-ink lineart, agile teen proportions, clean soft-gradient cel shading, natural restrained highlights, grounded urban lighting', tagSdxl: 'light novel illustration, pencil and ink lineart, soft-gradient cel shading' },
        { id: 'st19', label: 'ヴィジュアルノベル・黄昏スチル調', swatch: 'linear-gradient(135deg,#f59e0b,#312e81)', svg: miniSvg('<circle cx="10" cy="10" r="6.5"/><path d="M3 13.5h14" opacity="0.45"/><path d="M11 3.8a6.2 6.2 0 0 1 3.5 9.5" opacity="0.6"/>'), presetLine: 'lw4', presetFinish: [], desc: '端正な輪郭線と黄昏・夜の環境光が溶け合う、文学的余韻のあるヴィジュアルノベル調です。[SVG工夫可]', tag: 'narrative visual novel art, crisp refined lineart, poised realistic proportions, crisp shadows with nuanced gradients, rich matte background painting, serene twilight contrast', tagSdxl: 'visual novel art, refined lineart, nuanced gradients, matte background, twilight contrast' },
        { id: 'st20', label: '2Dピクセル調（16bitドット絵）', swatch: 'linear-gradient(135deg,#22c55e,#1e3a8a)', svg: miniSvg('<rect x="4" y="4" width="4" height="4" fill="currentColor" stroke="none"/><rect x="8" y="4" width="4" height="4" fill="currentColor" opacity="0.6" stroke="none"/><rect x="12" y="4" width="4" height="4" fill="currentColor" stroke="none"/><rect x="4" y="8" width="4" height="4" fill="currentColor" opacity="0.6" stroke="none"/><rect x="8" y="8" width="4" height="4" fill="currentColor" stroke="none"/><rect x="12" y="8" width="4" height="4" fill="currentColor" opacity="0.6" stroke="none"/><rect x="4" y="12" width="4" height="4" fill="currentColor" stroke="none"/><rect x="8" y="12" width="4" height="4" fill="currentColor" opacity="0.6" stroke="none"/><rect x="12" y="12" width="4" height="4" fill="currentColor" stroke="none"/>'), presetLine: '', presetFinish: [], desc: 'ゲーム素材に最適な16bitドット絵調。輪郭と限られた色数でくっきり描きます。[SVG最適]', tag: 'crisp 16-bit 2D pixel art game sprite, limited color palette, clean dark pixel outlines, sharp blocky pixels, retro RPG aesthetic', tagSdxl: 'pixel art, 16-bit, game sprite, limited palette, crisp pixel outline, retro rpg' },
        { id: 'st21', label: 'HD-2D・現代ピクセル調', swatch: 'linear-gradient(135deg,#f59e0b,#0f172a)', svg: miniSvg('<rect x="3.5" y="3.5" width="4" height="4" fill="currentColor" stroke="none"/><rect x="8" y="3.5" width="4" height="4" fill="currentColor" opacity="0.7" stroke="none"/><rect x="12.5" y="3.5" width="4" height="4" fill="currentColor" opacity="0.35" stroke="none"/><rect x="3.5" y="8" width="4" height="4" fill="currentColor" opacity="0.7" stroke="none"/><rect x="8" y="8" width="4" height="4" fill="currentColor" stroke="none"/><rect x="12.5" y="8" width="4" height="4" fill="currentColor" opacity="0.7" stroke="none"/><rect x="3.5" y="12.5" width="4" height="4" fill="currentColor" opacity="0.35" stroke="none"/><rect x="8" y="12.5" width="4" height="4" fill="currentColor" opacity="0.7" stroke="none"/><rect x="12.5" y="12.5" width="4" height="4" fill="currentColor" stroke="none"/>'), presetLine: '', presetFinish: [], desc: '現代インディーゲーム風の精細ドット絵。ディザリングと鮮やかな配色で立体感を出します。[SVG工夫可]', tag: 'modern high-bit 2D pixel art character sprite, crisp pixel clusters, refined dithering shading, vibrant indie game aesthetic, sharp blocky edges', tagSdxl: 'pixel art, modern indie game sprite, detailed dithering, crisp edges' }
      ]
    },
    sheetMode: {
      name: 'シート形式(Step1)',
      multi: false,
      items: [
        { id: 'sm1', label: '正面立ち絵（1体のみ）', svg: '<svg viewBox="0 0 24 24" class="w-4 h-4 shrink-0" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="6" r="2.5"/><path d="M9 11h6l-1 6h-4l-1-6z"/><path d="M10 17v4m4-4v4"/></svg>', tag: 'single character, one full-body standing figure only, front view, facing the camera directly, straight posture, direct eye contact', desc: '正面を向いた全身立ち絵1体。キャラの基本デザイン確認に最適です。' },
        { id: 'sm2', label: '三面図（前・横・後）', svg: '<svg viewBox="0 0 24 24" class="w-4 h-4 shrink-0" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="5" cy="7" r="1.8"/><path d="M3.5 11h3v8h-3z"/><circle cx="12" cy="7" r="1.8"/><path d="M10.5 11h3v8h-3z"/><circle cx="19" cy="7" r="1.8"/><path d="M17.5 11h3v8h-3z"/></svg>', tag: 'character turnaround reference sheet, strictly three full-body views only (front view, side view, back view), standing straight, facing the camera directly, direct eye contact', desc: '前・横・後ろの3方向を並べ、衣装や背面の整合性を資料化します。' },
        { id: 'sm3', label: '立ち絵＋表情3種', svg: '<svg viewBox="0 0 24 24" class="w-4 h-4 shrink-0" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="7" cy="7" r="2"/><path d="M5 11h4v9H5z"/><rect x="14" y="4" width="6" height="4.5" rx="1"/><rect x="14" y="10" width="6" height="4.5" rx="1"/><rect x="14" y="16" width="6" height="4.5" rx="1"/></svg>', tag: 'character concept layout, one full-body standing figure on the left facing the camera directly, direct eye contact, three expression close-up portraits on the right (smiling, serious, surprised)', desc: '全身立ち絵の横に表情差分3つを並べる、設定資料の定番構成です。' },
        { id: 'sm4', label: '表情集のみ（6種）', svg: '<svg viewBox="0 0 24 24" class="w-4 h-4 shrink-0" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="2.5" y="4.5" width="5.5" height="6.5" rx="1"/><rect x="9.25" y="4.5" width="5.5" height="6.5" rx="1"/><rect x="16" y="4.5" width="5.5" height="6.5" rx="1"/><rect x="2.5" y="13" width="5.5" height="6.5" rx="1"/><rect x="9.25" y="13" width="5.5" height="6.5" rx="1"/><rect x="16" y="13" width="5.5" height="6.5" rx="1"/></svg>', tag: 'character expression sheet only, strictly 6 head-and-shoulders close-up portraits arranged in a clean 3x2 grid, consistent face and hair design, front view facing the camera, six distinct expressions (neutral, smiling, laughing, angry, sad, surprised)', desc: '顔アップの表情6種類をグリッド表示。キャラの感情幅を一覧できます。' },
        { id: 'sm5', label: 'ゲーム立ち絵素材（切り抜き向け）', svg: '<svg viewBox="0 0 24 24" class="w-4 h-4 shrink-0" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="3" y="3" width="18" height="18" rx="2" stroke-dasharray="2.5 2"/><circle cx="12" cy="7.5" r="2.2"/><path d="M9 12h6l-1 5h-4l-1-5z"/><path d="M10.5 17v3m3-3v3"/></svg>', tag: 'game character standing portrait asset, single full-body figure centered, isolated on a pure flat solid white background, crisp outer cutout edges, zero cast shadow on background, visual novel ready', desc: '白背景で輪郭がくっきりした立ち絵。ノベルゲームや切り抜き素材向けです。' },
        { id: 'sm6', label: 'スプライトシート（待機・歩行）', svg: '<svg viewBox="0 0 24 24" class="w-4 h-4 shrink-0" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="2" y="5" width="20" height="14" rx="1.5"/><path d="M7 5v14M12 5v14M17 5v14" opacity="0.45"/><circle cx="4.5" cy="9" r="1"/><circle cx="9.5" cy="9" r="1"/><circle cx="14.5" cy="9" r="1"/><circle cx="19.5" cy="9" r="1"/></svg>', tag: '2D game character sprite sheet, strictly 4 evenly spaced full-body animation frames in a single horizontal row (idle, walk step 1, walk neutral, walk step 2), consistent scale and flat ground baseline, isolated on a pure solid flat white background, zero overlapping parts', desc: '待機・歩行の4コマを横並びにした2Dゲーム用アニメーション資料です。' },
        { id: 'sm7', label: 'ゲームUIアイコン（顔・胸像）', svg: '<svg viewBox="0 0 24 24" class="w-4 h-4 shrink-0" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="4" y="4" width="16" height="16" rx="3"/><circle cx="12" cy="10.5" r="3"/><path d="M7.5 18.5c1-2.5 8-2.5 9 0"/></svg>', tag: 'square game dialogue UI avatar icon, centered head-and-shoulders bust portrait, bold readable silhouette, isolated on a pure flat solid white background, zero cast shadow', desc: '会話ウィンドウ用の顔〜胸像アイコン。小サイズでも見分けやすい構図です。' }
      ]
    },
    composition: {
      name: '構図・アングル',
      multi: true,
      exclusiveGroups: [
        ['cp1', 'cp2', 'cp3', 'cp4', 'cp11', 'cp12'],
        ['cp15', 'cp5', 'cp16', 'cp9'],
        ['cp6', 'cp7', 'cp17', 'cp18']
      ],
      items: [
        { id: 'cp1', label: '全身（足先まで）', svg: bgSvg('<circle cx="12" cy="7.2" r="1.6" fill="currentColor" stroke="none"/><path d="M12 9v5m-2.5-3.5l2.5 1 2.5-1M12 14l-2 4.5M12 14l2 4.5"/>'), tag: 'full body', desc: '頭からつま先まで映し、衣装や靴・全体のシルエットをしっかり見せます。' },
        { id: 'cp2', label: '膝上（ガンマン構図）', svg: bgSvg('<circle cx="12" cy="8" r="2" fill="currentColor" stroke="none"/><path d="M9 12h6l-.8 7.5H9.8L9 12z"/>'), tag: 'cowboy shot, knees up', desc: '膝から上を切り取る定番構図。動きや腰の装備と表情を両立できます。' },
        { id: 'cp3', label: '腰上（バストアップ）', svg: bgSvg('<circle cx="12" cy="9.5" r="2.4" fill="currentColor" stroke="none"/><path d="M8 14.5h8v5.5H8z"/>'), tag: 'upper body', desc: '腰から上のバストアップ。表情と手元の仕草をバランス良く伝えられます。' },
        { id: 'cp4', label: '顔アップ（アイコン向け）', svg: bgSvg('<circle cx="12" cy="11.5" r="3.8"/><path d="M7.5 20c1.2-2.2 7.8-2.2 9 0"/>'), tag: 'portrait, face close-up', desc: '顔を大きく映し、アイコンや瞳・感情の繊細な表現を主役にします。' },
        { id: 'cp5', label: '斜め前（自然な立体感）', svg: bgSvg('<path d="M5 17l7-10 7 10" opacity="0.4"/><circle cx="12" cy="12" r="2.2" fill="currentColor" stroke="none"/>'), tag: 'three-quarter view', desc: '少し斜めから見て顔や体に立体感を出す、最も自然で映えやすい向きです。' },
        { id: 'cp6', label: 'あおり・見上げ（威厳）', svg: bgSvg('<path d="M4 18h16" opacity="0.35"/><path d="M12 17V7m0 0l-3.5 3.5M12 7l3.5 3.5"/>'), tag: 'low-angle shot, from below, dramatic upward perspective', desc: '下から見上げる角度で、威厳・頼もしさ・背の高さや迫力を強調します。' },
        { id: 'cp7', label: '俯瞰・見下ろし（全体）', svg: bgSvg('<path d="M4 7h16" opacity="0.35"/><path d="M12 7v10m0 0l-3.5-3.5M12 17l3.5-3.5"/>'), tag: 'high-angle shot, from above, bird-eye perspective', desc: '上から見下ろす角度で、可愛らしさや周囲の配置・状況を見やすくします。' },
        { id: 'cp8', label: 'ダッチアングル（傾き）', svg: '<svg viewBox="0 0 24 24" class="w-4 h-4 shrink-0" fill="none" stroke="currentColor" stroke-width="1.6"><rect x="5" y="5" width="14" height="14" rx="2" transform="rotate(-15 12 12)"/><line x1="6" y1="15" x2="18" y2="11" opacity="0.5"/></svg>', tag: 'dutch angle, tilted frame, dynamic tension', desc: 'カメラを少し傾けて緊張感や勢いを生む、アクションや不穏な場面向きです。' },
        { id: 'cp9', label: '見返り（振り向き）', svg: bgSvg('<circle cx="10" cy="10" r="2" fill="currentColor" stroke="none"/><path d="M8 17a5 5 0 0 1 6-8h2m0 0l-2-2m2 2l-2 2"/>'), tag: 'looking back, over the shoulder', desc: '背中側から振り向くポーズで、視線の強さや物語の余韻を感じさせます。' },
        { id: 'cp10', label: '窓枠・額縁フレーミング', svg: bgSvg('<rect x="6.5" y="6.5" width="11" height="11" rx="1" stroke-dasharray="2 1.5"/><circle cx="12" cy="11" r="1.8" fill="currentColor" stroke="none"/><path d="M9.5 16.5c0-1.5 1.1-2.3 2.5-2.3s2.5.8 2.5 2.3"/>'), tag: 'frame-within-a-frame composition, framed by window or doorway', desc: '窓や扉で画面内に額縁を作り、視線を自然とキャラへ誘導します。' },
        { id: 'cp11', label: '超接写（目元・口元）', svg: bgSvg('<path d="M5 12s3-3.5 7-3.5 7 3.5 7 3.5-3 3.5-7 3.5-7-3.5-7-3.5z"/><circle cx="12" cy="12" r="2" fill="currentColor" stroke="none"/>'), tag: 'extreme close-up, intense focus on eyes and expression', desc: '目元や口元に極端に迫り、感情の高まりや緊迫感を強く印象付けます。' },
        { id: 'cp12', label: '広大情景＋小キャラ', svg: bgSvg('<path d="M3 15l5-4 4 3 5-5 4 6" opacity="0.45"/><circle cx="12" cy="15.5" r="1.1" fill="currentColor" stroke="none"/><path d="M12 16.6v2.2"/>'), tag: 'wide shot, scenic view, character shown small in vast landscape', desc: '風景を大きく見せてキャラを小さく置く、旅や壮大な世界観向けの引き絵です。' },
        { id: 'cp13', label: '肩越し・主観視点(POV)', svg: bgSvg('<path d="M3 19c1-3 3.5-4.5 6-4.5" stroke-width="2.4" opacity="0.5"/><circle cx="15" cy="9.5" r="2" fill="currentColor" stroke="none"/><path d="M12.5 16c0-1.6 1.1-2.6 2.5-2.6s2.5 1 2.5 2.6"/>'), tag: 'over-the-shoulder shot, immersive pov perspective', desc: '肩越しや一人称の視点で、その場に居合わせる没入感を演出します。' },
        { id: 'cp14', label: '逆光シルエット構図', svg: bgSvg('<circle cx="12" cy="9" r="5" fill="currentColor" opacity="0.18" stroke="none"/><circle cx="12" cy="10" r="2" fill="currentColor" stroke="none"/><path d="M8.5 19c0-2.2 1.5-3.5 3.5-3.5s3.5 1.3 3.5 3.5"/>'), tag: 'dramatic silhouette framing, strong backlighting', desc: '強い逆光で輪郭を浮かび上がらせ、ドラマチックで印象的な絵にします。' },
        { id: 'cp15', label: '真正面（フロントビュー）', svg: bgSvg('<circle cx="12" cy="9.5" r="2.6" fill="currentColor" stroke="none"/><path d="M8 19c0-2.6 1.8-4.2 4-4.2s4 1.6 4 4.2"/><line x1="12" y1="4" x2="12" y2="20" opacity="0.25" stroke-dasharray="1.5 1.5"/>'), tag: 'front view, straight-on shot, facing directly toward camera, symmetrical front framing', desc: '真正面から真っ直ぐ捉え、対称性や真っ直ぐな存在感を強調します。' },
        { id: 'cp16', label: '横顔（サイドプロファイル）', svg: bgSvg('<path d="M9.5 6.5c2.2 0 4 1.6 4 3.8 0 .8-.3 1.4-.7 1.8l1.2 1.2-1.4.4c-.1 1.3-.9 2.3-2.3 2.5" /><path d="M8.5 19.5c.4-2 1.5-3.3 3.2-3.6"/>'), tag: 'side profile view, character facing sideways', desc: '横顔を美しく見せる角度で、静けさや物思いにふける雰囲気が出ます。' },
        { id: 'cp17', label: '真上俯瞰（バードアイ）', tag: "bird's-eye view, top-down", desc: '真上から見下ろす大胆な角度。寝転びシーンや地面の模様を活かします。' },
        { id: 'cp18', label: '真下煽り（ワームアイ）', tag: "worm's-eye view, extreme low angle", desc: '地面スレスレから見上げ、圧倒的な迫力や高さを誇張する角度です。' }
      ]
    },
    gender: {
      name: '性別（1人固定）',
      multi: false,
      items: [
        { id: 'gd1', label: '女性', tag: '1girl' },
        { id: 'gd2', label: '男性', tag: '1boy' },
        { id: 'gd3', label: 'その他・中性的', tag: '1other' }
      ]
    },
    hairColor: {
      name: '髪色',
      multi: false,
      items: [
        { id: 'hc1', label: '銀髪', swatch: '#E2E8F0', tag: 'silver hair' },
        { id: 'hc2', label: '金髪', swatch: '#FACC15', tag: 'blonde hair' },
        { id: 'hc3', label: '黒髪', swatch: '#1E293B', tag: 'black hair' },
        { id: 'hc4', label: '濃紫', swatch: '#581C87', tag: 'dark purple hair' },
        { id: 'hc7', label: '茶髪', swatch: '#78350F', tag: 'brown hair' },
        { id: 'hc8', label: '赤髪', swatch: '#DC2626', tag: 'red hair' },
        { id: 'hc9', label: '青髪', swatch: '#2563EB', tag: 'blue hair' },
        { id: 'hc10', label: '水色', swatch: '#38BDF8', tag: 'light blue hair' },
        { id: 'hc11', label: '緑・翠', swatch: '#16A34A', tag: 'green hair' },
        { id: 'hc12', label: 'ピンク', swatch: '#F472B6', tag: 'pink hair' },
        { id: 'hc13', label: '白髪', swatch: '#F8FAFC', tag: 'white hair' },
        { id: 'hc5', label: 'グラデーション', swatch: 'linear-gradient(135deg,#818cf8,#f472b6)', tag: 'gradient hair' },
        { id: 'hc6', label: 'インナーカラー', swatch: 'linear-gradient(135deg,#1e293b,#38bdf8)', tag: 'multicolored hair, inner color' }
      ]
    },
    hairColorPattern: {
      name: '髪色の塗り分け（3軸目②）',
      multi: false,
      items: [
        { id: 'hcp_inner', label: 'インナーカラー', tag: 'inner color', desc: '髪の内側や襟足だけに差し色を入れ、さりげないお洒落さを出します。' },
        { id: 'hcp_ombre', label: '毛先グラデ', tag: 'ombre hair', desc: '毛先にかけて別の色へ変化させ、幻想的で華やかな印象を作ります。' },
        { id: 'hcp_streaks', label: 'メッシュ', tag: 'hair streaks', desc: '部分的な筋状の差し色で、個性やスポーティ・クールさを加えます。' },
        { id: 'hcp_split', label: '左右ツートン', tag: 'split-color hair', desc: '左右で髪色を分ける大胆なツートン。キャラの二面性や一発識別向きです。' },
        { id: 'hcp_peekaboo', label: '耳掛け差し色', tag: 'peekaboo highlights', desc: '耳にかけた時だけ覗く差し色で、上品なアクセントを添えます。' }
      ]
    },
    hairSheen: {
      name: '髪の反射・質感（3軸目③）',
      multi: false,
      items: [
        { id: 'hsh_glossy', label: '艶（グロス）', tag: 'glossy hair', desc: '天使の輪がくっきり映る艶やかな髪で、華やかさと清潔感を出します。' },
        { id: 'hsh_matte', label: 'マット（落ち着いた）', tag: 'matte hair', desc: '過度なテカリを抑えた落ち着いた質感で、水彩や日常絵に馴染みます。' },
        { id: 'hsh_translucent', label: '透け感', tag: 'translucent hair', desc: '逆光で毛先が透けて見える繊細な描写で、透明感を高めます。' },
        { id: 'hsh_iridescent', label: '偏光ツヤ', tag: 'iridescent sheen', desc: '角度で虹色っぽく光る偏光ツヤ。ファンタジーや宝石風の髪向きです。' }
      ]
    },
    hairSide: {
      name: '左右指定 [L/R]（画面基準）',
      multi: false,
      items: [
        { id: 'hs_left', label: '画面左側 (viewer left)', tag: "viewer's left" },
        { id: 'hs_right', label: '画面右側 (viewer right)', tag: "viewer's right" }
      ]
    },
    hairLength: {
      name: '髪型：長さ・ベース',
      multi: false,
      items: [
        { id: 'hl1', label: '丸刈り・坊主', tag: 'buzz cut', svg: hairSvg('', 'M11.5 16c0-4 3-6.5 6.5-6.5s6.5 2.5 6.5 6.5c-1.5-2-3.5-3-6.5-3s-5 1-6.5 3z') },
        { id: 'hl2', label: '軽快ショート', tag: 'pixie cut', svg: hairSvg('M10.5 18c0-6 3-9.5 7.5-9.5s7.5 3.5 7.5 9.5l-1.5 1-1-3h-10l-1 3z', 'M11.5 14c1.5-3.5 4.5-4.5 6.5-4.5 3 0 5.5 1.5 6.5 4.5-2-1-4-1.5-6.5-1.5s-4.5.5-6.5 1.5z') },
        { id: 'hl3', label: 'マッシュ', tag: 'bowl cut', svg: hairSvg('M10 18c0-6.5 3.5-10 8-10s8 3.5 8 10z', 'M10.5 15.5c1-4.5 3.5-6.5 7.5-6.5s6.5 2 7.5 6.5z') },
        { id: 'hl4', label: 'ツーブロック', tag: 'two-block haircut', svg: hairSvg('M11 19v-4h14v4z', 'M10.5 14c1-4 3.5-5.5 7.5-5.5s6.5 1.5 7.5 5.5c-2.5-1-5-1-7.5-1s-5 0-7.5 1z', '<path d="M11 15h1.5v4H11zm12.5 0H25v4h-1.5z" fill="#334155"/>') },
        { id: 'hl5', label: 'ウルフカット', tag: 'wolf cut', svg: hairSvg('M9.5 25l2-5c-1-3-1-11 6.5-11s7.5 8 6.5 11l2 5-3-2-1 2.5-4.5-1-4.5 1-1-2.5z', 'M11 15c1-4 3.5-5.5 7-5.5s6 1.5 7 5.5l-2-1.5-2 2-3-1.5-3 1.5-2-2z') },
        { id: 'hl6', label: 'マレット', tag: 'mullet', svg: hairSvg('M11 29l1-9h12l1 9-3.5-1.5L18 29l-3.5-1.5z', 'M11.5 14.5c1-3.5 3.5-5 6.5-5s5.5 1.5 6.5 5c-2-1-4-1.5-6.5-1.5s-4.5.5-6.5 1.5z') },
        { id: 'hl7', label: 'ボブ', tag: 'chin-length bob', svg: hairSvg('M10 23c0-9 2.5-14 8-14s8 5 8 14c-1.5.5-3 .5-4 0h-8c-1 .5-2.5.5-4 0z', 'M10.5 15c1-4 3.5-5.5 7.5-5.5s6.5 1.5 7.5 5.5c-1 2-1.5 5-1.5 7.5l-1.5-1c0-3-.5-5-1.5-6.5h-6c-1 1.5-1.5 3.5-1.5 6.5l-1.5 1c0-2.5-.5-5.5-1.5-7.5z') },
        { id: 'hl8', label: 'ぱっつんボブ', tag: 'blunt bob', svg: hairSvg('M9.5 23h17c0-9-2.5-14-8.5-14s-8.5 5-8.5 14z', 'M10 15c1-4 3.5-5.5 8-5.5s7 1.5 8 5.5l-.5 7h-2v-7h-11v7h-2z') },
        { id: 'hl9', label: '前下がりボブ', tag: 'A-line bob', svg: hairSvg('M10 20c0-7 3-11 8-11s8 4 8 11z', 'M10 25l1.5-10c1-3.5 3.5-5.5 6.5-5.5s5.5 2 6.5 5.5L26 25l-2.5-1.5-.5-7.5h-10l-.5 7.5z') },
        { id: 'hl10', label: '姫カット', tag: 'hime cut', svg: hairSvg('M9.5 33c0-14 2-24 8.5-24s8.5 10 8.5 24z', 'M10.5 22h3v-6.5h9V22h3c0-7-2-12.5-7.5-12.5S10.5 15 10.5 22z') },
        { id: 'hl11', label: 'クラゲヘア', tag: 'jellyfish cut', svg: hairSvg('M11.5 33l1.5-12h10l1.5 12-3-1-1.5 1-2-1.5-2 1.5-1.5-1z', 'M9.5 19c0-6 3-10 8.5-10s8.5 4 8.5 10c-2 1-4 1-5 0h-7c-1 1-3 1-5 0z') },
        { id: 'hl12', label: '肩〜鎖骨ミディアム', tag: 'shoulder-length hair', svg: hairSvg('M9.5 27c0-11 2.5-18 8.5-18s8.5 7 8.5 18c-2 1-4 1-5.5 0h-6c-1.5 1-3.5 1-5.5 0z', 'M10.5 15c1-4 3.5-5.5 7.5-5.5s6.5 1.5 7.5 5.5c-2.5-1-5-1.5-7.5-1.5s-5 .5-7.5 1.5z') },
        { id: 'hl13', label: 'ロング', tag: 'long hair', svg: hairSvg('M9 32c0-14 2.5-23 9-23s9 9 9 23z', 'M10 15.5c1-4.5 3.5-6 8-6s7 1.5 8 6c-2.5-1-5-1.5-8-1.5s-5.5.5-8 1.5z', '', 'M12 13.5c3.5-1 8.5-1 12 0') },
        { id: 'hl14', label: '腰までの超ロング', tag: 'waist-length hair', svg: hairSvg('M8.5 35c0-17 3-26 9.5-26s9.5 9 9.5 26z', 'M10 15.5c1-4.5 3.5-6 8-6s7 1.5 8 6c-2.5-1-5-1.5-8-1.5s-5.5.5-8 1.5z', '', 'M12 13.5c3.5-1 8.5-1 12 0') },
        { id: 'hl15', label: '床まで超ロング', tag: 'floor-length hair', svg: hairSvg('M7 36c0-18 4-27 11-27s11 9 11 27z', 'M10 15.5c1-4.5 3.5-6 8-6s7 1.5 8 6c-2.5-1-5-1.5-8-1.5s-5.5.5-8 1.5z') }
      ]
    },
    hairBangs: {
      name: '髪型：前髪・分け目',
      multi: false,
      items: [
        { id: 'hb1', label: 'ぱっつん前髪', tag: 'blunt bangs', svg: hairSvg('', 'M11 15.5c0-4 3-6 7-6s7 2 7 6H11z') },
        { id: 'hb2', label: '斜め流し前髪', tag: 'side-swept bangs', svg: hairSvg('', 'M11 16c0-4 3-6.5 7-6.5s7 2.5 7 6.5c-3.5 0-8.5-1.5-14 0z') },
        { id: 'hb3', label: 'カーテンバング', tag: 'curtain bangs', svg: hairSvg('', 'M11 18c0-5 3-8.5 7-8.5s7 3.5 7 8.5c-2.5-1-4.5-3.5-7-6-2.5 2.5-4.5 5-7 6z') },
        { id: 'hb4', label: 'シースルーバング（透け前髪）', tag: 'see-through bangs, wispy bangs' },
        { id: 'hb5', label: 'オン眉（短め不揃い）', tag: 'choppy baby bangs', svg: hairSvg('', 'M11 13.5c0-3 3-4 7-4s7 1 7 4l-2-1-2 1-3-1-3 1-2-1z') },
        { id: 'hb6', label: 'センターパート', tag: 'center part', svg: hairSvg('', 'M11 16.5c0-4.5 3-7 7-7v3c-2.5 0-4.5 1.5-7 4zm14 0c0-4.5-3-7-7-7v3c2.5 0 4.5 1.5 7 4z') },
        { id: 'hb7', label: '横分け', tag: 'side part', svg: hairSvg('', 'M11 16.5c0-4.5 2.5-7 5-7l1 2.5c-2 .5-4 2-6 4.5zm14 0c0-4.5-3.5-7-9-7l1 2.5c3.5.5 6 2 8 4.5z') },
        { id: 'hb8', label: 'オールバック', tag: 'slicked-back hair', svg: hairSvg('M11 13c0-3 3-4.5 7-4.5s7 1.5 7 4.5c-2-1.5-4.5-2-7-2s-5 .5-7 2z', '', '', 'M14 10.5c2.5-.5 5.5-.5 8 0') },
        { id: 'hb9', label: 'X字クロス前髪', tag: 'crossed bangs', svg: hairSvg('', 'M11 15c0-4 3-5.5 7-5.5s7 1.5 7 5.5l-4.5-1.5-2.5 4.5-2.5-4.5z') },
        { id: 'hb10', label: 'M字前髪', tag: 'M-shaped bangs', svg: hairSvg('', 'M11 15.5c0-4 3-6 7-6s7 2 7 6c-2-1-3.5-1-5-1l-2 3.5-2-3.5c-1.5 0-3 0-5 1z') },
        { id: 'hb11', label: '片目隠れ', tag: 'hair over one eye', svg: hairSvg('', 'M11 15c0-4 3-5.5 7-5.5s7 1.5 7 5.5v4.5c-2.5 0-5-1.5-6.5-4.5H11z') },
        { id: 'hb12', label: '両目隠れ（メカクレ）', tag: 'hair over eyes, covered eyes', svg: hairSvg('', 'M11 18.5c0-5 3-9 7-9s7 4 7 9l-2-1-2.5 1.5L18 17l-2.5 2-2.5-1.5z') }
      ]
    },
    hairArrange: {
      name: '髪型：結び方・アレンジ',
      multi: true,
      items: [
        { id: 'ha1', label: 'ポニーテール', tag: 'high ponytail', svg: hairSvg('M22 10c4-1 7 2 7 9s-1 10-3 12c-1-3-1-8-2-13z', 'M11.5 14c1.5-3 4-4.5 6.5-4.5s5 1.5 6.5 4.5z', '<circle cx="22" cy="10" r="1.5" fill="#f472b6"/>') },
        { id: 'ha2', label: 'ローポニー', tag: 'low ponytail', svg: hairSvg('M21 21c3 1 5 4 5 11l-3.5 1c-.5-4-1-8-2.5-11z', 'M11.5 14c1.5-3 4-4.5 6.5-4.5s5 1.5 6.5 4.5z', '<circle cx="21" cy="21" r="1.5" fill="#f472b6"/>') },
        { id: 'ha3', label: 'サイドテール', tag: 'side ponytail', svg: hairSvg('M24 14c3 1 5 5 5 13l-3 2c0-5-1-9-3-13z', 'M11.5 14c1.5-3 4-4.5 6.5-4.5s5 1.5 6.5 4.5z', '<circle cx="24" cy="14" r="1.5" fill="#f472b6"/>') },
        { id: 'ha4', label: 'ツインテール', tag: 'high twin tails', svg: hairSvg('M10 12c-4 1-6 6-6 16l3 2c0-6 1-11 3-15zm16 0c4 1 6 6 6 16l-3 2c0-6-1-11-3-15z', 'M11.5 14c1.5-3 4-4.5 6.5-4.5s5 1.5 6.5 4.5z', '<circle cx="10.5" cy="12" r="1.4" fill="#f472b6"/><circle cx="25.5" cy="12" r="1.4" fill="#f472b6"/>') },
        { id: 'ha5', label: 'ローツインテ', tag: 'low twin tails', svg: hairSvg('M10 20c-3 2-4 7-4 13l3 1c0-5 1-9 2-12zm16 0c3 2 4 7 4 13l-3 1c0-5-1-9-2-12z', 'M11.5 14c1.5-3 4-4.5 6.5-4.5s5 1.5 6.5 4.5z') },
        { id: 'ha6', label: 'ハーフアップ', tag: 'half-up, half-down', svg: hairSvg('M9.5 32c0-13 2.5-22 8.5-22s8.5 9 8.5 22z', 'M11 14c1.5-3 4-4.5 7-4.5s5.5 1.5 7 4.5z', '<path d="M12 13h12v2H12z" fill="#64748b"/><circle cx="18" cy="14" r="1.5" fill="#f472b6"/>') },
        { id: 'ha7', label: 'お団子', tag: 'hair bun', svg: hairSvg('M18 5a4 4 0 1 1 0 8 4 4 0 0 1 0-8z', 'M11.5 14.5c1.5-3 4-4.5 6.5-4.5s5 1.5 6.5 4.5z') },
        { id: 'ha8', label: 'シニヨン（低めお団子）', tag: 'chignon', svg: hairSvg('M18 20a3.8 3.8 0 1 1 0 7.6 3.8 3.8 0 0 1 0-7.6z', 'M11.5 14.5c1.5-3 4-4.5 6.5-4.5s5 1.5 6.5 4.5z') },
        { id: 'ha9', label: '両側お団子', tag: 'double buns, odango hair', svg: hairSvg('', 'M11.5 14.5c1.5-3 4-4.5 6.5-4.5s5 1.5 6.5 4.5z', '<circle cx="10.5" cy="9.5" r="3.5" fill="#475569"/><circle cx="25.5" cy="9.5" r="3.5" fill="#475569"/>') },
        { id: 'ha10', label: '一本の三つ編み', tag: 'single braid', svg: hairSvg('M11.5 14c1.5-3 4-4.5 6.5-4.5s5 1.5 6.5 4.5z', 'M23 19l2 2.5-2 2.5 2 2.5-2 2.5-2-2.5 2-2.5-2-2.5z') },
        { id: 'ha11', label: 'おさげ（二つ編み）', tag: 'twin braids', svg: hairSvg('', 'M11.5 14c1.5-3 4-4.5 6.5-4.5s5 1.5 6.5 4.5z', '<path d="M11 19l1.8 2.5L11 24l1.8 2.5L11 29l-1.8-2.5L11 24l-1.8-2.5zm14 0l1.8 2.5L25 24l1.8 2.5L25 29l-1.8-2.5L25 24l-1.8-2.5z" fill="#475569"/>') },
        { id: 'ha12', label: '編み込み', tag: 'French braid', svg: hairSvg('M11 15c0-4 3-6 7-6s7 2 7 6v14h-14z', 'M11.5 14c1.5-3 4-4.5 6.5-4.5s5 1.5 6.5 4.5z', '<path d="M15 11l3 2 3-2m-6 3l3 2 3-2" fill="none" stroke="#e2e8f0" stroke-width="1.1"/>') },
        { id: 'ha13', label: '冠編み（カチューシャ風）', tag: 'crown braid', svg: hairSvg('', 'M11.5 14c1.5-3 4-4.5 6.5-4.5s5 1.5 6.5 4.5z', '<path d="M11 13c2-2.5 4.5-3.5 7-3.5s5 1 7 3.5" fill="none" stroke="#cbd5e1" stroke-width="2.5" stroke-dasharray="2 1"/>') },
        { id: 'ha14', label: '片側アップ（非対称）', tag: 'one-side-up, asymmetrical side-up', svg: hairSvg('M10 30c0-11 2.5-20 8-20s8 9 8 20z', 'M11.5 14c1.5-3 4-4.5 6.5-4.5s5 1.5 6.5 4.5z', '<path d="M25 11c3 1 4 4 4 9l-2.5 1c0-4-.5-7-2-9z" fill="#cbd5e1"/><circle cx="24.5" cy="11" r="1.4" fill="#f472b6"/>') }
      ]
    },
    hairTexture: {
      name: '髪型：質感・動き・カラー模様',
      multi: true,
      items: [
        { id: 'ht1', label: '艶ストレート', tag: 'sleek straight hair', svg: hairSvg('M10 31V11h16v20z', 'M11 15c1-4 3.5-5.5 7-5.5s6 1.5 7 5.5z', '', 'M12.5 18h11') },
        { id: 'ht2', label: '緩やかウェーブ', tag: 'wavy hair, loose waves', svg: hairSvg('M9 32c-1-4 1-7 0-11s1-7 1-10h16c0 3 2 6 1 10s1 7 0 11z', 'M11 15c1-4 3.5-5.5 7-5.5s6 1.5 7 5.5z') },
        { id: 'ht3', label: '縦ロール・ドリル', tag: 'drill hair, twin drills', svg: hairSvg('', 'M11 14.5c1.5-3 4-4.5 7-4.5s5.5 1.5 7 4.5z', '<path d="M9 17c-1.5 2-1.5 4 0 5-1.5 2-1.5 4 0 5l2.5 4 1.5-4c1-1 1-3 0-5 1-1 1-3 0-5zm18 0c1.5 2 1.5 4 0 5 1.5 2 1.5 4 0 5l-2.5 4-1.5-4c-1-1-1-3 0-5-1-1-1-3 0-5z" fill="#475569"/>') },
        { id: 'ht4', label: '毛先外ハネ', tag: 'flipped ends', svg: hairSvg('M10 24c0-9 2.5-14 8-14s8 5 8 14l3 2.5-4.5.5h-13L7 26.5z', 'M11 15c1-4 3.5-5.5 7-5.5s6 1.5 7 5.5z') },
        { id: 'ht5', label: 'ツンツン逆立ち', tag: 'spiky hair', svg: hairSvg('M8 16l2-5-2-3 5 1 2-5 3 4 3-4 2 5 5-1-2 3 2 5z', 'M10.5 14l2-2 2.5 2 3-2.5 3 2.5 2.5-2 2 2z') },
        { id: 'ht6', label: '細かい巻き毛・パーマ', tag: 'curly hair, tight curls' },
        { id: 'ht7', label: '無造作・寝癖', tag: 'messy hair, tousled hair' },
        { id: 'ht8', label: '風になびく', tag: 'windblown hair, hair blowing in the wind', svg: hairSvg('M11 11c6-2 15-1 21 3-4 1-7 3-9 6 4 0 7 1 10 3-5 1-10 1-15-1z', 'M11.5 14c2-3 5-4.5 7.5-4.5 3 0 6 1.5 8 3.5z') },
        { id: 'ht9', label: '水中・無重力浮遊', tag: 'floating hair', svg: hairSvg('M6 20c-2-6 1-14 12-14s14 8 12 14c-3-4-6-6-12-6s-9 2-12 6z', 'M11 14c1.5-3.5 4-5 7-5s5.5 1.5 7 5z') },
        { id: 'ht10', label: '濡れ髪（束感）', tag: 'wet hair, damp hair', svg: hairSvg('M10 28l1.5-14h13L26 28l-2-3-2 4-2-4-2 4-2-4-2 3z', 'M11 15l2 3 2-3 3 3 3-3 2 3 2-3c-1-3-3.5-5-7-5s-6 2-7 5z', '<circle cx="28" cy="11" r="1.5" fill="#38bdf8"/>') },
        { id: 'ht11', label: '光沢・天使の輪', tag: 'silky hair, glossy hair', svg: hairSvg('M10 29V11h16v18z', 'M11 15c1-4 3.5-5.5 7-5.5s6 1.5 7 5.5z', '', 'M12 13.5c3.5-1.5 8.5-1.5 12 0') },
        { id: 'ht12', label: 'グラデ（オンブレ）', tag: 'ombre hair', svg: hairSvg('M10 31V11h16v20z', 'M11 15c1-4 3.5-5.5 7-5.5s6 1.5 7 5.5z', '<path d="M10 22h16v9H10z" fill="#f472b6" opacity="0.65"/>') },
        { id: 'ht13', label: 'インナーカラー', tag: 'inner color, peekaboo highlights', svg: hairSvg('M10 31V11h16v20z', 'M11 15c1-4 3.5-5.5 7-5.5s6 1.5 7 5.5z', '<path d="M10.5 20h3v10h-3zm12 0h3v10h-3z" fill="#38bdf8"/>') },
        { id: 'ht14', label: 'ツートン（半々）', tag: 'two-tone hair, split-color hair', svg: hairSvg('M10 31V11h8v20z', 'M11 15c1-4 3.5-5.5 7-5.5v5.5z', '<path d="M18 11h8v20h-8z" fill="#e2e8f0"/><path d="M18 9.5c3.5 0 6 1.5 7 5.5h-7z" fill="#cbd5e1"/>') },
        { id: 'ht15', label: 'メッシュ・ハイライト筋', tag: 'streaked hair, highlighted hair', svg: hairSvg('M10 31V11h16v20z', 'M11 15c1-4 3.5-5.5 7-5.5s6 1.5 7 5.5z', '<path d="M13 13v16M23 13v16" stroke="#fde047" stroke-width="1.5"/>') }
      ]
    },
    hairAnime: {
      name: '髪型：二次元パーツ・様式',
      multi: true,
      items: [
        { id: 'hn1', label: 'アホ毛', tag: 'ahoge', svg: hairSvg('', 'M11.5 14c1.5-3 4-4.5 6.5-4.5s5 1.5 6.5 4.5z', '<path d="M18 9.5c0-4 2.5-6 5-5-1.5 1-2.5 2.5-2.5 5z" fill="#64748b"/>') },
        { id: 'hn2', label: 'ダブルアホ毛', tag: 'double ahoge', svg: hairSvg('', 'M11.5 14c1.5-3 4-4.5 6.5-4.5s5 1.5 6.5 4.5z', '<path d="M17 9.5c-1-3.5-3-5-5-4.5 1.5 1 2.5 2.5 3 4.5zm2 0c1-3.5 3-5 5-4.5-1.5 1-2.5 2.5-3 4.5z" fill="#64748b"/>') },
        { id: 'hn3', label: 'インテーク（アーチ膨らみ）', tag: 'hair intakes', svg: hairSvg('', 'M11 15c0-4 3-5.5 7-5.5s7 1.5 7 5.5z', '<path d="M11.5 11.5c0-3.5 2.5-5 4.5-4-1 1.5-1.5 2.5-1.5 4zm13 0c0-3.5-2.5-5-4.5-4 1 1.5 1.5 2.5 1.5 4z" fill="#475569"/>') },
        { id: 'hn4', label: '触角ヘア（細長い垂れ髪）', tag: 'hair antenna, long sidelocks', svg: hairSvg('', 'M11.5 14c1.5-3 4-4.5 6.5-4.5s5 1.5 6.5 4.5z', '<path d="M11 15c-1 6-1 11 0 15 .8-4 .8-9 0-15zm14 0c1 6 1 11 0 15-.8-4-.8-9 0-15z" fill="#475569"/>') },
        { id: 'hn5', label: '顔周り垂れ髪', tag: 'face-framing sidelocks', svg: hairSvg('', 'M11 15c1-4 3.5-5.5 7-5.5s6 1.5 7 5.5v9l-2-2v-7h-10v7l-2 2z') },
        { id: 'hn6', label: '獣耳風ヘア', tag: 'hair ears, cat-ear hair', svg: hairSvg('', 'M11.5 14c1.5-3 4-4.5 6.5-4.5s5 1.5 6.5 4.5z', '<path d="M10.5 12L9 5l5.5 4.5zm15 0L27 5l-5.5 4.5z" fill="#475569"/>') },
        { id: 'hn7', label: 'ツノ風シルエット', tag: 'hair horns', svg: hairSvg('', 'M11.5 14c1.5-3 4-4.5 6.5-4.5s5 1.5 6.5 4.5z', '<path d="M11 11L7 3l6 6zm14 0l4-8-6 6z" fill="#475569"/>') },
        { id: 'hn8', label: '翼状サイド（跳ね毛束）', tag: 'wing-like flared sidelocks', svg: hairSvg('M10 17l-5-4 2 5-3 2 6 1zm16 0l5-4-2 5 3 2-6 1z', 'M11.5 14c1.5-3 4-4.5 6.5-4.5s5 1.5 6.5 4.5z') },
        { id: 'hn9', label: '90年代アニメ調（太房＋天使の輪）', tag: '90s anime hair, thick hair locks', svg: hairSvg('M9 30c0-13 2.5-21 9-21s9 8 9 21z', 'M10.5 15.5c1-4.5 3.5-6 7.5-6s6.5 1.5 7.5 6l-2-2-2.5 2.5-3-2.5-3 2.5-2.5-2.5z', '', 'M12 12.5l2-1 2 1 2-1 2 1 2-1 2 1') },
        { id: 'hn10', label: '2000年代美少女ゲーム調', tag: '2000s visual novel hair, pointed hair locks', svg: hairSvg('M8 31l2-12c0-7 3-10 8-10s8 3 8 10l2 12-3-3-1 3-6-2-6 2-1-3z', 'M10.5 15l2.5-1.5 2.5 3 2.5-3 2.5 3 2.5-3 2.5 1.5c-1-4-3.5-5.5-7.5-5.5S11.5 11 10.5 15z') },
        { id: 'hn11', label: '少年漫画風トゲ頭', tag: 'shonen manga spiky hair, jagged hair locks', svg: hairSvg('M6 16l4-5-3-4 6 2 2-6 3 5 3-5 2 6 6-2-3 4 4 5z', 'M10 14l2.5-2 2.5 3 3-3.5 3 3.5 2.5-3 2.5 2z') },
        { id: 'hn12', label: 'セル画帯ハイライト', tag: 'cel-shaded hair highlights', svg: hairSvg('M10 29V11h16v18z', 'M11 15c1-4 3.5-5.5 7-5.5s6 1.5 7 5.5z', '<path d="M12 13h4v1.5h-4zm7 0h5v1.5h-5z" fill="#ffffff"/>') }
      ]
    },
    eyes: {
      name: '目の輪郭・まぶた',
      multi: true,
      exclusiveGroups: [
        ['ey1', 'ey2', 'ey3', 'ey10', 'ey11', 'ey12']
      ],
      items: [
        { id: 'ey1', label: 'つり目・切れ長', tag: 'tsurime, upturned sharp eyes', svg: eyeSvg('<path d="M4 13c3-3.5 8-5 15-6-2 4-6 7-11 7-2 0-3.2-.5-4-1z"/><circle cx="12.5" cy="11" r="2.2" fill="currentColor" stroke="none"/>') },
        { id: 'ey2', label: 'たれ目（柔和）', tag: 'tareme, droopy puppy eyes', svg: eyeSvg('<path d="M4 10c4-3 10-2 15 3.5-3.5 2.5-8.5 3-12.5 1-1.5-.8-2.2-2.5-2.5-4.5z"/><circle cx="11.5" cy="11.5" r="2.3" fill="currentColor" stroke="none"/>') },
        { id: 'ey3', label: 'ジト目・半目', tag: 'jitome, half-lidded bored eyes', svg: eyeSvg('<path d="M3.5 10h17"/><path d="M5.5 10c1 3.2 3.5 4.5 6.5 4.5s5.5-1.3 6.5-4.5"/><circle cx="12" cy="11.5" r="2.1" fill="currentColor" stroke="none"/>') },
        { id: 'ey10', label: '丸く大きな瞳', tag: 'large round anime eyes', svg: eyeSvg('<ellipse cx="12" cy="12" rx="6.5" ry="5.5"/><circle cx="12" cy="12" r="3" fill="currentColor" stroke="none"/><circle cx="10.8" cy="10.8" r="1" fill="#fff" stroke="none"/>') },
        { id: 'ey9', label: '三白眼', tag: 'sanpaku eyes', svg: eyeSvg('<path d="M4 12c2.5-3.5 13.5-3.5 16 0-2.5 3.5-13.5 3.5-16 0z"/><circle cx="12" cy="11" r="1.7" fill="currentColor" stroke="none"/>') },
        { id: 'ey11', label: '糸目（^ ^）', tag: 'narrowed slit eyes, line eyes', svg: eyeSvg('<path d="M5 13.5c2.2-3 4.8-3 7 0"/><path d="M12.5 13.5c2.2-3 4.8-3 7 0" opacity="0.6"/>') },
        { id: 'ey12', label: '眠たげ・とろ目', tag: 'sleepy heavy-lidded eyes', svg: eyeSvg('<path d="M4 11c4 1 12 1 16 0"/><path d="M6 11.2c1.2 2.5 3.5 3.3 6 3.3s4.8-.8 6-3.3"/><circle cx="12" cy="12.2" r="1.8" fill="currentColor" stroke="none"/>') },
        { id: 'ey4', label: 'オッドアイ（左右異色）', tag: 'heterochromia, odd eyes', svg: eyeSvg('<circle cx="7.5" cy="12" r="3"/><circle cx="7.5" cy="12" r="1.4" fill="currentColor" stroke="none"/><circle cx="16.5" cy="12" r="3" stroke-dasharray="2 1"/><circle cx="16.5" cy="12" r="1.4"/>') },
        { id: 'ey5', label: '発光する瞳', tag: 'glowing luminescent eyes', svg: eyeSvg('<circle cx="12" cy="12" r="6" opacity="0.35"/><circle cx="12" cy="12" r="3"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2"/>') },
        { id: 'ey13', label: '長いまつ毛強調', tag: 'long thick eyelashes, framed eyelashes', svg: eyeSvg('<path d="M4 12c3-3.5 13-3.5 16 0"/><path d="M6 10L4.5 7M10 8.5L9.5 5.5M14 8.5L14.5 5.5M18 10L19.5 7"/><circle cx="12" cy="12.5" r="2.2" fill="currentColor" stroke="none"/>') },
        { id: 'ey14', label: '目の下のクマ', tag: 'bags under eyes, dark circles under eyes', svg: eyeSvg('<path d="M4 11c3-3 13-3 16 0-3 3-13 3-16 0z"/><circle cx="12" cy="11" r="2" fill="currentColor" stroke="none"/><path d="M6.5 16c3.5 1.5 7.5 1.5 11 0" opacity="0.55" stroke-dasharray="2 1.5"/>') }
      ]
    },
    eyebrowShape: {
      name: '眉の形',
      multi: false,
      items: [
        { id: 'eb1', label: 'ストレート眉', tag: 'straight neat eyebrows' },
        { id: 'eb2', label: '優しげアーチ眉', tag: 'softly arched eyebrows' },
        { id: 'eb3', label: '困り眉（下がり眉）', tag: 'gentle worried drooping eyebrows' },
        { id: 'eb4', label: 'キリッと上がり眉', tag: 'sharp upward angled eyebrows' },
        { id: 'eb5', label: '太眉・存在感', tag: 'bold thick expressive eyebrows' },
        { id: 'eb6', label: '繊細な細眉', tag: 'thin delicate eyebrows' },
        { id: 'eb7', label: '短め丸眉', tag: 'short soft rounded eyebrows' },
        { id: 'eb8', label: '麻呂眉（和風）', tag: 'small round traditional maro eyebrows' },
        { id: 'eb9', label: '切れ込み眉（ワイルド）', tag: 'eyebrow slit accent' },
        { id: 'eb10', label: '前髪で少し隠れる', tag: 'eyebrows partially tucked behind bangs' }
      ]
    },
    mouthMakeup: {
      name: '口元・メイク・チャーム',
      multi: true,
      items: [
        { id: 'mk1', label: 'ツヤ・グロスリップ', tag: 'subtle glossy lips' },
        { id: 'mk2', label: '赤リップ', tag: 'classic crimson lipstick' },
        { id: 'mk3', label: 'ナチュラル桃リップ', tag: 'soft natural pink lips' },
        { id: 'mk4', label: 'そばかす', tag: 'cute scattered freckles across cheeks' },
        { id: 'mk5', label: '泣きぼくろ', tag: 'charming beauty mark under the eye' },
        { id: 'mk6', label: '目の下チーク', tag: 'soft rosy under-eye igari blush' },
        { id: 'mk7', label: '八重歯', tag: 'cute tiny peeking fang' },
        { id: 'mk8', label: 'ギザ歯', tag: 'playful sharp shark teeth' },
        { id: 'mk9', label: 'アイシャドウ（暖色）', tag: 'warm peach terracotta eyeshadow' },
        { id: 'mk10', label: 'アイシャドウ（寒色）', tag: 'cool lavender blue eyeshadow' },
        { id: 'mk11', label: '目尻アイライン強調', tag: 'crisp winged eyeliner' },
        { id: 'mk12', label: '絆創膏（頬・鼻）', tag: 'small adhesive bandage on cheek' }
      ]
    },
    eyePupil: {
      name: '瞳孔・ハイライト演出',
      multi: true,
      items: [
        { id: 'ep1', label: 'ハイライト消去（虚無）', tag: 'hollow eyes, lifeless dull matte dark unreflective pupils', svg: eyeSvg('<circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="3" fill="currentColor" opacity="0.7" stroke="none"/>') },
        { id: 'ep2', label: 'キラキラ星目', tag: 'sparkling starry eyes, glittering highlights', svg: eyeSvg('<circle cx="12" cy="12" r="5.5"/><path d="M12 8.5l.9 2.6 2.6.9-2.6.9-.9 2.6-.9-2.6-2.6-.9 2.6-.9z" fill="currentColor" stroke="none"/>') },
        { id: 'ep3', label: 'ハート瞳孔', tag: 'heart-shaped pupils, heart eyes', svg: eyeSvg('<circle cx="12" cy="12" r="5.5"/><path d="M12 14.5s-2.6-1.6-2.6-3.2a1.4 1.4 0 0 1 2.6-.7 1.4 1.4 0 0 1 2.6.7c0 1.6-2.6 3.2-2.6 3.2z" fill="currentColor" stroke="none"/>') },
        { id: 'ep4', label: '猫目・縦長瞳孔', tag: 'slit pupils, cat-like vertical pupils', svg: eyeSvg('<circle cx="12" cy="12" r="5.5"/><ellipse cx="12" cy="12" rx="1.2" ry="3.8" fill="currentColor" stroke="none"/>') },
        { id: 'ep5', label: '十字・多重リング瞳', tag: 'cross-shaped pupils, concentric ringed eyes', svg: eyeSvg('<circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="3.2"/><path d="M12 8v8M8 12h8"/>') },
        { id: 'ep6', label: 'ぐるぐる目（@_@）', tag: 'swirling spiral eyes', svg: eyeSvg('<path d="M12 12c0-1 1-1.5 1.8-1 1 .7.8 2.2-.2 3-1.5 1.2-3.6.5-4.3-1.2-.9-2.2.4-4.7 2.7-5.3 2.8-.7 5.6 1.2 6 4"/>') },
        { id: 'ep7', label: '極小瞳孔（衝撃・恐怖）', tag: 'pinpoint constricted pupils', svg: eyeSvg('<circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="1" fill="currentColor" stroke="none"/>') }
      ]
    },
    eyeColor: {
      name: '瞳の色',
      multi: true,
      items: [
        { id: 'ec1', label: '赤・深紅', swatch: '#DC2626', tag: 'crimson red eyes' },
        { id: 'ec2', label: '青・蒼', swatch: '#2563EB', tag: 'blue eyes' },
        { id: 'ec3', label: '琥珀・金', swatch: '#F59E0B', tag: 'amber golden eyes' },
        { id: 'ec4', label: '翠・エメラルド', swatch: '#10B981', tag: 'emerald green eyes' },
        { id: 'ec5', label: '紫・バイオレット', swatch: '#7C3AED', tag: 'violet purple eyes' },
        { id: 'ec6', label: '銀・白', swatch: '#E2E8F0', tag: 'silver eyes' },
        { id: 'ec7', label: 'ピンク・桃', swatch: '#F472B6', tag: 'pink eyes' },
        { id: 'ec8', label: '黒・茶', swatch: '#451A03', tag: 'dark brown eyes' },
        { id: 'ec9', label: '水色・シアン', swatch: '#06B6D4', tag: 'cyan light blue eyes' },
        { id: 'ec10', label: 'オレンジ', swatch: '#EA580C', tag: 'orange eyes' }
      ]
    },
    eyelashShape: {
      name: 'まつ毛の形',
      multi: false,
      items: [
        { id: 'els1', label: '長いまつ毛', tag: 'long eyelashes' },
        { id: 'els2', label: '濃く華やか', tag: 'thick detailed eyelashes' },
        { id: 'els3', label: '繊細・控えめ', tag: 'delicate fine eyelashes' },
        { id: 'els4', label: '目尻長め・キャット', tag: 'winged elongated outer eyelashes' },
        { id: 'els5', label: '束感・アイドル風', tag: 'defined clustered idol-style eyelashes' },
        { id: 'els6', label: '下まつ毛しっかり', tag: 'pronounced delicate lower eyelashes' },
        { id: 'els7', label: 'クール・ストレート', tag: 'sharp straight sleek eyelashes' }
      ]
    },
    eyelashColor: {
      name: 'まつ毛の色',
      multi: false,
      items: [
        { id: 'elc1', label: '黒まつ毛', swatch: '#0F172A', tag: 'black eyelashes' },
        { id: 'elc2', label: '白・銀まつ毛', swatch: '#F1F5F9', tag: 'white silver eyelashes' },
        { id: 'elc3', label: '金まつ毛', swatch: '#FACC15', tag: 'blonde eyelashes' },
        { id: 'elc4', label: '茶色まつ毛', swatch: '#78350F', tag: 'brown eyelashes' },
        { id: 'elc5', label: '髪色と同色', swatch: 'linear-gradient(135deg,#818cf8,#38bdf8)', tag: 'colored eyelashes matching hair' },
        { id: 'elc6', label: '紺・青まつ毛', swatch: '#1E3A8A', tag: 'navy blue eyelashes' },
        { id: 'elc7', label: '赤・ワインまつ毛', swatch: '#9F1239', tag: 'burgundy red eyelashes' },
        { id: 'elc8', label: '桃・紫まつ毛', swatch: '#A855F7', tag: 'lavender pink eyelashes' }
      ]
    },
    expression: {
      name: '表情・感情',
      multi: false,
      items: [
        { id: 'ex2', label: '優しい微笑み', tag: 'gentle smile, closed-mouth soft smile', svg: faceSvg({ eyes: '<circle cx="9.2" cy="10.5" r="1" fill="currentColor" stroke="none"/><circle cx="14.8" cy="10.5" r="1" fill="currentColor" stroke="none"/>', mouth: '<path d="M9.5 15c1.5 1.2 3.5 1.2 5 0"/>' }) },
        { id: 'ex3', label: '満面の笑顔', tag: 'wide grin, cheerful open-mouthed smile, bright eyes', svg: faceSvg({ eyes: '<path d="M8 10.8c.7-1.2 1.8-1.2 2.5 0"/><path d="M13.5 10.8c.7-1.2 1.8-1.2 2.5 0"/>', mouth: '<path d="M8.8 14.2h6.4c-.3 2.5-1.5 3.6-3.2 3.6s-2.9-1.1-3.2-3.6z" fill="currentColor" opacity="0.25"/>' }) },
        { id: 'ex1', label: '穏やか・自然体', tag: 'gentle neutral expression', svg: faceSvg({ eyes: '<circle cx="9.2" cy="10.5" r="1" fill="currentColor" stroke="none"/><circle cx="14.8" cy="10.5" r="1" fill="currentColor" stroke="none"/>', mouth: '<path d="M10.2 15.2h3.6"/>' }) },
        { id: 'ex4', label: 'ドヤ顔・不敵な笑み', tag: 'smug face, confident smirk, raised eyebrow', svg: faceSvg({ brow: '<path d="M7.5 8.5l3-.5M13.5 7.2l3 1"/>', eyes: '<path d="M8 10.5h2.5M13.5 10.5H16"/>', mouth: '<path d="M9.5 15.5c1.8.6 3.8 0 5-1.2"/>' }) },
        { id: 'ex15', label: 'ツンデレ照れ隠し', tag: 'tsundere expression, flustered blush, upturned eyes, pouty mouth', svg: faceSvg({ brow: '<path d="M7.8 8l2.5 1M16.2 8l-2.5 1"/>', eyes: '<circle cx="9.2" cy="10.5" r="1" fill="currentColor" stroke="none"/><circle cx="14.8" cy="10.5" r="1" fill="currentColor" stroke="none"/>', mouth: '<path d="M10 15.8c1.2-.8 2.8-.8 4 0"/>', mark: '<path d="M7 13l1.2-1.2M8.5 13.5l1.2-1.2M14.5 13.5l1.2-1.2M16 13l1.2-1.2" opacity="0.7"/>' }) },
        { id: 'ex13', label: 'ジト目・呆れ顔', tag: 'deadpan expression, jitome, half-lidded eyes, flat mouth', svg: faceSvg({ eyes: '<path d="M7.5 10h3.2M13.3 10h3.2"/><circle cx="9.2" cy="11" r=".8" fill="currentColor" stroke="none"/><circle cx="14.8" cy="11" r=".8" fill="currentColor" stroke="none"/>', mouth: '<path d="M9.8 15.5h4.4"/>' }) },
        { id: 'ex5', label: '真剣・決意の眼差し', tag: 'determined expression, fierce glare, furrowed brows', svg: faceSvg({ brow: '<path d="M7.5 7.8l3 1.4M16.5 7.8l-3 1.4"/>', eyes: '<circle cx="9.3" cy="10.8" r="1.1" fill="currentColor" stroke="none"/><circle cx="14.7" cy="10.8" r="1.1" fill="currentColor" stroke="none"/>', mouth: '<path d="M9.8 15.5h4.4"/>' }) },
        { id: 'ex7', label: '照れ・恥じらい', tag: 'dandere shy expression, bashful blush, looking away', svg: faceSvg({ brow: '<path d="M7.5 8.8l2.6-.8M16.5 8.8l-2.6-.8"/>', eyes: '<circle cx="9.8" cy="10.8" r="1" fill="currentColor" stroke="none"/><circle cx="15.4" cy="10.8" r="1" fill="currentColor" stroke="none"/>', mouth: '<path d="M10.5 15.2c1 .8 2 .8 3 0"/>', mark: '<path d="M7.2 13h2M14.8 13h2" opacity="0.6"/>' }) },
        { id: 'ex6', label: '怒り・叫び', tag: 'angry shouting expression, roaring mouth, furrowed brows', svg: faceSvg({ brow: '<path d="M7.5 7.5l3 1.8M16.5 7.5l-3 1.8"/>', eyes: '<circle cx="9.2" cy="10.8" r="1" fill="currentColor" stroke="none"/><circle cx="14.8" cy="10.8" r="1" fill="currentColor" stroke="none"/>', mouth: '<ellipse cx="12" cy="15.8" rx="2.4" ry="1.8" fill="currentColor" opacity="0.25"/>' }) },
        { id: 'ex8', label: '驚き・衝撃', tag: 'surprised, wide-eyed, gasped open mouth', svg: faceSvg({ brow: '<path d="M7.8 7.5c1-.8 2-.8 2.8 0M13.4 7.5c1-.8 2-.8 2.8 0"/>', eyes: '<circle cx="9.2" cy="10.8" r="1.3"/><circle cx="14.8" cy="10.8" r="1.3"/>', mouth: '<circle cx="12" cy="15.8" r="1.5"/>' }) },
        { id: 'ex9', label: '切ない・物憂げ', tag: 'melancholic, wistful bittersweet smile, troubled brows', svg: faceSvg({ brow: '<path d="M7.5 9l2.8-1M16.5 9l-2.8-1"/>', eyes: '<path d="M8 11c.8.8 1.8.8 2.5 0M13.5 11c.8.8 1.8.8 2.5 0"/>', mouth: '<path d="M10 15.5c1.2.6 2.8.6 4 0"/>' }) },
        { id: 'ex10', label: '無表情・クーデレ', tag: 'kuudere expressionless, stoic poker face', svg: faceSvg({ brow: '<path d="M8 8.5h2.5M13.5 8.5H16"/>', eyes: '<circle cx="9.2" cy="10.8" r="1" fill="currentColor" stroke="none"/><circle cx="14.8" cy="10.8" r="1" fill="currentColor" stroke="none"/>', mouth: '<path d="M10.5 15.5h3"/>' }) },
        { id: 'ex11', label: 'ウィンク', tag: 'wink, one eye closed, playful smile', svg: faceSvg({ eyes: '<path d="M8 10.8c.7-1.1 1.8-1.1 2.5 0"/><circle cx="14.8" cy="10.5" r="1.1" fill="currentColor" stroke="none"/>', mouth: '<path d="M9.5 15c1.5 1.3 3.5 1.3 5 0"/>' }) },
        { id: 'ex12', label: '涙目・泣き顔', tag: 'teary eyes, crying, emotional expression', svg: faceSvg({ brow: '<path d="M7.5 9.2l2.8-1.2M16.5 9.2l-2.8-1.2"/>', eyes: '<circle cx="9.2" cy="10.8" r="1.1" fill="currentColor" stroke="none"/><circle cx="14.8" cy="10.8" r="1.1" fill="currentColor" stroke="none"/>', mouth: '<path d="M9.8 16c1.2-1 3.2-1 4.4 0"/>', mark: '<path d="M8.8 12.2v2.2M15.2 12.2v2.2" opacity="0.65"/>' }) },
        { id: 'ex14', label: '眠そう・気だるげ', tag: 'sleepy drowsy face, relaxed half-lidded eyes', svg: faceSvg({ eyes: '<path d="M7.8 10.8h2.8M13.4 10.8h2.8"/>', mouth: '<circle cx="12" cy="15.6" r="1.1"/>' }) },
        { id: 'ex16', label: '猫口（:3）・八重歯', tag: 'cat smile, :3 mouth, cute little fang', svg: faceSvg({ eyes: '<circle cx="9.2" cy="10.5" r="1.1" fill="currentColor" stroke="none"/><circle cx="14.8" cy="10.5" r="1.1" fill="currentColor" stroke="none"/>', mouth: '<path d="M9 15c.8 1 2 1 3-.2 1 1.2 2.2 1.2 3 .2"/>' }) },
        { id: 'ex17', label: 'ぷく顔（拗ね・むくれ）', tag: 'pout, puffed cheeks', svg: faceSvg({ brow: '<path d="M7.8 8.2l2.5.8M16.2 8.2l-2.5.8"/>', eyes: '<circle cx="9.2" cy="10.5" r="1" fill="currentColor" stroke="none"/><circle cx="14.8" cy="10.5" r="1" fill="currentColor" stroke="none"/>', mouth: '<path d="M10.5 15.2h3"/><path d="M6.2 13.2c-.8 1-.8 2.2 0 3M17.8 13.2c.8 1 .8 2.2 0 3"/>' }) },
        { id: 'ex18', label: 'ヤンデレ・狂気の笑み', tag: 'yandere expression, unhinged manic grin, wide hollow eyes', svg: faceSvg({ eyes: '<circle cx="9.2" cy="10.5" r="1.5"/><circle cx="9.2" cy="10.5" r=".5" fill="currentColor" stroke="none"/><circle cx="14.8" cy="10.5" r="1.5"/><circle cx="14.8" cy="10.5" r=".5" fill="currentColor" stroke="none"/>', mouth: '<path d="M8.5 14.5c2 2.4 5 2.4 7 0"/>', mark: '<path d="M8 5.5v2M10.5 5v2.5M13.5 5v2.5M16 5.5v2" opacity="0.5"/>' }) },
        { id: 'ex_ext1', label: '艶やかな微笑み', tag: 'alluring gentle smile, seductive half-closed eyes', extendedOnly: true, svg: faceSvg({ eyes: '<path d="M7.8 10.5c1 .8 2 .8 2.8 0M13.4 10.5c1 .8 2 .8 2.8 0"/>', mouth: '<path d="M10 15.2c1.2.8 2.8.8 4 0"/>' }) },
        { id: 'ex_ext2', label: '恥じらい・頬染め', tag: 'shy blushing expression, parted lips', extendedOnly: true, svg: faceSvg({ eyes: '<circle cx="9.2" cy="10.8" r="1" fill="currentColor" stroke="none"/><circle cx="14.8" cy="10.8" r="1" fill="currentColor" stroke="none"/>', mouth: '<ellipse cx="12" cy="15.5" rx="1.2" ry=".9"/>', mark: '<path d="M7 13h2.2M14.8 13H17" opacity="0.7"/>' }) },
        { id: 'ex19', label: '愛おしげな微笑み（うっとり）', tag: 'affectionate tender smile, fond soft eyes, warm gentle gaze', desc: '相手を見つめて心がほどけるような、慈愛と恋心がにじむ柔らかな微笑み', svg: faceSvg({ brow: '<path d="M7.6 9c1-.6 2-.6 2.8 0M13.6 9c1-.6 2-.6 2.8 0"/>', eyes: '<path d="M8 11.2c.8-1 2-1 2.8 0"/><path d="M13.2 11.2c.8-1 2-1 2.8 0"/>', mouth: '<path d="M9.6 15c1.4 1.3 3.4 1.3 4.8 0"/>', mark: '<path d="M7.2 13.4h1.6M15.2 13.4h1.6" opacity="0.5"/>' }) },
        { id: 'ex20', label: 'ときめき・頬染め（恋心）', tag: 'heart-fluttering rosy blush, sparkling tender eyes, shy happy smile', desc: '胸が高鳴って頬がほんのり染まる、初々しい恋心のときめき表情', svg: faceSvg({ brow: '<path d="M7.6 8.8l2.5-.6M16.4 8.8l-2.5-.6"/>', eyes: '<circle cx="9.2" cy="10.6" r="1.2" fill="currentColor" stroke="none"/><circle cx="14.8" cy="10.6" r="1.2" fill="currentColor" stroke="none"/><circle cx="8.8" cy="10.2" r="0.35" fill="#fff" stroke="none"/><circle cx="14.4" cy="10.2" r="0.35" fill="#fff" stroke="none"/>', mouth: '<path d="M10 15.2c1.2 1 2.8 1 4 0"/>', mark: '<path d="M6.8 13l1.2-.9M8 13.5l1.2-.9M14.8 12.6l1.2.9M16 13.1l1.2.9" opacity="0.7"/>' }) },
        { id: 'ex21', label: '甘えた上目遣い', tag: 'sweet upturned gaze, softly parted lips, endearing affectionate look', desc: '少し下から相手を見つめる、距離の近さと甘えが伝わるロマンティックな表情', svg: faceSvg({ brow: '<path d="M7.6 9l2.6-.7M16.4 9l-2.6-.7"/>', eyes: '<circle cx="9.2" cy="10" r="1.2" fill="currentColor" stroke="none"/><circle cx="14.8" cy="10" r="1.2" fill="currentColor" stroke="none"/>', mouth: '<ellipse cx="12" cy="15.3" rx="1.2" ry="0.8"/>', mark: '<path d="M7.2 13.2h1.8M15 13.2h1.8" opacity="0.55"/>' }) },
        { id: 'ex22', label: 'うっとり・夢見心地', tag: 'dreamy enraptured expression, half-lidded gentle eyes, serene blissful smile', desc: '幸せな余韻に浸って目を細める、うっとりとした夢見心地の表情', svg: faceSvg({ brow: '<path d="M7.8 9.2c1-.5 1.8-.5 2.6 0M13.6 9.2c.8-.5 1.6-.5 2.6 0"/>', eyes: '<path d="M7.8 10.6h2.8"/><path d="M8.3 10.6c.4.9 1.4.9 1.8 0"/><path d="M13.4 10.6h2.8"/><path d="M13.9 10.6c.4.9 1.4.9 1.8 0"/>', mouth: '<path d="M9.8 15.2c1.2.9 3.2.9 4.4 0"/>', mark: '<path d="M7.2 13.3h1.6M15.2 13.3h1.6" opacity="0.5"/>' }) },
        { id: 'ex23', label: '切なく潤む瞳（恋慕）', tag: 'longing moist eyes, vulnerable tender expression, slight wistful blush', desc: '届けたい想いや名残惜しさが滲む、わずかに潤んだ切ない恋慕の表情', svg: faceSvg({ brow: '<path d="M7.5 9.2l2.8-1M16.5 9.2l-2.8-1"/>', eyes: '<circle cx="9.2" cy="10.8" r="1.2" fill="currentColor" stroke="none"/><circle cx="14.8" cy="10.8" r="1.2" fill="currentColor" stroke="none"/><path d="M8 12.1c.6.4 1.6.4 2.4 0M13.6 12.1c.8.4 1.8.4 2.4 0" opacity="0.7"/>', mouth: '<path d="M10.2 15.4c1 .5 2.6.5 3.6 0"/>', mark: '<path d="M7.2 13.5h1.5M15.3 13.5h1.5" opacity="0.45"/>' }) },
        { id: 'ex24', label: '静かな幸せ・目を閉じる笑み', tag: 'eyes gently closed in peaceful joy, serene heartfelt smile, soft rosy cheeks', desc: '目を閉じて幸せを噛みしめる、温もりと安心感にあふれた穏やかな笑顔', svg: faceSvg({ brow: '<path d="M7.8 8.8c.9-.5 1.8-.5 2.6 0M13.6 8.8c.8-.5 1.7-.5 2.6 0"/>', eyes: '<path d="M7.8 11c.9.9 2.1.9 3 0"/><path d="M13.2 11c.9.9 2.1.9 3 0"/>', mouth: '<path d="M9.6 15.1c1.5 1.2 3.3 1.2 4.8 0"/>', mark: '<path d="M7 13.3h1.8M15.2 13.3H17" opacity="0.5"/>' }) }
      ]
    },
    mangaMarks: {
      name: '漫符・感情記号',
      multi: true,
      items: [
        { id: 'mm1', label: '斜線チーク (///)', tag: 'blush stickers, anime cheek blush lines', svg: faceSvg({ eyes: '<circle cx="9.2" cy="10.5" r=".9" fill="currentColor" stroke="none"/><circle cx="14.8" cy="10.5" r=".9" fill="currentColor" stroke="none"/>', mark: '<path d="M7 14l1.2-1.8M8.6 14l1.2-1.8M14.2 14l1.2-1.8M15.8 14l1.2-1.8"/>' }) },
        { id: 'mm2', label: '冷や汗・焦り汗', tag: 'nervous sweat drop, flying sweatdrops', svg: faceSvg({ eyes: '<circle cx="9.2" cy="10.8" r=".9" fill="currentColor" stroke="none"/><circle cx="14.8" cy="10.8" r=".9" fill="currentColor" stroke="none"/>', mark: '<path d="M19 6.5c0 1.4-1.3 2.4-1.3 2.4s-1.3-1-1.3-2.4a1.3 1.3 0 0 1 2.6 0z" fill="currentColor" opacity="0.6"/>' }) },
        { id: 'mm3', label: '怒り青筋マーク', tag: 'anger vein, popping vein mark', svg: faceSvg({ eyes: '<circle cx="9.2" cy="10.8" r=".9" fill="currentColor" stroke="none"/><circle cx="14.8" cy="10.8" r=".9" fill="currentColor" stroke="none"/>', mark: '<path d="M15.5 5.2c0 1 .5 1.3 1.3 1.3M18.2 5.2c0 1-.5 1.3-1.3 1.3M15.5 8.5c0-1 .5-1.3 1.3-1.3M18.2 8.5c0-1-.5-1.3-1.3-1.3"/>' }) },
        { id: 'mm4', label: 'ギャグ白目（衝撃）', tag: 'blank white eyes, comedic shocked eyes', svg: faceSvg({ eyes: '<ellipse cx="9.2" cy="10.8" rx="1.8" ry="1.3"/><ellipse cx="14.8" cy="10.8" rx="1.8" ry="1.3"/>', mouth: '<path d="M9.5 15.8h5"/>' }) },
        { id: 'mm5', label: 'ガーン線（額の暗影）', tag: 'shadowed forehead, dark vertical gloom lines on face', svg: faceSvg({ eyes: '<circle cx="9.2" cy="11.5" r=".9" fill="currentColor" stroke="none"/><circle cx="14.8" cy="11.5" r=".9" fill="currentColor" stroke="none"/>', mark: '<path d="M8 4v4M10.5 3.5v4.5M13.5 3.5v4.5M16 4v4" opacity="0.8"/>' }) },
        { id: 'mm6', label: '湯気（赤面・茹でダコ）', tag: 'steam from ears, flustered red face', svg: faceSvg({ eyes: '<path d="M8 11l2.2-1M16 11l-2.2-1"/>', mark: '<path d="M9.5 2c-.6-1 .6-1.5 0-2.5M14.5 2c-.6-1 .6-1.5 0-2.5"/>' }) },
        { id: 'mm7', label: 'キラキラ（少女漫画）', tag: 'sparkling aura, shojo manga flower sparkle effect', svg: faceSvg({ eyes: '<circle cx="9.2" cy="10.5" r=".9" fill="currentColor" stroke="none"/><circle cx="14.8" cy="10.5" r=".9" fill="currentColor" stroke="none"/>', mark: '<path d="M4.5 5l.6 1.4 1.4.6-1.4.6-.6 1.4-.6-1.4L2.5 7l1.4-.6zM19.5 13l.5 1.1 1.1.5-1.1.5-.5 1.1-.5-1.1-1.1-.5 1.1-.5z" fill="currentColor" stroke="none"/>' }) }
      ]
    },
    pose: {
      name: 'ポーズ・動作',
      multi: true,
      exclusiveGroups: [['ps32', 'ps5', 'ps43', 'ps44', 'ps45', 'ps46', 'ps33', 'ps20', 'ps17', 'ps30', 'ps31', 'ps10', 'ps47', 'ps9', 'ps37', 'ps42', 'ps_ext2', 'ps60', 'ps62']],
      items: [
        { id: 'ps21', genre: 'idol', label: '魔法少女キメ・変身', tag: 'magical girl pose, transforming pose, twirling, dynamic silhouette', svg: poseSvg('<circle cx="12" cy="5" r="2" fill="currentColor" stroke="none"/><path d="M12 7.5v6m0-4.5l5-4m-5 4l-4 2m4 2l-2.5 6m2.5-6l3.5 3-1.5 3"/><path d="M17 4l.6 1.2L19 5.8l-1.4.6-.6 1.2-.6-1.2-1.4-.6 1.4-.6z" fill="currentColor" stroke="none"/>') },
        { id: 'ps22', genre: 'idol', label: '魔法の杖を掲げる', tag: 'holding magic wand, raising staff, pointing wand forward', svg: poseSvg('<circle cx="10" cy="6" r="2" fill="currentColor" stroke="none"/><path d="M10 8.5v6m0-4.5l5-3m-5 3l-3 3m3 1.5l-2 5.5m2-5.5l2 5.5"/><path d="M15 7.5l3-4.5"/><circle cx="18.5" cy="2.5" r="1.3"/>') },
        { id: 'ps18', genre: 'idol', label: 'ウインク＆ピース', tag: 'idol pose, wink with peace sign, cheerful stage pose', svg: poseSvg('<circle cx="12" cy="6" r="2" fill="currentColor" stroke="none"/><path d="M12 8.5v6m0-4.5l4-3v-2m-4 5l-3.5 2m3.5 2.5l-2 5.5m2-5.5l2 5.5"/><path d="M15.2 4l-.6-1.8M16.4 4l.6-1.8"/>') },
        { id: 'ps23', genre: 'idol', label: '指ハート・愛嬌アピール', tag: 'making a cute finger heart gesture with hand toward camera, cheerful idol pose', svg: poseSvg('<circle cx="10" cy="6.5" r="2" fill="currentColor" stroke="none"/><path d="M10 9v6m0-4.5l4-1.5m-4 6l-2 5m2-5l2 5"/><path d="M17 7.5s-1.8-1.1-1.8-2.2a1 1 0 0 1 1.8-.5 1 1 0 0 1 1.8.5c0 1.1-1.8 2.2-1.8 2.2z" fill="currentColor" stroke="none"/>') },
        { id: 'ps24', genre: 'idol', label: 'ハンドマイクで歌う', tag: 'holding a handheld microphone near mouth while singing passionately on stage', svg: poseSvg('<circle cx="11" cy="5.5" r="2" fill="currentColor" stroke="none"/><path d="M11 8v6.5m0-5l4-1v-2m-4 3l-3 3m3 2l-2 5.5m2-5.5l2 5.5"/><circle cx="15" cy="5.5" r="1.2"/>') },
        { id: 'ps9', genre: 'idol', label: '空中浮遊・フリル舞う', tag: 'mid-air floating with ribbons, levitating, dancing pose', svg: poseSvg('<circle cx="12" cy="5" r="2" fill="currentColor" stroke="none"/><path d="M12 7.5v5.5m0-4l-4.5-2m4.5 2l4.5-2m-4.5 6l-2.5 4.5m2.5-4.5l3 3.5"/><path d="M4 19c4-1 12-1 16 0" opacity="0.4" stroke-dasharray="2 2"/>') },
        { id: 'ps12', genre: 'daily', label: '本を読む', tag: 'reading a book, holding open book', svg: poseSvg('<circle cx="11" cy="6" r="2" fill="currentColor" stroke="none"/><path d="M11 8.5v6.5m0-5l4 1.5m-4-1.5l2 3"/><path d="M14.5 10.5h4v4h-4z"/>') },
        { id: 'ps25', genre: 'daily', label: 'ペンを顎に当てて思案', tag: 'holding a pen lightly against chin in thoughtful contemplation, head slightly tilted', svg: poseSvg('<circle cx="11" cy="6" r="2" fill="currentColor" stroke="none"/><path d="M11 8.5v6m0-4.5l3.5-2m-3.5 2l3 3.5M6 17h12"/>') },
        { id: 'ps26', genre: 'daily', label: 'スマホを操作', tag: 'holding and looking down at a smartphone with both hands while tapping the screen', svg: poseSvg('<circle cx="10" cy="6" r="2" fill="currentColor" stroke="none"/><path d="M10 8.5v6m0-4l4 1.5m-4-1.5l3 2.5"/><rect x="14.5" y="10.5" width="2.5" height="4" rx=".5"/>') },
        { id: 'ps27', genre: 'daily', label: 'マグカップ・お茶を飲む', tag: 'drinking from mug, holding teacup with both hands', svg: poseSvg('<circle cx="11" cy="6" r="2" fill="currentColor" stroke="none"/><path d="M11 8.5v6.5m0-4.5l3.5-1m-3.5 1l2.5 1.5"/><rect x="14.5" y="9.5" width="2.8" height="2.8" rx=".4"/>') },
        { id: 'ps28', genre: 'daily', label: '腕を頭上に伸ばして伸び', tag: 'stretching both arms high overhead with relaxed shoulders, taking a refreshing break', svg: poseSvg('<circle cx="12" cy="7" r="2" fill="currentColor" stroke="none"/><path d="M12 9.5v6m0-5l-3.5-5.5m3.5 5.5l3.5-5.5m-3.5 10l-2 5m2-5l2 5"/>') },
        { id: 'ps29', genre: 'daily', label: '髪を耳にかける', tag: 'gently tucking a strand of hair behind one ear with fingertips, calm graceful posture', svg: poseSvg('<circle cx="12" cy="6" r="2" fill="currentColor" stroke="none"/><path d="M12 8.5v6.5m0-4.5l4-3-1.5-2m-2.5 5l-3 3m3 1.5l-2 5.5m2-5.5l2 5.5"/>') },
        { id: 'ps30', genre: 'daily', label: '傘をさして歩く', tag: 'holding umbrella, walking in rain', svg: poseSvg('<path d="M6 8a6 6 0 0 1 12 0z"/><path d="M12 8v7"/><circle cx="10" cy="11.5" r="1.7" fill="currentColor" stroke="none"/><path d="M10 13.5v4.5m-1.5 3l1.5-3 1.5 3"/>') },
        { id: 'ps31', genre: 'daily', label: '窓辺で外を眺める', tag: 'leaning on windowsill, looking out window', svg: poseSvg('<rect x="13" y="4" width="7" height="9" rx=".8" opacity="0.5"/><circle cx="8" cy="7" r="2" fill="currentColor" stroke="none"/><path d="M8 9.5v6m0-4.5l5 .5M8 15.5l-2 5m2-5l2.5 5"/>') },
        { id: 'ps17', genre: 'daily', label: '歩く・散歩する', tag: 'walking casually, natural stride', svg: poseSvg('<circle cx="12" cy="5.5" r="2" fill="currentColor" stroke="none"/><path d="M12 8v6m0-4.5l-3 3m3-3l3 2.5m-3 2l-3 5.5m3-5.5l3.5 5"/>') },
        { id: 'ps11', genre: 'daily', label: '手を振る', tag: 'waving hand, friendly greeting', svg: poseSvg('<circle cx="12" cy="6" r="2" fill="currentColor" stroke="none"/><path d="M12 8.5v6m0-4.5l4.5-4m-4.5 4l-3 3m3 1.5l-2 5.5m2-5.5l2 5.5"/>') },
        { id: 'ps32', genre: 'basic', label: '片足重心（S字立ち）', tag: 'contrapposto, weight shifted on one leg, natural stance', svg: poseSvg('<circle cx="12" cy="5.5" r="2" fill="currentColor" stroke="none"/><path d="M12 8c1 2-1 4 0 6m-3-4l3-1 3 1.5M12 14l-1.5 6M12 14l2.5 6"/>') },
        { id: 'ps2', genre: 'basic', label: '腰に手', tag: 'standing confidently with both hands resting on hips, elbows angled outward', svg: poseSvg('<circle cx="12" cy="5.5" r="2" fill="currentColor" stroke="none"/><path d="M12 8v6m0-5l-3.5 2 3.5 1.5m0-3.5l3.5 2-3.5 1.5M12 14l-2 6m2-6l2 6"/>') },
        { id: 'ps1', genre: 'basic', label: '腕組み', tag: 'standing confidently with both arms crossed firmly across the chest', svg: poseSvg('<circle cx="12" cy="5.5" r="2" fill="currentColor" stroke="none"/><path d="M12 8v6M8.5 11h7M12 14l-2 6m2-6l2 6"/>') },
        { id: 'ps3', genre: 'basic', label: 'ポケットに手', tag: 'standing casually with both hands tucked inside pockets, relaxed shoulders', svg: poseSvg('<circle cx="12" cy="5.5" r="2" fill="currentColor" stroke="none"/><path d="M12 8v6m0-5l-2.5 4.5m2.5-4.5l2.5 4.5M12 14l-2 6m2-6l2 6"/>') },
        { id: 'ps4', genre: 'basic', label: '背中で手を組む', tag: 'standing straight with both hands clasped neatly behind the back', svg: poseSvg('<circle cx="12" cy="5.5" r="2" fill="currentColor" stroke="none"/><path d="M12 8v6m-2.5-3.5l2.5 3 2.5-3M12 14l-2 6m2-6l2 6"/>') },
        { id: 'ps5', genre: 'basic', label: '椅子に座る', tag: 'seated naturally on a chair, back upright, hands resting lightly on thighs', svg: poseSvg('<circle cx="10" cy="6" r="2" fill="currentColor" stroke="none"/><path d="M10 8.5v5.5h5v5.5"/><path d="M7 10v9.5M7 15h8" opacity="0.45"/>') },
        { id: 'ps33', genre: 'basic', label: '正座する', tag: 'sitting neatly in traditional seiza posture on the floor with hands resting on thighs', svg: poseSvg('<circle cx="12" cy="7" r="2" fill="currentColor" stroke="none"/><path d="M12 9.5v5.5m0 0h4l-2 3H9.5z"/>') },
        { id: 'ps20', genre: 'basic', label: 'しゃがみ込む', tag: 'crouching down low with knees bent and one hand resting lightly on knee', svg: poseSvg('<circle cx="9.5" cy="8" r="2" fill="currentColor" stroke="none"/><path d="M9.5 10.5l1.5 5 4-3.5 1.5 4.5H9"/>') },
        { id: 'ps13', genre: 'basic', label: '頬杖', tag: 'propping chin on hands, resting chin on hand', svg: poseSvg('<circle cx="12" cy="6.5" r="2" fill="currentColor" stroke="none"/><path d="M12 9v6m0-4l3-1.5-1.5-2M6 17h12"/>') },
        { id: 'ps34', genre: 'basic', label: 'カメラへ指差し', tag: 'pointing playfully directly toward the camera with one index finger extended', svg: poseSvg('<circle cx="11" cy="6" r="2" fill="currentColor" stroke="none"/><path d="M11 8.5v6m0-4.5l6-1.5m-6 1.5l-3 3m3 1.5l-2 5.5m2-5.5l2 5.5"/>') },
        { id: 'ps14', genre: 'basic', label: '振り返る直前', tag: 'just before turning back, candid mid-motion', svg: poseSvg('<circle cx="12" cy="6" r="2" fill="currentColor" stroke="none"/><path d="M12 8.5v6m-2.5 5l2.5-5 2.5 5M15 6a3 3 0 0 1 2 4"/>') },
        { id: 'ps16', genre: 'basic', label: '風を受け止める', tag: 'standing quietly feeling the breeze, hair and hem swaying', svg: poseSvg('<circle cx="12" cy="5.5" r="2" fill="currentColor" stroke="none"/><path d="M12 8v6m0-4.5l-3.5 3m3.5-3l3.5 3M12 14l-2 6m2-6l2 6"/><path d="M4 9c3-1 6 1 9 0" opacity="0.45"/>') },
        { id: 'ps15', genre: 'basic', label: '楽器演奏に没頭', tag: 'head bowed slightly, absorbed in playing an instrument', svg: poseSvg('<circle cx="12" cy="6.5" r="2" fill="currentColor" stroke="none"/><path d="M12 9v5.5m0-4l-3 2 3 1m0-3l3 2-3 1m0 1l-2 5.5m2-5.5l2 5.5"/>') },
        { id: 'ps6', genre: 'action', label: '剣を構える', tag: 'sword stance, holding sword, battle stance', svg: poseSvg('<circle cx="10" cy="6" r="2" fill="currentColor" stroke="none"/><path d="M10 8.5v5.5m0-4l5-1m-5 5l-3 5.5m3-5.5l3.5 5.5"/><path d="M14 10l5-6" stroke-width="2"/>') },
        { id: 'ps7', genre: 'action', label: '居合・抜刀構え', tag: 'iaido stance, drawing katana', svg: poseSvg('<circle cx="11" cy="7.5" r="2" fill="currentColor" stroke="none"/><path d="M11 10l-1 4m1-4l4 1m-4-1l-3 1.5m2 2.5l-3.5 5m3.5-5l4 4.5"/><path d="M6 13.5l11-2" stroke-width="1.8"/>') },
        { id: 'ps8', genre: 'action', label: '魔法詠唱・魔力発動', tag: 'casting spell, glowing magic circle', svg: poseSvg('<circle cx="10" cy="6" r="2" fill="currentColor" stroke="none"/><path d="M10 8.5v6m0-4.5l5.5-2m-5.5 6.5l-2 5m2-5l2.5 5"/><circle cx="18" cy="8" r="2.5" stroke-dasharray="2 1"/>') },
        { id: 'ps35', genre: 'action', label: '超能力発動（掌底）', tag: 'psychic pose with outstretched palm, levitating debris', svg: poseSvg('<circle cx="10" cy="6" r="2" fill="currentColor" stroke="none"/><path d="M10 8.5v6m0-4.5l6-1m-6 5.5l-2.5 5m2.5-5l3 5"/><path d="M17.5 6.5v5M19.5 7.5v3" opacity="0.6"/>') },
        { id: 'ps19', genre: 'action', label: '銃を構える', tag: 'aiming gun, tactical stance', svg: poseSvg('<circle cx="10" cy="6" r="2" fill="currentColor" stroke="none"/><path d="M10 8.5v6m0-4.5l5.5-.5m-5.5 5l-2.5 5m2.5-5l3 5"/><path d="M15.5 9.5h3v1.5"/>') },
        { id: 'ps10', genre: 'action', label: '走る・疾走', tag: 'sprinting forward dynamically, torso leaning forward, legs mid-stride, arms pumping in motion', svg: poseSvg('<circle cx="13" cy="5.5" r="2" fill="currentColor" stroke="none"/><path d="M13 8l-2 5.5m1.5-4.5l4-1m-4 1l-3.5 2m2 2.5l-4 4.5m4-4.5l4.5 2.5-1.5 3"/>') },
        { id: 'ps36', genre: 'action', label: 'ガッツポーズ', tag: 'guts pose, triumphant fist pump', svg: poseSvg('<circle cx="12" cy="6" r="2" fill="currentColor" stroke="none"/><path d="M12 8.5v6m0-4.5l-4-3.5m4 3.5l4-3.5m-4 8l-2 5.5m2-5.5l2 5.5"/>') },
        { id: 'ps37', genre: 'action', label: 'orz・がっくり', tag: 'orz pose on floor, defeated comedic reaction', svg: poseSvg('<circle cx="6.5" cy="13.5" r="2" fill="currentColor" stroke="none"/><path d="M8.5 14l6-1 3 5m-9-4l-1.5 4.5m7.5-5.5v5.5"/>') },
        { id: 'ps_ext1', genre: 'basic', label: '振り返り（肩越し）', tag: 'looking back over shoulder', extendedOnly: true, svg: poseSvg('<circle cx="12" cy="6" r="2" fill="currentColor" stroke="none"/><path d="M12 8.5v6m-2 5.5l2-5.5 2 5.5"/>') },
        { id: 'ps_ext2', genre: 'basic', label: 'くつろぎ・寝そべり', tag: 'lounging gracefully, lying on stomach', extendedOnly: true, svg: poseSvg('<circle cx="6" cy="12" r="2" fill="currentColor" stroke="none"/><path d="M8 13.5h8l3.5-3.5m-11.5 3.5l-2 4"/>') },
        { id: 'ps42', genre: 'action', label: '土下座・大慌て（4コマ）', tag: 'comical panic pose', desc: '4コマ・ギャグ向きの大慌てアクション', svg: poseSvg('<circle cx="6.5" cy="11.5" r="2" fill="currentColor" stroke="none"/><path d="M8.5 12.5l5.5 1 3.5 5m-8.5-5.5l-2.5 5m4-9l2-3.5m2.5 4l2-3.5"/><path d="M4.5 7l1.5 1.5M6.5 5.5V7.5" opacity="0.65"/>') },
        { id: 'ps43', genre: 'basic', label: '足を組んで座る', tag: 'sitting on chair with legs crossed gracefully, relaxed poised posture', desc: '余裕や色気が出るチェア座り', svg: poseSvg('<circle cx="10" cy="5.5" r="2" fill="currentColor" stroke="none"/><path d="M10 8v5.5h5l-2.5 6m2.5-6l2.5 3.5-1.5 2.5"/><path d="M7 9.5v9.5M7 14.5h8" opacity="0.4"/>') },
        { id: 'ps44', genre: 'daily', label: '体育座り（膝抱え）', tag: 'hugging knees to chest while seated on the floor, compact introspective posture', desc: '内省・切なさ・守りたい雰囲気に', svg: poseSvg('<circle cx="10" cy="7.5" r="2" fill="currentColor" stroke="none"/><path d="M10 10l1.5 6.5h4.5l-2-4.5-3.5 2.5"/><path d="M5 17h14" opacity="0.35"/>') },
        { id: 'ps45', genre: 'basic', label: '壁にもたれかかる', tag: 'leaning casually against a wall with one shoulder, relaxed cool stance', desc: 'クール系・街角スナップの定番', svg: poseSvg('<path d="M7 3v18" opacity="0.45"/><circle cx="11.5" cy="5.5" r="2" fill="currentColor" stroke="none"/><path d="M10.5 8l1.5 6m-1.5-4.5l3.5 3m-2 1.5l-1 6m1-6l3 6"/>') },
        { id: 'ps46', genre: 'daily', label: '机に突っ伏す・肘をつく', tag: 'leaning forward over a desk with elbows resting on the tabletop', desc: '教室やカフェのくつろぎ・気だるげ構図', svg: poseSvg('<circle cx="12.5" cy="9.5" r="2" fill="currentColor" stroke="none"/><path d="M8 14.5l4-2.5 4 2.5M6 15h12M9 15v5m6-5v5"/>') },
        { id: 'ps47', genre: 'action', label: '跳躍・ジャンプ', tag: 'leaping dynamically into mid-air with knees bent, energetic airborne pose', desc: '躍動感・明るさ・解放感のある一瞬', svg: poseSvg('<circle cx="12" cy="4.5" r="2" fill="currentColor" stroke="none"/><path d="M12 7l-1 5m0-3.5l-4-2m4 2l4.5-2.5m-4.5 6l-3 3 2.5 2m.5-5l3.5 2-1.5 3"/><path d="M5 20h14" opacity="0.35" stroke-dasharray="2 2"/>') },
        { id: 'ps48', genre: 'daily', label: '口元に人差し指（シーッ）', tag: 'pressing one index finger lightly against lips in a playful shushing gesture', desc: '秘密・小悪魔・ミステリアスな仕草', svg: poseSvg('<circle cx="12" cy="6" r="2" fill="currentColor" stroke="none"/><path d="M12 8.5v6m0-4l2.5-1V6.5m-2.5 4l-3 3m3 1l-2 5.5m2-5.5l2 5.5"/>') },
        { id: 'ps49', genre: 'daily', label: '口元を手で覆う', tag: 'covering mouth gently with fingertips in a soft shy or surprised gesture', desc: '照れ・驚き・お上品な笑いに', svg: poseSvg('<circle cx="12" cy="6" r="2" fill="currentColor" stroke="none"/><path d="M12 8.5v6m0-4l-3-1.5 1.8-1.5m1.2 3l3-1.5-1.8-1.5m-1.2 7l-2 5.5m2-5.5l2 5.5"/>') },
        { id: 'ps50', genre: 'daily', label: '眼鏡をクイッと直す', tag: 'adjusting glasses bridge calmly with fingertips, poised intelligent gesture', desc: '知的・冷静・キメ台の定番ジェスチャー', svg: poseSvg('<circle cx="11.5" cy="6" r="2" fill="currentColor" stroke="none"/><path d="M9.6 5.8h3.8"/><path d="M11.5 8.5v6m0-4l4-2.5-1.5-2m-2.5 4.5l-3 3m3 1l-2 5.5m2-5.5l2 5.5"/>') },
        { id: 'ps51', genre: 'idol', label: '手をこちらへ差し出す', tag: 'extending one open hand warmly toward the viewer in an inviting gesture', desc: '誘いかけ・親密感・主観カットに', svg: poseSvg('<circle cx="10.5" cy="6" r="2" fill="currentColor" stroke="none"/><path d="M10.5 8.5v6m0-4l6.5-1.5m-6.5 1.5l-3 3m3 1l-2 5.5m2-5.5l2 5.5"/><circle cx="17.8" cy="8.8" r="1.1"/>') },
        { id: 'ps52', genre: 'basic', label: '服の裾・スカートをつまむ', tag: 'lightly pinching the hem of skirt or coat with fingertips in a graceful gesture', desc: '可憐さ・緊張・お辞儀のニュアンス', svg: poseSvg('<circle cx="12" cy="5.5" r="2" fill="currentColor" stroke="none"/><path d="M12 8v3l-3.5 5h7L12 11m-2.5-1.5l-2 5.5m7-5.5l2 5.5m-5.5 1l-.5 4.5m3-4.5l.5 4.5"/>') },
        { id: 'ps53', genre: 'basic', label: '少し首をかしげる', tag: 'head tilted slightly to one side with gentle curiosity', desc: '疑問・愛嬌・聞き手の自然な傾き', svg: poseSvg('<circle cx="13.2" cy="5.7" r="2" fill="currentColor" stroke="none"/><path d="M12.5 8l-.5 6.5m0-4.5l-3 3m3-3l3 3m-3 1.5l-2 5.5m2-5.5l2 5.5"/>') },
        { id: 'ps54', genre: 'basic', label: '少し前傾・身を乗り出す', tag: 'leaning torso slightly forward toward viewer, engaged expressive posture', desc: '会話感・期待・距離の近さを演出', svg: poseSvg('<circle cx="13.8" cy="5.8" r="2" fill="currentColor" stroke="none"/><path d="M13 8l-2 6.5m1.3-4.3l3.2 1.8m-3.2-1.8l-3.3 2.8m2 1.5l-2 5.5m2-5.5l2.8 5.5"/>') },
        { id: 'ps55', genre: 'romantic', label: '傘をこちらへ差し出す（相合傘）', tag: 'sharing an umbrella tilted toward viewer, warm inviting shelter in rain', desc: '観覧者に傘をそっと差し出す相合傘の仕草。主観POV・雨のロマンティック演出に', svg: poseSvg('<path d="M5 9.5a7 6 0 0 1 14 0z"/><path d="M12 9.5v6.5"/><circle cx="9.2" cy="12" r="1.7" fill="currentColor" stroke="none"/><path d="M9.2 14v5m0-3.5l5-1m-5 4.5l-1.6 3m1.6-3l1.8 3"/>') },
        { id: 'ps56', genre: 'romantic', label: '花束を胸に抱える（差し出す）', tag: 'cradling a small bouquet against chest, soft romantic floral gesture', desc: '花束をそっと胸に抱える可憐でロマンティックな仕草。デートや告白シーンに', svg: poseSvg('<circle cx="12" cy="5.8" r="2" fill="currentColor" stroke="none"/><path d="M12 8.2v6.3m0-4.2l-3.2 2.4 2.2 1.4m1-3.8l3.2 2.2-2 1.6m-1.2.4l-2 5.5m2-5.5l2 5.5"/><circle cx="13.8" cy="11.2" r="1.4"/><circle cx="15.2" cy="12.2" r="1.1"/>') },
        { id: 'ps57', genre: 'romantic', label: '胸元に手を当てる（ときめき）', tag: 'placing one hand softly over heart, tender emotional gesture on chest', desc: '胸にそっと手を当てて高鳴りや想いを表現する、ロマンティックな感情仕草', svg: poseSvg('<circle cx="12" cy="5.8" r="2" fill="currentColor" stroke="none"/><path d="M12 8.2v6.3m0-4.2l2.8 1.5-1.6 1.5m-1.2-3l-3.2 3m3.2 1.5l-2 5.5m2-5.5l2 5.5"/><path d="M13 10.6s-1-.6-1-1.2a.6.6 0 0 1 1-.3.6.6 0 0 1 1 .3c0 .6-1 1.2-1 1.2z" fill="currentColor" stroke="none"/>') },
        { id: 'ps58', genre: 'romantic', label: '頬に手を添える（うっとり）', tag: 'resting fingertips softly against cheek, gentle dreamy romantic pose', desc: '指先を頬にそっと添える、恋心や照れ・うっとり感を引き立てる仕草', svg: poseSvg('<circle cx="11.8" cy="6" r="2" fill="currentColor" stroke="none"/><path d="M11.8 8.3v6.2m0-4.2l3.4-1.8-1.5-1.8m-1.9 3.6l-3.2 3m3.2 1.2l-2 5.5m2-5.5l2 5.5"/>') },
        { id: 'ps59', genre: 'romantic', label: '両手でそっと手を差し出す（手つなぎ誘い）', tag: 'reaching both hands gently toward viewer, inviting to hold hands intimately', desc: '画面手前の相手へ両手をそっと伸ばす、手つなぎ・主観POV向きの親密ポーズ', svg: poseSvg('<circle cx="10.5" cy="5.8" r="2" fill="currentColor" stroke="none"/><path d="M10.5 8.2v6.3m0-4.2l6.2-1.2m-6.2 2.2l6 1m-6 2.2l-2 5.5m2-5.5l2.2 5.5"/><circle cx="17.6" cy="9" r="1"/><circle cx="17.4" cy="12.2" r="1"/>') },
        { id: 'ps60', genre: 'romantic', label: 'ベンチに腰掛け隣を空ける', tag: 'sitting gracefully on a bench, space left beside, relaxed romantic posture', desc: 'ベンチに腰掛けて隣に空間を空ける、デートや二人きりの空気感を誘う座り体勢', svg: poseSvg('<circle cx="8.8" cy="6.8" r="2" fill="currentColor" stroke="none"/><path d="M8.8 9v5h4.5v5.5"/><path d="M4.5 14h15M6 14v5.5M18 14v5.5M4.5 10.5h15" opacity="0.45"/>') },
        { id: 'ps61', genre: 'romantic', label: '近距離で見上げる（甘え距離）', tag: 'looking softly upward from close distance, intimate gentle head angle', desc: 'すぐそばから少し見上げるような親密な角度。主観POVや距離の近さを演出', svg: poseSvg('<circle cx="11.6" cy="7.5" r="2.2" fill="currentColor" stroke="none"/><path d="M12.2 9.8l-.2 5.2m0-4l-3.2 2.8m3.2-2.8l3.2 2.2m-3.2 1.8l-1.8 5m1.8-5l2 5"/><path d="M15.5 4.8l1.8-1.8m0 0h-1.6m1.6 0v1.6" opacity="0.7"/>') },
        { id: 'ps62', genre: 'romantic', label: '手すり・バルコニーにもたれる', tag: 'leaning lightly against a balcony railing, serene twilight silhouette', desc: 'バルコニーや海辺の手すりに軽く体を預ける、夜景・夕暮れのロマンティックな佇まい', svg: poseSvg('<circle cx="10.5" cy="6" r="2" fill="currentColor" stroke="none"/><path d="M10.8 8.3l1.2 6m-.5-3.8l4.5.8m-4 3l-1.8 5.7m1.8-5.7l2.5 5.7"/><path d="M4 12.2h16M7 12.2v7.8M17 12.2v7.8" opacity="0.45"/>') }
      ]
    },
    outfit: {
      name: '衣装バリエーション',
      multi: false,
      items: [
        { id: 'of1', genre: 'fantasy', label: '騎士プレートアーマー', tag: 'wearing ornate knight armor, silver breastplate, cape, gauntlets', svg: outfitSvg('M10 11l-3 18h22l-3-18z', 'M13 11h10l1 10H12z', 'M11 11l3-1h8l3 1v4h-3v5h-8v-5h-3z', '<path d="M14 14h8v2h-8z" fill="#e2e8f0"/>') },
        { id: 'of2', genre: 'fantasy', label: '魔導士ローブ・ドレス', tag: 'wearing white and navy blue mage dress with gold trim, frilled sleeves, leather belt, knee-high boots', svg: outfitSvg('M11 12l-3 20h20l-3-20z', 'M14 11h8l3 20H11z', 'M13 11h10l1 8H12z', '<path d="M13 19h10v2H13z" fill="#f59e0b"/>') },
        { id: 'of3', genre: 'fantasy', label: '冒険者・盗賊の軽装', tag: 'wearing leather tunic, hooded cloak, utility belt, fingerless gloves, boots', svg: outfitSvg('M10 11l-2 16h20l-2-16z', 'M14 20h8v12h-8z', 'M13 11h10l1 10H12z', '<path d="M12 19h12v2H12z" fill="#78350f"/>') },
        { id: 'of4', genre: 'fantasy', label: 'ゴシック・お嬢様ドレス', tag: 'wearing gothic lolita dress, frills, lace, ribbons, corset', svg: outfitSvg('', 'M13 11h10l5 19H8z', 'M14 11h8v7h-8z', '<path d="M9 28h18v2H9z" fill="#f8fafc"/>') },
        { id: 'of10', genre: 'fantasy', label: '中世貴族・軍服', tag: 'wearing military uniform, epaulettes, medals, cape', svg: outfitSvg('M9 11l-2 19h22l-2-19z', 'M14 21h8v11h-8z', 'M12 11h12v11H12z', '<path d="M11 11h3v2h-3zm11 0h3v2h-3z" fill="#fbbf24"/>') },
        { id: 'of13', genre: 'fantasy', label: '旅人のマント・チュニック', tag: 'wearing traveler hooded cloak, linen tunic, leather satchel, boots', svg: outfitSvg('M9 10l-2 17h22l-2-17z', 'M14 22h8v10h-8z', 'M13 12h10l2 12H11z') },
        { id: 'of21', genre: 'fantasy', label: '漢服・チャイナドレス', tag: 'wearing qipao cheongsam dress, stand-up collar, side slit', svg: outfitSvg('', 'M14 11h8v20l-4-3v3h-4z', 'M15 10h6v2h-6z', '<path d="M16 12l4 2" stroke="#fbbf24" stroke-width="1.2"/>') },
        { id: 'of22', genre: 'fantasy', label: '修道女・聖職者服', tag: 'wearing clerical vestments, nun habit, draped robe', svg: outfitSvg('M12 6c0-2 12-2 12 0l3 25H9z', 'M13 11h10l2 20H11z', 'M14 11h8v5h-8z', '<path d="M18 14v6m-2-4h4" stroke="#e2e8f0" stroke-width="1.2"/>') },
        { id: 'of23', genre: 'fantasy', label: 'スチームパンク衣装', tag: 'wearing steampunk outfit, leather corset, brass goggles, ruffled blouse', svg: outfitSvg('', 'M13 11h10l4 17H9z', 'M14 15h8v5h-8z', '<circle cx="16" cy="7" r="1.2" fill="#f59e0b"/><circle cx="20" cy="7" r="1.2" fill="#f59e0b"/>') },
        { id: 'of5', genre: 'sf', label: 'サイバーパンク・テックウェア', tag: 'wearing cyberpunk streetwear, techwear jacket, neon accents, visor, straps', svg: outfitSvg('', 'M14 21h8v11h-8z', 'M11 11h14l1 10H10z', '<path d="M12 13h12M15 24h6" stroke="#22d3ee" stroke-width="1.4"/>') },
        { id: 'of6', genre: 'sf', label: 'パイロットスーツ・メカ', tag: 'wearing futuristic bodysuit, mechanical armor parts, glowing core', svg: outfitSvg('', 'M13 11h10l1 21h-4v-9h-4v9h-4z', 'M12 11h12v5H12z', '<circle cx="18" cy="15" r="1.8" fill="#38bdf8"/>') },
        { id: 'of14', genre: 'sf', label: '近未来ラボ・研究者コート', tag: 'wearing futuristic white lab coat over sleek dark turtleneck, sci-fi badge', svg: outfitSvg('', 'M14 11h8v20h-8z', 'M11 11h4v18h-4zm10 0h4v18h-4z', '<path d="M15 11h6v2h-6z" fill="#1e293b"/>') },
        { id: 'of7', genre: 'japanese', label: '武士・剣士の着物と袴', tag: 'wearing traditional crimson and black kimono, dark hakama, katana sheathed at waist, tabi socks', svg: outfitSvg('', 'M12 20h12l2 12H10z', 'M12 11h12l1 9H11z', '<path d="M12 19h12v2H12z" fill="#dc2626"/>') },
        { id: 'of8', genre: 'japanese', label: '巫女装束', tag: 'wearing miko outfit, white kosode, red hakama', svg: outfitSvg('', 'M12 19h12l2 13H10z', 'M12 11h12v8H12z', '<path d="M12 19h12l2 13H10z" fill="#dc2626" opacity="0.85"/>') },
        { id: 'of9', genre: 'japanese', label: '忍者装束', tag: 'wearing shinobi ninja outfit, scarf, kunai', svg: outfitSvg('', 'M13 11h10l1 21h-4v-9h-4v9h-4z', 'M14 10h8v3h-8z', '<path d="M12 16h12v2H12z" fill="#334155"/>') },
        { id: 'of15', genre: 'japanese', label: '浴衣・夏祭り着物', tag: 'wearing patterned traditional summer yukata with obi sash', svg: outfitSvg('', 'M13 11h10l1 20H12z', 'M13 11l5 5 5-5z', '<path d="M13 18h10v3H13z" fill="#f472b6"/>') },
        { id: 'of11', genre: 'modern', label: 'ブレザー制服', tag: 'wearing modern Japanese high school uniform, navy blazer, plaid skirt, red ribbon tie, loafers', svg: outfitSvg('', 'M13 20h10l2 7H11z', 'M12 11h12v9H12z', '<path d="M17 12l1 3 1-3z" fill="#ef4444"/>') },
        { id: 'of12', genre: 'modern', label: 'セーラー服', tag: 'wearing Japanese school sailor uniform, pleated skirt, ribbon', svg: outfitSvg('', 'M13 20h10l2 7H11z', 'M13 11h10v9H13z', '<path d="M13 11l5 4 5-4v2l-5 4-5-4z" fill="#1d4ed8"/>') },
        { id: 'of24', genre: 'modern', label: '学ラン・詰襟', tag: 'wearing traditional black gakuran school uniform, stand-up collar', svg: outfitSvg('', 'M14 21h8v11h-8z', 'M13 10h10v11H13z', '<path d="M18 11v9" stroke="#fbbf24" stroke-width="1.2"/>') },
        { id: 'of16', genre: 'modern', label: 'スーツ・ジャケット', tag: 'wearing tailored dark business suit, crisp dress shirt, necktie', svg: outfitSvg('', 'M14 21h8v11h-8z', 'M12 11h12v10H12z', '<path d="M17 11h2l-.5 6h-1z" fill="#1e293b"/>') },
        { id: 'of17', genre: 'modern', label: 'カジュアル・パーカー', tag: 'wearing oversized casual hoodie, denim jeans, sneakers', svg: outfitSvg('M14 8h8v4h-8z', 'M14 21h8v11h-8z', 'M11 11h14v10H11z', '<path d="M15 17h6v3h-6z" fill="#cbd5e1"/>') },
        { id: 'of18', genre: 'modern', label: 'トレンチコート私服', tag: 'wearing beige trench coat over knit sweater, scarf, ankle boots', svg: outfitSvg('', 'M14 22h8v10h-8z', 'M11 11h14l1 17H10z', '<path d="M11 19h14v1.5H11z" fill="#78350f"/>') },
        { id: 'of19', genre: 'modern', label: 'メイド服', tag: 'wearing classic black and white maid outfit with frilled apron', svg: outfitSvg('', 'M13 11h10l4 18H9z', 'M15 11h6v15h-6z', '<path d="M14 19h8l2 9H12z" fill="#ffffff"/>') },
        { id: 'of25', genre: 'modern', label: 'オーバーオール・作業着', tag: 'wearing denim overalls over t-shirt, workwear', svg: outfitSvg('', 'M12 11h12v9H12z', 'M14 15h8v16h-3v-7h-2v7h-3z', '<path d="M15 11v4m6-4v4" stroke="#475569" stroke-width="1.5"/>') },
        { id: 'of_ext1', genre: 'modern', label: 'シンプル水着（ビキニ）', tag: 'stylish bikini swimwear', extendedOnly: true, svg: outfitSvg('', '', '', '<path d="M14 14h8l-1 3h-6zm-1 8h10l-5 4z" fill="#f43f5e"/>') },
        { id: 'of_ext2', genre: 'modern', label: 'ワンピース水着', tag: 'one-piece swimsuit', extendedOnly: true, svg: outfitSvg('', 'M14 13h8v11l-4 2-4-2z', '', '<path d="M15 11v2m6-2v2" stroke="#2563eb" stroke-width="1.2"/>') },
        { id: 'of_ext3', genre: 'fantasy', label: '肩出しスリットドレス', tag: 'off-shoulder high-slit evening dress', extendedOnly: true, svg: outfitSvg('', 'M13 14h10l2 17h-5v-9l-2 9h-5z', '', '<path d="M13 14h10v2H13z" fill="#be185d"/>') },
        { id: 'of_ext4', genre: 'modern', label: 'サテンキャミ（部屋着）', tag: 'silk camisole loungewear', extendedOnly: true, svg: outfitSvg('', 'M14 13h8v11H14z', '', '<path d="M15 11v2m6-2v2" stroke="#f472b6" stroke-width="1"/>') },
        { id: 'of20', genre: 'modern', label: 'アイドルステージ衣装', tag: 'wearing sparkling idol stage costume with ribbons, skirt, thigh-high boots', svg: outfitSvg('', 'M13 19h10l4 8H9z', 'M14 11h8v8h-8z', '<path d="M16 14l2 2 2-2" stroke="#fde047" stroke-width="1.5" fill="none"/>') }
      ]
    },
    outfitColor: {
      name: '服の色（衣装に自動反映）',
      multi: false,
      items: [
        { id: 'oc_red', label: '赤', swatch: '#dc2626', tag: 'red' },
        { id: 'oc_black', label: '黒', swatch: '#111827', tag: 'black' },
        { id: 'oc_white', label: '白', swatch: '#f8fafc', tag: 'white' },
        { id: 'oc_blue', label: '青', swatch: '#2563eb', tag: 'blue' },
        { id: 'oc_sky', label: '水色', swatch: '#38bdf8', tag: 'light blue' },
        { id: 'oc_green', label: '緑', swatch: '#16a34a', tag: 'green' },
        { id: 'oc_yellow', label: '黄', swatch: '#eab308', tag: 'yellow' },
        { id: 'oc_orange', label: 'オレンジ', swatch: '#ea580c', tag: 'orange' },
        { id: 'oc_purple', label: '紫', swatch: '#7c3aed', tag: 'purple' },
        { id: 'oc_pink', label: 'ピンク', swatch: '#ec4899', tag: 'pink' },
        { id: 'oc_charcoal', label: 'チャコール', swatch: '#334155', tag: 'charcoal grey' },
        { id: 'oc_ivory', label: 'アイボリー', swatch: '#f5f0e1', tag: 'ivory' },
        { id: 'oc_espresso', label: 'エスプレッソ茶', swatch: '#4a3222', tag: 'espresso brown' },
        { id: 'oc_olive', label: 'オリーブドラブ', swatch: '#556b2f', tag: 'olive drab' },
        { id: 'oc_navy', label: 'ネイビー', swatch: '#1e3a5f', tag: 'navy blue' },
        { id: 'oc_burgundy', label: 'バーガンディ', swatch: '#6d1a2c', tag: 'burgundy' },
        { id: 'oc_pastel_pink', label: 'パステルピンク', swatch: '#f9c5d1', tag: 'pastel pink' },
        { id: 'oc_dusty_pink', label: 'くすみピンク', swatch: '#c9939b', tag: 'dusty pink' },
        { id: 'oc_powder_blue', label: 'パウダーブルー', swatch: '#b6d5e8', tag: 'powder blue' },
        { id: 'oc_lavender', label: 'ラベンダー', swatch: '#c8b6e2', tag: 'lavender' },
        { id: 'oc_sage', label: 'セージグリーン', swatch: '#a3b899', tag: 'sage green' },
        { id: 'oc_antique_gold', label: 'アンティーク金', swatch: '#b8943e', tag: 'antique gold' }
      ]
    },
    outfitColorPattern: {
      name: '服装の配色パターン',
      multi: false,
      items: [
        { id: 'ocp_mono', label: '単色濃淡', tag: 'monochromatic color scheme', desc: '同系色の明暗だけでまとめ、大人っぽく洗練された統一感を出します。' },
        { id: 'ocp_twotone', label: '2色構成', tag: 'two-tone color scheme', desc: '主色と副色の2色で構成し、すっきり見やすくキャラ立ちを良くします。' },
        { id: 'ocp_block', label: '面分割', tag: 'color-block design', desc: 'パーツごとに色をはっきり切り替え、ポップでモダンな衣装にします。' },
        { id: 'ocp_trim', label: '縁取り差し色', tag: 'contrast piping trim', desc: '襟や袖の縁にだけ差し色を効かせ、服のシルエットを引き締めます。' },
        { id: 'ocp_lining', label: '裏地差し色（深紅）', tag: 'with crimson inner lining', desc: 'マントや袖口の裏に深紅を仕込み、動きや裏地が見えた時に映えさせます。' },
        { id: 'ocp_ombre', label: '裾グラデ', tag: 'ombre faded hem', desc: '裾に向かって淡く色変化させ、ドレスや和装に優雅な流れを足します。' }
      ]
    },
    outfitParts: {
      name: '衣装：襟・袖・トップス追加',
      multi: true,
      items: [
        { id: 'op1', label: 'セーラー襟', tag: 'sailor collar', svg: outfitSvg('', '', 'M13 11h10v8H13z', '<path d="M13 11l5 4 5-4v2l-5 4-5-4z" fill="#1d4ed8"/>') },
        { id: 'op2', label: 'タートルネック', tag: 'turtleneck', svg: outfitSvg('', '', 'M13 11h10v9H13z', '<path d="M16 9h4v3h-4z" fill="#475569"/>') },
        { id: 'op3', label: 'オフショルダー', tag: 'off-the-shoulder', svg: outfitSvg('', 'M13 14h10v8H13z', '', '<path d="M11 14h14v2H11z" fill="#94a3b8"/>') },
        { id: 'op4', label: 'リボンタイ', tag: 'ribbon tie', svg: outfitSvg('', '', 'M13 11h10v9H13z', '<path d="M16 12l2 1.5L20 12v3l-2-1.5L16 15z" fill="#ef4444"/>') },
        { id: 'op5', label: 'パフスリーブ（膨らみ袖）', tag: 'puff sleeves', svg: outfitSvg('', 'M14 11h8v10h-8z', 'M10 11a3 3 0 1 1 4 4zm16 0a3 3 0 1 0-4 4z') },
        { id: 'op6', label: 'ビショップ袖（手首絞り）', tag: 'bishop sleeves', svg: outfitSvg('', 'M14 11h8v10h-8z', 'M10 11l4 1-1 8h-3zm16 0l-4 1 1 8h3z') },
        { id: 'op7', label: '振袖・広い袖', tag: 'wide kimono sleeves', svg: outfitSvg('', 'M14 11h8v10h-8z', 'M9 11h5v14H9zm13 0h5v14h-5z') },
        { id: 'op8', label: '萌え袖（手隠れ長袖）', tag: 'oversized sleeves, hand-covering sleeves', svg: outfitSvg('', 'M14 11h8v10h-8z', 'M10 11h4v12h-4zm12 0h4v12h-4z') },
        { id: 'op9', label: '付け袖（肩空き）', tag: 'detached sleeves, arm warmers', svg: outfitSvg('', 'M14 11h8v10h-8z', 'M10 14h3v7h-3zm13 0h3v7h-3z') },
        { id: 'op10', label: 'コルセット（腰絞り）', tag: 'underbust corset', svg: outfitSvg('', 'M14 11h8v10h-8z', '', '<path d="M14 16h8v4h-8z" fill="#334155"/>') },
        { id: 'op11', label: 'ケープ・ショール', tag: 'capelet, shoulder shawl', svg: outfitSvg('', '', 'M10 11h16l2 6H8z') },
        { id: 'op12', label: 'マオカラー・立ち襟', tag: 'mandarin standing collar' },
        { id: 'op13', label: 'ピークドラペル（礼装襟）', tag: 'peak lapel' },
        { id: 'op14', label: 'ジャボ付き襟', tag: 'jabot collar with ruffled trim' },
        { id: 'op15', label: 'ベルスリーブ（鐘袖）', tag: 'bell sleeves' },
        { id: 'op16', label: 'スラッシュドスリーブ', tag: 'slashed sleeves revealing inner lining' },
        { id: 'op17', label: 'ダブルブレスト前立て', tag: 'double-breasted placket' },
        { id: 'op18', label: 'アシンメトリージップ', tag: 'asymmetrical zip closure' }
      ]
    },
    outfitBottom: {
      name: '衣装：ボトムス・靴・脚',
      multi: true,
      items: [
        { id: 'ob1', label: 'プリーツスカート', tag: 'pleated skirt', svg: outfitSvg('', 'M13 20h10l3 8H10z', '', '<path d="M15 20v8m3-8v8m3-8v8" stroke="#cbd5e1" stroke-width="1"/>') },
        { id: 'ob2', label: 'フレア・Aラインスカート', tag: 'flared A-line skirt', svg: outfitSvg('', 'M13 20h10l5 10H8z') },
        { id: 'ob3', label: 'スリット入りロング', tag: 'high-slit maxi skirt', svg: outfitSvg('', 'M13 20h10l1 12h-5v-7l-2 7h-5z') },
        { id: 'ob4', label: 'ティアード・フリル', tag: 'tiered ruffled skirt', svg: outfitSvg('', 'M13 20h10l3 4H10zm-2 4h14l2 5H9z') },
        { id: 'ob5', label: 'カーゴパンツ', tag: 'cargo pants, utility pockets', svg: outfitSvg('', 'M13 20h10v12h-4v-8h-2v8h-4z', '', '<path d="M12 23h2v3h-2zm10 0h2v3h-2z" fill="#334155"/>') },
        { id: 'ob6', label: 'ワイドパンツ', tag: 'wide-leg pants', svg: outfitSvg('', 'M12 20h12l2 12h-5v-8h-6v8h-5z') },
        { id: 'ob7', label: 'ショートパンツ', tag: 'shorts', svg: outfitSvg('', 'M13 20h10v5h-4v-2h-2v2h-4z') },
        { id: 'ob8', label: 'ニーハイソックス', tag: 'thigh-high socks', svg: outfitSvg('', '', '', '<path d="M13 24h3v9h-3zm7 0h3v9h-3z" fill="#1e293b"/>') },
        { id: 'ob9', label: '絶対領域（ミニ＋ニーハイ）', tag: 'zettai ryouiki, thigh-highs with mini skirt', svg: outfitSvg('', 'M13 20h10l2 4H11z', '', '<path d="M13 26h3v7h-3zm7 0h3v7h-3z" fill="#1e293b"/>') },
        { id: 'ob10', label: 'ロングブーツ', tag: 'knee-high boots', svg: outfitSvg('', '', '', '<path d="M13 25h3v8h-3zm7 0h3v8h-3z" fill="#78350f"/>') },
        { id: 'ob11', label: 'スニーカー', tag: 'sneakers', svg: outfitSvg('', '', '', '<path d="M12 31h4v2h-4zm8 0h4v2h-4z" fill="#ef4444"/>') },
        { id: 'ob12', label: 'ハイヒール', tag: 'high heels', svg: outfitSvg('', '', '', '<path d="M13 31h3v2h-3zm7 0h3v2h-3z" fill="#be185d"/>') },
        { id: 'ob13', label: 'マーメイドスカート', tag: 'mermaid fishtail skirt' },
        { id: 'ob14', label: 'フィッシュテール（前後差裾）', tag: 'asymmetrical high-low hem skirt' },
        { id: 'ob15', label: 'アコーディオンプリーツ', tag: 'accordion pleats skirt' },
        { id: 'ob16', label: 'パラッツォ（極太ワイド）', tag: 'wide-leg palazzo trousers' }
      ]
    },
    outfitGear: {
      name: '衣装：鎧・装備・二次元',
      multi: true,
      items: [
        { id: 'og1', label: '肩当て（ポールドロン）', tag: 'ornate pauldrons', svg: outfitSvg('', '', '', '<path d="M10 10l4 1v4h-4zm16 0l-4 1v4h4z" fill="#475569"/>') },
        { id: 'og2', label: '胸甲（ブレストプレート）', tag: 'steel breastplate', svg: outfitSvg('', '', 'M13 11h10l-1 8h-8z') },
        { id: 'og3', label: '籠手・腕当て', tag: 'gauntlets, bracers', svg: outfitSvg('', '', '', '<path d="M10 16h3v5h-3zm13 0h3v5h-3z" fill="#475569"/>') },
        { id: 'og4', label: 'フード付きマント', tag: 'hooded cloak', svg: outfitSvg('M10 8h16l3 22H7z', '') },
        { id: 'og5', label: 'タクティカルベスト', tag: 'tactical vest, chest rig', svg: outfitSvg('', '', 'M13 11h10v9H13z', '<path d="M14 14h3v3h-3zm5 0h3v3h-3z" fill="#334155"/>') },
        { id: 'og6', label: 'ベルト・バックル多め', tag: 'excessive belts, buckles and straps', svg: outfitSvg('', '', '', '<path d="M13 19h10v1.5H13zm0 3h10v1.5H13zm0 4h4v1.5h-4z" fill="#78350f"/>') },
        { id: 'og7', label: '左右非対称・片袖', tag: 'asymmetrical outfit, single sleeve', svg: outfitSvg('', 'M14 11h8v10h-8z', 'M10 11h4v10h-4z') },
        { id: 'og8', label: 'なびくマフラー・羽衣', tag: 'floating long scarf', svg: outfitSvg('M18 11c5-2 10 0 14 4-4 1-8 2-12 0z', '', '', '<path d="M14 10h8v3h-8z" fill="#ef4444"/>') },
        { id: 'og9', label: '光るネオン・魔法ライン', tag: 'glowing neon trim, magical runes on fabric', svg: outfitSvg('', '', 'M13 11h10v10H13z', '<path d="M13 12h10M13 20h10" stroke="#22d3ee" stroke-width="1.5"/>') }
      ]
    },
    outfitMaterial: {
      name: '衣装：素材・質感・着崩し',
      multi: true,
      items: [
        { id: 'om1', label: '使い込まれた革', tag: 'distressed worn leather', desc: '擦れやシワのある革の質感で、旅慣れた実在感や重厚感を加えます。' },
        { id: 'om2', label: '光沢サテン・シルク', tag: 'glossy satin, silk texture', desc: 'なめらかな光沢とドレープが上品な高級布地。礼装やドレスに最適です。' },
        { id: 'om3', label: '透けるシフォン・レース', tag: 'sheer translucent chiffon, lace', desc: '向こうが透ける軽やかな布地やレースで、可憐さや涼やかさを出します。' },
        { id: 'om4', label: '厚手ニット・ウール', tag: 'chunky knitted wool', desc: '網目がふっくらした編み物で、秋冬の温もりと柔らかな生活感を足します。' },
        { id: 'om5', label: '傷・凹み（歴戦の鎧）', tag: 'scratched dented metal armor', desc: '細かい傷や凹みのある金属鎧で、歴戦のリアリティと説得力を出します。' },
        { id: 'om6', label: 'ほつれ・ボロボロ・泥跳ね', tag: 'frayed tattered hem, mud-splattered', desc: '裾のほつれや汚れで、過酷な旅路や戦闘直後の空気感を伝えます。' },
        { id: 'om7', label: '襟元外し・前開き', tag: 'unbuttoned collar, open jacket', desc: 'ボタンを外したラフな着こなしで、抜け感やリラックス感を演出します。' },
        { id: 'om8', label: 'ジャケット肩掛け', tag: 'draped coat over shoulders', desc: '上着を肩に羽織るスタイルで、貫禄やこなれた格好良さを出します。' },
        { id: 'om9', label: 'オーバーサイズ・ダボッと', tag: 'oversized relaxed fit', desc: 'ダボッとした余裕のあるサイズ感で、親しみやすさや華奢さを強調します。' },
        { id: 'om10', label: '体にぴったりフィット', tag: 'form-fitting tailored fit', desc: '体のラインに沿ったタイトな仕立てで、シャープさや動きやすさを出します。' },
        { id: 'om11', label: '金襴・ブロケード', tag: 'brocade fabric with woven gold pattern', desc: '金糸の織り模様が入る豪華な織物。和装・宮廷衣装・神官服に映えます。' },
        { id: 'om12', label: 'リップストップナイロン', tag: 'matte ripstop nylon', desc: '格子柄でマットな軽量機能素材。現代ストリートやタクティカル服向きです。' },
        { id: 'om13', label: 'ヘリンボーンツイード', tag: 'herringbone tweed', desc: '細かな山形模様の英国調ウール地。知的でクラシカルな雰囲気になります。' },
        { id: 'om14', label: 'エナメル（光沢革）', tag: 'glossy patent leather', desc: '鏡のように鋭く反射する光沢革で、クールで都会的な強さを足します。' },
        { id: 'om15', label: 'ヘビーベルベット', tag: 'heavy velvet', desc: '光を吸い込む深い光沢の厚手布地。ゴシックや重厚な礼装にぴったりです。' },
        { id: 'om16', label: 'シアーオーガンザ', tag: 'sheer organza', desc: 'ハリと透明感を両立した薄い生地で、ふわりと広がる装飾に最適です。' }
      ]
    },
    background: {
      name: '背景・シチュエーション',
      multi: false,
      items: [
        { id: 'bg1', genre: 'fantasy', label: '古代の森の遺跡', tag: 'ancient ruins, crumbling stone pillars, overgrown temple', svg: bgSvg('<path d="M6 19V9M10 19V7M18 19v-8"/><path d="M5 7h6"/>') },
        { id: 'bg2', genre: 'fantasy', label: 'ステンドグラス大聖堂', tag: 'stained glass cathedral, gothic rose window, grand sanctuary', svg: bgSvg('<path d="M6 20V11a6 6 0 0 1 12 0v9"/><circle cx="12" cy="10" r="2.8"/><path d="M12 7.2v5.6M9.2 10h5.6"/>') },
        { id: 'bg3', genre: 'fantasy', label: '魔法図書館', tag: 'vast magical library, floating books, tall bookshelves', svg: bgSvg('<path d="M5 6v13M9 6v13M15 6v13M19 6v13M5 10h4M15 13h4"/>') },
        { id: 'bg18', genre: 'fantasy', label: '魔法陣・召喚祭壇', tag: 'magic circle background, glowing arcane runes, summoning altar', svg: bgSvg('<circle cx="12" cy="12" r="5.5"/><polygon points="12,7 16.5,14.5 7.5,14.5" opacity="0.7"/><circle cx="12" cy="12" r="1.5"/>') },
        { id: 'bg19', genre: 'fantasy', label: '浮遊島・天空神殿', tag: 'floating islands, sky temple, crystal cavern', svg: bgSvg('<path d="M6 12h12l-2 4H8z"/><path d="M9 12V8h6v4"/>') },
        { id: 'bg10', genre: 'fantasy', label: '中世ヨーロッパの石畳', tag: 'medieval cobblestone street, timber-framed tavern, lanterns', svg: bgSvg('<path d="M4 19V11l4-3 4 3v8M13 19v-6l3-2 4 2v6"/>') },
        { id: 'bg4', genre: 'sf', label: 'サイバー都市・ネオン路地', tag: 'cyberpunk metropolis, neon kanji signs, rain-slicked alley', svg: bgSvg('<rect x="4" y="6" width="3" height="12"/><rect x="17" y="5" width="3" height="13"/><path d="M7 18h10"/>') },
        { id: 'bg11', genre: 'sf', label: 'SF研究所・ホログラム', tag: 'sci-fi laboratory, cryogenic stasis pods, holographic displays', svg: bgSvg('<rect x="5" y="7" width="4" height="10" rx="2"/><rect x="15" y="7" width="4" height="10" rx="2"/><path d="M10 10h4M10 13h4"/>') },
        { id: 'bg20', genre: 'sf', label: '未来司令室・モニター', tag: 'command center, giant curved monitor, futuristic corridor', svg: bgSvg('<path d="M5 8c4-1.5 10-1.5 14 0v6c-4-1.5-10-1.5-14 0z"/><path d="M4 18h16"/>') },
        { id: 'bg7', genre: 'japanese', label: '神社・鳥居と石灯籠', tag: 'shinto shrine, torii gate, stone lanterns', svg: bgSvg('<path d="M5 7h14M6 10h12M8 7v12M16 7v12"/>') },
        { id: 'bg12', genre: 'japanese', label: '畳の道場・障子と縁側', tag: 'tatami dojo, shoji sliding doors, engawa', svg: bgSvg('<rect x="5" y="6" width="14" height="9"/><path d="M9.5 6v9M14.5 6v9M5 10.5h14"/>') },
        { id: 'bg6', genre: 'japanese', label: '江戸町並み・城下町', tag: 'edo period street, wooden machiya houses, japanese castle', svg: bgSvg('<path d="M4 11l4-3 4 3M12 11l4-3 4 3M5 11v8M19 11v8"/>') },
        { id: 'bg21', genre: 'japanese', label: '月夜の竹林', tag: 'moonlit bamboo grove, bamboo forest', svg: bgSvg('<circle cx="15" cy="7" r="2" opacity="0.6"/><path d="M6 5v15M10 5v15M18 5v15"/>') },
        { id: 'bg22', genre: 'japanese', label: 'ススキ野原と満月', tag: 'misty susuki pampas grass field, full moon, jidaigeki atmosphere', svg: bgSvg('<circle cx="14" cy="7.5" r="2.5"/><path d="M5 19c1-3 2-5 3-6M9 19c1-3 1.5-5 2-6M16 19c-1-3-1.5-5-2-6"/>') },
        { id: 'bg23', genre: 'japanese', label: '提灯の夜祭り', tag: 'lantern-lit night festival, yatai food stalls', svg: bgSvg('<path d="M4 7c4 2 12 2 16 0"/><ellipse cx="8" cy="10" rx="1.3" ry="1.8"/><ellipse cx="12" cy="10.8" rx="1.3" ry="1.8"/><ellipse cx="16" cy="10" rx="1.3" ry="1.8"/>') },
        { id: 'bg8', genre: 'modern', label: '放課後の教室', tag: 'sunset classroom, school hallway, desks and chalkboard', svg: bgSvg('<rect x="5" y="6" width="14" height="6"/><path d="M6 16h4M14 16h4"/>') },
        { id: 'bg13', genre: 'modern', label: '学校の屋上・金網フェンス', tag: 'school rooftop, chain-link fence, blue sky with clouds', svg: bgSvg('<path d="M4 13h16M4 16h16M7 13v6M12 13v6M17 13v6"/><circle cx="16" cy="7" r="2" opacity="0.5"/>') },
        { id: 'bg9', genre: 'modern', label: 'カフェの窓際席', tag: 'cafe window seat, cozy interior, wooden tables', svg: bgSvg('<rect x="5" y="6" width="6" height="8"/><path d="M12 15h7M15.5 15v4"/>') },
        { id: 'bg14', genre: 'modern', label: '踏切・駅のホーム', tag: 'railroad crossing, train platform, utility poles', svg: bgSvg('<path d="M4 17l16-8M4 18h16M8 6v12"/>') },
        { id: 'bg16', genre: 'nature', label: '広大な草原と入道雲', tag: 'blue sky with cumulonimbus clouds, vast sunlit meadow', svg: bgSvg('<path d="M6 10a2.5 2.5 0 0 1 5-1 3 3 0 0 1 5.5 1.5H6z"/><path d="M3 17h18"/>') },
        { id: 'bg15', genre: 'nature', label: '霧の静かな湖畔', tag: 'tranquil misty lake, distant mountains, ocean horizon', svg: bgSvg('<path d="M3 13l5-4 4 3 4-4 5 5"/><path d="M4 16.5h16" opacity="0.6"/>') },
        { id: 'bg17', genre: 'nature', label: '雪原と針葉樹の森', tag: 'snowy landscape, evergreen pine trees', svg: bgSvg('<polygon points="8,8 5,15 11,15"/><polygon points="16,9 13,15 19,15"/><path d="M3 18h18"/>') },
        { id: 'bg24', genre: 'battle', label: '戦場・剣の墓場', tag: 'war-torn battlefield, graveyard of swords, tattered war banners', svg: bgSvg('<path d="M7 18l1-9M12 18V7M17 18l-1-8M5 18h14"/>') },
        { id: 'bg25', genre: 'battle', label: '崩壊した廃墟都市', tag: 'ruined city, collapsed skyscrapers, exposed rebar', svg: bgSvg('<path d="M5 19V9l4 2v8M13 19V7l5 3v9"/>') },
        { id: 'bg26', genre: 'battle', label: 'ひび割れ・浮遊瓦礫', tag: 'cracked asphalt, radial impact crater, levitating debris', svg: bgSvg('<path d="M4 17h16M12 17l-4-3M12 17l5-2"/><polygon points="7,7 10,8 8,10"/><polygon points="16,6 18,8 15,9"/>') },
        { id: 'bg27', genre: 'battle', label: 'エネルギー結界（六角形）', tag: 'energy barrier, hexagonal force field, magic ward', svg: bgSvg('<polygon points="12,6 17,9 17,15 12,18 7,15 7,9"/>') },
        { id: 'bg28', genre: 'battle', label: '夜のビル屋上・ヘリポート', tag: 'rooftop battle at night, helipad', svg: bgSvg('<circle cx="12" cy="13" r="4.5"/><path d="M10.5 11v4M13.5 11v4M10.5 13h3"/>') },
        { id: 'bg5', genre: 'space', label: '宇宙船の観測窓・艦橋', tag: 'spaceship observation deck, giant viewport window looking out at starfield', svg: bgSvg('<polygon points="4,7 20,7 18,16 6,16"/><circle cx="9" cy="11" r=".8" fill="currentColor"/><circle cx="15" cy="10" r=".8" fill="currentColor"/>') },
        { id: 'bg29', genre: 'space', label: '環を持つ巨大惑星・星雲', tag: 'ringed planet, colorful nebula, deep space starfield', svg: bgSvg('<circle cx="12" cy="12" r="3.5"/><ellipse cx="12" cy="12" rx="7.5" ry="2.2" transform="rotate(-20 12 12)"/>') },
        { id: 'bg30', genre: 'space', label: '軌道リング・宇宙ステーション', tag: 'space station, orbital ring, space elevator', svg: bgSvg('<circle cx="12" cy="12" r="5.5" stroke-dasharray="3 1.5"/><path d="M12 4v16"/>') },
        { id: 'bg31', genre: 'space', label: '砕けた鏡面・星界空間', tag: 'astral plane, dimension rift, shattered glass space', svg: bgSvg('<path d="M12 5l2 5 5 2-5 2-2 5-2-5-5-2 5-2z"/>') },
        { id: 'bg32', genre: 'sf', label: '都市型・高層ビル街＆高架橋', tag: 'dense skyscraper district with elevated highways' },
        { id: 'bg33', genre: 'japanese', label: '田舎型・水田と農道', tag: 'rural rice paddies and narrow farm road, distant mountains' },
        { id: 'bg34', genre: 'sf', label: '廃駅・地下鉄ホーム', tag: 'abandoned subway station' },
        { id: 'bg35', genre: 'japanese', label: '満月のススキ野原', tag: 'susuki grass field under full moon' },
        { id: 'bg36', genre: 'modern', label: '都市の歩道橋（夕焼け向け）', tag: 'overhead pedestrian bridge above busy road' },
        { id: 'bg37', genre: 'modern', label: '田舎の無人駅', tag: 'unmanned countryside train station, single track' },
        { id: 'bg38', genre: 'fantasy', label: '荒野の剣の墓標', tag: 'sword graveyard on barren plain' },
        { id: 'bg39', genre: 'modern', label: '自分の部屋（ベッド＆机）', tag: 'cozy modern bedroom, single bed, study desk, window with soft daylight', svg: bgSvg('<rect x="4" y="13" width="11" height="4" rx="0.8"/><path d="M4 13v-2.5h4V13M16 12h4v5M16.5 12v-2.5h3V12M5 5.5h5v4H5z"/>') },
        { id: 'bg40', genre: 'modern', label: '日当たりの良いリビング', tag: 'bright modern living room, comfortable sofa, wooden coffee table, sunlit curtains', svg: bgSvg('<rect x="4" y="5.5" width="7" height="6"/><path d="M12.5 14h7.5v3h-7.5zM13.5 14v-2h5.5v2M5 16h5.5M6.5 16v2M9 16v2"/>') },
        { id: 'bg41', genre: 'modern', label: '夜の自室（デスクライト）', tag: 'dimly lit personal room at night, warm desk lamp glow, computer desk and bookshelves', svg: bgSvg('<path d="M4 15h16M7 15v3M17 15v3"/><path d="M6.5 15v-3.5l2.5-2.5M8 8.5l2.5 1.5"/><rect x="13" y="9" width="5" height="4" rx="0.5"/>') },
        { id: 'bg42', genre: 'modern', label: 'ワンルームの窓辺・カーテン', tag: 'apartment window side, sheer white curtains fluttering gently, bright indoor light', svg: bgSvg('<rect x="5" y="5" width="14" height="12"/><path d="M12 5v12M5 11h14M6 5c1.5 4 1 8 2.5 12M18 5c-1.5 4-1 8-2.5 12"/>') },
        { id: 'bg43', genre: 'modern', label: '静かな図書館・本棚', tag: 'quiet modern library interior, wooden reading tables, neat rows of bookshelves', svg: bgSvg('<rect x="4.5" y="5.5" width="6" height="11"/><path d="M4.5 9h6M4.5 12.5h6M13 13.5h7M14.5 13.5v4M18.5 13.5v4M13.5 11h3"/>') },
        { id: 'bg44', genre: 'modern', label: 'にぎやかな駅前通り・商店街', tag: 'lively Japanese shopping street, storefronts and awnings, casual daytime town bustle', svg: bgSvg('<path d="M3.5 9h17l-1.5 3h-14L3.5 9z"/><path d="M5 12v6M12 12v6M19 12v6M3.5 18h17M8.5 9v3M15.5 9v3"/>') },
        { id: 'bg45', genre: 'modern', label: '大通りの交差点・横断歩道', tag: 'modern city street intersection, crosswalk stripes, traffic lights and storefronts', svg: bgSvg('<path d="M4 18l3-5h10l3 5M7 18l1-5M11 18l.5-5M15 18l-.5-5"/><rect x="16" y="5.5" width="2.5" height="6" rx="0.8"/><path d="M17.25 11.5v3"/>') },
        { id: 'bg46', genre: 'modern', label: '夜のコンビニ前', tag: 'convenience store storefront at night, bright white glass windows spilling light onto sidewalk', svg: bgSvg('<rect x="4" y="6.5" width="16" height="10.5"/><path d="M4 9.5h16M10 12.5h4v4.5h-4zM5.5 11.5h3v3h-3zM15.5 11.5h3v3h-3z"/>') },
        { id: 'bg47', genre: 'modern', label: '住宅街の坂道・電柱', tag: 'quiet Japanese residential hillside street, utility poles, houses and tiled roofs', svg: bgSvg('<path d="M3.5 17.5l17-5"/><path d="M5 12.5V8l3-2 3 2v4.5M16 14V5.5M13.5 7h5"/>') },
        { id: 'bg48', genre: 'modern', label: '並木とベンチの近所の公園', tag: 'neighborhood city park, wooden park bench under leafy trees, paved walking path', svg: bgSvg('<circle cx="7.5" cy="8.5" r="3"/><path d="M7.5 11.5V17M12 14h7.5M12 16h7.5M13.5 14v4M18 14v4"/>') },
        { id: 'bg49', genre: 'modern', label: 'ショッピングモール・街角', tag: 'modern urban shopping district, glass-front boutiques, clean paved promenade', svg: bgSvg('<rect x="4" y="6" width="7" height="11"/><rect x="12.5" y="8" width="7.5" height="9"/><path d="M4 11h7M12.5 12h7.5M3.5 17h17"/>') },
        { id: 'bg50', genre: 'modern', label: '雨上がりの裏通り・路地', tag: 'quiet city back alley after rain, damp glistening asphalt, vending machines and small signs', svg: bgSvg('<path d="M4 18V6M20 18V6M4 18l5-4h6l5 4"/><rect x="14.5" y="10" width="3.5" height="6" rx="0.5"/><path d="M7.5 16.5h4"/>') },
        { id: 'bg51', genre: 'romantic', label: '夕焼けの海辺・波打ち際', tag: 'romantic sunset beach shoreline, warm golden waves, glowing horizon reflection', desc: '黄金色の夕日と波打ち際が輝く海辺。余韻や告白シーンに映える定番ロケーション', svg: bgSvg('<path d="M3 13.5h18"/><path d="M8 13.5a4 4 0 0 1 8 0" opacity="0.75"/><path d="M4 16.2c2.5-1 5 1 7.5 0s5-1 8.5 0"/><path d="M6 18.5c2-.7 4 .7 6 0s4-.7 6 0" opacity="0.6"/>') },
        { id: 'bg52', genre: 'romantic', label: '桜並木の春の小道', tag: 'cherry blossom lined path in spring, petal-covered walkway, sunlit sakura arch', desc: '桜のアーチと花びらが舞う春の小道。出会いやときめきの場面に', svg: bgSvg('<path d="M4.5 19V11c0-3 3-5.5 7.5-5.5s7.5 2.5 7.5 5.5v8"/><path d="M8 19l2.5-5h3L16 19" opacity="0.65"/><circle cx="7.5" cy="9" r="0.9" fill="currentColor" stroke="none"/><circle cx="15.8" cy="10.2" r="0.8" fill="currentColor" stroke="none"/><circle cx="12.2" cy="7.8" r="0.7" fill="currentColor" stroke="none"/>') },
        { id: 'bg53', genre: 'romantic', label: '満天の星空・展望丘', tag: 'starry night hilltop overlook, sweeping milky way sky, distant twinkling town lights', desc: '天の川と街の灯りを望む静かな展望の丘。二人きりの夜シーンに', svg: bgSvg('<path d="M3 18c4-4 14-4 18 0"/><path d="M6 14.5l1-1m8 0.5l1-1m-4-2l0.8-0.8" opacity="0.5"/><circle cx="6.5" cy="7.5" r="0.9" fill="currentColor" stroke="none"/><circle cx="12" cy="6.2" r="1.1" fill="currentColor" stroke="none"/><circle cx="17.2" cy="8.2" r="0.8" fill="currentColor" stroke="none"/><circle cx="9.2" cy="9.8" r="0.7" fill="currentColor" stroke="none"/><circle cx="14.8" cy="10.5" r="0.7" fill="currentColor" stroke="none"/>') },
        { id: 'bg54', genre: 'romantic', label: 'イルミネーションの冬の並木道', tag: 'winter avenue with warm fairy-light illuminations, glowing bokeh trees, night stroll', desc: '温かい電飾が木々を彩る冬の並木道。玉ボケと季節感あふれるデート情景', svg: bgSvg('<path d="M6.5 18.5V10M17.5 18.5V10"/><circle cx="6.5" cy="8.5" r="2.6" opacity="0.5"/><circle cx="17.5" cy="8.5" r="2.6" opacity="0.5"/><path d="M9 11c2 1.2 4 1.2 6 0" stroke-dasharray="1.4 1.4"/><circle cx="12" cy="11.8" r="0.9" fill="currentColor" stroke="none"/><path d="M4 18.5h16"/>') },
        { id: 'bg55', genre: 'romantic', label: '夕暮れの観覧車・遊園地', tag: 'twilight amusement park with glowing ferris wheel, pastel dusk sky, warm lights', desc: 'パステル色の黄昏空に観覧車が灯る遊園地。デートの帰り道やときめき演出に', svg: bgSvg('<circle cx="12" cy="10.5" r="4.8"/><circle cx="12" cy="10.5" r="1.1" fill="currentColor" stroke="none"/><path d="M12 5.7v9.6M7.2 10.5h9.6M8.6 7.1l6.8 6.8M15.4 7.1l-6.8 6.8" opacity="0.5"/><path d="M9 19l3-8.5L15 19M4 19h16"/>') },
        { id: 'bg56', genre: 'romantic', label: '薔薇の咲く洋館庭園・ガゼボ', tag: 'blooming rose garden with white gazebo, climbing ivy archways, sunlit manor terrace', desc: '白いガゼボと薔薇のアーチが広がる庭園。クラシックで華やかなロマンス向き', svg: bgSvg('<path d="M7.5 11.5c0-2.5 2-4.2 4.5-4.2s4.5 1.7 4.5 4.2H7.5z"/><path d="M8.5 11.5v7M15.5 11.5v7M12 11.5v7"/><path d="M4.5 18.5h15"/><circle cx="6.2" cy="14" r="1"/><circle cx="17.8" cy="14" r="1"/>') },
        { id: 'bg57', genre: 'romantic', label: 'キャンドル灯る夜景テラスカフェ', tag: 'night terrace cafe with warm candlelight, glowing city skyline, intimate evening mood', desc: '夜景を望むテラス席とテーブルのキャンドル。落ち着いた大人ロマンティックに', svg: bgSvg('<path d="M4 12h3V8h3v4h2V7h3v5h5" opacity="0.45"/><path d="M7 16h10M12 16v3"/><rect x="11" y="13.2" width="2" height="2.8" rx="0.4"/><path d="M12 11.5c.6.5.6 1.2 0 1.6-.6-.4-.6-1.1 0-1.6z" fill="currentColor" stroke="none"/>') },
        { id: 'bg58', genre: 'romantic', label: '夏祭りの花火と川辺', tag: 'summer night riverside with colorful fireworks, shimmering water reflections, lantern glow', desc: '夜空に開く花火と水面の反射。浴衣や夏の思い出カットに最適', svg: bgSvg('<path d="M12 6v2.2M12 11.8V14M8 10h2.2M13.8 10H16M9.2 7.2l1.5 1.5M14.8 7.2l-1.5 1.5M9.2 12.8l1.5-1.5M14.8 12.8l-1.5-1.5"/><path d="M3 16.2h18M5.5 18.5h4.5M14 18.5h4.5" opacity="0.65"/>') },
        { id: 'bg59', genre: 'romantic', label: '雨上がりの傘と街灯ベンチ', tag: 'rain-kissed park bench under warm streetlamp, glistening cobblestone twilight reflections', desc: '濡れた石畳に街灯が映る夕暮れのベンチ。相合傘やPOVシチュエーションに抜群', svg: bgSvg('<path d="M6.5 19V7.5c0-1 .8-1.8 1.8-1.8h1.2"/><circle cx="9.8" cy="6.6" r="1.2" opacity="0.65"/><path d="M11 14.5h8M11 12.2h8M12 14.5v4M18 14.5v4"/><path d="M4 19h16"/>') },
        { id: 'bg60', genre: 'romantic', label: '花畑と黄昏のバルコニー', tag: 'flower-draped stone balcony overlooking sunlit meadow, gentle dusk sky breeze', desc: '花に彩られた石造りのバルコニーから花畑を望む、物語性あふれる黄昏情景', svg: bgSvg('<path d="M4 13.5h16M6.5 13.5v5.5M12 13.5v5.5M17.5 13.5v5.5M4 19h16"/><circle cx="8" cy="11.2" r="1.1"/><circle cx="15.5" cy="11.4" r="1.1"/><path d="M4 9c3-1.5 6-1.5 9 0s4.5 1 7-.5" opacity="0.45"/>') }
      ]
    },
    lighting: {
      name: 'ライティング（環境光）',
      multi: true,
      items: [
        { id: 'lt1', label: '逆光（輪郭が光り浮き立つ）', tag: 'backlighting, rim light, glowing hair edges', desc: '背後からの光で髪や肩の輪郭が縁取られ、キャラが背景からドラマチックに浮き立ちます。', svg: miniSvg('<circle cx="10" cy="6" r="3" opacity="0.45"/><circle cx="10" cy="10" r="2.2" fill="currentColor" stroke="none"/><path d="M6.5 17c0-2 1.5-3.2 3.5-3.2s3.5 1.2 3.5 3.2"/>') },
        { id: 'lt2', label: '夕焼け（ゴールデンアワー）', tag: 'sunset, golden hour lighting, warm orange glow, long shadows', desc: '低い位置からの暖かいオレンジ色の光と長い影が、エモーショナルで叙情的な空気を作ります。', svg: miniSvg('<path d="M2 15h16"/><path d="M6 15a4 4 0 0 1 8 0" fill="currentColor" opacity="0.25"/><path d="M10 6v2M4.5 9l1.5 1.5M15.5 9L14 10.5"/>') },
        { id: 'lt3', label: '木漏れ日', tag: 'dappled sunlight, sunbeams filtering through canopy', desc: '木々の葉の隙間から差し込む光斑と光の筋が、自然で生き生きとした立体感を出します。', svg: miniSvg('<circle cx="5" cy="4" r="1.5" fill="currentColor" opacity="0.4" stroke="none"/><circle cx="10" cy="3.5" r="1.5" fill="currentColor" opacity="0.4" stroke="none"/><path d="M5 7l4 9M10 6.5l4 9.5M14.5 7l2.5 6"/>') },
        { id: 'lt4', label: 'ネオンの照り返し（SF夜景）', tag: 'neon cyan and magenta rim lighting on character, colorful reflections', desc: '左右からシアンやマゼンタの鮮やかなネオン光が差し、夜の都会・SFらしい質感になります。', svg: miniSvg('<path d="M3 4v12M17 4v12" stroke-width="2"/><circle cx="10" cy="9" r="2.2" fill="currentColor" stroke="none"/><path d="M7 16c0-1.8 1.3-2.8 3-2.8s3 1 3 2.8"/>') },
        { id: 'lt5', label: 'シネマティック照明', tag: 'cinematic lighting, depth of field', desc: '映画のワンシーンのように明暗のメリハリと奥行きをつけ、主役に視線を集めます。', svg: miniSvg('<path d="M10 2L4 17h12L10 2z" fill="currentColor" opacity="0.15" stroke="none"/><path d="M10 2L4 17M10 2l6 15"/><circle cx="10" cy="11" r="2" fill="currentColor" stroke="none"/>') },
        { id: 'lt6', label: '北向き窓の片側光(1灯)', tag: 'single soft directional light from a north-facing overcast window', desc: '片側の窓から入る柔らかく均一な自然光。強すぎない陰影で透明感のある肌や服になります。', svg: miniSvg('<rect x="2.5" y="4" width="4" height="8" rx="0.5"/><path d="M8 6l7 4M8 10l7 4" opacity="0.55"/><circle cx="13" cy="11" r="2" fill="currentColor" stroke="none"/>') },
        { id: 'lt7', label: '焚き火1灯の輪郭光', tag: 'single low campfire off-frame casting a narrow warm rim light', desc: '下からの暖色の光だけが暗闇の中でキャラの下半身や顔の輪郭を照らし、親密さ・緊張感を出します。', svg: miniSvg('<path d="M10 17c-1.8 0-2.5-1.2-2.5-2.3 0-1.3 1.5-2.7 2.5-3.7 1 1 2.5 2.4 2.5 3.7 0 1.1-.7 2.3-2.5 2.3z" fill="currentColor" opacity="0.3"/><path d="M5 10l3-2M15 10l-3-2" opacity="0.6"/>') },
        { id: 'lt8', label: '斜め西日1灯', tag: 'single low late-afternoon sunbeam cutting diagonally', desc: '斜め横から差し込む強い午後の光が、画面を斜めに横切るドラマチックな影を作ります。', svg: miniSvg('<circle cx="16" cy="5" r="2" fill="currentColor" opacity="0.35"/><path d="M13 7l-9 9M15 9l-8 8"/>') },
        { id: 'lt9', label: '街灯1灯のトップライト', tag: 'harsh overhead light from a single streetlamp casting deep stark shadows', desc: '真上1灯からの強い光で頭や肩が照らされ、足元に深い影が落ちる夜の孤独・サスペンス調。', svg: miniSvg('<path d="M7 3h6l-1 2H8L7 3z" fill="currentColor"/><path d="M8 5l-3 12M12 5l3 12" opacity="0.5"/><circle cx="10" cy="11" r="1.8" fill="currentColor" stroke="none"/>') },
        { id: 'lt10', label: '朝霧の柔らかい拡散光', tag: 'soft diffused morning light filtering through mist', desc: '霧で光が全体に優しく散らばり、輪郭がふんわり溶ける幻想的で穏やかな朝の空気になります。', svg: miniSvg('<circle cx="10" cy="6.5" r="2.2" opacity="0.45"/><path d="M3 11.5c2.5-1 4.5 1 7 0s4.5-1 7 0M4 15c2-1 4 1 6 0s4-1 6 0"/>') },
        { id: 'lt11', label: '背景は絵画風・キャラはくっきり', tag: 'painterly scenic background paired with clean cel-shaded character', desc: '背景を柔らかな絵画調に抑え、キャラの線と塗りをくっきり立ててアニメ映画のような見栄えにします。', svg: miniSvg('<rect x="2.5" y="3.5" width="15" height="13" rx="1.5" opacity="0.4"/><circle cx="10" cy="8.5" r="2.2" fill="currentColor" stroke="none"/><path d="M6.5 15.5c0-1.8 1.5-2.8 3.5-2.8s3.5 1 3.5 2.8"/>') },
        { id: 'lt_ext1', label: 'ムーディ間接照明', tag: 'warm moody ambient lighting', desc: '室内の柔らかな間接照明が肌や衣装を包み、落ち着いた大人っぽい雰囲気を演出します。', extendedOnly: true, svg: miniSvg('<path d="M4 15h12M6 15V9a4 4 0 0 1 8 0v6" opacity="0.5"/><circle cx="10" cy="9" r="1.8" fill="currentColor" stroke="none"/>') }
      ]
    },
    charTraits: {
      name: '種族パーツ・メガネ・装飾',
      multi: true,
      items: [
        { id: 'ct1', label: 'エルフ耳', tag: 'pointed elf ears' },
        { id: 'ct2', label: '猫耳（ケモ耳）', tag: 'cat ears' },
        { id: 'ct3', label: '狐・狼耳', tag: 'fox ears' },
        { id: 'ct4', label: '角（悪魔・竜）', tag: 'curved horns' },
        { id: 'ct5', label: '天使の翼', tag: 'white feathered wings' },
        { id: 'ct6', label: '悪魔の翼', tag: 'bat-like demon wings' },
        { id: 'ct7', label: 'もふもふ尻尾', tag: 'fluffy tail' },
        { id: 'ct8', label: '丸メガネ', tag: 'round glasses' },
        { id: 'ct9', label: 'フレームメガネ', tag: 'stylish eyeglasses' },
        { id: 'ct10', label: '片目眼帯', tag: 'eyepatch' },
        { id: 'ct11', label: '目元のほくろ', tag: 'beauty mark under eye' },
        { id: 'ct12', label: '小さな頬の傷', tag: 'small facial scar' },
        { id: 'ct13', label: 'そばかす', tag: 'freckles' },
        { id: 'ct14', label: '絆創膏（頬）', tag: 'bandaid on cheek' },
        { id: 'ct15', label: '発光紋章・タトゥー', tag: 'glowing magic markings' },
        { id: 'ct16', label: '機械義手（サイバー）', tag: 'cybernetic prosthetic arm' },
        { id: 'ct17', label: '竜・魔族の角', tag: 'curved dragon horns' },
        { id: 'ct18', label: '悪魔の尻尾', tag: 'demon tail' },
        { id: 'ct19', label: '機械義足', tag: 'cybernetic prosthetic leg' },
        { id: 'ct20', label: '口元のほくろ', tag: 'beauty mark near lip' }
      ]
    },
    heldItem: {
      name: '持ち物・小道具',
      multi: true,
      items: [
        { id: 'hi1', genre: 'weapon', label: '片手剣・ロングソード', tag: 'holding a steel sword' },
        { id: 'hi2', genre: 'weapon', label: '日本刀', tag: 'holding a katana' },
        { id: 'hi3', genre: 'weapon', label: '魔法の杖', tag: 'holding a wooden magic staff' },
        { id: 'hi4', genre: 'weapon', label: '本・魔導書', tag: 'holding an open book' },
        { id: 'hi5', genre: 'daily', label: '傘・和傘', tag: 'holding an umbrella' },
        { id: 'hi6', genre: 'daily', label: 'カップ・紅茶', tag: 'holding a warm teacup' },
        { id: 'hi7', genre: 'daily', label: 'スマホ', tag: 'holding a smartphone' },
        { id: 'hi8', genre: 'hobby', label: 'ランタン・灯り', tag: 'holding a glowing lantern' },
        { id: 'hi9', genre: 'hobby', label: '花束', tag: 'holding a floral bouquet' },
        { id: 'hi10', genre: 'wearable', label: 'ショルダーバッグ', tag: 'wearing a leather shoulder bag' },
        { id: 'hi11', genre: 'wearable', label: '旅の荷物（革鞄・マント）', tag: 'a worn leather travel bag and folded cloak' },
        { id: 'hi12', genre: 'weapon', label: '弓・アロー', tag: 'holding a recurve wooden bow and arrow' },
        { id: 'hi13', genre: 'weapon', label: '盾・バックラー', tag: 'holding a small round metal shield' },
        { id: 'hi14', genre: 'weapon', label: '薬瓶・ポーション', tag: 'holding a glowing glass potion bottle' },
        { id: 'hi15', genre: 'weapon', label: '巻物・古地図', tag: 'holding an unrolled parchment map scroll' },
        { id: 'hi16', genre: 'weapon', label: '水晶玉', tag: 'holding a glowing crystal orb' },
        { id: 'hi17', genre: 'daily', label: 'コーヒー・タンブラー', tag: 'holding a takeaway coffee cup' },
        { id: 'hi18', genre: 'daily', label: 'クレープ・スイーツ', tag: 'holding a sweet crepe wrapped in paper' },
        { id: 'hi19', genre: 'daily', label: 'おにぎり・軽食', tag: 'holding a triangular rice ball onigiri' },
        { id: 'hi20', genre: 'daily', label: '団子・和菓子', tag: 'holding a skewer of three-color dango' },
        { id: 'hi21', genre: 'daily', label: '瓶ソーダ・ドリンク', tag: 'holding a chilled glass soda bottle' },
        { id: 'hi22', genre: 'hobby', label: '一眼・フィルムカメラ', tag: 'holding a vintage film camera' },
        { id: 'hi23', genre: 'hobby', label: 'スケッチブック＆鉛筆', tag: 'holding a sketchbook and pencil' },
        { id: 'hi24', genre: 'hobby', label: 'アコギ・ギター', tag: 'holding an acoustic guitar' },
        { id: 'hi25', genre: 'hobby', label: 'バイオリン', tag: 'holding a wooden violin and bow' },
        { id: 'hi26', genre: 'japanese', label: '扇子', tag: 'holding a Japanese folding fan' },
        { id: 'hi27', genre: 'japanese', label: 'うちわ', tag: 'holding a Japanese round uchiwa fan' },
        { id: 'hi28', genre: 'japanese', label: '提灯・紙灯籠', tag: 'holding a softly glowing Japanese paper lantern' },
        { id: 'hi29', genre: 'japanese', label: 'お守り・絵馬', tag: 'holding a traditional Japanese lucky charm omamori' },
        { id: 'hi30', genre: 'hobby', label: '懐中時計', tag: 'holding an antique brass pocket watch' },
        { id: 'hi31', genre: 'wearable', label: 'リュックサック（装着）', tag: 'wearing a canvas backpack' },
        { id: 'hi32', genre: 'wearable', label: 'ヘッドホン首掛け（装着）', tag: 'wearing headphones casually around the neck' },
        { id: 'hi33', genre: 'wearable', label: '肩乗りの小鳥（相棒）', tag: 'a tiny cute bird perched calmly on the shoulder' },
        { id: 'hi34', genre: 'wearable', label: '浮遊する精霊・使い魔', tag: 'a tiny glowing floating spirit hovering near the shoulder' }
      ]
    },
    colorPalette: {
      name: 'テーマ別・配色パレット',
      multi: false,
      items: [
        { id: 'cpal1', label: '清楚・ロイヤル（白×紺×金）', swatches: ['#FFFFFF', '#1E3A8A', '#F59E0B'], tag: 'harmonized white, deep navy blue, and gold accent color palette', desc: '白ベースに紺と金を効かせた王道で上品な配色。清楚・騎士・学園向きです。' },
        { id: 'cpal2', label: 'クール・モノトーン（黒×銀×蒼）', swatches: ['#0F172A', '#CBD5E1', '#38BDF8'], tag: 'sleek black, silver, and ice blue accent color palette', desc: '黒×銀に氷青を差した都会的でシャープな配色。クール系に鉄板です。' },
        { id: 'cpal3', label: '情熱・暖色（赤×茶×クリーム）', swatches: ['#B91C1C', '#78350F', '#FEF3C7'], tag: 'warm crimson, earthy brown, and cream color palette', desc: '赤・茶・クリームの暖かな組み合わせ。情熱的・冒険・秋装に映えます。' },
        { id: 'cpal4', label: '森林・ナチュラル（深緑×ベージュ×金）', swatches: ['#14532D', '#D6D3D1', '#D97706'], tag: 'forest green, warm beige, and antique gold color palette', desc: '深緑とベージュに古金を添えた落ち着いた自然配色。旅人やエルフ向きです。' },
        { id: 'cpal5', label: 'パステル・ゆめかわ（桃×水色×白）', swatches: ['#F472B6', '#7DD3FC', '#FFFFFF'], tag: 'soft pastel pink, sky blue, and white color palette', desc: '淡い桃×水色×白の軽やかな配色。ポップ・可愛い系や春テーマに最適です。' },
        { id: 'cpal6', label: 'ダークゴシック（黒×深紅×紫）', swatches: ['#18181B', '#881337', '#6B21A8'], tag: 'dark gothic black, deep burgundy, and violet color palette', desc: '黒に深紅と紫を重ねた重厚な配色。ダークファンタジーや夜シーン向きです。' },
        { id: 'cpal7', label: 'サイバーネオン（黒×シアン×桃）', swatches: ['#1E293B', '#22D3EE', '#EC4899'], tag: 'dark charcoal with glowing cyan and magenta neon accents', desc: '黒系にシアンとネオンピンクを効かせた未来都市の鮮烈な配色です。' },
        { id: 'cpal8', label: 'くすみパステル（淡桃×灰青×生成り）', swatches: ['#C9939B', '#B6D5E8', '#F5F0E1'], tag: 'muted dusty pink, powder blue, and ivory palette', desc: '彩度を落とした桃・灰青・生成りで、優しくトレンド感のある配色にします。' },
        { id: 'cpal9', label: 'ラベンダー春装（薄紫×セージ×白）', swatches: ['#C8B6E2', '#A3B899', '#FFFFFF'], tag: 'soft lavender, sage green, and pure white palette', desc: '薄紫とセージグリーンに白を合わせた、穏やかで透明感のある春配色です。' },
        { id: 'cpal10', label: 'アース旅装（茶×カーキ×真鍮）', swatches: ['#4A3222', '#556B2F', '#B8943E'], tag: 'espresso brown, olive drab, and burnished brass palette', desc: '焦茶・カーキ・真鍮の実用的なアースカラー。スチームパンクや旅装向きです。' },
        { id: 'cpal11', label: '儀礼・貴族（黒×深紅×古金）', swatches: ['#1E293B', '#6D1A2C', '#B8943E'], tag: 'charcoal grey, burgundy, and antique gold palette', desc: 'チャコール×深紅×古金の格調高い配色。貴族・軍服・重厚な礼装に映えます。' }
      ]
    },
    skinTone: {
      name: '肌色・トーン（素体3軸①）',
      multi: false,
      items: [
        { id: 'skt_fair', label: '色白・ペール', swatch: '#fde8df', tag: 'fair pale skin' },
        { id: 'skt_natural', label: '標準・自然', swatch: '#f5cfa8', tag: 'natural peach skin tone' },
        { id: 'skt_tan', label: '小麦・日焼け', swatch: '#d9a066', tag: 'sun-kissed tan skin' },
        { id: 'skt_dark', label: '褐色', swatch: '#8d5524', tag: 'dark brown skin' },
        { id: 'skt_fantasy', label: '異種族（青灰）', swatch: '#9db4c0', tag: 'pale fantasy blue-grey skin' },
        { id: 'skt_snow', label: '雪白・磁器肌', swatch: '#fff5f2', tag: 'luminous snow-white porcelain skin' },
        { id: 'skt_rosy', label: '桃肌・血色良', swatch: '#fbd3c8', tag: 'warm rosy fair skin tone' },
        { id: 'skt_olive', label: 'オリーブ肌', swatch: '#c9b28a', tag: 'subtle olive skin undertone' },
        { id: 'skt_bronze', label: 'ブロンズ褐色', swatch: '#b57642', tag: 'rich warm bronze skin' },
        { id: 'skt_jade', label: '異種族（淡翡翠）', swatch: '#b8d8cc', tag: 'ethereal pale jade fantasy skin' }
      ]
    },
    skinTexture: {
      name: '肌の質感（素体3軸②）',
      multi: false,
      items: [
        { id: 'skx_matte', label: 'マット（セル向け）', tag: 'smooth matte skin', desc: 'ツヤを抑えた滑らかな肌表現。アニメやセル塗りと相性抜群です。' },
        { id: 'skx_porcelain', label: '陶器肌（高貴・厚塗り）', tag: 'porcelain skin', desc: '白くキメの細かい磁器のような肌。高貴・人形・厚塗り調に映えます。' },
        { id: 'skx_sweat', label: '汗・ツヤ（運動後）', tag: 'slightly glistening skin', desc: '運動後や緊張でうっすら光る肌。スポーツや戦闘の熱量を伝えます。' },
        { id: 'skx_damp', label: '水滴・濡れ肌', tag: 'damp skin with water droplets', desc: '雨や水辺で濡れて水滴が付いた肌。夏や雨シーンの臨場感を高めます。' },
        { id: 'skx_soft', label: 'ふんわりソフト肌', tag: 'soft silky skin shading', desc: '境界がふんわり柔らかなシルク肌。優しさや透明感を際立たせます。' },
        { id: 'skx_freckles', label: 'そばかす混じり', tag: 'natural light freckles dusted across the skin', desc: '頬や鼻まわりに自然なそばかすを添え、親しみやすい個性を出します。' },
        { id: 'skx_dewy', label: 'ツヤ肌・ハイライト', tag: 'dewy luminous skin highlights', desc: '頬や肩にみずみずしい光を集めるツヤ肌。現代イラストの瑞々しさに。' },
        { id: 'skx_weathered', label: '歴戦・少しほこり', tag: 'subtle dust specks and light battle scuffs on skin', desc: 'わずかな埃や擦れ傷を残した肌で、冒険や戦場の実在感を出します。' }
      ]
    },
    skinBlush: {
      name: '肌の血色・痕跡（素体3軸③）',
      multi: false,
      items: [
        { id: 'skb_blush', label: 'ほんのり赤み（頬・肩）', tag: 'soft blush on cheeks and shoulders', desc: '頬や肩に淡い血色を足し、表情に温度感と生き生きした魅力を与えます。' },
        { id: 'skb_tanlines', label: '日焼け跡', tag: 'subtle tan lines', desc: '夏や海辺を連想させる日焼け跡で、季節感と健康的な印象を添えます。' },
        { id: 'skb_nose_ear', label: '鼻先・耳たぶ赤み', tag: 'delicate rosy tint on nose tip and ears', desc: '鼻先と耳たぶにだけ赤みを差す、現代イラスト定番の繊細な血色表現です。' },
        { id: 'skb_cold', label: '寒さで赤らむ', tag: 'chilly winter flush across cheeks and nose', desc: '冬の冷たい空気で赤らんだ頬と鼻先。季節感や可愛らしさを強調します。' },
        { id: 'skb_flushed', label: 'ほてり・上気', tag: 'warm flushed skin glow', desc: 'ほてりや照れで上気したような温かな赤みを加え、感情を際立たせます。' },
        { id: 'skb_cool_pale', label: 'クール・青白い頬', tag: 'cool pale complexion with minimal blush', desc: '赤みを抑えた涼やかで青白い肌トーン。クール系やミステリアス向きです。' }
      ]
    },
    bodyParts: {
      name: '部位別の特徴・シルエット（複数選択可）',
      multi: true,
      items: [
        { id: 'bp_narrow_sh', label: '撫で肩・華奢な肩幅', tag: 'narrow shoulders, delicate frame' },
        { id: 'bp_broad_sh', label: '広い肩幅', tag: 'broad shoulders' },
        { id: 'bp_collarbone', label: '細い首・くっきり鎖骨', tag: 'slender neck, defined collarbone' },
        { id: 'bp_waist_abs', label: '細いウエスト・腹筋ライン', tag: 'slim waist, defined abs' },
        { id: 'bp_slender_hand', label: '細長い指・華奢な手', tag: 'slender hands, delicate fingers' },
        { id: 'bp_forearms', label: '鍛えられた前腕・血管手', tag: 'strong forearms, veined hands' }
      ]
    },
    bodySide: {
      name: '傷・紋章・義肢の左右指定 [L/R]',
      multi: false,
      items: [
        { id: 'bs_left', label: '画面左側 (viewer left)', tag: "on viewer's left" },
        { id: 'bs_right', label: '画面右側 (viewer right)', tag: "on viewer's right" }
      ]
    },
    ageGroup: {
      name: '年齢感',
      multi: false,
      items: [
        { id: 'ag1', label: '幼児・子ども（〜10歳）', tag: 'young child, innocent youthful face' },
        { id: 'ag2', label: '少年・少女（10代前半）', tag: 'preteen to early teen, youthful face' },
        { id: 'ag3', label: '学生（10代後半）', tag: 'late-teen student age' },
        { id: 'ag4', label: '青年（20代前半〜後半）', tag: 'young adult in 20s, defined poised features' },
        { id: 'ag5', label: '中年・壮年（30〜50代）', tag: 'middle-aged adult, mature facial structure, subtle laugh lines' },
        { id: 'ag6', label: '高齢・老練（60代〜）', tag: 'elderly character, weathered dignified face, fine wrinkles' }
      ]
    },
    bodyType: {
      name: '体格・シルエット',
      multi: false,
      items: [
        { id: 'bt1', label: '小柄・コンパクト', tag: 'petite small stature' },
        { id: 'bt2', label: '華奢・スリム', tag: 'slender delicate build, narrow shoulders' },
        { id: 'bt3', label: '標準体型', tag: 'average balanced build' },
        { id: 'bt4', label: '長身・すらり', tag: 'tall graceful build' },
        { id: 'bt12', label: '高身長・モデル体型', tag: 'tall lean model-like build, long slender limbs' },
        { id: 'bt11', label: 'ぽっちゃり・ふくよか', tag: 'soft plump build, gentle rounded silhouette' },
        { id: 'bt5', label: 'がっしり・鍛えた体格', tag: 'athletic muscular build, broad sturdy shoulders' },
        { id: 'bt_ext1', label: 'グラマラス体型', tag: 'curvy figure', extendedOnly: true }
      ]
    },
    facialHair: {
      name: 'ヒゲ・顔の毛',
      multi: false,
      items: [
        { id: 'fh1', label: '無精ヒゲ（うっすら）', tag: 'light stubble beard along jaw', svg: faceSvg({ mouth: '<path d="M9.5 14.5h5" opacity="0.5"/>', mark: '<path d="M7.5 16.5l1 .8m2.5.4h2m2.5-.4l1-.8M8 15l.5.5m7-.5l-.5.5" opacity="0.7"/>' }) },
        { id: 'fh2', label: '口ヒゲ（マスタッシュ）', tag: 'neat mustache', svg: faceSvg({ mouth: '<path d="M8.5 14.2c1.2-1 2.3-1 3.5 0 1.2-1 2.3-1 3.5 0" stroke-width="1.9"/>' }) },
        { id: 'fh3', label: 'あごヒゲ（短め）', tag: 'short trimmed goatee chin beard', svg: faceSvg({ mouth: '<path d="M9.5 13.8h5" opacity="0.5"/>', mark: '<path d="M10 16.2h4l-.8 2.4h-2.4z" fill="currentColor" opacity="0.65" stroke="none"/>' }) },
        { id: 'fh4', label: '口ヒゲ＋あごヒゲ', tag: 'trimmed mustache and goatee', svg: faceSvg({ mouth: '<path d="M8.5 14c1.2-1 2.3-1 3.5 0 1.2-1 2.3-1 3.5 0" stroke-width="1.8"/>', mark: '<path d="M10 16.2h4l-.8 2.4h-2.4z" fill="currentColor" opacity="0.65" stroke="none"/>' }) },
        { id: 'fh5', label: 'フルビアード（濃いめ）', tag: 'thick full beard', svg: faceSvg({ mouth: '<path d="M9.5 13.8h5" opacity="0.4"/>', mark: '<path d="M6.5 13c0 4 2.5 6.8 5.5 7.4 3-.6 5.5-3.4 5.5-7.4l-1.5 1.2c-1 1.6-2.4 2.2-4 2.2s-3-.6-4-2.2z" fill="currentColor" opacity="0.55" stroke="none"/>' }) },
        { id: 'fh6', label: 'もみあげ長め', tag: 'pronounced sideburns framing jawline', svg: faceSvg({ mouth: '<path d="M9.5 14.5h5" opacity="0.5"/>', mark: '<path d="M6.2 10.5l.6 4.8m11-4.8l-.6 4.8" stroke-width="2.2" opacity="0.7"/>' }) },
        { id: 'fh7', label: '長い白ヒゲ（老賢者風）', tag: 'long flowing white beard', svg: faceSvg({ mouth: '<path d="M9 13.5c1.5-.6 4.5-.6 6 0"/>', mark: '<path d="M7.5 14.5c0 4 1.5 7 4.5 8 3-1 4.5-4 4.5-8" fill="currentColor" opacity="0.22"/>' }) }
      ]
    },
    gaze: {
      name: '視線の向き',
      multi: false,
      items: [
        { id: 'gz1', label: 'カメラを見る（正面固定）', tag: 'facing straight forward, head facing camera, looking directly at viewer, direct eye contact', svg: miniSvg('<path d="M2.5 10s3-4.5 7.5-4.5 7.5 4.5 7.5 4.5-3 4.5-7.5 4.5S2.5 10 2.5 10z"/><circle cx="10" cy="10" r="2" fill="currentColor" stroke="none"/>'), desc: 'カメラを真っ直ぐ見つめる基本視線。立ち絵やアイコンで強い印象を残します。' },
        { id: 'gz2', label: '遠く・空を見る', tag: 'gazing into the distance', svg: miniSvg('<path d="M2.5 11s3-4.5 7.5-4.5 7.5 4.5 7.5 4.5-3 4.5-7.5 4.5S2.5 11 2.5 11z"/><circle cx="12" cy="9.2" r="1.7" fill="currentColor" stroke="none"/><path d="M14 5l3-2.5M14.5 2.5H17V5"/>'), desc: '遠くや空へ目を向けることで、希望・物思い・物語の広がりを感じさせます。' },
        { id: 'gz3', label: '手元・持ち物を見る', tag: 'looking down at hands or held item', svg: miniSvg('<path d="M2.5 9s3-4 7.5-4 7.5 4 7.5 4-3 4-7.5 4S2.5 9 2.5 9z"/><circle cx="10" cy="10.8" r="1.7" fill="currentColor" stroke="none"/><path d="M10 14v3.5m-1.8-1.5l1.8 1.5 1.8-1.5"/>'), desc: '手元や持ち物へ落とす視線で、作業中や愛着の伝わる自然な一瞬にします。' },
        { id: 'gz4', label: '横・斜めを見る', tag: 'looking to the side, off-camera', svg: miniSvg('<path d="M2.5 10s3-4.5 7.5-4.5 7.5 4.5 7.5 4.5-3 4.5-7.5 4.5S2.5 10 2.5 10z"/><circle cx="13.2" cy="10" r="1.8" fill="currentColor" stroke="none"/><path d="M16 10h2.5m-1.5-1.5l1.5 1.5-1.5 1.5"/>'), desc: '画面の外へ視線を外し、誰かを意識するスナップ写真風の自然さが出ます。' },
        { id: 'gz5', label: '伏し目（控えめ）', tag: 'downcast eyes, gentle gaze', svg: miniSvg('<path d="M3 10c2 2.8 4.5 3.5 7 3.5s5-.7 7-3.5"/><path d="M5 12.2l-.8 1.6M10 13.5v1.8M15 12.2l.8 1.6"/>'), desc: '少し伏せた優しい視線で、控えめさ・静けさ・切ない雰囲気を演出します。' },
        { id: 'gz_ext1', label: '上目遣い（色気）', tag: 'upturned alluring gaze', extendedOnly: true, svg: miniSvg('<path d="M2.5 10.5s3-4.5 7.5-4.5 7.5 4.5 7.5 4.5-3 4.5-7.5 4.5-7.5-4.5-7.5-4.5z"/><circle cx="10" cy="8.5" r="1.8" fill="currentColor" stroke="none"/><path d="M10 4.5V2m-1.5 1.5L10 2l1.5 1.5"/>'), desc: 'やや下から見上げる視線。甘さや強いアピール感を出したい場面向けです。' }
      ]
    },
    motionCue: {
      name: '動きの気配',
      multi: true,
      items: [
        { id: 'mc1', label: '風で髪や服がなびく', tag: 'hair and clothes gently swaying in the breeze', desc: '髪や裾に緩やかな風を通し、静止画に自然な空気の流れを加えます。' },
        { id: 'mc2', label: '動き出す直前の溜め', tag: 'poised split-second before motion', desc: '一歩踏み出す・抜刀する直前の静止感で、高い緊張感と期待感を作ります。' },
        { id: 'mc3', label: '戦いの後・息を整える', tag: 'catching breath right after action', desc: '戦いの余韻や息を整える気配を添え、物語のあるワンシーンに仕上げます。' },
        { id: 'mc4', label: '髪が大きく靡く', tag: 'hair swept dynamically across the frame by strong wind', desc: '強い風で髪を大きく流し、画面全体に勢いとダイナミックな線を作ります。' },
        { id: 'mc5', label: '服の裾・マントが翻る', tag: 'flowing skirt and cloak billowing mid-turn', desc: '振り返りや旋回に合わせて裾・マントを翻らせ、立体的な躍動感を出します。' },
        { id: 'mc6', label: '飛び跳ねる瞬間', tag: 'caught mid-air in an energetic leaping moment', desc: '空中で一瞬止まったような跳躍感で、明るくエネルギー溢れる絵にします。' },
        { id: 'mc7', label: '花びら・砂埃が舞う', tag: 'swirling dust and petals kicked up by movement', desc: '動きに巻き上がる花びらや砂埃を足し、勢いの強さと臨場感を強調します。' },
        { id: 'mc8', label: '振り返りの残像', tag: 'subtle motion blur conveying a quick turn', desc: 'わずかなブレで素早い振り返りを表現し、アニメの1カット感を出します。' },
        { id: 'mc9', label: 'スピード線・躍動', tag: 'dynamic anime speed lines and kinetic energy', desc: '漫画・アニメ調のスピード線で勢いを誇張し、アクション映えさせます。' },
        { id: 'mc10', label: '水しぶきが弾ける', tag: 'sparkling water droplets splashing mid-motion', desc: '弾ける水滴で動きを可視化し、夏・雨・水辺の清涼感と躍動感を高めます。' },
        { id: 'mc11', label: '息を呑む静寂', tag: 'hushed still atmosphere, frozen calm moment', desc: '周囲の動きを止めた静寂の空気で、神秘性や緊迫した瞬間を引き立てます。' }
      ]
    },
    foreground: {
      name: '手前のボケ演出',
      multi: false,
      items: [
        { id: 'fg1', label: '手前にボケた木の枝・葉', tag: 'softly blurred foreground tree branches framing the edge', desc: '端からボケた枝葉を覗かせ、屋外の奥行きと木陰の立体感を演出します。' },
        { id: 'fg2', label: '手前に舞う光のボケ玉', tag: 'out-of-focus glowing bokeh particles in the immediate foreground', desc: '手前に浮かぶ光の玉ボケで、幻想的な華やかさと浅いピント感を出します。' },
        { id: 'fg3', label: '手前に舞う花びら・火の粉', tag: 'blurred petals or embers drifting across the foreground', desc: 'レンズ近くを横切る花びらや火の粉で、季節や戦場の臨場感を高めます。' },
        { id: 'fg4', label: '窓枠・柱越しに覗く', tag: 'framed through a blurred window edge or stone pillar in the foreground', desc: '窓枠や柱の隙間から覗く構図になり、映画的な奥行きと秘密感が生まれます。' },
        { id: 'fg5', label: '桜の花びら前ボケ', tag: 'softly blurred cherry blossom petals floating close to the lens', desc: '手前で大きくボケた桜で春の柔らかさを包み込み、主役を引き立てます。' },
        { id: 'fg6', label: '雨粒のガラス越し', tag: 'viewed through a rain-streaked glass window with foreground droplets', desc: '水滴付きのガラス越しに描くことで、雨の日の静けさと切なさを添えます。' },
        { id: 'fg7', label: '紅葉の枝越し', tag: 'autumn maple leaves blurred softly in the immediate foreground', desc: '色付いた紅葉を前ボケにして、秋の彩りと深みのある空間を作ります。' },
        { id: 'fg8', label: '木漏れ日の葉越し', tag: 'sun-dappled green foliage softly framing the foreground', desc: '明るい光を通した緑の葉越しに撮り、爽やかで優しい木漏れ日感を出します。' },
        { id: 'fg9', label: 'ネオンの玉ボケ', tag: 'vibrant out-of-focus neon bokeh orbs in the foreground', desc: '夜景のネオンを玉ボケとして散らし、都会的でエモーショナルな光を加えます。' },
        { id: 'fg10', label: '雪の結晶前ボケ', tag: 'soft blurred snowflakes drifting right in front of the camera', desc: 'レンズ前の雪片をふんわりボカし、冬の空気の冷たさと奥行きを伝えます。' },
        { id: 'fg11', label: 'カーテン・レース越し', tag: 'sheer translucent curtain gently blurred at the foreground edge', desc: '揺れるレースカーテンを手前に挟み、朝の光や私室の柔らかな気配を出します。' },
        { id: 'fg12', label: '光のフレア・ゴースト', tag: 'delicate cinematic lens flare and light leak across the edge', desc: '画面端の淡いレンズフレアで、シネマ写真のような温かい光の余韻を添えます。' }
      ]
    },
    effect: {
      name: 'エフェクト',
      multi: true,
      items: [
        { id: 'ef1', label: '光の粒子', tag: 'floating glowing spirit particles' },
        { id: 'ef2', label: '舞う桜の花びら', tag: 'falling cherry blossom petals, swirling petals' },
        { id: 'ef3', label: '雨・水滴', tag: 'falling rain, atmospheric mist' },
        { id: 'ef4', label: '雪', tag: 'falling snow' },
        { id: 'ef5', label: '風・なびく髪', tag: 'wind blowing hair and clothes, wind effects' },
        { id: 'ef6', label: '塵・空気感', tag: 'dust motes floating in air' },
        { id: 'ef7', label: '水面の波紋', tag: 'gentle ripples on calm water surface' },
        { id: 'ef8', label: '旅の小道具(鞄・マント)', tag: 'a worn leather travel bag and folded cloak resting nearby' },
        { id: 'ef9', label: '集中線・スピード線', tag: 'dramatic speed lines, concentrated lines background' },
        { id: 'ef10', label: 'ハーフトーン・トーン演出', tag: 'halftone dots, comic screentone effect' },
        { id: 'ef11', label: '雷撃アーク・衝撃波', tag: 'lightning arcs, aura shockwave, pillar of light' },
        { id: 'ef12', label: '砕けたガラス片', tag: 'shattered flying glass shards' }
      ]
    }
  },
  presets: [
    {
      step: 1,
      title: 'ステップ①：基本の正面立ち絵（ファンタジー少女）',
      desc: '白背景・正面・全身でキャラを固定する基本パターン',
      state: {
        style: 'st2', linework: 'lw4', step1OutfitMode: 'fixed', sheetMode: 'sm1', extractSteps: { 1: true, 2: false, 3: false }, composition: [], gender: 'gd1',
        hairColor: 'hc1', hairLength: 'hl14', hairBangs: 'hb1', hairArrange: [], hairTexture: ['ht1'], hairAnime: ['hn5'], eyes: [], eyeColor: ['ec1'],
        charExtra: 'hair ornament', expression: 'ex1', pose: [], outfit: 'of2',
        actionExtra: '', whiteBg: true, background: '', lighting: [], effect: []
      }
    },
    {
      step: 1,
      title: 'ステップ①：三面図設定画（SF青年）',
      desc: '正面・横・背面の3アングルを1枚に出力する設定画',
      state: {
        style: 'st1', focusMode: true, sheetMode: 'sm2', extractSteps: { 1: true, 2: false, 3: false }, composition: [], gender: 'gd2',
        hairColor: 'hc3', hairLength: 'hl2', hairBangs: 'hb2', hairArrange: [], hairTexture: ['ht7'], hairAnime: [], eyes: ['ey1'], eyeColor: ['ec2'],
        charExtra: 'headset', expression: 'ex1', pose: [], outfit: '',
        actionExtra: 'wearing sleek white and black sci-fi jacket, dark cargo pants, glowing cyan accents, futuristic sneakers',
        whiteBg: true, background: '', lighting: [], effect: []
      }
    },
    {
      step: 1,
      title: 'ステップ①：立ち絵＋表情差分3種（和風剣士）',
      desc: '左に全身、右に笑顔・真剣・驚きの表情差分を配置',
      state: {
        style: 'st2', step1OutfitMode: 'selected', sheetMode: 'sm3', extractSteps: { 1: true, 2: false, 3: false }, composition: [], gender: 'gd1',
        hairColor: 'hc4', hairLength: 'hl13', hairBangs: 'hb1', hairArrange: ['ha1'], hairTexture: ['ht1'], hairAnime: [], eyes: [], eyeColor: ['ec3'],
        charExtra: 'red hair ribbon', expression: '', pose: [], outfit: 'of7',
        actionExtra: '', whiteBg: true, background: '', lighting: [], effect: []
      }
    },
    {
      step: 2,
      title: 'ステップ②：戦闘アクション（空中・魔法発動）',
      desc: 'ステップ①のキャラを維持して魔法を発動する動的ポーズ',
      state: {
        style: 'st2', sheetMode: '', composition: ['cp8'], gender: 'gd1',
        hairColor: 'hc1', hairLength: 'hl14', hairBangs: 'hb1', hairArrange: [], hairTexture: ['ht1'], hairAnime: ['hn5'], eyes: [], eyeColor: ['ec1'],
        charExtra: 'hair ornament', expression: 'ex5', pose: ['ps8', 'ps9'], outfit: 'of2',
        actionExtra: 'holding ornate wooden staff with glowing blue crystal, dynamic action pose, foreshortening',
        whiteBg: true, background: '', lighting: [], effect: ['ef1', 'ef5']
      }
    },
    {
      step: 2,
      title: 'ステップ②：日常の自然な立ち姿（斜め・笑顔）',
      desc: 'ニーショット・斜めアングルでリラックスした立ち姿',
      state: {
        style: 'st2', sheetMode: '', composition: ['cp2', 'cp5'], gender: 'gd1',
        hairColor: 'hc1', hairLength: 'hl14', hairBangs: 'hb1', hairArrange: [], hairTexture: ['ht1'], hairAnime: ['hn5'], eyes: [], eyeColor: ['ec1'],
        charExtra: 'hair ornament', expression: 'ex2', pose: ['ps2'], outfit: 'of2',
        actionExtra: 'casual standing pose, slight head tilt, relaxed posture',
        whiteBg: true, background: '', lighting: [], effect: []
      }
    },
    {
      step: 2,
      title: 'ステップ②：別衣装への着せ替え（ブレザー制服）',
      desc: 'キャラの顔・髪型を固定したまま現代の高校制服に着せ替え',
      state: {
        style: 'st2', sheetMode: '', composition: ['cp1', 'cp5'], gender: 'gd1',
        hairColor: 'hc1', hairLength: 'hl14', hairBangs: 'hb1', hairArrange: [], hairTexture: ['ht1'], hairAnime: ['hn5'], eyes: [], eyeColor: ['ec1'],
        charExtra: 'hair ornament', expression: 'ex3', pose: ['ps11'], outfit: 'of11',
        actionExtra: '', whiteBg: true, background: '', lighting: [], effect: []
      }
    },
    {
      step: 3,
      title: 'ステップ③：ファンタジー（光差し込む古代の森の遺跡）',
      desc: '木漏れ日と光の粒子をキャラに馴染ませたスチル絵',
      state: {
        style: 'st2', sheetMode: '', composition: ['cp2', 'cp5', 'cp9'], gender: 'gd1',
        hairColor: 'hc1', hairLength: 'hl14', hairBangs: 'hb1', hairArrange: [], hairTexture: ['ht1'], hairAnime: ['hn5'], eyes: [], eyeColor: ['ec1'],
        charExtra: 'hair ornament', expression: 'ex2', pose: [], outfit: 'of2',
        actionExtra: 'holding wooden staff', whiteBg: false, background: 'bg1', lighting: ['lt1', 'lt3'], effect: ['ef1']
      }
    },
    {
      step: 3,
      title: 'ステップ③：SF（雨上がりのサイバーパンク夜景）',
      desc: 'ネオンの照り返しとローアングルで迫力ある夜景スチル',
      state: {
        style: 'st3', sheetMode: '', composition: ['cp6'], gender: 'gd2',
        hairColor: 'hc3', hairLength: 'hl2', hairBangs: 'hb2', hairArrange: [], hairTexture: ['ht7'], hairAnime: [], eyes: ['ey1'], eyeColor: ['ec2'],
        charExtra: 'headset', expression: 'ex4', pose: [], outfit: '',
        actionExtra: 'dynamic stance, hand resting on sci-fi katana hilt, wearing sleek white and black sci-fi jacket, glowing cyan accents',
        whiteBg: false, background: 'bg4', lighting: ['lt4'], effect: ['ef3']
      }
    },
    {
      step: 3,
      title: 'ステップ③：和風（桜舞う夕暮れの城下町）',
      desc: '夕焼けの逆光と舞い散る桜の中で刀に手をかける和風スチル',
      state: {
        style: 'st2', sheetMode: '', composition: ['cp5'], gender: 'gd1',
        hairColor: 'hc4', hairLength: 'hl13', hairBangs: 'hb1', hairArrange: ['ha1'], hairTexture: ['ht1'], hairAnime: [], eyes: [], eyeColor: ['ec3'],
        charExtra: 'red hair ribbon', expression: 'ex9', pose: [], outfit: 'of7',
        actionExtra: 'wide shot, standing gracefully, hand on katana hilt',
        whiteBg: false, background: 'bg6', lighting: ['lt2'], effect: ['ef2', 'ef5']
      }
    },
    {
      step: 3,
      title: 'ステップ③：現代・日常（放課後の夕焼け教室）',
      desc: '窓際で頬杖をつくノスタルジックな放課後シーン',
      state: {
        style: 'st2', sheetMode: '', composition: ['cp3'], gender: 'gd1',
        hairColor: 'hc1', hairLength: 'hl14', hairBangs: 'hb1', hairArrange: [], hairTexture: ['ht1'], hairAnime: ['hn5'], eyes: [], eyeColor: ['ec1'],
        charExtra: 'hair ornament', expression: 'ex2', pose: ['ps13'], outfit: 'of11',
        candidGaze: true, actionExtra: 'sitting by window, gazing gently outside',
        whiteBg: false, background: 'bg8', lighting: ['lt1', 'lt2'], effect: ['ef6']
      }
    },
    {
      step: 3,
      title: '2026改訂例①：重厚ダークファンタジー（3層分解＋単一光源）',
      desc: '木炭主線＋ガッシュ＋水彩紙、焚き火1灯とHEX指定で脱厚塗りテンプレ',
      state: {
        deliverable: 'dv2', style: 'st4', linework: 'lw2', finishing: ['fn1'],
        sheetMode: '', composition: ['cp6'], lens: 'ln1', gender: 'gd1',
        hairColor: 'hc3', hairLength: 'hl2', hairBangs: 'hb2', hairArrange: [], hairTexture: ['ht7'], hairAnime: [], eyes: ['ey1'], charExtra: 'battle-worn female knight',
        expression: 'ex5', pose: [], outfit: 'of1',
        actionExtra: 'planting notched broadsword into dirt right after combat',
        whiteBg: false, background: '', lighting: ['lt7'], effect: ['ef1'], texture: ['tx2'],
        bgExtra: 'ruined stone fortress shrouded in mist beneath overcast sky (#1E2124)'
      }
    },
    {
      step: 3,
      title: '2026改訂例②：90年代セルアニメの静謐な日常',
      desc: '色トレス・2階調影・右半分肯定余白・斜め西日1灯の構成',
      state: {
        deliverable: 'dv3', style: 'st6', linework: 'lw4', finishing: ['fn2'],
        sheetMode: '', composition: ['cp5'], lens: 'ln2', gender: 'gd2',
        hairColor: 'hc3', hairLength: 'hl2', hairBangs: 'hb2', hairArrange: [], hairTexture: ['ht7'], hairAnime: [], eyes: [], charExtra: 'quiet side profile',
        expression: 'ex1',
  mangaMarks: [], pose: [], outfit: '',
        actionExtra: 'sitting on wooden veranda holding cooled teacup with both hands, worn indigo samue',
        whiteBg: false, background: '', lighting: ['lt8'], effect: ['ef6'], texture: ['tx3', 'tx4'],
        bgExtra: 'framed through open fusuma doors, empty shadowed tatami mats on right half'
      }
    },
    {
      step: 3,
      title: '視覚原理実践例：朝霧の湖畔でハープを爪弾くエルフ姫',
      desc: '脱カメラ目線＋左半分余白＋朝霧拡散光＋引き算の4ステップ理想例',
      state: {
        deliverable: 'dv3', style: 'st2', linework: '', finishing: [],
        sheetMode: '', composition: ['cp1'], lens: 'ln2', negativeSpace: 'left_space',
        gender: 'gd1', hairColor: 'hc2', hairLength: 'hl14', hairBangs: 'hb3', hairArrange: [], hairTexture: ['ht2'], hairAnime: [], eyes: ['ey2'], eyeColor: ['ec4'],
        charExtra: 'elven princess, pointed ears',
        expression: 'ex9', pose: ['ps15'], outfit: 'of2', candidGaze: true,
        actionExtra: 'plucking harp strings gently',
        whiteBg: false, background: '', lighting: ['lt10'], effect: ['ef7'],
        subtractionMode: true, texture: [],
        bgExtra: 'misty lake, pale blue-green tone'
      }
    },
    {
      step: 2,
      title: '【用途別】4コマ・コミカル日常（余白あり）',
      desc: 'ちびキャラSD頭身×Gペン強弱線×余白配置で吹き出しや文字入れに最適な構成',
      state: {
        style: 'st1', deliverable: '', linework: 'lw3', shadingBoundary: 'sb1', proportion: 'pr3',
        sheetMode: '', composition: ['cp1'], negativeSpace: 'right_space', gender: 'gd1',
        hairColor: 'hc1', hairLength: 'hl10', hairBangs: 'hb1', hairArrange: ['ha1'], hairTexture: [], hairAnime: ['hn5'],
        eyes: ['ey5'], eyeColor: ['ec3'], charExtra: 'hairpin',
        expression: 'ex16', mangaMarks: ['mm1'], pose: ['ps34'], outfit: 'of11',
        actionExtra: '', whiteBg: true, background: '', lighting: [], effect: []
      }
    },
    {
      step: 3,
      title: '【用途別】TCG・カード風 幻想キャラアート',
      desc: '重厚なハイブリッド厚塗り×リムライト×魔法エフェクトのカードイラスト向け構成',
      state: {
        style: 'st13', deliverable: 'dv2', linework: '', shadingBoundary: 'sb3', proportion: 'pr2',
        sheetMode: '', composition: ['cp2', 'cp5'], gender: 'gd1',
        hairColor: 'hc3', hairLength: 'hl14', hairBangs: 'hb2', hairArrange: [], hairTexture: ['ht1'], hairAnime: [],
        eyes: ['ey2'], eyePupil: ['ep3'], eyeColor: ['ec1'], charExtra: 'ornate silver circlet',
        expression: 'ex4', pose: ['ps8', 'ps9'], outfit: 'of2',
        actionExtra: 'holding glowing crystal staff, swirling cape', whiteBg: false, background: 'bg1', lighting: ['lt1', 'lt3'], effect: ['ef1', 'ef5']
      }
    },
    {
      step: 3,
      title: '【用途別】静謐・余白の一枚絵（引き算の美学）',
      desc: '引き算モードON＋上部余白＋自然光で主役と空気感を際立たせる静かなスチル',
      state: {
        style: 'st18', deliverable: 'dv5', linework: 'lw2', shadingBoundary: 'sb2', proportion: 'pr1',
        sheetMode: '', composition: ['cp2', 'cp5'], negativeSpace: 'top_space', gender: 'gd1',
        hairColor: 'hc2', hairLength: 'hl12', hairBangs: 'hb1', hairArrange: [], hairTexture: ['ht2'], hairAnime: [],
        eyes: ['ey1'], eyeColor: ['ec4'], charExtra: '',
        expression: 'ex1', gaze: 'gz2', pose: ['ps11'], outfit: 'of12',
        candidGaze: true, subtractionMode: true,
        actionExtra: 'gentle breeze lifting hair strands', whiteBg: false, background: 'bg5', lighting: ['lt5'], effect: []
      }
    },
    {
      step: 3,
      title: '【用途別】ロマンティック・映画スチル（夕焼けの海辺）',
      desc: '距離感①「物語の1コマ」＋夕焼けの海辺＋手すりもたれで余韻あふれる一枚絵',
      state: {
        style: 'st19', deliverable: 'dv8', proportion: 'pr1', sheetMode: '',
        viewerDistance: 'story', composition: ['cp2', 'cp5'], negativeSpace: 'golden_offcenter',
        gender: 'gd1', hairColor: 'hc7', hairLength: 'hl13', hairBangs: 'hb3', hairTexture: ['ht2'],
        eyes: ['ey2'], eyeColor: ['ec3'], expression: 'ex19', gaze: 'gz4',
        pose: ['ps62', 'ps57'], motionCue: ['mc1'], candidGaze: true, outfit: 'of18',
        whiteBg: false, background: 'bg51', lighting: ['lt2'], effect: ['ef5']
      }
    },
    {
      step: 3,
      title: '【用途別】ロマンティック・主観POV（雨上がりの相合傘）',
      desc: '距離感③「主観視点POV」＋相合傘＋見上げ表情で観覧者との距離を近づける演出',
      state: {
        style: 'st2', deliverable: 'dv8', proportion: 'pr1', sheetMode: '',
        viewerDistance: 'pov', composition: ['cp3', 'cp13'],
        gender: 'gd1', hairColor: 'hc3', hairLength: 'hl12', hairBangs: 'hb2',
        eyes: ['ey10'], eyeColor: ['ec5'], expression: 'ex20', gaze: 'gz1',
        pose: ['ps55', 'ps61'], candidGaze: false, outfit: 'of11',
        whiteBg: false, background: 'bg59', lighting: ['lt1'], foreground: 'fg2', effect: ['ef3']
      }
    },
    {
      step: 3,
      title: '【2人シーン】夕焼け海辺の相合傘デート（男女デュオ）',
      desc: 'キャラA/Bの色を対比させ、相合傘で寄り添う2人スチル（混ざり防止ON）',
      state: {
        style: 'st19', deliverable: 'dv8', proportion: 'pr1', sheetMode: '',
        composition: ['cp2'], aspectRatio: 'ar_landscape',
        gender: 'gd1', hairColor: 'hc7', hairLength: 'hl13', hairBangs: 'hb3',
        eyes: ['ey2'], eyeColor: ['ec3'], expression: 'ex19', outfit: 'of18', outfitColor: '',
        whiteBg: false, background: 'bg51', lighting: ['lt2'], effect: ['ef5'],
        duo: {
          enabled: true,
          layout: 'close_shoulder',
          interaction: 'duo_sharing_umbrella',
          antiBleed: true,
          slotA: { source: 'current', recordId: '', name: '茶髪トレンチ女性', snapshot: null, expressionOverride: '', poseNote: '' },
          slotB: {
            source: 'custom',
            recordId: '',
            name: '黒髪ネイビー青年',
            snapshot: {
              gender: 'gd2', ageGroup: 'ag4', bodyType: 'bt4',
              hairColor: 'hc3', hairLength: 'hl2', hairBangs: 'hb2', hairArrange: [], hairTexture: [], hairAnime: [],
              eyes: ['ey1'], eyeColor: ['ec2'], charTraits: [], charExtra: '',
              outfit: 'of17', outfitColor: 'oc_navy', outfitParts: [], outfitBottom: [], outfitGear: [], outfitMaterial: [],
              heldItem: [], expression: 'ex2'
            },
            expressionOverride: '',
            poseNote: 'holding umbrella handle'
          }
        }
      }
    },
    {
      step: 3,
      title: '【2人シーン】背中合わせのバディ共闘（ファンタジー）',
      desc: '銀髪騎士と黒髪魔導士の対比配色による背中合わせバトル構図',
      state: {
        style: 'st2', deliverable: 'dv3', proportion: 'pr2', sheetMode: '',
        composition: ['cp2'], aspectRatio: 'ar_landscape',
        gender: 'gd1', hairColor: 'hc1', hairLength: 'hl14', hairBangs: 'hb3', hairArrange: ['ha2'],
        eyes: ['ey1'], eyeColor: ['ec1'], expression: 'ex5', outfit: 'of1', outfitColor: 'oc_white',
        whiteBg: false, background: 'bg1', lighting: ['lt1'], effect: ['ef5'],
        duo: {
          enabled: true,
          layout: 'back_to_back',
          interaction: 'duo_battle_ready',
          antiBleed: true,
          slotA: { source: 'current', recordId: '', name: '銀髪騎士', snapshot: null, expressionOverride: '', poseNote: '' },
          slotB: {
            source: 'custom',
            recordId: '',
            name: '黒髪魔導士',
            snapshot: {
              gender: 'gd2', ageGroup: 'ag4', bodyType: 'bt2',
              hairColor: 'hc3', hairLength: 'hl4', hairBangs: 'hb2', hairArrange: [], hairTexture: [], hairAnime: [],
              eyes: ['ey1'], eyeColor: ['ec4'], charTraits: ['ct8'], charExtra: '',
              outfit: 'of13', outfitColor: 'oc_charcoal', outfitParts: [], outfitBottom: [], outfitGear: [], outfitMaterial: [],
              heldItem: [], expression: 'ex4'
            },
            expressionOverride: '',
            poseNote: ''
          }
        }
      }
    }
  ]
};
