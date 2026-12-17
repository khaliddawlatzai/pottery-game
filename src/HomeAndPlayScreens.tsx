import React from 'react';
import { Play } from 'lucide-react';

export const SplashScreen: React.FC<{ onDone: () => void }> = ({ onDone }) => (
  <div
    onClick={onDone}
    className="fixed inset-0 z-50 bg-[#0D1117] flex flex-col items-center justify-center p-5 text-center cursor-pointer select-none overflow-y-auto"
  >
    <div className="w-full max-w-[360px] sm:max-w-[420px] aspect-square rounded-3xl overflow-hidden border-2 border-[#D99B43]/60 bg-[#1B212C] shadow-2xl mb-6 relative">
      <img
        src="/assets/aistudio/Screenshot_20261217_172410_Gallery_65a2119b.jpg"
        alt="Pottery Master 3D Artisan"
        className="w-full h-full object-cover object-center"
      />
      <div className="absolute inset-0 bg-gradient-to-t from-[#0D1117]/65 via-transparent to-transparent pointer-events-none" />
    </div>

    <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#F4EFE6] tracking-tight">
      Pottery Master <span className="text-[#D99B43]">3D</span>
    </h1>

    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        onDone();
      }}
      className="mt-6 inline-flex items-center justify-center gap-2 rounded-full bg-[#D99B43] hover:bg-[#E7AA52] px-9 py-3.5 text-sm font-bold text-[#12161D] shadow-xl transition-colors min-h-[48px]"
    >
      <Play className="w-4 h-4 fill-current" />
      <span>Start Pottery</span>
    </button>
  </div>
);
