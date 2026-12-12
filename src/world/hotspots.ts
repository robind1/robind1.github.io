import * as THREE from 'three';

export interface HotspotEntry {
  id: string;
  object: THREE.Object3D;
  label: string;
  subtitle: string;
}

export interface ScreenRect {
  left: number;
  top: number;
  width: number;
  height: number;
}

export class HotspotManager {
  private entries: HotspotEntry[] = [];
  private raycaster = new THREE.Raycaster();
  private pointer = new THREE.Vector2();
  private tempBox = new THREE.Box3();
  private corners = Array.from({ length: 8 }, () => new THREE.Vector3());

  public register(entry: HotspotEntry): void {
    this.entries.push(entry);
  }

  public getAll(): HotspotEntry[] {
    return this.entries;
  }

  public pick(
    clientX: number,
    clientY: number,
    domElement: HTMLElement,
    camera: THREE.Camera
  ): HotspotEntry | null {
    const rect = domElement.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return null;

    this.pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    this.pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;

    this.raycaster.setFromCamera(this.pointer, camera);
    const roots = this.entries.map((e) => e.object);
    const hits = this.raycaster.intersectObjects(roots, true);
    if (hits.length === 0) return null;

    const hitObj = hits[0].object;
    return this.findOwningEntry(hitObj);
  }

  private findOwningEntry(obj: THREE.Object3D | null): HotspotEntry | null {
    let cur: THREE.Object3D | null = obj;
    while (cur) {
      const match = this.entries.find((e) => e.object === cur);
      if (match) return match;
      cur = cur.parent;
    }
    return null;
  }

  public projectBoundingRect(
    entry: HotspotEntry,
    camera: THREE.Camera,
    viewportWidth: number,
    viewportHeight: number
  ): ScreenRect | null {
    this.tempBox.setFromObject(entry.object);
    if (this.tempBox.isEmpty()) return null;

    const { min, max } = this.tempBox;
    this.corners[0].set(min.x, min.y, min.z);
    this.corners[1].set(min.x, min.y, max.z);
    this.corners[2].set(min.x, max.y, min.z);
    this.corners[3].set(min.x, max.y, max.z);
    this.corners[4].set(max.x, min.y, min.z);
    this.corners[5].set(max.x, min.y, max.z);
    this.corners[6].set(max.x, max.y, min.z);
    this.corners[7].set(max.x, max.y, max.z);

    let left = Infinity;
    let right = -Infinity;
    let top = Infinity;
    let bottom = -Infinity;

    for (const c of this.corners) {
      c.project(camera);
      const sx = (c.x * 0.5 + 0.5) * viewportWidth;
      const sy = (-c.y * 0.5 + 0.5) * viewportHeight;
      if (sx < left) left = sx;
      if (sx > right) right = sx;
      if (sy < top) top = sy;
      if (sy > bottom) bottom = sy;
    }

    const pad = 8;
    left = Math.max(8, left - pad);
    top = Math.max(8, top - pad);
    right = Math.min(viewportWidth - 8, right + pad);
    bottom = Math.min(viewportHeight - 8, bottom + pad);

    return {
      left,
      top,
      width: Math.max(28, right - left),
      height: Math.max(28, bottom - top),
    };
  }
}
