import {
  AchievementDef,
  CareerStage,
  ClayDef,
  CollectionSet,
  CompetitionEvent,
  CustomerOrder,
  DailyChallengeDef,
  GoldDecorType,
  HandleStyle,
  MarketListing,
  PatternId,
  SwatchGroup,
  VesselCategory,
  VesselDesign,
} from '../types/pottery';

export const PROFILE_RING_COUNT = 32;

export interface VesselFormPreset {
  id: string;
  name: string;
  category: VesselCategory;
  height: number;
  wallThickness: number;
  handles: HandleStyle;
  radii: number[];
}

function makeProfile(fn: (t: number) => number): number[] {
  return Array.from({ length: PROFILE_RING_COUNT }, (_, i) => {
    const t = i / (PROFILE_RING_COUNT - 1);
    return Number(Math.max(0.18, Math.min(1.42, fn(t))).toFixed(3));
  });
}

export const VESSEL_FORM_PRESETS: VesselFormPreset[] = [
  {
    id: 'studio-vase',
    name: 'Classic Atelier Vase',
    category: 'Vase',
    height: 2.35,
    wallThickness: 0.085,
    handles: 'none',
    radii: makeProfile((t) => {
      if (t < 0.14) return 0.36 + (t / 0.14) * 0.28;
      if (t < 0.54) return 0.64 + Math.sin(((t - 0.14) / 0.4) * (Math.PI * 0.65)) * 0.16;
      if (t < 0.82) return 0.78 - ((t - 0.54) / 0.28) * 0.44;
      return 0.34 + Math.pow((t - 0.82) / 0.18, 1.35) * 0.21;
    }),
  },
  {
    id: 'kyoto-bowl',
    name: 'Kyoto Tea Bowl',
    category: 'Bowl',
    height: 1.25,
    wallThickness: 0.08,
    handles: 'none',
    radii: makeProfile((t) => 0.34 + Math.pow(t, 0.65) * 0.64),
  },
  {
    id: 'artisan-cup',
    name: 'Morning Ceramic Mug',
    category: 'Cup',
    height: 1.48,
    wallThickness: 0.075,
    handles: 'jug',
    radii: makeProfile((t) => 0.46 + Math.sin(t * Math.PI) * 0.1 + t * 0.06),
  },
  {
    id: 'serving-plate',
    name: 'Artisan Serving Plate',
    category: 'Plate',
    height: 0.72,
    wallThickness: 0.085,
    handles: 'none',
    radii: makeProfile((t) => 0.45 + Math.pow(t, 0.52) * 0.82),
  },
  {
    id: 'amphora-jug',
    name: 'Aegean Amphora',
    category: 'Vase',
    height: 2.45,
    wallThickness: 0.09,
    handles: 'amphora',
    radii: makeProfile((t) => {
      if (t < 0.15) return 0.38 + t * 1.5;
      if (t < 0.62) return 0.6 + Math.sin(((t - 0.15) / 0.47) * Math.PI) * 0.32;
      return 0.6 - (t - 0.62) * 0.8;
    }),
  },
  {
    id: 'sculpted-urn',
    name: 'Modernist Sculpture Urn',
    category: 'Sculpture',
    height: 2.6,
    wallThickness: 0.12,
    handles: 'loop',
    radii: makeProfile((t) => 0.5 + Math.sin(t * Math.PI * 2.4) * 0.22 + (1 - t) * 0.14),
  },
];

