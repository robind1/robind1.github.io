import * as THREE from 'three';
import type { HotspotManager } from './hotspots';
import { HOTSPOT_META } from '../data/studio';

interface WaypointRoutine {
  pos: [number, number, number];
  face: [number, number, number];
  caption: string;
  sit?: boolean;
}

const AUTONOMOUS_ROUTINES: WaypointRoutine[] = [
  {
    pos: [4.2, 0, -2.35],
    face: [4.2, 0, -3.8],
    caption: 'Checking Nextflow pipeline runs...',
  },
  {
    pos: [-4.1, 0, -2.5],
    face: [-5.55, 0, -4.15],
    caption: 'Inspecting ONT sequencing metrics...',
  },
  {
    pos: [-3.4, 0, 1.85],
    face: [-4.7, 0, 2.35],
    caption: 'Reviewing Clarus & VisaSnap metrics...',
  },
  {
    pos: [0.35, 0, 3.85],
    face: [0.35, 0, 2.2],
    caption: 'Taking a short break on the sofa.',
    sit: true,
  },
];

export interface AvatarController {
  walkTo: (
    target: [number, number, number],
    face?: [number, number, number],
    caption?: string,
    sit?: boolean
  ) => void;
  setResting: (resting: boolean) => void;
  isResting: () => boolean;
  update: (elapsed: number, dt: number) => void;
  getHeadScreenPosition: (
    camera: THREE.Camera,
    width: number,
    height: number
  ) => { x: number; y: number } | null;
  getCaption: () => string | null;
}

