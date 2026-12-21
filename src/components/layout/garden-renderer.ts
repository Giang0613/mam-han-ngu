import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export type GardenRenderer = {
  resize: (width: number, height: number) => void;
  render: (time: number, x: number, y: number, motion: boolean) => void;
  setTheme: (theme: 'light' | 'dark') => void;
  dispose: () => void;
};

const MOTE_COUNT = 18;

/** An original miniature Chinese study garden. All geometry and textures are
 * authored here; no external models, image downloads, or postprocessing passes. */
export function createGardenRenderer(
  canvas: HTMLCanvasElement,
  initialTheme: 'light' | 'dark' = 'light',
): GardenRenderer {
  const renderer = new THREE.WebGLRenderer({
    canvas,
    alpha: true,
    antialias: true,
    powerPreference: 'low-power',
  });
  renderer.setClearColor(0, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;

  const scene = new THREE.Scene();
  const fog = new THREE.Fog('#f3f0e5', 23, 45);
  scene.fog = fog;

  const camera = new THREE.OrthographicCamera(-6, 6, 4.5, -4.5, 0.1, 80);
  camera.position.set(11, 9, 13);
  camera.lookAt(0, 1.1, 0);

  const hemiLight = new THREE.HemisphereLight('#fff6de', '#54715f', 1.8);
  scene.add(hemiLight);

  const sunlight = new THREE.DirectionalLight('#fff5df', 3.3);
  sunlight.position.set(-5, 11, 7);
  sunlight.castShadow = true;
  sunlight.shadow.mapSize.set(1024, 1024);
  Object.assign(sunlight.shadow.camera, {
    left: -8,
    right: 8,
    top: 8,
    bottom: -8,
    near: 1,
    far: 28,
  });
  sunlight.shadow.normalBias = 0.035;
  sunlight.shadow.bias = -0.0002;
  scene.add(sunlight);

  const garden = new THREE.Group();
  garden.rotation.y = -0.13;
  scene.add(garden);

  const geometries = new Set<THREE.BufferGeometry>();
  const materials = new Set<THREE.Material>();
  const textures = new Set<THREE.Texture>();
  const geometry = <T extends THREE.BufferGeometry>(value: T) => {
    geometries.add(value);
    return value;
  };
  const material = (color: string, metalness = 0) => {
    const value = new THREE.MeshStandardMaterial({ color, roughness: 0.74, metalness });
    materials.add(value);
    return value;
  };

  const palette = {
    stone: material('#F0E7CD'),
    edge: material('#ABBC9D'),
    earth: material('#546B59'),
    jade: material('#0C5B46'),
    roof: material('#0F4436'),
    gold: material('#E2AC3C', 0.22),
    red: material('#C2352E'),
    lily: material('#4E803D'),
    water: material('#1E8EB5'),
  };

  const cube = geometry(new THREE.BoxGeometry(1, 1, 1));
  const sphere = geometry(new THREE.SphereGeometry(1, 14, 9));
  const cylinder = geometry(new THREE.CylinderGeometry(1, 1, 1, 12));
  const rock = geometry(new THREE.DodecahedronGeometry(1, 0));

  function mesh(
    shape: THREE.BufferGeometry,
    surface: THREE.Material,
    parent: THREE.Object3D = garden,
  ) {
    const m = new THREE.Mesh(shape, surface);
    m.castShadow = true;
    m.receiveShadow = true;
    parent.add(m);
    return m;
  }

  function box(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    surface: THREE.Material,
    parent: THREE.Object3D = garden,
  ) {
    const m = mesh(cube, surface, parent);
    m.position.set(x, y, z);
    m.scale.set(w, h, d);
    return m;
  }

  function rod(
    x: number,
    y: number,
    z: number,
    r: number,
    h: number,
    surface: THREE.Material,
    parent: THREE.Object3D = garden,
  ) {
    const m = mesh(cylinder, surface, parent);
    m.position.set(x, y, z);
    m.scale.set(r, h, r);
    return m;
  }

  function tube(
    points: THREE.Vector3[],
    radius: number,
    surface: THREE.Material,
    parent: THREE.Object3D = garden,
  ) {
    return mesh(
      geometry(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points), 24, radius, 6, false)),
      surface,
      parent,
    );
  }

  function islandShape() {
    const s = new THREE.Shape();
    s.moveTo(-4.1, -1.8);
    s.bezierCurveTo(-4.8, -0.5, -4.6, 1.7, -3.1, 2.5);
    s.bezierCurveTo(-1.4, 3.5, 1.3, 3.3, 3.4, 2);
    s.bezierCurveTo(4.7, 1.1, 4.6, -1.2, 3.1, -2.3);
    s.bezierCurveTo(1.7, -3.2, -2.8, -3.1, -4.1, -1.8);
    return s;
  }

  const islandGeo = geometry(
    new THREE.ExtrudeGeometry(islandShape(), {
      depth: 0.48,
      bevelEnabled: true,
      bevelSegments: 3,
      steps: 1,
      bevelSize: 0.19,
      bevelThickness: 0.12,
      curveSegments: 28,
    }),
  );
  const base = mesh(islandGeo, palette.earth);
  base.rotation.x = -Math.PI / 2;
  base.position.y = -0.74;

  const ledge = mesh(islandGeo, palette.edge);
  ledge.rotation.x = -Math.PI / 2;
  ledge.position.y = -0.55;
  ledge.scale.set(1.02, 1.02, 0.42);

  const land = mesh(geometry(new THREE.ShapeGeometry(islandShape(), 28)), palette.stone);
  land.rotation.x = -Math.PI / 2;
  land.position.y = 0.065;
  land.receiveShadow = true;

  // The pond, expanding ripples, and arched stone bridge.
  const pondShape = new THREE.Shape();
  pondShape.moveTo(-2.5, 1);
  pondShape.bezierCurveTo(-2.3, -0.2, -0.6, -0.8, 0.8, -0.1);
  pondShape.bezierCurveTo(2.8, 0.2, 3.7, 1.1, 2.7, 1.9);
  pondShape.bezierCurveTo(0.9, 2.6, -2.3, 2.9, -2.5, 1);
  const pondOutline = new THREE.Shape(
    pondShape.getPoints(36).map((point) => new THREE.Vector2(point.x, -point.y)),
  );
  const pond = mesh(geometry(new THREE.ShapeGeometry(pondOutline, 36)), palette.water);
  pond.rotation.x = -Math.PI / 2;
  pond.position.set(0.1, 0.092, 0.1);
  pond.receiveShadow = true;

  const ripples: Array<{ mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial; phase: number }> = [];
  for (const [index, [x, z, r]] of [
    [1.7, 1.25, 0.29],
    [1.7, 1.25, 0.46],
    [-1.7, 1.8, 0.25],
  ].entries()) {
    const rippleMat = new THREE.MeshBasicMaterial({
      color: '#d8ead4',
      transparent: true,
      opacity: 0.58,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    materials.add(rippleMat);
    const ring = mesh(geometry(new THREE.TorusGeometry(r, 0.012, 5, 44)), rippleMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.set(x, 0.105, z);
    ring.castShadow = false;
    ripples.push({ mesh: ring, mat: rippleMat, phase: index * 0.34 });
  }

  const bridge = new THREE.Group();
  bridge.position.set(-0.65, 0.14, 1.45);
  bridge.rotation.y = -0.3;
  garden.add(bridge);
  for (let i = 0; i < 13; i++) {
    const x = (i - 6) * 0.18;
    const y = 0.12 + 0.46 * (1 - (x / 1.2) ** 2);
    box(x, y, 0, 0.19, 0.12, 0.8, palette.stone, bridge);
  }
  for (const z of [-0.48, 0.48]) {
    const points = Array.from({ length: 9 }, (_, i) => {
      const x = (i - 4) * 0.28;
      return new THREE.Vector3(x, 0.6 + 0.4 * (1 - (x / 1.2) ** 2), z);
    });
    tube(points, 0.035, palette.gold, bridge);
    for (const x of [-1.05, -0.5, 0, 0.5, 1.05]) {
      rod(x, 0.36 + 0.44 * (1 - (x / 1.2) ** 2), z, 0.035, 0.55, palette.stone, bridge);
    }
  }

  // Chinese garden pavilion with curved eaves and lanterns.
  const pavilion = new THREE.Group();
  pavilion.position.set(1.15, 0.13, -0.9);
  pavilion.rotation.y = 0.1;
  garden.add(pavilion);
  box(0, 0.12, 0, 2.85, 0.24, 2.4, palette.edge, pavilion);
  box(0, 0.28, 0, 2.6, 0.12, 2.2, palette.stone, pavilion);
  for (const [w, y, z] of [
    [2.25, 0.08, 1.5],
    [1.9, 0.16, 1.32],
    [1.6, 0.25, 1.17],
  ]) {
    box(0, y, z, w, 0.14, 0.4, palette.stone, pavilion);
  }
  for (const x of [-0.98, 0.98]) {
    for (const z of [-0.78, 0.78]) {
      rod(x, 1.32, z, 0.075, 2.02, palette.red, pavilion);
      rod(x, 0.41, z, 0.14, 0.2, palette.gold, pavilion);
      box(x, 2.28, z, 0.26, 0.13, 0.25, palette.gold, pavilion);
    }
  }
  for (const z of [-0.8, 0.8]) box(0, 2.22, z, 2.15, 0.13, 0.13, palette.red, pavilion);
  for (const x of [-1.02, 1.02]) box(x, 2.22, 0, 0.13, 0.13, 1.65, palette.red, pavilion);

  function roof(width: number, depth: number, y: number, height: number) {
    const grid = 22;
    const vertices: number[] = [];
    const indices: number[] = [];
    const roofHeight = (u: number, v: number) =>
      height * (1 - Math.max(Math.abs(u), Math.abs(v))) +
      0.25 * Math.pow(Math.abs(u * v), 3);

    for (let j = 0; j <= grid; j++) {
      for (let i = 0; i <= grid; i++) {
        const u = (i / grid) * 2 - 1;
        const v = (j / grid) * 2 - 1;
        vertices.push((u * width) / 2, roofHeight(u, v), (v * depth) / 2);
      }
    }
    for (let j = 0; j < grid; j++) {
      for (let i = 0; i < grid; i++) {
        const a = j * (grid + 1) + i;
        const b = a + 1;
        const c = a + grid + 1;
        const d = c + 1;
        indices.push(a, c, b, b, c, d);
      }
    }
    const shape = new THREE.BufferGeometry();
    shape.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
    shape.setIndex(indices);
    shape.computeVertexNormals();
    geometry(shape);

    const m = mesh(shape, palette.roof, pavilion);
    m.position.y = y;

    for (const side of [-1, 1]) {
      tube(
        Array.from({ length: 13 }, (_, i) => {
          const u = i / 6 - 1;
          return new THREE.Vector3((u * width) / 2, y + roofHeight(u, side), (side * depth) / 2);
        }),
        0.035,
        palette.gold,
        pavilion,
      );
      tube(
        Array.from({ length: 13 }, (_, i) => {
          const v = i / 6 - 1;
          return new THREE.Vector3((side * width) / 2, y + roofHeight(side, v), (v * depth) / 2);
        }),
        0.035,
        palette.gold,
        pavilion,
      );
    }

    // Roof seams follow the curved surface, retaining detail in the small view.
    for (let i = -5; i <= 5; i++) {
      const u = i / 6;
      tube(
        Array.from({ length: 9 }, (_, j) => {
          const v = j / 4 - 1;
          return new THREE.Vector3((u * width) / 2, y + roofHeight(u, v) + 0.012, (v * depth) / 2);
        }),
        0.011,
        palette.jade,
        pavilion,
      );
    }
  }

  roof(3.6, 3.1, 2.36, 0.68);
  roof(1.95, 1.75, 3.1, 0.44);
  rod(0, 3.72, 0, 0.045, 0.38, palette.gold, pavilion);

  const finial = mesh(sphere, palette.gold, pavilion);
  finial.scale.setScalar(0.11);
  finial.position.y = 3.95;

  const lanternMaterial = material('#F4B448');
  lanternMaterial.emissive.set('#D85A2B');
  lanternMaterial.emissiveIntensity = 0.45;
  for (const x of [-0.78, 0.78]) {
    const lantern = mesh(sphere, lanternMaterial, pavilion);
    lantern.position.set(x, 1.93, 0.84);
    lantern.scale.set(0.12, 0.17, 0.12);
    rod(x, 1.71, 0.84, 0.015, 0.12, palette.gold, pavilion);
  }
  const glow = new THREE.PointLight('#FFBC5E', 3.4, 4.5, 2);
  glow.position.set(0, 1.8, 0.2);
  pavilion.add(glow);

  // Circular moon gate.
  const gate = new THREE.Group();
  gate.position.set(-2.18, 1.13, -1.25);
  gate.rotation.y = 0.2;
  garden.add(gate);
  mesh(geometry(new THREE.TorusGeometry(0.96, 0.13, 10, 56)), palette.stone, gate);
  for (const x of [-0.7, 0.7]) box(x, -0.94, 0, 0.42, 0.23, 0.48, palette.edge, gate);

  // Study steles are authored textures, not HTML text captured from the page.
  function glyphTexture(char: string, reading: string) {
    const surface = document.createElement('canvas');
    surface.width = 512;
    surface.height = 768;
    const ctx = surface.getContext('2d')!;
    ctx.strokeStyle = '#D3BC8170';
    ctx.lineWidth = 4;
    ctx.strokeRect(30, 30, 452, 708);
    ctx.fillStyle = '#F4E8BC';
    ctx.textAlign = 'center';
    ctx.font = '340px KaiTi, STKaiti, "Microsoft YaHei", serif';
    ctx.fillText(char, 256, 465);
    ctx.font = '32px Georgia, serif';
    ctx.fillStyle = '#E3D3A8';
    ctx.fillText(reading, 256, 610);
    const texture = new THREE.CanvasTexture(surface);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy());
    textures.add(texture);
    return texture;
  }

  function stele(
    char: string,
    reading: string,
    x: number,
    z: number,
    scale: number,
    angle: number,
  ) {
    const group = new THREE.Group();
    group.position.set(x, 0.15, z);
    group.rotation.y = angle;
    group.scale.setScalar(scale);
    garden.add(group);
    box(0, 0.08, 0, 1.5, 0.16, 0.8, palette.edge, group);
    box(0, 1.12, 0, 1.25, 2, 0.36, palette.jade, group);
    box(0, 2.16, 0, 1.37, 0.1, 0.48, palette.gold, group);
    const face = new THREE.MeshBasicMaterial({
      map: glyphTexture(char, reading),
      transparent: true,
      depthWrite: false,
    });
    materials.add(face);
    const inscription = mesh(geometry(new THREE.PlaneGeometry(1.22, 1.96)), face, group);
    inscription.position.set(0, 1.12, 0.187);
    inscription.castShadow = false;
    return group;
  }

  stele('学', 'xué', -2.8, 0.8, 1, 0.37);
  stele('习', 'xí', -3.25, -0.1, 0.72, 0.2);

  for (const [x, z, s] of [
    [3.35, 0.35, 0.36],
    [-3.9, 0.1, 0.4],
    [2.7, 2, 0.22],
    [-1.15, -2.4, 0.31],
  ]) {
    const stone = mesh(rock, palette.edge);
    stone.position.set(x, s * 0.55, z);
    stone.scale.set(s, 0.85 * s, 0.72 * s);
    stone.rotation.set(0.3, x, 0.2);
  }
  for (let i = 0; i < 6; i++) {
    const step = mesh(cylinder, palette.edge);
    step.position.set(-1.6 + i * 0.46, 0.108, -0.05 - i * 0.13);
    step.scale.set(0.18, 0.055, 0.14);
  }
  // Small lily pads keep the water legible without a costly reflective pass.
  for (const [x, z] of [
    [1.8, 1.6],
    [2.2, 1.25],
    [-1.7, 1.9],
  ]) {
    const lily = mesh(cylinder, palette.lily);
    lily.scale.set(0.18, 0.02, 0.14);
    lily.position.set(x, 0.115, z);
  }

  const moonMaterial = new THREE.MeshBasicMaterial({ color: '#E2AC3C', fog: false });
  materials.add(moonMaterial);
  const moon = mesh(geometry(new THREE.CircleGeometry(0.82, 64)), moonMaterial);
  moon.position.set(-1.6, 3.65, -3);
  moon.quaternion.copy(camera.quaternion);
  moon.castShadow = false;
  moon.receiveShadow = false;

  const cloudMaterial = material('#F5F2E5');
  const cloud = new THREE.Group();
  cloud.position.set(2.5, 4, -2.4);
  garden.add(cloud);
  for (let i = 0; i < 3; i++) {
    const m = mesh(sphere, cloudMaterial, cloud);
    m.position.x = (i - 1) * 0.48;
    m.scale.set(0.55, 0.14 + (i === 1 ? 0.1 : 0), 0.2);
    m.castShadow = false;
  }

  const shadowMaterial = new THREE.ShadowMaterial({ color: '#365342', opacity: 0.22 });
  materials.add(shadowMaterial);
  const shadow = mesh(geometry(new THREE.PlaneGeometry(28, 22)), shadowMaterial, scene);
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = -1.12;
  shadow.castShadow = false;

  // One batched firefly/mote Points layer hovering softly above the garden.
  const moteSurface = document.createElement('canvas');
  moteSurface.width = 64;
  moteSurface.height = 64;
  const moteCtx = moteSurface.getContext('2d');
  if (moteCtx) {
    const radial = moteCtx.createRadialGradient(32, 32, 0, 32, 32, 32);
    radial.addColorStop(0, 'rgba(255, 250, 235, 1)');
    radial.addColorStop(0.42, 'rgba(255, 240, 195, 0.45)');
    radial.addColorStop(1, 'rgba(255, 240, 195, 0)');
    moteCtx.fillStyle = radial;
    moteCtx.fillRect(0, 0, 64, 64);
  }
  const moteTexture = new THREE.CanvasTexture(moteSurface);
  moteTexture.colorSpace = THREE.SRGBColorSpace;
  textures.add(moteTexture);

  const moteBase = new Float32Array(MOTE_COUNT * 3);
  const moteCoords = new Float32Array(MOTE_COUNT * 3);
  const motePhases = new Float32Array(MOTE_COUNT);
  const moteSpeeds = new Float32Array(MOTE_COUNT);
  for (let i = 0; i < MOTE_COUNT; i++) {
    const angle = (i / MOTE_COUNT) * Math.PI * 2 + 0.4;
    const radius = 1.4 + ((i * 37) % 10) * 0.22;
    const x = Math.cos(angle) * radius;
    const y = 0.75 + ((i * 53) % 11) * 0.26;
    const z = Math.sin(angle) * radius * 0.82;
    moteBase[i * 3] = x;
    moteBase[i * 3 + 1] = y;
    moteBase[i * 3 + 2] = z;
    moteCoords[i * 3] = x;
    moteCoords[i * 3 + 1] = y;
    moteCoords[i * 3 + 2] = z;
    motePhases[i] = i * 1.17;
    moteSpeeds[i] = 0.45 + (i % 5) * 0.14;
  }
  const moteGeo = geometry(new THREE.BufferGeometry());
  const motePosAttr = new THREE.BufferAttribute(moteCoords, 3);
  moteGeo.setAttribute('position', motePosAttr);

  const moteMaterial = new THREE.PointsMaterial({
    map: moteTexture,
    color: '#DDA12E',
    size: 0.24,
    transparent: true,
    opacity: 0.44,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  materials.add(moteMaterial);
  const motes = new THREE.Points(moteGeo, moteMaterial);
  garden.add(motes);

  // Bake static local transforms and merge by material. Keep the cloud,
  // transparent inscriptions, ripples, and motes separate.
  garden.updateMatrixWorld(true);
  const inverseGarden = garden.matrixWorld.clone().invert();
  const batches = new Map<
    string,
    {
      surface: THREE.Material;
      cast: boolean;
      receive: boolean;
      parts: THREE.BufferGeometry[];
      objects: THREE.Mesh[];
    }
  >();
  garden.traverse((object) => {
    if (
      !(object instanceof THREE.Mesh) ||
      object.parent === cloud ||
      Array.isArray(object.material) ||
      object.material.transparent
    ) {
      return;
    }
    const key = object.material.uuid + Number(object.castShadow) + Number(object.receiveShadow);
    let batch = batches.get(key);
    if (!batch) {
      batch = {
        surface: object.material,
        cast: object.castShadow,
        receive: object.receiveShadow,
        parts: [],
        objects: [],
      };
      batches.set(key, batch);
    }
    const part = object.geometry.index ? object.geometry.toNonIndexed() : object.geometry.clone();
    part.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inverseGarden, object.matrixWorld));
    batch.parts.push(part);
    batch.objects.push(object);
  });
  for (const batch of batches.values()) {
    const combined = mergeGeometries(batch.parts, false);
    if (combined) {
      geometry(combined);
      const object = mesh(combined, batch.surface);
      object.castShadow = batch.cast;
      object.receiveShadow = batch.receive;
      for (const old of batch.objects) old.removeFromParent();
    }
    for (const part of batch.parts) part.dispose();
  }

  let activeTheme: 'light' | 'dark' = initialTheme;
  let baseLanternIntensity = 0.4;
  let baseGlowIntensity = 3.2;

  function applyTheme(nextTheme: 'light' | 'dark') {
    activeTheme = nextTheme;
    if (nextTheme === 'dark') {
      fog.color.set('#171E1B');
      hemiLight.color.set('#7EB8A3');
      hemiLight.groundColor.set('#182821');
      hemiLight.intensity = 1.35;
      sunlight.color.set('#C4E4D6');
      sunlight.intensity = 2.1;
      moonMaterial.color.set('#FCE28B');
      baseLanternIntensity = 1.2;
      baseGlowIntensity = 5.8;
      glow.color.set('#FFBC5E');
      shadowMaterial.color.set('#0A120E');
      shadowMaterial.opacity = 0.34;
      moteMaterial.color.set('#FAD973');
      moteMaterial.opacity = 0.9;
      moteMaterial.size = 0.28;
      for (const r of ripples) r.mat.color.set('#82D6F4');
    } else {
      fog.color.set('#F3F0E5');
      hemiLight.color.set('#FFF6DE');
      hemiLight.groundColor.set('#54715F');
      hemiLight.intensity = 1.8;
      sunlight.color.set('#FFF5DF');
      sunlight.intensity = 3.3;
      moonMaterial.color.set('#E2AC3C');
      baseLanternIntensity = 0.45;
      baseGlowIntensity = 3.4;
      glow.color.set('#FFBC5E');
      shadowMaterial.color.set('#365342');
      shadowMaterial.opacity = 0.22;
      moteMaterial.color.set('#DDA12E');
      moteMaterial.opacity = 0.44;
      moteMaterial.size = 0.22;
      for (const r of ripples) r.mat.color.set('#D6EEF6');
    }
    lanternMaterial.emissiveIntensity = baseLanternIntensity;
    glow.intensity = baseGlowIntensity;
  }

  applyTheme(initialTheme);

  let rotationX = 0;
  let rotationY = 0;
  let dead = false;

  return {
    setTheme(nextTheme) {
      if (dead) return;
      applyTheme(nextTheme);
    },
    resize(width, height) {
      if (dead) return;
      const aspect = Math.max(0.5, width / Math.max(1, height));
      const view = aspect < 1.25 ? 10.6 : 9.5;
      camera.left = (-view * aspect) / 2;
      camera.right = (view * aspect) / 2;
      camera.top = view / 2;
      camera.bottom = -view / 2;
      camera.updateProjectionMatrix();
      const pixelBudget = 1_600_000;
      renderer.setPixelRatio(
        Math.min(
          window.devicePixelRatio || 1,
          1.75,
          Math.sqrt(pixelBudget / Math.max(1, width * height)),
        ),
      );
      renderer.setSize(width, height, false);
    },
    render(time, x, y, motion) {
      if (dead) return;
      if (motion) {
        rotationX += (y * 0.035 - rotationX) * 0.07;
        rotationY += (x * 0.13 - rotationY) * 0.07;
        garden.position.y = Math.sin(time * 0.00075) * 0.045;
        cloud.position.x = 2.5 + Math.sin(time * 0.00028) * 0.55;
        cloud.position.y = 4 + Math.sin(time * 0.00045) * 0.08;
      } else {
        rotationX = 0;
        rotationY = 0;
        garden.position.y = 0;
        cloud.position.x = 2.5;
        cloud.position.y = 4;
      }
      garden.rotation.set(rotationX, -0.13 + rotationY, 0);

      for (const ripple of ripples) {
        if (motion) {
          const cycle = (((time * 0.00024 + ripple.phase) % 1) + 1) % 1;
          const scale = 0.72 + cycle * 0.76;
          ripple.mesh.scale.set(scale, scale, 1);
          ripple.mat.opacity = 0.58 * (1 - cycle * 0.75) * Math.sin(cycle * Math.PI);
        } else {
          ripple.mesh.scale.set(1, 1, 1);
          ripple.mat.opacity = 0.45;
        }
      }

      const breath = motion ? Math.sin(time * 0.0018) : 0;
      lanternMaterial.emissiveIntensity =
        baseLanternIntensity + breath * (activeTheme === 'dark' ? 0.22 : 0.08);
      glow.intensity = baseGlowIntensity + breath * (activeTheme === 'dark' ? 0.9 : 0.35);

      if (motion) {
        const arr = motePosAttr.array as Float32Array;
        const sec = time * 0.001;
        for (let i = 0; i < MOTE_COUNT; i++) {
          const i3 = i * 3;
          const ph = motePhases[i];
          const sp = moteSpeeds[i];
          arr[i3] = moteBase[i3] + Math.sin(sec * sp + ph) * 0.28;
          arr[i3 + 1] = moteBase[i3 + 1] + Math.cos(sec * sp * 0.8 + ph) * 0.22;
          arr[i3 + 2] = moteBase[i3 + 2] + Math.sin(sec * sp * 0.65 + ph * 1.7) * 0.26;
        }
        motePosAttr.needsUpdate = true;
      }

      renderer.render(scene, camera);
      const calls = String(renderer.info.render.calls);
      const triangles = String(renderer.info.render.triangles);
      if (canvas.dataset.drawCalls !== calls) canvas.dataset.drawCalls = calls;
      if (canvas.dataset.triangles !== triangles) canvas.dataset.triangles = triangles;
    },
    dispose() {
      if (dead) return;
      dead = true;
      for (const item of geometries) item.dispose();
      for (const item of materials) item.dispose();
      for (const item of textures) item.dispose();
      sunlight.shadow.map?.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };
}
