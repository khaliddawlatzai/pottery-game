import * as THREE from 'three';
import { PROFILE_RING_COUNT, STUDIO_CLAYS } from '../data/studioCatalog';
import { CareerStage, CustomerOrder, PatternId, VesselDesign } from '../types/pottery';

export function buildVesselGeometry(design: VesselDesign): THREE.LatheGeometry {
  const { radii, grooves, height, wallThickness } = design;
  const count = PROFILE_RING_COUNT;
  const points: THREE.Vector2[] = [];

  const outerCtrl: THREE.Vector2[] = [];
  for (let i = 0; i < count; i++) {
    const t = i / (count - 1);
    const r = Math.max(0.14, radii[i] - (grooves[i] || 0));
    outerCtrl.push(new THREE.Vector2(r, t * height));
  }
  const outerSpline = new THREE.SplineCurve(outerCtrl);
  const sampledOuter = outerSpline.getPoints(180);

  points.push(new THREE.Vector2(0, 0));
  points.push(new THREE.Vector2(Math.max(0.14, outerCtrl[0].x), 0));
  for (let i = 1; i < sampledOuter.length; i++) {
    const pt = sampledOuter[i];
    points.push(new THREE.Vector2(Math.max(0.14, pt.x), Math.max(0, pt.y)));
  }

  const rimOuter = Math.max(0.14, radii[count - 1] - (grooves[count - 1] || 0));
  const clampedThickness = Math.min(wallThickness, rimOuter * 0.68);
  const rimInner = Math.max(0.06, rimOuter - clampedThickness);
  const rimCenterR = (rimOuter + rimInner) * 0.5;
  const lipRadius = (rimOuter - rimInner) * 0.5;

  for (let s = 1; s <= 12; s++) {
    const angle = (s / 13) * Math.PI;
    const rx = rimCenterR + Math.cos(angle) * lipRadius;
    const ry = height + Math.sin(angle) * Math.min(0.045, lipRadius * 0.72);
    points.push(new THREE.Vector2(rx, ry));
  }
  points.push(new THREE.Vector2(rimInner, height));

  const floorThickness = Math.min(height * 0.14, Math.max(0.08, clampedThickness * 1.1));
  const innerCtrl: THREE.Vector2[] = [];
  for (let i = count - 1; i >= 1; i--) {
    const t = i / (count - 1);
    const y = t * height;
    if (y <= floorThickness) continue;
    const groove = (grooves[i] || 0) * 0.25;
    const innerR = Math.max(0.05, radii[i] - groove - clampedThickness);
    innerCtrl.push(new THREE.Vector2(innerR, y));
  }
  if (innerCtrl.length >= 2) {
    const innerSpline = new THREE.SplineCurve(innerCtrl);
    const sampledInner = innerSpline.getPoints(90);
    for (let i = 1; i < sampledInner.length; i++) {
      points.push(
        new THREE.Vector2(Math.max(0.05, sampledInner[i].x), Math.max(floorThickness, sampledInner[i].y)),
      );
    }
  }

  const baseInnerR = Math.max(0.05, radii[0] - clampedThickness);
  points.push(new THREE.Vector2(baseInnerR, floorThickness));
  points.push(new THREE.Vector2(0, floorThickness));

  const geometry = new THREE.LatheGeometry(points, 256);

  // Remap UVs cleanly onto the outer wall (v: 0..1 bottom to rim)
  const posAttr = geometry.attributes.position;
  const uvAttr = geometry.attributes.uv;
  for (let i = 0; i < posAttr.count; i++) {
    const x = posAttr.getX(i);
    const y = posAttr.getY(i);
    const z = posAttr.getZ(i);
    const r = Math.sqrt(x * x + z * z);
    const angle = Math.atan2(x, z);
    const u = (angle + Math.PI) / (Math.PI * 2);
    const v = THREE.MathUtils.clamp(y / Math.max(0.4, height), 0.01, 0.99);

    const idx = Math.min(count - 1, Math.max(0, Math.round(v * (count - 1))));
    const expectedOuter = Math.max(0.16, radii[idx] - (grooves[idx] || 0));
    if (r < expectedOuter - clampedThickness * 0.55 && y > floorThickness * 0.9) {
      uvAttr.setXY(i, u, 0.02);
    } else {
      uvAttr.setXY(i, u, v);
    }
  }
  uvAttr.needsUpdate = true;
  geometry.computeVertexNormals();
  geometry.computeBoundingBox();
  geometry.computeBoundingSphere();

  return geometry;
}