export function createAvatar(
  scene: THREE.Scene,
  hotspots: HotspotManager
): AvatarController {
  const root = new THREE.Group();
  root.name = 'RobinAvatar';
  root.position.set(0.4, 0, 0.4);
  scene.add(root);

  const skinMat = new THREE.MeshStandardMaterial({
    color: 0xe3b896,
    roughness: 0.75,
  });
  const hairMat = new THREE.MeshStandardMaterial({
    color: 0x1d1c21,
    roughness: 0.85,
  });
  const shirtMat = new THREE.MeshStandardMaterial({
    color: 0xf1ece1,
    roughness: 0.8,
  });
  const pantsMat = new THREE.MeshStandardMaterial({
    color: 0x262933,
    roughness: 0.82,
  });
  const shoeMat = new THREE.MeshStandardMaterial({
    color: 0x5c4738,
    roughness: 0.78,
  });

  // Body container so we can lower for sitting
  const body = new THREE.Group();
  root.add(body);

  // Legs
  const leftLegPivot = new THREE.Group();
  leftLegPivot.position.set(-0.09, 0.52, 0);
  const leftLeg = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.48, 0.14), pantsMat);
  leftLeg.position.y = -0.24;
  leftLegPivot.add(leftLeg);
  const leftShoe = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.08, 0.2), shoeMat);
  leftShoe.position.set(0, -0.48, 0.03);
  leftLegPivot.add(leftShoe);
  body.add(leftLegPivot);

  const rightLegPivot = new THREE.Group();
  rightLegPivot.position.set(0.09, 0.52, 0);
  const rightLeg = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.48, 0.14), pantsMat);
  rightLeg.position.y = -0.24;
  rightLegPivot.add(rightLeg);
  const rightShoe = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.08, 0.2), shoeMat);
  rightShoe.position.set(0, -0.48, 0.03);
  rightLegPivot.add(rightShoe);
  body.add(rightLegPivot);

  // Torso
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.5, 0.22), shirtMat);
  torso.position.y = 0.78;
  body.add(torso);

  // Arms
  const leftArmPivot = new THREE.Group();
  leftArmPivot.position.set(-0.24, 0.98, 0);
  const leftArm = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.42, 0.12), shirtMat);
  leftArm.position.y = -0.19;
  leftArmPivot.add(leftArm);
  const leftHand = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 8), skinMat);
  leftHand.position.y = -0.41;
  leftArmPivot.add(leftHand);
  body.add(leftArmPivot);

  const rightArmPivot = new THREE.Group();
  rightArmPivot.position.set(0.24, 0.98, 0);
  const rightArm = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.42, 0.12), shirtMat);
  rightArm.position.y = -0.19;
  rightArmPivot.add(rightArm);
  const rightHand = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 8), skinMat);
  rightHand.position.y = -0.41;
  rightArmPivot.add(rightHand);
  body.add(rightArmPivot);

  // Head & hair
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 1.22, 0);
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.28, 0.28), skinMat);
  headGroup.add(head);

  const hairTop = new THREE.Mesh(new THREE.BoxGeometry(0.31, 0.12, 0.31), hairMat);
  hairTop.position.set(0, 0.12, -0.01);
  headGroup.add(hairTop);

  const hairBack = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.22, 0.1), hairMat);
  hairBack.position.set(0, 0.03, -0.11);
  headGroup.add(hairBack);

  // Subtle glasses rim
  const glassMat = new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 0.4 });
  const glassL = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.06, 0.02), glassMat);
  glassL.position.set(-0.065, 0.01, 0.145);
  headGroup.add(glassL);
  const glassR = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.06, 0.02), glassMat);
  glassR.position.set(0.065, 0.01, 0.145);
  headGroup.add(glassR);

  body.add(headGroup);

  // Enable shadows
  root.traverse((obj) => {
    if ((obj as THREE.Mesh).isMesh) {
      obj.castShadow = true;
      obj.receiveShadow = true;
    }
  });

  const aboutMeta = HOTSPOT_META.about;
  hotspots.register({
    id: 'about',
    object: root,
    label: aboutMeta.label,
    subtitle: aboutMeta.subtitle,
  });

  const targetPos = new THREE.Vector3(0.4, 0, 0.4);
  let targetFace: THREE.Vector3 | null = new THREE.Vector3(2.0, 0, 2.0);
  let resting = false;
  let sittingTarget = false;
  let sittingBlend = 0;
  let idleTimer = 6;
  let routineIdx = 0;
  let walkPhase = 0;
  let activeCaption: string | null = 'Welcome to my bioinformatics studio.';
  let captionTimer = 5.0;

  const headWorld = new THREE.Vector3();

  const walkTo = (
    target: [number, number, number],
    face?: [number, number, number],
    caption?: string,
    sit = false
  ) => {
    if (resting) {
      resting = false;
    }
    targetPos.set(
      THREE.MathUtils.clamp(target[0], -5.8, 5.8),
      0,
      THREE.MathUtils.clamp(target[2], -4.2, 4.4)
    );
    targetFace = face ? new THREE.Vector3(face[0], 0, face[2]) : null;
    sittingTarget = sit;
    idleTimer = 11 + Math.random() * 6;
    if (caption) {
      activeCaption = caption;
      captionTimer = 4.6;
    }
  };

  return {
    walkTo,
    setResting: (nextRest: boolean) => {
      resting = nextRest;
      if (resting) {
        activeCaption = 'Studio paused · Resting';
        captionTimer = 3.0;
        walkTo([0.35, 0, 3.85], [0.35, 0, 2.2], 'Resting on the sofa.', true);
        resting = true;
      } else {
        sittingTarget = false;
        activeCaption = 'Back online!';
        captionTimer = 2.8;
        idleTimer = 2.0;
      }
    },
    isResting: () => resting,
    update: (elapsed, dt) => {
      if (captionTimer > 0) {
        captionTimer = Math.max(0, captionTimer - dt);
        if (captionTimer === 0) activeCaption = null;
      }

      const dx = targetPos.x - root.position.x;
      const dz = targetPos.z - root.position.z;
      const dist = Math.hypot(dx, dz);
      const isMoving = dist > 0.08;

      if (isMoving) {
        const speed = 2.15;
        const step = Math.min(dist, speed * dt);
        root.position.x += (dx / dist) * step;
        root.position.z += (dz / dist) * step;

        const desiredAngle = Math.atan2(dx, dz);
        let diff = desiredAngle - root.rotation.y;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        root.rotation.y += diff * Math.min(1, dt * 9);

        walkPhase += dt * 10;
        const swing = Math.sin(walkPhase) * 0.55;
        leftLegPivot.rotation.x = swing;
        rightLegPivot.rotation.x = -swing;
        leftArmPivot.rotation.x = -swing * 0.7;
        rightArmPivot.rotation.x = swing * 0.7;
        body.position.y = Math.abs(Math.sin(walkPhase)) * 0.045;
        sittingBlend = Math.max(0, sittingBlend - dt * 5);
      } else {
        // Face desired direction smoothly
        if (targetFace) {
          const fx = targetFace.x - root.position.x;
          const fz = targetFace.z - root.position.z;
          if (Math.hypot(fx, fz) > 0.05) {
            const desiredAngle = Math.atan2(fx, fz);
            let diff = desiredAngle - root.rotation.y;
            while (diff > Math.PI) diff -= Math.PI * 2;
            while (diff < -Math.PI) diff += Math.PI * 2;
            root.rotation.y += diff * Math.min(1, dt * 6);
          }
        }

        const sitTargetVal = sittingTarget ? 1 : 0;
        sittingBlend += (sitTargetVal - sittingBlend) * Math.min(1, dt * 6);

        leftLegPivot.rotation.x = THREE.MathUtils.lerp(0, -1.25, sittingBlend);
        rightLegPivot.rotation.x = THREE.MathUtils.lerp(0, -1.25, sittingBlend);
        leftArmPivot.rotation.x *= Math.max(0, 1 - dt * 10);
        rightArmPivot.rotation.x *= Math.max(0, 1 - dt * 10);

        const breathe = Math.sin(elapsed * 2.2) * 0.014;
        body.position.y = THREE.MathUtils.lerp(breathe, -0.22, sittingBlend);

        if (!resting) {
          idleTimer -= dt;
          if (idleTimer <= 0) {
            const next = AUTONOMOUS_ROUTINES[routineIdx % AUTONOMOUS_ROUTINES.length];
            routineIdx++;
            walkTo(next.pos, next.face, next.caption, Boolean(next.sit));
          }
        }
      }
    },
    getHeadScreenPosition: (camera, width, height) => {
      headGroup.getWorldPosition(headWorld);
      headWorld.y += 0.36;
      headWorld.project(camera);
      return {
        x: (headWorld.x * 0.5 + 0.5) * width,
        y: (-headWorld.y * 0.5 + 0.5) * height,
      };
    },
    getCaption: () => activeCaption,
  };
}
