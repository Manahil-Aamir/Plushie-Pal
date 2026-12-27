import { BonusPlushieFamilyId, PlushieFamilyDef, PlushieFamilyId, PlushieStage } from '../types';

export interface PlaceholderAssetSpec {
  id: string;
  suggestedPath: string;
  dimensions: string;
  frameLayout: string;
  styleNotes: string;
}

export const BONUS_FAMILY_ORDER: BonusPlushieFamilyId[] = [
  'panda',
  'piglet',
  'whale',
  'dino',
  'puppy'
];

export const COLORBLIND_BADGES: Record<PlushieFamilyId, { symbol: string; code: string; bg: string; fg: string }> = {
  teddy: { symbol: '♥', code: 'TD', bg: '#7a3b1e', fg: '#ffffff' },
  frog: { symbol: '▲', code: 'FG', bg: '#146e48', fg: '#ffffff' },
  bunny: { symbol: '★', code: 'BN', bg: '#b81f5b', fg: '#ffffff' },
  duck: { symbol: '◆', code: 'DK', bg: '#8a5c00', fg: '#ffffff' },
  kitten: { symbol: '●', code: 'KT', bg: '#a83c1c', fg: '#ffffff' },
  panda: { symbol: '⬟', code: 'PD', bg: '#2c2c38', fg: '#ffffff' },
  piglet: { symbol: '✦', code: 'PG', bg: '#c4457d', fg: '#ffffff' },
  whale: { symbol: '≈', code: 'WH', bg: '#1a5f9c', fg: '#ffffff' },
  dino: { symbol: '⬣', code: 'DN', bg: '#3e7322', fg: '#ffffff' },
  puppy: { symbol: '✿', code: 'PP', bg: '#804c2b', fg: '#ffffff' }
};