function sampleRadiusAt(design: VesselDesign, t: number): number {
  const idxFloat = THREE.MathUtils.clamp(t, 0, 1) * (PROFILE_RING_COUNT - 1);
  const i0 = Math.floor(idxFloat);
  const i1 = Math.min(PROFILE_RING_COUNT - 1, i0 + 1);
  const alpha = idxFloat - i0;
  const r0 = design.radii[i0] - (design.grooves[i0] || 0);
  const r1 = design.radii[i1] - (design.grooves[i1] || 0);
  return Math.max(0.16, THREE.MathUtils.lerp(r0, r1, alpha));
}

export function buildAttachmentsGroup(
  design: VesselDesign,
  goldMat: THREE.Material,
  jadeMat: THREE.Material,
  clayMat: THREE.Material,
): THREE.Group {
  const group = new THREE.Group();
  const h = design.height;

  // Handles
  if (design.handles !== 'none') {
    const tLow = 0.42;
    const tHigh = 0.82;
    const rLow = sampleRadiusAt(design, tLow);
    const rHigh = sampleRadiusAt(design, tHigh);
    const yLow = h * tLow;
    const yHigh = h * tHigh;

    const sides = design.handles === 'jug' ? [1] : [-1, 1];
    sides.forEach((side) => {
      if (design.handles === 'jug' || design.handles === 'amphora') {
        const curve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(side * (rHigh - 0.02), yHigh, 0),
          new THREE.Vector3(side * (rHigh + 0.25), yHigh + 0.08, 0),
          new THREE.Vector3(side * (Math.max(rHigh, rLow) + 0.31), (yHigh + yLow) * 0.5, 0),
          new THREE.Vector3(side * (rLow - 0.02), yLow, 0),
        ]);
        const geo = new THREE.TubeGeometry(curve, 24, 0.044, 12, false);
        const mesh = new THREE.Mesh(geo, clayMat);
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        group.add(mesh);
      } else if (design.handles === 'loop') {
        const curve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(side * (rHigh - 0.02), yHigh, 0),
          new THREE.Vector3(side * (rHigh + 0.22), yHigh + 0.16, 0),
          new THREE.Vector3(side * (rLow + 0.18), yLow + 0.04, 0),
          new THREE.Vector3(side * (rLow - 0.02), yLow, 0),
        ]);
        const geo = new THREE.TubeGeometry(curve, 24, 0.036, 12, false);
        const mesh = new THREE.Mesh(geo, clayMat);
        mesh.castShadow = true;
        group.add(mesh);
      } else if (design.handles === 'ring') {
        const rMid = sampleRadiusAt(design, 0.6);
        const yMid = h * 0.6;
        const mount = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 0.07, 14), goldMat);
        mount.rotation.z = Math.PI / 2;
        mount.position.set(side * (rMid + 0.02), yMid, 0);
        group.add(mount);

        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.028, 12, 24), goldMat);
        ring.rotation.y = Math.PI / 2;
        ring.position.set(side * (rMid + 0.12), yMid - 0.11, 0);
        ring.castShadow = true;
        group.add(ring);
      }
    });
  }

  // Gold & Premium Decorations
  if (design.goldDecor.includes('gold-rim')) {
    const rimR = sampleRadiusAt(design, 1);
    const rimGeo = new THREE.TorusGeometry(
      Math.max(0.14, rimR - design.wallThickness * 0.45),
      Math.max(0.024, design.wallThickness * 0.34),
      14,
      64,
    );
    const rimMesh = new THREE.Mesh(rimGeo, goldMat);
    rimMesh.rotation.x = Math.PI / 2;
    rimMesh.position.y = h + 0.012;
    rimMesh.castShadow = true;
    group.add(rimMesh);
  }

  if (design.goldDecor.includes('gold-foot')) {
    const baseR = sampleRadiusAt(design, 0);
    const baseGeo = new THREE.TorusGeometry(baseR + 0.012, 0.036, 14, 64);
    const baseMesh = new THREE.Mesh(baseGeo, goldMat);
    baseMesh.rotation.x = Math.PI / 2;
    baseMesh.position.y = 0.032;
    baseMesh.castShadow = true;
    group.add(baseMesh);
  }

  if (design.goldDecor.includes('kintsugi-band')) {
    const rBelly = sampleRadiusAt(design, 0.5);
    const bandGeo = new THREE.TorusGeometry(rBelly + 0.008, 0.018, 10, 64);
    const bandMesh = new THREE.Mesh(bandGeo, goldMat);
    bandMesh.rotation.x = Math.PI / 2;
    bandMesh.position.y = h * 0.5;
    group.add(bandMesh);
  }

  if (design.goldDecor.includes('gem-seal')) {
    const rFront = sampleRadiusAt(design, 0.58);
    const yFront = h * 0.58;
    const seal = new THREE.Group();
    seal.position.set(0, yFront, rFront + 0.01);
    const bezel = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.022, 10, 24), goldMat);
    const cabochon = new THREE.Mesh(new THREE.SphereGeometry(0.095, 16, 14), jadeMat);
    cabochon.scale.set(1, 1, 0.45);
    seal.add(bezel, cabochon);
    group.add(seal);
  }

  return group;
}