export const STUDIO_CLAYS: ClayDef[] = [
  {
    id: 'terracotta',
    name: 'Warm Terracotta',
    wetHex: '#9C5338',
    firedHex: '#C66B47',
    roughness: 0.78,
    metalness: 0.03,
    costCoins: 0,
    costGems: 0,
    description: 'Classic iron-rich studio earthenware.',
  },
  {
    id: 'buff-stoneware',
    name: 'Earth & Walnut Clay',
    wetHex: '#8E795E',
    firedHex: '#6F4429',
    roughness: 0.84,
    metalness: 0.01,
    costCoins: 0,
    costGems: 0,
    description: 'Authentic earthy soil clay that fires to warm walnut brown.',
  },
  {
    id: 'white-porcelain',
    name: 'Fine Porcelain',
    wetHex: '#D5D2CC',
    firedHex: '#F5F2EC',
    roughness: 0.35,
    metalness: 0.04,
    costCoins: 180,
    costGems: 0,
    description: 'Luminous translucent white kaolin clay.',
  },
  {
    id: 'speckled-river',
    name: 'Speckled River Clay',
    wetHex: '#A89782',
    firedHex: '#D4C3AD',
    roughness: 0.68,
    metalness: 0.05,
    speckled: true,
    costCoins: 260,
    costGems: 0,
    description: 'Organic manganese-speckled studio stoneware.',
  },
  {
    id: 'charcoal-basalt',
    name: 'Charcoal Basalt',
    wetHex: '#333740',
    firedHex: '#21252C',
    roughness: 0.48,
    metalness: 0.14,
    costCoins: 380,
    costGems: 0,
    description: 'Deep volcanic black ceramic body.',
  },
  {
    id: 'celadon-jade',
    name: 'Celadon Jade Clay',
    wetHex: '#7A998E',
    firedHex: '#9AC0B2',
    roughness: 0.32,
    metalness: 0.06,
    costCoins: 0,
    costGems: 25,
    description: 'Silky pale jade mineral stoneware.',
  },
  {
    id: 'rose-quartz',
    name: 'Rose Quartz Clay',
    wetHex: '#B88989',
    firedHex: '#E0B2B0',
    roughness: 0.42,
    metalness: 0.06,
    costCoins: 0,
    costGems: 35,
    description: 'Blush mineral clay prized for boutique vessels.',
  },
];

// 135+ Studio Colors organized across 9 curated collections (Egyptian Royal Colors first + custom spectrum picker)
export const COLOR_PALETTE_GROUPS: SwatchGroup[] = [
  {
    group: 'Egyptian Royal Colors',
    colors: [
      '#D4AF37', '#E8C55A', '#1CA39E', '#26A69A', '#1D3C78',
      '#162B54', '#B83B28', '#C66B47', '#D6B486', '#F4EBD9',
      '#2E7D5B', '#1A1D24', '#6A2C70', '#E59A2B', '#D96B52',
    ],
  },
  {
    group: 'Earth & Terracotta',
    colors: [
      '#C66B47', '#A64B2A', '#8C3B23', '#D98A5F', '#E2A679',
      '#B5653B', '#7A3E26', '#5C2E1E', '#D19C72', '#C28A5B',
      '#9B6A44', '#754D30', '#E8C5A5', '#D6B18F', '#B38E6B',
    ],
  },
  {
    group: 'Ocean & Cobalt',
    colors: [
      '#1D4E89', '#163B6B', '#0F284A', '#2B6CB0', '#3182CE',
      '#4299E1', '#63B3ED', '#90CDF4', '#1E6091', '#184E77',
      '#1A759F', '#34A0A4', '#52B69A', '#76C893', '#99D98C',
    ],
  },
  {
    group: 'Celadon & Jade',
    colors: [
      '#8AB6A5', '#6FA390', '#548C78', '#3C7360', '#2B5949',
      '#A8CCC0', '#C4DFD6', '#729B79', '#475B5A', '#2E7D5B',
      '#1CA39E', '#15807B', '#48BFE3', '#56CFE1', '#80FFDB',
    ],
  },
  {
    group: 'Warm Pastels',
    colors: [
      '#F4EFE6', '#EAE0D2', '#F7D9C4', '#F2B5D4', '#F7B2BD',
      '#FADDE1', '#E2ECE9', '#DFE7FD', '#CDDafd', '#FDE2E4',
      '#FFF1E6', '#F0EFEB', '#D8E2DC', '#FFE5D9', '#FFCAD4',
    ],
  },
  {
    group: 'Sunset & Ochre',
    colors: [
      '#E09F3E', '#D97706', '#F59E0B', '#FBBF24', '#FCD34D',
      '#CA6702', '#BB3E03', '#AE2012', '#9B2226', '#EE9B00',
      '#E9D8A6', '#F4A261', '#E76F51', '#E63946', '#D62828',
    ],
  },
  {
    group: 'Nordic Neutrals',
    colors: [
      '#FFFFFF', '#F3F4F6', '#E5E7EB', '#D1D5DB', '#9CA3AF',
      '#6B7280', '#4B5563', '#374151', '#1F2937', '#111827',
      '#D6CFC7', '#BEB4A8', '#9C9082', '#6E6459', '#3E3832',
    ],
  },
  {
    group: 'Botanical Plum & Sage',
    colors: [
      '#5F0F40', '#7B2CBF', '#9D4EDD', '#C77DFF', '#E0AAFF',
      '#6D597A', '#B56576', '#E56B6F', '#EAAC8B', '#355070',
      '#606C38', '#283618', '#DDA15E', '#BC6C25', '#84A98C',
    ],
  },
  {
    group: 'Metallic Lustres',
    colors: [
      '#D4AF37', '#E8C55A', '#F3D97D', '#B8860B', '#C0C0C0',
      '#E5E4E2', '#B87333', '#CD7F32', '#E0BFB8', '#A67C52',
      '#8C7853', '#D49B7E', '#708090', '#465466', '#2B303A',
    ],
  },
];

