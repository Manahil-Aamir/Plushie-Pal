import { CorePlushieFamilyId, PlushieFamilyDef, PlushieFamilyId, PlushieStage } from '../types';
import { BONUS_FAMILY_ORDER, BONUS_PLUSHIE_FAMILIES } from '../baskets/plushieArt';

export const CORE_PLUSHIE_FAMILIES: Record<CorePlushieFamilyId, PlushieFamilyDef> = {
  teddy: {
    id: 'teddy',
    name: 'Teddy',
    personality: 'Loving, protective, and cuddly',
    abilityId: 'hug',
    textureKey: 'plush_teddy',
    spritePath: 'assets/sprites/plush_teddy_4x1.png',
    accentColor: '#d97343',
    accentHex: 0xd97343,
    colorblindSymbol: '♥',
    colorblindCode: 'TD',
    stages: {
      1: {
        stage: 1,
        stageName: 'Mini',
        title: 'Mini Teddy',
        description: 'A pocket-sized brown teddy bear with stitched paws who loves cozy basket naps.'
      },
      2: {
        stage: 2,
        stageName: 'Medium',
        title: 'Medium Teddy',
        description: 'Chubby and huggable with a soft pink bow tied neatly for afternoon cuddles!'
      },
      3: {
        stage: 3,
        stageName: 'Big',
        title: 'Big Teddy',
        description: 'Extra plump and snuggly in a hand-knit striped nursery scarf and rosy cheeks.'
      },
      4: {
        stage: 4,
        stageName: 'Giant',
        title: 'Giant Teddy',
        description: 'The ultimate cuddly guardian wearing a soft golden crown and lavender velvet cape.'
      }
    }
  },
  frog: {
    id: 'frog',
    name: 'Froggy',
    personality: 'Playful, energetic, and adventurous',
    abilityId: 'hop',
    textureKey: 'plush_frog',
    spritePath: 'assets/sprites/plush_frog_4x1.png',
    accentColor: '#2ec98b',
    accentHex: 0x2ec98b,
    colorblindSymbol: '▲',
    colorblindCode: 'FG',
    stages: {
      1: {
        stage: 1,
        stageName: 'Mini',
        title: 'Mini Froggy',
        description: 'A squishy mint-green stuffed frog with round embroidered eyes and a happy grin.'
      },
      2: {
        stage: 2,
        stageName: 'Medium',
        title: 'Medium Froggy',
        description: 'Ready to bounce under a tiny hand-stitched felt lily-pad hat!'
      },
      3: {
        stage: 3,
        stageName: 'Big',
        title: 'Big Froggy',
        description: 'Blooming with energy in a pastel pink lotus hat and polka-dot bow tie.'
      },
      4: {
        stage: 4,
        stageName: 'Giant',
        title: 'Giant Froggy',
        description: 'The fluffy Plushie Frog Prince with a gleaming felt crown and mint cape.'
      }
    }
  },
  bunny: {
    id: 'bunny',
    name: 'Bunny',
    personality: 'Sweet, cheerful, and energetic',
    abilityId: 'swap',
    textureKey: 'plush_bunny',
    spritePath: 'assets/sprites/plush_bunny_4x1.png',
    accentColor: '#ff5c93',
    accentHex: 0xff5c93,
    colorblindSymbol: '★',
    colorblindCode: 'BN',
    stages: {
      1: {
        stage: 1,
        stageName: 'Mini',
        title: 'Mini Bunny',
        description: 'A teeny pastel-pink puffball with long floppy fleece ears.'
      },
      2: {
        stage: 2,
        stageName: 'Medium',
        title: 'Medium Bunny',
        description: 'Proudly wears a butter-yellow satin ribbon tucked on one floppy ear.'
      },
      3: {
        stage: 3,
        stageName: 'Big',
        title: 'Big Bunny',
        description: 'Springtime sweetheart crowned with stitched daisies and a lace collar.'
      },
      4: {
        stage: 4,
        stageName: 'Giant',
        title: 'Giant Bunny',
        description: 'The fluffiest plush princess with a golden crown and soft velvet bow.'
      }
    }
  },
  duck: {
    id: 'duck',
    name: 'Ducky',
    personality: 'Silly, happy, and playful',
    abilityId: 'float',
    textureKey: 'plush_duck',
    spritePath: 'assets/sprites/plush_duck_4x1.png',
    accentColor: '#f0a800',
    accentHex: 0xffb800,
    colorblindSymbol: '◆',
    colorblindCode: 'DK',
    stages: {
      1: {
        stage: 1,
        stageName: 'Mini',
        title: 'Mini Ducky',
        description: 'A butter-yellow duckling with a tiny orange felt beak and bouncy wings.'
      },
      2: {
        stage: 2,
        stageName: 'Medium',
        title: 'Medium Ducky',
        description: 'Ready for splashy adventures in a stitched powder-blue bandana.'
      },
      3: {
        stage: 3,
        stageName: 'Big',
        title: 'Big Ducky',
        description: 'Cheerful captain of the toy tub in a pastel sailor cap and ribbon!'
      },
      4: {
        stage: 4,
        stageName: 'Giant',
        title: 'Giant Ducky',
        description: 'Grand golden duckling royalty wrapped in a sky-blue plush cape and crown.'
      }
    }
  },
  kitten: {
    id: 'kitten',
    name: 'Kitty',
    personality: 'Curious, clever, and gentle',
    abilityId: 'reveal',
    textureKey: 'plush_kitten',
    spritePath: 'assets/sprites/plush_kitten_4x1.png',
    accentColor: '#ff7b54',
    accentHex: 0xff7b54,
    colorblindSymbol: '●',
    colorblindCode: 'KT',
    stages: {
      1: {
        stage: 1,
        stageName: 'Mini',
        title: 'Mini Kitty',
        description: 'A cream-colored kitten with rosy pink cheeks who purrs softly when squished.'
      },
      2: {
        stage: 2,
        stageName: 'Medium',
        title: 'Medium Kitty',
        description: 'Jingles gently wherever she tiptoes with a tiny ribbon and golden bell.'
      },
      3: {
        stage: 3,
        stageName: 'Big',
        title: 'Big Kitty',
        description: 'A clever cozy artist sporting a knitted lavender beret and bow.'
      },
      4: {
        stage: 4,
        stageName: 'Giant',
        title: 'Giant Kitty',
        description: 'Majestic plushie queen of the nursery shelf with a royal lavender cape.'
      }
    }
  }
};

