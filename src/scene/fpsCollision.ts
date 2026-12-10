import * as THREE from 'three';

export interface OrientedBoxCollider {
  cx: number;
  cz: number;
  hw: number;
  hd: number;
  cosA: number;
  sinA: number;
  minY: number;
  maxY: number;
}

export interface FpsSpawnZone {
  position: [number, number, number];
  yaw: number;
  pitch: number;
}

export const PLAYER_EYE_HEIGHT = 1.68;
export const PLAYER_RADIUS = 0.42;
export const PLAYER_HEIGHT = 1.78;
export const WORLD_BOUND = 136;

const SQRT1_2 = Math.SQRT1_2;

function evalFrontCurve(u: number): { x: number; z: number } {
  const x = 41.2 * u;
  const z = 24.8 - 10.6 * u * u - 0.45 * (1 - u * u) * (1 - Math.cos(u * Math.PI * 2));
  return { x, z };
}

function mapToWorld(mx: number, mz: number): [number, number] {
  return [-SQRT1_2 * (mx + mz), SQRT1_2 * (mx - mz)];
}

export class FpsWorldCollider {
  private readonly boxes: OrientedBoxCollider[] = [];

  constructor() {
    this.buildStaticColliders();
  }

  private addOBB(
    cx: number,
    cz: number,
    width: number,
    depth: number,
    rotY = 0,
    minY = -0.5,
    maxY = 14.0
  ) {
    this.boxes.push({
      cx,
      cz,
      hw: width * 0.5,
      hd: depth * 0.5,
      cosA: Math.cos(rotY),
      sinA: Math.sin(rotY),
      minY,
      maxY,
    });
  }

  private addAABB(
    minX: number,
    maxX: number,
    minZ: number,
    maxZ: number,
    minY = -0.5,
    maxY = 14.0
  ) {
    this.addOBB((minX + maxX) * 0.5, (minZ + maxZ) * 0.5, maxX - minX, maxZ - minZ, 0, minY, maxY);
  }

  private addMapOBB(
    mx: number,
    mz: number,
    width: number,
    depth: number,
    localRotY = 0,
    minY = -0.5,
    maxY = 12.0
  ) {
    const [wx, wz] = mapToWorld(mx, mz);
    this.addOBB(wx, wz, width, depth, (-Math.PI * 3) / 4 + localRotY, minY, maxY);
  }