export const PATTERN_CATALOG: {
  id: PatternId;
  name: string;
  symbol: string;
  costCoins: number;
  costGems: number;
}[] = [
  { id: 'swirl', name: 'Diagonal Swirl', symbol: '⟋', costCoins: 0, costGems: 0 },
  { id: 'stripes', name: 'Vertical Stripes', symbol: '║', costCoins: 0, costGems: 0 },
  { id: 'checker', name: 'Checkered Band', symbol: '▦', costCoins: 0, costGems: 0 },
  { id: 'scallop', name: 'Royal Scallop', symbol: '❦', costCoins: 0, costGems: 0 },
  { id: 'wave', name: 'Ocean Waves', symbol: '≈', costCoins: 0, costGems: 0 },
  { id: 'leaf', name: 'Botanical Leaf', symbol: '🌿', costCoins: 0, costGems: 0 },
  { id: 'blossom', name: 'Sakura Blossom', symbol: '✿', costCoins: 0, costGems: 0 },
  { id: 'diamond', name: 'Nordic Diamond', symbol: '◇', costCoins: 0, costGems: 0 },
  { id: 'arch', name: 'Minimalist Arch', symbol: '∩', costCoins: 0, costGems: 0 },
  { id: 'moon', name: 'Lunar Crescent', symbol: '☾', costCoins: 140, costGems: 0 },
  { id: 'sunburst', name: 'Solar Rays', symbol: '☼', costCoins: 180, costGems: 0 },
  { id: 'star', name: 'Celestial Star', symbol: '✦', costCoins: 220, costGems: 0 },
  { id: 'deco', name: 'Art Deco Fan', symbol: '◈', costCoins: 260, costGems: 0 },
  { id: 'herringbone', name: 'Herringbone', symbol: '⩘', costCoins: 0, costGems: 15 },
  { id: 'spiral', name: 'Zen Spiral', symbol: '◎', costCoins: 0, costGems: 18 },
  { id: 'lotus', name: 'Sacred Lotus', symbol: '❀', costCoins: 0, costGems: 22 },
  { id: 'custom', name: 'Custom Stamp', symbol: '✎', costCoins: 0, costGems: 0 },
];

export const HANDLE_CATALOG: {
  id: HandleStyle;
  name: string;
  costCoins: number;
  costGems: number;
}[] = [
  { id: 'none', name: 'None', costCoins: 0, costGems: 0 },
  { id: 'jug', name: 'Single Jug Handle', costCoins: 0, costGems: 0 },
  { id: 'amphora', name: 'Twin Amphora', costCoins: 150, costGems: 0 },
  { id: 'loop', name: 'Minimalist Loops', costCoins: 240, costGems: 0 },
  { id: 'ring', name: 'Artisan Gold Rings', costCoins: 0, costGems: 20 },
];

export const GOLD_DECOR_CATALOG: {
  id: GoldDecorType;
  name: string;
  costCoins: number;
  costGems: number;
}[] = [
  { id: 'gold-rim', name: '24k Gold Rim', costCoins: 0, costGems: 0 },
  { id: 'gold-foot', name: 'Gold Foot Ring', costCoins: 180, costGems: 0 },
  { id: 'kintsugi-band', name: 'Kintsugi Gold Band', costCoins: 0, costGems: 20 },
  { id: 'gem-seal', name: 'Jade & Gold Seal', costCoins: 0, costGems: 30 },
];