export const PLUSHIE_FAMILIES: Record<PlushieFamilyId, PlushieFamilyDef> = {
  ...CORE_PLUSHIE_FAMILIES,
  ...BONUS_PLUSHIE_FAMILIES
};

export const FAMILY_ORDER: CorePlushieFamilyId[] = [
  'teddy',
  'frog',
  'bunny',
  'duck',
  'kitten'
];

export const EXTENDED_FAMILY_ORDER: PlushieFamilyId[] = [
  ...FAMILY_ORDER,
  ...BONUS_FAMILY_ORDER
];

export const ALL_STAGES: PlushieStage[] = [1, 2, 3, 4];

export function isValidFamilyId(id: string): id is PlushieFamilyId {
  return (EXTENDED_FAMILY_ORDER as string[]).includes(id);
}

export function plushieKey(family: PlushieFamilyId, stage: PlushieStage): string {
  return `${family}_${stage}`;
}

export function getPlushieTitle(family: PlushieFamilyId, stage: PlushieStage): string {
  return PLUSHIE_FAMILIES[family].stages[stage].title;
}

export const TOTAL_COLLECTIBLES = FAMILY_ORDER.length * ALL_STAGES.length; // 20 (Core)
export const TOTAL_ALL_COLLECTIBLES = EXTENDED_FAMILY_ORDER.length * ALL_STAGES.length; // 40 (All)