  private buildStaticColliders() {
    // =========================================================================
    // 1. VINCOM MEGA MALL PODIUM, CURVED FACADE, EAST WING, WEST WING, VINPALACE
    // =========================================================================
    // Main central podium core (z from -17.3 behind VinPalace up to curve interior)
    this.addAABB(-39.2, 33.0, -17.4, 14.2, 0, 14);

    // Curved front bow & storefront glazing approximated tightly with 12 overlapping OBB segments
    const bowSegs = 12;
    for (let i = 0; i < bowSegs; i++) {
      const u0 = -1 + (i / bowSegs) * 2;
      const u1 = -1 + ((i + 1) / bowSegs) * 2;
      const p0 = evalFrontCurve(u0);
      const p1 = evalFrontCurve(u1);
      const segLen = Math.hypot(p1.x - p0.x, p1.z - p0.z) + 0.6;
      const rotY = -Math.atan2(p1.z - p0.z, p1.x - p0.x);
      this.addOBB((p0.x + p1.x) * 0.5, (p0.z + p1.z) * 0.5 - 1.2, segLen, 3.6, rotY, 0, 14);
    }
    // Central entrance frame vestibule projection at x = 0, z = 25.3
    this.addAABB(-4.1, 4.1, 22.8, 25.6, 0, 14);

    // East Wing (+X, 29.3 x 30.3, rotated +PI/4)
    this.addOBB(40.5, -5.8, 29.5, 30.5, Math.PI / 4, 0, 14);

    // West Wing (-X, 29.3 x 24.3, rotated -PI/4)
    this.addOBB(-42.5, -3.5, 29.5, 24.5, -Math.PI / 4, 0, 14);

    // VinPalace colonnade columns & porte-cochere piers at rear (-Z)
    for (const cx of [-9.4, -7.5, -5.6, 5.6, 7.5, 9.4]) {
      this.addAABB(cx - 0.95, cx + 0.95, -19.5, -17.6, 0, 12);
    }

    // =========================================================================
    // 2. FRONT PLAZA PLANTERS, CENTERPIECE, RED WAVE BRIDGE & POLES
    // =========================================================================
    this.addOBB(-13.5, 29.5, 8.2, 3.1, -0.35, 0, 2);
    this.addOBB(14.5, 29.5, 8.2, 3.1, 0.35, 0, 2);
    this.addOBB(-22.5, 25.0, 7.0, 2.8, -0.5, 0, 2);
    this.addOBB(25.5, 23.0, 8.6, 3.0, 0.45, 0, 2);

    // Centerpiece totem / tree plinth
    this.addAABB(-2.8, 2.8, 34.7, 40.3, 0, 6);

    // Glass elevator tower near bridge landing
    this.addOBB(-28.0, 21.8, 2.3, 2.3, 0.65, 0, 6);

    // Red Wave Bridge ramp blockers & structural V-piers (prevent walking onto unguarded elevated deck)
    this.addOBB(-25.8, 20.5, 2.4, 5.6, 0.8, 0, 4);
    this.addOBB(-55.2, 42.5, 2.4, 5.6, -0.8, 0, 4);
    this.addAABB(-37.4, -35.6, 27.6, 29.4, 0, 4);
    this.addAABB(-45.4, -43.6, 33.6, 35.4, 0, 4);

    // Light-tree poles along Tô Quyền sidewalk
    for (let i = 0; i < 8; i++) {
      const mx = -14 + i * 6.4;
      const mz = -40.5 + (mx - 4) * 0.1468;
      this.addMapOBB(mx, mz, 0.6, 0.6, 0, 0, 5);
    }

    // =========================================================================
    // 3. SURFACE METRO KIOSK & STAIRWELL PARAPETS (x in [-19.6, -7.2])
    // =========================================================================
    // Stone headhouse block (solid above plaza)
    this.addAABB(-19.75, -17.35, 31.8, 36.0, 0, 4.0);
    // North & South stone parapet walls along stairwell opening (leaving x = -7.2 open!)
    this.addAABB(-17.5, -7.0, 31.85, 32.35, -1.5, 2.0);
    this.addAABB(-17.5, -7.0, 35.45, 35.95, -12.6, 2.0);
    // Front canopy support piers
    this.addAABB(-8.6, -8.1, 31.05, 31.55, 0, 4);
    this.addAABB(-8.6, -8.1, 36.25, 36.75, 0, 4);

    // =========================================================================
    // 4. UNDERGROUND METRO STATION & STAIRWELL ENCLOSURE (y in [-12.6, -1.6])
    // =========================================================================
    // Outer cavern perimeter walls
    this.addAABB(-41.0, -39.9, 3.4, 34.5, -12.8, -1.4); // West wall
    this.addAABB(39.9, 41.0, 3.4, 34.5, -12.8, -1.4);  // East wall
    this.addAABB(-40.5, 40.5, 3.0, 4.1, -12.8, -1.4);  // North tunnel wall

    // South concourse wall segments (leaving [-22.5, -7.0] alcove open to z = 35.7)
    this.addAABB(-40.5, -22.3, 33.95, 34.5, -12.8, -1.4);
    this.addAABB(-7.2, 40.5, 33.95, 34.5, -12.8, -1.4);

    // Stairwell alcove enclosing walls (z = 35.7 south, x = -22.5 west, x = -7.0 east under threshold)
    this.addAABB(-22.8, -6.8, 35.45, 36.0, -12.8, 0.2);
    this.addAABB(-22.8, -22.25, 32.0, 35.9, -12.8, 0.2);
    this.addAABB(-7.25, -6.75, 32.0, 35.8, -12.8, 0.05);

    // Stair side guardrail on North (z = 32.1) for [-17.6, -7.0], leaving [-22.2, -17.6] portal OPEN
    this.addAABB(-17.65, -7.0, 31.85, 32.35, -6.2, -1.4);

    // Concourse Ticket Vending Machines, Info Counter & Convenience Kiosk
    this.addAABB(-13.2, -1.2, 32.95, 34.0, -6.2, -2.5);
    this.addAABB(4.6, 10.4, 30.55, 33.05, -6.2, -2.5);
    this.addAABB(18.2, 24.8, 30.45, 34.0, -6.2, -2.0);

    // Ticket gate line at z = 23.2: block outside [-1.85, +1.85] so central 2 lanes stay walkable!
    this.addAABB(-40.2, -1.85, 22.95, 23.45, -6.2, -4.0);
    this.addAABB(1.85, 40.2, 22.95, 23.45, -6.2, -4.0);
    // Thin center divider housing between the two open lanes at x = 0
    this.addAABB(-0.18, 0.18, 22.45, 23.95, -6.2, -4.4);

    // Mezzanine glass balustrades at z = 20.1 (leaving stair mouths x = +-12 [+-13.6..+-10.4] open)
    this.addAABB(-40.2, -13.65, 19.9, 20.3, -6.2, -4.0);
    this.addAABB(-10.35, 10.35, 19.9, 20.3, -6.2, -4.0);
    this.addAABB(13.65, 40.2, 19.9, 20.3, -6.2, -4.0);

    // Side guard walls for both Concourse-to-Platform staircases (x = +-12, z in [14.0, 20.0])
    for (const sx of [-12, 12]) {
      this.addAABB(sx - 2.0, sx - 1.68, 14.0, 20.0, -11.6, -5.0);
      this.addAABB(sx + 1.68, sx + 2.0, 14.0, 20.0, -11.6, -5.0);
    }

    // Platform Screen Doors along z = 11.62 preventing falling onto tracks
    this.addAABB(-40.2, 40.2, 11.35, 11.82, -12.0, -8.5);

    // Platform structural columns & benches
    for (const cx of [-28, -18, -6, 6, 18, 28]) {
      this.addAABB(cx - 0.62, cx + 0.62, 15.88, 17.12, -12.0, -1.5);
    }
    for (const bx of [-22, -1, 22]) {
      this.addAABB(bx - 1.65, bx + 1.65, 16.1, 16.9, -12.0, -10.2);
    }

    // =========================================================================
    // 5. REAR EUROPEAN GARDEN LANDMARKS & DISTRICT BUILDINGS
    // =========================================================================
    // Baroque fountain & pedestal statues
    this.addAABB(-4.5, 4.5, -32.7, -29.7, 0, 3);
    // Two Neoclassical Gazebos
    this.addAABB(-18.9, -14.7, -34.3, -30.1, 0, 6);
    this.addAABB(14.7, 18.9, -34.3, -30.1, 0, 6);
    // Park Service Pavilion
    this.addOBB(-29.7, -34.2, 3.6, 3.4, Math.PI / 4, 0, 4);
    // Semicircular colonnade pillars
    for (let i = 0; i < 11; i++) {
      const ang = (i / 10) * Math.PI;
      const px = Math.cos(ang) * 5.6;
      const pz = -47.2 - Math.sin(ang) * 3.6;
      this.addAABB(px - 0.35, px + 0.35, pz - 0.35, pz + 0.35, 0, 4);
    }

    // L-shaped Mediterranean Shophouse Terraces (mapGroup)
    this.addMapOBB(-46.0, 24.35, 37.2, 6.4, Math.PI / 2, 0, 10);
    this.addMapOBB(-24.35, 46.0, 37.2, 6.4, 0, 0, 10);
    this.addMapOBB(-46.0, 46.0, 6.4, 6.4, 0, 0, 10);

    // Art Bear on ĐL San Hô Park Island
    this.addMapOBB(66, 13, 2.4, 2.4, 0, 0, 4);

    // Surrounding Ocean City Villas (outer urban perimeter)
    for (let row = 0; row < 4; row++) {
      for (let col = 0; col < 10; col++) {
        this.addMapOBB(-70 - row * 14.5, -48 + col * 12.0, 6.6, 7.6, 0, 0, 10);
        this.addMapOBB(95 + row * 14.5, -32 + col * 11.5, 6.6, 7.6, 0, 0, 10);
      }
    }
    for (let row = 0; row < 4; row++) {
      for (let col = 0; col < 12; col++) {
        const mx = -52 + col * 12.2;
        if (mx > 46 && mx < 88) continue;
        this.addMapOBB(mx, 76 + row * 15.0, 6.6, 7.6, Math.PI / 2, 0, 10);
      }
    }

    // Palm trunks along ĐL San Hô & front boulevard
    for (let i = 0; i < 18; i++) {
      this.addMapOBB(62 + (i % 3) * 5.2, -27.5 + Math.floor(i / 3) * 13.5, 0.8, 0.8, 0, 0, 5);
    }
    for (let i = 0; i < 8; i++) {
      const t = i / 7;
      this.addMapOBB(-16 + t * 52, -38 + t * 14, 0.8, 0.8, 0, 0, 5);
    }
  }

