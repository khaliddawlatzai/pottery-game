import React, { useState } from 'react';
import {
  ArrowLeft,
  Check,
  Droplets,
  Eraser,
  Eye,
  Flame,
  Gavel,
  Hammer,
  Hand,
  Hash,
  Home,
  Layers,
  Paintbrush,
  RotateCcw,
  Save,
  Share2,
  Sparkles,
  Undo2,
  Wand2,
} from 'lucide-react';
import {
  PATTERN_CATALOG,
  STUDIO_CLAYS,
  VESSEL_FORM_PRESETS,
} from '../data/studioCatalog';
import {
  BrushTool,
  GlazeFinish,
  GoldDecorType,
  PatternId,
  SculptTool,
  VesselDesign,
} from '../types/pottery';
import { VesselPreviewSvg } from './VesselPreviewSvg';

interface StudioDockProps {
  design: VesselDesign;
  studioPhase: 'workshop' | 'painting' | 'patterns';
  onSwitchPhase: (phase: 'workshop' | 'painting' | 'patterns') => void;
  sculptTool: SculptTool;
  onChangeSculptTool: (t: SculptTool) => void;
  brushTool: BrushTool;
  onChangeBrushTool: (t: BrushTool) => void;
  wheelSpeed: number;
  onChangeWheelSpeed: (s: number) => void;
  brushColor: string;
  onChangeBrushColor: (c: string) => void;
  activePatternId: PatternId | null;
  onChangeActivePatternId: (id: PatternId | null) => void;
  stampBandMode: boolean;
  onChangeStampBandMode: (b: boolean) => void;
  isFiring: boolean;
  onSelectPreset: (id: string) => void;
  onChangeClay: (id: string) => void;
  onChangeFinish: (f: GlazeFinish) => void;
  onToggleGoldDecor: (g: GoldDecorType) => void;
  onSmoothAll: () => void;
  onUndoPaint: () => void;
  onUndoStamp: () => void;
  onFireVessel: () => void;
  onSaveToGallery: () => void;
  onShareVessel: () => void;
  onAuctionCurrent: () => void;
  onResetClay: () => void;
  onOpenMenu: () => void;
}

const VIVID_SWATCHES = [
  '#1525D4',
  '#7A1CD8',
  '#EC2F96',
  '#E52E24',
  '#F4CE43',
  '#48BA34',
  '#1CA39E',
  '#D4AF37',
  '#F4EFE6',
  '#111827',
];

function PolaroidPatternPreview({
  patternId,
  color,
  selected,
}: {
  patternId: PatternId;
  color: string;
  selected: boolean;
}) {
  const previewColors: Record<string, string> = {
    stripes: '#111827',
    swirl: '#EC2F96',
    checker: '#1525D4',
    scallop: '#F4CE43',
    wave: '#1CA39E',
    lotus: '#D4AF37',
    sunburst: '#E52E24',
    herringbone: '#7A1CD8',
    diamond: '#48BA34',
    arch: '#111827',
  };
  const strokeColor = previewColors[patternId] ?? color;

  return (
    <div className="relative w-full h-11 rounded-sm bg-gradient-to-b from-[#17283A] to-[#0D1620] flex items-center justify-center overflow-hidden">
      <svg viewBox="0 0 40 44" className="w-8 h-10">
        <defs>
          <clipPath id={`vase-${patternId}`}>
            <path d="M12 4 L28 4 L24 14 C31 20 33 32 25 41 L15 41 C7 32 9 20 16 14 Z" />
          </clipPath>
        </defs>
        <path
          d="M12 4 L28 4 L24 14 C31 20 33 32 25 41 L15 41 C7 32 9 20 16 14 Z"
          fill="#DFD7BF"
        />
        <g clipPath={`url(#vase-${patternId})`}>
          {patternId === 'stripes' &&
            [10, 16, 22, 28].map((x) => (
              <rect key={x} x={x} y="0" width="3" height="44" fill={strokeColor} />
            ))}
          {patternId === 'swirl' &&
            [4, 12, 20, 28].map((x) => (
              <path
                key={x}
                d={`M${x - 4} 44 L${x + 10} 0 L${x + 14} 0 L${x} 44 Z`}
                fill={strokeColor}
              />
            ))}
          {patternId === 'checker' && (
            <>
              <rect x="8" y="8" width="8" height="8" fill={strokeColor} />
              <rect x="24" y="8" width="8" height="8" fill={strokeColor} />
              <rect x="16" y="16" width="8" height="8" fill={strokeColor} />
              <rect x="8" y="24" width="8" height="8" fill={strokeColor} />
              <rect x="24" y="24" width="8" height="8" fill={strokeColor} />
            </>
          )}
          {patternId === 'scallop' && (
            <>
              <path d="M8 22 Q20 30 32 22" stroke={strokeColor} strokeWidth="4" fill="none" />
              <path d="M8 31 Q20 39 32 31" stroke="#111827" strokeWidth="3" fill="none" />
            </>
          )}
          {patternId !== 'stripes' &&
            patternId !== 'swirl' &&
            patternId !== 'checker' &&
            patternId !== 'scallop' && (
              <>
                <rect x="6" y="18" width="28" height="6" fill={strokeColor} />
                <circle cx="15" cy="21" r="2.2" fill="#FFF" />
                <circle cx="25" cy="21" r="2.2" fill="#FFF" />
              </>
            )}
        </g>
      </svg>
      {selected && (
        <span className="absolute bottom-0.5 right-0.5 w-4 h-4 rounded-full bg-[#38B430] text-white flex items-center justify-center shadow">
          <Check className="w-2.5 h-2.5 stroke-[3]" />
        </span>
      )}
    </div>
  );
}