export const BONUS_PLUSHIE_FAMILIES: Record<BonusPlushieFamilyId, PlushieFamilyDef> = {
  panda: {
    id: 'panda',
    name: 'Panda',
    personality: 'Zen, gentle, and bamboo-loving',
    abilityId: 'hug',
    textureKey: 'plush_panda',
    spritePath: 'assets/sprites/plush_panda_4x1.png',
    accentColor: '#545c7a',
    accentHex: 0x545c7a,
    isProceduralPlaceholder: true,
    colorblindSymbol: '⬟',
    colorblindCode: 'PD',
    stages: {
      1: {
        stage: 1,
        stageName: 'Mini',
        title: 'Mini Panda',
        description: 'A roly-poly black-and-cream fleece cub with stitched round ears.'
      },
      2: {
        stage: 2,
        stageName: 'Medium',
        title: 'Medium Panda',
        description: 'Nibbles a tiny felt bamboo sprig with extra squishy paws.'
      },
      3: {
        stage: 3,
        stageName: 'Big',
        title: 'Big Panda',
        description: 'Wears a mint quilted bandana and rosy embroidered blush cheeks.'
      },
      4: {
        stage: 4,
        stageName: 'Giant',
        title: 'Giant Panda',
        description: 'Royal Bamboo Guardian wrapped in a butter-gold crown and cozy scarf.'
      }
    }
  },
  piglet: {
    id: 'piglet',
    name: 'Piglet',
    personality: 'Bubbly, giggly, and snack-obsessed',
    abilityId: 'swap',
    textureKey: 'plush_piglet',
    spritePath: 'assets/sprites/plush_piglet_4x1.png',
    accentColor: '#ff7eb3',
    accentHex: 0xff7eb3,
    isProceduralPlaceholder: true,
    colorblindSymbol: '✦',
    colorblindCode: 'PG',
    stages: {
      1: {
        stage: 1,
        stageName: 'Mini',
        title: 'Mini Piglet',
        description: 'A soft strawberry-pink puff with a stitched button snout.'
      },
      2: {
        stage: 2,
        stageName: 'Medium',
        title: 'Medium Piglet',
        description: 'Trots happily wearing a tiny buttercream polka-dot bow.'
      },
      3: {
        stage: 3,
        stageName: 'Big',
        title: 'Big Piglet',
        description: 'Cuddles a patchwork berry cushion in a pastel apron.'
      },
      4: {
        stage: 4,
        stageName: 'Giant',
        title: 'Giant Piglet',
        description: 'Empress of Sweet Snacks in a sparkling felt tiara and velvet cape.'
      }
    }
  },
  whale: {
    id: 'whale',
    name: 'Whaley',
    personality: 'Dreamy, calm, and starry-eyed',
    abilityId: 'float',
    textureKey: 'plush_whale',
    spritePath: 'assets/sprites/plush_whale_4x1.png',
    accentColor: '#4da6ff',
    accentHex: 0x4da6ff,
    isProceduralPlaceholder: true,
    colorblindSymbol: '≈',
    colorblindCode: 'WH',
    stages: {
      1: {
        stage: 1,
        stageName: 'Mini',
        title: 'Mini Whaley',
        description: 'A baby-blue fleece whale with a soft cream belly and tiny flippers.'
      },
      2: {
        stage: 2,
        stageName: 'Medium',
        title: 'Medium Whaley',
        description: 'Spouts a stitched satin water-droplet puff right on top!'
      },
      3: {
        stage: 3,
        stageName: 'Big',
        title: 'Big Whaley',
        description: 'Drifts through slumber clouds wearing a striped sailor ribbon.'
      },
      4: {
        stage: 4,
        stageName: 'Giant',
        title: 'Giant Whaley',
        description: 'Dream Ocean Sovereign crowned with golden stars and a misty cape.'
      }
    }
  },
  dino: {
    id: 'dino',
    name: 'Dino',
    personality: 'Brave, bouncy, and dino-mite',
    abilityId: 'hop',
    textureKey: 'plush_dino',
    spritePath: 'assets/sprites/plush_dino_4x1.png',
    accentColor: '#6bbf59',
    accentHex: 0x6bbf59,
    isProceduralPlaceholder: true,
    colorblindSymbol: '⬣',
    colorblindCode: 'DN',
    stages: {
      1: {
        stage: 1,
        stageName: 'Mini',
        title: 'Mini Dino',
        description: 'A pistachio-green fleece hatchling with soft felt back spikes.'
      },
      2: {
        stage: 2,
        stageName: 'Medium',
        title: 'Medium Dino',
        description: 'Stomps softly in a sunny yellow neckerchief and wide grin.'
      },
      3: {
        stage: 3,
        stageName: 'Big',
        title: 'Big Dino',
        description: 'Cozy explorer sporting a stitched lavender explorer scarf.'
      },
      4: {
        stage: 4,
        stageName: 'Giant',
        title: 'Giant Dino',
        description: 'King of the Playroom with a golden felt crown and royal cape.'
      }
    }
  },
  puppy: {
    id: 'puppy',
    name: 'Puppy',
    personality: 'Loyal, wiggly, and tail-wagging',
    abilityId: 'reveal',
    textureKey: 'plush_puppy',
    spritePath: 'assets/sprites/plush_puppy_4x1.png',
    accentColor: '#c98a5b',
    accentHex: 0xc98a5b,
    isProceduralPlaceholder: true,
    colorblindSymbol: '✿',
    colorblindCode: 'PP',
    stages: {
      1: {
        stage: 1,
        stageName: 'Mini',
        title: 'Mini Puppy',
        description: 'A caramel-and-cream fleece pup with floppy stitched ears.'
      },
      2: {
        stage: 2,
        stageName: 'Medium',
        title: 'Medium Puppy',
        description: 'Wears a pastel sky-blue collar with a shiny golden bone tag!'
      },
      3: {
        stage: 3,
        stageName: 'Big',
        title: 'Big Puppy',
        description: 'Snuggly companion in a cozy knitted checkered sweater.'
      },
      4: {
        stage: 4,
        stageName: 'Giant',
        title: 'Giant Puppy',
        description: 'Grand Cuddle Hound with a plush golden crown and rose velvet cape.'
      }
    }
  }
};