export const CAREER_STAGES: CareerStage[] = [
  {
    id: 'career-1',
    stageNumber: 1,
    title: 'Morning Espresso Cup',
    subtitle: 'Chapter 1 · Fundamentals of Centering',
    category: 'Cup',
    targetRadii: VESSEL_FORM_PRESETS[2].radii,
    targetHeight: 1.48,
    requiredFinish: 'satin',
    requiredColorHint: 'Warm Terracotta or Cream',
    rewardCoins: 220,
    rewardGems: 10,
    rewardXp: 80,
  },
  {
    id: 'career-2',
    stageNumber: 2,
    title: 'Kyoto Matcha Bowl',
    subtitle: 'Chapter 2 · Opening & Flaring Walls',
    category: 'Bowl',
    targetRadii: VESSEL_FORM_PRESETS[1].radii,
    targetHeight: 1.25,
    requiredFinish: 'celadon',
    requiredColorHint: 'Celadon Jade or Sage',
    rewardCoins: 300,
    rewardGems: 15,
    rewardXp: 110,
  },
  {
    id: 'career-3',
    stageNumber: 3,
    title: 'Atelier Cylinder Vase',
    subtitle: 'Chapter 3 · Pulling Vertical Height',
    category: 'Vase',
    targetRadii: VESSEL_FORM_PRESETS[0].radii,
    targetHeight: 2.3,
    requiredFinish: 'gloss',
    requiredColorHint: 'Cobalt Blue or Porcelain',
    rewardCoins: 380,
    rewardGems: 20,
    rewardXp: 150,
  },
  {
    id: 'career-4',
    stageNumber: 4,
    title: 'Sunlit Serving Platter',
    subtitle: 'Chapter 4 · Wide Rim Stability',
    category: 'Plate',
    targetRadii: VESSEL_FORM_PRESETS[3].radii,
    targetHeight: 0.72,
    requiredFinish: 'matte',
    requiredColorHint: 'Nordic Stone or Ochre',
    rewardCoins: 450,
    rewardGems: 25,
    rewardXp: 180,
  },
  {
    id: 'career-5',
    stageNumber: 5,
    title: 'Aegean Heritage Amphora',
    subtitle: 'Chapter 5 · Handles & Neck Collar',
    category: 'Vase',
    targetRadii: VESSEL_FORM_PRESETS[4].radii,
    targetHeight: 2.45,
    requiredFinish: 'satin',
    requiredColorHint: 'Terracotta with Wave Band',
    rewardCoins: 560,
    rewardGems: 35,
    rewardXp: 230,
  },
  {
    id: 'career-6',
    stageNumber: 6,
    title: 'Imperial Gold Sculpture',
    subtitle: 'Chapter 6 · Master Exhibition Finale',
    category: 'Sculpture',
    targetRadii: VESSEL_FORM_PRESETS[5].radii,
    targetHeight: 2.6,
    requiredFinish: 'gold-lustre',
    requiredColorHint: 'Gold Lustre & Carved Grooves',
    rewardCoins: 800,
    rewardGems: 50,
    rewardXp: 350,
  },
];

export const INITIAL_CUSTOMER_ORDERS: CustomerOrder[] = [
  {
    id: 'order-claire-cafe',
    clientName: 'Claire Moreau',
    clientRole: 'Owner, The Bean & Bloom Café',
    avatarUrl: '/src/assets/images/client_portrait_claire_1797510942897.jpg',
    title: 'Boutique Latte Cup Set',
    requestText:
      'We need warm handmade ceramic cups with a smooth satin glaze and minimalist botanical motifs for our morning espresso bar.',
    category: 'Cup',
    preferredFinish: 'satin',
    preferredHex: '#EAE0D2',
    preferredPattern: 'leaf',
    rewardCoins: 340,
    rewardGems: 15,
    rewardXp: 120,
  },
  {
    id: 'order-kenji-tea',
    clientName: 'Kenji Takahashi',
    clientRole: 'Curator, Kyoto Tea Gallery',
    avatarUrl: '/src/assets/images/client_portrait_kenji_1797510943771.jpg',
    title: 'Ceremonial Celadon Chawan',
    requestText:
      'Looking for an authentic wide tea bowl with celadon crackle glaze and tranquil wave or blossom brushwork.',
    category: 'Bowl',
    preferredFinish: 'celadon',
    preferredHex: '#8AB6A5',
    preferredPattern: 'wave',
    rewardCoins: 420,
    rewardGems: 22,
    rewardXp: 150,
  },
  {
    id: 'order-elena-decor',
    clientName: 'Elena Vance',
    clientRole: 'Interior Architect',
    title: 'Sculptural Gold-Trimmed Vase',
    requestText:
      'Our penthouse foyer needs a tall statement vase with high-gloss cobalt or porcelain finish and 24k gold rim detailing.',
    category: 'Vase',
    preferredFinish: 'gloss',
    preferredHex: '#1D4E89',
    preferredPattern: 'arch',
    rewardCoins: 510,
    rewardGems: 28,
    rewardXp: 190,
  },
];

export const DAILY_CHALLENGE_TODAY: DailyChallengeDef = {
  id: 'daily-indigo-moon',
  dateKey: new Date().toISOString().slice(0, 10),
  title: 'Indigo Horizon Vase',
  prompt:
    'Shape a tall Vase on the wheel, fire it, and decorate with Gloss finish and Celestial or Wave patterns.',
  category: 'Vase',
  requiredFinish: 'gloss',
  requiredPattern: 'wave',
  rewardCoins: 450,
  rewardGems: 35,
  rewardXp: 180,
};

