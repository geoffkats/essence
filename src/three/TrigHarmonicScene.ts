import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

export type CameraPresetId = 'isometric' | 'front-wave' | 'unit-circle' | 'top-phase';

export interface HarmonicSceneParams {
  freqRatio: number;
  phaseOffsetDeg: number;
  amplitude: number;
  playing: boolean;
  showOrthoWaves: boolean;
}

export interface HarmonicSceneCallbacks {
  onPhaseUpdate?: (angleDeg: number) => void;
  onContextLost?: () => void;
  onContextRestored?: () => void;
}

// Pre-allocated scratch math helpers (zero GC in render loop)
const _camTargetPos = new THREE.Vector3();
const _camTargetLook = new THREE.Vector3();
const _colorA = new THREE.Color(0xf43f5e); // Coral crimson
const _colorB = new THREE.Color(0x06b6d4); // Electric cyan
const _colorC = new THREE.Color(0x3b82f6); // Cobalt blue
const _scratchColor = new THREE.Color();

function detectSoftwareGl(): boolean {
  try {
    const probeCanvas = document.createElement('canvas');
    const gl = probeCanvas.getContext('webgl2') || probeCanvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

function createDialCanvasTexture(): THREE.CanvasTexture {
  const size = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const cx = size / 2;
  const cy = size / 2;

  ctx.clearRect(0, 0, size, size);

  // Subtle dark metallic dial ring background
  ctx.beginPath();
  ctx.arc(cx, cy, 480, 0, Math.PI * 2);
  ctx.arc(cx, cy, 355, 0, Math.PI * 2, true);
  ctx.fillStyle = '#0d1526';
  ctx.fill();

  // Outer & inner hairline rings
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.45)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(cx, cy, 476, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(148, 163, 184, 0.28)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(cx, cy, 358, 0, Math.PI * 2);
  ctx.stroke();

  // Degree tick marks every 5 deg, major every 30 deg
  for (let deg = 0; deg < 360; deg += 5) {
    const rad = (deg * Math.PI) / 180;
    const isMajor = deg % 30 === 0;
    const isMid = deg % 15 === 0;
    const rOuter = 472;
    const rInner = isMajor ? 434 : isMid ? 448 : 458;

    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(rad) * rInner, cy + Math.sin(rad) * rInner);
    ctx.lineTo(cx + Math.cos(rad) * rOuter, cy + Math.sin(rad) * rOuter);
    ctx.strokeStyle = isMajor ? '#38bdf8' : 'rgba(148, 163, 184, 0.45)';
    ctx.lineWidth = isMajor ? 3 : 1.5;
    ctx.stroke();

    if (isMajor) {
      const rText = 402;
      ctx.save();
      ctx.translate(cx + Math.cos(rad) * rText, cy + Math.sin(rad) * rText);
      ctx.rotate(rad + Math.PI / 2);
      ctx.fillStyle = '#cbd5e1';
      ctx.font = '600 22px "IBM Plex Mono", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`${deg}°`, 0, 0);
      ctx.restore();
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function createContactShadowTexture(): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(
    size / 2,
    size / 2,
    20,
    size / 2,
    size / 2,
    size / 2
  );
  grad.addColorStop(0, 'rgba(2, 6, 16, 0.85)');
  grad.addColorStop(0.55, 'rgba(2, 6, 16, 0.42)');
  grad.addColorStop(1, 'rgba(2, 6, 16, 0.0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

export class TrigHarmonicScene {
  private container: HTMLElement;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private controls: OrbitControls;
  private isSoftwareGl: boolean;
  private frameId = 0;
  private disposed = false;
  private lastTimeMs = performance.now();
  private phaseAngle = 0;
  private params: HarmonicSceneParams;
  private callbacks: HarmonicSceneCallbacks;

  // Camera preset transition state
  private transitioningCamera = false;
  private presetPos = new THREE.Vector3(6.2, 4.4, 6.8);
  private presetLook = new THREE.Vector3(0, 0.4, 0);

  // Scene procedural parts
  private apparatusGroup = new THREE.Group();
  private rotorGroup = new THREE.Group();
  private tracerSphere!: THREE.Mesh;
  private radiusArm!: THREE.Mesh;
  private sinProjLine!: THREE.Line;
  private cosProjLine!: THREE.Line;

  // Parametric ribbon sculpture buffers
  private readonly uSegs = 96;
  private readonly vSegs = 22;
  private ribbonGeometry!: THREE.BufferGeometry;
  private ribbonMesh!: THREE.Mesh;
  private ribbonWireLine!: THREE.LineSegments;
  private sinHelixLine!: THREE.Line;
  private cosHelixLine!: THREE.Line;
  private readonly helixSamples = 140;

  private disposables: Array<{ dispose: () => void }> = [];

  constructor(
    container: HTMLElement,
    initialParams: HarmonicSceneParams,
    callbacks: HarmonicSceneCallbacks = {}
  ) {
    this.container = container;
    this.params = { ...initialParams };
    this.callbacks = callbacks;
    this.isSoftwareGl = detectSoftwareGl();

    const width = Math.max(container.clientWidth, 320);
    const height = Math.max(container.clientHeight, 240);

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.12;
    this.renderer.setPixelRatio(
      this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2)
    );
    this.renderer.setSize(width, height);
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    container.appendChild(this.renderer.domElement);

    this.renderer.domElement.addEventListener('webglcontextlost', this.handleContextLost);
    this.renderer.domElement.addEventListener(
      'webglcontextrestored',
      this.handleContextRestored
    );

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x070b14);
    this.scene.fog = new THREE.FogExp2(0x070b14, 0.042);

    // Studio Environment Reflection (RoomEnvironment)
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environment = envTex;
    this.disposables.push(envTex);
    pmrem.dispose();

    this.camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 100);
    this.camera.position.copy(this.presetPos);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = !this.isSoftwareGl;
    this.controls.dampingFactor = 0.06;
    this.controls.minDistance = 3.2;
    this.controls.maxDistance = 16;
    this.controls.maxPolarAngle = Math.PI * 0.48;
    this.controls.target.copy(this.presetLook);
    this.controls.addEventListener('start', () => {
      this.transitioningCamera = false;
    });

    this.setupLighting();
    this.buildCompositeApparatus();
    this.scene.add(this.apparatusGroup);

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this.updateDynamicGeometry(0);
    window.addEventListener('resize', this.handleResize);
    this.startLoop();
  }

  private handleContextLost = (e: Event) => {
    e.preventDefault();
    this.stopLoop();
    this.callbacks.onContextLost?.();
  };

  private handleContextRestored = () => {
    this.callbacks.onContextRestored?.();
    this.startLoop();
  };

  private setupLighting(): void {
    // 1. Warm Directional Key Light with tight shadow frustum
    const keyLight = new THREE.DirectionalLight(0xfff1d6, 2.2);
    keyLight.position.set(5.5, 8.5, 5.0);
    keyLight.castShadow = !this.isSoftwareGl;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 24;
    const d = 5.5;
    keyLight.shadow.camera.left = -d;
    keyLight.shadow.camera.right = d;
    keyLight.shadow.camera.top = d;
    keyLight.shadow.camera.bottom = -d;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    this.scene.add(keyLight);

    // 2. Cool Hemisphere Fill Light
    const hemiLight = new THREE.HemisphereLight(0x38bdf8, 0x0b1222, 0.9);
    hemiLight.position.set(0, 10, 0);
    this.scene.add(hemiLight);

    // 3. Rim Backlight for crisp metallic silhouette separation
    const rimLight = new THREE.DirectionalLight(0x06b6d4, 1.35);
    rimLight.position.set(-6, 4.5, -5.5);
    this.scene.add(rimLight);
  }

  private buildCompositeApparatus(): void {
    const maxAnisotropy = this.renderer.capabilities.getMaxAnisotropy();

    // Shared PBR Materials (distinct roughness/metalness contrast across adjacent parts)
    const titaniumMat = new THREE.MeshPhysicalMaterial({
      color: 0x1e293b,
      metalness: 0.88,
      roughness: 0.24,
      anisotropy: 0.65,
      clearcoat: 0.25,
    });
    const anodizedSlateMat = new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      metalness: 0.35,
      roughness: 0.68,
    });
    const cyanAccentMat = new THREE.MeshStandardMaterial({
      color: 0x06b6d4,
      emissive: 0x0891b2,
      emissiveIntensity: 0.55,
      metalness: 0.5,
      roughness: 0.2,
    });
    const coralAccentMat = new THREE.MeshStandardMaterial({
      color: 0xf43f5e,
      emissive: 0xbe123c,
      emissiveIntensity: 0.45,
      metalness: 0.4,
      roughness: 0.25,
    });
    this.disposables.push(titaniumMat, anodizedSlateMat, cyanAccentMat, coralAccentMat);

    // 1. Contact Shadow Plane (grounded at y = -1.62)
    const shadowTex = createContactShadowTexture();
    const shadowPlaneGeo = new THREE.PlaneGeometry(9.5, 9.5);
    const shadowPlaneMat = new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.5,
    });
    const shadowPlane = new THREE.Mesh(shadowPlaneGeo, shadowPlaneMat);
    shadowPlane.rotation.x = -Math.PI / 2;
    shadowPlane.position.y = -1.62;
    this.apparatusGroup.add(shadowPlane);
    this.disposables.push(shadowTex, shadowPlaneGeo, shadowPlaneMat);

    // 2. Lathe Pedestal Base (bottom-center grounded at y = -1.60)
    const lathePoints = [
      new THREE.Vector2(0.0, 0.0),
      new THREE.Vector2(2.65, 0.0),
      new THREE.Vector2(2.65, 0.08),
      new THREE.Vector2(2.38, 0.16),
      new THREE.Vector2(2.38, 0.24),
      new THREE.Vector2(1.95, 0.28),
      new THREE.Vector2(0.0, 0.28),
    ];
    const baseGeo = new THREE.LatheGeometry(lathePoints, 64);
    const baseMesh = new THREE.Mesh(baseGeo, anodizedSlateMat);
    baseMesh.position.y = -1.6;
    baseMesh.receiveShadow = true;
    baseMesh.castShadow = true;
    this.apparatusGroup.add(baseMesh);
    this.disposables.push(baseGeo);

    // 3. Machined Bezel Ring around base perimeter
    const bezelGeo = new THREE.TorusGeometry(2.42, 0.045, 16, 80);
    const bezelMesh = new THREE.Mesh(bezelGeo, titaniumMat);
    bezelMesh.rotation.x = Math.PI / 2;
    bezelMesh.position.y = -1.36;
    this.apparatusGroup.add(bezelMesh);
    this.disposables.push(bezelGeo);

    // 4. Graduated Degree/Radian Dial Plate on top of pedestal (polygonOffset to prevent z-fighting)
    const dialTex = createDialCanvasTexture();
    dialTex.anisotropy = maxAnisotropy;
    const dialGeo = new THREE.RingGeometry(1.45, 2.34, 72);
    const dialMat = new THREE.MeshStandardMaterial({
      map: dialTex,
      roughness: 0.38,
      metalness: 0.2,
      transparent: true,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    const dialMesh = new THREE.Mesh(dialGeo, dialMat);
    dialMesh.rotation.x = -Math.PI / 2;
    dialMesh.position.y = -1.31;
    this.apparatusGroup.add(dialMesh);
    this.disposables.push(dialTex, dialGeo, dialMat);

    // 5. Isometric Scientific Grid Cage (3 orthogonal coordinate grid planes inspired by reference artwork)
    const gridPositions: number[] = [];
    const extent = 3.2;
    const step = 0.8;
    const yBottom = -1.3;
    const yTop = 2.7;

    // Floor grid
    for (let x = -extent; x <= extent + 0.001; x += step) {
      gridPositions.push(x, yBottom, -extent, x, yBottom, extent);
    }
    for (let z = -extent; z <= extent + 0.001; z += step) {
      gridPositions.push(-extent, yBottom, z, extent, yBottom, z);
    }
    // Back-left vertical wall (z = -extent)
    for (let x = -extent; x <= extent + 0.001; x += step) {
      gridPositions.push(x, yBottom, -extent, x, yTop, -extent);
    }
    for (let y = yBottom; y <= yTop + 0.001; y += step) {
      gridPositions.push(-extent, y, -extent, extent, y, -extent);
    }
    // Back-right vertical wall (x = -extent)
    for (let z = -extent; z <= extent + 0.001; z += step) {
      gridPositions.push(-extent, yBottom, z, -extent, yTop, z);
    }
    for (let y = yBottom; y <= yTop + 0.001; y += step) {
      gridPositions.push(-extent, y, -extent, -extent, y, extent);
    }

    const cageGeo = new THREE.BufferGeometry();
    cageGeo.setAttribute('position', new THREE.Float32BufferAttribute(gridPositions, 3));
    const cageMat = new THREE.LineBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.16,
    });
    const cageLines = new THREE.LineSegments(cageGeo, cageMat);
    this.apparatusGroup.add(cageLines);
    this.disposables.push(cageGeo, cageMat);

    // 6. Vertical Unit Circle Gimbal Ring at z = -2.4
    const unitRadius = 1.25;
    const circleZ = -2.1;
    const circleY = 0.55;

    const unitRingGeo = new THREE.TorusGeometry(unitRadius, 0.028, 16, 72);
    const unitRingMesh = new THREE.Mesh(unitRingGeo, titaniumMat);
    unitRingMesh.position.set(0, circleY, circleZ);
    this.apparatusGroup.add(unitRingMesh);
    this.disposables.push(unitRingGeo);

    // Cardinal Axis Pins via InstancedMesh (4 cardinal points on unit circle)
    const pinGeo = new THREE.CylinderGeometry(0.042, 0.042, 0.14, 16);
    const pinInstanced = new THREE.InstancedMesh(pinGeo, cyanAccentMat, 4);
    const dummy = new THREE.Object3D();
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2;
      dummy.position.set(
        Math.cos(a) * unitRadius,
        circleY + Math.sin(a) * unitRadius,
        circleZ
      );
      dummy.rotation.set(Math.PI / 2, 0, 0);
      dummy.updateMatrix();
      pinInstanced.setMatrixAt(i, dummy.matrix);
    }
    pinInstanced.instanceMatrix.needsUpdate = true;
    pinInstanced.computeBoundingSphere();
    this.apparatusGroup.add(pinInstanced);
    this.disposables.push(pinGeo);

    // 7. Rotating Unit Radius Vector Assembly
    this.rotorGroup.position.set(0, circleY, circleZ);
    const hubGeo = new THREE.CylinderGeometry(0.08, 0.08, 0.12, 24);
    const hubMesh = new THREE.Mesh(hubGeo, titaniumMat);
    hubMesh.rotation.x = Math.PI / 2;
    this.rotorGroup.add(hubMesh);

    const armGeo = new THREE.CylinderGeometry(0.022, 0.022, unitRadius, 16);
    armGeo.translate(0, unitRadius / 2, 0);
    armGeo.rotateZ(-Math.PI / 2);
    this.radiusArm = new THREE.Mesh(armGeo, cyanAccentMat);
    this.rotorGroup.add(this.radiusArm);

    const tracerGeo = new THREE.SphereGeometry(0.095, 24, 24);
    this.tracerSphere = new THREE.Mesh(tracerGeo, coralAccentMat);
    this.rotorGroup.add(this.tracerSphere);

    // Orthogonal Sine / Cosine Projection Lines inside Unit Circle
    const sinLineGeo = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(0, 0, 0),
    ]);
    const sinLineMat = new THREE.LineBasicMaterial({ color: 0x10b981 });
    this.sinProjLine = new THREE.Line(sinLineGeo, sinLineMat);
    this.rotorGroup.add(this.sinProjLine);

    const cosLineGeo = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(0, 0, 0),
    ]);
    const cosLineMat = new THREE.LineBasicMaterial({ color: 0x3b82f6 });
    this.cosProjLine = new THREE.Line(cosLineGeo, cosLineMat);
    this.rotorGroup.add(this.cosProjLine);

    this.apparatusGroup.add(this.rotorGroup);
    this.disposables.push(
      hubGeo,
      armGeo,
      tracerGeo,
      sinLineGeo,
      sinLineMat,
      cosLineGeo,
      cosLineMat
    );

    // 8. Parametric Trigonometric Harmonic Ribbon Sculpture (Double-Sided PBR Surface + Precision Wireframe Ribs)
    const vertCount = (this.uSegs + 1) * (this.vSegs + 1);
    const positions = new Float32Array(vertCount * 3);
    const colors = new Float32Array(vertCount * 3);
    const indices: number[] = [];
    const wireIndices: number[] = [];

    for (let u = 0; u < this.uSegs; u++) {
      for (let v = 0; v < this.vSegs; v++) {
        const a = u * (this.vSegs + 1) + v;
        const b = (u + 1) * (this.vSegs + 1) + v;
        const c = (u + 1) * (this.vSegs + 1) + (v + 1);
        const d = u * (this.vSegs + 1) + (v + 1);
        indices.push(a, b, d, b, c, d);
        if (u % 2 === 0) {
          wireIndices.push(a, d);
        }
        if (v === 0 || v === this.vSegs - 1 || v === Math.floor(this.vSegs / 2)) {
          wireIndices.push(a, b);
        }
      }
    }

    this.ribbonGeometry = new THREE.BufferGeometry();
    this.ribbonGeometry.setAttribute(
      'position',
      new THREE.BufferAttribute(positions, 3)
    );
    this.ribbonGeometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    this.ribbonGeometry.setIndex(indices);

    const ribbonMat = new THREE.MeshPhysicalMaterial({
      vertexColors: true,
      roughness: 0.26,
      metalness: 0.45,
      clearcoat: 0.7,
      clearcoatRoughness: 0.18,
      transparent: true,
      opacity: 0.78,
      side: THREE.DoubleSide,
    });
    this.ribbonMesh = new THREE.Mesh(this.ribbonGeometry, ribbonMat);
    this.ribbonMesh.castShadow = !this.isSoftwareGl;
    this.apparatusGroup.add(this.ribbonMesh);

    const wireGeo = new THREE.BufferGeometry();
    wireGeo.setAttribute('position', this.ribbonGeometry.attributes.position);
    wireGeo.setAttribute('color', this.ribbonGeometry.attributes.color);
    wireGeo.setIndex(wireIndices);
    const wireMat = new THREE.LineBasicMaterial({
      vertexColors: true,
      transparent: true,
      opacity: 0.85,
    });
    this.ribbonWireLine = new THREE.LineSegments(wireGeo, wireMat);
    this.apparatusGroup.add(this.ribbonWireLine);

    // 9. Orthogonal Unrolled Sine & Cosine Helix Traces
    const sinHelixGeo = new THREE.BufferGeometry();
    sinHelixGeo.setAttribute(
      'position',
      new THREE.BufferAttribute(new Float32Array(this.helixSamples * 3), 3)
    );
    const sinHelixMat = new THREE.LineBasicMaterial({
      color: 0x10b981,
      transparent: true,
      opacity: 0.92,
    });
    this.sinHelixLine = new THREE.Line(sinHelixGeo, sinHelixMat);
    this.apparatusGroup.add(this.sinHelixLine);

    const cosHelixGeo = new THREE.BufferGeometry();
    cosHelixGeo.setAttribute(
      'position',
      new THREE.BufferAttribute(new Float32Array(this.helixSamples * 3), 3)
    );
    const cosHelixMat = new THREE.LineBasicMaterial({
      color: 0x3b82f6,
      transparent: true,
      opacity: 0.92,
    });
    this.cosHelixLine = new THREE.Line(cosHelixGeo, cosHelixMat);
    this.apparatusGroup.add(this.cosHelixLine);

    this.disposables.push(
      this.ribbonGeometry,
      ribbonMat,
      wireGeo,
      wireMat,
      sinHelixGeo,
      sinHelixMat,
      cosHelixGeo,
      cosHelixMat
    );
  }

  private updateDynamicGeometry(elapsedPhase: number): void {
    const { freqRatio, phaseOffsetDeg, amplitude, showOrthoWaves } = this.params;
    const phaseOffsetRad = (phaseOffsetDeg * Math.PI) / 180;
    const unitRadius = 1.25;

    // Update Unit Circle Rotor
    const cosA = Math.cos(elapsedPhase);
    const sinA = Math.sin(elapsedPhase);
    this.radiusArm.rotation.z = elapsedPhase;
    this.tracerSphere.position.set(cosA * unitRadius, sinA * unitRadius, 0);

    const sinAttr = this.sinProjLine.geometry.attributes.position as THREE.BufferAttribute;
    sinAttr.setXYZ(0, cosA * unitRadius, 0, 0);
    sinAttr.setXYZ(1, cosA * unitRadius, sinA * unitRadius, 0);
    sinAttr.needsUpdate = true;

    const cosAttr = this.cosProjLine.geometry.attributes.position as THREE.BufferAttribute;
    cosAttr.setXYZ(0, 0, 0, 0);
    cosAttr.setXYZ(1, cosA * unitRadius, 0, 0);
    cosAttr.needsUpdate = true;

    // Update Parametric Trigonometric Harmonic Ribbon Surface
    const posAttr = this.ribbonGeometry.attributes.position as THREE.BufferAttribute;
    const colAttr = this.ribbonGeometry.attributes.color as THREE.BufferAttribute;

    let idx = 0;
    for (let u = 0; u <= this.uSegs; u++) {
      const uNorm = u / this.uSegs; // 0..1
      const z = -1.9 + uNorm * 4.2;
      const theta = uNorm * Math.PI * 2 * freqRatio + elapsedPhase;

      for (let v = 0; v <= this.vSegs; v++) {
        const vNorm = v / this.vSegs; // 0..1
        const s = (vNorm - 0.5) * 2; // -1..1 across ribbon cross-section

        // Coupled Lissajous / Harmonic Ribbon parametric wave
        const x =
          Math.cos(theta + s * 0.85) * (0.95 + 0.45 * Math.sin(uNorm * Math.PI)) * amplitude +
          0.35 * Math.sin(theta * 0.5 + phaseOffsetRad);
        const y =
          0.55 +
          Math.sin(theta + phaseOffsetRad + s * 0.65) * 0.85 * amplitude +
          0.32 * Math.cos(theta * 2.0 - s * 0.9) * amplitude;

        posAttr.setXYZ(idx, x, y, z);

        // Smooth color ramp: coral -> cyan -> cobalt
        if (vNorm < 0.5) {
          _scratchColor.copy(_colorA).lerp(_colorB, vNorm * 2);
        } else {
          _scratchColor.copy(_colorB).lerp(_colorC, (vNorm - 0.5) * 2);
        }
        colAttr.setXYZ(idx, _scratchColor.r, _scratchColor.g, _scratchColor.b);
        idx++;
      }
    }
    posAttr.needsUpdate = true;
    colAttr.needsUpdate = true;
    this.ribbonGeometry.computeVertexNormals();

    // Update Orthogonal Sine & Cosine Helix Traces
    this.sinHelixLine.visible = showOrthoWaves;
    this.cosHelixLine.visible = showOrthoWaves;
    if (showOrthoWaves) {
      const sinHelixAttr = this.sinHelixLine.geometry.attributes
        .position as THREE.BufferAttribute;
      const cosHelixAttr = this.cosHelixLine.geometry.attributes
        .position as THREE.BufferAttribute;

      for (let i = 0; i < this.helixSamples; i++) {
        const t = i / (this.helixSamples - 1);
        const z = -2.1 + t * 4.4;
        const a = elapsedPhase - t * Math.PI * 2 * freqRatio;
        const sx = Math.cos(a) * unitRadius * amplitude * 0.85;
        const sy = 0.55 + Math.sin(a) * unitRadius * amplitude * 0.85;

        // Vertical sine wave projected onto side plane (x = -2.4)
        sinHelixAttr.setXYZ(i, -2.35, sy, z);
        // Horizontal cosine wave projected onto floor plane (y = -1.25)
        cosHelixAttr.setXYZ(i, sx, -1.24, z);
      }
      sinHelixAttr.needsUpdate = true;
      cosHelixAttr.needsUpdate = true;
    }
  }

  public setParams(next: Partial<HarmonicSceneParams>): void {
    this.params = { ...this.params, ...next };
    this.updateDynamicGeometry(this.phaseAngle);
  }

  public setCameraPreset(preset: CameraPresetId): void {
    if (preset === 'isometric') {
      this.presetPos.set(6.2, 4.4, 6.8);
      this.presetLook.set(0, 0.35, 0);
    } else if (preset === 'front-wave') {
      this.presetPos.set(0.0, 1.4, 7.6);
      this.presetLook.set(0, 0.35, 0);
    } else if (preset === 'unit-circle') {
      this.presetPos.set(0.0, 0.8, 3.6);
      this.presetLook.set(0, 0.55, -2.1);
    } else if (preset === 'top-phase') {
      this.presetPos.set(0.0, 8.8, 0.4);
      this.presetLook.set(0, 0.0, 0);
    }
    this.transitioningCamera = true;
  }

  public resetView(): void {
    this.phaseAngle = 0;
    this.setCameraPreset('isometric');
  }

  private handleResize = (): void => {
    if (this.disposed) return;
    const width = Math.max(this.container.clientWidth, 320);
    const height = Math.max(this.container.clientHeight, 240);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
  };

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (typeof gl.fenceSync === 'function') {
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (this.disposed) return;
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          this.frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          this.frameId = window.setTimeout(cb, 80);
        }
      };
      this.frameId = window.setTimeout(poll, 5);
    } else {
      this.frameId = window.setTimeout(cb, 80);
    }
  }

  private startLoop(): void {
    this.lastTimeMs = performance.now();
    this.tick();
  }

  private stopLoop(): void {
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);
  }

  private tick = (): void => {
    if (this.disposed) return;

    const now = performance.now();
    const dt = Math.min((now - this.lastTimeMs) / 1000, 0.1);
    this.lastTimeMs = now;

    if (this.params.playing) {
      this.phaseAngle = (this.phaseAngle + dt * 0.95) % (Math.PI * 2);
      this.updateDynamicGeometry(this.phaseAngle);
      this.callbacks.onPhaseUpdate?.((this.phaseAngle * 180) / Math.PI);
    }

    if (this.transitioningCamera) {
      const alpha = 1 - Math.exp(-6.5 * dt);
      _camTargetPos.copy(this.presetPos);
      _camTargetLook.copy(this.presetLook);
      this.camera.position.lerp(_camTargetPos, alpha);
      this.controls.target.lerp(_camTargetLook, alpha);
      if (
        this.camera.position.distanceTo(_camTargetPos) < 0.02 &&
        this.controls.target.distanceTo(_camTargetLook) < 0.02
      ) {
        this.camera.position.copy(_camTargetPos);
        this.controls.target.copy(_camTargetLook);
        this.transitioningCamera = false;
      }
    }

    this.controls.update();
    this.renderer.render(this.scene, this.camera);

    if (this.isSoftwareGl) {
      this.afterDraw(this.tick);
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  };

  public dispose(): void {
    this.disposed = true;
    this.stopLoop();
    window.removeEventListener('resize', this.handleResize);
    this.renderer.domElement.removeEventListener(
      'webglcontextlost',
      this.handleContextLost
    );
    this.renderer.domElement.removeEventListener(
      'webglcontextrestored',
      this.handleContextRestored
    );
    this.controls.dispose();

    for (const item of this.disposables) {
      item.dispose();
    }
    this.disposables = [];

    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
