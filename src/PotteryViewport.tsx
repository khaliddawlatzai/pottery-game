import React, {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
} from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { PROFILE_RING_COUNT, STUDIO_CLAYS } from '../data/studioCatalog';
import {
  BrushTool,
  PaintStroke,
  PatternId,
  PatternStamp,
  SculptTool,
  VesselDesign,
} from '../types/pottery';
import {
  buildAttachmentsGroup,
  buildVesselGeometry,
  renderVesselTextures,
} from '../utils/potteryGeometry';
import { soundEngine } from '../utils/soundEngine';

export interface PotteryViewportHandle {
  captureSnapshot: () => string | undefined;
  setCameraPreset: (preset: 'front' | 'rim' | 'detail') => void;
}

interface PotteryViewportProps {
  design: VesselDesign;
  studioPhase: 'workshop' | 'painting' | 'patterns';
  sculptTool: SculptTool;
  brushTool: BrushTool;
  wheelSpeed: number;
  brushColor: string;
  brushSize: number;
  brushOpacity: number;
  activePatternId: PatternId | null;
  stampBandMode: boolean;
  customStampGrid: number[][];
  isFiring: boolean;
  firingProgress: number;
  graphicsQuality: 'high' | 'balanced';
  targetGuideRadii?: number[];
  targetGuideHeight?: number;
  onUpdateClay: (
    radii: number[],
    grooves: number[],
    height: number,
    wallThickness: number,
    moisture: number,
  ) => void;
  onAddPaintStroke: (stroke: PaintStroke) => void;
  onAddStamp: (stamp: PatternStamp) => void;
}

// Reusable math objects outside animation loop (zero GC)
const _ndc = new THREE.Vector2();
const _raycaster = new THREE.Raycaster();
const _targetCamPos = new THREE.Vector3();
const _targetLookAt = new THREE.Vector3();
const _frontCamPos = new THREE.Vector3(0, 1.72, 4.18);
const _frontLookAt = new THREE.Vector3(0, 1.04, 0);

function createBatTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 2048;
  canvas.height = 2048;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(1024, 1024, 60, 1024, 1024, 1024);
  grad.addColorStop(0, '#6E6150');
  grad.addColorStop(0.55, '#81725E');
  grad.addColorStop(0.92, '#645848');
  grad.addColorStop(1, '#4C4236');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 2048, 2048);

  for (let r = 80; r < 990; r += 36) {
    ctx.strokeStyle = r % 72 === 0 ? 'rgba(48, 40, 30, 0.24)' : 'rgba(236, 226, 208, 0.14)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(1024, 1024, r, 0, Math.PI * 2);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  return tex;
}

function createPaintSplatterBatTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 2048;
  canvas.height = 2048;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(1024, 1024, 80, 1024, 1024, 1024);
  grad.addColorStop(0, '#D4CCBA');
  grad.addColorStop(1, '#B3AA95');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 2048, 2048);

  const splatters = ['#48BA34', '#E52E24', '#F4CF43', '#1525D4', '#EC2F96', '#7A1CD8', '#1CA39E', '#8F4D26'];
  for (let i = 0; i < 160; i++) {
    const ang = ((i * 137.5) % 360) * (Math.PI / 180);
    const dist = 280 + ((i * 179) % 710);
    const x = 1024 + Math.cos(ang) * dist;
    const y = 1024 + Math.sin(ang) * dist;
    const r = 18 + ((i * 53) % 62);
    ctx.save();
    ctx.globalAlpha = 0.55 + ((i % 4) * 0.1);
    ctx.fillStyle = splatters[i % splatters.length];
    ctx.beginPath();
    ctx.ellipse(x, y, r, r * (0.65 + (i % 3) * 0.25), ang, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  return tex;
}

function createMarbleBatTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 2048;
  canvas.height = 2048;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(1024, 1024, 120, 1024, 1024, 1024);
  grad.addColorStop(0, '#1B4947');
  grad.addColorStop(0.65, '#123332');
  grad.addColorStop(1, '#0C2122');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 2048, 2048);

  // Polished emerald-jade marble veining
  for (let i = 0; i < 48; i++) {
    ctx.strokeStyle = i % 3 === 0 ? 'rgba(182, 232, 224, 0.24)' : 'rgba(64, 152, 140, 0.2)';
    ctx.lineWidth = 3 + (i % 4) * 3.5;
    ctx.beginPath();
    const y0 = (i * 94) % 2048;
    ctx.moveTo(0, y0);
    ctx.bezierCurveTo(640, (y0 + 360) % 2048, 1360, (y0 + 1240) % 2048, 2048, (y0 + 680) % 2048);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  return tex;
}

function createDarkSpotlightBackdropTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 2048;
  canvas.height = 2048;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(1024, 1080, 80, 1024, 1040, 1240);
  grad.addColorStop(0, '#123859');
  grad.addColorStop(0.45, '#071B2E');
  grad.addColorStop(0.82, '#020912');
  grad.addColorStop(1, '#000000');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 2048, 2048);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createBenchTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#B88D5B';
  ctx.fillRect(0, 0, 512, 512);
  // Carved sandstone slab seams & desert flecks
  ctx.strokeStyle = 'rgba(72, 48, 26, 0.25)';
  ctx.lineWidth = 3;
  for (let y = 0; y < 512; y += 128) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(512, y);
    ctx.stroke();
    for (let x = (y % 256 === 0 ? 0 : 64); x < 512; x += 128) {
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x, y + 128);
      ctx.stroke();
    }
  }
  for (let i = 0; i < 420; i++) {
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,235,195,0.08)' : 'rgba(60,38,20,0.08)';
    ctx.fillRect((i * 137) % 512, (i * 251) % 512, 3, 3);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  return tex;
}

function createContactShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(128, 128, 18, 128, 128, 128);
  grad.addColorStop(0, 'rgba(8, 10, 6, 0.84)');
  grad.addColorStop(0.45, 'rgba(8, 10, 6, 0.36)');
  grad.addColorStop(1, 'rgba(8, 10, 6, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);
  return new THREE.CanvasTexture(canvas);
}

function createGreenBokehBackdropTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 2048;
  canvas.height = 2048;
  const ctx = canvas.getContext('2d')!;

  // Sunlit bright lime-moss left fading to rich dark emerald forest green right (Ultra HD smooth bokeh)
  const bgGrad = ctx.createLinearGradient(0, 0, 2048, 1920);
  bgGrad.addColorStop(0, '#5A8D28');
  bgGrad.addColorStop(0.45, '#2F5D20');
  bgGrad.addColorStop(0.78, '#1B4318');
  bgGrad.addColorStop(1, '#102C11');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, 2048, 2048);

  const bokehSpecs = [
    { x: 190, y: 300, r: 440, c: 'rgba(182, 232, 92, 0.38)' },
    { x: 440, y: 620, r: 350, c: 'rgba(148, 212, 74, 0.28)' },
    { x: 220, y: 1080, r: 420, c: 'rgba(128, 198, 66, 0.26)' },
    { x: 360, y: 1620, r: 480, c: 'rgba(154, 216, 86, 0.24)' },
    { x: 920, y: 360, r: 380, c: 'rgba(104, 168, 56, 0.22)' },
    { x: 1560, y: 440, r: 360, c: 'rgba(48, 114, 42, 0.22)' },
    { x: 1780, y: 980, r: 390, c: 'rgba(72, 146, 52, 0.2)' },
    { x: 1680, y: 1640, r: 460, c: 'rgba(110, 178, 72, 0.24)' },
    { x: 300, y: 180, r: 156, c: 'rgba(226, 248, 152, 0.3)' },
    { x: 540, y: 420, r: 130, c: 'rgba(210, 242, 134, 0.24)' },
  ];

  bokehSpecs.forEach((b) => {
    const g = ctx.createRadialGradient(b.x, b.y, b.r * 0.08, b.x, b.y, b.r);
    g.addColorStop(0, b.c);
    g.addColorStop(0.65, b.c.replace(/0\.\d+\)/, '0.09)'));
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
    ctx.fill();
  });

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export const PotteryViewport = forwardRef<PotteryViewportHandle, PotteryViewportProps>(
  function PotteryViewport(props, ref) {
    const mountRef = useRef<HTMLDivElement | null>(null);
    const [contextLost, setContextLost] = useState(false);

    const propsRef = useRef(props);
    propsRef.current = props;

    const threeRef = useRef<{
      renderer: THREE.WebGLRenderer;
      scene: THREE.Scene;
      camera: THREE.PerspectiveCamera;
      controls: OrbitControls;
      turntableGroup: THREE.Group;
      vesselMesh: THREE.Mesh<THREE.BufferGeometry, THREE.MeshPhysicalMaterial>;
      attachmentsGroup: THREE.Group;
      guideMesh: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>;
      proxyMesh: THREE.Mesh;
      kilnLight: THREE.PointLight;
      sprayPoints: THREE.Points<THREE.BufferGeometry, THREE.PointsMaterial>;
      sprayVelocities: Float32Array;
      sprayActiveUntil: number;
      sprayHeight: number;
      albedoCanvas: HTMLCanvasElement;
      bumpCanvas: HTMLCanvasElement;
      roughnessCanvas: HTMLCanvasElement;
      albedoTex: THREE.CanvasTexture;
      bumpTex: THREE.CanvasTexture;
      roughnessTex: THREE.CanvasTexture;
      isSoftwareGl: boolean;
      goldMaterial: THREE.MeshPhysicalMaterial;
      jadeMaterial: THREE.MeshPhysicalMaterial;
      clayAuxMaterial: THREE.MeshPhysicalMaterial;
      batMat: THREE.MeshStandardMaterial;
      batTex: THREE.CanvasTexture;
      paintSplatterBatTex: THREE.CanvasTexture;
      marbleBatTex: THREE.CanvasTexture;
      greenBgTex: THREE.CanvasTexture;
      darkBgTex: THREE.CanvasTexture;
      oasisFloor: THREE.Mesh;
      bench: THREE.Mesh;
      wheelBaseGroup: THREE.Group;
      camPresetActive: boolean;
      camDest: THREE.Vector3;
      lookDest: THREE.Vector3;
    } | null>(null);

    useImperativeHandle(ref, () => ({
      captureSnapshot: () => {
        const t = threeRef.current;
        if (!t) return undefined;
        const prevGuide = t.guideMesh.visible;
        const prevRot = t.turntableGroup.rotation.y;
        t.guideMesh.visible = false;
        t.turntableGroup.rotation.y = 0.25;
        t.renderer.render(t.scene, t.camera);
        const url = t.renderer.domElement.toDataURL('image/jpeg', 0.88);
        t.turntableGroup.rotation.y = prevRot;
        t.guideMesh.visible = prevGuide;
        return url;
      },
      setCameraPreset: (preset) => {
        const t = threeRef.current;
        if (!t) return;
        t.camPresetActive = true;
        if (preset === 'front') {
          t.camDest.copy(_frontCamPos);
          t.lookDest.copy(_frontLookAt);
        } else if (preset === 'rim') {
          t.camDest.set(0, 3.85, 3.1);
          t.lookDest.set(0, 1.35, 0);
        } else {
          t.camDest.set(1.6, 1.55, 2.85);
          t.lookDest.set(0, 1.1, 0);
        }
      },
    }));

    useEffect(() => {
      const container = mountRef.current;
      if (!container) return;

      const isSoftwareGl = (() => {
        const probe = document.createElement('canvas').getContext('webgl2');
        if (!probe) return true;
        const ext = probe.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : probe.RENDERER;
        const gpu = String(probe.getParameter(param));
        probe.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      })();

      let renderer: THREE.WebGLRenderer;
      try {
        renderer = new THREE.WebGLRenderer({
          antialias: !isSoftwareGl,
          powerPreference: 'high-performance',
        });
      } catch {
        setContextLost(true);
        return;
      }

      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.04;
      const maxDpr = propsRef.current.graphicsQuality === 'high' ? 4 : 1.5;
      renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, maxDpr));
      renderer.shadowMap.enabled = !isSoftwareGl;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      const maxTexSize = renderer.capabilities.maxTextureSize || 2048;
      const shadowRes = !isSoftwareGl && propsRef.current.graphicsQuality === 'high' ? Math.min(4096, maxTexSize) : 1024;

      const width = container.clientWidth || window.innerWidth;
      const height = container.clientHeight || window.innerHeight;
      renderer.setSize(width, height);
      renderer.domElement.style.display = 'block';
      renderer.domElement.style.width = '100%';
      renderer.domElement.style.height = '100%';
      renderer.domElement.style.touchAction = 'none';
      container.appendChild(renderer.domElement);

      const handleContextLost = (e: Event) => {
        e.preventDefault();
        setContextLost(true);
      };
      const handleContextRestored = () => setContextLost(false);
      renderer.domElement.addEventListener('webglcontextlost', handleContextLost);
      renderer.domElement.addEventListener('webglcontextrestored', handleContextRestored);

      // Calm Sunlit Green Oasis Focus Backdrop (default for Clay & Color Painting)
      const scene = new THREE.Scene();
      const greenBgTex = createGreenBokehBackdropTexture();
      const darkBgTex = createDarkSpotlightBackdropTexture();
      scene.background = greenBgTex;
      scene.fog = new THREE.FogExp2(0x1f4d24, 0.022);

      const pmrem = new THREE.PMREMGenerator(renderer);
      scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
      scene.environmentIntensity = 0.78;
      pmrem.dispose();

      const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 120);
      camera.position.copy(_frontCamPos);

      const controls = new OrbitControls(camera, renderer.domElement);
      controls.target.copy(_frontLookAt);
      controls.enableDamping = !isSoftwareGl;
      controls.dampingFactor = 0.07;
      controls.enablePan = false;
      controls.minDistance = 1.8;
      controls.maxDistance = 10.5;
      controls.minPolarAngle = 0.18;
      controls.maxPolarAngle = Math.PI * 0.52;

      // Ultra HD Natural Daylight & Sunlit Green Foliage Rim Lighting
      const hemi = new THREE.HemisphereLight(0xf3efe2, 0x3b3123, 0.85);
      scene.add(hemi);

      const keyLight = new THREE.DirectionalLight(0xfff4e0, 1.88);
      keyLight.position.set(-4.2, 5.4, 5.2);
      keyLight.castShadow = !isSoftwareGl;
      keyLight.shadow.mapSize.set(shadowRes, shadowRes);
      keyLight.shadow.camera.near = 1;
      keyLight.shadow.camera.far = 24;
      keyLight.shadow.camera.left = -4.5;
      keyLight.shadow.camera.right = 4.5;
      keyLight.shadow.camera.top = 4.5;
      keyLight.shadow.camera.bottom = -4.5;
      keyLight.shadow.bias = -0.0004;
      keyLight.shadow.normalBias = 0.015;
      keyLight.shadow.radius = 2.2;
      scene.add(keyLight);

      const rimLight = new THREE.DirectionalLight(0xd9f29b, 1.65);
      rimLight.position.set(4.5, 4.4, -3.8);
      scene.add(rimLight);

      const bounceLight = new THREE.DirectionalLight(0x9ac474, 0.48);
      bounceLight.position.set(3.8, 0.8, 2.8);
      scene.add(bounceLight);

      const kilnLight = new THREE.PointLight(0xff6b1a, 0, 8, 1.8);
      kilnLight.position.set(0, 1.35, 2.1);
      scene.add(kilnLight);

      const oasisFloorMat = new THREE.MeshStandardMaterial({
        color: 0x264f27,
        roughness: 0.94,
        metalness: 0.02,
      });
      const oasisFloor = new THREE.Mesh(new THREE.CircleGeometry(65, 48), oasisFloorMat);
      oasisFloor.rotation.x = -Math.PI / 2;
      oasisFloor.position.y = -1.35;
      oasisFloor.receiveShadow = true;
      oasisFloor.visible = false;
      scene.add(oasisFloor);

      const benchTex = createBenchTexture();
      benchTex.anisotropy = renderer.capabilities.getMaxAnisotropy();
      const benchMat = new THREE.MeshStandardMaterial({
        map: benchTex,
        roughness: 0.78,
        metalness: 0.04,
      });
      const bench = new THREE.Mesh(new THREE.CylinderGeometry(5.6, 5.9, 0.52, 64), benchMat);
      bench.position.y = -0.88;
      bench.receiveShadow = true;
      bench.visible = false;
      scene.add(bench);

      const terraceGoldMat = new THREE.MeshStandardMaterial({
        color: 0xd4af37,
        roughness: 0.24,
        metalness: 0.88,
      });
      const terraceLapisMat = new THREE.MeshStandardMaterial({
        color: 0x242a2e,
        roughness: 0.4,
        metalness: 0.25,
      });
      const terraceTurquoiseMat = new THREE.MeshStandardMaterial({
        color: 0x3b4448,
        roughness: 0.32,
        metalness: 0.22,
      });

      // Contact Shadow beneath wheel
      const contactShadow = new THREE.Mesh(
        new THREE.PlaneGeometry(3.6, 3.6),
        new THREE.MeshBasicMaterial({
          map: createContactShadowTexture(),
          transparent: true,
          depthWrite: false,
          opacity: 0.55,
        }),
      );
      contactShadow.rotation.x = -Math.PI / 2;
      contactShadow.position.y = -0.6;
      scene.add(contactShadow);

      // --- Clean Minimalist Pottery Wheel Base (matches Screenshot 1-4 pedestals) ---
      const wheelBaseGroup = new THREE.Group();
      scene.add(wheelBaseGroup);

      const housing = new THREE.Mesh(new THREE.CylinderGeometry(1.16, 1.32, 0.38, 48), terraceLapisMat);
      housing.position.y = -0.43;
      housing.receiveShadow = true;
      wheelBaseGroup.add(housing);

      const splashPan = new THREE.Mesh(new THREE.TorusGeometry(1.22, 0.065, 14, 48), terraceTurquoiseMat);
      splashPan.rotation.x = Math.PI / 2;
      splashPan.position.y = -0.21;
      wheelBaseGroup.add(splashPan);

      const spindle = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.24, 20), terraceGoldMat);
      spindle.position.y = -0.13;
      wheelBaseGroup.add(spindle);

      // Turntable Group (Wheelhead + Pot + Attachments)
      const turntableGroup = new THREE.Group();
      scene.add(turntableGroup);

      // Switchable Wheel Head Bat (Clean Clay / Paint Splattered / Polished Marble)
      const batTex = createBatTexture();
      const paintSplatterBatTex = createPaintSplatterBatTexture();
      const marbleBatTex = createMarbleBatTexture();
      const maxAniso = renderer.capabilities.getMaxAnisotropy();
      batTex.anisotropy = maxAniso;
      paintSplatterBatTex.anisotropy = maxAniso;
      marbleBatTex.anisotropy = maxAniso;

      const batMat = new THREE.MeshStandardMaterial({
        map: batTex,
        roughness: 0.68,
        metalness: 0.05,
      });
      const wheelProfile: THREE.Vector2[] = [
        new THREE.Vector2(0, -0.16),
        new THREE.Vector2(1.52, -0.16),
        new THREE.Vector2(1.59, -0.13),
        new THREE.Vector2(1.62, -0.04),
        new THREE.Vector2(1.61, -0.008),
        new THREE.Vector2(1.56, 0),
        new THREE.Vector2(0, 0),
      ];
      const wheelHead = new THREE.Mesh(new THREE.LatheGeometry(wheelProfile, 200), batMat);
      wheelHead.receiveShadow = true;
      wheelHead.castShadow = true;
      turntableGroup.add(wheelHead);

      // Subtle dark base contact shadow directly beneath pot on turntable
      const potBaseShadow = new THREE.Mesh(
        new THREE.PlaneGeometry(1.85, 1.85),
        new THREE.MeshBasicMaterial({
          map: createContactShadowTexture(),
          transparent: true,
          depthWrite: false,
          opacity: 0.85,
        }),
      );
      potBaseShadow.rotation.x = -Math.PI / 2;
      potBaseShadow.position.y = 0.003;
      turntableGroup.add(potBaseShadow);

      // Vessel Procedural 4K (4096x2048) PBR Textures (Albedo + Bump + Roughness)
      const texW = isSoftwareGl ? 1024 : Math.min(4096, maxTexSize);
      const texH = Math.round(texW / 2);
      const albedoCanvas = document.createElement('canvas');
      albedoCanvas.width = texW;
      albedoCanvas.height = texH;
      const bumpCanvas = document.createElement('canvas');
      bumpCanvas.width = texW;
      bumpCanvas.height = texH;
      const roughnessCanvas = document.createElement('canvas');
      roughnessCanvas.width = texW;
      roughnessCanvas.height = texH;

      const albedoTex = new THREE.CanvasTexture(albedoCanvas);
      albedoTex.colorSpace = THREE.SRGBColorSpace;
      albedoTex.wrapS = THREE.RepeatWrapping;
      albedoTex.wrapT = THREE.ClampToEdgeWrapping;
      albedoTex.anisotropy = maxAniso;

      const bumpTex = new THREE.CanvasTexture(bumpCanvas);
      bumpTex.wrapS = THREE.RepeatWrapping;
      bumpTex.wrapT = THREE.ClampToEdgeWrapping;
      bumpTex.anisotropy = maxAniso;

      const roughnessTex = new THREE.CanvasTexture(roughnessCanvas);
      roughnessTex.wrapS = THREE.RepeatWrapping;
      roughnessTex.wrapT = THREE.ClampToEdgeWrapping;
      roughnessTex.anisotropy = maxAniso;

      const vesselMaterial = new THREE.MeshPhysicalMaterial({
        map: albedoTex,
        bumpMap: bumpTex,
        bumpScale: 0.068,
        roughnessMap: roughnessTex,
        roughness: 1.0,
        metalness: 0.02,
        clearcoat: 0.08,
        clearcoatRoughness: 0.35,
      });

      const goldMaterial = new THREE.MeshPhysicalMaterial({
        color: 0xe2bc52,
        roughness: 0.16,
        metalness: 0.94,
        anisotropy: 0.75,
        clearcoat: 0.4,
      });

      const jadeMaterial = new THREE.MeshPhysicalMaterial({
        color: 0x3ab2a4,
        roughness: 0.14,
        metalness: 0.06,
        clearcoat: 0.95,
      });

      const clayAuxMaterial = new THREE.MeshPhysicalMaterial({
        color: 0x8e795e,
        roughness: 0.72,
        metalness: 0.01,
      });

      const initialGeo = buildVesselGeometry(propsRef.current.design);
      const vesselMesh = new THREE.Mesh(initialGeo, vesselMaterial);
      vesselMesh.castShadow = true;
      vesselMesh.receiveShadow = true;
      turntableGroup.add(vesselMesh);

      const attachmentsGroup = new THREE.Group();
      turntableGroup.add(attachmentsGroup);

      // Career Mode Ghost Silhouette Guide
      const guideMesh = new THREE.Mesh(
        new THREE.BufferGeometry(),
        new THREE.MeshBasicMaterial({
          color: 0x5eead4,
          wireframe: true,
          transparent: true,
          opacity: 0.22,
        }),
      );
      guideMesh.visible = false;
      scene.add(guideMesh);

      // Water Mist & Clay Slip Particle System (80 droplets)
      const sprayCount = 80;
      const sprayPos = new Float32Array(sprayCount * 3);
      const sprayVel = new Float32Array(sprayCount * 3);
      for (let i = 0; i < sprayCount; i++) {
        const ang = (i / sprayCount) * Math.PI * 2;
        const rad = 0.55 + Math.random() * 0.45;
        sprayPos[i * 3] = Math.cos(ang) * rad;
        sprayPos[i * 3 + 1] = Math.random() * 1.5;
        sprayPos[i * 3 + 2] = Math.sin(ang) * rad;
        sprayVel[i * 3] = Math.cos(ang) * (0.4 + Math.random() * 0.6);
        sprayVel[i * 3 + 1] = 0.2 + Math.random() * 0.8;
        sprayVel[i * 3 + 2] = Math.sin(ang) * (0.4 + Math.random() * 0.6);
      }
      const sprayGeo = new THREE.BufferGeometry();
      sprayGeo.setAttribute('position', new THREE.BufferAttribute(sprayPos, 3));
      const sprayMat = new THREE.PointsMaterial({
        color: 0xb7e4f2,
        size: 0.045,
        transparent: true,
        opacity: 0,
        depthWrite: false,
      });
      const sprayPoints = new THREE.Points(sprayGeo, sprayMat);
      scene.add(sprayPoints);

      // Invisible raycast proxy cylinder (radius 1.0 scaled dynamically to pot size)
      const proxyMesh = new THREE.Mesh(
        new THREE.CylinderGeometry(1.0, 1.0, 4.2, 24, 1, false),
        new THREE.MeshBasicMaterial({ visible: false }),
      );
      proxyMesh.position.y = 1.8;
      scene.add(proxyMesh);

      threeRef.current = {
        renderer,
        scene,
        camera,
        controls,
        turntableGroup,
        vesselMesh,
        attachmentsGroup,
        guideMesh,
        proxyMesh,
        kilnLight,
        sprayPoints,
        sprayVelocities: sprayVel,
        sprayActiveUntil: 0,
        sprayHeight: 1.0,
        albedoCanvas,
        bumpCanvas,
        roughnessCanvas,
        albedoTex,
        bumpTex,
        roughnessTex,
        isSoftwareGl,
        goldMaterial,
        jadeMaterial,
        clayAuxMaterial,
        batMat,
        batTex,
        paintSplatterBatTex,
        marbleBatTex,
        greenBgTex,
        darkBgTex,
        oasisFloor,
        bench,
        wheelBaseGroup,
        camPresetActive: false,
        camDest: _frontCamPos.clone(),
        lookDest: _frontLookAt.clone(),
      };

      if (!isSoftwareGl) {
        renderer.compile(scene, camera);
      }

      // --- Pointer & Multi-Touch Clay Physics ---
      let activeOp: 'none' | 'sculpt' | 'pinch-drag' | 'pinch-touch' | 'smooth' | 'water' | 'carve' | 'paint' =
        'none';
      let lastX = 0;
      let lastY = 0;
      let activeRing = -1;
      let sculptSide = 1;
      let capturedPointerId: number | null = null;
      let startPinchDist = 0;
      let startRadii: number[] = [];
      let startHeight = 2.0;
      let lastPaintAt = 0;

      const triggerWaterSpray = (yWorld: number) => {
        if (!threeRef.current) return;
        threeRef.current.sprayActiveUntil = performance.now() + 260;
        threeRef.current.sprayHeight = yWorld;
      };

      const getNdc = (cx: number, cy: number) => {
        const rect = renderer.domElement.getBoundingClientRect();
        _ndc.x = ((cx - rect.left) / rect.width) * 2 - 1;
        _ndc.y = -((cy - rect.top) / rect.height) * 2 + 1;
      };

      const sculptClay = (ringCenter: number, deltaR: number, deltaH: number) => {
        const d = propsRef.current.design;
        const nextRadii = [...d.radii];
        const sigma = 3.8;
        for (let i = 0; i < PROFILE_RING_COUNT; i++) {
          const dist = i - ringCenter;
          const w = Math.exp(-(dist * dist) / (2 * sigma * sigma));
          nextRadii[i] = Number(
            THREE.MathUtils.clamp(nextRadii[i] + deltaR * w, 0.16, 1.45).toFixed(3),
          );
        }
        const nextH = Number(THREE.MathUtils.clamp(d.height + deltaH, 0.5, 3.2).toFixed(3));
        propsRef.current.onUpdateClay(nextRadii, d.grooves, nextH, d.wallThickness, d.moisture);
        soundEngine.playClaySculpt(Math.abs(deltaR) * 8, d.moisture > 0.6);
        triggerWaterSpray((ringCenter / (PROFILE_RING_COUNT - 1)) * nextH);
      };

      const smoothClay = (ringCenter: number) => {
        const d = propsRef.current.design;
        const nextRadii = [...d.radii];
        const nextGrooves = [...d.grooves];
        for (let i = 1; i < PROFILE_RING_COUNT - 1; i++) {
          const dist = Math.abs(i - ringCenter);
          if (dist <= 4) {
            const avg = (d.radii[i - 1] + d.radii[i] * 2 + d.radii[i + 1]) * 0.25;
            nextRadii[i] = Number(THREE.MathUtils.lerp(d.radii[i], avg, 0.45).toFixed(3));
            nextGrooves[i] = Number((d.grooves[i] * 0.72).toFixed(3));
          }
        }
        propsRef.current.onUpdateClay(nextRadii, nextGrooves, d.height, d.wallThickness, d.moisture);
        soundEngine.playClaySculpt(0.35, true);
        triggerWaterSpray((ringCenter / (PROFILE_RING_COUNT - 1)) * d.height);
      };

      const wetClay = (ringCenter: number) => {
        const d = propsRef.current.design;
        const nextMoisture = Number(Math.min(1, d.moisture + 0.09).toFixed(2));
        propsRef.current.onUpdateClay(d.radii, d.grooves, d.height, d.wallThickness, nextMoisture);
        triggerWaterSpray((ringCenter / (PROFILE_RING_COUNT - 1)) * d.height);
      };

      const carveClay = (ringCenter: number, depthDelta: number) => {
        const d = propsRef.current.design;
        const nextGrooves = [...d.grooves];
        const sigma = 1.25;
        for (let i = 0; i < PROFILE_RING_COUNT; i++) {
          const dist = i - ringCenter;
          const w = Math.exp(-(dist * dist) / (2 * sigma * sigma));
          nextGrooves[i] = Number(
            THREE.MathUtils.clamp((nextGrooves[i] || 0) + depthDelta * w, 0, 0.16).toFixed(3),
          );
        }
        propsRef.current.onUpdateClay(d.radii, nextGrooves, d.height, d.wallThickness, d.moisture);
        soundEngine.playClaySculpt(0.85, false);
      };

      const paintAt = (cx: number, cy: number) => {
        const now = performance.now();
        if (now - lastPaintAt < 45) return;
        lastPaintAt = now;
        getNdc(cx, cy);
        _raycaster.setFromCamera(_ndc, camera);
        const hits = _raycaster.intersectObject(vesselMesh, false);
        if (hits.length > 0 && hits[0].uv) {
          const uv = hits[0].uv;
          if (uv.y < 0.04) return;
          propsRef.current.onAddPaintStroke({
            id: `ps-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            tool: propsRef.current.brushTool,
            u: uv.x,
            v: uv.y,
            color: propsRef.current.brushColor,
            radius: propsRef.current.brushSize,
            opacity: propsRef.current.brushOpacity,
          });
          soundEngine.playPaintStroke();
        }
      };

      const stampAt = (cx: number, cy: number) => {
        const pat = propsRef.current.activePatternId;
        if (!pat) return;
        getNdc(cx, cy);
        _raycaster.setFromCamera(_ndc, camera);
        const hits = _raycaster.intersectObject(vesselMesh, false);
        if (hits.length > 0 && hits[0].uv) {
          const uv = hits[0].uv;
          if (uv.y < 0.04) return;
          propsRef.current.onAddStamp({
            id: `st-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            patternId: pat,
            u: uv.x,
            v: uv.y,
            color: propsRef.current.brushColor,
            scale: 1.0,
            isBand: propsRef.current.stampBandMode,
            customGrid: pat === 'custom' ? propsRef.current.customStampGrid : undefined,
          });
          soundEngine.playStampChime();
        }
      };

      const onPointerDown = (e: PointerEvent) => {
        soundEngine.unlockAndStartMusic();
        if (propsRef.current.isFiring) return;
        if (!e.isPrimary) return;

        const phase = propsRef.current.studioPhase;
        const sTool = propsRef.current.sculptTool;

        if (phase === 'workshop' && sTool === 'inspect') {
          controls.enabled = true;
          return;
        }

        const d = propsRef.current.design;
        const maxPotR = Math.max(...d.radii, 0.45);
        proxyMesh.scale.set(maxPotR + 0.42, 1, maxPotR + 0.42);
        proxyMesh.updateMatrixWorld();

        getNdc(e.clientX, e.clientY);
        _raycaster.setFromCamera(_ndc, camera);

        if (phase === 'workshop') {
          const vesselHits = _raycaster.intersectObject(vesselMesh, false);
          const hits =
            vesselHits.length > 0
              ? vesselHits
              : _raycaster.intersectObject(proxyMesh, false);

          if (hits.length > 0) {
            const hitY = hits[0].point.y;
            if (hitY >= -0.15 && hitY <= Math.max(1.2, d.height + 0.65)) {
              activeRing = THREE.MathUtils.clamp(
                Math.round((hitY / Math.max(0.45, d.height)) * (PROFILE_RING_COUNT - 1)),
                0,
                PROFILE_RING_COUNT - 1,
              );
              const rect = renderer.domElement.getBoundingClientRect();
              const relX = e.clientX - (rect.left + rect.width * 0.5);
              sculptSide = relX >= 0 ? 1 : -1;
              lastX = e.clientX;
              lastY = e.clientY;
              controls.enabled = false;
              e.stopImmediatePropagation();
              try {
                renderer.domElement.setPointerCapture(e.pointerId);
                capturedPointerId = e.pointerId;
              } catch {
                capturedPointerId = null;
              }

              if (sTool === 'shape') activeOp = 'sculpt';
              else if (sTool === 'pinch') activeOp = 'pinch-drag';
              else if (sTool === 'smooth') {
                activeOp = 'smooth';
                smoothClay(activeRing);
              } else if (sTool === 'water') {
                activeOp = 'water';
                soundEngine.playWaterSplash();
                wetClay(activeRing);
              } else if (sTool === 'carve') {
                activeOp = 'carve';
                carveClay(activeRing, 0.032);
              }
              return;
            }
          }
          controls.enabled = true;
        } else {
          // Painting Studio phase
          const hits = _raycaster.intersectObject(vesselMesh, false);
          if (hits.length > 0) {
            controls.enabled = false;
            e.stopImmediatePropagation();
            if (propsRef.current.activePatternId) {
              stampAt(e.clientX, e.clientY);
            } else {
              activeOp = 'paint';
              paintAt(e.clientX, e.clientY);
            }
            return;
          }
          controls.enabled = true;
        }
      };

      const onPointerMove = (e: PointerEvent) => {
        if (activeOp === 'none') return;

        if (activeOp === 'sculpt') {
          const dx = e.clientX - lastX;
          const dy = e.clientY - lastY;
          lastX = e.clientX;
          lastY = e.clientY;

          // Smoothly track vertical ring position along the vessel while shaping
          getNdc(e.clientX, e.clientY);
          _raycaster.setFromCamera(_ndc, camera);
          const hits = _raycaster.intersectObject(proxyMesh, false);
          if (hits.length > 0) {
            const d = propsRef.current.design;
            const hoveredRing = THREE.MathUtils.clamp(
              Math.round((hits[0].point.y / Math.max(0.45, d.height)) * (PROFILE_RING_COUNT - 1)),
              0,
              PROFILE_RING_COUNT - 1,
            );
            activeRing = activeRing + (hoveredRing - activeRing) * 0.2;
          }

          sculptClay(activeRing, dx * sculptSide * 0.0032, -dy * 0.0028);
        } else if (activeOp === 'pinch-drag') {
          const dx = e.clientX - lastX;
          const dy = e.clientY - lastY;
          lastX = e.clientX;
          lastY = e.clientY;
          const d = propsRef.current.design;
          const scaleDelta = dx * sculptSide * 0.0018 - dy * 0.0018;
          const factor = THREE.MathUtils.clamp(1 + scaleDelta, 0.96, 1.04);
          const nextRadii = d.radii.map((r) =>
            Number(THREE.MathUtils.clamp(r * factor, 0.16, 1.45).toFixed(3)),
          );
          const nextH = Number(THREE.MathUtils.clamp(d.height * factor, 0.5, 3.2).toFixed(3));
          propsRef.current.onUpdateClay(nextRadii, d.grooves, nextH, d.wallThickness, d.moisture);
          soundEngine.playClaySculpt(0.45, true);
        } else if (activeOp === 'smooth' || activeOp === 'water' || activeOp === 'carve') {
          getNdc(e.clientX, e.clientY);
          _raycaster.setFromCamera(_ndc, camera);
          const hits = _raycaster.intersectObject(vesselMesh, false);
          if (hits.length > 0) {
            const d = propsRef.current.design;
            const ring = THREE.MathUtils.clamp(
              Math.round((hits[0].point.y / Math.max(0.5, d.height)) * (PROFILE_RING_COUNT - 1)),
              0,
              PROFILE_RING_COUNT - 1,
            );
            if (activeOp === 'smooth') smoothClay(ring);
            else if (activeOp === 'water') wetClay(ring);
            else carveClay(ring, 0.018);
          }
        } else if (activeOp === 'paint') {
          paintAt(e.clientX, e.clientY);
        }
      };

      const onPointerUp = () => {
        if (capturedPointerId !== null) {
          try {
            renderer.domElement.releasePointerCapture(capturedPointerId);
          } catch {
            // ignore
          }
          capturedPointerId = null;
        }
        activeOp = 'none';
        controls.enabled = true;
      };

      const onTouchStart = (e: TouchEvent) => {
        if (e.touches.length === 2) {
          if (
            propsRef.current.studioPhase === 'workshop' &&
            propsRef.current.sculptTool === 'pinch'
          ) {
            activeOp = 'pinch-touch';
            controls.enabled = false;
            startPinchDist = Math.hypot(
              e.touches[0].clientX - e.touches[1].clientX,
              e.touches[0].clientY - e.touches[1].clientY,
            );
            startRadii = [...propsRef.current.design.radii];
            startHeight = propsRef.current.design.height;
          } else {
            // Hand back 2-finger pinch immediately to OrbitControls for smooth zoom in/out
            activeOp = 'none';
            controls.enabled = true;
          }
        }
      };

      const onTouchMove = (e: TouchEvent) => {
        if (activeOp === 'pinch-touch' && e.touches.length === 2) {
          e.preventDefault();
          const dist = Math.hypot(
            e.touches[0].clientX - e.touches[1].clientX,
            e.touches[0].clientY - e.touches[1].clientY,
          );
          const scale = THREE.MathUtils.clamp(
            1 + (dist - startPinchDist) * 0.0018,
            0.35,
            2.2,
          );
          const d = propsRef.current.design;
          const nextRadii = startRadii.map((r) =>
            Number(THREE.MathUtils.clamp(r * scale, 0.16, 1.45).toFixed(3)),
          );
          const nextH = Number(THREE.MathUtils.clamp(startHeight * scale, 0.5, 3.2).toFixed(3));
          propsRef.current.onUpdateClay(nextRadii, d.grooves, nextH, d.wallThickness, d.moisture);
        }
      };

      const onTouchEnd = (e: TouchEvent) => {
        if (activeOp === 'pinch-touch' && e.touches.length < 2) {
          activeOp = 'none';
          controls.enabled = true;
        }
      };

      const dom = renderer.domElement;
      dom.addEventListener('pointerdown', onPointerDown, true);
      window.addEventListener('pointermove', onPointerMove);
      window.addEventListener('pointerup', onPointerUp);
      window.addEventListener('pointercancel', onPointerUp);
      dom.addEventListener('touchstart', onTouchStart, { passive: true });
      dom.addEventListener('touchmove', onTouchMove, { passive: false });
      dom.addEventListener('touchend', onTouchEnd);

      const resizeObserver = new ResizeObserver(() => {
        if (!container) return;
        const w = container.clientWidth || window.innerWidth;
        const h = container.clientHeight || window.innerHeight;
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
      });
      resizeObserver.observe(container);

      const cancelCamPreset = () => {
        if (threeRef.current) threeRef.current.camPresetActive = false;
      };
      controls.addEventListener('start', cancelCamPreset);

      const clock = new THREE.Clock();
      let frameId = 0;
      let disposed = false;

      function afterDraw(cb: () => void) {
        const gl = renderer.getContext() as WebGL2RenderingContext;
        const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        gl.flush();
        const poll = () => {
          if (disposed) return;
          const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
          if (state === gl.UNSIGNALED) {
            frameId = window.setTimeout(poll, 5);
          } else {
            if (sync) gl.deleteSync(sync);
            frameId = window.setTimeout(cb, 80);
          }
        };
        frameId = window.setTimeout(poll, 5);
      }

      const tick = () => {
        if (disposed) return;
        const delta = Math.min(clock.getDelta(), 0.05);
        const t = threeRef.current;
        if (!t) return;

        // Wheel spin (brisk motorized clay throwing speed in workshop, calm showcase in paint/patterns)
        const speed = propsRef.current.wheelSpeed;
        if (speed > 0 && !propsRef.current.isFiring) {
          const baseSpin =
            propsRef.current.studioPhase === 'workshop'
              ? speed === 1
                ? 2.15
                : 3.9
              : speed === 1
              ? 0.72
              : 1.45;
          t.turntableGroup.rotation.y += delta * baseSpin;
        }

        // Water Mist Particles animation
        const now = performance.now();
        const spraying = now < t.sprayActiveUntil;
        const sMat = t.sprayPoints.material;
        sMat.opacity = THREE.MathUtils.damp(sMat.opacity, spraying ? 0.78 : 0, 8, delta);
        if (sMat.opacity > 0.02) {
          const posArr = t.sprayPoints.geometry.attributes.position as THREE.BufferAttribute;
          for (let i = 0; i < sprayCount; i++) {
            let x = posArr.getX(i) + t.sprayVelocities[i * 3] * delta * 0.8;
            let y = posArr.getY(i) + t.sprayVelocities[i * 3 + 1] * delta * 0.9 - delta * 0.45;
            let z = posArr.getZ(i) + t.sprayVelocities[i * 3 + 2] * delta * 0.8;
            if (y < 0 || Math.hypot(x, z) > 1.35) {
              const ang = Math.random() * Math.PI * 2;
              const r = 0.45 + Math.random() * 0.25;
              x = Math.cos(ang) * r;
              y = Math.max(0.1, t.sprayHeight + (Math.random() - 0.5) * 0.35);
              z = Math.sin(ang) * r;
            }
            posArr.setXYZ(i, x, y, z);
          }
          posArr.needsUpdate = true;
        }

        // Kiln Firing Glow
        if (propsRef.current.isFiring) {
          const p = propsRef.current.firingProgress;
          const pulse = Math.sin(clock.getElapsedTime() * 8) * 0.25 + 0.75;
          t.kilnLight.intensity = 4.6 * Math.sin(p * Math.PI) * pulse + 1.4;
          t.vesselMesh.material.emissive.setHex(0xff5a18);
          t.vesselMesh.material.emissiveIntensity = Math.sin(p * Math.PI) * 0.55;
        } else {
          t.kilnLight.intensity = THREE.MathUtils.damp(t.kilnLight.intensity, 0, 6, delta);
          t.vesselMesh.material.emissiveIntensity = THREE.MathUtils.damp(
            t.vesselMesh.material.emissiveIntensity,
            0,
            6,
            delta,
          );
        }

        // Smooth camera presets
        if (t.camPresetActive) {
          _targetCamPos.copy(t.camDest);
          _targetLookAt.copy(t.lookDest);
          t.camera.position.x = THREE.MathUtils.damp(t.camera.position.x, _targetCamPos.x, 6, delta);
          t.camera.position.y = THREE.MathUtils.damp(t.camera.position.y, _targetCamPos.y, 6, delta);
          t.camera.position.z = THREE.MathUtils.damp(t.camera.position.z, _targetCamPos.z, 6, delta);
          t.controls.target.x = THREE.MathUtils.damp(t.controls.target.x, _targetLookAt.x, 6, delta);
          t.controls.target.y = THREE.MathUtils.damp(t.controls.target.y, _targetLookAt.y, 6, delta);
          t.controls.target.z = THREE.MathUtils.damp(t.controls.target.z, _targetLookAt.z, 6, delta);
          if (t.camera.position.distanceTo(_targetCamPos) < 0.03) {
            t.camPresetActive = false;
          }
        }

        t.controls.update();
        t.renderer.render(t.scene, t.camera);

        if (isSoftwareGl) afterDraw(tick);
        else frameId = requestAnimationFrame(tick);
      };

      tick();

      return () => {
        disposed = true;
        cancelAnimationFrame(frameId);
        clearTimeout(frameId);
        resizeObserver.disconnect();
        controls.removeEventListener('start', cancelCamPreset);
        dom.removeEventListener('pointerdown', onPointerDown, true);
        window.removeEventListener('pointermove', onPointerMove);
        window.removeEventListener('pointerup', onPointerUp);
        window.removeEventListener('pointercancel', onPointerUp);
        dom.removeEventListener('touchstart', onTouchStart);
        dom.removeEventListener('touchmove', onTouchMove);
        dom.removeEventListener('touchend', onTouchEnd);
        dom.removeEventListener('webglcontextlost', handleContextLost);
        dom.removeEventListener('webglcontextrestored', handleContextRestored);

        vesselMesh.geometry.dispose();
        vesselMaterial.dispose();
        greenBgTex.dispose();
        darkBgTex.dispose();
        batTex.dispose();
        paintSplatterBatTex.dispose();
        marbleBatTex.dispose();
        albedoTex.dispose();
        bumpTex.dispose();
        roughnessTex.dispose();
        goldMaterial.dispose();
        jadeMaterial.dispose();
        clayAuxMaterial.dispose();
        guideMesh.geometry.dispose();
        guideMesh.material.dispose();
        sprayGeo.dispose();
        sprayMat.dispose();
        controls.dispose();
        renderer.dispose();
        if (dom.parentNode === container) container.removeChild(dom);
        threeRef.current = null;
      };
    }, []);

    // Switch Environment Backdrop & Pedestal Texture by Studio Phase (Screenshots 1, 2, 3-4)
    useEffect(() => {
      const t = threeRef.current;
      if (!t) return;
      if (props.studioPhase === 'patterns') {
        t.scene.background = t.darkBgTex;
        t.batMat.map = t.marbleBatTex;
        t.batMat.roughness = 0.16;
        t.batMat.metalness = 0.22;
        t.wheelBaseGroup.visible = false;
      } else if (props.studioPhase === 'painting') {
        t.scene.background = t.greenBgTex;
        t.batMat.map = t.paintSplatterBatTex;
        t.batMat.roughness = 0.45;
        t.batMat.metalness = 0.08;
        t.wheelBaseGroup.visible = false;
      } else {
        t.scene.background = t.greenBgTex;
        t.batMat.map = t.batTex;
        t.batMat.roughness = 0.7;
        t.batMat.metalness = 0.04;
        t.wheelBaseGroup.visible = false;
      }
      t.batMat.needsUpdate = true;
    }, [props.studioPhase]);

    // Sync 4K Pixel Ratio dynamically when graphics quality changes
    useEffect(() => {
      const t = threeRef.current;
      if (!t || t.isSoftwareGl) return;
      const maxDpr = props.graphicsQuality === 'high' ? 4 : 1.5;
      t.renderer.setPixelRatio(Math.min(window.devicePixelRatio, maxDpr));
    }, [props.graphicsQuality]);

    // Sync Geometry, Handles, Gold Decor & Career Ghost Guide
    useEffect(() => {
      const t = threeRef.current;
      if (!t) return;

      const nextGeo = buildVesselGeometry(props.design);
      t.vesselMesh.geometry.dispose();
      t.vesselMesh.geometry = nextGeo;

      const clay = STUDIO_CLAYS.find((c) => c.id === props.design.clayId) ?? STUDIO_CLAYS[0];
      t.clayAuxMaterial.color.set(props.design.fired ? clay.firedHex : clay.wetHex);

      while (t.attachmentsGroup.children.length > 0) {
        const c = t.attachmentsGroup.children[0];
        t.attachmentsGroup.remove(c);
        c.traverse((obj) => {
          if ((obj as THREE.Mesh).isMesh) (obj as THREE.Mesh).geometry.dispose();
        });
      }
      t.attachmentsGroup.add(
        buildAttachmentsGroup(props.design, t.goldMaterial, t.jadeMaterial, t.clayAuxMaterial),
      );

      // Update Career silhouette ghost guide
      if (props.targetGuideRadii && props.targetGuideHeight) {
        const pts: THREE.Vector2[] = [];
        for (let i = 0; i < PROFILE_RING_COUNT; i++) {
          const v = i / (PROFILE_RING_COUNT - 1);
          pts.push(new THREE.Vector2(props.targetGuideRadii[i], v * props.targetGuideHeight));
        }
        t.guideMesh.geometry.dispose();
        t.guideMesh.geometry = new THREE.LatheGeometry(pts, 28);
        t.guideMesh.visible = true;
      } else {
        t.guideMesh.visible = false;
      }
    }, [
      props.design.radii,
      props.design.grooves,
      props.design.height,
      props.design.wallThickness,
      props.design.handles,
      props.design.goldDecor,
      props.design.clayId,
      props.design.fired,
      props.targetGuideRadii,
      props.targetGuideHeight,
    ]);

    // Sync Texture & Wet Clay / Glaze Sheen
    useEffect(() => {
      const t = threeRef.current;
      if (!t) return;
      renderVesselTextures(props.design, t.albedoCanvas, t.bumpCanvas, t.roughnessCanvas);
      t.albedoTex.needsUpdate = true;
      t.bumpTex.needsUpdate = true;
      t.roughnessTex.needsUpdate = true;

      const clay = STUDIO_CLAYS.find((c) => c.id === props.design.clayId) ?? STUDIO_CLAYS[0];
      const mat = t.vesselMesh.material;

      if (!props.design.fired) {
        // Natural velvety earthen clay sheen driven by PBR roughnessMap & moisture
        mat.roughness = THREE.MathUtils.clamp(1.04 - props.design.moisture * 0.16, 0.86, 1.0);
        mat.metalness = 0.02;
        mat.clearcoat = THREE.MathUtils.clamp(props.design.moisture * 0.22, 0.04, 0.22);
        mat.clearcoatRoughness = 0.36;
      } else {
        // roughnessMap controls matte bisque vs glossy glaze contrast directly
        mat.roughness = 1.0;
        switch (props.design.finish) {
          case 'matte':
            mat.metalness = clay.metalness;
            mat.clearcoat = 0.0;
            break;
          case 'satin':
            mat.metalness = clay.metalness;
            mat.clearcoat = 0.42;
            mat.clearcoatRoughness = 0.22;
            break;
          case 'gloss':
            mat.metalness = 0.06;
            mat.clearcoat = 0.98;
            mat.clearcoatRoughness = 0.05;
            break;
          case 'celadon':
            mat.metalness = 0.06;
            mat.clearcoat = 0.9;
            mat.clearcoatRoughness = 0.08;
            break;
          case 'gold-lustre':
            mat.metalness = 0.68;
            mat.clearcoat = 0.72;
            mat.clearcoatRoughness = 0.1;
            break;
        }
      }
      t.clayAuxMaterial.roughness = props.design.fired ? 0.48 : clay.roughness;
      t.clayAuxMaterial.clearcoat = mat.clearcoat;
    }, [
      props.design.clayId,
      props.design.finish,
      props.design.fired,
      props.design.moisture,
      props.design.grooves,
      props.design.paintStrokes,
      props.design.stamps,
    ]);

    if (contextLost) {
      return (
        <div className="w-full h-full flex flex-col items-center justify-center bg-[#14181F] text-[#F4EFE6] p-6 text-center">
          <p className="font-display text-xl text-[#D99B43] mb-2">3D Studio Standby</p>
          <p className="text-sm text-[#A9A295] max-w-md">
            WebGL rendering is paused on this device. Switch to Gallery or Home to manage your ceramics.
          </p>
        </div>
      );
    }

    return (
      <div
        ref={mountRef}
        className="w-full h-full relative select-none cursor-grab active:cursor-grabbing"
        aria-label="Pottery Master 3D Interactive Wheel"
      />
    );
  },
);
