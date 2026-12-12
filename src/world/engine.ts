import * as THREE from 'three';
import { HOTSPOT_META } from '../data/studio';
import { createAvatar, type AvatarController } from './avatar';
import { StudioAudio, type AudioState } from './audio';
import { createStudioFurniture } from './furniture';
import { HotspotManager, type HotspotEntry, type ScreenRect } from './hotspots';
import { createRoom } from './room';

export interface StationPinScreen {
  id: string;
  label: string;
  x: number;
  y: number;
}

export interface EngineCallbacks {
  onHoverChange?: (
    entry: HotspotEntry | null,
    rect: ScreenRect | null
  ) => void;
  onSelectHotspot?: (id: string) => void;
  onAvatarCaption?: (
    text: string | null,
    pos: { x: number; y: number } | null
  ) => void;
  onPinsUpdate?: (pins: StationPinScreen[]) => void;
  onAudioState?: (state: AudioState) => void;
  onCameraChange?: (zoom: number, isModified: boolean) => void;
  onToast?: (message: string) => void;
  onFirstInteract?: () => void;
}

const PIN_ANCHORS: { id: string; label: string; pos: [number, number, number] }[] = [
  { id: 'work', label: 'Workstation', pos: [4.2, 1.65, -3.8] },
  { id: 'genomics', label: 'Sequencing Pod', pos: [-5.55, 2.55, -4.15] },
  { id: 'stack', label: 'Reference Library', pos: [-1.6, 2.7, -5.05] },
  { id: 'ventures', label: 'Ventures Lounge', pos: [-4.7, 1.7, 3.35] },
  { id: 'contact', label: 'Meeting Room', pos: [4.6, 1.55, 2.1] },
];

const DEFAULT_TARGET = new THREE.Vector3(0, 0.75, -0.2);
const CAM_OFFSET = new THREE.Vector3(18, 15.2, 18);
const MIN_ZOOM = 0.72;
const MAX_ZOOM = 2.2;

export class StudioEngine {
  private canvas: HTMLCanvasElement;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.OrthographicCamera;
  private hotspots = new HotspotManager();
  private avatar: AvatarController;
  private audio: StudioAudio;
  private callbacks: EngineCallbacks;

  private roomCtrl: ReturnType<typeof createRoom>;
  private furnitureCtrl: ReturnType<typeof createStudioFurniture>;

  private currentTarget = DEFAULT_TARGET.clone();
  private desiredTarget = DEFAULT_TARGET.clone();
  private currentZoom = 1;
  private desiredZoom = 1;

  private nightTarget = 0;
  private nightFactor = 0;
  private loungeLampOn = true;

  private hoveredEntry: HotspotEntry | null = null;
  private rafId: number | null = null;
  private clock = new THREE.Clock();
  private elapsed = 0;
  private disposed = false;
  private interacted = false;

  // Pointer & pinch tracking
  private activePointers = new Map<number, { x: number; y: number }>();
  private dragStart = { x: 0, y: 0 };
  private dragPrev = { x: 0, y: 0 };
  private isDragging = false;
  private movedDistance = 0;
  private pinchStartDist = 0;
  private pinchStartZoom = 1;

  private viewportW = 1;
  private viewportH = 1;
  private frustumH = 14;
  private frustumW = 20;

  private resizeObserver: ResizeObserver;

  constructor(canvas: HTMLCanvasElement, callbacks: EngineCallbacks = {}) {
    this.canvas = canvas;
    this.callbacks = callbacks;

    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.04;

    this.scene = new THREE.Scene();

    this.camera = new THREE.OrthographicCamera(-10, 10, 7, -7, 0.1, 100);
    this.updateSize();
    this.syncCameraPosition();

    this.roomCtrl = createRoom(this.scene);
    this.furnitureCtrl = createStudioFurniture(this.scene, this.hotspots);
    this.avatar = createAvatar(this.scene, this.hotspots);
    this.audio = new StudioAudio((state) => this.callbacks.onAudioState?.(state));

    if (
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      this.avatar.setResting(true);
    }

    this.resizeObserver = new ResizeObserver(() => this.updateSize());
    this.resizeObserver.observe(canvas);

    this.bindEvents();
    this.startLoop();
  }

