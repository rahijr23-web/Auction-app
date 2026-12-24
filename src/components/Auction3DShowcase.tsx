import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { RectAreaLightUniformsLib } from 'three/examples/jsm/lights/RectAreaLightUniformsLib.js';
import { ChevronDown, ChevronUp, RotateCw, X } from 'lucide-react';
import { formatCurrency } from '../types/auction';

interface Auction3DShowcaseProps {
  tournamentName: string;
  currencySymbol: string;
  leadingTeamName?: string | null;
  currentBid?: number;
  currentPlayerName?: string | null;
  embedded?: boolean;
  onClose?: () => void;
}

type CameraPreset = 'hero' | 'trophy' | 'gavel' | 'top';
type TrophyFinish = 'gold' | 'platinum' | 'emerald';

function probeSoftwareWebGL(): boolean {
  try {
    const probeCanvas = document.createElement('canvas');
    const gl = probeCanvas.getContext('webgl2') || probeCanvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const rendererStr = ext ? String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) || '') : '';
    const isSoft = /swiftshader|llvmpipe|softpipe|mesa|software/i.test(rendererStr);
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return isSoft;
  } catch {
    return true;
  }
}

function createPlaqueCanvasTexture(
  tournamentName: string,
  subtitle: string,
  maxAnisotropy: number,
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createLinearGradient(0, 0, 1024, 256);
    grad.addColorStop(0, '#9A6B16');
    grad.addColorStop(0.5, '#F6D365');
    grad.addColorStop(1, '#8D6114');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 1024, 256);

    ctx.strokeStyle = '#3D2704';
    ctx.lineWidth = 10;
    ctx.strokeRect(18, 18, 988, 220);

    ctx.fillStyle = '#1E1302';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '700 48px "Space Grotesk", system-ui, sans-serif';
    ctx.fillText(tournamentName.slice(0, 28).toUpperCase(), 512, 92);

    ctx.fillStyle = '#2E1E04';
    ctx.font = '600 34px "JetBrains Mono", monospace';
    ctx.fillText(subtitle.slice(0, 36), 512, 168);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, maxAnisotropy);
  tex.needsUpdate = true;
  return tex;
}

const FINISH_PALETTES: Record<
  TrophyFinish,
  { primary: number; secondary: number; accent: number; label: string }
> = {
  gold: {
    primary: 0xf4c44e,
    secondary: 0xc98f1e,
    accent: 0xffe49e,
    label: 'Championship Gold',
  },
  platinum: {
    primary: 0xdce4ee,
    secondary: 0x8d99ae,
    accent: 0xf8fafc,
    label: 'Platinum Silver',
  },
  emerald: {
    primary: 0x10b981,
    secondary: 0xeab308,
    accent: 0x6ee7b7,
    label: 'Emerald Cup',
  },
};