export const UNLOCKABLE_COLLECTIONS: CollectionSet[] = [
  {
    id: 'col-kyoto',
    title: 'Kyoto Tea Ceremony',
    description: 'Craft 2 vessels glazed in Crackle Celadon finish.',
    requiredCount: 2,
    rewardCoins: 400,
    rewardGems: 30,
    unlockedRewardId: 'celadon-jade',
    themeFinish: 'celadon',
  },
  {
    id: 'col-minimalist',
    title: 'Nordic Stoneware',
    description: 'Craft 2 vessels in Matte Bisque finish.',
    requiredCount: 2,
    rewardCoins: 350,
    rewardGems: 25,
    unlockedRewardId: 'speckled-river',
    themeFinish: 'matte',
  },
  {
    id: 'col-gilded',
    title: 'Gilded Gallery',
    description: 'Craft 2 vessels finished in Metallic Gold Lustre.',
    requiredCount: 2,
    rewardCoins: 650,
    rewardGems: 45,
    unlockedRewardId: 'kintsugi-band',
    themeFinish: 'gold-lustre',
  },
];

export const STUDIO_ACHIEVEMENTS: AchievementDef[] = [
  {
    id: 'ach-first-pot',
    title: 'First Wheel Spin',
    description: 'Fire and save your first handmade ceramic piece.',
    rewardCoins: 150,
    rewardGems: 15,
    rewardXp: 80,
    target: 1,
  },
  {
    id: 'ach-collector-5',
    title: 'Studio Shelf',
    description: 'Save 5 finished creations to your Collection Gallery.',
    rewardCoins: 350,
    rewardGems: 30,
    rewardXp: 180,
    target: 5,
  },
  {
    id: 'ach-orders-3',
    title: 'Trusted Ceramicist',
    description: 'Complete 3 Customer Orders.',
    rewardCoins: 420,
    rewardGems: 35,
    rewardXp: 210,
    target: 3,
  },
  {
    id: 'ach-career-3',
    title: 'Master Apprentice',
    description: 'Complete 3 Career Mode chapters.',
    rewardCoins: 480,
    rewardGems: 40,
    rewardXp: 250,
    target: 3,
  },
  {
    id: 'ach-custom-stamp',
    title: 'Signature Maker',
    description: 'Stamp a pattern or custom design onto your pottery.',
    rewardCoins: 200,
    rewardGems: 20,
    rewardXp: 100,
    target: 1,
  },
];

export const DAILY_LOGIN_REWARDS = [
  { day: 1, coins: 120, gems: 5 },
  { day: 2, coins: 180, gems: 8 },
  { day: 3, coins: 240, gems: 12 },
  { day: 4, coins: 320, gems: 15 },
  { day: 5, coins: 400, gems: 20 },
  { day: 6, coins: 520, gems: 25 },
  { day: 7, coins: 850, gems: 50 },
];

export const LEVEL_TITLES = [
  'Clay Novice',
  'Studio Apprentice',
  'Wheel Artisan',
  'Glaze Specialist',
  'Atelier Craftsman',
  'Master Ceramicist',
  'Grand Sculptor',
];

export function getLevelInfo(xp: number) {
  const level = Math.floor(Math.sqrt(xp / 100)) + 1;
  const curThreshold = Math.pow(level - 1, 2) * 100;
  const nextThreshold = Math.pow(level, 2) * 100;
  const progress = Math.min(1, Math.max(0, (xp - curThreshold) / Math.max(1, nextThreshold - curThreshold)));
  const title = LEVEL_TITLES[Math.min(LEVEL_TITLES.length - 1, level - 1)];
  return { level, title, progress, nextThreshold };
}

export function createVesselFromPreset(
  presetId: string,
  overrides: Partial<VesselDesign> = {},
): VesselDesign {
  const preset = VESSEL_FORM_PRESETS.find((p) => p.id === presetId) ?? VESSEL_FORM_PRESETS[0];
  const now = Date.now();
  return {
    id: `pot-${now}-${Math.random().toString(36).slice(2, 7)}`,
    name: preset.name,
    category: preset.category,
    radii: [...preset.radii],
    grooves: new Array(PROFILE_RING_COUNT).fill(0),
    height: preset.height,
    wallThickness: preset.wallThickness,
    moisture: 0.45,
    clayId: 'buff-stoneware',
    finish: 'satin',
    handles: preset.handles,
    goldDecor: [],
    paintStrokes: [],
    stamps: [],
    fired: false,
    craftScore: 76,
    createdAt: now,
    updatedAt: now,
    ...overrides,
  };
}

