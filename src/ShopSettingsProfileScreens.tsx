import React, { useEffect, useState } from 'react';
import {
  Award,
  Check,
  Coins,
  Download,
  Gem,
  Gift,
  Lock,
  Music,
  RotateCcw,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Star,
  Video,
  Volume2,
  X,
} from 'lucide-react';
import {
  CAREER_STAGES,
  DAILY_LOGIN_REWARDS,
  GOLD_DECOR_CATALOG,
  HANDLE_CATALOG,
  PATTERN_CATALOG,
  STUDIO_ACHIEVEMENTS,
  STUDIO_CLAYS,
  getLevelInfo,
} from '../data/studioCatalog';
import { PlayerProgress, SoundSettings } from '../types/pottery';
import { ADMOB_CONFIG, isNativeCapacitorBridge } from '../utils/adManager';
import { usePWAInstall } from '../utils/storage';

interface ShopScreenProps {
  player: PlayerProgress;
  onUnlock: (id: string, coins: number, gems: number, label: string) => boolean;
  onBuyRemoveAds: () => void;
  onWatchRewardedAd: () => void;
  onClaimBundle: (coins: number, gems: number, label: string) => void;
}

export const ShopScreen: React.FC<ShopScreenProps> = ({
  player,
  onUnlock,
  onBuyRemoveAds,
  onWatchRewardedAd,
  onClaimBundle,
}) => {
  const [catTab, setCatTab] = useState<'featured' | 'clays' | 'patterns' | 'decor'>('featured');

  const unlockableClays = STUDIO_CLAYS.filter((c) => c.costCoins > 0 || c.costGems > 0);
  const unlockablePatterns = PATTERN_CATALOG.filter((p) => p.costCoins > 0 || p.costGems > 0);
  const unlockableHandles = HANDLE_CATALOG.filter((h) => h.costCoins > 0 || h.costGems > 0);
  const unlockableGold = GOLD_DECOR_CATALOG.filter((g) => g.costCoins > 0 || g.costGems > 0);

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 pb-28 md:pb-12 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-white/10 pb-5">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#F4EFE6]">
            Atelier Shop
          </h1>
          <p className="text-sm text-[#A9A295] mt-1">
            Unlock premium mineral clays, celestial stamps, sculpted handles, and ad-free studio access.
          </p>
        </div>

        <div className="flex items-center gap-4 font-mono-num text-sm">
          <span className="inline-flex items-center gap-1.5 text-[#D99B43] font-semibold">
            <Coins className="w-4 h-4" />
            {player.coins.toLocaleString()}
          </span>
          <span className="inline-flex items-center gap-1.5 text-[#3AB2A4] font-semibold">
            <Gem className="w-4 h-4" />
            {player.gems.toLocaleString()}
          </span>
        </div>
      </div>

      <div className="flex items-center gap-1 p-1 rounded-xl bg-[#191E28] border border-white/10 w-fit overflow-x-auto max-w-full">
        {[
          { id: 'featured', label: 'Featured & Bundles' },
          { id: 'clays', label: 'Mineral Clays' },
          { id: 'patterns', label: 'Stamps & Patterns' },
          { id: 'decor', label: 'Handles & Gold' },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setCatTab(t.id as typeof catTab)}
            className={`px-3.5 py-2 rounded-lg text-xs font-semibold whitespace-nowrap min-h-[38px] ${
              catTab === t.id ? 'bg-[#D99B43] text-[#12161D]' : 'text-[#B6AEA0] hover:text-white'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {catTab === 'featured' && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {/* Remove Ads Pass */}
          <div className="rounded-2xl border border-[#D99B43]/40 bg-[#191E28] p-6 flex flex-col justify-between gap-4">
            <div className="space-y-2">
              <ShieldCheck className="w-6 h-6 text-[#D99B43]" />
              <h2 className="font-display text-xl font-semibold text-[#F4EFE6]">
                Remove Ads Pass
              </h2>
              <p className="text-xs text-[#A9A295] leading-relaxed">
                Disable all optional interstitial breaks between completed stages and enjoy uninterrupted crafting plus +250 bonus Coins.
              </p>
            </div>

            {player.adsRemoved ? (
              <div className="inline-flex items-center justify-center gap-1.5 py-3 rounded-xl bg-[#3AB2A4]/15 text-xs font-semibold text-[#5EEAD4] min-h-[44px]">
                <Check className="w-4 h-4" />
                <span>Ad-Free Active</span>
              </div>
            ) : (
              <button
                type="button"
                onClick={onBuyRemoveAds}
                className="w-full py-3 rounded-xl bg-[#D99B43] hover:bg-[#E7AA52] text-xs font-semibold text-[#12161D] min-h-[44px]"
              >
                Unlock Ad-Free (80 Gems)
              </button>
            )}
          </div>

          {/* Rewarded Video Ad */}
          <div className="rounded-2xl border border-[#3AB2A4]/40 bg-[#191E28] p-6 flex flex-col justify-between gap-4">
            <div className="space-y-2">
              <Video className="w-6 h-6 text-[#3AB2A4]" />
              <h2 className="font-display text-xl font-semibold text-[#F4EFE6]">
                Sponsored Gem Chest
              </h2>
              <p className="text-xs text-[#A9A295] leading-relaxed">
                Watch a short sponsored showcase clip to receive +50 Gems immediately for unlocking rare clays and gold accents.
              </p>
            </div>
            <button
              type="button"
              onClick={onWatchRewardedAd}
              className="w-full py-3 rounded-xl bg-[#3AB2A4] hover:bg-[#49C5B6] text-xs font-semibold text-[#0B1E1D] min-h-[44px]"
            >
              Watch Ad (+50 Gems)
            </button>
          </div>

          {/* Starter Supply Grant */}
          <div className="rounded-2xl border border-white/10 bg-[#191E28] p-6 flex flex-col justify-between gap-4">
            <div className="space-y-2">
              <Sparkles className="w-6 h-6 text-[#D99B43]" />
              <h2 className="font-display text-xl font-semibold text-[#F4EFE6]">
                Studio Patron Pack
              </h2>
              <p className="text-xs text-[#A9A295] leading-relaxed">
                Exchange 20 Gems for 600 Studio Coins to stock up on specialty clays, stoneware stamps, and handles.
              </p>
            </div>
            <button
              type="button"
              disabled={player.gems < 20}
              onClick={() => onClaimBundle(600, -20, 'Studio Patron Pack')}
              className="w-full py-3 rounded-xl bg-white/10 hover:bg-white/15 disabled:opacity-45 text-xs font-semibold text-[#F4EFE6] min-h-[44px]"
            >
              Exchange 20 Gems → +600 Coins
            </button>
          </div>
        </div>
      )}

      {catTab === 'clays' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {unlockableClays.map((clay) => {
            const owned = player.unlockedIds.includes(clay.id);
            return (
              <div
                key={clay.id}
                className="rounded-2xl border border-white/10 bg-[#191E28] p-5 flex flex-col justify-between gap-4"
              >
                <div className="flex items-start gap-3">
                  <div
                    className="w-11 h-11 rounded-xl border border-white/25 shrink-0"
                    style={{ backgroundColor: clay.firedHex }}
                  />
                  <div>
                    <h3 className="font-display text-base font-semibold text-[#F4EFE6]">
                      {clay.name}
                    </h3>
                    <p className="text-xs text-[#A9A295] mt-0.5">{clay.description}</p>
                  </div>
                </div>
                {owned ? (
                  <span className="inline-flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-[#3AB2A4]/15 text-xs font-semibold text-[#5EEAD4] min-h-[40px]">
                    <Check className="w-4 h-4" />
                    Unlocked
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => onUnlock(clay.id, clay.costCoins, clay.costGems, clay.name)}
                    className="w-full py-2.5 rounded-xl bg-[#D99B43] hover:bg-[#E7AA52] text-xs font-semibold text-[#12161D] min-h-[40px]"
                  >
                    Unlock · {clay.costGems > 0 ? `${clay.costGems} Gems` : `${clay.costCoins} Coins`}
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}

      {catTab === 'patterns' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {unlockablePatterns.map((pat) => {
            const owned = player.unlockedIds.includes(pat.id);
            return (
              <div
                key={pat.id}
                className="rounded-2xl border border-white/10 bg-[#191E28] p-5 flex items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-xl bg-[#12161D] border border-white/10 flex items-center justify-center text-xl text-[#D99B43]">
                    {pat.symbol}
                  </div>
                  <div>
                    <h3 className="font-display text-base font-semibold text-[#F4EFE6]">
                      {pat.name}
                    </h3>
                    <p className="text-xs text-[#A9A295]">360° Band & Sticker</p>
                  </div>
                </div>
                {owned ? (
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#5EEAD4]">
                    <Check className="w-4 h-4" />
                    Owned
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => onUnlock(pat.id, pat.costCoins, pat.costGems, pat.name)}
                    className="px-3.5 py-2 rounded-xl bg-[#D99B43] hover:bg-[#E7AA52] text-xs font-semibold text-[#12161D] min-h-[38px] whitespace-nowrap"
                  >
                    {pat.costGems > 0 ? `${pat.costGems} G` : `${pat.costCoins} C`}
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}

      {catTab === 'decor' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {[...unlockableHandles, ...unlockableGold].map((item) => {
            const owned = player.unlockedIds.includes(item.id);
            return (
              <div
                key={item.id}
                className="rounded-2xl border border-white/10 bg-[#191E28] p-5 flex items-center justify-between gap-3"
              >
                <div>
                  <h3 className="font-display text-base font-semibold text-[#F4EFE6]">{item.name}</h3>
                  <p className="text-xs text-[#A9A295]">3D Sculpted Accent</p>
                </div>
                {owned ? (
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#5EEAD4]">
                    <Check className="w-4 h-4" />
                    Owned
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => onUnlock(item.id, item.costCoins, item.costGems, item.name)}
                    className="inline-flex items-center gap-1 px-3.5 py-2 rounded-xl bg-[#D99B43] hover:bg-[#E7AA52] text-xs font-semibold text-[#12161D] min-h-[38px] whitespace-nowrap"
                  >
                    <Lock className="w-3 h-3" />
                    <span>{item.costGems > 0 ? `${item.costGems} Gems` : `${item.costCoins} Coins`}</span>
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

interface SettingsScreenProps {
  player: PlayerProgress;
  onUpdateSettings: (next: Partial<SoundSettings>) => void;
  onResetProgress: () => void;
}

export const SettingsScreen: React.FC<SettingsScreenProps> = ({
  player,
  onUpdateSettings,
  onResetProgress,
}) => {
  const { isInstallable, isInstalled, install } = usePWAInstall();
  const [confirmReset, setConfirmReset] = useState(false);
  const s = player.settings;

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-6 pb-28 md:pb-12 space-y-6">
      <div className="border-b border-white/10 pb-5">
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#F4EFE6]">
          Studio Settings
        </h1>
        <p className="text-sm text-[#A9A295] mt-1">
          Configure ambient music, pottery wheel audio, haptics, graphics quality, and app installation.
        </p>
      </div>

      {/* Sound Controls */}
      <section className="rounded-2xl border border-white/10 bg-[#191E28] p-6 space-y-5">
        <div className="flex items-center gap-2 text-[#D99B43]">
          <Volume2 className="w-5 h-5" />
          <h2 className="font-display text-lg font-semibold text-[#F4EFE6]">Sound & Music</h2>
        </div>

        <label className="flex items-center justify-between gap-4 text-sm text-[#E4DCCE]">
          <span>Master Volume</span>
          <div className="flex items-center gap-3">
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={s.masterVolume}
              onChange={(e) => onUpdateSettings({ masterVolume: parseFloat(e.target.value) })}
              className="w-32 accent-[#D99B43]"
            />
            <span className="font-mono-num text-xs text-[#D99B43] w-9 text-right">
              {Math.round(s.masterVolume * 100)}%
            </span>
          </div>
        </label>

        <label className="flex items-center justify-between gap-4 text-sm text-[#E4DCCE]">
          <span className="inline-flex items-center gap-2">
            <Music className="w-4 h-4 text-[#3AB2A4]" />
            Relaxing Studio Music
          </span>
          <input
            type="checkbox"
            checked={s.musicEnabled}
            onChange={(e) => onUpdateSettings({ musicEnabled: e.target.checked })}
            className="w-5 h-5 accent-[#3AB2A4]"
          />
        </label>

        <label className="flex items-center justify-between gap-4 text-sm text-[#E4DCCE]">
          <span>Music Volume</span>
          <div className="flex items-center gap-3">
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={s.musicVolume}
              onChange={(e) => onUpdateSettings({ musicVolume: parseFloat(e.target.value) })}
              className="w-32 accent-[#3AB2A4]"
            />
            <span className="font-mono-num text-xs text-[#3AB2A4] w-9 text-right">
              {Math.round(s.musicVolume * 100)}%
            </span>
          </div>
        </label>

        <label className="flex items-center justify-between gap-4 text-sm text-[#E4DCCE]">
          <span>Clay Sculpting & Painting SFX</span>
          <input
            type="checkbox"
            checked={s.sfxEnabled}
            onChange={(e) => onUpdateSettings({ sfxEnabled: e.target.checked })}
            className="w-5 h-5 accent-[#3AB2A4]"
          />
        </label>

        <label className="flex items-center justify-between gap-4 text-sm text-[#E4DCCE]">
          <span>Pottery Wheel Motor Hum</span>
          <input
            type="checkbox"
            checked={s.wheelSoundEnabled}
            onChange={(e) => onUpdateSettings({ wheelSoundEnabled: e.target.checked })}
            className="w-5 h-5 accent-[#3AB2A4]"
          />
        </label>
      </section>

      {/* Performance, Haptics & Ads */}
      <section className="rounded-2xl border border-white/10 bg-[#191E28] p-6 space-y-5">
        <div className="flex items-center gap-2 text-[#3AB2A4]">
          <Smartphone className="w-5 h-5" />
          <h2 className="font-display text-lg font-semibold text-[#F4EFE6]">
            Device, Graphics & Preferences
          </h2>
        </div>

        <label className="flex items-center justify-between gap-4 text-sm text-[#E4DCCE]">
          <span>Touch Haptics Vibration</span>
          <input
            type="checkbox"
            checked={s.hapticsEnabled}
            onChange={(e) => onUpdateSettings({ hapticsEnabled: e.target.checked })}
            className="w-5 h-5 accent-[#3AB2A4]"
          />
        </label>

        <div className="flex items-center justify-between gap-4 text-sm text-[#E4DCCE]">
          <span>3D Graphics Quality</span>
          <div className="flex items-center gap-1.5">
            {(['high', 'balanced'] as const).map((q) => (
              <button
                key={q}
                type="button"
                onClick={() => onUpdateSettings({ graphicsQuality: q })}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold capitalize ${
                  s.graphicsQuality === q
                    ? 'bg-[#D99B43] text-[#12161D]'
                    : 'bg-white/10 text-[#C7BFAF]'
                }`}
              >
                {q}
              </button>
            ))}
          </div>
        </div>

        {!player.adsRemoved && (
          <label className="flex items-center justify-between gap-4 text-sm text-[#E4DCCE]">
            <span>Optional Inter-Stage Ad Breaks</span>
            <input
              type="checkbox"
              checked={s.optionalInterstitials}
              onChange={(e) => onUpdateSettings({ optionalInterstitials: e.target.checked })}
              className="w-5 h-5 accent-[#D99B43]"
            />
          </label>
        )}
      </section>

      {/* PWA & Android Play Store Packaging Info */}
      <section className="rounded-2xl border border-white/10 bg-[#191E28] p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-lg font-semibold text-[#F4EFE6]">
              Mobile App & Play Store Export
            </h2>
            <p className="text-xs text-[#A9A295] mt-1">
              Configured with Web App Manifest, Capacitor Android (`com.potterymaster3d.studio`), and AdMob unit IDs ({isNativeCapacitorBridge() ? 'Native Bridge Active' : 'Web/PWA Runtime'}).
            </p>
            <p className="font-mono-num text-[11px] text-[#7E786E] mt-1">
              AdMob App ID: {ADMOB_CONFIG.androidAppId}
            </p>
          </div>
          {isInstallable && !isInstalled && (
            <button
              type="button"
              onClick={() => install()}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#3AB2A4] text-xs font-semibold text-[#0B1E1D] whitespace-nowrap min-h-[42px]"
            >
              <Download className="w-4 h-4" />
              <span>Install App</span>
            </button>
          )}
        </div>

        <div className="pt-4 border-t border-white/10 flex flex-wrap items-center justify-between gap-3">
          <span className="text-xs text-[#A9A295]">Reset saved gallery, coins, and career progress</span>
          {!confirmReset ? (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/5 hover:bg-red-500/20 text-xs font-semibold text-red-300 min-h-[40px]"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset Progress</span>
            </button>
          ) : (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  onResetProgress();
                  setConfirmReset(false);
                }}
                className="px-3.5 py-2 rounded-xl bg-red-500 text-xs font-semibold text-white min-h-[40px]"
              >
                Confirm Reset
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="px-3.5 py-2 rounded-xl bg-white/10 text-xs font-semibold text-[#F4EFE6] min-h-[40px]"
              >
                Cancel
              </button>
            </div>
          )}
        </div>
      </section>
    </div>
  );
};

