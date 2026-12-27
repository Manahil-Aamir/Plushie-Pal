import { CustomLevelDraft } from './types';

export interface EditorPresetTemplate {
  id: string;
  label: string;
  description: string;
  build: () => CustomLevelDraft;
}

export const EDITOR_PRESETS: EditorPresetTemplate[] = [
  {
    id: 'preset_frosty_thaw',
    label: '❄️ Frosty Thaw',
    description: 'Melt an Icy Basket with an adjacent Panda merge, then finish in a Golden Basket.',
    build: () => ({
      id: `preset_frost_${Date.now().toString(36)}`,
      title: 'Frosty Bamboo Box',
      maxMoves: 16,
      families: ['panda', 'whale', 'teddy'],
      baskets: [
        { kind: 'normal', items: [{ family: 'panda', stage: 1 }, { family: 'panda', stage: 1 }] },
        { kind: 'icy', iceLayers: 1, items: [] },
        { kind: 'golden', goldenBonus: 15, items: [] },
        { kind: 'normal', items: [{ family: 'whale', stage: 1 }] },
        { kind: 'normal', items: [] }
      ],
      supplyOrder: [
        { family: 'panda', stage: 1 },
        { family: 'whale', stage: 1 },
        { family: 'whale', stage: 1 },
        { family: 'teddy', stage: 1 },
        { family: 'teddy', stage: 1 },
        { family: 'teddy', stage: 1 },
        { family: 'panda', stage: 1 },
        { family: 'panda', stage: 1 },
        { family: 'panda', stage: 1 }
      ],
      objectives: [
        { family: 'panda', stage: 2, target: 1 },
        { family: 'whale', stage: 2, target: 1 }
      ],
      updatedAt: Date.now()
    })
  },
  {
    id: 'preset_conveyor_bakery',
    label: '➡️ Conveyor Bakery',
    description: 'Gliding Conveyor Baskets shift Piglet and Bunny plushies across the board!',
    build: () => ({
      id: `preset_conv_${Date.now().toString(36)}`,
      title: 'Sweet Belt Express',
      maxMoves: 18,
      families: ['piglet', 'bunny', 'duck'],
      baskets: [
        { kind: 'conveyor', conveyorDir: 1, items: [{ family: 'piglet', stage: 1 }] },
        { kind: 'normal', items: [{ family: 'bunny', stage: 1 }, { family: 'bunny', stage: 1 }] },
        { kind: 'golden', goldenBonus: 14, items: [] },
        { kind: 'conveyor', conveyorDir: -1, items: [{ family: 'piglet', stage: 1 }] },
        { kind: 'normal', items: [] }
      ],
      supplyOrder: [
        { family: 'bunny', stage: 1 },
        { family: 'piglet', stage: 1 },
        { family: 'duck', stage: 1 },
        { family: 'duck', stage: 1 },
        { family: 'duck', stage: 1 },
        { family: 'piglet', stage: 1 },
        { family: 'piglet', stage: 1 },
        { family: 'piglet', stage: 1 }
      ],
      objectives: [
        { family: 'bunny', stage: 2, target: 1 },
        { family: 'piglet', stage: 2, target: 1 }
      ],
      updatedAt: Date.now()
    })
  },
  {
    id: 'preset_dino_bounce',
    label: '🦕 Dino Bounce Fort',
    description: 'Bouncy and Golden baskets featuring Dino and Puppy pals.',
    build: () => ({
      id: `preset_dino_${Date.now().toString(36)}`,
      title: 'Dino Pillow Fort',
      maxMoves: 20,
      families: ['dino', 'puppy', 'frog'],
      baskets: [
        { kind: 'normal', items: [{ family: 'dino', stage: 1 }, { family: 'dino', stage: 1 }] },
        { kind: 'bouncy', items: [{ family: 'puppy', stage: 1 }, { family: 'frog', stage: 1 }] },
        { kind: 'golden', goldenBonus: 18, items: [] },
        { kind: 'normal', items: [{ family: 'puppy', stage: 1 }] },
        { kind: 'locked', mergesToUnlock: 1, items: [] }
      ],
      supplyOrder: [
        { family: 'dino', stage: 1 },
        { family: 'puppy', stage: 1 },
        { family: 'frog', stage: 1 },
        { family: 'frog', stage: 1 },
        { family: 'dino', stage: 2 },
        { family: 'dino', stage: 2 },
        { family: 'puppy', stage: 1 },
        { family: 'puppy', stage: 1 }
      ],
      objectives: [
        { family: 'dino', stage: 3, target: 1 },
        { family: 'puppy', stage: 2, target: 1 }
      ],
      updatedAt: Date.now()
    })
  }
];