function drawPatternMotif(
  ctx: CanvasRenderingContext2D,
  patternId: PatternId,
  cx: number,
  cy: number,
  size: number,
  color: string,
  customGrid?: number[][],
) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = Math.max(2.4, size * 0.1);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const s = size;

  switch (patternId) {
    case 'wave': {
      ctx.beginPath();
      for (let i = -2; i <= 2; i++) {
        const x0 = i * s * 0.34;
        if (i === -2) ctx.moveTo(x0, 0);
        else ctx.quadraticCurveTo(x0 - s * 0.17, i % 2 === 0 ? -s * 0.28 : s * 0.28, x0, 0);
      }
      ctx.stroke();
      break;
    }
    case 'leaf': {
      ctx.beginPath();
      ctx.moveTo(0, s * 0.48);
      ctx.quadraticCurveTo(-s * 0.42, 0, 0, -s * 0.52);
      ctx.quadraticCurveTo(s * 0.42, 0, 0, s * 0.48);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, s * 0.48);
      ctx.lineTo(0, -s * 0.42);
      ctx.stroke();
      break;
    }
    case 'blossom': {
      for (let p = 0; p < 5; p++) {
        ctx.save();
        ctx.rotate((p * Math.PI * 2) / 5);
        ctx.beginPath();
        ctx.ellipse(0, -s * 0.28, s * 0.14, s * 0.22, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      break;
    }
    case 'diamond': {
      ctx.beginPath();
      ctx.moveTo(0, -s * 0.48);
      ctx.lineTo(s * 0.38, 0);
      ctx.lineTo(0, s * 0.48);
      ctx.lineTo(-s * 0.38, 0);
      ctx.closePath();
      ctx.stroke();
      break;
    }
    case 'arch': {
      ctx.beginPath();
      ctx.arc(0, s * 0.1, s * 0.38, Math.PI, 0);
      ctx.lineTo(s * 0.38, s * 0.45);
      ctx.moveTo(-s * 0.38, s * 0.1);
      ctx.lineTo(-s * 0.38, s * 0.45);
      ctx.stroke();
      break;
    }
    case 'stripes': {
      ctx.fillRect(-s * 0.22, -s * 0.6, s * 0.44, s * 1.2);
      break;
    }
    case 'swirl': {
      ctx.beginPath();
      ctx.moveTo(-s * 0.36, s * 0.58);
      ctx.lineTo(s * 0.12, -s * 0.58);
      ctx.lineTo(s * 0.46, -s * 0.58);
      ctx.lineTo(-s * 0.02, s * 0.58);
      ctx.closePath();
      ctx.fill();
      break;
    }
    case 'checker': {
      const sq = s * 0.46;
      ctx.fillRect(-sq, -sq, sq, sq);
      ctx.fillRect(0, 0, sq, sq);
      break;
    }
    case 'scallop': {
      ctx.beginPath();
      ctx.arc(0, -s * 0.18, s * 0.38, 0, Math.PI);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.arc(0, s * 0.22, s * 0.28, 0, Math.PI);
      ctx.stroke();
      break;
    }
    case 'moon': {
      ctx.beginPath();
      ctx.arc(0, 0, s * 0.42, 0.35, Math.PI * 2 - 0.35);
      ctx.arc(s * 0.18, 0, s * 0.34, Math.PI * 2 - 0.5, 0.5, true);
      ctx.closePath();
      ctx.fill();
      break;
    }
    case 'sunburst': {
      ctx.beginPath();
      ctx.arc(0, 0, s * 0.22, 0, Math.PI * 2);
      ctx.fill();
      for (let r = 0; r < 8; r++) {
        const a = (r * Math.PI) / 4;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * s * 0.3, Math.sin(a) * s * 0.3);
        ctx.lineTo(Math.cos(a) * s * 0.5, Math.sin(a) * s * 0.5);
        ctx.stroke();
      }
      break;
    }
    case 'star': {
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const rad = i % 2 === 0 ? s * 0.48 : s * 0.18;
        const a = (i * Math.PI) / 4;
        if (i === 0) ctx.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
        else ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
      }
      ctx.closePath();
      ctx.fill();
      break;
    }
    case 'deco': {
      [0.48, 0.32, 0.16].forEach((k) => {
        ctx.beginPath();
        ctx.arc(0, s * 0.3, s * k, Math.PI, 0);
        ctx.stroke();
      });
      break;
    }
    case 'herringbone': {
      [-0.25, 0.05, 0.35].forEach((off) => {
        ctx.beginPath();
        ctx.moveTo(-s * 0.42, (off + 0.18) * s);
        ctx.lineTo(0, off * s);
        ctx.lineTo(s * 0.42, (off + 0.18) * s);
        ctx.stroke();
      });
      break;
    }
    case 'spiral': {
      ctx.beginPath();
      for (let t = 0; t < Math.PI * 4.5; t += 0.25) {
        const rad = (t / (Math.PI * 4.5)) * s * 0.46;
        const px = Math.cos(t) * rad;
        const py = Math.sin(t) * rad;
        if (t === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
      break;
    }
    case 'lotus': {
      ctx.beginPath();
      ctx.moveTo(0, s * 0.44);
      ctx.quadraticCurveTo(-s * 0.24, -s * 0.05, 0, -s * 0.5);
      ctx.quadraticCurveTo(s * 0.24, -s * 0.05, 0, s * 0.44);
      ctx.fill();
      [-1, 1].forEach((dir) => {
        ctx.beginPath();
        ctx.moveTo(0, s * 0.44);
        ctx.quadraticCurveTo(dir * s * 0.46, 0, dir * s * 0.5, -s * 0.3);
        ctx.quadraticCurveTo(dir * s * 0.18, -s * 0.1, 0, s * 0.44);
        ctx.stroke();
      });
      break;
    }
    case 'custom': {
      if (customGrid && customGrid.length > 0) {
        const rows = customGrid.length;
        const cols = customGrid[0].length;
        const cell = (s * 1.1) / Math.max(rows, cols);
        const startX = -(cols * cell) / 2;
        const startY = -(rows * cell) / 2;
        for (let r = 0; r < rows; r++) {
          for (let c = 0; c < cols; c++) {
            if (customGrid[r][c]) {
              ctx.fillRect(startX + c * cell, startY + r * cell, cell * 0.92, cell * 0.92);
            }
          }
        }
      }
      break;
    }
  }
  ctx.restore();
}

