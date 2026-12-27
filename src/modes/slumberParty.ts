import { PlushieFamilyId } from '../types';

export interface SlumberMilestone {
  id: string;
  tier: number;
  title: string;
  icon: string;
  pillowsRequired: number;
  rewardTokens: number;
  rewardDecorId?: string;
  description: string;
}

export interface SlumberPartyProgress {
  starlightPillows: number;
  claimedMilestones: string[];
  pajamaModeEnabled: boolean;
  nighttimeMerges: number;
  lastPlayedDate: string | null;
}

export const SLUMBER_PARTY_MILESTONES: SlumberMilestone[] = [
  {
    id: 'slumber_1',
    tier: 1,
    title: 'Cozy Pajama Slippers',
    icon: '🧦',
    pillowsRequired: 10,
    rewardTokens: 40,
    description: 'Gather 10 Starlight Pillows during Slumber Party play!'
  },
  {
    id: 'slumber_2',
    tier: 2,
    title: 'Twinkle Nightcap',
    icon: '🧢',
    pillowsRequired: 25,
    rewardTokens: 70,
    rewardDecorId: 'star_mobile',
    description: 'Unlocks the Twinkle Star Mobile + 70 ★ Tokens!'
  },
  {
    id: 'slumber_3',
    tier: 3,
    title: 'Dreamy Cocoa Mug',
    icon: '☕',
    pillowsRequired: 50,
    rewardTokens: 100,
    description: 'Warm marshmallow cocoa boost for late-night organizers!'
  },
  {
    id: 'slumber_4',
    tier: 4,
    title: 'Moonlight Blanket Fort',
    icon: '🌙',
    pillowsRequired: 85,
    rewardTokens: 140,
    rewardDecorId: 'moon_nightlight',
    description: 'Unlocks the Crescent Nightlight + 140 ★ Tokens!'
  },
  {
    id: 'slumber_5',
    tier: 5,
    title: 'Slumber Party Royalty',
    icon: '👑',
    pillowsRequired: 130,
    rewardTokens: 220,
    rewardDecorId: 'music_box',
    description: 'Grand Slumber Party heirloom Music Box + 220 ★ Tokens!'
  }
];

export const SLUMBER_PAJAMA_LINEUP: { family: PlushieFamilyId; pajamaTitle: string; emoji: string }[] = [
  { family: 'teddy', pajamaTitle: 'Polka-Dot Teddy', emoji: '🧸' },
  { family: 'bunny', pajamaTitle: 'Cloud-Slipper Bunny', emoji: '🐰' },
  { family: 'whale', pajamaTitle: 'Starry-Night Whaley', emoji: '🐳' },
  { family: 'panda', pajamaTitle: 'Bamboo-Robe Panda', emoji: '🐼' },
  { family: 'puppy', pajamaTitle: 'Moonbeam Puppy', emoji: '🐶' }
];

const SLUMBER_STORAGE_KEY = 'plushie_pals_slumber_v1';
const memorySlumberStore = new Map<string, string>();

export function loadSlumberProgress(): SlumberPartyProgress {
  try {
    const raw =
      typeof window !== 'undefined' && window.localStorage
        ? window.localStorage.getItem(SLUMBER_STORAGE_KEY)
        : memorySlumberStore.get(SLUMBER_STORAGE_KEY) ?? null;
    if (!raw) {
      return {
        starlightPillows: 0,
        claimedMilestones: [],
        pajamaModeEnabled: false,
        nighttimeMerges: 0,
        lastPlayedDate: null
      };
    }
    const p = JSON.parse(raw) as Partial<SlumberPartyProgress>;
    return {
      starlightPillows: Number.isFinite(p.starlightPillows) ? Math.max(0, Math.floor(p.starlightPillows!)) : 0,
      claimedMilestones: Array.isArray(p.claimedMilestones) ? Array.from(new Set(p.claimedMilestones)) : [],
      pajamaModeEnabled: Boolean(p.pajamaModeEnabled),
      nighttimeMerges: Number.isFinite(p.nighttimeMerges) ? Math.max(0, Math.floor(p.nighttimeMerges!)) : 0,
      lastPlayedDate: typeof p.lastPlayedDate === 'string' ? p.lastPlayedDate : null
    };
  } catch {
    return {
      starlightPillows: 0,
      claimedMilestones: [],
      pajamaModeEnabled: false,
      nighttimeMerges: 0,
      lastPlayedDate: null
    };
  }
}

export function saveSlumberProgress(data: SlumberPartyProgress): void {
  const serialized = JSON.stringify(data);
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(SLUMBER_STORAGE_KEY, serialized);
      return;
    }
  } catch {
    // fallback
  }
  memorySlumberStore.set(SLUMBER_STORAGE_KEY, serialized);
}

export function awardStarlightPillows(amount: number, dateKey?: string): SlumberPartyProgress {
  const prog = loadSlumberProgress();
  const gain = Math.max(0, Math.floor(amount));
  prog.starlightPillows += gain;
  prog.nighttimeMerges += gain;
  if (dateKey) prog.lastPlayedDate = dateKey;
  saveSlumberProgress(prog);
  return prog;
}

export function togglePajamaPartyMode(): SlumberPartyProgress {
  const prog = loadSlumberProgress();
  prog.pajamaModeEnabled = !prog.pajamaModeEnabled;
  saveSlumberProgress(prog);
  return prog;
}

export function claimSlumberMilestone(
  milestoneId: string
): { ok: boolean; tokens: number; decorId?: string; reason?: string; progress: SlumberPartyProgress } {
  const prog = loadSlumberProgress();
  const def = SLUMBER_PARTY_MILESTONES.find((m) => m.id === milestoneId);
  if (!def) return { ok: false, tokens: 0, reason: 'Unknown milestone', progress: prog };
  if (prog.claimedMilestones.includes(milestoneId)) {
    return { ok: false, tokens: 0, reason: 'Already claimed', progress: prog };
  }
  if (prog.starlightPillows < def.pillowsRequired) {
    return {
      ok: false,
      tokens: 0,
      reason: `Need ${def.pillowsRequired - prog.starlightPillows} more Starlight Pillows`,
      progress: prog
    };
  }
  prog.claimedMilestones.push(milestoneId);
  saveSlumberProgress(prog);
  return {
    ok: true,
    tokens: def.rewardTokens,
    decorId: def.rewardDecorId,
    progress: prog
  };
}

export function getNextUnclaimedMilestone(prog: SlumberPartyProgress): SlumberMilestone | null {
  return SLUMBER_PARTY_MILESTONES.find((m) => !prog.claimedMilestones.includes(m.id)) ?? null;
}