interface ProfileScreenProps {
  player: PlayerProgress;
  onUpdateName: (name: string) => void;
  onClaimDailyLogin: () => void;
  onClaimAchievement: (achId: string) => void;
}

export const ProfileScreen: React.FC<ProfileScreenProps> = ({
  player,
  onUpdateName,
  onClaimDailyLogin,
  onClaimAchievement,
}) => {
  const [editingName, setEditingName] = useState(player.name);
  const lvl = getLevelInfo(player.xp);
  const todayStr = new Date().toISOString().slice(0, 10);
  const dailyClaimed = player.lastDailyLoginDate === todayStr;
  const totalStars = Object.values(player.careerStars).reduce((a, b) => a + b, 0);

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-6 pb-28 md:pb-12 space-y-6">
      <div className="rounded-2xl border border-white/10 bg-[#191E28] p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-5">
        <div className="space-y-2 flex-1">
          <p className="text-xs font-medium text-[#D99B43]">
            Level {lvl.level} · {lvl.title}
          </p>
          <div className="flex items-center gap-2">
            <input
              type="text"
              maxLength={28}
              value={editingName}
              onChange={(e) => setEditingName(e.target.value)}
              onBlur={() => {
                if (editingName.trim()) onUpdateName(editingName.trim());
              }}
              className="font-display text-2xl font-bold bg-transparent border-b border-white/15 focus:border-[#D99B43] text-[#F4EFE6] outline-none pb-1"
            />
          </div>
          <div className="max-w-sm space-y-1">
            <div className="flex justify-between text-xs text-[#A9A295] font-mono-num">
              <span>{player.xp} XP</span>
              <span>Next Lv: {lvl.nextThreshold} XP</span>
            </div>
            <div className="h-2 rounded-full bg-[#12161D] overflow-hidden">
              <div
                className="h-full bg-[#D99B43]"
                style={{ width: `${Math.round(lvl.progress * 100)}%` }}
              />
            </div>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-4 text-center">
          <div className="rounded-xl bg-[#12161D] p-3 border border-white/10">
            <p className="font-mono-num text-lg font-bold text-[#D99B43]">
              {totalStars}/{CAREER_STAGES.length * 3}
            </p>
            <p className="text-[11px] text-[#A9A295]">Career Stars</p>
          </div>
          <div className="rounded-xl bg-[#12161D] p-3 border border-white/10">
            <p className="font-mono-num text-lg font-bold text-[#3AB2A4]">
              {player.ordersCompleted}
            </p>
            <p className="text-[11px] text-[#A9A295]">Orders Done</p>
          </div>
          <div className="rounded-xl bg-[#12161D] p-3 border border-white/10">
            <p className="font-mono-num text-lg font-bold text-[#F4EFE6]">
              {player.gallery.length}
            </p>
            <p className="text-[11px] text-[#A9A295]">Ceramics</p>
          </div>
        </div>
      </div>

      {/* 7-Day Daily Login Rewards */}
      <section className="rounded-2xl border border-white/10 bg-[#191E28] p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Gift className="w-5 h-5 text-[#D99B43]" />
            <h2 className="font-display text-lg font-semibold text-[#F4EFE6]">
              7-Day Studio Login Rewards
            </h2>
          </div>
          <button
            type="button"
            disabled={dailyClaimed}
            onClick={onClaimDailyLogin}
            className="px-4 py-2 rounded-xl bg-[#3AB2A4] hover:bg-[#49C5B6] disabled:bg-white/10 disabled:text-[#7E786E] text-xs font-semibold text-[#0B1E1D] min-h-[40px]"
          >
            {dailyClaimed ? 'Claimed Today' : `Claim Day ${(player.dailyStreak % 7) + 1}`}
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2.5">
          {DAILY_LOGIN_REWARDS.map((r) => {
            const activeDay = (player.dailyStreak % 7) + 1;
            const past = r.day < activeDay || (r.day === activeDay && dailyClaimed);
            const current = r.day === activeDay && !dailyClaimed;
            return (
              <div
                key={r.day}
                className={`rounded-xl p-3 border text-center space-y-1 ${
                  current
                    ? 'border-[#3AB2A4] bg-[#3AB2A4]/15'
                    : past
                    ? 'border-white/10 bg-white/5 opacity-60'
                    : 'border-white/10 bg-[#12161D]'
                }`}
              >
                <p className="text-[11px] font-semibold text-[#A9A295]">Day {r.day}</p>
                <p className="font-mono-num text-xs text-[#D99B43]">+{r.coins} C</p>
                <p className="font-mono-num text-xs text-[#3AB2A4]">+{r.gems} G</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Achievements */}
      <section className="space-y-3">
        <div className="flex items-center gap-2">
          <Award className="w-5 h-5 text-[#D99B43]" />
          <h2 className="font-display text-lg font-semibold text-[#F4EFE6]">
            Studio Achievements
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {STUDIO_ACHIEVEMENTS.map((ach) => {
            const cur = player.achievementProgress[ach.id] ?? 0;
            const ready = cur >= ach.target;
            const claimed = player.claimedAchievementIds.includes(ach.id);
            return (
              <div
                key={ach.id}
                className="rounded-2xl border border-white/10 bg-[#191E28] p-5 flex items-center justify-between gap-4"
              >
                <div className="space-y-1 flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <Star
                      className={`w-4 h-4 shrink-0 ${
                        ready ? 'text-[#D99B43] fill-[#D99B43]' : 'text-[#4B5563]'
                      }`}
                    />
                    <h3 className="font-display text-base font-semibold text-[#F4EFE6] truncate">
                      {ach.title}
                    </h3>
                  </div>
                  <p className="text-xs text-[#A9A295]">{ach.description}</p>
                  <p className="font-mono-num text-xs text-[#3AB2A4]">
                    {Math.min(cur, ach.target)}/{ach.target} · +{ach.rewardCoins} C · +{ach.rewardGems} G
                  </p>
                </div>

                {claimed ? (
                  <span className="px-3 py-2 rounded-xl bg-[#3AB2A4]/15 text-xs font-semibold text-[#5EEAD4] shrink-0">
                    Claimed
                  </span>
                ) : (
                  <button
                    type="button"
                    disabled={!ready}
                    onClick={() => onClaimAchievement(ach.id)}
                    className="px-4 py-2 rounded-xl bg-[#D99B43] hover:bg-[#E7AA52] disabled:bg-white/10 disabled:text-[#7E786E] text-xs font-semibold text-[#12161D] min-h-[40px] shrink-0"
                  >
                    Claim
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};

interface AdOverlayModalProps {
  mode: 'rewarded' | 'interstitial';
  onClose: () => void;
  onGrantReward: () => void;
}

export const AdOverlayModal: React.FC<AdOverlayModalProps> = ({
  mode,
  onClose,
  onGrantReward,
}) => {
  const [secondsLeft, setSecondsLeft] = useState(mode === 'rewarded' ? 4 : 3);

  useEffect(() => {
    if (secondsLeft <= 0) return;
    const t = window.setTimeout(() => setSecondsLeft((s) => s - 1), 1000);
    return () => window.clearTimeout(t);
  }, [secondsLeft]);

  return (
    <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
      <div className="w-full max-w-md rounded-2xl border border-white/15 bg-[#191E28] p-6 space-y-5 text-center shadow-2xl">
        <div className="flex items-center justify-between text-xs text-[#A9A295]">
          <span>{mode === 'rewarded' ? 'AdMob Rewarded Showcase' : 'Studio Intermission'}</span>
          {secondsLeft === 0 && mode === 'interstitial' && (
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg bg-white/10 text-white"
              aria-label="Close ad"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        <div className="rounded-xl border border-[#D99B43]/30 bg-[#12161D] p-6 space-y-2">
          <Sparkles className="w-8 h-8 text-[#D99B43] mx-auto" />
          <h2 className="font-display text-xl font-bold text-[#F4EFE6]">
            {mode === 'rewarded' ? 'Artisan Mineral Glaze Showcase' : 'Pottery Master 3D Pro Tip'}
          </h2>
          <p className="text-xs text-[#B6AEA0]">
            {mode === 'rewarded'
              ? 'Use two fingers on the wheel to pinch wall thickness smoothly, then fire in the kiln to lock glossy porcelain textures.'
              : 'Remove all inter-stage breaks anytime in the Atelier Shop with the Remove Ads Pass.'}
          </p>
        </div>

        {secondsLeft > 0 ? (
          <div className="py-3 rounded-xl bg-white/5 text-xs font-mono-num text-[#D99B43]">
            {mode === 'rewarded'
              ? `Reward unlocks in ${secondsLeft}s...`
              : `Continue available in ${secondsLeft}s...`}
          </div>
        ) : mode === 'rewarded' ? (
          <button
            type="button"
            onClick={() => {
              onGrantReward();
              onClose();
            }}
            className="w-full py-3 rounded-xl bg-[#3AB2A4] hover:bg-[#49C5B6] text-sm font-semibold text-[#0B1E1D] min-h-[46px]"
          >
            Claim +50 Gems & Continue
          </button>
        ) : (
          <button
            type="button"
            onClick={onClose}
            className="w-full py-3 rounded-xl bg-[#D99B43] hover:bg-[#E7AA52] text-sm font-semibold text-[#12161D] min-h-[46px]"
          >
            Continue to Studio
          </button>
        )}
      </div>
    </div>
  );
};