export const SEEDED_COMPETITIONS: CompetitionEvent[] = [
  {
    id: 'comp-autumn-atelier',
    title: 'Autumn Atelier Exhibition',
    theme: 'Minimalist Silhouettes & Warm Stoneware',
    endsInDays: 5,
    prizeCoins: 1200,
    prizeGems: 80,
    entries: [
      {
        id: 'ce-1',
        authorName: 'Sora Sato',
        title: 'Mist Celadon Amphora',
        score: 95,
        votes: 134,
        votedByUser: false,
        design: createVesselFromPreset('amphora-jug', {
          id: 'cd-1',
          name: 'Mist Celadon Amphora',
          clayId: 'celadon-jade',
          finish: 'celadon',
          handles: 'amphora',
          goldDecor: ['gold-rim'],
          fired: true,
          craftScore: 95,
          paintStrokes: [
            { id: 'ps1', tool: 'band', u: 0.5, v: 0.54, color: '#6FA390', radius: 0.2, opacity: 0.9 },
          ],
          stamps: [
            { id: 'st1', patternId: 'wave', u: 0.5, v: 0.55, color: '#F4EFE6', scale: 1, isBand: true },
          ],
        }),
      },
      {
        id: 'ce-2',
        authorName: 'Lucas Lindqvist',
        title: 'Kintsugi Basalt Urn',
        score: 93,
        votes: 118,
        votedByUser: false,
        design: createVesselFromPreset('studio-vase', {
          id: 'cd-2',
          name: 'Kintsugi Basalt Urn',
          clayId: 'charcoal-basalt',
          finish: 'gold-lustre',
          goldDecor: ['gold-rim', 'kintsugi-band'],
          fired: true,
          craftScore: 93,
          paintStrokes: [
            { id: 'ps2', tool: 'band', u: 0.5, v: 0.45, color: '#D4AF37', radius: 0.08, opacity: 0.95 },
          ],
          stamps: [
            { id: 'st2', patternId: 'moon', u: 0.5, v: 0.65, color: '#E8C55A', scale: 1, isBand: true },
          ],
        }),
      },
    ],
  },
];

export interface AuctionBidStep {
  bidder: string;
  amount: number;
  note: string;
}

export interface AuctionValuation {
  tier: 'Museum Masterpiece' | 'Exhibition Grade' | 'Fine Artisan' | 'Studio Piece' | 'Flawed / Unfinished';
  startingBid: number;
  peakBid: number;
  isPoor: boolean;
  breakdown: {
    formAndCarving: number;
    paintAndPatterns: number;
    glazeAndGold: number;
  };
  steps: AuctionBidStep[];
}

function analyzePotQuality(design: VesselDesign) {
  const minR = Math.min(...design.radii);
  const maxR = Math.max(...design.radii);
  const spread = maxR - minR;

  let totalJump = 0;
  let maxJump = 0;
  for (let i = 1; i < design.radii.length; i++) {
    const d = Math.abs(design.radii[i] - design.radii[i - 1]);
    totalJump += d;
    if (d > maxJump) maxJump = d;
  }
  const avgJump = totalJump / Math.max(1, design.radii.length - 1);
  const isJagged = maxJump > 0.24 || avgJump > 0.085;
  const isCollapsed = maxR < 0.36 || spread < 0.04;

  const carvedRings = design.grooves.filter((g) => g > 0.015).length;
  const activePaintStrokes = design.paintStrokes.filter((s) => s.tool !== 'erase');
  const uniqueColors = new Set(activePaintStrokes.map((s) => s.color.toLowerCase())).size;
  const uniquePatterns = new Set(design.stamps.map((s) => s.patternId)).size;

  const hasDecor =
    activePaintStrokes.length > 0 ||
    design.stamps.length > 0 ||
    carvedRings > 0 ||
    design.goldDecor.length > 0 ||
    design.handles !== 'none';

  // Form & Carving score (0..100)
  let formAndCarving = 35 + Math.min(35, Math.round(spread * 95)) + Math.min(24, carvedRings * 7);
  if (design.height >= 1.0 && design.height <= 2.5) formAndCarving += 6;
  if (isJagged) formAndCarving -= 38;
  if (isCollapsed) formAndCarving -= 30;
  formAndCarving = Math.max(8, Math.min(100, Math.round(formAndCarving)));

  // Color & Pattern richness score (0..100)
  const paintAndPatterns = Math.max(
    5,
    Math.min(
      100,
      Math.round(
        activePaintStrokes.length * 9 +
          uniqueColors * 14 +
          design.stamps.length * 14 +
          uniquePatterns * 8,
      ),
    ),
  );

  // Glaze, Firing, Handles & Gold score (0..100)
  const finishScore =
    design.finish === 'gold-lustre'
      ? 30
      : design.finish === 'celadon' || design.finish === 'gloss'
      ? 22
      : design.finish === 'satin'
      ? 14
      : 8;
  const glazeAndGold = Math.max(
    6,
    Math.min(
      100,
      (design.fired ? 34 : 6) +
        finishScore +
        (design.handles !== 'none' ? 14 : 0) +
        design.goldDecor.length * 11,
    ),
  );

  const isPoor = !design.fired || !hasDecor || isJagged || isCollapsed;

  return {
    formAndCarving,
    paintAndPatterns,
    glazeAndGold,
    isPoor,
    isJagged,
    isCollapsed,
    hasDecor,
  };
}

