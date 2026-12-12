import * as THREE from 'three';
import { createWoodFloorTexture } from './textures';

export interface RoomController {
  group: THREE.Group;
  updateLighting: (nightFactor: number, loungeLampOn: boolean) => void;
  setLoungeLampTarget: (on: boolean) => void;
}

function createLowPolyTree(
  x: number,
  z: number,
  scale: number,
  foliageColor: number
): THREE.Group {
  const tree = new THREE.Group();
  tree.position.set(x, 0, z);

  const trunkMat = new THREE.MeshStandardMaterial({
    color: 0x7a5c43,
    roughness: 0.9,
    flatShading: true,
  });
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.14 * scale, 0.24 * scale, 1.8 * scale, 6),
    trunkMat
  );
  trunk.position.y = 0.9 * scale;
  trunk.castShadow = true;
  trunk.receiveShadow = true;
  tree.add(trunk);

  const leafMat = new THREE.MeshStandardMaterial({
    color: foliageColor,
    roughness: 0.85,
    flatShading: true,
  });

  const crown1 = new THREE.Mesh(
    new THREE.IcosahedronGeometry(1.15 * scale, 0),
    leafMat
  );
  crown1.position.set(0, 2.3 * scale, 0);
  crown1.rotation.set(0.2, 0.5, 0.1);
  crown1.castShadow = true;
  crown1.receiveShadow = true;
  tree.add(crown1);

  const crown2 = new THREE.Mesh(
    new THREE.IcosahedronGeometry(0.85 * scale, 0),
    leafMat
  );
  crown2.position.set(0.55 * scale, 2.0 * scale, 0.35 * scale);
  crown2.rotation.set(0.5, 0.2, 0.4);
  crown2.castShadow = true;
  tree.add(crown2);

  const crown3 = new THREE.Mesh(
    new THREE.IcosahedronGeometry(0.75 * scale, 0),
    leafMat
  );
  crown3.position.set(-0.5 * scale, 1.95 * scale, -0.3 * scale);
  crown3.castShadow = true;
  tree.add(crown3);

  return tree;
}

