import * as THREE from 'three';
import { SceneMaterials } from './materials';
import { createSignageBannerTexture } from './textures';

export interface MallBuildResult {
  group: THREE.Group;
  interactables: THREE.Object3D[];
  dispose: () => void;
}

/**
 * Evaluates a point (x, z) and unit outward normal (nx, nz) on the single
 * continuous C-infinity smooth front facade curve spanning from the West Wing
 * junction (u = -1) through the central ship-bow apex (u = 0) to the East Wing
 * junction (u = +1).
 */
function evalFrontCurve(u: number): { x: number; z: number; nx: number; nz: number } {
  const x = 41.2 * u;
  const z = 24.8 - 10.6 * u * u - 0.45 * (1 - u * u) * (1 - Math.cos(u * Math.PI * 2));

  // Analytical derivative for smooth outward normal (+Z side)
  const dx = 41.2;
  const dz =
    -21.2 * u -
    0.45 * (-2 * u * (1 - Math.cos(u * Math.PI * 2)) + (1 - u * u) * (2 * Math.PI * Math.sin(u * Math.PI * 2)));

  const len = Math.hypot(dx, dz) || 1;
  // Tangent goes from -X to +X -> outward (+Z) normal is (-dz/len, dx/len)
  return { x, z, nx: -dz / len, nz: dx / len };
}

/**
 * Builds a single-mesh continuous curved & optionally tilted facade ribbon
 * parameterized along evalFrontCurve(u) for u in [uStart, uEnd].
 */
