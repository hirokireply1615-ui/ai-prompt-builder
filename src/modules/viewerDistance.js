// Pure viewer-character distance mode definitions and non-destructive state switcher (zero DOM dependencies)
import { isDnaAxisLocked } from './styleDna.js';

export const VIEWER_DISTANCE_MODES = [
  {
    id: 'story',
    icon: '🎞️',
    shortLabel: '物語の1コマ',
    label: '① 物語の1コマ（第三者視点）',
    useCase: '映画スチル・ラノベ挿絵向け',
    desc: 'カメラを意識しない自然な視線と余白で、物語の一瞬を切り取ります',
    summaryBadge: '目線外しON・横/遠く・余白',
    mood: 'wink',
    promptCue: {
      compact: 'third-person narrative still',
      detailed: 'third-person cinematic story still, natural candid distance',
      sdxl: 'cinematic still, third-person view'
    },
    quickGroups: [
      { label: '視線', catKey: 'gaze', stateKey: 'gaze', ids: ['gz4', 'gz2', 'gz5', 'gz3'] },
      { label: '余白', catKey: 'negativeSpace', stateKey: 'negativeSpace', ids: ['golden_offcenter', 'right_space', 'left_space', 'top_space'] },
      { label: '構図', catKey: 'composition', stateKey: 'composition', ids: ['cp2', 'cp1', 'cp12', 'cp10'] }
    ]
  },
  {
    id: 'talk',
    icon: '💬',
    shortLabel: 'こちらに語りかける',
    label: '② こちらに語りかける（親密・対話）',
    useCase: 'SNSアイコン・会話立ち絵向け',
    desc: 'カメラ目線とバストアップ中心で、親しみやすく語りかける構図にします',
    summaryBadge: 'カメラ目線・バスト/膝上・微笑み',
    mood: 'happy',
    promptCue: {
      compact: 'direct eye contact, conversational framing',
      detailed: 'warm direct eye contact with viewer, conversational portrait framing',
      sdxl: 'looking at viewer, conversational portrait'
    },
    quickGroups: [
      { label: '切り取り', catKey: 'composition', stateKey: 'composition', ids: ['cp3', 'cp2', 'cp4', 'cp15'] },
      { label: '優先表情', catKey: 'expression', stateKey: 'expression', ids: ['ex2', 'ex3', 'ex11', 'ex19'] },
      { label: '優先仕草', catKey: 'pose', stateKey: 'pose', ids: ['ps11', 'ps53', 'ps54', 'ps23'] }
    ]
  },
  {
    id: 'pov',
    icon: '🤝',
    shortLabel: '主観視点 POV',
    label: '③ 主観視点 POV（没頭・距離近め）',
    useCase: '没頭・デート・距離近め向け',
    desc: '手を差し出す・見上げる・相合傘・肩越しなど、観覧者へのインタラクションを強調します',
    summaryBadge: 'POV構図・手差し出し・見上げ',
    mood: 'shy',
    promptCue: {
      compact: 'first-person POV, close viewer interaction',
      detailed: 'immersive first-person POV perspective, close intimate interaction with viewer',
      sdxl: 'pov, close viewer interaction, looking at viewer'
    },
    quickGroups: [
      { label: '観覧者インタラクション', catKey: 'pose', stateKey: 'pose', ids: ['ps51', 'ps59', 'ps55', 'ps61', 'ps54', 'ps56'] },
      { label: 'POVアングル', catKey: 'composition', stateKey: 'composition', ids: ['cp13', 'cp9', 'cp7', 'cp4'] },
      { label: 'ロマンティック表情', catKey: 'expression', stateKey: 'expression', ids: ['ex19', 'ex20', 'ex21', 'ex7'] }
    ]
  }
];

const VIEWER_DISTANCE_MAP = new Map(VIEWER_DISTANCE_MODES.map(m => [m.id, m]));

const COMP_FRAMING_IDS = new Set(['cp1', 'cp2', 'cp3', 'cp4', 'cp11', 'cp12']);
const COMP_FACING_IDS = new Set(['cp15', 'cp5', 'cp16', 'cp9']);
const STORY_GAZE_IDS = new Set(['gz2', 'gz3', 'gz4', 'gz5']);
const STORY_SPACE_IDS = new Set(['golden_offcenter', 'left_space', 'right_space', 'top_space', 'bottom_space', 'headroom_sky']);
const GZ1_CONFLICT_POSES = new Set(['ps31', 'ps14', 'ps15']);

const MODE_ACTING_SUGGESTIONS = {
  story: { pose: ['ps16'], motionCue: ['mc1'] },
  talk: { expression: 'ex2', pose: ['ps11'], motionCue: [] },
  pov: { expression: 'ex19', pose: ['ps51', 'ps61'], motionCue: [] }
};

export function getViewerDistanceMode(modeId) {
  if (!modeId) return null;
  return VIEWER_DISTANCE_MAP.get(modeId) || null;
}

export function getViewerDistancePromptCue(modeId, dialect = 'gemini_flux', isCompact = true) {
  const mode = getViewerDistanceMode(modeId);
  if (!mode || !mode.promptCue) return '';
  if (dialect === 'sdxl_nai') return mode.promptCue.sdxl;
  return isCompact ? mode.promptCue.compact : mode.promptCue.detailed;
}

