import React from 'react';
import { PROFILE_RING_COUNT, STUDIO_CLAYS } from '../data/studioCatalog';
import { VesselDesign } from '../types/pottery';

interface VesselPreviewSvgProps {
  design: VesselDesign;
  className?: string;
}

export const VesselPreviewSvg: React.FC<VesselPreviewSvgProps> = ({ design, className = '' }) => {
  if (design.thumbnailDataUrl) {
    return (
      <img
        src={design.thumbnailDataUrl}
        alt={design.name}
        referrerPolicy="no-referrer"
        className={`w-full h-full object-cover ${className}`}
      />
    );
  }

  const clay = STUDIO_CLAYS.find((c) => c.id === design.clayId) ?? STUDIO_CLAYS[0];
  const bodyColor = design.fired ? clay.firedHex : clay.wetHex;
  const w = 160;
  const h = 160;
  const cx = 80;
  const bottomY = 138;
  const scaleY = 98 / Math.max(1.2, design.height * 1.1);
  const scaleX = 36;

  const rightPts: string[] = [];
  const leftPts: string[] = [];
  for (let i = 0; i < PROFILE_RING_COUNT; i++) {
    const t = i / (PROFILE_RING_COUNT - 1);
    const y = bottomY - t * design.height * scaleY;
    const r = Math.max(0.16, design.radii[i] - (design.grooves[i] || 0)) * scaleX;
    rightPts.push(`${(cx + r).toFixed(1)},${y.toFixed(1)}`);
    leftPts.unshift(`${(cx - r).toFixed(1)},${y.toFixed(1)}`);
  }
  const polyPoints = [...rightPts, ...leftPts].join(' ');
  const topY = bottomY - design.height * scaleY;
  const rimR = (design.radii[PROFILE_RING_COUNT - 1] || 0.4) * scaleX;
  const baseR = (design.radii[0] || 0.4) * scaleX;
  const uid = design.id.replace(/[^a-zA-Z0-9]/g, '');

  return (
    <div
      className={`w-full h-full flex items-center justify-center bg-gradient-to-b from-[#232934] via-[#1A1F28] to-[#12161D] ${className}`}
    >
      <svg viewBox={`0 0 ${w} ${h}`} className="w-full h-full max-w-[160px] max-h-[160px]">
        <defs>
          <linearGradient id={`clay-${uid}`} x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor={bodyColor} stopOpacity="0.78" />
            <stop offset="35%" stopColor={bodyColor} stopOpacity="1" />
            <stop offset="72%" stopColor="#ffffff" stopOpacity={design.finish === 'gloss' ? '0.32' : '0.12'} />
            <stop offset="100%" stopColor="#090D16" stopOpacity="0.48" />
          </linearGradient>
          <clipPath id={`clip-${uid}`}>
            <polygon points={polyPoints} />
          </clipPath>
        </defs>

        <ellipse cx={cx} cy={bottomY + 3} rx={baseR + 14} ry="6" fill="rgba(0,0,0,0.45)" />

        {design.handles !== 'none' && (
          <g
            fill="none"
            stroke={design.handles === 'ring' ? '#D99B43' : bodyColor}
            strokeWidth="4.5"
            strokeLinecap="round"
          >
            {design.handles !== 'jug' && (
              <path
                d={`M ${cx - rimR * 0.85} ${topY + 14} C ${cx - rimR - 22} ${topY + 8}, ${cx - rimR - 24} ${topY + 46}, ${cx - rimR * 0.9} ${topY + 52}`}
              />
            )}
            <path
              d={`M ${cx + rimR * 0.85} ${topY + 14} C ${cx + rimR + 22} ${topY + 8}, ${cx + rimR + 24} ${topY + 46}, ${cx + rimR * 0.9} ${topY + 52}`}
            />
          </g>
        )}

        <polygon points={polyPoints} fill={bodyColor} />
        <polygon points={polyPoints} fill={`url(#clay-${uid})`} />

        <g clipPath={`url(#clip-${uid})`}>
          {design.paintStrokes.map((ps) => {
            const bandY = bottomY - ps.v * design.height * scaleY;
            const bandH = Math.max(5, ps.radius * 46);
            return (
              <rect
                key={ps.id}
                x={0}
                y={bandY - bandH * 0.5}
                width={w}
                height={bandH}
                fill={ps.color}
                opacity={ps.opacity}
              />
            );
          })}
          {design.stamps.map((st) => {
            const sy = bottomY - st.v * design.height * scaleY;
            return (
              <g key={st.id} fill={st.color}>
                <circle cx={cx - 12} cy={sy} r="2.2" />
                <circle cx={cx} cy={sy} r="2.8" />
                <circle cx={cx + 12} cy={sy} r="2.2" />
              </g>
            );
          })}
        </g>

        {design.goldDecor.includes('gold-rim') && (
          <line
            x1={cx - rimR}
            y1={topY}
            x2={cx + rimR}
            y2={topY}
            stroke="#E8B959"
            strokeWidth="3.5"
            strokeLinecap="round"
          />
        )}
        {design.goldDecor.includes('gold-foot') && (
          <line
            x1={cx - baseR}
            y1={bottomY}
            x2={cx + baseR}
            y2={bottomY}
            stroke="#E8B959"
            strokeWidth="4"
            strokeLinecap="round"
          />
        )}
        {design.goldDecor.includes('gem-seal') && (
          <circle
            cx={cx}
            cy={(topY + bottomY) * 0.52}
            r="5.5"
            fill="#3AB2A4"
            stroke="#E8B959"
            strokeWidth="2"
          />
        )}
      </svg>
    </div>
  );
};