export function renderVesselTextures(
  design: VesselDesign,
  albedoCanvas: HTMLCanvasElement,
  bumpCanvas: HTMLCanvasElement,
  roughnessCanvas?: HTMLCanvasElement,
) {
  const w = albedoCanvas.width;
  const h = albedoCanvas.height;
  const ctx = albedoCanvas.getContext('2d');
  const bctx = bumpCanvas.getContext('2d');
  const rctx = roughnessCanvas?.getContext('2d') ?? null;
  if (!ctx || !bctx) return;

  const clay = STUDIO_CLAYS.find((c) => c.id === design.clayId) ?? STUDIO_CLAYS[0];
  const baseColor = design.fired ? clay.firedHex : clay.wetHex;

  ctx.fillStyle = baseColor;
  ctx.fillRect(0, 0, w, h);

  // Calibrated PBR Base Roughness Map (0 = mirror gloss, 255 = pure matte)
  const baseRoughByte = !design.fired
    ? Math.round(THREE.MathUtils.clamp((clay.roughness - design.moisture * 0.16) * 255, 160, 236))
    : design.finish === 'matte'
    ? 226
    : design.finish === 'satin'
    ? 124
    : design.finish === 'gloss'
    ? 38
    : design.finish === 'celadon'
    ? 48
    : 56;
  if (rctx) {
    rctx.fillStyle = `rgb(${baseRoughByte},${baseRoughByte},${baseRoughByte})`;
    rctx.fillRect(0, 0, w, h);
  }

  // Gentle earthen moisture darkening
  if (!design.fired && design.moisture > 0.25) {
    ctx.fillStyle = `rgba(38, 28, 18, ${(design.moisture - 0.25) * 0.14})`;
    ctx.fillRect(0, 0, w, h);
  }

  bctx.fillStyle = '#808080';
  bctx.fillRect(0, 0, w, h);

  // 4K Continuous Wheel-Throwing Ridges + Micro-Striations
  const texScale = h / 512;
  const ridgeStep = h >= 2048 ? 2 : 1;
  const ringFreq = (Math.PI * 2 * 138) / h;
  const microFreq = (Math.PI * 2 * 390) / h;
  for (let y = 0; y < h; y += ridgeStep) {
    const wave =
      Math.sin(y * ringFreq) +
      0.34 * Math.sin(y * ringFreq * 0.37 + 0.8) +
      0.22 * Math.sin(y * microFreq + 0.3);
    const shade = wave * 12;
    ctx.fillStyle = shade > 0 ? 'rgba(246,232,210,0.042)' : 'rgba(24,16,10,0.072)';
    ctx.fillRect(0, y, w, ridgeStep);

    const bVal = Math.max(16, Math.min(242, Math.round(128 + shade * 2.5)));
    bctx.fillStyle = `rgb(${bVal},${bVal},${bVal})`;
    bctx.fillRect(0, y, w, ridgeStep);

    if (rctx) {
      const rVal = Math.max(24, Math.min(245, Math.round(baseRoughByte - wave * (design.fired ? 10 : 18))));
      rctx.fillStyle = `rgb(${rVal},${rVal},${rVal})`;
      rctx.fillRect(0, y, w, ridgeStep);
    }
  }

  // Subtle natural mineral soil grain & fine earth flecks
  const speckCount = clay.speckled ? 1400 : 2400;
  for (let i = 0; i < speckCount; i++) {
    const sx = ((i * 197) % 1009) * (w / 1009);
    const sy = ((i * 313) % 509) * (h / 509);
    const sz = (clay.speckled ? 1.8 : 1.05) * texScale;
    ctx.fillStyle = clay.speckled
      ? 'rgba(42, 34, 28, 0.38)'
      : i % 3 === 0
      ? 'rgba(218, 198, 168, 0.068)'
      : 'rgba(52, 38, 24, 0.11)';
    ctx.fillRect(sx, sy, sz, sz);
    if (rctx && i % 2 === 0) {
      rctx.fillStyle = 'rgba(235, 235, 235, 0.12)';
      rctx.fillRect(sx, sy, sz, sz);
    }
  }

  // Crackle celadon micro-veins
  if (design.fired && design.finish === 'celadon') {
    ctx.strokeStyle = 'rgba(30, 50, 44, 0.18)';
    ctx.lineWidth = Math.max(1, texScale * 0.75);
    for (let i = 0; i < 42; i++) {
      const x0 = (i * 173) % w;
      const y0 = (i * 97) % h;
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.lineTo(x0 + ((i % 5) - 2) * 28 * texScale, y0 + 36 * texScale);
      ctx.stroke();
    }
  }

  // Carved grooves shading, bump & matte recess
  design.grooves.forEach((depth, idx) => {
    if (depth > 0.01) {
      const y = h - (idx / (PROFILE_RING_COUNT - 1)) * h;
      const bandH = h / PROFILE_RING_COUNT;
      ctx.fillStyle = `rgba(18, 12, 8, ${Math.min(0.42, depth * 2.4)})`;
      ctx.fillRect(0, y - bandH * 0.5, w, bandH);
      bctx.fillStyle = `rgba(28, 28, 28, ${Math.min(0.85, depth * 5)})`;
      bctx.fillRect(0, y - bandH * 0.4, w, bandH * 0.8);
      if (rctx) {
        rctx.fillStyle = 'rgba(236, 236, 236, 0.55)';
        rctx.fillRect(0, y - bandH * 0.4, w, bandH * 0.8);
      }
    }
  });

  // Paint strokes (smooth wheel bands blend softly vertically + glossy glaze roughness)
  design.paintStrokes.forEach((stroke) => {
    const py = (1 - stroke.v) * h;
    const px = stroke.u * w;
    const radiusPx = Math.max(8, stroke.radius * h * 0.54);
    const drawColor = stroke.tool === 'erase' ? baseColor : stroke.color;

    ctx.save();
    ctx.globalAlpha = stroke.tool === 'erase' ? 1 : stroke.opacity;
    ctx.fillStyle = drawColor;

    if (rctx) {
      rctx.save();
      rctx.globalAlpha = stroke.tool === 'erase' ? 1 : stroke.opacity * 0.9;
      rctx.fillStyle = stroke.tool === 'erase' ? `rgb(${baseRoughByte},${baseRoughByte},${baseRoughByte})` : 'rgb(36,36,36)';
    }

    if (stroke.tool === 'band') {
      const grad = ctx.createLinearGradient(0, py - radiusPx * 0.72, 0, py + radiusPx * 0.72);
      grad.addColorStop(0, 'rgba(0,0,0,0)');
      grad.addColorStop(0.24, drawColor);
      grad.addColorStop(0.76, drawColor);
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, py - radiusPx * 0.72, w, radiusPx * 1.44);
      if (rctx) {
        rctx.fillRect(0, py - radiusPx * 0.52, w, radiusPx * 1.04);
      }
    } else if (stroke.tool === 'liner') {
      const bandThick = Math.max(4, radiusPx * 0.34);
      ctx.fillRect(0, py - bandThick * 0.5, w, bandThick);
      if (rctx) rctx.fillRect(0, py - bandThick * 0.5, w, bandThick);
    } else if (stroke.tool === 'gradient') {
      const grad = ctx.createLinearGradient(0, py - radiusPx * 1.4, 0, py + radiusPx * 1.4);
      grad.addColorStop(0, 'rgba(0,0,0,0)');
      grad.addColorStop(0.5, drawColor);
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, py - radiusPx * 1.4, w, radiusPx * 2.8);
      if (rctx) rctx.fillRect(0, py - radiusPx * 0.85, w, radiusPx * 1.7);
    } else if (stroke.tool === 'spatter') {
      for (let k = 0; k < 14; k++) {
        const seed = (stroke.u * 1000 + k * 73) % 1;
        const seed2 = (stroke.v * 1000 + k * 41) % 1;
        const ox = (seed - 0.5) * radiusPx * 2.6;
        const oy = (seed2 - 0.5) * radiusPx * 2.0;
        const dotR = (2 + (k % 4) * 1.5) * texScale;
        [-w, 0, w].forEach((wrap) => {
          ctx.beginPath();
          ctx.arc(px + wrap + ox, py + oy, dotR, 0, Math.PI * 2);
          ctx.fill();
          if (rctx) {
            rctx.beginPath();
            rctx.arc(px + wrap + ox, py + oy, dotR, 0, Math.PI * 2);
            rctx.fill();
          }
        });
      }
    } else {
      [-w, 0, w].forEach((wrap) => {
        ctx.beginPath();
        ctx.arc(px + wrap, py, radiusPx, 0, Math.PI * 2);
        ctx.fill();
        if (rctx) {
          rctx.beginPath();
          rctx.arc(px + wrap, py, radiusPx, 0, Math.PI * 2);
          rctx.fill();
        }
      });
    }
    ctx.restore();
    if (rctx) rctx.restore();
  });

  // Patterns & Custom Stamps (raised relief + crisp glaze contrast)
  design.stamps.forEach((stamp) => {
    const py = (1 - stamp.v) * h;
    const px = stamp.u * w;
    const motifSize = 26 * stamp.scale * texScale;

    if (stamp.patternId === 'stripes' || stamp.patternId === 'swirl') {
      const cols = stamp.isBand ? 14 : 6;
      const rows = stamp.isBand ? 8 : 3;
      const stepX = w / cols;
      const stepY = h / rows;
      for (let r = 0; r < rows; r++) {
        const yPos = stamp.isBand ? (r + 0.5) * stepY : py;
        const shiftX = stamp.patternId === 'swirl' ? r * (stepX * 0.42) : 0;
        for (let c = -2; c <= cols + 2; c++) {
          const xPos = c * stepX + shiftX;
          if (!stamp.isBand && Math.abs(xPos - px) > w * 0.25) continue;
          drawPatternMotif(ctx, stamp.patternId, xPos, yPos, stepY * 0.95, stamp.color);
          drawPatternMotif(bctx, stamp.patternId, xPos, yPos, stepY * 0.95, '#E4E4E4');
          if (rctx) drawPatternMotif(rctx, stamp.patternId, xPos, yPos, stepY * 0.95, '#2A2A2A');
        }
      }
    } else if (stamp.isBand) {
      const count = 12;
      for (let k = 0; k < count; k++) {
        const x = ((k + 0.5) / count) * w;
        drawPatternMotif(ctx, stamp.patternId, x, py, motifSize, stamp.color, stamp.customGrid);
        drawPatternMotif(bctx, stamp.patternId, x, py, motifSize, '#E4E4E4', stamp.customGrid);
        if (rctx) drawPatternMotif(rctx, stamp.patternId, x, py, motifSize, '#2A2A2A', stamp.customGrid);
      }
    } else {
      [-w, 0, w].forEach((wrap) => {
        drawPatternMotif(
          ctx,
          stamp.patternId,
          px + wrap,
          py,
          motifSize * 1.15,
          stamp.color,
          stamp.customGrid,
        );
        drawPatternMotif(
          bctx,
          stamp.patternId,
          px + wrap,
          py,
          motifSize * 1.15,
          '#E6E6E6',
          stamp.customGrid,
        );
        if (rctx) {
          drawPatternMotif(
            rctx,
            stamp.patternId,
            px + wrap,
            py,
            motifSize * 1.15,
            '#2A2A2A',
            stamp.customGrid,
          );
        }
      });
    }
  });

  // Preserve subtle horizontal throwing ridge sheen over painted bands
  if (design.paintStrokes.length > 0) {
    for (let y = 0; y < h; y += Math.max(2, Math.round(texScale * 1.6))) {
      const shade = Math.sin(y * ringFreq);
      ctx.fillStyle = shade > 0 ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.04)';
      ctx.fillRect(0, y, w, Math.max(1, texScale));
    }
  }
}