  private markInteracted(): void {
    if (!this.interacted) {
      this.interacted = true;
      this.callbacks.onFirstInteract?.();
    }
  }

  private updateSize(): void {
    const rect = this.canvas.getBoundingClientRect();
    this.viewportW = Math.max(1, rect.width || window.innerWidth);
    this.viewportH = Math.max(1, rect.height || window.innerHeight);

    const aspect = this.viewportW / this.viewportH;
    this.frustumH = Math.max(13.8, 18.4 / aspect);
    this.frustumW = this.frustumH * aspect;

    this.camera.left = -this.frustumW / 2;
    this.camera.right = this.frustumW / 2;
    this.camera.top = this.frustumH / 2;
    this.camera.bottom = -this.frustumH / 2;
    this.camera.updateProjectionMatrix();

    this.renderer.setSize(this.viewportW, this.viewportH, false);
  }

  private syncCameraPosition(): void {
    this.camera.position.copy(this.currentTarget).add(CAM_OFFSET);
    this.camera.lookAt(this.currentTarget);
    this.camera.zoom = this.currentZoom;
    this.camera.updateProjectionMatrix();
  }

  private clampTarget(target: THREE.Vector3): void {
    target.x = THREE.MathUtils.clamp(target.x, -6.8, 6.8);
    target.z = THREE.MathUtils.clamp(target.z, -5.8, 5.8);
    target.y = THREE.MathUtils.clamp(target.y, 0.2, 1.8);
  }

  private bindEvents(): void {
    this.canvas.addEventListener('pointerdown', this.onPointerDown);
    window.addEventListener('pointermove', this.onPointerMove);
    window.addEventListener('pointerup', this.onPointerUp);
    window.addEventListener('pointercancel', this.onPointerUp);
    this.canvas.addEventListener('wheel', this.onWheel, { passive: false });
    document.addEventListener('visibilitychange', this.onVisibilityChange);
  }

  private onVisibilityChange = (): void => {
    if (document.hidden) {
      if (this.rafId !== null) {
        cancelAnimationFrame(this.rafId);
        this.rafId = null;
      }
    } else if (!this.disposed && this.rafId === null) {
      this.clock.getDelta();
      this.startLoop();
    }
  };

  private onPointerDown = (e: PointerEvent): void => {
    this.markInteracted();
    this.activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

    if (this.activePointers.size === 1) {
      this.isDragging = true;
      this.dragStart = { x: e.clientX, y: e.clientY };
      this.dragPrev = { x: e.clientX, y: e.clientY };
      this.movedDistance = 0;
    } else if (this.activePointers.size === 2) {
      this.isDragging = false;
      const pts = Array.from(this.activePointers.values());
      this.pinchStartDist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      this.pinchStartZoom = this.desiredZoom;
    }
  };

  private onPointerMove = (e: PointerEvent): void => {
    if (this.activePointers.has(e.pointerId)) {
      this.activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    }

    if (this.activePointers.size === 2 && this.pinchStartDist > 0) {
      const pts = Array.from(this.activePointers.values());
      const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      const scale = dist / this.pinchStartDist;
      this.desiredZoom = THREE.MathUtils.clamp(
        this.pinchStartZoom * scale,
        MIN_ZOOM,
        MAX_ZOOM
      );
      this.emitCameraState();
      return;
    }

    if (this.isDragging) {
      const dx = e.clientX - this.dragPrev.x;
      const dy = e.clientY - this.dragPrev.y;
      this.dragPrev = { x: e.clientX, y: e.clientY };
      this.movedDistance += Math.hypot(dx, dy);

      if (this.movedDistance > 4) {
        // Project screen drag delta onto world XZ plane along camera right/forward vectors
        const unitsPerPixelX = this.frustumW / (this.viewportW * this.currentZoom);
        const unitsPerPixelY = this.frustumH / (this.viewportH * this.currentZoom);

        const right = new THREE.Vector3(1, 0, -1).normalize();
        const forward = new THREE.Vector3(-1, 0, -1).normalize();

        this.desiredTarget.addScaledVector(right, -dx * unitsPerPixelX);
        this.desiredTarget.addScaledVector(forward, -dy * unitsPerPixelY * 1.45);
        this.clampTarget(this.desiredTarget);
        this.emitCameraState();
      }
      return;
    }

    // Hover pick only when pointer is over canvas
    if (e.target === this.canvas) {
      const picked = this.hotspots.pick(
        e.clientX,
        e.clientY,
        this.canvas,
        this.camera
      );
      if (picked?.id !== this.hoveredEntry?.id) {
        this.hoveredEntry = picked;
        this.canvas.style.cursor = picked ? 'pointer' : 'grab';
      }
      if (picked) {
        const rect = this.hotspots.projectBoundingRect(
          picked,
          this.camera,
          this.viewportW,
          this.viewportH
        );
        this.callbacks.onHoverChange?.(picked, rect);
      } else {
        this.callbacks.onHoverChange?.(null, null);
      }
    }
  };

