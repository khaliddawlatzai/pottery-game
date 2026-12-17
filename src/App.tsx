import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Coins,
  Flame,
  Gavel,
  Settings,
  Sparkles,
} from 'lucide-react';
import { GalleryScreen } from './components/GalleryScreen';
import { SplashScreen } from './components/HomeAndPlayScreens';
import { MarketScreen } from './components/MarketScreen';
import { PotteryViewport, PotteryViewportHandle } from './components/PotteryViewport';
import { SettingsScreen } from './components/ShopSettingsProfileScreens';
import { StudioDock } from './components/StudioDock';
import {
  VESSEL_FORM_PRESETS,
  createVesselFromPreset,
  getLevelInfo,
} from './data/studioCatalog';
import {
  AppScreen,
  BrushTool,
  GlazeFinish,
  GoldDecorType,
  MarketListing,
  PaintStroke,
  PatternId,
  PatternStamp,
  PlayerProgress,
  SculptTool,
  SoundSettings,
  VesselDesign,
} from './types/pottery';
import { calculateCraftScore } from './utils/potteryGeometry';
import { soundEngine } from './utils/soundEngine';
import {
  getDefaultProgress,
  loadMarketListings,
  loadProgress,
  saveMarketListings,
  saveProgress,
} from './utils/storage';