  /**
   * Computes walkable floor elevation (in meters) at (x, z) given current foot Y.
   * Handles multi-level Metro stairs, vestibule, concourse, platform stairs, platform, and outdoor terrain.
   */
  public resolveFloorHeight(x: number, z: number, currentFootY: number): number {
    // 1) Underground Lower Platform & Platform Staircases (z in [11.5, 20.0])
    if (currentFootY < -3.0 && x >= -39.9 && x <= 39.9 && z >= 11.5 && z <= 20.05) {
      if ((Math.abs(x + 12) <= 1.85 || Math.abs(x - 12) <= 1.85) && z >= 14.0 && z <= 20.0) {
        const t = THREE.MathUtils.clamp((z - 14.0) / 6.0, 0, 1);
        return THREE.MathUtils.lerp(-11.4, -5.8, t);
      }
      return -11.4;
    }

    // 2) Surface-to-Concourse Metro Stairwell Shaft (x in [-19.8, -7.2], z in [32.3, 35.5])
    if (x >= -19.85 && x <= -7.2 && z >= 32.2 && z <= 35.6 && currentFootY < 0.9) {
      if (x >= -12.4) {
        const t = THREE.MathUtils.clamp((x + 12.4) / 5.0, 0, 1);
        return THREE.MathUtils.lerp(-2.8, 0.14, t);
      }
      if (x >= -14.6) {
        return -2.8;
      }
      const t = THREE.MathUtils.clamp((x + 19.8) / 5.2, 0, 1);
      return THREE.MathUtils.lerp(-5.8, -2.8, t);
    }

    // 3) Underground Entry Vestibule & Concourse / Ticket Hall (y around -5.80)
    if (currentFootY < -1.8) {
      if (x >= -22.5 && x <= -19.7 && z >= 32.1 && z <= 35.6) {
        return -5.8;
      }
      if (x >= -39.9 && x <= 39.9 && z >= 20.0 && z <= 34.1) {
        return -5.8;
      }
      return -5.8;
    }

    // 4) Surface Terrain: Front Plaza, European Garden, ĐL San Hô Park, Roads, Base Ground
    if (x >= -36 && x <= 44 && z >= 10 && z <= 45.5) {
      return 0.14;
    }
    if (x >= -31.5 && x <= 31.5 && z >= -60.5 && z <= -29.0) {
      return 0.12;
    }
    const mapX = (-x + z) * SQRT1_2;
    const mapZ = (-x - z) * SQRT1_2;
    if (mapX >= 58.8 && mapX <= 76.2 && mapZ >= -32.2 && mapZ <= 47.5) {
      return 0.14;
    }
    return 0.03;
  }