export function calculateCraftScore(design: VesselDesign): number {
  let score = 64;
  const minR = Math.min(...design.radii);
  const maxR = Math.max(...design.radii);
  if (maxR - minR > 0.2) score += 6;
  const grooves = design.grooves.filter((g) => g > 0.015).length;
  score += Math.min(7, grooves * 2);
  score += Math.min(8, design.paintStrokes.length * 2);
  score += Math.min(8, design.stamps.length * 3);
  if (design.handles !== 'none') score += 4;
  score += Math.min(6, design.goldDecor.length * 2);
  if (design.fired) score += 5;
  return Math.min(99, Math.round(score));
}

export function evaluateCareerMatch(
  design: VesselDesign,
  stage: CareerStage,
): { accuracy: number; stars: number } {
  let totalDiff = 0;
  for (let i = 0; i < PROFILE_RING_COUNT; i++) {
    totalDiff += Math.abs((design.radii[i] || 0.5) - (stage.targetRadii[i] || 0.5));
  }
  const avgDiff = totalDiff / PROFILE_RING_COUNT;
  const heightDiff = Math.abs(design.height - stage.targetHeight);
  let accuracy = Math.round(Math.max(45, 100 - avgDiff * 110 - heightDiff * 18));
  if (stage.requiredFinish && design.finish === stage.requiredFinish) {
    accuracy = Math.min(99, accuracy + 6);
  }
  const stars = accuracy >= 88 ? 3 : accuracy >= 74 ? 2 : 1;
  return { accuracy, stars };
}

export function evaluateOrderMatch(design: VesselDesign, order: CustomerOrder): number {
  let score = 70;
  if (design.category === order.category) score += 12;
  if (design.finish === order.preferredFinish) score += 10;
  if (design.paintStrokes.length > 0) score += 4;
  if (!order.preferredPattern || design.stamps.some((s) => s.patternId === order.preferredPattern)) {
    score += 4;
  }
  return Math.min(99, score);
}
