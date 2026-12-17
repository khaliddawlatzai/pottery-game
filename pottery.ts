export type AppScreen =
  | 'splash'
  | 'workshop'
  | 'painting'
  | 'patterns'
  | 'gallery'
  | 'market'
  | 'settings';

export type GameMode = 'free' | 'career' | 'order' | 'daily' | 'competition';

export type SculptTool = 'shape' | 'pinch' | 'smooth' | 'water' | 'carve' | 'inspect';

export type BrushTool = 'band' | 'freehand' | 'liner' | 'spatter' | 'gradient' | 'erase';

export type VesselCategory = 'Vase' | 'Bowl' | 'Cup' | 'Plate' | 'Sculpture' | 'Teapot';

export type HandleStyle = 'none' | 'jug' | 'amphora' | 'loop' | 'ring';

export type GlazeFinish = 'matte' | 'satin' | 'gloss' | 'celadon' | 'gold-lustre';

export type GoldDecorType = 'gold-rim' | 'gold-foot' | 'gem-seal' | 'kintsugi-band';

export type PatternId =
  | 'wave'
  | 'leaf'
  | 'blossom'
  | 'diamond'
  | 'arch'
  | 'stripes'
  | 'swirl'
  | 'checker'
  | 'scallop'
  | 'moon'
  | 'sunburst'
  | 'star'
  | 'deco'
  | 'herringbone'
  | 'spiral'
  | 'lotus'
  | 'custom';

export interface PaintStroke {
  id: string;
  tool: BrushTool;
  u: number;
  v: number;
  color: string;
  radius: number;
  opacity: number;
}

export interface PatternStamp {
  id: string;
  patternId: PatternId;
  u: number;
  v: number;
  color: string;
  scale: number;
  isBand: boolean;
  customGrid?: number[][]; // 8x8 pixel stamp for custom designs
}

export interface VesselDesign {
  id: string;
  name: string;
  category: VesselCategory;
  radii: number[]; // 32 profile rings
  grooves: number[]; // 32 carve depths
  height: number; // 0.65 .. 3.1
  wallThickness: number; // 0.04 .. 0.24
  moisture: number; // 0 .. 1 water & wet clay sheen
  clayId: string;
  finish: GlazeFinish;
  handles: HandleStyle;
  goldDecor: GoldDecorType[];
  paintStrokes: PaintStroke[];
  stamps: PatternStamp[];
  fired: boolean;
  craftScore: number;
  collectionTag?: string;
  thumbnailDataUrl?: string;
  createdAt: number;
  updatedAt: number;
}

export interface ClayDef {
  id: string;
  name: string;
  wetHex: string;
  firedHex: string;
  roughness: number;
  metalness: number;
  speckled?: boolean;
  costCoins: number;
  costGems: number;
  description: string;
}

export interface SwatchGroup {
  group: string;
  colors: string[];
}

export interface CareerStage {
  id: string;
  stageNumber: number;
  title: string;
  subtitle: string;
  category: VesselCategory;
  targetRadii: number[];
  targetHeight: number;
  requiredFinish?: GlazeFinish;
  requiredColorHint: string;
  rewardCoins: number;
  rewardGems: number;
  rewardXp: number;
}

export interface CustomerOrder {
  id: string;
  clientName: string;
  clientRole: string;
  avatarUrl?: string;
  title: string;
  requestText: string;
  category: VesselCategory;
  preferredFinish: GlazeFinish;
  preferredHex: string;
  preferredPattern?: PatternId;
  rewardCoins: number;
  rewardGems: number;
  rewardXp: number;
  completed?: boolean;
}

export interface DailyChallengeDef {
  id: string;
  dateKey: string;
  title: string;
  prompt: string;
  category: VesselCategory;
  requiredFinish: GlazeFinish;
  requiredPattern: PatternId;
  rewardCoins: number;
  rewardGems: number;
  rewardXp: number;
}

export interface CompetitionEntry {
  id: string;
  authorName: string;
  title: string;
  design: VesselDesign;
  votes: number;
  score: number;
  votedByUser: boolean;
  isUser?: boolean;
}

export interface CompetitionEvent {
  id: string;
  title: string;
  theme: string;
  endsInDays: number;
  prizeCoins: number;
  prizeGems: number;
  entries: CompetitionEntry[];
}

export interface CollectionSet {
  id: string;
  title: string;
  description: string;
  requiredCount: number;
  rewardCoins: number;
  rewardGems: number;
  unlockedRewardId: string;
  themeFinish: GlazeFinish;
}

export interface AchievementDef {
  id: string;
  title: string;
  description: string;
  rewardCoins: number;
  rewardGems: number;
  rewardXp: number;
  target: number;
}

export interface SoundSettings {
  masterVolume: number; // 0..1
  musicEnabled: boolean;
  musicVolume: number; // 0..1
  sfxEnabled: boolean;
  wheelSoundEnabled: boolean;
  hapticsEnabled: boolean;
  graphicsQuality: 'high' | 'balanced';
  optionalInterstitials: boolean;
}

export interface PlayerProgress {
  name: string;
  title: string;
  coins: number;
  gems: number;
  xp: number;
  level: number;
  dailyStreak: number;
  lastDailyLoginDate: string | null;
  completedDailyChallengeDate: string | null;
  adsRemoved: boolean;
  ordersCompleted: number;
  careerStars: Record<string, number>; // stageId -> 1..3 stars
  unlockedIds: string[];
  claimedAchievementIds: string[];
  claimedCollectionIds: string[];
  achievementProgress: Record<string, number>;
  customStampGrid: number[][];
  gallery: VesselDesign[];
  settings: SoundSettings;
}

export interface MarketListing {
  id: string;
  sellerName: string;
  title: string;
  design: VesselDesign;
  priceCoins: number;
  likes: number;
  likedByUser: boolean;
  rating: number;
  isUserListing?: boolean;
  sold?: boolean;
  listedAt: number;
}
