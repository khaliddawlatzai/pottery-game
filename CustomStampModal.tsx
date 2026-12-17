import React, { useState } from 'react';
import { Trash2, X } from 'lucide-react';

interface CustomStampModalProps {
  open: boolean;
  initialGrid: number[][];
  onClose: () => void;
  onSaveGrid: (grid: number[][]) => void;
}

export const CustomStampModal: React.FC<CustomStampModalProps> = ({
  open,
  initialGrid,
  onClose,
  onSaveGrid,
}) => {
  const [grid, setGrid] = useState<number[][]>(() => initialGrid.map((r) => [...r]));

  if (!open) return null;

  const toggleCell = (r: number, c: number) => {
    setGrid((prev) =>
      prev.map((row, ri) => (ri === r ? row.map((v, ci) => (ci === c ? (v ? 0 : 1) : v)) : row)),
    );
  };

  const clearGrid = () => {
    setGrid(Array.from({ length: 8 }, () => Array(8).fill(0)));
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
      <div className="w-full max-w-sm rounded-2xl border border-white/15 bg-[#161B24] text-[#F4EFE6] overflow-hidden shadow-2xl">
        <div className="flex items-center justify-between px-5 py-4 border-b border-white/10">
          <h3 className="font-display text-lg font-semibold">Custom Stamp Designer</h3>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl bg-white/5 hover:bg-white/15 min-h-[40px] min-w-[40px] flex items-center justify-center"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          <p className="text-xs text-[#A9A295]">
            Tap tiles to draw your custom ceramic emblem, then tap your 3D vessel to stamp it.
          </p>

          <div className="grid grid-cols-8 gap-1.5 bg-[#10141C] p-3 rounded-xl border border-white/10">
            {grid.map((row, r) =>
              row.map((val, c) => (
                <button
                  key={`${r}-${c}`}
                  type="button"
                  onClick={() => toggleCell(r, c)}
                  aria-label={`Cell ${r + 1},${c + 1}`}
                  className={`aspect-square rounded-md transition-colors ${
                    val ? 'bg-[#D99B43]' : 'bg-white/10 hover:bg-white/20'
                  }`}
                />
              )),
            )}
          </div>

          <div className="flex items-center justify-between gap-2 pt-2">
            <button
              type="button"
              onClick={clearGrid}
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-semibold min-h-[44px]"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Clear</span>
            </button>
            <button
              type="button"
              onClick={() => {
                onSaveGrid(grid);
                onClose();
              }}
              className="flex-1 px-5 py-2.5 rounded-xl bg-[#3AB2A4] hover:bg-[#49C5B6] text-xs font-semibold text-[#0B1E1D] min-h-[44px]"
            >
              Save & Select Stamp
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
