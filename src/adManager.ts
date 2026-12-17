// AdMob Integration Adapter for Web/PWA and Capacitor Android Bridge
// Uses Google AdMob Test Unit IDs in config and safe non-intrusive web preview fallback.

export interface AdRewardResult {
  rewarded: boolean;
  gemsEarned: number;
  coinsEarned: number;
}

export const ADMOB_CONFIG = {
  androidAppId: 'ca-app-pub-3940256099942544~3347511713',
  rewardedUnitId: 'ca-app-pub-3940256099942544/5224354917',
  interstitialUnitId: 'ca-app-pub-3940256099942544/1033173712',
};

export function isNativeCapacitorBridge(): boolean {
  if (typeof window === 'undefined') return false;
  return Boolean((window as unknown as { Capacitor?: { isNativePlatform?: () => boolean } }).Capacitor?.isNativePlatform?.());
}
