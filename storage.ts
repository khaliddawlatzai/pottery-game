import { useEffect, useState } from 'react';
import {
  INITIAL_CUSTOMER_ORDERS,
  SEEDED_COMPETITIONS,
  SEEDED_MARKET_LISTINGS,
  createVesselFromPreset,
} from '../data/studioCatalog';
import {
  CompetitionEvent,
  CustomerOrder,
  MarketListing,
  PlayerProgress,
} from '../types/pottery';

const KEYS = {
  progress: 'pm3d_player_progress_v1',
  orders: 'pm3d_customer_orders_v1',
  competitions: 'pm3d_competitions_v1',
  market: 'pm3d_market_listings_v1',
};

export function createDefaultStampGrid(): number[][] {
  return [
    [0, 0, 1, 1, 1, 1, 0, 0],
    [0, 1, 0, 0, 0, 0, 1, 0],
    [1, 0, 1, 0, 0, 1, 0, 1],
    [1, 0, 0, 0, 0, 0, 0, 1],
    [1, 0, 1, 0, 0, 1, 0, 1],
    [0, 1, 0, 1, 1, 0, 1, 0],
    [0, 0, 1, 0, 0, 1, 0, 0],
    [0, 0, 0, 1, 1, 0, 0, 0],
  ];
}

export function getDefaultProgress(): PlayerProgress {
  const sample1 = createVesselFromPreset('kyoto-bowl', {
    id: 'starter-bowl',
    name: 'Morning Celadon Chawan',
    clayId: 'buff-stoneware',
    finish: 'celadon',
    fired: true,
    craftScore: 88,
    paintStrokes: [
      { id: 'ps1', tool: 'band', u: 0.5, v: 0.62, color: '#6FA390', radius: 0.18, opacity: 0.9 },
    ],
    stamps: [
      { id: 'st1', patternId: 'wave', u: 0.5, v: 0.62, color: '#F4EFE6', scale: 0.9, isBand: true },
    ],
  });

  return {
    name: 'Studio Artisan',
    title: 'Clay Novice',
    coins: 650,
    gems: 45,
    xp: 120,
    level: 2,
    dailyStreak: 0,
    lastDailyLoginDate: null,
    completedDailyChallengeDate: null,
    adsRemoved: false,
    ordersCompleted: 0,
    careerStars: {},
    unlockedIds: [
      'terracotta',
      'buff-stoneware',
      'wave',
      'leaf',
      'blossom',
      'diamond',
      'arch',
      'custom',
      'none',
      'jug',
      'gold-rim',
    ],
    claimedAchievementIds: [],
    claimedCollectionIds: [],
    achievementProgress: {
      'ach-first-pot': 1,
      'ach-collector-5': 1,
    },
    customStampGrid: createDefaultStampGrid(),
    gallery: [sample1],
    settings: {
      masterVolume: 0.8,
      musicEnabled: true,
      musicVolume: 0.45,
      sfxEnabled: true,
      wheelSoundEnabled: true,
      hapticsEnabled: true,
      graphicsQuality: 'high',
      optionalInterstitials: true,
    },
  };
}

export function loadProgress(): PlayerProgress {
  try {
    const raw = localStorage.getItem(KEYS.progress);
    if (!raw) return getDefaultProgress();
    const parsed = JSON.parse(raw) as Partial<PlayerProgress>;
    const def = getDefaultProgress();
    return {
      ...def,
      ...parsed,
      settings: { ...def.settings, ...(parsed.settings ?? {}) },
      unlockedIds: parsed.unlockedIds ?? def.unlockedIds,
      gallery: parsed.gallery ?? def.gallery,
      customStampGrid: parsed.customStampGrid ?? def.customStampGrid,
      careerStars: parsed.careerStars ?? def.careerStars,
      achievementProgress: parsed.achievementProgress ?? def.achievementProgress,
      claimedAchievementIds: parsed.claimedAchievementIds ?? def.claimedAchievementIds,
      claimedCollectionIds: parsed.claimedCollectionIds ?? def.claimedCollectionIds,
    };
  } catch {
    return getDefaultProgress();
  }
}

export function saveProgress(p: PlayerProgress) {
  try {
    localStorage.setItem(KEYS.progress, JSON.stringify(p));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadOrders(): CustomerOrder[] {
  try {
    const raw = localStorage.getItem(KEYS.orders);
    if (!raw) return INITIAL_CUSTOMER_ORDERS;
    return JSON.parse(raw) as CustomerOrder[];
  } catch {
    return INITIAL_CUSTOMER_ORDERS;
  }
}

export function saveOrders(orders: CustomerOrder[]) {
  try {
    localStorage.setItem(KEYS.orders, JSON.stringify(orders));
  } catch {
    // Ignore
  }
}

export function loadCompetitions(): CompetitionEvent[] {
  try {
    const raw = localStorage.getItem(KEYS.competitions);
    if (!raw) return SEEDED_COMPETITIONS;
    return JSON.parse(raw) as CompetitionEvent[];
  } catch {
    return SEEDED_COMPETITIONS;
  }
}

export function saveCompetitions(c: CompetitionEvent[]) {
  try {
    localStorage.setItem(KEYS.competitions, JSON.stringify(c));
  } catch {
    // Ignore
  }
}

export function loadMarketListings(): MarketListing[] {
  try {
    const raw = localStorage.getItem(KEYS.market);
    if (!raw) return SEEDED_MARKET_LISTINGS;
    return JSON.parse(raw) as MarketListing[];
  } catch {
    return SEEDED_MARKET_LISTINGS;
  }
}

export function saveMarketListings(listings: MarketListing[]) {
  try {
    localStorage.setItem(KEYS.market, JSON.stringify(listings));
  } catch {
    // Ignore
  }
}

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

export function usePWAInstall() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isInstalled, setIsInstalled] = useState(false);

  useEffect(() => {
    const standalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as unknown as { standalone?: boolean }).standalone === true;
    setIsInstalled(standalone);

    const onPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };
    const onInstalled = () => {
      setIsInstalled(true);
      setDeferredPrompt(null);
    };

    window.addEventListener('beforeinstallprompt', onPrompt);
    window.addEventListener('appinstalled', onInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', onPrompt);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, []);

  const install = async () => {
    if (!deferredPrompt) return false;
    await deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === 'accepted') {
      setIsInstalled(true);
      setDeferredPrompt(null);
      return true;
    }
    return false;
  };

  return { isInstallable: !!deferredPrompt, isInstalled, install };
}