export const StudioDock: React.FC<StudioDockProps> = ({
  design,
  studioPhase,
  onSwitchPhase,
  sculptTool,
  onChangeSculptTool,
  brushTool,
  onChangeBrushTool,
  wheelSpeed,
  onChangeWheelSpeed,
  brushColor,
  onChangeBrushColor,
  activePatternId,
  onChangeActivePatternId,
  stampBandMode,
  onChangeStampBandMode,
  isFiring,
  onSelectPreset,
  onChangeClay,
  onChangeFinish,
  onToggleGoldDecor,
  onSmoothAll,
  onUndoPaint,
  onUndoStamp,
  onFireVessel,
  onSaveToGallery,
  onShareVessel,
  onAuctionCurrent,
  onResetClay,
  onOpenMenu,
}) => {
  const [showMaterialDrawer, setShowMaterialDrawer] = useState(false);

  const sculptTools: { id: SculptTool; label: string; icon: React.ReactNode }[] = [
    { id: 'shape', label: 'Shape', icon: <Hand className="w-3.5 h-3.5" /> },
    { id: 'pinch', label: 'Pinch', icon: <Wand2 className="w-3.5 h-3.5" /> },
    { id: 'carve', label: 'Carve', icon: <Hammer className="w-3.5 h-3.5" /> },
    { id: 'smooth', label: 'Smooth', icon: <Sparkles className="w-3.5 h-3.5" /> },
    { id: 'water', label: 'Water', icon: <Droplets className="w-3.5 h-3.5" /> },
    { id: 'inspect', label: '360°', icon: <Eye className="w-3.5 h-3.5" /> },
  ];

  const finishes: GlazeFinish[] = ['satin', 'gloss', 'celadon', 'gold-lustre'];
  const cycleFinish = () => {
    const idx = finishes.indexOf(design.finish);
    onChangeFinish(finishes[(idx + 1) % finishes.length]);
  };

  // SCREENSHOT 1: Pure Clay Shaping Wheel
  if (studioPhase === 'workshop') {
    return (
      <>
        {/* Top-Left Clean Back/Menu Button */}
        <button
          type="button"
          onClick={onOpenMenu}
          aria-label="Open Studio Menu"
          className="pointer-events-auto fixed top-3.5 left-3.5 z-20 w-10 h-10 rounded-full bg-black/35 hover:bg-black/55 border border-white/25 flex items-center justify-center text-white shadow-lg"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>

        {/* Screenshot 1 Exact Top-Right 3 White Circular Icon Stack: reset · menu · material */}
        <div className="pointer-events-auto fixed top-3.5 right-3.5 z-20 flex flex-col items-center gap-3">
          <button
            type="button"
            onClick={onResetClay}
            className="flex flex-col items-center gap-0.5 text-[11px] font-medium text-white drop-shadow"
          >
            <span className="w-11 h-11 rounded-full border-2 border-white/95 bg-black/30 hover:bg-black/55 flex items-center justify-center shadow-lg">
              <RotateCcw className="w-5 h-5 text-white" />
            </span>
            <span>reset</span>
          </button>

          <button
            type="button"
            onClick={onOpenMenu}
            className="flex flex-col items-center gap-0.5 text-[11px] font-medium text-white drop-shadow"
          >
            <span className="w-11 h-11 rounded-full border-2 border-white/95 bg-black/30 hover:bg-black/55 flex items-center justify-center shadow-lg">
              <Home className="w-5 h-5 text-white" />
            </span>
            <span>menu</span>
          </button>

          <button
            type="button"
            onClick={() => setShowMaterialDrawer((v) => !v)}
            className="flex flex-col items-center gap-0.5 text-[11px] font-medium text-white drop-shadow"
          >
            <span
              className={`w-11 h-11 rounded-full border-2 flex items-center justify-center shadow-lg ${
                showMaterialDrawer
                  ? 'border-[#F6C453] bg-[#F6C453] text-[#12161D]'
                  : 'border-white/95 bg-black/30 hover:bg-black/55 text-white'
              }`}
            >
              <Layers className="w-5 h-5" />
            </span>
            <span>material</span>
          </button>
        </div>

        {/* Optional Clay Material & Sculpt Tool Sheet (Opened ONLY when tapping material) */}
        {showMaterialDrawer && (
          <div className="pointer-events-auto fixed bottom-20 inset-x-3 mx-auto max-w-md z-20 rounded-2xl border border-white/20 bg-[#141A15]/95 p-3.5 shadow-2xl space-y-3">
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
              {sculptTools.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => onChangeSculptTool(t.id)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 ${
                    sculptTool === t.id
                      ? 'bg-[#D99B43] text-[#12161D]'
                      : 'bg-white/10 text-[#EAE4D8]'
                  }`}
                >
                  {t.icon}
                  <span>{t.label}</span>
                </button>
              ))}
            </div>

            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
              {STUDIO_CLAYS.slice(0, 5).map((clay) => (
                <button
                  key={clay.id}
                  type="button"
                  onClick={() => onChangeClay(clay.id)}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border text-xs whitespace-nowrap shrink-0 ${
                    design.clayId === clay.id
                      ? 'border-[#D99B43] bg-[#D99B43]/20 text-white'
                      : 'border-white/15 bg-white/5 text-[#DCD6C8]'
                  }`}
                >
                  <span
                    className="w-3.5 h-3.5 rounded-full border border-white/40"
                    style={{ backgroundColor: clay.firedHex }}
                  />
                  <span>{clay.name}</span>
                </button>
              ))}
            </div>

            <div className="flex items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-1 overflow-x-auto no-scrollbar">
                {VESSEL_FORM_PRESETS.slice(0, 4).map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => onSelectPreset(p.id)}
                    className="px-2.5 py-1 rounded-lg bg-white/10 text-[#EFEAE0] whitespace-nowrap"
                  >
                    {p.name.split(' ')[0]}
                  </button>
                ))}
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() => onChangeWheelSpeed(wheelSpeed === 0 ? 1 : wheelSpeed === 1 ? 2 : 0)}
                  className="px-2.5 py-1 rounded-lg bg-[#3AB2A4]/25 text-[#6FE7D8] font-semibold"
                >
                  Spin {wheelSpeed === 0 ? 'Off' : wheelSpeed === 1 ? '1x' : '2x'}
                </button>
                <button
                  type="button"
                  onClick={onSmoothAll}
                  className="px-2.5 py-1 rounded-lg bg-white/10 text-white"
                >
                  Polish
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Bottom-Center ONLY Single Fire Kiln Button */}
        <div className="pointer-events-none fixed bottom-4 inset-x-0 z-20 flex justify-center px-4">
          <button
            type="button"
            disabled={isFiring}
            onClick={onFireVessel}
            className="pointer-events-auto inline-flex items-center gap-2 rounded-full bg-[#D96B27] hover:bg-[#EB7B35] disabled:opacity-60 px-7 py-3 text-sm font-bold text-white shadow-2xl border-2 border-white/25 min-h-[48px]"
          >
            <Flame className="w-4 h-4" />
            <span>{isFiring ? 'Firing...' : 'Fire'}</span>
          </button>
        </div>
      </>
    );
  }

  // SCREENSHOT 2: Top White Color Swatches Bar + Green Focus Backdrop + Paint-Splattered Wheel
  if (studioPhase === 'painting') {
    return (
      <>
        {/* Screenshot 2 Exact Top White Horizontal Swatch Bar */}
        <div className="pointer-events-auto fixed top-0 inset-x-0 z-20 bg-[#F4F3EF]/95 border-b border-black/15 px-2.5 py-2 shadow-lg flex items-center gap-2">
          <button
            type="button"
            onClick={() => onSwitchPhase('workshop')}
            className="flex flex-col items-center shrink-0"
            title="Back to Clay"
          >
            <span className="w-9 h-9 rounded-full bg-black/75 text-white flex items-center justify-center">
              <ArrowLeft className="w-4 h-4" />
            </span>
            <span className="text-[9px] font-semibold text-[#23272F] -mt-0.5">colours</span>
          </button>

          <div className="flex-1 flex items-center gap-2 overflow-x-auto no-scrollbar py-0.5">
            {VIVID_SWATCHES.map((hex) => {
              const selected = brushColor.toLowerCase() === hex.toLowerCase();
              const isLight = hex === '#F4EFE6' || hex === '#F4CE43';
              return (
                <button
                  key={hex}
                  type="button"
                  onClick={() => {
                    onChangeActivePatternId(null);
                    if (brushTool === 'erase') onChangeBrushTool('band');
                    onChangeBrushColor(hex);
                  }}
                  aria-label={`Color ${hex}`}
                  className={`relative w-11 h-10 rounded-xl border-2 shrink-0 flex items-center justify-center shadow transition-transform ${
                    selected ? 'border-[#525866] scale-105' : 'border-white'
                  }`}
                  style={{ backgroundColor: hex }}
                >
                  {selected && (
                    <Check
                      className={`w-5 h-5 stroke-[3] ${
                        isLight ? 'text-[#181B22]' : 'text-white drop-shadow'
                      }`}
                    />
                  )}
                </button>
              );
            })}
            <label className="w-11 h-10 rounded-xl border-2 border-dashed border-black/30 bg-white flex items-center justify-center shrink-0 cursor-pointer text-sm font-bold text-[#333]">
              <span>+</span>
              <input
                type="color"
                value={brushColor}
                onChange={(e) => {
                  onChangeActivePatternId(null);
                  onChangeBrushColor(e.target.value);
                }}
                className="sr-only"
              />
            </label>
          </div>

          <button
            type="button"
            onClick={() => {
              onChangeActivePatternId(activePatternId ?? 'stripes');
              onSwitchPhase('patterns');
            }}
            className="px-3 py-2 rounded-xl bg-[#182230] text-white text-xs font-semibold shrink-0 shadow"
          >
            Patterns
          </button>
        </div>

        {/* Minimal Frosted White Bottom Bar */}
        <div className="pointer-events-none fixed bottom-4 inset-x-0 z-20 flex justify-center px-3">
          <div className="pointer-events-auto inline-flex items-center gap-2 rounded-full bg-white/92 border border-black/10 px-3 py-1.5 text-[#181C24] shadow-2xl">
            <button
              type="button"
              onClick={onUndoPaint}
              className="p-2 rounded-full hover:bg-black/10"
              title="Undo Brush"
            >
              <Undo2 className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() =>
                onChangeBrushTool(
                  brushTool === 'band' ? 'freehand' : brushTool === 'freehand' ? 'erase' : 'band',
                )
              }
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full bg-black/8 text-xs font-semibold"
            >
              {brushTool === 'erase' ? (
                <Eraser className="w-3.5 h-3.5" />
              ) : (
                <Paintbrush className="w-3.5 h-3.5" />
              )}
              <span className="capitalize">{brushTool}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                onChangeActivePatternId(activePatternId ?? 'stripes');
                onSwitchPhase('patterns');
              }}
              className="px-3 py-1.5 rounded-full bg-[#3AB2A4] text-[#082220] text-xs font-bold"
            >
              Patterns
            </button>
            <button
              type="button"
              onClick={onAuctionCurrent}
              className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-full bg-[#D9821E] text-white text-xs font-bold"
            >
              <Gavel className="w-3.5 h-3.5" />
              <span>Sell</span>
            </button>
          </div>
        </div>
      </>
    );
  }

  // SCREENSHOTS 3 & 4: Top Polaroid Pattern Cards + Dark Spotlight Pedestal + Sleek White Bottom Pill
  const patternCards = PATTERN_CATALOG.filter((p) => p.id !== 'custom').slice(0, 10);

  return (
    <>
      {/* Top Polaroid Thumbnail Strip */}
      <div className="pointer-events-auto fixed top-0 inset-x-0 z-20 bg-[#ECEAE4]/95 border-b border-black/15 px-2.5 py-2 shadow-lg flex items-center gap-2">
        <button
          type="button"
          onClick={() => {
            onChangeActivePatternId(null);
            onSwitchPhase('painting');
          }}
          className="w-9 h-9 rounded-full bg-black/75 text-white flex items-center justify-center shrink-0"
          title="Back to Colours"
        >
          <ArrowLeft className="w-4 h-4" />
        </button>

        <div className="flex-1 flex items-center gap-2 overflow-x-auto no-scrollbar py-0.5">
          {patternCards.map((pat, i) => {
            const selected = activePatternId === pat.id;
            return (
              <button
                key={pat.id}
                type="button"
                onClick={() => onChangeActivePatternId(pat.id)}
                className={`w-14 shrink-0 rounded-sm bg-white p-1 pb-1.5 shadow-md border transition-transform ${
                  selected
                    ? 'border-[#38B430] scale-105 rotate-0'
                    : i % 2 === 0
                    ? 'border-black/15 -rotate-2'
                    : 'border-black/15 rotate-2'
                }`}
                title={pat.name}
              >
                <PolaroidPatternPreview
                  patternId={pat.id}
                  color={brushColor}
                  selected={selected}
                />
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={onOpenMenu}
          className="w-9 h-9 rounded-full bg-black/75 text-white flex items-center justify-center shrink-0"
          title="Menu"
        >
          <Home className="w-4 h-4" />
        </button>
      </div>

      {/* Screenshot 3 Sleek Frosted-White Capsule Bottom Bar */}
      <div className="pointer-events-none fixed bottom-4 inset-x-0 z-20 flex justify-center px-3">
        <div className="pointer-events-auto w-full max-w-md rounded-full bg-[#ECEEF2]/92 border border-white px-2.5 py-1.5 shadow-2xl flex items-center justify-between gap-2 text-[#232730]">
          {/* Left Pot Thumbnail Button -> Back to Colours */}
          <button
            type="button"
            onClick={() => {
              onChangeActivePatternId(null);
              onSwitchPhase('painting');
            }}
            title="Edit Colors"
            className="w-11 h-11 rounded-full overflow-hidden border-2 border-white shadow shrink-0 bg-[#1B3A24]"
          >
            <VesselPreviewSvg design={design} />
          </button>

          <button
            type="button"
            onClick={onUndoStamp}
            title="Undo Pattern"
            className="p-2.5 rounded-full hover:bg-black/10"
          >
            <Undo2 className="w-5 h-5" />
          </button>

          <button
            type="button"
            onClick={cycleFinish}
            title={`Glaze: ${design.finish}`}
            className="p-2.5 rounded-full hover:bg-black/10"
          >
            <Sparkles className="w-5 h-5" />
          </button>

          <button
            type="button"
            onClick={() => {
              onToggleGoldDecor('gold-rim');
              onChangeStampBandMode(!stampBandMode);
            }}
            title="Toggle Gold Rim & Ring Wrap"
            className="p-2.5 rounded-full hover:bg-black/10"
          >
            <Hash className="w-5 h-5" />
          </button>

          <button
            type="button"
            onClick={onSaveToGallery}
            title="Save to Collection"
            className="p-2.5 rounded-full hover:bg-black/10"
          >
            <Save className="w-5 h-5" />
          </button>

          <button
            type="button"
            onClick={onShareVessel}
            title="Share Photo"
            className="p-2.5 rounded-full hover:bg-black/10"
          >
            <Share2 className="w-5 h-5" />
          </button>

          <button
            type="button"
            onClick={onAuctionCurrent}
            title="Auction & Sell"
            className="inline-flex items-center gap-1.5 rounded-full bg-[#D9821E] hover:bg-[#EA8E22] px-4 py-2 text-xs font-bold text-white shadow"
          >
            <Gavel className="w-4 h-4" />
            <span>Sell</span>
          </button>
        </div>
      </div>
    </>
  );
};
