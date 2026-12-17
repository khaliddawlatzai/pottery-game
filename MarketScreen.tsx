import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  Coins,
  Gavel,
  Heart,
  ShoppingBag,
  Sparkles,
  Star,
  Store,
  Tag,
  Trash2,
  X,
} from 'lucide-react';
import {
  AuctionValuation,
  evaluateAuctionValuation,
  getSuggestedSellPrice,
} from '../data/studioCatalog';
import { MarketListing, PlayerProgress, VesselDesign } from '../types/pottery';
import { soundEngine } from '../utils/soundEngine';
import { VesselPreviewSvg } from './VesselPreviewSvg';

interface MarketScreenProps {
  player: PlayerProgress;
  listings: MarketListing[];
  initialTab?: 'sell' | 'browse';
  preselectedVesselId?: string | null;
  directAuctionVessel?: VesselDesign | null;
  onClearDirectAuction?: () => void;
  onQuickSell: (vesselId: string, coins: number) => void;
  onAuctionSold: (vesselId: string, finalCoins: number, tier: string) => void;
  onListOnMarket: (vessel: VesselDesign, priceCoins: number) => void;
  onCompleteUserSale: (listingId: string) => void;
  onCancelListing: (listingId: string) => void;
  onBuyListing: (listingId: string) => void;
  onToggleLike: (listingId: string) => void;
  onGoStudio: () => void;
}

