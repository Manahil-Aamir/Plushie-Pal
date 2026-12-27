import { BossConfig } from './types';
import { LevelConfig } from '../types';

export const BOSS_CHALLENGES: BossConfig[] = [
  {
    id: 'boss_frost_panda',
    order: 1,
    name: 'King Frostpaw',
    title: 'Glacier Bamboo Den',
    icon: '❄️',
    mascotFamily: 'panda',
    accentColor: '#4cc9f0',
    description: 'A chilly Giant Panda who frosts over baskets between phases. Merge next to frozen baskets to melt the ice!',
    difficulty: 'Cozy Boss',
    families: ['panda', 'teddy', 'whale'],
    specialBaskets: [
      { index: 2, kind: 'icy', iceLayers: 1 },
      { index: 4, kind: 'golden', goldenBonus: 15 }
    ],
    initialBaskets: [
      { index: 0, items: [{ family: 'panda', stage: 1 }, { family: 'panda', stage: 1 }] },
      { index: 1, items: [{ family: 'teddy', stage: 1 }] }
    ],
    supplyOrder: [
      { family: 'panda', stage: 1 },
      { family: 'teddy', stage: 1 },
      { family: 'teddy', stage: 1 },
      { family: 'whale', stage: 1 },
      { family: 'whale', stage: 1 },
      { family: 'whale', stage: 1 },
      { family: 'panda', stage: 1 },
      { family: 'panda', stage: 1 },
      { family: 'panda', stage: 1 },
      { family: 'panda', stage: 2 },
      { family: 'whale', stage: 2 },
      { family: 'teddy', stage: 2 }
    ],
    maxMoves: 26,
    rewardTokens: 120,
    rewardDecorId: 'snow_globe',
    phases: [
      {
        phaseNumber: 1,
        title: 'Phase 1: Melt the Frost',
        taunt: 'Brrr! Warm up my baskets with a cozy Panda merge!',
        objectives: [
          { family: 'panda', stage: 2, target: 1, label: 'Medium Panda' },
          { family: 'whale', stage: 2, target: 1, label: 'Medium Whaley' }
        ],
        bonusMovesOnEnter: 0,
        hazardOnEnter: 'golden_blessing'
      },
      {
        phaseNumber: 2,
        title: 'Phase 2: Deep Freeze',
        taunt: 'Impressive! Now thaw my frosty surprise and evolve a Big Panda!',
        objectives: [
          { family: 'panda', stage: 3, target: 1, label: 'Big Panda' }
        ],
        bonusMovesOnEnter: 8,
        hazardOnEnter: 'freeze_basket',
        hazardTargetBasket: 3,
        hazardIntensity: 1,
        extraSupply: [
          { family: 'panda', stage: 2 },
          { family: 'panda', stage: 1 },
          { family: 'panda', stage: 1 },
          { family: 'panda', stage: 1 }
        ]
      }
    ]
  },
  {
    id: 'boss_conveyor_piglet',
    order: 2,
    name: 'Chef Buttercup',
    title: 'Sweet Conveyor Bakery',
    icon: '🧁',
    mascotFamily: 'piglet',
    accentColor: '#ff7eb3',
    description: 'Her pastry conveyor belts keep plushies gliding! Time your merges as baskets shift along the line.',
    difficulty: 'Cozy Boss',
    families: ['piglet', 'bunny', 'duck'],
    specialBaskets: [
      { index: 1, kind: 'conveyor', conveyorDir: 1 },
      { index: 3, kind: 'conveyor', conveyorDir: -1 },
      { index: 4, kind: 'golden', goldenBonus: 16 }
    ],
    initialBaskets: [
      { index: 0, items: [{ family: 'piglet', stage: 1 }, { family: 'piglet', stage: 1 }] },
      { index: 2, items: [{ family: 'bunny', stage: 1 }, { family: 'duck', stage: 1 }] }
    ],
    supplyOrder: [
      { family: 'piglet', stage: 1 },
      { family: 'bunny', stage: 1 },
      { family: 'bunny', stage: 1 },
      { family: 'duck', stage: 1 },
      { family: 'duck', stage: 1 },
      { family: 'piglet', stage: 2 },
      { family: 'piglet', stage: 1 },
      { family: 'piglet', stage: 1 },
      { family: 'piglet', stage: 1 },
      { family: 'bunny', stage: 2 },
      { family: 'duck', stage: 2 },
      { family: 'piglet', stage: 2 }
    ],
    maxMoves: 28,
    rewardTokens: 150,
    rewardDecorId: 'tea_table',
    phases: [
      {
        phaseNumber: 1,
        title: 'Phase 1: Warm Up the Belt',
        taunt: 'Order up! Keep up with my frosting conveyor!',
        objectives: [
          { family: 'piglet', stage: 2, target: 1, label: 'Medium Piglet' },
          { family: 'bunny', stage: 2, target: 1, label: 'Medium Bunny' }
        ],
        bonusMovesOnEnter: 0,
        hazardOnEnter: 'golden_blessing'
      },
      {
        phaseNumber: 2,
        title: 'Phase 2: Rush Hour Glaze',
        taunt: 'Speeding up the belts! Bake a Big Piglet before time runs out!',
        objectives: [
          { family: 'piglet', stage: 3, target: 1, label: 'Big Piglet' }
        ],
        bonusMovesOnEnter: 9,
        hazardOnEnter: 'conveyor_surge',
        extraSupply: [
          { family: 'piglet', stage: 2 },
          { family: 'piglet', stage: 1 },
          { family: 'piglet', stage: 1 },
          { family: 'piglet', stage: 1 }
        ]
      }
    ]
  },
  {
    id: 'boss_slumber_whale',
    order: 3,
    name: 'Captain Lullaby',
    title: 'Starlit Slumber Lagoon',
    icon: '🌙',
    mascotFamily: 'whale',
    accentColor: '#6c8cff',
    description: 'Drifts through dreamy clouds putting baskets to sleep while hiding plushies under starry blankets.',
    difficulty: 'Tricky Boss',
    families: ['whale', 'kitten', 'puppy'],
    specialBaskets: [
      { index: 1, kind: 'sleepy', sleepTurns: 2 },
      { index: 2, kind: 'mystery' },
      { index: 4, kind: 'bouncy' }
    ],
    initialBaskets: [
      { index: 0, items: [{ family: 'whale', stage: 1 }, { family: 'whale', stage: 1 }] },
      { index: 2, items: [{ family: 'puppy', stage: 1, hidden: true }, { family: 'kitten', stage: 1, hidden: true }] }
    ],
    supplyOrder: [
      { family: 'whale', stage: 1 },
      { family: 'puppy', stage: 1 },
      { family: 'puppy', stage: 1 },
      { family: 'kitten', stage: 1 },
      { family: 'kitten', stage: 1 },
      { family: 'whale', stage: 2 },
      { family: 'puppy', stage: 2 },
      { family: 'whale', stage: 1 },
      { family: 'whale', stage: 1 },
      { family: 'whale', stage: 1 },
      { family: 'puppy', stage: 1 },
      { family: 'puppy', stage: 1 }
    ],
    maxMoves: 30,
    rewardTokens: 180,
    rewardDecorId: 'moon_nightlight',
    phases: [
      {
        phaseNumber: 1,
        title: 'Phase 1: Starry Drift',
        taunt: 'Shhh... can you sort quietly while the baskets nap?',
        objectives: [
          { family: 'whale', stage: 2, target: 1, label: 'Medium Whaley' },
          { family: 'puppy', stage: 2, target: 1, label: 'Medium Puppy' }
        ],
        bonusMovesOnEnter: 0,
        hazardOnEnter: 'golden_blessing'
      },
      {
        phaseNumber: 2,
        title: 'Phase 2: Midnight Blanket',
        taunt: 'Lights dim! Peek under the blankets and wake the baskets!',
        objectives: [
          { family: 'whale', stage: 3, target: 1, label: 'Big Whaley' }
        ],
        bonusMovesOnEnter: 10,
        hazardOnEnter: 'sleep_basket',
        hazardTargetBasket: 3,
        hazardIntensity: 2,
        extraSupply: [
          { family: 'whale', stage: 2 },
          { family: 'whale', stage: 1 },
          { family: 'whale', stage: 1 },
          { family: 'whale', stage: 1 }
        ]
      }
    ]
  },
  {
    id: 'boss_stomp_dino',
    order: 4,
    name: 'Rexy Stomp',
    title: 'Prehistoric Pillow Fort',
    icon: '🦕',
    mascotFamily: 'dino',
    accentColor: '#6bbf59',
    description: 'Bouncy forts, icy corners, and conveyor tracks combine in a 3-phase plushie gauntlet!',
    difficulty: 'Tricky Boss',
    families: ['dino', 'frog', 'puppy', 'panda'],
    specialBaskets: [
      { index: 1, kind: 'bouncy' },
      { index: 2, kind: 'icy', iceLayers: 1 },
      { index: 3, kind: 'conveyor', conveyorDir: 1 },
      { index: 4, kind: 'golden', goldenBonus: 18 }
    ],
    initialBaskets: [
      { index: 0, items: [{ family: 'dino', stage: 1 }, { family: 'dino', stage: 1 }] },
      { index: 4, items: [{ family: 'frog', stage: 1 }, { family: 'frog', stage: 1 }] }
    ],
    supplyOrder: [
      { family: 'dino', stage: 1 },
      { family: 'frog', stage: 1 },
      { family: 'puppy', stage: 1 },
      { family: 'puppy', stage: 1 },
      { family: 'puppy', stage: 1 },
      { family: 'dino', stage: 2 },
      { family: 'dino', stage: 2 },
      { family: 'panda', stage: 1 },
      { family: 'panda', stage: 1 },
      { family: 'panda', stage: 1 },
      { family: 'dino', stage: 1 },
      { family: 'dino', stage: 1 }
    ],
    maxMoves: 32,
    rewardTokens: 220,
    rewardDecorId: 'plush_hammock',
    phases: [
      {
        phaseNumber: 1,
        title: 'Phase 1: Dino Hatch',
        taunt: 'RAWR! Show me your fastest merges!',
        objectives: [
          { family: 'dino', stage: 2, target: 1, label: 'Medium Dino' },
          { family: 'frog', stage: 2, target: 1, label: 'Medium Froggy' }
        ],
        bonusMovesOnEnter: 0,
        hazardOnEnter: 'golden_blessing'
      },
      {
        phaseNumber: 2,
        title: 'Phase 2: Tail Swipe',
        taunt: 'WHOA! Watch out for my pillow-fort freeze!',
        objectives: [
          { family: 'puppy', stage: 2, target: 1, label: 'Medium Puppy' },
          { family: 'panda', stage: 2, target: 1, label: 'Medium Panda' }
        ],
        bonusMovesOnEnter: 8,
        hazardOnEnter: 'freeze_basket',
        hazardTargetBasket: 2,
        hazardIntensity: 1
      },
      {
        phaseNumber: 3,
        title: 'Phase 3: King of the Fort',
        taunt: 'Final roar! Evolve a Big Dino to win the fort!',
        objectives: [
          { family: 'dino', stage: 3, target: 1, label: 'Big Dino' }
        ],
        bonusMovesOnEnter: 9,
        hazardOnEnter: 'conveyor_surge',
        extraSupply: [
          { family: 'dino', stage: 2 },
          { family: 'dino', stage: 2 },
          { family: 'dino', stage: 1 }
        ]
      }
    ]
  },
  {
    id: 'boss_grand_empress',
    order: 5,
    name: 'Empress Velvet',
    title: 'The Grand Toybox Throne',
    icon: '👑',
    mascotFamily: 'puppy',
    accentColor: '#ff5c93',
    description: 'The ultimate 3-phase plushie celebration combining Icy, Conveyor, Mystery, and Golden baskets!',
    difficulty: 'Grand Boss',
    families: ['puppy', 'panda', 'piglet', 'whale', 'dino'],
    specialBaskets: [
      { index: 0, kind: 'golden', goldenBonus: 20 },
      { index: 2, kind: 'icy', iceLayers: 1 },
      { index: 3, kind: 'conveyor', conveyorDir: 1 },
      { index: 4, kind: 'mystery' }
    ],
    initialBaskets: [
      { index: 0, items: [{ family: 'puppy', stage: 2 }, { family: 'puppy', stage: 1 }] },
      { index: 1, items: [{ family: 'piglet', stage: 1 }, { family: 'piglet', stage: 1 }] },
      { index: 4, items: [{ family: 'puppy', stage: 1, hidden: true }, { family: 'panda', stage: 1, hidden: true }] }
    ],
    supplyOrder: [
      { family: 'piglet', stage: 1 },
      { family: 'puppy', stage: 1 },
      { family: 'panda', stage: 1 },
      { family: 'panda', stage: 1 },
      { family: 'puppy', stage: 2 },
      { family: 'whale', stage: 1 },
      { family: 'whale', stage: 1 },
      { family: 'whale', stage: 1 },
      { family: 'dino', stage: 1 },
      { family: 'dino', stage: 1 },
      { family: 'dino', stage: 1 },
      { family: 'puppy', stage: 2 }
    ],
    maxMoves: 34,
    rewardTokens: 300,
    rewardDecorId: 'music_box',
    phases: [
      {
        phaseNumber: 1,
        title: 'Phase 1: Royal Welcome',
        taunt: 'Welcome to my Grand Toybox! Impress the court!',
        objectives: [
          { family: 'piglet', stage: 2, target: 1, label: 'Medium Piglet' },
          { family: 'panda', stage: 2, target: 1, label: 'Medium Panda' }
        ],
        bonusMovesOnEnter: 0,
        hazardOnEnter: 'golden_blessing'
      },
      {
        phaseNumber: 2,
        title: 'Phase 2: Velvet Veil',
        taunt: 'A little mystery and frost to test your mastery!',
        objectives: [
          { family: 'whale', stage: 2, target: 1, label: 'Medium Whaley' },
          { family: 'dino', stage: 2, target: 1, label: 'Medium Dino' }
        ],
        bonusMovesOnEnter: 9,
        hazardOnEnter: 'hide_random'
      },
      {
        phaseNumber: 3,
        title: 'Phase 3: Crown the Champion',
        taunt: 'Evolve a Big Puppy to claim the Grand Toybox Crown!',
        objectives: [
          { family: 'puppy', stage: 3, target: 1, label: 'Big Puppy' }
        ],
        bonusMovesOnEnter: 10,
        hazardOnEnter: 'freeze_basket',
        hazardTargetBasket: 2,
        hazardIntensity: 1,
        extraSupply: [
          { family: 'puppy', stage: 2 },
          { family: 'puppy', stage: 2 },
          { family: 'puppy', stage: 1 }
        ]
      }
    ]
  }
];

export function getBossById(id: string): BossConfig | undefined {
  return BOSS_CHALLENGES.find((b) => b.id === id);
}

/**
 * Converts a BossConfig into a LevelConfig initialized for Phase 1 so GameScene & the Puzzle Engine can run it directly.
 */
export function buildBossLevelConfig(boss: BossConfig): LevelConfig {
  const firstPhase = boss.phases[0];
  return {
    level: 100 + boss.order,
    chapter: 11,
    chapterTitle: 'Boss Challenges',
    title: `${boss.icon} ${boss.name}`,
    difficulty: boss.difficulty,
    hint: firstPhase.taunt,
    families: [...boss.families],
    objectives: firstPhase.objectives.map((o) => ({ ...o })),
    specialBaskets: boss.specialBaskets.map((s) => ({ ...s })),
    initialBaskets: boss.initialBaskets.map((b) => ({
      index: b.index,
      items: b.items.map((it) => ({ ...it }))
    })),
    supplyOrder: boss.supplyOrder.map((s) => ({ ...s })),
    maxMoves: boss.maxMoves,
    rewardTokens: boss.rewardTokens,
    rewardDecorId: boss.rewardDecorId
  };
}
