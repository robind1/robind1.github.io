import * as THREE from 'three';
import { HOTSPOT_META } from '../data/studio';
import type { HotspotManager } from './hotspots';
import {
  createUltrawideScreenTexture,
  createVenturesBoardTexture,
} from './textures';

export interface FurnitureAnimationHandles {
  update: (elapsed: number, dt: number, nightFactor: number, audioPlaying: boolean) => void;
  toggleLampVisual: () => boolean;
}

function enableShadows(obj: THREE.Object3D, cast = true, receive = true): void {
  obj.traverse((child) => {
    if ((child as THREE.Mesh).isMesh) {
      child.castShadow = cast;
      child.receiveShadow = receive;
    }
  });
}

function registerZone(
  hotspots: HotspotManager,
  id: string,
  object: THREE.Object3D
): void {
  const meta = HOTSPOT_META[id];
  if (!meta) return;
  hotspots.register({
    id,
    object,
    label: meta.label,
    subtitle: meta.subtitle,
  });
}

function createDeskChair(color = 0x5c3a28): THREE.Group {
  const chair = new THREE.Group();
  const baseMat = new THREE.MeshStandardMaterial({
    color: 0x222428,
    roughness: 0.5,
    metalness: 0.5,
  });
  const seatMat = new THREE.MeshStandardMaterial({
    color,
    roughness: 0.72,
  });

  // Stem & 5-star base
  const stem = new THREE.Mesh(
    new THREE.CylinderGeometry(0.04, 0.04, 0.34, 8),
    baseMat
  );
  stem.position.y = 0.22;
  chair.add(stem);

  for (let i = 0; i < 5; i++) {
    const leg = new THREE.Mesh(
      new THREE.BoxGeometry(0.04, 0.03, 0.34),
      baseMat
    );
    const a = (i / 5) * Math.PI * 2;
    leg.position.set(Math.sin(a) * 0.14, 0.04, Math.cos(a) * 0.14);
    leg.rotation.y = a;
    chair.add(leg);
  }

  const seat = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.08, 0.46), seatMat);
  seat.position.y = 0.42;
  chair.add(seat);

  const back = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.46, 0.07), seatMat);
  back.position.set(0, 0.68, -0.2);
  back.rotation.x = -0.08;
  chair.add(back);

  return chair;
}

function createPottedPlant(scale = 1): THREE.Group {
  const plant = new THREE.Group();
  const potMat = new THREE.MeshStandardMaterial({
    color: 0x8f887d,
    roughness: 0.85,
  });
  const soilMat = new THREE.MeshStandardMaterial({
    color: 0x3b2f26,
    roughness: 0.95,
  });
  const stemMat = new THREE.MeshStandardMaterial({
    color: 0x5e4934,
    roughness: 0.9,
  });
  const leafMat = new THREE.MeshStandardMaterial({
    color: 0x628b59,
    roughness: 0.75,
    flatShading: true,
  });

  const pot = new THREE.Mesh(
    new THREE.CylinderGeometry(0.24 * scale, 0.17 * scale, 0.42 * scale, 10),
    potMat
  );
  pot.position.y = 0.21 * scale;
  plant.add(pot);

  const soil = new THREE.Mesh(
    new THREE.CylinderGeometry(0.22 * scale, 0.22 * scale, 0.04 * scale, 10),
    soilMat
  );
  soil.position.y = 0.41 * scale;
  plant.add(soil);

  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.03 * scale, 0.05 * scale, 0.78 * scale, 6),
    stemMat
  );
  trunk.position.y = 0.76 * scale;
  plant.add(trunk);

  const clusters: [number, number, number, number][] = [
    [0, 1.28, 0, 0.34],
    [0.18, 1.15, 0.14, 0.26],
    [-0.2, 1.12, -0.1, 0.27],
    [0.08, 1.0, -0.18, 0.22],
  ];
  for (const [lx, ly, lz, r] of clusters) {
    const leaf = new THREE.Mesh(
      new THREE.IcosahedronGeometry(r * scale, 0),
      leafMat
    );
    leaf.position.set(lx * scale, ly * scale, lz * scale);
    plant.add(leaf);
  }

  return plant;
}