  /**
   * Resolves horizontal player circle against all overlapping static OBBs + world boundaries.
   * Mutates `pos` (only x and z) in place with zero allocations.
   */
  public resolveHorizontalCollision(pos: THREE.Vector3, footY: number): void {
    const r = PLAYER_RADIUS;
    const headY = footY + PLAYER_HEIGHT;

    for (let iter = 0; iter < 3; iter++) {
      for (let i = 0; i < this.boxes.length; i++) {
        const b = this.boxes[i];
        if (headY <= b.minY || footY + 0.15 >= b.maxY) continue;

        const dx = pos.x - b.cx;
        const dz = pos.z - b.cz;

        // World -> local box coordinates
        const lx = dx * b.cosA - dz * b.sinA;
        const lz = dx * b.sinA + dz * b.cosA;

        // Broad-phase quick reject
        if (Math.abs(lx) > b.hw + r || Math.abs(lz) > b.hd + r) continue;

        const clx = Math.max(-b.hw, Math.min(b.hw, lx));
        const clz = Math.max(-b.hd, Math.min(b.hd, lz));

        const vx = lx - clx;
        const vz = lz - clz;
        const distSq = vx * vx + vz * vz;

        if (distSq >= r * r) continue;

        let nlx = lx;
        let nlz = lz;

        if (distSq > 1e-8) {
          const dist = Math.sqrt(distSq);
          const pen = r - dist;
          nlx += (vx / dist) * pen;
          nlz += (vz / dist) * pen;
        } else {
          const penX = b.hw - Math.abs(lx) + r;
          const penZ = b.hd - Math.abs(lz) + r;
          if (penX < penZ) {
            nlx += lx >= 0 ? penX : -penX;
          } else {
            nlz += lz >= 0 ? penZ : -penZ;
          }
        }

        // Local -> world coordinates
        pos.x = b.cx + nlx * b.cosA + nlz * b.sinA;
        pos.z = b.cz - nlx * b.sinA + nlz * b.cosA;
      }

      // Clamp strictly within playable map boundaries
      pos.x = THREE.MathUtils.clamp(pos.x, -WORLD_BOUND, WORLD_BOUND);
      pos.z = THREE.MathUtils.clamp(pos.z, -WORLD_BOUND, WORLD_BOUND);
    }
  }
}

export function pickSafeSpawnForPreset(
  presetId: string,
  currentTargetY: number
): FpsSpawnZone {
  if (presetId === 'metro-platform' || currentTargetY < -7.5) {
    return {
      position: [-14.0, -11.4 + PLAYER_EYE_HEIGHT, 14.5],
      yaw: -1.22,
      pitch: -0.02,
    };
  }
  if (presetId === 'metro-concourse' || currentTargetY < -2.0) {
    return {
      position: [-16.5, -5.8 + PLAYER_EYE_HEIGHT, 28.0],
      yaw: -1.32,
      pitch: -0.03,
    };
  }
  if (presetId === 'vinpalace') {
    return {
      position: [0.0, 0.12 + PLAYER_EYE_HEIGHT, -36.5],
      yaw: Math.PI,
      pitch: 0.04,
    };
  }
  // Default spawn on Front Crescent Plaza facing the curved bow & Metro entrance
  return {
    position: [1.8, 0.14 + PLAYER_EYE_HEIGHT, 34.2],
    yaw: 0.52,
    pitch: 0.02,
  };
}