export function getSuggestedSellPrice(design: VesselDesign): number {
  const q = analyzePotQuality(design);
  const overallNorm =
    (q.formAndCarving * 0.28 + q.paintAndPatterns * 0.42 + q.glazeAndGold * 0.3) / 100;

  if (q.isPoor) {
    // Plain, unfired, or poorly shaped vessels never exceed 60 Coins
    const poorPrice = 12 + Math.round(overallNorm * 44);
    return Math.max(3, Math.min(60, poorPrice));
  }

  const richPrice = 75 + Math.round(Math.pow(overallNorm, 1.3) * 985);
  return Math.max(65, Math.min(1120, Math.round(richPrice / 5) * 5));
}

const AUCTION_COLLECTORS = [
  'Khaemwaset · Memphis Gallery',
  'Neferet · Luxor Collector',
  'Sora Sato · Tokyo Museum',
  'Claire Moreau · Paris Salon',
  'Tariq Al-Nour · Cairo Bazaar',
  'Elena Vance · Royal Patron',
];

export function evaluateAuctionValuation(design: VesselDesign): AuctionValuation {
  const q = analyzePotQuality(design);
  const overallQuality =
    q.formAndCarving * 0.28 + q.paintAndPatterns * 0.42 + q.glazeAndGold * 0.3;
  const qualityNorm = Math.max(0, Math.min(1, overallQuality / 100));

  // Auction ALWAYS starts at 3 Coins
  const startingBid = 3;

  let peakBid: number;
  if (q.isPoor) {
    // Unfired, undecorated, or damaged/messy vessels NEVER exceed 60 Coins
    const rawPoorPeak = 14 + Math.round(qualityNorm * 46);
    peakBid = Math.max(8, Math.min(60, rawPoorPeak));
  } else {
    // Pretty, colorful, well-shaped pieces scale cleanly up to 1,200 Coins
    peakBid = Math.min(1200, Math.max(65, Math.round(68 + Math.pow(qualityNorm, 1.32) * 1132)));
  }

  const tier: AuctionValuation['tier'] = q.isPoor
    ? 'Flawed / Unfinished'
    : overallQuality >= 84
    ? 'Museum Masterpiece'
    : overallQuality >= 68
    ? 'Exhibition Grade'
    : overallQuality >= 48
    ? 'Fine Artisan'
    : 'Studio Piece';

  const roundCount = q.isPoor ? 4 : overallQuality >= 78 ? 6 : 5;
  const notes = q.isPoor
    ? [
        'Opening floor bid placed',
        design.fired ? 'Needs more color & pattern detail' : 'Unfired raw clay limits value',
        'Simple finish — modest collector interest',
        'Final hammer offer (max 60 C for plain work)',
      ]
    : [
        'Opening collector bid placed',
        'Graceful proportions & crisp silhouette',
        'Vibrant brushwork & glaze harmony',
        'Collectors competing for pattern mastery!',
        'High demand in Cairo & Luxor salons!',
        'Final royal collector showdown!',
      ];

  const steps: AuctionBidStep[] = [];
  for (let i = 0; i < roundCount; i++) {
    const t = (i + 1) / roundCount;
    const eased = Math.pow(t, 0.92);
    let amount = Math.round(startingBid + (peakBid - startingBid) * eased);
    if (i > 0 && amount <= steps[i - 1].amount && steps[i - 1].amount < peakBid) {
      amount = steps[i - 1].amount + 1;
    }
    if (i === roundCount - 1) amount = peakBid;
    amount = Math.min(peakBid, Math.max(startingBid, amount));

    steps.push({
      bidder: AUCTION_COLLECTORS[(i * 2 + design.name.length) % AUCTION_COLLECTORS.length],
      amount,
      note: notes[i] ?? 'New collector bid!',
    });
  }

  return {
    tier,
    startingBid,
    peakBid,
    isPoor: q.isPoor,
    breakdown: {
      formAndCarving: q.formAndCarving,
      paintAndPatterns: q.paintAndPatterns,
      glazeAndGold: q.glazeAndGold,
    },
    steps,
  };
}