function createContinuousFacadeRibbon(options: {
  uStart: number;
  uEnd: number;
  segments: number;
  yBottom: (u: number, localT: number) => number;
  yTop: (u: number, localT: number) => number;
  leanBottom: (u: number, localT: number) => number;
  leanTop: (u: number, localT: number) => number;
}): THREE.BufferGeometry {
  const { uStart, uEnd, segments, yBottom, yTop, leanBottom, leanTop } = options;

  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let i = 0; i <= segments; i++) {
    const localT = i / segments;
    const u = uStart + (uEnd - uStart) * localT;
    const pt = evalFrontCurve(u);
    const lb = leanBottom(u, localT);
    const lt = leanTop(u, localT);

    // Bottom vertex
    positions.push(pt.x + pt.nx * lb, yBottom(u, localT), pt.z + pt.nz * lb);
    uvs.push(localT, 0);

    // Top vertex
    positions.push(pt.x + pt.nx * lt, yTop(u, localT), pt.z + pt.nz * lt);
    uvs.push(localT, 1);

    if (i < segments) {
      const base = i * 2;
      indices.push(base, base + 2, base + 1);
      indices.push(base + 1, base + 2, base + 3);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Builds a horizontal roof-cap/parapet sealing strip from the tilted outer
 * facade top edge back into the podium roof slab so no gap is visible from above.
 */
function createTopSealStrip(
  uStart: number,
  uEnd: number,
  segments: number,
  yLevel: number,
  leanOuter: (u: number, localT: number) => number,
  leanInner: number
): THREE.BufferGeometry {
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let i = 0; i <= segments; i++) {
    const localT = i / segments;
    const u = uStart + (uEnd - uStart) * localT;
    const pt = evalFrontCurve(u);
    const lo = leanOuter(u, localT);

    positions.push(pt.x + pt.nx * lo, yLevel, pt.z + pt.nz * lo);
    uvs.push(localT, 0);

    positions.push(pt.x + pt.nx * leanInner, yLevel, pt.z + pt.nz * leanInner);
    uvs.push(localT, 1);

    if (i < segments) {
      const base = i * 2;
      indices.push(base, base + 2, base + 1);
      indices.push(base + 1, base + 2, base + 3);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Creates a BoxGeometry with front (+Z) UVs sliced to [uMin, uMax] so each
 * of the 3 side-by-side LED screens displays one dedicated graphic panel cleanly.
 */
function createPanelBoxGeometry(w: number, h: number, d: number, uMin: number, uMax: number): THREE.BoxGeometry {
  const geo = new THREE.BoxGeometry(w, h, d);
  const uv = geo.attributes.uv;
  for (let i = 0; i < uv.count; i++) {
    const rawU = uv.getX(i);
    uv.setX(i, uMin + rawU * (uMax - uMin));
  }
  uv.needsUpdate = true;
  return geo;
}

export function buildVincomMall(
  mats: SceneMaterials,
  maxAnisotropy: number
): MallBuildResult {
  const group = new THREE.Group();
  group.name = 'VincomMegaMallComplex';

  const geometriesToDispose: THREE.BufferGeometry[] = [];
  const extraMaterialsToDispose: THREE.Material[] = [];
  const extraTexturesToDispose: THREE.Texture[] = [];
  const interactables: THREE.Object3D[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometriesToDispose.push(g);
    return g;
  };

  // =========================================================================
  // 1. CENTRAL CRESCENT PODIUM BODY (Inset cleanly behind the curved facade)
  // =========================================================================
  const podiumSegs = 64;
  const podiumShape = new THREE.Shape();
  podiumShape.moveTo(-39.2, -16.8);
  podiumShape.lineTo(33.0, -16.8);
  for (let i = podiumSegs; i >= 0; i--) {
    const u = -1 + (i / podiumSegs) * 2;
    const pt = evalFrontCurve(u);
    // Inset 0.45m inward from the facade curve so no grey wall ever protrudes
    podiumShape.lineTo(pt.x - pt.nx * 0.45, pt.z - pt.nz * 0.45);
  }
  podiumShape.closePath();

  const podiumGeo = trackGeo(
    new THREE.ExtrudeGeometry(podiumShape, {
      depth: 11.3,
      bevelEnabled: false,
    })
  );
  podiumGeo.rotateX(Math.PI / 2);
  podiumGeo.translate(0, 11.3, 0);

  const podiumMesh = new THREE.Mesh(podiumGeo, mats.rooftopDeck);
  podiumMesh.castShadow = true;
  podiumMesh.receiveShadow = true;
  podiumMesh.userData = {
    landmarkId: 'vincom-bow',
    title: 'Vincom Mega Mall Ocean City',
    subtitle: 'Trung tâm thương mại phong cách "One-Stop Shoppertainment" quy mô lớn',
  };
  group.add(podiumMesh);
  interactables.push(podiumMesh);

  // =========================================================================
  // 2. SEAMLESS CONTINUOUS CURVED FRONT FACADE (u in [-1, +1])
  // =========================================================================
  const bowBoundaryU = 0.55;
  const outerBowLean = (u: number) => {
    const absU = Math.abs(u);
    if (absU <= bowBoundaryU) {
      const k = Math.cos((absU / bowBoundaryU) * (Math.PI * 0.5));
      return 0.65 + 1.15 * Math.pow(Math.max(0, k), 1.4);
    }
    return 0.65;
  };

  // A) Continuous ground-floor dark storefront glazing across entire front arc
  const groundStorefrontGeo = trackGeo(
    createContinuousFacadeRibbon({
      uStart: -1,
      uEnd: 1,
      segments: 80,
      yBottom: () => 0.05,
      yTop: () => 2.65,
      leanBottom: () => 0.02,
      leanTop: () => 0.14,
    })
  );
  const groundStorefront = new THREE.Mesh(groundStorefrontGeo, mats.vinpalaceGlass);
  groundStorefront.receiveShadow = true;
  group.add(groundStorefront);

  // Horizontal transom beam separating ground storefront from upper curved facade
  const transomGeo = trackGeo(
    createContinuousFacadeRibbon({
      uStart: -1,
      uEnd: 1,
      segments: 80,
      yBottom: () => 2.55,
      yTop: () => 2.75,
      leanBottom: () => 0.12,
      leanTop: () => 0.24,
    })
  );
  group.add(new THREE.Mesh(transomGeo, mats.rooftopDuct));

  // Recessed central main entrance vestibule at x = 0
  const entryBoxGeo = trackGeo(new THREE.BoxGeometry(7.2, 2.75, 2.0));
  const entryBox = new THREE.Mesh(entryBoxGeo, mats.vinpalaceGlass);
  entryBox.position.set(0, 1.38, 24.4);
  group.add(entryBox);

  const entryFrameGeo = trackGeo(new THREE.BoxGeometry(7.6, 2.9, 0.32));
  const entryFrame = new THREE.Mesh(entryFrameGeo, mats.rooftopDuct);
  entryFrame.position.set(0, 1.45, 25.32);
  group.add(entryFrame);

  // B) Central curved flared glass bow (u in [-0.55, +0.55], meeting shoulders flush at 0.65m lean)
  const bowGlassGeo = trackGeo(
    createContinuousFacadeRibbon({
      uStart: -bowBoundaryU,
      uEnd: bowBoundaryU,
      segments: 48,
      yBottom: () => 2.65,
      yTop: () => 11.45,
      leanBottom: () => 0.14,
      leanTop: (u) => outerBowLean(u),
    })
  );
  const bowGlassMesh = new THREE.Mesh(bowGlassGeo, mats.bowGlass);
  bowGlassMesh.castShadow = true;
  bowGlassMesh.receiveShadow = true;
  bowGlassMesh.userData = {
    landmarkId: 'vincom-bow',
    title: 'Mặt tiền kính cong biểu tượng',
    subtitle: 'Thiết kế mũi thuyền vươn ra quảng trường trung tâm',
  };
  group.add(bowGlassMesh);
  interactables.push(bowGlassMesh);

  // C) Curved Champagne Metallic Diagrid Shoulders (hugging the exact same curve into both wings)
  for (const side of [-1, 1] as const) {
    const uA = side === -1 ? -1.0 : bowBoundaryU;
    const uB = side === -1 ? -bowBoundaryU : 1.0;

    // Champagne diagrid outer facade covering the shoulder completely
    const diagridGeo = trackGeo(
      createContinuousFacadeRibbon({
        uStart: uA,
        uEnd: uB,
        segments: 32,
        yBottom: () => 2.65,
        yTop: () => 11.2,
        leanBottom: () => 0.14,
        leanTop: () => 0.56,
      })
    );
    const diagridMesh = new THREE.Mesh(diagridGeo, mats.diagridCladding);
    diagridMesh.castShadow = true;
    diagridMesh.receiveShadow = true;
    group.add(diagridMesh);

    // Sweeping upper dark glass wave band along the curved shoulder
    const waveGlassGeo = trackGeo(
      createContinuousFacadeRibbon({
        uStart: uA,
        uEnd: uB,
        segments: 32,
        yBottom: (_u, localT) => {
          const s = side === -1 ? 1 - localT : localT;
          return 7.9 - Math.sin(s * Math.PI) * 1.35;
        },
        yTop: () => 11.45,
        leanBottom: (_u, localT) => {
          const s = side === -1 ? 1 - localT : localT;
          const hFrac = (7.9 - Math.sin(s * Math.PI) * 1.35 - 2.65) / (11.2 - 2.65);
          return 0.14 + hFrac * (0.56 - 0.14) + 0.08;
        },
        leanTop: () => 0.65,
      })
    );
    const waveGlassMesh = new THREE.Mesh(waveGlassGeo, mats.vinpalaceGlass);
    group.add(waveGlassMesh);

    // Sleek vertical structural mullion seam at u = +-0.55 between glass bow & diagrid shoulder
    const seamPt = evalFrontCurve(side * bowBoundaryU);
    const seamGeo = trackGeo(new THREE.BoxGeometry(0.28, 9.1, 0.72));
    const seamMesh = new THREE.Mesh(seamGeo, mats.rooftopDuct);
    seamMesh.position.set(seamPt.x + seamPt.nx * 0.4, 7.1, seamPt.z + seamPt.nz * 0.4);
    seamMesh.rotation.y = Math.atan2(seamPt.nx, seamPt.nz);
    group.add(seamMesh);
  }

  // D) Continuous Parapet Crown & Sloped Roof Cap sealing the top edge into the podium roof
  const parapetGeo = trackGeo(
    createContinuousFacadeRibbon({
      uStart: -1,
      uEnd: 1,
      segments: 80,
      yBottom: () => 11.28,
      yTop: () => 11.65,
      leanBottom: (u) => outerBowLean(u),
      leanTop: (u) => outerBowLean(u) + 0.06,
    })
  );
  group.add(new THREE.Mesh(parapetGeo, mats.rooftopDuct));

  const topSealGeo = trackGeo(
    createTopSealStrip(-1, 1, 80, 11.65, (u) => outerBowLean(u) + 0.06, -0.65)
  );
  group.add(new THREE.Mesh(topSealGeo, mats.rooftopDuct));

  // Inner vertical parapet drop back down onto the 11.3m podium deck
  const innerParapetDropGeo = trackGeo(
    createContinuousFacadeRibbon({
      uStart: -1,
      uEnd: 1,
      segments: 80,
      yBottom: () => 11.65,
      yTop: () => 11.28,
      leanBottom: () => -0.65,
      leanTop: () => -0.65,
    })
  );
  group.add(new THREE.Mesh(innerParapetDropGeo, mats.rooftopDuct));

  // E) "VINCOM MEGA MALL" red curved rooftop lettering sign centered on the front bow
  const vincomSignTex = createSignageBannerTexture(
    maxAnisotropy,
    'VINCOM MEGA MALL',
    '#ef4444'
  );
  extraTexturesToDispose.push(vincomSignTex);
  const vincomSignMat = new THREE.MeshStandardMaterial({
    map: vincomSignTex,
    emissiveMap: vincomSignTex,
    emissive: new THREE.Color('#ef4444'),
    emissiveIntensity: 0.45,
    transparent: true,
    alphaTest: 0.15,
    side: THREE.DoubleSide,
    roughness: 0.35,
  });
  extraMaterialsToDispose.push(vincomSignMat);

  const signGeo = trackGeo(
    createContinuousFacadeRibbon({
      uStart: -0.34,
      uEnd: 0.34,
      segments: 24,
      yBottom: () => 11.82,
      yTop: () => 13.55,
      leanBottom: (u) => outerBowLean(u) - 0.15,
      leanTop: (u) => outerBowLean(u) - 0.1,
    })
  );
  group.add(new THREE.Mesh(signGeo, vincomSignMat));

  // =========================================================================
  // 3. EAST WING (+X, ~29m x ~30m, 11.6m tall, rotated 45 deg into podium)
  // =========================================================================
  const eastAnchor = new THREE.Group();
  eastAnchor.position.set(40.5, 0, -5.8);
  eastAnchor.rotation.y = Math.PI / 4; // 45 deg facing East-Front boulevard/plaza

  // Main body
  const eastBodyGeo = trackGeo(new THREE.BoxGeometry(29.0, 11.6, 30.0));
  const eastBody = new THREE.Mesh(eastBodyGeo, mats.waveCladding);
  eastBody.position.y = 5.8;
  eastBody.castShadow = true;
  eastBody.receiveShadow = true;
  eastBody.userData = {
    landmarkId: 'east-anchor',
    title: 'Phân khu Cánh Đông — Đại siêu thị',
    subtitle: 'Khối kiến trúc cánh Đông gắn liền podium, mặt tiền diagrid hướng ra quảng trường',
  };
  eastAnchor.add(eastBody);
  interactables.push(eastBody);

  // Ground-floor dark storefront glazing wrapping the entire base (no grey base exposed)
  const eastGroundGlassGeo = trackGeo(new THREE.BoxGeometry(29.14, 2.6, 30.14));
  const eastGroundGlass = new THREE.Mesh(eastGroundGlassGeo, mats.vinpalaceGlass);
  eastGroundGlass.position.y = 1.3;
  eastAnchor.add(eastGroundGlass);

  // Horizontal trim band above East Wing storefront
  const eastTrimGeo = trackGeo(new THREE.BoxGeometry(29.22, 0.22, 30.22));
  const eastTrim = new THREE.Mesh(eastTrimGeo, mats.rooftopDuct);
  eastTrim.position.y = 2.65;
  eastAnchor.add(eastTrim);

  // Full-width aligned champagne diagrid cladding on the street-facing (+Z) and corner (+X) facades
  const eastFrontDiagridGeo = trackGeo(new THREE.BoxGeometry(29.14, 8.75, 0.16));
  const eastFrontDiagrid = new THREE.Mesh(eastFrontDiagridGeo, mats.diagridCladding);
  eastFrontDiagrid.position.set(0, 7.12, 15.04);
  eastFrontDiagrid.castShadow = true;
  eastAnchor.add(eastFrontDiagrid);

  // Champagne diagrid return wrapping seamlessly along the outer East (+X) street wall
  const eastSideDiagridGeo = trackGeo(new THREE.BoxGeometry(0.16, 8.75, 16.0));
  const eastSideDiagrid = new THREE.Mesh(eastSideDiagridGeo, mats.diagridCladding);
  eastSideDiagrid.position.set(14.54, 7.12, 7.08);
  eastSideDiagrid.castShadow = true;
  eastAnchor.add(eastSideDiagrid);

  // Standing-seam light metallic roof & aligned perimeter parapet
  const eastParapetGeo = trackGeo(new THREE.BoxGeometry(29.32, 0.44, 30.32));
  const eastParapet = new THREE.Mesh(eastParapetGeo, mats.rooftopDuct);
  eastParapet.position.y = 11.68;
  eastAnchor.add(eastParapet);

  const eastRoofGeo = trackGeo(new THREE.BoxGeometry(29.0, 0.42, 30.0));
  const eastRoof = new THREE.Mesh(eastRoofGeo, mats.standingSeamRoof);
  eastRoof.position.y = 11.9;
  eastRoof.receiveShadow = true;
  eastAnchor.add(eastRoof);

  // Compact low rooftop mechanical / fly-tower penthouse block
  const eastStageTowerGeo = trackGeo(new THREE.BoxGeometry(13.6, 1.7, 9.8));
  const eastStageTower = new THREE.Mesh(eastStageTowerGeo, mats.standingSeamRoof);
  eastStageTower.position.set(-2.0, 12.95, -4.0);
  eastStageTower.castShadow = true;
  eastAnchor.add(eastStageTower);

  group.add(eastAnchor);

  // =========================================================================
  // 4. WEST WING (-X, ~29m x ~24m, 11.0m tall, rotated 45 deg into podium)
  // =========================================================================
  const westAnchor = new THREE.Group();
  westAnchor.position.set(-42.5, 0, -3.5);
  westAnchor.rotation.y = -Math.PI / 4; // 45 deg facing Cầu Sóng Đỏ / West Boulevard

  // Main body
  const westBodyGeo = trackGeo(new THREE.BoxGeometry(29.0, 11.0, 24.0));
  const westBody = new THREE.Mesh(westBodyGeo, mats.waveCladding);
  westBody.position.y = 5.5;
  westBody.castShadow = true;
  westBody.receiveShadow = true;
  westBody.userData = {
    landmarkId: 'red-bridge',
    title: 'Phân khu Cánh Tây & Cụm 3 Màn Hình LED',
    subtitle: 'Mặt đứng diagrid champagne hướng ra Cầu Sóng Đỏ cùng 3 màn LED lớn đặt cân đối',
  };
  westAnchor.add(westBody);
  interactables.push(westBody);

  // Ground-floor dark storefront glazing wrapping the entire base cleanly
  const westGroundGlassGeo = trackGeo(new THREE.BoxGeometry(29.14, 2.5, 24.14));
  const westGroundGlass = new THREE.Mesh(westGroundGlassGeo, mats.vinpalaceGlass);
  westGroundGlass.position.y = 1.25;
  westAnchor.add(westGroundGlass);

  // Horizontal trim band above ground storefront
  const westTrimGeo = trackGeo(new THREE.BoxGeometry(29.22, 0.22, 24.22));
  const westTrim = new THREE.Mesh(westTrimGeo, mats.rooftopDuct);
  westTrim.position.y = 2.55;
  westAnchor.add(westTrim);

  // Champagne metallic diagrid cladding covering the full street-facing (+Z) facade
  const westDiagridFrontGeo = trackGeo(new THREE.BoxGeometry(29.14, 8.25, 0.16));
  const westDiagridFront = new THREE.Mesh(westDiagridFrontGeo, mats.diagridCladding);
  westDiagridFront.position.set(0, 6.78, 12.04);
  westDiagridFront.castShadow = true;
  westAnchor.add(westDiagridFront);

  // Diagrid corner return along the outer West (-X) face so no raw edge shows
  const westDiagridSideGeo = trackGeo(new THREE.BoxGeometry(0.16, 8.25, 13.0));
  const westDiagridSide = new THREE.Mesh(westDiagridSideGeo, mats.diagridCladding);
  westDiagridSide.position.set(-14.54, 6.78, 5.56);
  westDiagridSide.castShadow = true;
  westAnchor.add(westDiagridSide);

  // Unified Architectural Frame & 3 Balanced Side-by-Side Rectangular LED Screens on West Street Facade
  const ledFrameGeo = trackGeo(new THREE.BoxGeometry(19.6, 4.2, 0.18));
  const ledFrame = new THREE.Mesh(ledFrameGeo, mats.rooftopEquip);
  ledFrame.position.set(0, 6.8, 12.14);
  westAnchor.add(ledFrame);

  const ledPanelOffsets: [number, number, number][] = [
    [-6.25, 0.0, 0.333],
    [0.0, 0.333, 0.666],
    [6.25, 0.666, 1.0],
  ];
  for (const [px, uMin, uMax] of ledPanelOffsets) {
    const panelGeo = trackGeo(createPanelBoxGeometry(5.65, 3.55, 0.12, uMin, uMax));
    const panelMesh = new THREE.Mesh(panelGeo, mats.triBillboard);
    panelMesh.position.set(px, 6.8, 12.22);
    westAnchor.add(panelMesh);
  }

  // Light standing-seam metallic roof & crisp parapet (clears 11.3m podium cleanly)
  const westParapetGeo = trackGeo(new THREE.BoxGeometry(29.3, 0.42, 24.3));
  const westParapet = new THREE.Mesh(westParapetGeo, mats.rooftopDuct);
  westParapet.position.y = 11.24;
  westAnchor.add(westParapet);

  const westRoofGeo = trackGeo(new THREE.BoxGeometry(29.0, 0.4, 24.0));
  const westRoof = new THREE.Mesh(westRoofGeo, mats.standingSeamRoof);
  westRoof.position.y = 11.45;
  westRoof.receiveShadow = true;
  westAnchor.add(westRoof);

  // Low compact rooftop skylight ridge & minor MEP units (never overpowering silhouette)
  const westRidgeGeo = trackGeo(new THREE.BoxGeometry(12.5, 1.0, 5.6));
  const westRidge = new THREE.Mesh(westRidgeGeo, mats.standingSeamRoof);
  westRidge.position.set(0, 12.15, -0.5);
  westRidge.castShadow = true;
  westAnchor.add(westRidge);

  for (const mx of [-4.5, -1.5, 1.5, 4.5]) {
    const unitGeo = trackGeo(new THREE.BoxGeometry(1.5, 0.75, 1.8));
    const unit = new THREE.Mesh(unitGeo, mats.rooftopEquip);
    unit.position.set(mx, 12.05, -6.5);
    westAnchor.add(unit);
  }

  group.add(westAnchor);

  // =========================================================================
  // 5. MULTI-TIER CURVED WHITE VAULTED ROOF & ROOFTOP MEP
  // =========================================================================
  const buildVaultedRoofVolume = (
    width: number,
    depth: number,
    baseY: number,
    archHeight: number,
    zOffset: number
  ) => {
    const shape = new THREE.Shape();
    const hw = width * 0.5;
    shape.moveTo(-hw, 0);
    shape.lineTo(hw, 0);
    shape.lineTo(hw, 1.0);
    shape.quadraticCurveTo(0, 1.0 + archHeight, -hw, 1.0);
    shape.closePath();

    const geo = trackGeo(
      new THREE.ExtrudeGeometry(shape, {
        depth,
        bevelEnabled: false,
        curveSegments: 24,
      })
    );
    geo.translate(0, baseY, zOffset - depth * 0.5);
    const mesh = new THREE.Mesh(geo, mats.standingSeamRoof);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    return mesh;
  };

  // Central tall longitudinal vaulted pavilion
  group.add(buildVaultedRoofVolume(24.0, 29.0, 11.35, 2.8, 3.0));
  // Left & right slightly lower flanking curved roof aisles
  const leftVault = buildVaultedRoofVolume(18.0, 22.0, 11.2, 1.9, 0.5);
  leftVault.position.x = -17.5;
  leftVault.rotation.y = 0.14;
  group.add(leftVault);

  const rightVault = buildVaultedRoofVolume(18.0, 22.0, 11.2, 1.9, 0.5);
  rightVault.position.x = 17.5;
  rightVault.rotation.y = -0.14;
  group.add(rightVault);

  // Rooftop MEP Chiller Banks & HVAC Ductwork
  const chillerGeo = trackGeo(new THREE.BoxGeometry(1.5, 1.05, 2.4));
  const chillerInst = new THREE.InstancedMesh(chillerGeo, mats.rooftopEquip, 24);
  chillerInst.castShadow = true;
  chillerInst.receiveShadow = true;
  const dummy = new THREE.Object3D();
  let cIdx = 0;

  for (let row = 0; row < 3; row++) {
    for (let col = 0; col < 4; col++) {
      dummy.position.set(-22.5 + col * 2.2, 11.9, 14.5 - row * 3.0);
      dummy.rotation.set(0, 0.2, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      chillerInst.setMatrixAt(cIdx++, dummy.matrix);
    }
  }
  for (let row = 0; row < 3; row++) {
    for (let col = 0; col < 4; col++) {
      dummy.position.set(16.0 + col * 2.2, 11.9, 14.5 - row * 3.0);
      dummy.rotation.set(0, -0.2, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      chillerInst.setMatrixAt(cIdx++, dummy.matrix);
    }
  }
  chillerInst.instanceMatrix.needsUpdate = true;
  chillerInst.computeBoundingSphere();
  group.add(chillerInst);

  const ductPositions: [number, number, number, number, number][] = [
    [0, 11.75, -13.5, 48, 0.85],
    [-28, 11.75, -3.5, 0.85, 18],
    [28, 11.75, -3.5, 0.85, 18],
  ];
  for (const [dx, dy, dz, sx, sz] of ductPositions) {
    const dGeo = trackGeo(new THREE.BoxGeometry(sx, 0.75, sz));
    const dMesh = new THREE.Mesh(dGeo, mats.rooftopDuct);
    dMesh.position.set(dx, dy, dz);
    dMesh.castShadow = true;
    group.add(dMesh);
  }

  // =========================================================================
  // 6. REAR FACADE — VINPALACE CONVENTION & THEATER ENTRANCE
  // =========================================================================
  const vinPalaceGroup = new THREE.Group();
  vinPalaceGroup.position.set(0, 0, -17.3);

  // Left & Right Rear Diamond-Lattice Louver Wings covering x in [-39.5, +34.0]
  const rearLouverGeo = trackGeo(new THREE.BoxGeometry(73.5, 9.2, 0.9));
  const rearLouver = new THREE.Mesh(rearLouverGeo, mats.diagridCladding);
  rearLouver.position.set(-2.75, 6.8, -0.1);
  rearLouver.castShadow = true;
  rearLouver.receiveShadow = true;
  vinPalaceGroup.add(rearLouver);

  // Continuous warm copper-orange horizontal awning along rear wings
  const rearAwningGeo = trackGeo(new THREE.BoxGeometry(71.5, 0.35, 1.8));
  const rearAwning = new THREE.Mesh(rearAwningGeo, mats.copperCanopy);
  rearAwning.position.set(-2.75, 2.35, -0.9);
  rearAwning.castShadow = true;
  vinPalaceGroup.add(rearAwning);

  // Ground-floor glass under rear awning
  const rearGroundGlassGeo = trackGeo(new THREE.BoxGeometry(71.0, 2.25, 0.4));
  const rearGroundGlass = new THREE.Mesh(rearGroundGlassGeo, mats.vinpalaceGlass);
  rearGroundGlass.position.set(-2.75, 1.12, -0.05);
  vinPalaceGroup.add(rearGroundGlass);

  // Central Royal VinPalace Pavilion (facing -Z into the Classical Garden)
  const centralBayGeo = trackGeo(new THREE.BoxGeometry(10.8, 11.4, 1.4));
  const centralBay = new THREE.Mesh(centralBayGeo, mats.vinpalaceGlass);
  centralBay.position.set(0, 5.7, -0.6);
  centralBay.castShadow = true;
  centralBay.userData = {
    landmarkId: 'vinpalace',
    title: 'VinPalace — Trung tâm Hội nghị & Nhà hát',
    subtitle: 'Mặt tiền tân cổ điển sang trọng với hệ cột kính xanh & viền vàng kim loại',
  };
  vinPalaceGroup.add(centralBay);
  interactables.push(centralBay);

  const centerGoldLatticeGeo = trackGeo(new THREE.BoxGeometry(8.2, 7.6, 0.25));
  const centerGoldLattice = new THREE.Mesh(centerGoldLatticeGeo, mats.diagridCladding);
  centerGoldLattice.position.set(0, 6.9, -1.25);
  vinPalaceGroup.add(centerGoldLattice);

  const colPositionsX = [-9.4, -7.5, -5.6, 5.6, 7.5, 9.4];
  const colShaftGeo = trackGeo(new THREE.CylinderGeometry(0.68, 0.72, 10.4, 16));
  const colPlinthGeo = trackGeo(new THREE.CylinderGeometry(0.86, 0.92, 0.85, 16));
  const colRingGeo = trackGeo(new THREE.TorusGeometry(0.73, 0.08, 8, 20));
  colRingGeo.rotateX(Math.PI / 2);

  for (const cx of colPositionsX) {
    const colGroup = new THREE.Group();
    colGroup.position.set(cx, 0, -1.25);

    const shaft = new THREE.Mesh(colShaftGeo, mats.vinpalaceGlass);
    shaft.position.y = 5.4;
    shaft.castShadow = true;
    colGroup.add(shaft);

    const plinth = new THREE.Mesh(colPlinthGeo, mats.vinpalaceGold);
    plinth.position.y = 0.42;
    colGroup.add(plinth);

    for (const ry of [2.4, 4.8, 7.2, 9.6, 10.6]) {
      const ring = new THREE.Mesh(colRingGeo, mats.vinpalaceGold);
      ring.position.y = ry;
      colGroup.add(ring);
    }

    vinPalaceGroup.add(colGroup);
  }

  const porteShape = new THREE.Shape();
  porteShape.moveTo(-5.4, 0);
  porteShape.lineTo(5.4, 0);
  porteShape.quadraticCurveTo(5.4, -2.6, 0, -2.9);
  porteShape.quadraticCurveTo(-5.4, -2.6, -5.4, 0);

  const porteGeo = trackGeo(
    new THREE.ExtrudeGeometry(porteShape, {
      depth: 0.45,
      bevelEnabled: true,
      bevelThickness: 0.1,
      bevelSize: 0.1,
      bevelSegments: 2,
    })
  );
  porteGeo.rotateX(Math.PI / 2);
  const porteMesh = new THREE.Mesh(porteGeo, mats.vinpalaceGold);
  porteMesh.position.set(0, 3.2, -1.0);
  porteMesh.castShadow = true;
  vinPalaceGroup.add(porteMesh);

  for (const px of [-2.4, 0, 2.4]) {
    const portalGeo = trackGeo(new THREE.BoxGeometry(1.75, 2.75, 0.3));
    const portal = new THREE.Mesh(portalGeo, mats.vinpalaceGold);
    portal.position.set(px, 1.38, -1.32);
    vinPalaceGroup.add(portal);
  }

  const vpSignTex = createSignageBannerTexture(maxAnisotropy, 'VINPALACE', '#facc15');
  extraTexturesToDispose.push(vpSignTex);
  const vpSignMat = new THREE.MeshStandardMaterial({
    map: vpSignTex,
    emissiveMap: vpSignTex,
    emissive: new THREE.Color('#f59e0b'),
    emissiveIntensity: 0.35,
    transparent: true,
    alphaTest: 0.15,
    side: THREE.FrontSide,
  });
  extraMaterialsToDispose.push(vpSignMat);
  const vpSignGeo = trackGeo(new THREE.PlaneGeometry(14.5, 2.2));
  const vpSignMesh = new THREE.Mesh(vpSignGeo, vpSignMat);
  vpSignMesh.position.set(0, 12.1, -1.35);
  vpSignMesh.rotation.y = Math.PI;
  vinPalaceGroup.add(vpSignMesh);

  group.add(vinPalaceGroup);

  return {
    group,
    interactables,
    dispose() {
      geometriesToDispose.forEach((g) => g.dispose());
      extraMaterialsToDispose.forEach((m) => m.dispose());
      extraTexturesToDispose.forEach((t) => t.dispose());
    },
  };
}