function applyProvisionalSuggestion(nextState, key, val, appliedKeys) {
  const current = nextState[key];
  const isEmpty = Array.isArray(current) ? current.length === 0 : !current;
  const isProv = Boolean(nextState.provisionalKeys[key]);
  if (!isEmpty && !isProv) return;

  if (!(key in nextState.provisionalPrev)) {
    nextState.provisionalPrev[key] = Array.isArray(current) ? [...current] : current;
  }
  nextState[key] = Array.isArray(val) ? [...val] : val;
  const hasVal = Array.isArray(val) ? val.length > 0 : Boolean(val);
  if (hasVal) {
    nextState.provisionalKeys[key] = true;
    appliedKeys.push(key);
  } else {
    delete nextState.provisionalKeys[key];
  }
}

export function applyViewerDistanceModeCore(prevState, modeId) {
  const nextState = JSON.parse(JSON.stringify(prevState || {}));
  if (!nextState.provisionalKeys || typeof nextState.provisionalKeys !== 'object') {
    nextState.provisionalKeys = {};
  }
  if (!nextState.provisionalPrev || typeof nextState.provisionalPrev !== 'object') {
    nextState.provisionalPrev = {};
  }
  if (!Array.isArray(nextState.composition)) nextState.composition = [];
  if (!Array.isArray(nextState.pose)) nextState.pose = [];
  if (!Array.isArray(nextState.motionCue)) nextState.motionCue = [];

  const appliedKeys = [];
  const removedConflictPoses = [];
  const dnaCompLocked = isDnaAxisLocked(nextState.styleDna, 'composition');

  if (!modeId) {
    nextState.viewerDistance = '';
    nextState.manualEdited = false;
    return { nextState, mode: null, appliedKeys, removedConflictPoses, dnaCompLocked };
  }

  const mode = getViewerDistanceMode(modeId);
  if (!mode) {
    return { nextState, mode: null, appliedKeys, removedConflictPoses, dnaCompLocked };
  }

  nextState.viewerDistance = mode.id;

  if (mode.id === 'story') {
    nextState.candidGaze = true;
    if (!STORY_GAZE_IDS.has(nextState.gaze)) {
      nextState.gaze = 'gz4';
    }
    if (!dnaCompLocked) {
      let comp = nextState.composition.filter(id => id !== 'cp13' && id !== 'cp15');
      const existingFraming = comp.find(id => id === 'cp1' || id === 'cp12');
      comp = comp.filter(id => !COMP_FRAMING_IDS.has(id));
      comp.push(existingFraming || 'cp2');
      const existingFacing = comp.find(id => id === 'cp16' || id === 'cp9');
      comp = comp.filter(id => !COMP_FACING_IDS.has(id));
      comp.push(existingFacing || 'cp5');
      nextState.composition = [...new Set(comp)];

      if (!STORY_SPACE_IDS.has(nextState.negativeSpace)) {
        nextState.negativeSpace = 'golden_offcenter';
      }
    }
  } else if (mode.id === 'talk') {
    nextState.candidGaze = false;
    nextState.gaze = 'gz1';
    if (!dnaCompLocked) {
      let comp = nextState.composition.filter(id => id !== 'cp13' && id !== 'cp16' && id !== 'cp9');
      comp = comp.filter(id => !COMP_FRAMING_IDS.has(id));
      comp.push('cp3');
      const existingFacing = comp.find(id => id === 'cp15');
      comp = comp.filter(id => !COMP_FACING_IDS.has(id));
      comp.push(existingFacing || 'cp5');
      nextState.composition = [...new Set(comp)];
      nextState.negativeSpace = '';
    }
  } else if (mode.id === 'pov') {
    nextState.candidGaze = false;
    nextState.gaze = 'gz1';
    if (!dnaCompLocked) {
      let comp = nextState.composition.filter(id => id !== 'cp16' && id !== 'cp12');
      const existingFraming = comp.find(id => id === 'cp4');
      comp = comp.filter(id => !COMP_FRAMING_IDS.has(id));
      comp.push(existingFraming || 'cp3');
      const keepFacing = comp.find(id => id === 'cp9');
      comp = comp.filter(id => !COMP_FACING_IDS.has(id));
      if (keepFacing) comp.push(keepFacing);
      comp.push('cp13');
      nextState.composition = [...new Set(comp)];
      nextState.negativeSpace = '';
    }
  }

  // Remove poses conflicting with direct eye contact (gz1) in talk / pov modes
  if (mode.id === 'talk' || mode.id === 'pov') {
    const kept = [];
    for (const id of nextState.pose) {
      if (GZ1_CONFLICT_POSES.has(id)) removedConflictPoses.push(id);
      else kept.push(id);
    }
    nextState.pose = kept;
  }

  const suggestions = MODE_ACTING_SUGGESTIONS[mode.id] || {};
  Object.entries(suggestions).forEach(([key, val]) => {
    applyProvisionalSuggestion(nextState, key, val, appliedKeys);
  });

  nextState.manualEdited = false;
  return { nextState, mode, appliedKeys, removedConflictPoses, dnaCompLocked };
}

export function shouldDetachViewerDistance(state) {
  if (!state || !state.viewerDistance) return false;
  const modeId = state.viewerDistance;
  if (modeId === 'story') {
    return !state.candidGaze || state.gaze === 'gz1';
  }
  if (modeId === 'talk' || modeId === 'pov') {
    const comp = Array.isArray(state.composition) ? state.composition : [];
    const badGaze = Boolean(state.gaze && state.gaze !== 'gz1' && state.gaze !== 'gz_ext1');
    return Boolean(state.candidGaze || badGaze || comp.includes('cp16'));
  }
  return false;
}