export const SEEDED_MARKET_LISTINGS: MarketListing[] = [
  {
    id: 'mkt-1',
    sellerName: 'Hana Watanabe',
    title: 'Nordic Speckled Tea Pitcher',
    priceCoins: 340,
    likes: 42,
    likedByUser: false,
    rating: 4.9,
    listedAt: Date.now() - 3600 * 1000 * 6,
    design: createVesselFromPreset('artisan-cup', {
      id: 'mkt-d-1',
      name: 'Nordic Speckled Tea Pitcher',
      clayId: 'speckled-river',
      finish: 'satin',
      handles: 'jug',
      fired: true,
      craftScore: 91,
      paintStrokes: [
        { id: 'ms1', tool: 'band', u: 0.5, v: 0.7, color: '#EAE0D2', radius: 0.14, opacity: 0.85 },
      ],
      stamps: [
        { id: 'mst1', patternId: 'leaf', u: 0.5, v: 0.52, color: '#548C78', scale: 0.95, isBand: true },
      ],
    }),
  },
  {
    id: 'mkt-2',
    sellerName: 'Mateo Alvarez',
    title: 'Midnight Cobalt Amphora',
    priceCoins: 460,
    likes: 67,
    likedByUser: false,
    rating: 4.8,
    listedAt: Date.now() - 3600 * 1000 * 12,
    design: createVesselFromPreset('amphora-jug', {
      id: 'mkt-d-2',
      name: 'Midnight Cobalt Amphora',
      clayId: 'white-porcelain',
      finish: 'gloss',
      handles: 'amphora',
      goldDecor: ['gold-rim'],
      fired: true,
      craftScore: 94,
      paintStrokes: [
        { id: 'ms2', tool: 'gradient', u: 0.5, v: 0.45, color: '#1D4E89', radius: 0.25, opacity: 0.92 },
      ],
      stamps: [
        { id: 'mst2', patternId: 'arch', u: 0.5, v: 0.58, color: '#D4AF37', scale: 1, isBand: true },
      ],
    }),
  },
  {
    id: 'mkt-3',
    sellerName: 'Clara Jensen',
    title: 'Terracotta Olive Serving Bowl',
    priceCoins: 290,
    likes: 31,
    likedByUser: false,
    rating: 4.7,
    listedAt: Date.now() - 3600 * 1000 * 18,
    design: createVesselFromPreset('kyoto-bowl', {
      id: 'mkt-d-3',
      name: 'Terracotta Olive Serving Bowl',
      clayId: 'terracotta',
      finish: 'matte',
      fired: true,
      craftScore: 86,
      paintStrokes: [
        { id: 'ms3', tool: 'band', u: 0.5, v: 0.78, color: '#606C38', radius: 0.12, opacity: 0.9 },
      ],
      stamps: [
        { id: 'mst3', patternId: 'diamond', u: 0.5, v: 0.56, color: '#F4EFE6', scale: 0.9, isBand: true },
      ],
    }),
  },
  {
    id: 'mkt-4',
    sellerName: 'Sora Sato',
    title: 'Gilded Basalt Exhibition Vase',
    priceCoins: 590,
    likes: 89,
    likedByUser: false,
    rating: 5.0,
    listedAt: Date.now() - 3600 * 1000 * 24,
    design: createVesselFromPreset('studio-vase', {
      id: 'mkt-d-4',
      name: 'Gilded Basalt Exhibition Vase',
      clayId: 'charcoal-basalt',
      finish: 'gold-lustre',
      goldDecor: ['gold-rim', 'kintsugi-band'],
      fired: true,
      craftScore: 97,
      paintStrokes: [
        { id: 'ms4', tool: 'band', u: 0.5, v: 0.6, color: '#D4AF37', radius: 0.08, opacity: 0.95 },
      ],
      stamps: [
        { id: 'mst4', patternId: 'star', u: 0.5, v: 0.72, color: '#F3D97D', scale: 0.95, isBand: true },
      ],
    }),
  },
];