export const MarketScreen: React.FC<MarketScreenProps> = ({
  player,
  listings,
  initialTab = 'sell',
  preselectedVesselId,
  directAuctionVessel,
  onClearDirectAuction,
  onQuickSell,
  onAuctionSold,
  onListOnMarket,
  onCompleteUserSale,
  onCancelListing,
  onBuyListing,
  onToggleLike,
  onGoStudio,
}) => {
  const [tab, setTab] = useState<'sell' | 'browse'>(initialTab);
  const [customPrices, setCustomPrices] = useState<Record<string, number>>({});

  // Live Auction Modal State
  const [auctionVessel, setAuctionVessel] = useState<VesselDesign | null>(
    directAuctionVessel ?? null,
  );
  const [revealedStepCount, setRevealedStepCount] = useState(0);

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab, preselectedVesselId]);

  useEffect(() => {
    if (directAuctionVessel) {
      setAuctionVessel(directAuctionVessel);
      setRevealedStepCount(0);
      soundEngine.playCrowdMurmur();
    }
  }, [directAuctionVessel]);

  const auctionValuation: AuctionValuation | null = useMemo(() => {
    if (!auctionVessel) return null;
    return evaluateAuctionValuation(auctionVessel);
  }, [auctionVessel]);

  // Run live collector bidding progression with crowd chatter & gavel hammer knocks
  useEffect(() => {
    if (!auctionVessel || !auctionValuation) return;
    if (revealedStepCount >= auctionValuation.steps.length) return;

    const timer = window.setTimeout(() => {
      const nextCount = revealedStepCount + 1;
      setRevealedStepCount(nextCount);
      if (nextCount >= auctionValuation.steps.length) {
        // Final hammer slam (3 gavel knocks) + crowd applause + SOLD! chord
        soundEngine.playGavelHammer(3);
        soundEngine.playCrowdApplause();
        soundEngine.playSuccessChord();
      } else {
        soundEngine.playAuctionTick();
        soundEngine.playGavelHammer(1);
        soundEngine.playCrowdMurmur();
      }
    }, 900);

    return () => window.clearTimeout(timer);
  }, [auctionVessel, auctionValuation, revealedStepCount]);

  const startAuction = (vessel: VesselDesign) => {
    setAuctionVessel(vessel);
    setRevealedStepCount(0);
    soundEngine.playAuctionTick();
    soundEngine.playCrowdMurmur();
  };

  const closeAuctionModal = () => {
    setAuctionVessel(null);
    onClearDirectAuction?.();
  };

  const userListings = listings.filter((l) => l.isUserListing && !l.sold);
  const marketBrowseListings = listings.filter((l) => !l.sold);

  const getPriceFor = (v: VesselDesign) => {
    if (customPrices[v.id] !== undefined) return customPrices[v.id];
    return getSuggestedSellPrice(v);
  };

  const activeBidAmount =
    auctionValuation && revealedStepCount > 0
      ? auctionValuation.steps[revealedStepCount - 1].amount
      : auctionValuation?.startingBid ?? 0;

  const auctionFinished =
    auctionValuation !== null && revealedStepCount >= auctionValuation.steps.length;

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 pb-28 md:pb-12 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-white/10 pb-5">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#F4EFE6]">
            Artisan Market & Live Auction
          </h1>
          <p className="text-sm text-[#A9A295] mt-1">
            Auctions open at 3 Coins and climb up to 1,200 Coins based on shape, colors, patterns & finish (flawed/unfired pieces cap at 60 Coins).
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-[#191E28] px-3.5 py-2 text-xs font-mono-num text-[#D99B43] font-semibold min-h-[40px]">
            <Coins className="w-4 h-4" />
            <span>{player.coins.toLocaleString()} Coins</span>
          </div>

          <div className="flex items-center gap-1 p-1 rounded-xl bg-[#191E28] border border-white/10">
            <button
              type="button"
              onClick={() => setTab('sell')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap min-h-[34px] ${
                tab === 'sell'
                  ? 'bg-[#D99B43] text-[#12161D]'
                  : 'text-[#B6AEA0] hover:text-white'
              }`}
            >
              Auction & Sell
            </button>
            <button
              type="button"
              onClick={() => setTab('browse')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap min-h-[34px] ${
                tab === 'browse'
                  ? 'bg-[#3AB2A4] text-[#0B1E1D]'
                  : 'text-[#B6AEA0] hover:text-white'
              }`}
            >
              Browse Market
            </button>
          </div>
        </div>
      </div>

      {tab === 'sell' ? (
        <div className="space-y-8">
          {/* Active Player Fixed Listings */}
          {userListings.length > 0 && (
            <section className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-lg font-semibold text-[#F4EFE6] flex items-center gap-2">
                  <Store className="w-5 h-5 text-[#3AB2A4]" />
                  <span>Active Listings & Collector Offers</span>
                </h2>
                <span className="font-mono-num text-xs text-[#3AB2A4]">
                  {userListings.length} Listed
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {userListings.map((listing) => (
                  <div
                    key={listing.id}
                    className="rounded-2xl border border-[#3AB2A4]/40 bg-[#191E28] overflow-hidden flex flex-col"
                  >
                    <div className="aspect-[4/3] border-b border-white/10">
                      <VesselPreviewSvg design={listing.design} />
                    </div>
                    <div className="p-4 space-y-3 flex-1 flex flex-col justify-between">
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <h3 className="font-display text-base font-semibold text-[#F4EFE6] truncate">
                            {listing.title}
                          </h3>
                          <span className="font-mono-num text-xs font-semibold text-[#D99B43] shrink-0">
                            {listing.priceCoins} Coins
                          </span>
                        </div>
                        <p className="text-xs text-[#5EEAD4] mt-1">
                          Collector offer received · Ready to finalize sale
                        </p>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => onCompleteUserSale(listing.id)}
                          className="flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-[#3AB2A4] hover:bg-[#49C5B6] text-xs font-semibold text-[#0B1E1D] min-h-[42px]"
                        >
                          <Check className="w-4 h-4" />
                          <span>Sell & Collect +{listing.priceCoins} C</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onCancelListing(listing.id)}
                          title="Return to Gallery"
                          className="px-3 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 text-xs text-[#E4DCCE] min-h-[42px]"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Inventory Available to Auction or Sell */}
          <section className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-semibold text-[#F4EFE6] flex items-center gap-2">
                <Tag className="w-5 h-5 text-[#D99B43]" />
                <span>Your Studio Creations</span>
              </h2>
              <span className="font-mono-num text-xs text-[#A9A295]">
                {player.gallery.length} Available
              </span>
            </div>

            {player.gallery.length === 0 ? (
              <div className="rounded-2xl border border-white/10 bg-[#191E28] p-10 text-center space-y-4">
                <Sparkles className="w-8 h-8 text-[#D99B43] mx-auto" />
                <h3 className="font-display text-xl font-semibold text-[#F4EFE6]">
                  No Ceramics Ready for Auction
                </h3>
                <p className="text-sm text-[#A9A295] max-w-md mx-auto">
                  Shape a pot on the wheel, decorate it with Egyptian glazes and patterns, fire it in the kiln, and bring it here for live collector bidding.
                </p>
                <button
                  type="button"
                  onClick={onGoStudio}
                  className="px-6 py-3 rounded-xl bg-[#D99B43] hover:bg-[#E7AA52] text-sm font-semibold text-[#12161D] min-h-[44px]"
                >
                  Open Pottery Wheel
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {player.gallery.map((vessel) => {
                  const suggested = getSuggestedSellPrice(vessel);
                  const val = evaluateAuctionValuation(vessel);
                  const maxListPrice = val.isPoor
                    ? 60
                    : Math.min(1200, Math.round(suggested * 1.4));
                  const minListPrice = val.isPoor
                    ? 3
                    : Math.max(20, Math.round(suggested * 0.6));
                  const listPrice = Math.min(maxListPrice, Math.max(minListPrice, getPriceFor(vessel)));
                  const highlighted = preselectedVesselId === vessel.id;
                  return (
                    <article
                      key={vessel.id}
                      className={`rounded-2xl border bg-[#191E28] overflow-hidden flex flex-col ${
                        highlighted ? 'border-[#D99B43]' : 'border-white/10'
                      }`}
                    >
                      <div className="aspect-[4/3] border-b border-white/10">
                        <VesselPreviewSvg design={vessel} />
                      </div>

                      <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                        <div className="space-y-1.5">
                          <div className="flex items-center justify-between gap-2">
                            <h3 className="font-display text-base font-semibold text-[#F4EFE6] truncate">
                              {vessel.name}
                            </h3>
                            <span className="font-mono-num text-xs text-[#D99B43] shrink-0">
                              Score {vessel.craftScore}
                            </span>
                          </div>
                          <p className="text-xs text-[#3AB2A4] font-medium">
                            {val.tier} · Est. {val.startingBid}–{val.peakBid} C
                          </p>
                          <p className="text-xs text-[#A9A295]">
                            {vessel.category} · {vessel.finish.replace('-', ' ')}
                          </p>
                        </div>

                        <div className="space-y-2.5 pt-2 border-t border-white/10">
                          <button
                            type="button"
                            onClick={() => startAuction(vessel)}
                            className="w-full inline-flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-[#D99B43] hover:bg-[#E7AA52] text-xs font-semibold text-[#12161D] min-h-[44px]"
                          >
                            <Gavel className="w-4 h-4" />
                            <span>Start Live Auction (Est. {val.peakBid} C)</span>
                          </button>

                          <div className="grid grid-cols-2 gap-2">
                            <button
                              type="button"
                              onClick={() => onQuickSell(vessel.id, suggested)}
                              className="inline-flex items-center justify-center gap-1 py-2 px-3 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-semibold text-[#F4EFE6] min-h-[38px] whitespace-nowrap"
                            >
                              <Check className="w-3.5 h-3.5 text-[#38B430] stroke-[3]" />
                              <span>Quick Sell ({suggested} C)</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => onListOnMarket(vessel, listPrice)}
                              className="py-2 px-3 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-semibold text-[#D8D0C2] min-h-[38px] whitespace-nowrap"
                            >
                              List Fixed ({listPrice} C)
                            </button>
                          </div>

                          <label className="flex items-center justify-between gap-2 text-[11px] text-[#A9A295]">
                            <span>Fixed Price</span>
                            <input
                              type="range"
                              min={minListPrice}
                              max={maxListPrice}
                              step={val.isPoor ? 1 : 5}
                              value={listPrice}
                              onChange={(e) =>
                                setCustomPrices((prev) => ({
                                  ...prev,
                                  [vessel.id]: parseInt(e.target.value, 10),
                                }))
                              }
                              className="w-28 accent-[#D99B43]"
                            />
                          </label>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {marketBrowseListings.map((item) => (
            <article
              key={item.id}
              className="rounded-2xl border border-white/10 bg-[#191E28] overflow-hidden flex flex-col"
            >
              <div className="aspect-[4/3] border-b border-white/10">
                <VesselPreviewSvg design={item.design} />
              </div>

              <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="font-display text-base font-semibold text-[#F4EFE6] truncate">
                      {item.title}
                    </h2>
                    <span className="inline-flex items-center gap-1 text-xs font-mono-num text-[#D99B43] shrink-0">
                      <Star className="w-3.5 h-3.5 fill-[#D99B43]" />
                      {item.rating.toFixed(1)}
                    </span>
                  </div>
                  <p className="text-xs text-[#A9A295] truncate">
                    By {item.sellerName} · Score {item.design.craftScore}
                  </p>
                </div>

                <div className="flex items-center justify-between gap-2 pt-3 border-t border-white/10">
                  <button
                    type="button"
                    onClick={() => onToggleLike(item.id)}
                    className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold min-h-[40px] ${
                      item.likedByUser
                        ? 'bg-rose-500/20 text-rose-300'
                        : 'bg-white/5 text-[#A9A295] hover:text-white'
                    }`}
                  >
                    <Heart className={`w-3.5 h-3.5 ${item.likedByUser ? 'fill-current' : ''}`} />
                    <span className="font-mono-num">{item.likes}</span>
                  </button>

                  {item.isUserListing ? (
                    <button
                      type="button"
                      onClick={() => onCompleteUserSale(item.id)}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-[#3AB2A4] hover:bg-[#49C5B6] text-xs font-semibold text-[#0B1E1D] min-h-[40px]"
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>Collect +{item.priceCoins} C</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onBuyListing(item.id)}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-[#D99B43] hover:bg-[#E7AA52] text-xs font-semibold text-[#12161D] min-h-[40px]"
                    >
                      <ShoppingBag className="w-3.5 h-3.5" />
                      <span>Buy · {item.priceCoins} Coins</span>
                    </button>
                  )}
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Screenshot 5 Style Live Collector Auction & SOLD! Celebration Modal */}
      {auctionVessel && auctionValuation && (() => {
        const overallQuality = Math.round(
          (auctionValuation.breakdown.formAndCarving +
            auctionValuation.breakdown.paintAndPatterns +
            auctionValuation.breakdown.glazeAndGold) /
            3,
        );
        const starCount = auctionValuation.isPoor
          ? 1
          : overallQuality >= 72
          ? 3
          : overallQuality >= 45
          ? 2
          : 1;
        const latestBid =
          revealedStepCount > 0
            ? auctionValuation.steps[revealedStepCount - 1]
            : null;
        const displayedTotalCoins = auctionFinished
          ? player.coins + activeBidAmount
          : player.coins;

        return (
          <div className="fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-3 sm:p-5">
            <div className="relative w-full max-w-2xl rounded-3xl border border-[#F5C56B]/45 bg-gradient-to-br from-[#D9821E]/90 via-[#9E4F12]/90 to-[#1D120B] overflow-hidden shadow-2xl">
              {/* Top Bar */}
              <div className="relative z-10 flex items-center justify-between px-5 pt-4 pb-2">
                <div className="flex items-center gap-2 text-xs font-semibold text-[#FFF4DC]">
                  <Gavel className="w-4 h-4 text-[#FFE08A]" />
                  <span>
                    {auctionFinished
                      ? `${auctionValuation.tier} · Sold`
                      : `Live Collector Auction · Round ${revealedStepCount}/${auctionValuation.steps.length}`}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={closeAuctionModal}
                  className="w-9 h-9 rounded-full bg-black/45 hover:bg-black/70 border border-white/25 flex items-center justify-center text-white"
                  aria-label="Cancel auction"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="relative z-10 px-4 sm:px-6 pb-6 pt-2 space-y-4 max-h-[84vh] overflow-y-auto">
                {/* Main Two-Column Screenshot-5 Stage */}
                <div className="grid grid-cols-12 gap-3 sm:gap-5 items-center">
                  {/* Left Column: SOLD! Card, Price Box, Total Coins Pill */}
                  <div className="col-span-6 sm:col-span-5 flex flex-col items-center gap-2.5">
                    {/* Framed Black SOLD! / Status Card */}
                    <div className="relative w-full rounded-2xl border-2 border-white/95 bg-[#09090B]/92 px-3 py-5 text-center shadow-2xl overflow-hidden">
                      {/* Decorative Stars */}
                      <Star className="w-3 h-3 text-white/15 fill-white/15 absolute top-3 left-4" />
                      <Star className="w-4 h-4 text-white/15 fill-white/15 absolute top-5 right-5" />
                      <Star className="w-2.5 h-2.5 text-white/20 fill-white/20 absolute bottom-4 left-5" />

                      <div className="flex items-center justify-center gap-2">
                        {auctionFinished && (
                          <span className="w-7 h-7 rounded-full bg-[#38B430] text-white flex items-center justify-center shadow-lg">
                            <Check className="w-4 h-4 stroke-[3]" />
                          </span>
                        )}
                        <p className="font-display text-2xl sm:text-3xl font-extrabold tracking-wide text-white">
                          {auctionFinished ? 'SOLD!' : 'BIDDING'}
                        </p>
                      </div>
                      <p className="text-xs sm:text-sm font-medium text-[#E5E0D5] mt-0.5">
                        {auctionFinished ? 'congratulations' : 'collectors competing'}
                      </p>

                      {/* 3-Star Craftsmanship Row */}
                      <div className="mt-4 flex items-center justify-center gap-2">
                        {[1, 2, 3].map((idx) => {
                          const earned = idx <= starCount;
                          const isCenter = idx === 2;
                          return (
                            <Star
                              key={idx}
                              className={`${
                                isCenter ? 'w-8 h-8 -mt-1.5' : 'w-6 h-6'
                              } transition-transform ${
                                earned
                                  ? 'text-white fill-white drop-shadow-[0_0_8px_rgba(255,255,255,0.65)]'
                                  : 'text-white/25'
                              }`}
                            />
                          );
                        })}
                      </div>
                    </div>

                    {/* "price" Label + Framed Price Box */}
                    <div className="w-full space-y-1 text-center">
                      <p className="text-xs font-semibold text-white/95 tracking-wide">
                        price
                      </p>
                      <div className="w-full rounded-2xl border-2 border-white/95 bg-[#09090B]/92 py-3 px-3 shadow-xl">
                        <p className="font-mono-num text-3xl sm:text-4xl font-extrabold text-white tracking-tight">
                          {activeBidAmount.toLocaleString()}
                        </p>
                        <div className="mt-1.5 flex items-center justify-center gap-2">
                          {auctionFinished ? (
                            <span className="text-[11px] font-semibold text-[#F6C453]">
                              Final Hammer
                            </span>
                          ) : (
                            <>
                              <span className="w-2 h-2 rounded-full bg-white animate-pulse" />
                              <span className="w-2 h-2 rounded-full bg-white/75 animate-pulse" />
                              <span className="w-2 h-2 rounded-full bg-white/50 animate-pulse" />
                            </>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Total Coins Pill */}
                    <div className="w-full rounded-xl border-2 border-white/95 bg-[#09090B]/92 px-3 py-2 flex items-center justify-between shadow-lg">
                      <Coins className="w-4 h-4 text-[#F6C453] shrink-0" />
                      <span className="font-mono-num text-base sm:text-lg font-bold text-white">
                        {displayedTotalCoins.toLocaleString()}
                      </span>
                    </div>
                  </div>

                  {/* Right Column: Prominent Vessel Showcase on Warm Pedestal */}
                  <div className="col-span-6 sm:col-span-7 flex flex-col items-center justify-center">
                    <div className="relative w-full aspect-[4/5] rounded-2xl overflow-hidden border border-white/15 bg-gradient-to-b from-[#F5C56B]/20 via-transparent to-[#2D1608]/80 shadow-inner">
                      <VesselPreviewSvg design={auctionVessel} />
                      <div
                        className="pointer-events-none absolute inset-x-4 bottom-2 h-4 rounded-full bg-gradient-to-r from-[#5A3114] via-[#8F5325] to-[#4A260E] border border-[#F3C677]/30 shadow-xl"
                        aria-hidden="true"
                      />
                    </div>
                    <p className="mt-2 font-display text-sm font-semibold text-[#FFF4DC] truncate max-w-full">
                      {auctionVessel.name}
                    </p>
                  </div>
                </div>

                {/* Live Collector Note + Craftsmanship Valuation Bars */}
                <div className="rounded-2xl border border-white/15 bg-black/45 p-3.5 space-y-2.5">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="text-[#FFE2A8] font-medium truncate">
                      {latestBid
                        ? `${latestBid.bidder}: "${latestBid.note}"`
                        : `Opening floor at ${auctionValuation.startingBid} Coins...`}
                    </span>
                    <span className="font-mono-num text-[#5EEAD4] font-semibold shrink-0">
                      Quality {overallQuality}%
                    </span>
                  </div>

                  <div className="grid grid-cols-3 gap-2">
                    {[
                      { label: 'Shape & Groove', val: auctionValuation.breakdown.formAndCarving },
                      { label: 'Paint & Pattern', val: auctionValuation.breakdown.paintAndPatterns },
                      { label: 'Glaze & Gold', val: auctionValuation.breakdown.glazeAndGold },
                    ].map((m) => (
                      <div key={m.label} className="space-y-1">
                        <div className="flex justify-between text-[10px] text-[#E8DFD1]">
                          <span className="truncate">{m.label}</span>
                          <span className="font-mono-num">{m.val}%</span>
                        </div>
                        <div className="h-1.5 rounded-full bg-black/50 overflow-hidden">
                          <div className="h-full bg-[#F6C453]" style={{ width: `${m.val}%` }} />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    const id = auctionVessel.id;
                    const tier = auctionValuation.tier;
                    closeAuctionModal();
                    onAuctionSold(id, activeBidAmount, tier);
                  }}
                  className={`w-full inline-flex items-center justify-center gap-2.5 py-3.5 px-4 rounded-2xl text-sm font-bold min-h-[50px] shadow-xl transition-colors ${
                    auctionFinished
                      ? 'bg-[#38B430] hover:bg-[#43C73A] text-white'
                      : 'bg-[#F6C453] hover:bg-[#FFD372] text-[#1C1208]'
                  }`}
                >
                  <span
                    className={`w-6 h-6 rounded-full flex items-center justify-center ${
                      auctionFinished ? 'bg-white text-[#38B430]' : 'bg-[#1C1208]/15 text-[#1C1208]'
                    }`}
                  >
                    <Check className="w-4 h-4 stroke-[3]" />
                  </span>
                  <span>
                    {auctionFinished
                      ? `Collect +${activeBidAmount.toLocaleString()} Coins`
                      : `Accept Bid (+${activeBidAmount.toLocaleString()} Coins)`}
                  </span>
                </button>
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
};