  private onPointerUp = (e: PointerEvent): void => {
    const wasSingleTap =
      this.activePointers.size === 1 &&
      this.isDragging &&
      this.movedDistance < 7 &&
      e.target === this.canvas;

    this.activePointers.delete(e.pointerId);
    if (this.activePointers.size === 0) {
      this.isDragging = false;
      this.pinchStartDist = 0;
    }

    if (wasSingleTap) {
      const picked = this.hotspots.pick(
        e.clientX,
        e.clientY,
        this.canvas,
        this.camera
      );
      if (picked) {
        this.handleHotspotClick(picked.id);
      }
    }
  };

  private onWheel = (e: WheelEvent): void => {
    e.preventDefault();
    this.markInteracted();
    const factor = e.deltaY > 0 ? 0.91 : 1.1;
    this.desiredZoom = THREE.MathUtils.clamp(
      this.desiredZoom * factor,
      MIN_ZOOM,
      MAX_ZOOM
    );
    this.emitCameraState();
  };

  private handleHotspotClick(id: string): void {
    const meta = HOTSPOT_META[id];
    if (!meta) return;

    if (meta.avatarWaypoint) {
      this.avatar.walkTo(
        meta.avatarWaypoint,
        meta.avatarFace,
        meta.avatarCaption,
        Boolean(meta.avatarSit)
      );
    }

    if (id === 'sofa') {
      this.callbacks.onToast?.('Robin is walking over to the lounge sofa.');
      return;
    }

    if (id === 'lamp') {
      this.loungeLampOn = this.furnitureCtrl.toggleLampVisual();
      this.roomCtrl.setLoungeLampTarget(this.loungeLampOn);
      this.callbacks.onToast?.(
        this.loungeLampOn ? 'Lounge lamp turned on.' : 'Lounge lamp turned off.'
      );
      return;
    }

    if (id === 'vinyl') {
      void this.toggleAudio();
      return;
    }

    // Focus camera gently toward the clicked station & open modal
    this.focusCamera(meta.cameraTarget, Math.max(this.desiredZoom, 1.25));
    this.callbacks.onSelectHotspot?.(id);
  }

  public focusZone(id: string): void {
    const meta = HOTSPOT_META[id];
    if (!meta) return;
    this.markInteracted();
    if (meta.avatarWaypoint) {
      this.avatar.walkTo(
        meta.avatarWaypoint,
        meta.avatarFace,
        meta.avatarCaption,
        Boolean(meta.avatarSit)
      );
    }
    this.focusCamera(meta.cameraTarget, Math.max(this.desiredZoom, 1.22));
  }

  public focusCamera(target: [number, number, number], zoom = 1.25): void {
    this.desiredTarget.set(target[0], target[1], target[2]);
    this.clampTarget(this.desiredTarget);
    this.desiredZoom = THREE.MathUtils.clamp(zoom, MIN_ZOOM, MAX_ZOOM);
    this.emitCameraState();
  }

  public resetCamera(): void {
    this.desiredTarget.copy(DEFAULT_TARGET);
    this.desiredZoom = 1;
    this.emitCameraState();
  }

  public zoomIn(): void {
    this.markInteracted();
    this.desiredZoom = THREE.MathUtils.clamp(
      this.desiredZoom + 0.25,
      MIN_ZOOM,
      MAX_ZOOM
    );
    this.emitCameraState();
  }

