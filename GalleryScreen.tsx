import React from 'react';
import { Coins, Edit3, Paintbrush, Share2, Trash2 } from 'lucide-react';
import { VesselDesign } from '../types/pottery';
import { VesselPreviewSvg } from './VesselPreviewSvg';

interface GalleryScreenProps {
  gallery: VesselDesign[];
  onLoadWorkshop: (d: VesselDesign) => void;
  onLoadPainting: (d: VesselDesign) => void;
  onSellDesign: (d: VesselDesign) => void;
  onShareDesign: (d: VesselDesign) => void;
  onDeleteDesign: (id: string) => void;
  onGoPlay: () => void;
}

export const GalleryScreen: React.FC<GalleryScreenProps> = ({
  gallery,
  onLoadWorkshop,
  onLoadPainting,
  onSellDesign,
  onShareDesign,
  onDeleteDesign,
  onGoPlay,
}) => {
  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 pb-28 md:pb-12 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-white/10 pb-5">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#F4EFE6]">
            Collection Gallery
          </h1>
          <p className="text-sm text-[#A9A295] mt-1">
            Inspect your fired ceramics, touch up glazes in the Painting Studio, sell on the market, or share images.
          </p>
        </div>
        <span className="font-mono-num text-xs text-[#D99B43]">
          {gallery.length} Saved Creations
        </span>
      </div>

      {gallery.length === 0 ? (
        <div className="rounded-2xl border border-white/10 bg-[#191E28] p-10 text-center space-y-4">
          <h2 className="font-display text-xl font-semibold text-[#F4EFE6]">
            Your Studio Shelf is Empty
          </h2>
          <p className="text-sm text-[#A9A295] max-w-md mx-auto">
            Spin a clay vessel on the wheel, fire it in the kiln, and save your masterpiece here.
          </p>
          <button
            type="button"
            onClick={onGoPlay}
            className="px-6 py-3 rounded-xl bg-[#D99B43] hover:bg-[#E7AA52] text-sm font-semibold text-[#12161D] min-h-[44px]"
          >
            Start Crafting
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {gallery.map((item) => (
            <article
              key={item.id}
              className="rounded-2xl border border-white/10 bg-[#191E28] overflow-hidden flex flex-col"
            >
              <div className="aspect-[4/3] w-full overflow-hidden border-b border-white/10">
                <VesselPreviewSvg design={item} />
              </div>

              <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                <div>
                  <h2 className="font-display text-lg font-semibold text-[#F4EFE6] truncate">
                    {item.name}
                  </h2>
                  <div className="flex flex-wrap items-center gap-2 text-xs text-[#A9A295] mt-1">
                    <span>{item.category}</span>
                    <span aria-hidden="true">·</span>
                    <span className="capitalize">{item.finish.replace('-', ' ')}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono-num text-[#D99B43]">
                      Score {item.craftScore}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 pt-2 border-t border-white/10">
                  <button
                    type="button"
                    onClick={() => onLoadWorkshop(item)}
                    className="flex-1 inline-flex items-center justify-center gap-1 rounded-xl bg-white/10 hover:bg-white/15 px-2.5 py-2 text-xs font-semibold text-[#F4EFE6] min-h-[40px]"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    <span>Shape</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onLoadPainting(item)}
                    className="flex-1 inline-flex items-center justify-center gap-1 rounded-xl bg-[#3AB2A4] hover:bg-[#49C5B6] px-2.5 py-2 text-xs font-semibold text-[#0B1E1D] min-h-[40px]"
                  >
                    <Paintbrush className="w-3.5 h-3.5" />
                    <span>Paint</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onSellDesign(item)}
                    className="flex-1 inline-flex items-center justify-center gap-1 rounded-xl bg-[#D99B43] hover:bg-[#E7AA52] px-2.5 py-2 text-xs font-semibold text-[#12161D] min-h-[40px]"
                  >
                    <Coins className="w-3.5 h-3.5" />
                    <span>Sell</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onShareDesign(item)}
                    title="Save & Share Image"
                    className="inline-flex items-center justify-center rounded-xl bg-white/10 hover:bg-white/15 px-2.5 py-2 text-xs text-[#F4EFE6] min-h-[40px]"
                  >
                    <Share2 className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteDesign(item.id)}
                    title="Delete Creation"
                    className="inline-flex items-center justify-center rounded-xl bg-white/5 hover:bg-red-500/20 px-2.5 py-2 text-xs text-[#A9A295] hover:text-red-300 min-h-[40px]"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
};