export const PLACEHOLDER_ASSET_MANIFEST: PlaceholderAssetSpec[] = [
  {
    id: 'plush_panda',
    suggestedPath: 'assets/sprites/plush_panda_4x1.png',
    dimensions: '2048x512',
    frameLayout: '4x1 horizontal spritesheet (512x512 per frame: Mini, Medium, Big, Giant)',
    styleNotes: 'Soft stitched fleece panda plushie, cream/charcoal fur, pastel cheeks, bamboo/bandana/crown stage progression, transparent background'
  },
  {
    id: 'plush_piglet',
    suggestedPath: 'assets/sprites/plush_piglet_4x1.png',
    dimensions: '2048x512',
    frameLayout: '4x1 horizontal spritesheet (512x512 per frame: Mini, Medium, Big, Giant)',
    styleNotes: 'Soft strawberry-pink fleece piglet plushie, button snout, bow/apron/tiara stage progression, transparent background'
  },
  {
    id: 'plush_whale',
    suggestedPath: 'assets/sprites/plush_whale_4x1.png',
    dimensions: '2048x512',
    frameLayout: '4x1 horizontal spritesheet (512x512 per frame: Mini, Medium, Big, Giant)',
    styleNotes: 'Soft baby-blue fleece whale plushie, cream belly, water-puff/sailor-ribbon/star-crown stage progression, transparent background'
  },
  {
    id: 'plush_dino',
    suggestedPath: 'assets/sprites/plush_dino_4x1.png',
    dimensions: '2048x512',
    frameLayout: '4x1 horizontal spritesheet (512x512 per frame: Mini, Medium, Big, Giant)',
    styleNotes: 'Soft pistachio-green fleece dino plushie, rounded felt spikes, neckerchief/scarf/crown stage progression, transparent background'
  },
  {
    id: 'plush_puppy',
    suggestedPath: 'assets/sprites/plush_puppy_4x1.png',
    dimensions: '2048x512',
    frameLayout: '4x1 horizontal spritesheet (512x512 per frame: Mini, Medium, Big, Giant)',
    styleNotes: 'Soft caramel-and-cream fleece puppy plushie, floppy ears, collar/sweater/crown stage progression, transparent background'
  },
  {
    id: 'basket_icy_conveyor_golden',
    suggestedPath: 'assets/sprites/basket_special_3x1.png',
    dimensions: '1536x512',
    frameLayout: '3x1 horizontal spritesheet (512x512 per frame: Icy, Conveyor, Golden)',
    styleNotes: 'Optional dedicated sprites matching basket_states_2x1.png quilted fabric style; currently tinted & badged cleanly at runtime'
  }
];

interface PaletteSpec {
  body: string;
  belly: string;
  accent: string;
  ear: string;
  stitch: string;
  blush: string;
}

const FAMILY_PALETTES: Record<BonusPlushieFamilyId, PaletteSpec> = {
  panda: {
    body: '#fdfbf7',
    belly: '#f3eee8',
    accent: '#3e4252',
    ear: '#353947',
    stitch: '#8f96ad',
    blush: '#ff9eb8'
  },
  piglet: {
    body: '#ffc4dc',
    belly: '#ffe3ef',
    accent: '#ff8fb8',
    ear: '#ff9fc4',
    stitch: '#d96c98',
    blush: '#ff70a6'
  },
  whale: {
    body: '#8fd3ff',
    belly: '#eef8ff',
    accent: '#4da3e8',
    ear: '#69bcf5',
    stitch: '#3b82bd',
    blush: '#ffa8c5'
  },
  dino: {
    body: '#a8e69a',
    belly: '#e6fad8',
    accent: '#5fb854',
    ear: '#ffd166',
    stitch: '#4a9442',
    blush: '#ff9bb3'
  },
  puppy: {
    body: '#e8b98a',
    belly: '#fff2e0',
    accent: '#b87a4b',
    ear: '#9e6237',
    stitch: '#8c552e',
    blush: '#ff96a8'
  }
};