  public zoomOut(): void {
    this.markInteracted();
    this.desiredZoom = THREE.MathUtils.clamp(
      this.desiredZoom - 0.25,
      MIN_ZOOM,
      MAX_ZOOM
    );
    this.emitCameraState();
  }

  public setNightMode(night: boolean): void {
    this.nightTarget = night ? 1 : 0;
  }

  public async toggleAudio(): Promise<boolean> {
    this.markInteracted();
    const playing = await this.audio.toggle();
    this.callbacks.onToast?.(
      playing ? 'Ambient studio lo-fi playing.' : 'Ambient audio paused.'
    );
    return playing;
  }

  public toggleRest(): boolean {
    this.markInteracted();
    const next = !this.avatar.isResting();
    this.avatar.setResting(next);
    this.callbacks.onToast?.(
      next ? 'Studio paused — Robin is resting.' : 'Robin is back at work.'
    );
    return next;
  }

  private emitCameraState(): void {
    const dist = this.desiredTarget.distanceTo(DEFAULT_TARGET);
    const isModified = Math.abs(this.desiredZoom - 1) > 0.04 || dist > 0.25;
    this.callbacks.onCameraChange?.(this.desiredZoom, isModified);
  }

  private startLoop(): void {
    const tick = () => {
      if (this.disposed) return;
      this.rafId = requestAnimationFrame(tick);

      const dt = Math.min(this.clock.getDelta(), 0.05);
      this.elapsed += dt;

      // Smooth camera interpolation
      const camLerp = 1 - Math.exp(-dt * 8);
      this.currentTarget.lerp(this.desiredTarget, camLerp);
      this.currentZoom = THREE.MathUtils.lerp(
        this.currentZoom,
        this.desiredZoom,
        camLerp
      );
      this.syncCameraPosition();

      // Smooth Day/Night lighting interpolation
      this.nightFactor = THREE.MathUtils.lerp(
        this.nightFactor,
        this.nightTarget,
        1 - Math.exp(-dt * 4.5)
      );
      this.roomCtrl.updateLighting(this.nightFactor, this.loungeLampOn);

      // Furniture & avatar updates
      this.furnitureCtrl.update(
        this.elapsed,
        dt,
        this.nightFactor,
        this.audio.getState().playing
      );
      this.avatar.update(this.elapsed, dt);

      this.renderer.render(this.scene, this.camera);

      // Update projected UI overlays
      if (this.hoveredEntry) {
        const rect = this.hotspots.projectBoundingRect(
          this.hoveredEntry,
          this.camera,
          this.viewportW,
          this.viewportH
        );
        this.callbacks.onHoverChange?.(this.hoveredEntry, rect);
      }

      const caption = this.avatar.getCaption();
      if (caption) {
        const pos = this.avatar.getHeadScreenPosition(
          this.camera,
          this.viewportW,
          this.viewportH
        );
        this.callbacks.onAvatarCaption?.(caption, pos);
      } else {
        this.callbacks.onAvatarCaption?.(null, null);
      }

      if (this.callbacks.onPinsUpdate) {
        const v = new THREE.Vector3();
        const pins: StationPinScreen[] = PIN_ANCHORS.map((anchor) => {
          v.set(anchor.pos[0], anchor.pos[1], anchor.pos[2]).project(this.camera);
          return {
            id: anchor.id,
            label: anchor.label,
            x: (v.x * 0.5 + 0.5) * this.viewportW,
            y: (-v.y * 0.5 + 0.5) * this.viewportH,
          };
        });
        this.callbacks.onPinsUpdate(pins);
      }
    };
    this.rafId = requestAnimationFrame(tick);
  }

  public dispose(): void {
    this.disposed = true;
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
    }
    this.resizeObserver.disconnect();
    this.canvas.removeEventListener('pointerdown', this.onPointerDown);
    window.removeEventListener('pointermove', this.onPointerMove);
    window.removeEventListener('pointerup', this.onPointerUp);
    window.removeEventListener('pointercancel', this.onPointerUp);
    this.canvas.removeEventListener('wheel', this.onWheel);
    document.removeEventListener('visibilitychange', this.onVisibilityChange);
    this.audio.dispose();
    this.renderer.dispose();
  }
}