export default function App() {
  const [screen, setScreen] = useState<AppScreen>('splash');
  const [player, setPlayer] = useState<PlayerProgress>(() => loadProgress());
  const [marketListings, setMarketListings] = useState<MarketListing[]>(() =>
    loadMarketListings(),
  );
  const [marketInitialTab, setMarketInitialTab] = useState<'sell' | 'browse'>('sell');
  const [marketFocusId, setMarketFocusId] = useState<string | null>(null);
  const [directAuctionVessel, setDirectAuctionVessel] = useState<VesselDesign | null>(null);

  const [design, setDesign] = useState<VesselDesign>(() =>
    createVesselFromPreset('studio-vase', { name: 'Studio Vase' }),
  );

  // Minimal Studio Tool States
  const [sculptTool, setSculptTool] = useState<SculptTool>('shape');
  const [brushTool, setBrushTool] = useState<BrushTool>('band');
  const [wheelSpeed, setWheelSpeed] = useState<number>(1);
  const [brushColor, setBrushColor] = useState<string>('#EC2F96');
  const [activePatternId, setActivePatternId] = useState<PatternId | null>(null);
  const [stampBandMode, setStampBandMode] = useState<boolean>(true);

  // Kiln & Toast State
  const [isFiring, setIsFiring] = useState(false);
  const [firingProgress, setFiringProgress] = useState(0);
  const [toast, setToast] = useState<string | null>(null);

  const viewportRef = useRef<PotteryViewportHandle | null>(null);

  const notify = useCallback((msg: string) => {
    setToast(msg);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 2600);
    return () => window.clearTimeout(t);
  }, [toast]);

  useEffect(() => {
    saveProgress(player);
    soundEngine.applySettings(player.settings);
  }, [player]);

  useEffect(() => {
    saveMarketListings(marketListings);
  }, [marketListings]);

  const studioPhase: 'workshop' | 'painting' | 'patterns' =
    screen === 'patterns' ? 'patterns' : screen === 'painting' ? 'painting' : 'workshop';
  const inStudio =
    screen === 'workshop' || screen === 'painting' || screen === 'patterns';

  const awardResources = useCallback((coins: number, xp: number) => {
    setPlayer((prev) => {
      const nextXp = prev.xp + xp;
      const lvl = getLevelInfo(nextXp);
      return {
        ...prev,
        coins: Math.max(0, prev.coins + coins),
        xp: nextXp,
        level: lvl.level,
        title: lvl.title,
      };
    });
  }, []);

  const handleUpdateClay = useCallback(
    (
      radii: number[],
      grooves: number[],
      height: number,
      wallThickness: number,
      moisture: number,
    ) => {
      setDesign((prev) => {
        const next: VesselDesign = {
          ...prev,
          radii,
          grooves,
          height,
          wallThickness,
          moisture,
          fired: false,
          updatedAt: Date.now(),
        };
        next.craftScore = calculateCraftScore(next);
        return next;
      });
    },
    [],
  );

  const handleAddPaintStroke = useCallback((stroke: PaintStroke) => {
    setDesign((prev) => {
      const next: VesselDesign = {
        ...prev,
        paintStrokes: [...prev.paintStrokes, stroke],
        updatedAt: Date.now(),
      };
      next.craftScore = calculateCraftScore(next);
      return next;
    });
  }, []);

  const handleAddStamp = useCallback((stamp: PatternStamp) => {
    setDesign((prev) => {
      const next: VesselDesign = {
        ...prev,
        stamps: [...prev.stamps, stamp],
        updatedAt: Date.now(),
      };
      next.craftScore = calculateCraftScore(next);
      return next;
    });
  }, []);

  const handleSelectPreset = (presetId: string) => {
    const preset =
      VESSEL_FORM_PRESETS.find((p) => p.id === presetId) ?? VESSEL_FORM_PRESETS[0];
    setDesign((prev) =>
      createVesselFromPreset(presetId, {
        clayId: prev.clayId,
        finish: prev.finish,
        name: preset.name,
      }),
    );
    setActivePatternId(null);
    soundEngine.playStampChime();
  };

  const handleSmoothAll = () => {
    setDesign((prev) => {
      const smoothed = prev.radii.map((r, i, arr) => {
        if (i === 0 || i === arr.length - 1) return r;
        return Number(((arr[i - 1] + r * 2 + arr[i + 1]) * 0.25).toFixed(3));
      });
      return {
        ...prev,
        radii: smoothed,
        grooves: prev.grooves.map((g) => Number((g * 0.65).toFixed(3))),
        moisture: Math.min(1, prev.moisture + 0.08),
        fired: false,
      };
    });
    soundEngine.playWaterSplash();
  };

  const handleFireVessel = () => {
    if (isFiring) return;
    setIsFiring(true);
    setFiringProgress(0);
    soundEngine.playKilnIgnition();

    const start = performance.now();
    const duration = 1550;
    const step = (now: number) => {
      const p = Math.min(1, (now - start) / duration);
      setFiringProgress(p);
      if (p < 1) {
        requestAnimationFrame(step);
      } else {
        const snapshot = viewportRef.current?.captureSnapshot();
        setDesign((prev) => {
          const next: VesselDesign = {
            ...prev,
            fired: true,
            thumbnailDataUrl: snapshot ?? prev.thumbnailDataUrl,
            updatedAt: Date.now(),
          };
          next.craftScore = calculateCraftScore(next);
          return next;
        });
        setIsFiring(false);
        setWheelSpeed(1);
        setActivePatternId(null);
        setScreen('painting');
        soundEngine.playSuccessChord();
        notify('Kiln fired! Paint your colors.');
      }
    };
    requestAnimationFrame(step);
  };

  const handleSaveToGallery = (customDesign?: VesselDesign) => {
    const target = customDesign ?? design;
    const snapshot =
      viewportRef.current?.captureSnapshot() ?? target.thumbnailDataUrl;
    const savedCopy: VesselDesign = {
      ...target,
      thumbnailDataUrl: snapshot,
      craftScore: calculateCraftScore(target),
      updatedAt: Date.now(),
    };
    setDesign(savedCopy);
    setPlayer((prev) => {
      const exists = prev.gallery.some((g) => g.id === savedCopy.id);
      const nextGallery = exists
        ? prev.gallery.map((g) => (g.id === savedCopy.id ? savedCopy : g))
        : [savedCopy, ...prev.gallery];
      return { ...prev, gallery: nextGallery };
    });
    soundEngine.playStampChime();
    notify('Saved to Collection.');
    return savedCopy;
  };

  const handleAuctionCurrent = () => {
    const saved = handleSaveToGallery();
    setMarketInitialTab('sell');
    setMarketFocusId(saved.id);
    setDirectAuctionVessel(saved);
    setScreen('market');
  };

  const handleShareVessel = async (targetDesign?: VesselDesign) => {
    const item = targetDesign ?? design;
    const dataUrl =
      item.thumbnailDataUrl ??
      (inStudio ? viewportRef.current?.captureSnapshot() : undefined);

    if (!dataUrl) {
      notify('Fire your pot first to capture a photo.');
      return;
    }

    try {
      const res = await fetch(dataUrl);
      const blob = await res.blob();
      const file = new File(
        [blob],
        `${item.name.replace(/\s+/g, '-').toLowerCase()}.jpg`,
        { type: 'image/jpeg' },
      );
      if (navigator.share && navigator.canShare?.({ files: [file] })) {
        await navigator.share({
          title: `${item.name} · Pottery Master 3D`,
          files: [file],
        });
        return;
      }
    } catch {
      // Fallback to direct download
    }

    const link = document.createElement('a');
    link.href = dataUrl;
    link.download = `${item.name.replace(/\s+/g, '-').toLowerCase()}.jpg`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    notify('Photo saved.');
  };

  const handleUpdateSettings = (next: Partial<SoundSettings>) => {
    setPlayer((prev) => ({
      ...prev,
      settings: { ...prev.settings, ...next },
    }));
  };

  // Market & Auction Handlers
  const handleQuickSell = (vesselId: string, coins: number) => {
    const target = player.gallery.find((g) => g.id === vesselId);
    if (!target) return;
    setPlayer((prev) => ({
      ...prev,
      gallery: prev.gallery.filter((g) => g.id !== vesselId),
    }));
    awardResources(coins, 30);
    soundEngine.playSuccessChord();
    notify(`Sold "${target.name}" for +${coins} Coins!`);
  };

  const handleListOnMarket = (vessel: VesselDesign, priceCoins: number) => {
    setPlayer((prev) => ({
      ...prev,
      gallery: prev.gallery.filter((g) => g.id !== vessel.id),
    }));
    const newListing: MarketListing = {
      id: `mkt-user-${Date.now()}`,
      sellerName: player.name,
      title: vessel.name,
      design: vessel,
      priceCoins,
      likes: 1,
      likedByUser: true,
      rating: 5.0,
      isUserListing: true,
      listedAt: Date.now(),
    };
    setMarketListings((prev) => [newListing, ...prev]);
    soundEngine.playStampChime();
    notify(`Listed "${vessel.name}" for ${priceCoins} Coins.`);
  };

  const handleCompleteUserSale = (listingId: string) => {
    const listing = marketListings.find((l) => l.id === listingId);
    if (!listing) return;
    setMarketListings((prev) => prev.filter((l) => l.id !== listingId));
    awardResources(listing.priceCoins, 45);
    soundEngine.playSuccessChord();
    notify(`Sold "${listing.title}" for +${listing.priceCoins} Coins!`);
  };

  const handleCancelListing = (listingId: string) => {
    const listing = marketListings.find((l) => l.id === listingId);
    if (!listing) return;
    setMarketListings((prev) => prev.filter((l) => l.id !== listingId));
    setPlayer((prev) => ({
      ...prev,
      gallery: [listing.design, ...prev.gallery],
    }));
  };

  const handleBuyMarketListing = (listingId: string) => {
    const listing = marketListings.find((l) => l.id === listingId);
    if (!listing) return;
    if (player.coins < listing.priceCoins) {
      notify(`Need ${listing.priceCoins} Coins.`);
      return;
    }
    const acquiredDesign: VesselDesign = {
      ...listing.design,
      id: `acq-${Date.now()}`,
      updatedAt: Date.now(),
    };
    setPlayer((prev) => ({
      ...prev,
      coins: prev.coins - listing.priceCoins,
      gallery: [acquiredDesign, ...prev.gallery],
    }));
    setMarketListings((prev) => prev.filter((l) => l.id !== listingId));
    soundEngine.playSuccessChord();
    notify(`Purchased "${listing.title}"!`);
  };

  const handleToggleMarketLike = (listingId: string) => {
    setMarketListings((prev) =>
      prev.map((l) =>
        l.id !== listingId
          ? l
          : {
              ...l,
              likedByUser: !l.likedByUser,
              likes: l.likedByUser ? l.likes - 1 : l.likes + 1,
            },
      ),
    );
  };

  if (screen === 'splash') {
    return (
      <SplashScreen
        onDone={() => {
          soundEngine.unlockAndStartMusic();
          setScreen('workshop');
        }}
      />
    );
  }

  return (
    <div className="min-h-screen h-[100dvh] bg-[#0D1117] text-[#F4EFE6] flex flex-col overflow-hidden">
      {/* Full-Screen 3D Studio (Screenshots 1, 2, 3, 4) */}
      {inStudio ? (
        <main className="relative w-full h-full overflow-hidden">
          <PotteryViewport
            ref={viewportRef}
            design={design}
            studioPhase={studioPhase}
            sculptTool={sculptTool}
            brushTool={brushTool}
            wheelSpeed={wheelSpeed}
            brushColor={brushColor}
            brushSize={0.12}
            brushOpacity={0.94}
            activePatternId={activePatternId}
            stampBandMode={stampBandMode}
            customStampGrid={player.customStampGrid}
            isFiring={isFiring}
            firingProgress={firingProgress}
            graphicsQuality={player.settings.graphicsQuality}
            onUpdateClay={handleUpdateClay}
            onAddPaintStroke={handleAddPaintStroke}
            onAddStamp={handleAddStamp}
          />

          {isFiring && (
            <div className="pointer-events-none fixed bottom-20 left-1/2 -translate-x-1/2 z-30 rounded-full border border-[#D96B27]/80 bg-[#1B120C]/92 px-5 py-2 text-xs font-bold text-[#F6C453] flex items-center gap-2 shadow-2xl">
              <Flame className="w-4 h-4 text-[#D96B27]" />
              <span className="font-mono-num">
                Firing {Math.round(firingProgress * 100)}%
              </span>
            </div>
          )}

          <StudioDock
            design={design}
            studioPhase={studioPhase}
            onSwitchPhase={(p) => setScreen(p)}
            sculptTool={sculptTool}
            onChangeSculptTool={setSculptTool}
            brushTool={brushTool}
            onChangeBrushTool={setBrushTool}
            wheelSpeed={wheelSpeed}
            onChangeWheelSpeed={setWheelSpeed}
            brushColor={brushColor}
            onChangeBrushColor={setBrushColor}
            activePatternId={activePatternId}
            onChangeActivePatternId={setActivePatternId}
            stampBandMode={stampBandMode}
            onChangeStampBandMode={setStampBandMode}
            isFiring={isFiring}
            onSelectPreset={handleSelectPreset}
            onChangeClay={(clayId) =>
              setDesign((prev) => ({ ...prev, clayId, fired: false }))
            }
            onChangeFinish={(finish: GlazeFinish) =>
              setDesign((prev) => ({ ...prev, finish }))
            }
            onToggleGoldDecor={(g: GoldDecorType) =>
              setDesign((prev) => ({
                ...prev,
                goldDecor: prev.goldDecor.includes(g)
                  ? prev.goldDecor.filter((x) => x !== g)
                  : [...prev.goldDecor, g],
              }))
            }
            onSmoothAll={handleSmoothAll}
            onUndoPaint={() =>
              setDesign((prev) => ({
                ...prev,
                paintStrokes: prev.paintStrokes.slice(0, -1),
              }))
            }
            onUndoStamp={() =>
              setDesign((prev) => ({
                ...prev,
                stamps: prev.stamps.slice(0, -1),
              }))
            }
            onFireVessel={handleFireVessel}
            onSaveToGallery={() => handleSaveToGallery()}
            onShareVessel={() => handleShareVessel()}
            onAuctionCurrent={handleAuctionCurrent}
            onResetClay={() => handleSelectPreset('studio-vase')}
            onOpenMenu={() => {
              setDirectAuctionVessel(null);
              setScreen('market');
            }}
          />
        </main>
      ) : (
        /* Minimal Menu View: Wheel Back · Gallery · Market & Auction · Settings */
        <div className="flex-1 flex flex-col overflow-hidden">
          <header className="h-14 border-b border-white/10 bg-[#141923] px-3 sm:px-5 flex items-center justify-between gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                setDirectAuctionVessel(null);
                setScreen(design.fired ? 'painting' : 'workshop');
              }}
              className="inline-flex items-center gap-1.5 rounded-full bg-white/10 hover:bg-white/15 px-3 py-1.5 text-xs font-semibold text-white"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Wheel</span>
            </button>

            <div className="flex items-center gap-1">
              {[
                { id: 'market', label: 'Auction', icon: <Gavel className="w-3.5 h-3.5" /> },
                { id: 'gallery', label: 'Collection', icon: <Sparkles className="w-3.5 h-3.5" /> },
                { id: 'settings', label: 'Settings', icon: <Settings className="w-3.5 h-3.5" /> },
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setDirectAuctionVessel(null);
                    setScreen(tab.id as AppScreen);
                  }}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold ${
                    screen === tab.id
                      ? 'bg-[#D99B43] text-[#12161D]'
                      : 'text-[#B6AEA0] hover:bg-white/10 hover:text-white'
                  }`}
                >
                  {tab.icon}
                  <span>{tab.label}</span>
                </button>
              ))}
            </div>

            <div className="inline-flex items-center gap-1.5 rounded-full bg-[#1C222F] border border-white/15 px-3 py-1 text-xs font-mono-num font-bold text-[#F6C453]">
              <Coins className="w-3.5 h-3.5" />
              <span>{player.coins.toLocaleString()}</span>
            </div>
          </header>

          <main className="flex-1 overflow-y-auto">
            {screen === 'gallery' && (
              <GalleryScreen
                gallery={player.gallery}
                onLoadWorkshop={(d) => {
                  setDesign({ ...d, fired: false });
                  setScreen('workshop');
                }}
                onLoadPainting={(d) => {
                  setDesign({ ...d, fired: true });
                  setScreen('painting');
                }}
                onSellDesign={(d) => {
                  setMarketFocusId(d.id);
                  setMarketInitialTab('sell');
                  setDirectAuctionVessel(d);
                  setScreen('market');
                }}
                onShareDesign={(d) => handleShareVessel(d)}
                onDeleteDesign={(id) => {
                  setPlayer((prev) => ({
                    ...prev,
                    gallery: prev.gallery.filter((g) => g.id !== id),
                  }));
                }}
                onGoPlay={() => setScreen('workshop')}
              />
            )}

            {screen === 'market' && (
              <MarketScreen
                player={player}
                listings={marketListings}
                initialTab={marketInitialTab}
                preselectedVesselId={marketFocusId}
                directAuctionVessel={directAuctionVessel}
                onClearDirectAuction={() => setDirectAuctionVessel(null)}
                onQuickSell={handleQuickSell}
                onAuctionSold={(vesselId, finalCoins, tier) => {
                  const target = player.gallery.find((g) => g.id === vesselId);
                  setPlayer((prev) => ({
                    ...prev,
                    gallery: prev.gallery.filter((g) => g.id !== vesselId),
                  }));
                  awardResources(finalCoins, Math.max(20, Math.round(finalCoins * 0.1)));
                  soundEngine.playSuccessChord();
                  notify(
                    `Sold (${tier})! "${target?.name ?? 'Pottery'}" earned +${finalCoins} Coins!`,
                  );
                  // Start a clean fresh vessel ready for the next throw
                  setDesign(createVesselFromPreset('studio-vase', { name: 'Studio Vase' }));
                }}
                onListOnMarket={handleListOnMarket}
                onCompleteUserSale={handleCompleteUserSale}
                onCancelListing={handleCancelListing}
                onBuyListing={handleBuyMarketListing}
                onToggleLike={handleToggleMarketLike}
                onGoStudio={() => {
                  setDesign(createVesselFromPreset('studio-vase', { name: 'Studio Vase' }));
                  setScreen('workshop');
                }}
              />
            )}

            {screen === 'settings' && (
              <SettingsScreen
                player={player}
                onUpdateSettings={handleUpdateSettings}
                onResetProgress={() => {
                  const fresh = getDefaultProgress();
                  setPlayer(fresh);
                  setDesign(createVesselFromPreset('studio-vase', { name: 'Studio Vase' }));
                  notify('Progress reset.');
                }}
              />
            )}
          </main>
        </div>
      )}

      {toast && (
        <div className="fixed top-16 left-1/2 -translate-x-1/2 z-50 rounded-full border border-[#D99B43]/60 bg-[#141923]/95 px-4 py-2 text-xs font-semibold text-[#F4EFE6] shadow-2xl max-w-[90vw] text-center">
          {toast}
        </div>
      )}
    </div>
  );
}