function drawStitchedOval(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  fill: string,
  stroke: string
): void {
  ctx.save();
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();

  // Subtle fleece highlight
  const grad = ctx.createRadialGradient(cx - rx * 0.25, cy - ry * 0.3, rx * 0.1, cx, cy, Math.max(rx, ry));
  grad.addColorStop(0, 'rgba(255, 255, 255, 0.42)');
  grad.addColorStop(0.65, 'rgba(255, 255, 255, 0.04)');
  grad.addColorStop(1, 'rgba(74, 37, 69, 0.12)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();

  // Outer plush outline
  ctx.lineWidth = 7;
  ctx.strokeStyle = '#5c3648';
  ctx.stroke();

  // Inner dashed fleece seam
  ctx.setLineDash([10, 8]);
  ctx.lineWidth = 3.5;
  ctx.strokeStyle = stroke;
  ctx.beginPath();
  ctx.ellipse(cx, cy, rx - 10, ry - 10, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

function drawStageAccessory(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  stage: PlushieStage,
  family: BonusPlushieFamilyId
): void {
  if (stage === 1) return;

  ctx.save();
  if (stage === 2) {
    // Cozy ribbon bow / collar / sprout
    ctx.fillStyle = family === 'panda' ? '#6fd69e' : family === 'whale' ? '#70d6ff' : '#ffd23f';
    ctx.strokeStyle = '#5c3648';
    ctx.lineWidth = 5;
    if (family === 'whale') {
      // Water-droplet puff on top
      ctx.beginPath();
      ctx.arc(cx - 18, cy - 118, 16, 0, Math.PI * 2);
      ctx.arc(cx + 18, cy - 118, 16, 0, Math.PI * 2);
      ctx.arc(cx, cy - 134, 20, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else {
      // Satin bow
      ctx.beginPath();
      ctx.ellipse(cx - 24, cy + 72, 22, 14, -0.25, 0, Math.PI * 2);
      ctx.ellipse(cx + 24, cy + 72, 22, 14, 0.25, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#ff6b9d';
      ctx.beginPath();
      ctx.arc(cx, cy + 72, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  } else if (stage === 3) {
    // Hand-knit striped nursery scarf
    ctx.fillStyle = '#ff6b9d';
    ctx.strokeStyle = '#5c3648';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.roundRect(cx - 72, cy + 54, 144, 34, 16);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#fff3b0';
    for (let s = -48; s <= 48; s += 32) {
      ctx.fillRect(cx + s - 6, cy + 57, 12, 28);
    }
    // Scarf tail
    ctx.fillStyle = '#ff6b9d';
    ctx.beginPath();
    ctx.roundRect(cx + 28, cy + 76, 30, 56, 12);
    ctx.fill();
    ctx.stroke();
  } else if (stage === 4) {
    // Velvet cape behind neck + golden crown
    ctx.fillStyle = '#a67bff';
    ctx.strokeStyle = '#5c3648';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(cx - 98, cy + 60);
    ctx.quadraticCurveTo(cx - 128, cy + 140, cx - 80, cy + 160);
    ctx.lineTo(cx + 80, cy + 160);
    ctx.quadraticCurveTo(cx + 128, cy + 140, cx + 98, cy + 60);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Golden crown
    const crownY = cy - 118;
    ctx.fillStyle = '#ffd23f';
    ctx.beginPath();
    ctx.moveTo(cx - 52, crownY + 26);
    ctx.lineTo(cx - 58, crownY - 22);
    ctx.lineTo(cx - 22, crownY + 2);
    ctx.lineTo(cx, crownY - 34);
    ctx.lineTo(cx + 22, crownY + 2);
    ctx.lineTo(cx + 58, crownY - 22);
    ctx.lineTo(cx + 52, crownY + 26);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Crown jewels
    ctx.fillStyle = '#ff5c93';
    ctx.beginPath();
    ctx.arc(cx, crownY + 10, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#4cc9f0';
    ctx.beginPath();
    ctx.arc(cx - 28, crownY + 12, 6, 0, Math.PI * 2);
    ctx.arc(cx + 28, crownY + 12, 6, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawPlushieFrame(
  ctx: CanvasRenderingContext2D,
  family: BonusPlushieFamilyId,
  stage: PlushieStage,
  offsetX: number,
  frameSize: number
): void {
  const pal = FAMILY_PALETTES[family];
  const cx = offsetX + frameSize / 2;
  const cy = frameSize * 0.56;
  const scale = 0.78 + stage * 0.065;

  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);
  ctx.translate(-cx, -cy);

  // Soft drop shadow
  ctx.fillStyle = 'rgba(74, 37, 69, 0.14)';
  ctx.beginPath();
  ctx.ellipse(cx, cy + 148, 108, 22, 0, 0, Math.PI * 2);
  ctx.fill();

  // Stage 4 cape sits behind body
  if (stage === 4) {
    ctx.save();
    ctx.fillStyle = '#9d6dff';
    ctx.strokeStyle = '#5c3648';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(cx - 95, cy + 40);
    ctx.quadraticCurveTo(cx - 135, cy + 125, cx - 95, cy + 152);
    ctx.lineTo(cx + 95, cy + 152);
    ctx.quadraticCurveTo(cx + 135, cy + 125, cx + 95, cy + 40);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // Ears / Spikes / Fins
  ctx.save();
  ctx.fillStyle = pal.ear;
  ctx.strokeStyle = '#5c3648';
  ctx.lineWidth = 6;
  if (family === 'panda') {
    ctx.beginPath();
    ctx.arc(cx - 78, cy - 86, 36, 0, Math.PI * 2);
    ctx.arc(cx + 78, cy - 86, 36, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (family === 'piglet') {
    ctx.beginPath();
    ctx.ellipse(cx - 74, cy - 86, 34, 24, -0.5, 0, Math.PI * 2);
    ctx.ellipse(cx + 74, cy - 86, 34, 24, 0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (family === 'puppy') {
    ctx.beginPath();
    ctx.ellipse(cx - 102, cy - 16, 32, 64, 0.25, 0, Math.PI * 2);
    ctx.ellipse(cx + 102, cy - 16, 32, 64, -0.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (family === 'dino') {
    // Felt back spikes
    const spikes = [
      { x: cx - 56, y: cy - 102, r: 22 },
      { x: cx, y: cy - 116, r: 26 },
      { x: cx + 56, y: cy - 102, r: 22 }
    ];
    for (const sp of spikes) {
      ctx.beginPath();
      ctx.arc(sp.x, sp.y, sp.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  } else if (family === 'whale') {
    // Side flippers + tail curl
    ctx.beginPath();
    ctx.ellipse(cx - 118, cy + 28, 36, 20, -0.4, 0, Math.PI * 2);
    ctx.ellipse(cx + 118, cy + 28, 36, 20, 0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();

  // Main squishy round body
  const bodyRx = family === 'whale' ? 120 : 108;
  const bodyRy = family === 'whale' ? 98 : 114;
  drawStitchedOval(ctx, cx, cy + 16, bodyRx, bodyRy, pal.body, pal.stitch);

  // Soft belly patch
  ctx.save();
  ctx.fillStyle = pal.belly;
  ctx.beginPath();
  ctx.ellipse(cx, cy + 58, bodyRx * 0.62, bodyRy * 0.44, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Panda eye patches
  if (family === 'panda') {
    ctx.save();
    ctx.fillStyle = pal.accent;
    ctx.beginPath();
    ctx.ellipse(cx - 42, cy - 12, 26, 20, -0.25, 0, Math.PI * 2);
    ctx.ellipse(cx + 42, cy - 12, 26, 20, 0.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Embroidered eyes with white catchlights
  ctx.save();
  ctx.fillStyle = '#3b2036';
  ctx.beginPath();
  ctx.arc(cx - 40, cy - 12, 13, 0, Math.PI * 2);
  ctx.arc(cx + 40, cy - 12, 13, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(cx - 44, cy - 16, 4.5, 0, Math.PI * 2);
  ctx.arc(cx + 36, cy - 16, 4.5, 0, Math.PI * 2);
  ctx.fill();

  // Rosy blush cheeks
  ctx.fillStyle = pal.blush;
  ctx.globalAlpha = 0.68;
  ctx.beginPath();
  ctx.ellipse(cx - 66, cy + 14, 18, 11, 0, 0, Math.PI * 2);
  ctx.ellipse(cx + 66, cy + 14, 18, 11, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Snout / Smile
  ctx.save();
  ctx.strokeStyle = '#4a2545';
  ctx.lineWidth = 5.5;
  ctx.lineCap = 'round';
  if (family === 'piglet') {
    ctx.fillStyle = pal.accent;
    ctx.beginPath();
    ctx.ellipse(cx, cy + 12, 28, 19, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#5c3648';
    ctx.beginPath();
    ctx.arc(cx - 9, cy + 12, 4.5, 0, Math.PI * 2);
    ctx.arc(cx + 9, cy + 12, 4.5, 0, Math.PI * 2);
    ctx.fill();
  } else {
    if (family === 'panda' || family === 'puppy') {
      ctx.fillStyle = '#4a2545';
      ctx.beginPath();
      ctx.ellipse(cx, cy + 4, 11, 8, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.beginPath();
    ctx.arc(cx, cy + 14, 16, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();
  }
  ctx.restore();

  // Cute stitched paws (except whale)
  if (family !== 'whale') {
    ctx.save();
    ctx.fillStyle = family === 'panda' ? pal.accent : pal.body;
    ctx.strokeStyle = '#5c3648';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.ellipse(cx - 56, cy + 112, 26, 18, -0.2, 0, Math.PI * 2);
    ctx.ellipse(cx + 56, cy + 112, 26, 18, 0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // Stage-specific cozy accessories
  drawStageAccessory(ctx, cx, cy, stage, family);

  ctx.restore();
}

const cachedSpritesheetCanvases = new Map<BonusPlushieFamilyId, HTMLCanvasElement>();

/**
 * Generates (and caches) a 4x1 horizontal spritesheet canvas (2048x512) for a bonus plushie family
 * in the same stitched-fleece cozy aesthetic as the core 5 families.
 */
export function getOrCreateBonusPlushieSheet(family: BonusPlushieFamilyId): HTMLCanvasElement | null {
  if (typeof document === 'undefined') return null;
  const existing = cachedSpritesheetCanvases.get(family);
  if (existing) return existing;

  const frameSize = 512;
  const canvas = document.createElement('canvas');
  canvas.width = frameSize * 4;
  canvas.height = frameSize;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.clearRect(0, 0, canvas.width, canvas.height);
  const stages: PlushieStage[] = [1, 2, 3, 4];
  stages.forEach((stage, idx) => {
    drawPlushieFrame(ctx, family, stage, idx * frameSize, frameSize);
  });

  cachedSpritesheetCanvases.set(family, canvas);
  return canvas;
}