export function createRoom(scene: THREE.Scene): RoomController {
  const group = new THREE.Group();
  group.name = 'StudioRoom';

  // ---- Floor & Cutaway Slab ----
  const woodTex = createWoodFloorTexture();
  const floorMat = new THREE.MeshStandardMaterial({
    map: woodTex,
    roughness: 0.72,
    metalness: 0.04,
  });

  const floor = new THREE.Mesh(new THREE.BoxGeometry(14, 0.12, 11), floorMat);
  floor.position.set(0, -0.06, 0);
  floor.receiveShadow = true;
  group.add(floor);

  const slabMat = new THREE.MeshStandardMaterial({
    color: 0xd9cbb6,
    roughness: 0.9,
  });
  const slab = new THREE.Mesh(new THREE.BoxGeometry(14.04, 0.34, 11.04), slabMat);
  slab.position.set(0, -0.29, 0);
  slab.receiveShadow = true;
  group.add(slab);

  // ---- Exterior Sage Lawn Terrace + Low-Poly Trees ----
  const lawnMat = new THREE.MeshStandardMaterial({
    color: 0xb7c9a6,
    roughness: 0.95,
  });
  // Back-left lawn extension & back-right lawn extension forming an L behind the walls
  const lawnBackRight = new THREE.Mesh(
    new THREE.BoxGeometry(17.8, 0.36, 4.6),
    lawnMat
  );
  lawnBackRight.position.set(0.2, -0.31, -7.8);
  lawnBackRight.receiveShadow = true;
  group.add(lawnBackRight);

  const lawnBackLeft = new THREE.Mesh(
    new THREE.BoxGeometry(4.2, 0.36, 11.2),
    lawnMat
  );
  lawnBackLeft.position.set(-9.1, -0.31, -3.5);
  lawnBackLeft.receiveShadow = true;
  group.add(lawnBackLeft);

  group.add(createLowPolyTree(-4.2, -8.3, 1.15, 0x86a373));
  group.add(createLowPolyTree(1.2, -8.5, 1.35, 0x7b9b68));
  group.add(createLowPolyTree(5.4, -7.8, 1.05, 0x90ad7d));
  group.add(createLowPolyTree(7.8, -5.6, 1.1, 0x809f6d));

  // ---- Cutaway Architectural Walls ----
  const wallMat = new THREE.MeshStandardMaterial({
    color: 0xf4efe6,
    roughness: 0.88,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: 0xe3dacb,
    roughness: 0.8,
  });

  // Back-left wall (X = -7.14 .. -6.86 -> center -7.0, height 3.6)
  const leftWall = new THREE.Mesh(
    new THREE.BoxGeometry(0.28, 3.6, 11.28),
    wallMat
  );
  leftWall.position.set(-7.14, 1.62, -0.14);
  leftWall.castShadow = true;
  leftWall.receiveShadow = true;
  group.add(leftWall);

  const leftBaseboard = new THREE.Mesh(
    new THREE.BoxGeometry(0.05, 0.16, 11),
    trimMat
  );
  leftBaseboard.position.set(-6.98, 0.08, 0);
  group.add(leftBaseboard);

  // Back-right wall segments with real window cutout X in [-0.2, 4.0], Y in [0.85, 2.85]
  const wallZ = -5.64;
  const wallDepth = 0.28;

  const segLeft = new THREE.Mesh(
    new THREE.BoxGeometry(6.8, 3.6, wallDepth),
    wallMat
  );
  segLeft.position.set(-3.6, 1.62, wallZ);
  segLeft.castShadow = true;
  segLeft.receiveShadow = true;
  group.add(segLeft);

  const segRight = new THREE.Mesh(
    new THREE.BoxGeometry(3.0, 3.6, wallDepth),
    wallMat
  );
  segRight.position.set(5.5, 1.62, wallZ);
  segRight.castShadow = true;
  segRight.receiveShadow = true;
  group.add(segRight);

  const segBelow = new THREE.Mesh(
    new THREE.BoxGeometry(4.2, 1.03, wallDepth),
    wallMat
  );
  segBelow.position.set(1.9, 0.335, wallZ);
  segBelow.castShadow = true;
  segBelow.receiveShadow = true;
  group.add(segBelow);

  const segAbove = new THREE.Mesh(
    new THREE.BoxGeometry(4.2, 0.57, wallDepth),
    wallMat
  );
  segAbove.position.set(1.9, 3.135, wallZ);
  segAbove.castShadow = true;
  segAbove.receiveShadow = true;
  group.add(segAbove);

  const rightBaseboard = new THREE.Mesh(
    new THREE.BoxGeometry(14, 0.16, 0.05),
    trimMat
  );
  rightBaseboard.position.set(0, 0.08, -5.48);
  group.add(rightBaseboard);

  // Window frame & 4 glass panes
  const frameMat = new THREE.MeshStandardMaterial({
    color: 0xd5ccc0,
    roughness: 0.65,
  });
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0xdbeafe,
    emissive: 0x93c5fd,
    emissiveIntensity: 0.18,
    transparent: true,
    opacity: 0.36,
    roughness: 0.12,
  });

  // Sill & header
  const sill = new THREE.Mesh(new THREE.BoxGeometry(4.3, 0.07, 0.34), trimMat);
  sill.position.set(1.9, 0.85, wallZ);
  group.add(sill);

  // Vertical mullions dividing 4 panes
  for (let i = 0; i <= 4; i++) {
    const mx = -0.2 + i * 1.05;
    const mullion = new THREE.Mesh(
      new THREE.BoxGeometry(0.07, 2.0, 0.16),
      frameMat
    );
    mullion.position.set(mx, 1.85, wallZ);
    mullion.castShadow = true;
    group.add(mullion);
  }

  const glassPane = new THREE.Mesh(new THREE.PlaneGeometry(4.14, 1.94), glassMat);
  glassPane.position.set(1.9, 1.85, wallZ);
  group.add(glassPane);

  scene.add(group);

  // ---- Lighting Rig ----
  const hemiLight = new THREE.HemisphereLight(0xfff9ee, 0xc9bba8, 0.95);
  scene.add(hemiLight);

  const sunLight = new THREE.DirectionalLight(0xfff2da, 1.45);
  sunLight.position.set(8, 14, -10);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.set(2048, 2048);
  sunLight.shadow.camera.near = 1;
  sunLight.shadow.camera.far = 36;
  sunLight.shadow.camera.left = -13;
  sunLight.shadow.camera.right = 13;
  sunLight.shadow.camera.top = 13;
  sunLight.shadow.camera.bottom = -13;
  sunLight.shadow.bias = -0.0006;
  scene.add(sunLight);

  const fillLight = new THREE.DirectionalLight(0xdce8f8, 0.42);
  fillLight.position.set(-10, 9, 10);
  scene.add(fillLight);

  const moonLight = new THREE.DirectionalLight(0x6d92d8, 0.0);
  moonLight.position.set(7, 13, -9);
  scene.add(moonLight);

  // Warm interior accent lights
  const deskLampLight = new THREE.PointLight(0xffb86b, 0.2, 6.5, 1.6);
  deskLampLight.position.set(3.5, 1.45, -4.05);
  scene.add(deskLampLight);

  const loungeLampLight = new THREE.PointLight(0xffb56b, 0.25, 7.5, 1.5);
  loungeLampLight.position.set(1.85, 1.75, 4.15);
  scene.add(loungeLampLight);

  const podCyanLight = new THREE.PointLight(0x2dd4bf, 0.45, 6.0, 1.6);
  podCyanLight.position.set(-5.55, 1.8, -4.15);
  scene.add(podCyanLight);

  const meetingLight = new THREE.PointLight(0xffd6a5, 0.15, 7.0, 1.6);
  meetingLight.position.set(4.5, 2.3, 2.2);
  scene.add(meetingLight);

  const dayLawn = new THREE.Color(0xb7c9a6);
  const nightLawn = new THREE.Color(0x2c3b36);
  const dayHemiSky = new THREE.Color(0xfff9ee);
  const nightHemiSky = new THREE.Color(0x2d436e);
  const dayHemiGround = new THREE.Color(0xc9bba8);
  const nightHemiGround = new THREE.Color(0x1b1e2b);
  const dayGlass = new THREE.Color(0x93c5fd);
  const nightGlass = new THREE.Color(0x1e3a6e);

  let loungeManualOn = true;

  const updateLighting = (nightFactor: number, lampOverride?: boolean) => {
    if (typeof lampOverride === 'boolean') {
      loungeManualOn = lampOverride;
    }
    const t = THREE.MathUtils.clamp(nightFactor, 0, 1);

    hemiLight.intensity = THREE.MathUtils.lerp(0.95, 0.36, t);
    hemiLight.color.lerpColors(dayHemiSky, nightHemiSky, t);
    hemiLight.groundColor.lerpColors(dayHemiGround, nightHemiGround, t);

    sunLight.intensity = THREE.MathUtils.lerp(1.45, 0.08, t);
    fillLight.intensity = THREE.MathUtils.lerp(0.42, 0.14, t);
    moonLight.intensity = THREE.MathUtils.lerp(0.0, 0.62, t);

    deskLampLight.intensity = THREE.MathUtils.lerp(0.22, 1.9, t);
    podCyanLight.intensity = THREE.MathUtils.lerp(0.45, 1.65, t);
    meetingLight.intensity = THREE.MathUtils.lerp(0.15, 1.45, t);

    const lampBase = loungeManualOn ? THREE.MathUtils.lerp(0.35, 2.2, t) : 0;
    loungeLampLight.intensity = lampBase;

    lawnMat.color.lerpColors(dayLawn, nightLawn, t);
    glassMat.emissive.lerpColors(dayGlass, nightGlass, t);
    glassMat.emissiveIntensity = THREE.MathUtils.lerp(0.18, 0.45, t);
  };

  return {
    group,
    updateLighting,
    setLoungeLampTarget: (on: boolean) => {
      loungeManualOn = on;
    },
  };
}