export function Auction3DShowcase({
  tournamentName,
  currencySymbol,
  leadingTeamName,
  currentBid = 0,
  currentPlayerName,
  embedded = false,
  onClose,
}: Auction3DShowcaseProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const controlsVisibleRef = useRef(true);

  const [controlsOpen, setControlsOpen] = useState(true);
  const [preset, setPreset] = useState<CameraPreset>('hero');
  const [finish, setFinish] = useState<TrophyFinish>('gold');
  const [explodeFactor, setExplodeFactor] = useState(0);
  const [turntable, setTurntable] = useState(true);

  const presetRef = useRef<CameraPreset>('hero');
  const finishRef = useRef<TrophyFinish>('gold');
  const explodeRef = useRef(0);
  const turntableRef = useRef(true);
  const sceneHooksRef = useRef<{
    applyPreset: (p: CameraPreset) => void;
    applyFinish: (f: TrophyFinish) => void;
  } | null>(null);

  useEffect(() => {
    presetRef.current = preset;
    sceneHooksRef.current?.applyPreset(preset);
  }, [preset]);

  useEffect(() => {
    finishRef.current = finish;
    sceneHooksRef.current?.applyFinish(finish);
  }, [finish]);

  useEffect(() => {
    explodeRef.current = explodeFactor;
  }, [explodeFactor]);

  useEffect(() => {
    turntableRef.current = turntable;
  }, [turntable]);

  useEffect(() => {
    controlsVisibleRef.current = controlsOpen;
  }, [controlsOpen]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = probeSoftwareWebGL();
    const width = Math.max(320, container.clientWidth);
    const height = Math.max(280, container.clientHeight);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.shadowMap.enabled = !isSoftwareGl;
    if (!isSoftwareGl) {
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    }

    container.innerHTML = '';
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0b0f17);
    scene.fog = new THREE.FogExp2(0x0b0f17, 0.045);

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 80);
    camera.position.set(4.1, 2.7, 5.1);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmrem.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;
    roomEnv.dispose();

    // Studio 3-point lighting
    const hemi = new THREE.HemisphereLight(0xbcd4ff, 0x3b2c1a, 0.55);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xfff1d6, 2.4);
    keyLight.position.set(4.5, 6.5, 4.0);
    if (!isSoftwareGl) {
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.set(1024, 1024);
      keyLight.shadow.camera.near = 1;
      keyLight.shadow.camera.far = 20;
      keyLight.shadow.bias = -0.0005;
    }
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x60a5fa, 1.35);
    rimLight.position.set(-4.5, 3.8, -3.6);
    scene.add(rimLight);

    let areaLight: THREE.RectAreaLight | null = null;
    if (!isSoftwareGl) {
      RectAreaLightUniformsLib.init();
      areaLight = new THREE.RectAreaLight(0xffe6b3, 2.2, 4.5, 2.0);
      areaLight.position.set(0, 4.5, 3.2);
      areaLight.lookAt(0, 1.2, 0);
      scene.add(areaLight);
    }

    // Track disposables cleanly
    const geometries: THREE.BufferGeometry[] = [];
    const materials: THREE.Material[] = [];
    const textures: THREE.Texture[] = [];
    const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
      geometries.push(g);
      return g;
    };
    const trackMat = <T extends THREE.Material>(m: T): T => {
      materials.push(m);
      return m;
    };

    const obsidianMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x161b26,
        roughness: 0.34,
        metalness: 0.15,
      }),
    );
    const darkWalnutMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x3b2314,
        roughness: 0.48,
        metalness: 0.04,
      }),
    );
    const slatePodiumMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x1e2536,
        roughness: 0.62,
        metalness: 0.2,
      }),
    );
    const primaryMetalMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: FINISH_PALETTES[finishRef.current].primary,
        roughness: 0.18,
        metalness: 0.94,
      }),
    );
    const secondaryMetalMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: FINISH_PALETTES[finishRef.current].secondary,
        roughness: 0.28,
        metalness: 0.88,
      }),
    );
    const accentMetalMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: FINISH_PALETTES[finishRef.current].accent,
        roughness: 0.12,
        metalness: 0.96,
      }),
    );
    const velvetMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x0b0f18,
        roughness: 0.85,
        metalness: 0.05,
      }),
    );

    const subtitleText =
      currentPlayerName && currentBid > 0
        ? `${currentPlayerName} · ${formatCurrency(currentBid, currencySymbol)}${leadingTeamName ? ` (${leadingTeamName})` : ''}`
        : leadingTeamName
          ? `LEADING: ${leadingTeamName}`
          : 'OFFICIAL CHAMPIONSHIP TROPHY';
    const plaqueTex = createPlaqueCanvasTexture(
      tournamentName,
      subtitleText,
      renderer.capabilities.getMaxAnisotropy(),
    );
    textures.push(plaqueTex);
    const plaqueMat = trackMat(
      new THREE.MeshStandardMaterial({
        map: plaqueTex,
        roughness: 0.25,
        metalness: 0.72,
      }),
    );

    // Stage Podium Group
    const stageGroup = new THREE.Group();
    const outerDeck = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(2.8, 3.0, 0.2, 64)), slatePodiumMat);
    outerDeck.position.y = -0.1;
    outerDeck.receiveShadow = !isSoftwareGl;
    stageGroup.add(outerDeck);

    const trimRing = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(2.82, 0.035, 16, 72)), primaryMetalMat);
    trimRing.rotation.x = Math.PI / 2;
    trimRing.position.y = 0.0;
    stageGroup.add(trimRing);

    const innerStage = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(2.15, 2.25, 0.12, 64)), obsidianMat);
    innerStage.position.y = 0.06;
    innerStage.receiveShadow = !isSoftwareGl;
    stageGroup.add(innerStage);
    scene.add(stageGroup);

    // Composite Trophy Group (center-left)
    const trophyGroup = new THREE.Group();
    trophyGroup.position.set(-0.35, 0.12, 0);

    const baseTier = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.76, 0.88, 0.34, 8)), obsidianMat);
    baseTier.position.y = 0.17;
    baseTier.castShadow = !isSoftwareGl;
    trophyGroup.add(baseTier);

    const plaqueMesh = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.86, 0.22, 0.04)), plaqueMat);
    plaqueMesh.position.set(0, 0.17, 0.78);
    trophyGroup.add(plaqueMesh);

    const baseCollar = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.56, 0.68, 0.16, 32)), secondaryMetalMat);
    baseCollar.position.y = 0.42;
    baseCollar.castShadow = !isSoftwareGl;
    trophyGroup.add(baseCollar);

    const stemPoints = [
      new THREE.Vector2(0.0, 0.0),
      new THREE.Vector2(0.42, 0.0),
      new THREE.Vector2(0.28, 0.14),
      new THREE.Vector2(0.15, 0.36),
      new THREE.Vector2(0.24, 0.56),
      new THREE.Vector2(0.14, 0.76),
      new THREE.Vector2(0.32, 0.92),
      new THREE.Vector2(0.0, 0.92),
    ];
    const stemMesh = new THREE.Mesh(trackGeo(new THREE.LatheGeometry(stemPoints, 36)), secondaryMetalMat);
    stemMesh.position.y = 0.5;
    stemMesh.castShadow = !isSoftwareGl;
    trophyGroup.add(stemMesh);

    const cupPoints = [
      new THREE.Vector2(0.0, 0.0),
      new THREE.Vector2(0.26, 0.0),
      new THREE.Vector2(0.54, 0.26),
      new THREE.Vector2(0.68, 0.72),
      new THREE.Vector2(0.76, 1.08),
      new THREE.Vector2(0.84, 1.24),
      new THREE.Vector2(0.76, 1.26),
      new THREE.Vector2(0.64, 0.84),
      new THREE.Vector2(0.42, 0.3),
      new THREE.Vector2(0.0, 0.12),
    ];
    const cupMesh = new THREE.Mesh(trackGeo(new THREE.LatheGeometry(cupPoints, 48)), primaryMetalMat);
    cupMesh.position.y = 1.42;
    cupMesh.castShadow = !isSoftwareGl;
    trophyGroup.add(cupMesh);

    const cupLiner = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.64, 0.36, 0.48, 32)), velvetMat);
    cupLiner.position.y = 2.34;
    trophyGroup.add(cupLiner);

    // Swept Trophy Handles
    const makeHandle = (sign: number) => {
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(sign * 0.66, 2.35, 0),
        new THREE.Vector3(sign * 1.06, 2.32, 0),
        new THREE.Vector3(sign * 1.12, 1.92, 0),
        new THREE.Vector3(sign * 0.84, 1.68, 0),
        new THREE.Vector3(sign * 0.48, 1.62, 0),
      ]);
      const mesh = new THREE.Mesh(trackGeo(new THREE.TubeGeometry(curve, 28, 0.055, 14, false)), accentMetalMat);
      mesh.castShadow = !isSoftwareGl;
      return mesh;
    };
    const leftHandle = makeHandle(-1);
    const rightHandle = makeHandle(1);
    trophyGroup.add(leftHandle, rightHandle);

    const lipCrown = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.8, 0.04, 16, 48)), accentMetalMat);
    lipCrown.rotation.x = Math.PI / 2;
    lipCrown.position.y = 2.66;
    trophyGroup.add(lipCrown);

    // Cricket Ball Finial perched on gold crown pedestal
    const finialGroup = new THREE.Group();
    finialGroup.position.y = 2.74;
    const finialPost = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.11, 0.17, 0.14, 24)), secondaryMetalMat);
    finialPost.position.y = 0.07;
    finialGroup.add(finialPost);

    const cricketBall = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.22, 32, 24)), primaryMetalMat);
    cricketBall.position.y = 0.34;
    cricketBall.castShadow = !isSoftwareGl;
    finialGroup.add(cricketBall);

    const seamRing = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.222, 0.016, 10, 36)), accentMetalMat);
    seamRing.position.y = 0.34;
    seamRing.rotation.x = 0.55;
    seamRing.rotation.y = 0.35;
    finialGroup.add(seamRing);
    trophyGroup.add(finialGroup);

    scene.add(trophyGroup);

    // Composite Auctioneer Gavel & Sound Block (front-right)
    const gavelGroup = new THREE.Group();
    gavelGroup.position.set(1.22, 0.12, 0.58);

    const soundBlock = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.42, 0.48, 0.18, 36)), darkWalnutMat);
    soundBlock.position.y = 0.09;
    soundBlock.castShadow = !isSoftwareGl;
    soundBlock.receiveShadow = !isSoftwareGl;
    gavelGroup.add(soundBlock);

    const blockInlay = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.425, 0.018, 12, 36)), primaryMetalMat);
    blockInlay.rotation.x = Math.PI / 2;
    blockInlay.position.y = 0.175;
    gavelGroup.add(blockInlay);

    const malletAssembly = new THREE.Group();
    malletAssembly.position.set(-0.08, 0.33, 0);
    malletAssembly.rotation.z = -0.22;
    malletAssembly.rotation.y = 0.42;

    const malletHead = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.14, 0.14, 0.52, 28)), darkWalnutMat);
    malletHead.rotation.z = Math.PI / 2;
    malletHead.castShadow = !isSoftwareGl;
    malletAssembly.add(malletHead);

    const leftCap = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.148, 0.148, 0.06, 28)), primaryMetalMat);
    leftCap.rotation.z = Math.PI / 2;
    leftCap.position.x = -0.25;
    malletAssembly.add(leftCap);

    const rightCap = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.148, 0.148, 0.06, 28)), primaryMetalMat);
    rightCap.rotation.z = Math.PI / 2;
    rightCap.position.x = 0.25;
    malletAssembly.add(rightCap);

    const handlePoints = [
      new THREE.Vector2(0.0, 0.0),
      new THREE.Vector2(0.032, 0.0),
      new THREE.Vector2(0.028, 0.35),
      new THREE.Vector2(0.044, 0.72),
      new THREE.Vector2(0.052, 0.92),
      new THREE.Vector2(0.0, 0.95),
    ];
    const gavelHandle = new THREE.Mesh(trackGeo(new THREE.LatheGeometry(handlePoints, 20)), darkWalnutMat);
    gavelHandle.rotation.x = Math.PI / 2;
    gavelHandle.position.z = 0.06;
    gavelHandle.castShadow = !isSoftwareGl;
    malletAssembly.add(gavelHandle);

    gavelGroup.add(malletAssembly);
    scene.add(gavelGroup);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(0.12, 1.35, 0.08);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.minDistance = 2.4;
    controls.maxDistance = 10.5;
    controls.maxPolarAngle = Math.PI * 0.48;
    controls.update();

    sceneHooksRef.current = {
      applyPreset: (p: CameraPreset) => {
        if (p === 'hero') {
          camera.position.set(4.1, 2.7, 5.1);
          controls.target.set(0.12, 1.35, 0.08);
        } else if (p === 'trophy') {
          camera.position.set(-0.35, 1.9, 3.3);
          controls.target.set(-0.35, 1.45, 0);
        } else if (p === 'gavel') {
          camera.position.set(2.8, 1.5, 2.4);
          controls.target.set(1.15, 0.4, 0.55);
        } else {
          camera.position.set(0.15, 6.2, 0.9);
          controls.target.set(0.15, 0.5, 0.15);
        }
        controls.update();
      },
      applyFinish: (f: TrophyFinish) => {
        const pal = FINISH_PALETTES[f];
        primaryMetalMat.color.setHex(pal.primary);
        secondaryMetalMat.color.setHex(pal.secondary);
        accentMetalMat.color.setHex(pal.accent);
      },
    };

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    const resizeObserver = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry) return;
      const w = Math.max(200, Math.floor(entry.contentRect.width));
      const h = Math.max(200, Math.floor(entry.contentRect.height));
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    });
    resizeObserver.observe(container);

    const afterDraw = (): Promise<void> =>
      new Promise((resolve) => {
        const gl = renderer.getContext();
        gl.flush();
        requestAnimationFrame(() => resolve());
      });

    let alive = true;
    const baseStemY = 0.5;
    const baseCupY = 1.42;
    const baseFinialY = 2.74;
    const baseMalletY = 0.33;

    const tick = async () => {
      while (alive) {
        await afterDraw();
        if (!alive) break;

        if (turntableRef.current) {
          trophyGroup.rotation.y += 0.0045;
          gavelGroup.rotation.y += 0.0025;
        }

        const exp = explodeRef.current;
        stemMesh.position.y = baseStemY + exp * 0.25;
        cupMesh.position.y = baseCupY + exp * 0.6;
        cupLiner.position.y = 2.34 + exp * 0.6;
        leftHandle.position.set(-exp * 0.32, exp * 0.55, 0);
        rightHandle.position.set(exp * 0.32, exp * 0.55, 0);
        lipCrown.position.y = 2.66 + exp * 0.72;
        finialGroup.position.y = baseFinialY + exp * 1.0;
        malletAssembly.position.y = baseMalletY + exp * 0.48;

        controls.update();
        renderer.render(scene, camera);
      }
    };

    void tick();

    return () => {
      alive = false;
      sceneHooksRef.current = null;
      resizeObserver.disconnect();
      controls.dispose();
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      textures.forEach((t) => t.dispose());
      envTarget.dispose();
      pmrem.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [tournamentName, currencySymbol, leadingTeamName, currentBid, currentPlayerName]);

  const canvasViewport = (
    <div
      className={`relative w-full bg-[#0B0F17] overflow-hidden ${
        embedded ? 'h-[520px] rounded-xl border border-white/10' : 'h-[82vh] max-h-[780px]'
      }`}
    >
      {/* WebGL Mount */}
      <div ref={mountRef} className="w-full h-full" />

      {/* Crisp Title Readout (Top-Left, no backdrop-filter over WebGL) */}
      <div className="pointer-events-none absolute top-4 left-4 bg-[#090C12]/90 border border-white/15 rounded-xl px-4 py-2.5 space-y-0.5">
        <p className="text-xs font-medium text-amber-400">3D Championship Trophy &amp; Gavel</p>
        <p className="text-sm font-display font-bold text-white">{tournamentName}</p>
        {leadingTeamName && currentBid > 0 ? (
          <p className="text-xs font-mono text-emerald-400">
            Lead: {leadingTeamName} · {formatCurrency(currentBid, currencySymbol)}
          </p>
        ) : (
          <p className="text-[11px] text-slate-400">Drag to orbit · Scroll to zoom</p>
        )}
      </div>

      {/* Modal Close Button (if presented as overlay) */}
      {onClose && (
        <button
          type="button"
          onClick={onClose}
          aria-label="Close 3D showcase"
          className="absolute top-4 right-4 p-2 rounded-lg bg-[#090C12]/95 border border-white/15 text-slate-200 hover:text-white hover:border-white/30"
        >
          <X className="w-4 h-4" />
        </button>
      )}

      {/* Single Collapsible Bottom Control Dock (zero viewport occlusion, no backdrop-filter) */}
      <div className="absolute bottom-3 left-1/2 -translate-x-1/2 max-w-[95%] flex flex-col items-center gap-2">
        <button
          type="button"
          onClick={() => setControlsOpen((o) => !o)}
          className="px-3.5 py-1.5 rounded-lg bg-[#090C12]/95 border border-white/15 hover:border-amber-400/60 text-xs font-semibold text-slate-200 flex items-center gap-1.5"
        >
          {controlsOpen ? (
            <>
              <ChevronDown className="w-3.5 h-3.5 text-amber-400" />
              <span>Hide Controls</span>
            </>
          ) : (
            <>
              <ChevronUp className="w-3.5 h-3.5 text-amber-400" />
              <span>Show Controls</span>
            </>
          )}
        </button>

        {controlsOpen && (
          <div className="w-full bg-[#090C12]/95 border border-white/15 rounded-xl px-4 py-3 flex flex-wrap items-center justify-center gap-x-5 gap-y-2.5 text-xs">
            {/* Camera Presets */}
            <div className="flex items-center gap-1.5">
              <span className="text-slate-400 font-medium mr-1">Camera:</span>
              {(['hero', 'trophy', 'gavel', 'top'] as CameraPreset[]).map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setPreset(p)}
                  className={`px-2.5 py-1 rounded-md capitalize font-medium transition-colors ${
                    preset === p
                      ? 'bg-amber-500 text-slate-950 font-semibold'
                      : 'bg-slate-800 text-slate-300 hover:text-white'
                  }`}
                >
                  {p}
                </button>
              ))}
            </div>

            {/* Finish Selector */}
            <div className="flex items-center gap-1.5">
              <span className="text-slate-400 font-medium mr-1">Finish:</span>
              {(['gold', 'platinum', 'emerald'] as TrophyFinish[]).map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setFinish(f)}
                  className={`px-2.5 py-1 rounded-md capitalize font-medium transition-colors ${
                    finish === f
                      ? 'bg-amber-500 text-slate-950 font-semibold'
                      : 'bg-slate-800 text-slate-300 hover:text-white'
                  }`}
                >
                  {f}
                </button>
              ))}
            </div>

            {/* Explode View Slider */}
            <label className="flex items-center gap-2 text-slate-300">
              <span className="text-slate-400 font-medium">Inspect Parts:</span>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={explodeFactor}
                onChange={(e) => setExplodeFactor(Number(e.target.value))}
                className="w-24 accent-amber-500"
              />
            </label>

            {/* Turntable Toggle */}
            <button
              type="button"
              onClick={() => setTurntable((t) => !t)}
              className={`px-2.5 py-1 rounded-md font-medium flex items-center gap-1.5 ${
                turntable
                  ? 'bg-emerald-600/20 border border-emerald-500/40 text-emerald-300'
                  : 'bg-slate-800 text-slate-300'
              }`}
            >
              <RotateCw className="w-3.5 h-3.5" />
              <span>{turntable ? 'Turntable On' : 'Turntable Off'}</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );

  if (embedded) {
    return canvasViewport;
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="3D Championship Trophy Showcase"
      className="fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-4"
    >
      <div className="w-full max-w-5xl rounded-2xl overflow-hidden border border-white/15 bg-[#0B0F17]">
        {canvasViewport}
      </div>
    </div>
  );
}