function createDNAHelix(): THREE.Group {
  const dna = new THREE.Group();
  const strandAMat = new THREE.MeshStandardMaterial({
    color: 0x2dd4bf,
    emissive: 0x14b8a6,
    emissiveIntensity: 0.55,
    roughness: 0.25,
  });
  const strandBMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    emissive: 0xd97706,
    emissiveIntensity: 0.45,
    roughness: 0.25,
  });
  const rungMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    emissive: 0x38bdf8,
    emissiveIntensity: 0.25,
    roughness: 0.4,
  });

  const steps = 16;
  const height = 1.75;
  const radius = 0.36;

  for (let i = 0; i < steps; i++) {
    const t = i / (steps - 1);
    const angle = t * Math.PI * 3.1;
    const y = (t - 0.5) * height;

    const ax = Math.cos(angle) * radius;
    const az = Math.sin(angle) * radius;
    const bx = -ax;
    const bz = -az;

    const nodeA = new THREE.Mesh(
      new THREE.SphereGeometry(0.068, 10, 10),
      strandAMat
    );
    nodeA.position.set(ax, y, az);
    dna.add(nodeA);

    const nodeB = new THREE.Mesh(
      new THREE.SphereGeometry(0.068, 10, 10),
      strandBMat
    );
    nodeB.position.set(bx, y, bz);
    dna.add(nodeB);

    if (i % 2 === 0) {
      const rung = new THREE.Mesh(
        new THREE.CylinderGeometry(0.022, 0.022, radius * 2, 6),
        rungMat
      );
      rung.position.set(0, y, 0);
      rung.rotation.z = Math.PI / 2;
      rung.rotation.y = -angle;
      dna.add(rung);
    }
  }

  dna.rotation.z = 0.22;
  return dna;
}

export function createStudioFurniture(
  scene: THREE.Scene,
  hotspots: HotspotManager
): FurnitureAnimationHandles {
  const root = new THREE.Group();
  root.name = 'StudioFurniture';
  scene.add(root);

  const darkMetal = new THREE.MeshStandardMaterial({
    color: 0x22252a,
    roughness: 0.45,
    metalness: 0.4,
  });
  const walnutMat = new THREE.MeshStandardMaterial({
    color: 0x6b4b33,
    roughness: 0.65,
  });
  const oakMat = new THREE.MeshStandardMaterial({
    color: 0xc29e73,
    roughness: 0.68,
  });
  const creamMat = new THREE.MeshStandardMaterial({
    color: 0xeae4d8,
    roughness: 0.78,
  });

  // =========================================================================
  // 1. CENTRAL HERO WORKSTATION (#work)
  // =========================================================================
  const workGroup = new THREE.Group();
  workGroup.position.set(4.2, 0, -3.8);

  const workRug = new THREE.Mesh(
    new THREE.BoxGeometry(3.3, 0.02, 2.4),
    new THREE.MeshStandardMaterial({ color: 0x9b8b7a, roughness: 0.96 })
  );
  workRug.position.y = 0.01;
  workGroup.add(workRug);

  const deskTop = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.08, 0.95), walnutMat);
  deskTop.position.set(0, 0.75, 0);
  workGroup.add(deskTop);

  for (const lx of [-0.95, 0.95]) {
    for (const lz of [-0.38, 0.38]) {
      const leg = new THREE.Mesh(
        new THREE.BoxGeometry(0.06, 0.72, 0.06),
        darkMetal
      );
      leg.position.set(lx, 0.36, lz);
      workGroup.add(leg);
    }
  }

  // Ultrawide curved monitor (3 angled panels for crisp curved look)
  const ultrawideTex = createUltrawideScreenTexture();
  const screenMat = new THREE.MeshStandardMaterial({
    map: ultrawideTex,
    emissiveMap: ultrawideTex,
    emissive: 0xffffff,
    emissiveIntensity: 0.55,
    roughness: 0.25,
  });

  const monitorGroup = new THREE.Group();
  monitorGroup.position.set(0, 1.08, -0.2);

  const standNeck = new THREE.Mesh(
    new THREE.BoxGeometry(0.1, 0.3, 0.06),
    darkMetal
  );
  standNeck.position.set(0, -0.18, -0.05);
  monitorGroup.add(standNeck);

  const standBase = new THREE.Mesh(
    new THREE.BoxGeometry(0.45, 0.03, 0.25),
    darkMetal
  );
  standBase.position.set(0, -0.32, 0.02);
  monitorGroup.add(standBase);

  const monitorBack = new THREE.Mesh(
    new THREE.BoxGeometry(1.32, 0.46, 0.05),
    darkMetal
  );
  monitorGroup.add(monitorBack);

  const monitorFace = new THREE.Mesh(new THREE.PlaneGeometry(1.26, 0.41), screenMat);
  monitorFace.position.z = 0.027;
  monitorGroup.add(monitorFace);
  workGroup.add(monitorGroup);

  // Keyboard, mouse & coffee mug
  const kb = new THREE.Mesh(
    new THREE.BoxGeometry(0.52, 0.025, 0.18),
    new THREE.MeshStandardMaterial({ color: 0x32363e, roughness: 0.6 })
  );
  kb.position.set(-0.06, 0.805, 0.18);
  workGroup.add(kb);

  const mouse = new THREE.Mesh(
    new THREE.BoxGeometry(0.09, 0.025, 0.13),
    darkMetal
  );
  mouse.position.set(0.32, 0.805, 0.18);
  workGroup.add(mouse);

  // PC Tower
  const tower = new THREE.Mesh(
    new THREE.BoxGeometry(0.26, 0.52, 0.48),
    darkMetal
  );
  tower.position.set(-0.82, 1.05, -0.1);
  workGroup.add(tower);

  const towerLed = new THREE.Mesh(
    new THREE.BoxGeometry(0.02, 0.38, 0.02),
    new THREE.MeshStandardMaterial({
      color: 0x2dd4bf,
      emissive: 0x2dd4bf,
      emissiveIntensity: 0.9,
    })
  );
  towerLed.position.set(-0.69, 1.05, 0.14);
  workGroup.add(towerLed);

  // Brass desk lamp
  const deskLampBase = new THREE.Mesh(
    new THREE.CylinderGeometry(0.08, 0.09, 0.04, 12),
    new THREE.MeshStandardMaterial({ color: 0xb58b5a, metalness: 0.6, roughness: 0.35 })
  );
  deskLampBase.position.set(-0.76, 0.81, 0.22);
  workGroup.add(deskLampBase);

  const deskLampStem = new THREE.Mesh(
    new THREE.CylinderGeometry(0.015, 0.015, 0.34, 8),
    new THREE.MeshStandardMaterial({ color: 0xb58b5a, metalness: 0.6, roughness: 0.35 })
  );
  deskLampStem.position.set(-0.76, 0.98, 0.22);
  workGroup.add(deskLampStem);

  const deskLampShade = new THREE.Mesh(
    new THREE.ConeGeometry(0.11, 0.14, 12),
    new THREE.MeshStandardMaterial({
      color: 0x2b2d30,
      emissive: 0xffb347,
      emissiveIntensity: 0.25,
    })
  );
  deskLampShade.position.set(-0.7, 1.14, 0.22);
  deskLampShade.rotation.z = -0.35;
  workGroup.add(deskLampShade);

  const heroChair = createDeskChair(0x6b402a);
  heroChair.position.set(0.05, 0, 0.72);
  heroChair.rotation.y = Math.PI;
  workGroup.add(heroChair);

  enableShadows(workGroup);
  workRug.castShadow = false;
  root.add(workGroup);
  registerZone(hotspots, 'work', workGroup);

  // =========================================================================
  // 2. SEQUENCING GLASS POD + FLOATING 3D DNA HELIX (#genomics)
  // =========================================================================
  const genomicsGroup = new THREE.Group();
  genomicsGroup.position.set(-5.55, 0, -4.15);

  // Base platform
  const podBase = new THREE.Mesh(
    new THREE.BoxGeometry(2.2, 0.06, 2.2),
    new THREE.MeshStandardMaterial({ color: 0x252b36, roughness: 0.6 })
  );
  podBase.position.y = 0.03;
  genomicsGroup.add(podBase);

  // Dark aluminum frame posts
  const frameCorners: [number, number][] = [
    [-1.06, -1.06],
    [1.06, -1.06],
    [-1.06, 1.06],
    [1.06, 1.06],
  ];
  for (const [fx, fz] of frameCorners) {
    const post = new THREE.Mesh(
      new THREE.BoxGeometry(0.07, 2.35, 0.07),
      darkMetal
    );
    post.position.set(fx, 1.18, fz);
    genomicsGroup.add(post);
  }

  // Top frame beams
  const topBeams: [number, number, number, number][] = [
    [0, -1.06, 2.18, 0.07],
    [0, 1.06, 2.18, 0.07],
    [-1.06, 0, 0.07, 2.18],
    [1.06, 0, 0.07, 2.18],
  ];
  for (const [bx, bz, bw, bd] of topBeams) {
    const beam = new THREE.Mesh(
      new THREE.BoxGeometry(bw, 0.07, bd),
      darkMetal
    );
    beam.position.set(bx, 2.35, bz);
    genomicsGroup.add(beam);
  }

  // Smoked translucent glass walls
  const podGlassMat = new THREE.MeshPhysicalMaterial({
    color: 0x1e293b,
    transparent: true,
    opacity: 0.42,
    roughness: 0.12,
    metalness: 0.08,
  });

  const backGlass = new THREE.Mesh(new THREE.PlaneGeometry(2.08, 2.28), podGlassMat);
  backGlass.position.set(0, 1.18, -1.06);
  genomicsGroup.add(backGlass);

  const leftGlass = new THREE.Mesh(new THREE.PlaneGeometry(2.08, 2.28), podGlassMat);
  leftGlass.position.set(-1.06, 1.18, 0);
  leftGlass.rotation.y = Math.PI / 2;
  genomicsGroup.add(leftGlass);

  const rightGlass = new THREE.Mesh(new THREE.PlaneGeometry(2.08, 2.28), podGlassMat);
  rightGlass.position.set(1.06, 1.18, 0);
  rightGlass.rotation.y = -Math.PI / 2;
  genomicsGroup.add(rightGlass);

  // Front partial glass door
  const frontGlass = new THREE.Mesh(new THREE.PlaneGeometry(1.15, 2.28), podGlassMat);
  frontGlass.position.set(-0.46, 1.18, 1.06);
  genomicsGroup.add(frontGlass);

  // Sequencing bench & ONT PromethION-style instrument inside pod
  const seqBench = new THREE.Mesh(
    new THREE.BoxGeometry(1.5, 0.72, 0.72),
    new THREE.MeshStandardMaterial({ color: 0x333c4a, roughness: 0.55 })
  );
  seqBench.position.set(0, 0.39, -0.55);
  genomicsGroup.add(seqBench);

  const ontBox = new THREE.Mesh(
    new THREE.BoxGeometry(0.85, 0.34, 0.46),
    new THREE.MeshStandardMaterial({ color: 0x161b22, roughness: 0.4, metalness: 0.5 })
  );
  ontBox.position.set(-0.15, 0.92, -0.55);
  genomicsGroup.add(ontBox);

  const ontGlow = new THREE.Mesh(
    new THREE.BoxGeometry(0.65, 0.06, 0.02),
    new THREE.MeshStandardMaterial({
      color: 0x2dd4bf,
      emissive: 0x2dd4bf,
      emissiveIntensity: 1.1,
    })
  );
  ontGlow.position.set(-0.15, 0.96, -0.31);
  genomicsGroup.add(ontGlow);

  // Floating rotating 3D DNA Double Helix overhead!
  const dnaHelix = createDNAHelix();
  dnaHelix.position.set(0, 3.2, 0);
  genomicsGroup.add(dnaHelix);

  enableShadows(genomicsGroup);
  backGlass.castShadow = false;
  leftGlass.castShadow = false;
  rightGlass.castShadow = false;
  frontGlass.castShadow = false;
  root.add(genomicsGroup);
  registerZone(hotspots, 'genomics', genomicsGroup);

  // =========================================================================
  // 4. VENTURES LOUNGE: CLARUS HEALTHCARE & VISASNAP (#ventures)
  // =========================================================================
  const venturesGroup = new THREE.Group();
  venturesGroup.position.set(-4.7, 0, 2.35);

  const venturesRug = new THREE.Mesh(
    new THREE.BoxGeometry(2.75, 0.02, 2.65),
    new THREE.MeshStandardMaterial({ color: 0x5d2428, roughness: 0.95 })
  );
  venturesRug.position.y = 0.01;
  venturesGroup.add(venturesRug);

  const chairColor = new THREE.MeshStandardMaterial({
    color: 0x8d5239,
    roughness: 0.82,
  });
  const createArmchair = (px: number, pz: number, rotY: number) => {
    const c = new THREE.Group();
    c.position.set(px, 0, pz);
    c.rotation.y = rotY;
    const base = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.36, 0.74), chairColor);
    base.position.y = 0.22;
    c.add(base);
    const back = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.48, 0.16), chairColor);
    back.position.set(0, 0.56, -0.29);
    c.add(back);
    for (const ax of [-0.32, 0.32]) {
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.28, 0.72), chairColor);
      arm.position.set(ax, 0.44, 0);
      c.add(arm);
    }
    return c;
  };

  venturesGroup.add(createArmchair(-0.68, -0.38, 0.45));
  venturesGroup.add(createArmchair(0.58, -0.45, -0.55));

  const roundTable = new THREE.Mesh(
    new THREE.CylinderGeometry(0.32, 0.32, 0.04, 16),
    creamMat
  );
  roundTable.position.set(-0.05, 0.45, 0.22);
  venturesGroup.add(roundTable);
  const tableStem = new THREE.Mesh(
    new THREE.CylinderGeometry(0.03, 0.08, 0.44, 10),
    darkMetal
  );
  tableStem.position.set(-0.05, 0.22, 0.22);
  venturesGroup.add(tableStem);

  // Museum pedestal & Ventures showcase board (Clarus Healthcare & VisaSnap)
  const pedestal = new THREE.Mesh(
    new THREE.BoxGeometry(0.55, 0.85, 0.55),
    new THREE.MeshStandardMaterial({ color: 0x2b2d33, roughness: 0.55 })
  );
  pedestal.position.set(-0.05, 0.425, 1.05);
  venturesGroup.add(pedestal);

  const boardTex = createVenturesBoardTexture();
  const boardScreenMat = new THREE.MeshStandardMaterial({
    map: boardTex,
    emissiveMap: boardTex,
    emissive: 0xffffff,
    emissiveIntensity: 0.45,
    roughness: 0.3,
  });

  const boardFrame = new THREE.Mesh(
    new THREE.BoxGeometry(1.16, 0.62, 0.06),
    darkMetal
  );
  boardFrame.position.set(-0.05, 1.18, 1.05);
  boardFrame.rotation.x = -0.18;
  venturesGroup.add(boardFrame);

  const boardFace = new THREE.Mesh(
    new THREE.PlaneGeometry(1.08, 0.54),
    boardScreenMat
  );
  boardFace.position.set(-0.05, 1.18, 1.085);
  boardFace.rotation.x = -0.18;
  venturesGroup.add(boardFace);

  enableShadows(venturesGroup);
  venturesRug.castShadow = false;
  root.add(venturesGroup);
  registerZone(hotspots, 'ventures', venturesGroup);

  // =========================================================================
  // 8. REFERENCE BOOKSHELF & LAB PLANT (#stack)
  // =========================================================================
  const stackGroup = new THREE.Group();
  stackGroup.position.set(-1.6, 0, -5.05);

  const shelfFrame = new THREE.Mesh(
    new THREE.BoxGeometry(2.05, 2.5, 0.46),
    walnutMat
  );
  shelfFrame.position.y = 1.25;
  stackGroup.add(shelfFrame);

  // Book rows
  const bookColors = [
    0x2563eb, 0xd97706, 0x0f766e, 0x991b1b, 0x4f46e5, 0xe5e0d4, 0x334155,
  ];
  for (let row = 0; row < 4; row++) {
    const sy = 0.4 + row * 0.56;
    const shelfBoard = new THREE.Mesh(
      new THREE.BoxGeometry(1.94, 0.04, 0.44),
      oakMat
    );
    shelfBoard.position.set(0, sy - 0.18, 0.04);
    stackGroup.add(shelfBoard);

    for (let b = 0; b < 11; b++) {
      const bw = 0.1 + ((b + row) % 3) * 0.03;
      const bh = 0.28 + ((b * 3 + row) % 4) * 0.045;
      const book = new THREE.Mesh(
        new THREE.BoxGeometry(bw, bh, 0.26),
        new THREE.MeshStandardMaterial({
          color: bookColors[(b + row * 2) % bookColors.length],
          roughness: 0.78,
        })
      );
      book.position.set(-0.84 + b * 0.165, sy + bh * 0.5 - 0.16, 0.08);
      stackGroup.add(book);
    }
  }

  const stackPlant = createPottedPlant(1.05);
  stackPlant.position.set(1.25, 0, 0.1);
  stackGroup.add(stackPlant);

  enableShadows(stackGroup);
  root.add(stackGroup);
  registerZone(hotspots, 'stack', stackGroup);

  // =========================================================================
  // 10. MEETING ROOM CORNER (#contact)
  // =========================================================================
  const contactGroup = new THREE.Group();
  contactGroup.position.set(4.6, 0, 2.1);

  const meetRug = new THREE.Mesh(
    new THREE.BoxGeometry(3.4, 0.02, 3.6),
    new THREE.MeshStandardMaterial({ color: 0x575b63, roughness: 0.95 })
  );
  meetRug.position.y = 0.01;
  contactGroup.add(meetRug);

  // Slat partition divider on left side of meeting room
  const partition = new THREE.Mesh(
    new THREE.BoxGeometry(0.14, 2.25, 2.55),
    walnutMat
  );
  partition.position.set(-1.7, 1.125, -0.15);
  contactGroup.add(partition);

  const tv = new THREE.Mesh(
    new THREE.BoxGeometry(0.06, 0.92, 1.45),
    darkMetal
  );
  tv.position.set(-1.6, 1.45, -0.15);
  contactGroup.add(tv);

  // Conference table
  const confTop = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.06, 2.3), creamMat);
  confTop.position.set(0.1, 0.74, 0);
  contactGroup.add(confTop);

  const confBase = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.72, 1.45), darkMetal);
  confBase.position.set(0.1, 0.36, 0);
  contactGroup.add(confBase);

  // 6 navy conference chairs
  const chairOffsets: [number, number, number][] = [
    [-0.78, -0.62, Math.PI / 2],
    [-0.78, 0.62, Math.PI / 2],
    [0.98, -0.62, -Math.PI / 2],
    [0.98, 0.62, -Math.PI / 2],
    [0.1, -1.32, 0],
    [0.1, 1.32, Math.PI],
  ];
  for (const [cx, cz, rot] of chairOffsets) {
    const mc = createDeskChair(0x284364);
    mc.position.set(cx, 0, cz);
    mc.rotation.y = rot;
    contactGroup.add(mc);
  }

  const cornerPlant = createPottedPlant(0.95);
  cornerPlant.position.set(-1.35, 0, -1.7);
  contactGroup.add(cornerPlant);

  enableShadows(contactGroup);
  meetRug.castShadow = false;
  root.add(contactGroup);
  registerZone(hotspots, 'contact', contactGroup);

  // =========================================================================
  // 11. FRONT LOUNGE PROPS (#sofa, #lamp, #vinyl)
  // =========================================================================
  // Sofa
  const sofaGroup = new THREE.Group();
  sofaGroup.position.set(0.35, 0, 4.45);

  const sofaSeat = new THREE.Mesh(
    new THREE.BoxGeometry(1.85, 0.36, 0.84),
    creamMat
  );
  sofaSeat.position.y = 0.24;
  sofaGroup.add(sofaSeat);

  const sofaBack = new THREE.Mesh(
    new THREE.BoxGeometry(1.85, 0.48, 0.18),
    creamMat
  );
  sofaBack.position.set(0, 0.56, 0.33);
  sofaGroup.add(sofaBack);

  for (const ax of [-0.85, 0.85]) {
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.34, 0.84), creamMat);
    arm.position.set(ax, 0.44, 0);
    sofaGroup.add(arm);
  }
  enableShadows(sofaGroup);
  root.add(sofaGroup);
  registerZone(hotspots, 'sofa', sofaGroup);

  // Brass arc floor lamp
  const lampGroup = new THREE.Group();
  lampGroup.position.set(1.9, 0, 4.4);
  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xb58b5a,
    metalness: 0.65,
    roughness: 0.3,
  });
  const lampBase = new THREE.Mesh(
    new THREE.CylinderGeometry(0.18, 0.2, 0.05, 14),
    brassMat
  );
  lampBase.position.y = 0.025;
  lampGroup.add(lampBase);
  const lampPole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.022, 0.022, 1.85, 8),
    brassMat
  );
  lampPole.position.y = 0.95;
  lampGroup.add(lampPole);
  const lampShadeMat = new THREE.MeshStandardMaterial({
    color: 0x2a2b2f,
    emissive: 0xffb86b,
    emissiveIntensity: 0.35,
  });
  const lampShade = new THREE.Mesh(
    new THREE.CylinderGeometry(0.12, 0.2, 0.22, 14),
    lampShadeMat
  );
  lampShade.position.set(-0.18, 1.82, -0.15);
  lampGroup.add(lampShade);
  enableShadows(lampGroup);
  root.add(lampGroup);
  registerZone(hotspots, 'lamp', lampGroup);

  // Vinyl Turntable Credenza
  const vinylGroup = new THREE.Group();
  vinylGroup.position.set(-1.35, 0, 4.45);
  const vinylCab = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.55, 0.5), oakMat);
  vinylCab.position.y = 0.275;
  vinylGroup.add(vinylCab);

  const playerBase = new THREE.Mesh(
    new THREE.BoxGeometry(0.48, 0.06, 0.38),
    darkMetal
  );
  playerBase.position.set(0.1, 0.58, 0);
  vinylGroup.add(playerBase);

  const vinylDisc = new THREE.Mesh(
    new THREE.CylinderGeometry(0.15, 0.15, 0.015, 20),
    new THREE.MeshStandardMaterial({ color: 0x111216, roughness: 0.3 })
  );
  vinylDisc.position.set(0.06, 0.62, 0);
  vinylGroup.add(vinylDisc);

  const vinylLabel = new THREE.Mesh(
    new THREE.CylinderGeometry(0.045, 0.045, 0.018, 14),
    new THREE.MeshStandardMaterial({ color: 0xd4a674 })
  );
  vinylLabel.position.set(0.06, 0.621, 0);
  vinylGroup.add(vinylLabel);

  enableShadows(vinylGroup);
  root.add(vinylGroup);
  registerZone(hotspots, 'vinyl', vinylGroup);

  // Animation state
  let lampOn = true;

  return {
    update: (elapsed, dt, nightFactor, audioPlaying) => {
      // Gentle DNA Helix float & rotation
      dnaHelix.rotation.y = elapsed * 0.45;
      dnaHelix.position.y = 3.22 + Math.sin(elapsed * 1.4) * 0.09;

      // Screen & lamp emissive modulation
      const screenGlow = THREE.MathUtils.lerp(0.48, 0.92, nightFactor);
      screenMat.emissiveIntensity = screenGlow;
      boardScreenMat.emissiveIntensity = THREE.MathUtils.lerp(0.4, 0.78, nightFactor);

      lampShadeMat.emissiveIntensity = lampOn
        ? THREE.MathUtils.lerp(0.25, 0.95, nightFactor)
        : 0;

      // Vinyl disc spin when music plays
      if (audioPlaying) {
        vinylDisc.rotation.y += dt * 1.9;
      }
    },
    toggleLampVisual: () => {
      lampOn = !lampOn;
      return lampOn;
    },
  };
}
