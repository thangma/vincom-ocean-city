import * as THREE from 'three';
import { SceneMaterials } from './materials';
import { FacadeTheme } from './textures';

export interface BridgeAndPlazaResult {
  group: THREE.Group;
  interactables: THREE.Object3D[];
  setTheme: (theme: FacadeTheme) => void;
  setNightFactor: (nightFactor: number) => void;
  dispose: () => void;
}

export function buildBridgeAndPlaza(
  mats: SceneMaterials,
  initialTheme: FacadeTheme
): BridgeAndPlazaResult {
  const group = new THREE.Group();
  group.name = 'BridgeAndPlaza';

  const geometriesToDispose: THREE.BufferGeometry[] = [];
  const extraMaterials: THREE.Material[] = [];
  const interactables: THREE.Object3D[] = [];
  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometriesToDispose.push(g);
    return g;
  };

  // =========================================================================
  // 1. FRONT CRESCENT PEDESTRIAN PLAZA (+Z FORECOURT)
  // =========================================================================
  const plazaShape = new THREE.Shape();
  plazaShape.moveTo(-36, 14);
  plazaShape.quadraticCurveTo(-28, 34, -8, 43);
  plazaShape.quadraticCurveTo(0, 46, 12, 42);
  plazaShape.quadraticCurveTo(32, 32, 44, 15);
  plazaShape.lineTo(36, 10);
  plazaShape.lineTo(-36, 10);
  plazaShape.closePath();

  // Open stairwell cutout for the surface Metro entrance (x in [-17.4, -7.2], z in [32.3, 35.5])
  const metroPlazaHole = new THREE.Path();
  metroPlazaHole.moveTo(-17.4, 32.3);
  metroPlazaHole.lineTo(-7.2, 32.3);
  metroPlazaHole.lineTo(-7.2, 35.5);
  metroPlazaHole.lineTo(-17.4, 35.5);
  metroPlazaHole.closePath();
  plazaShape.holes.push(metroPlazaHole);

  const plazaGeo = trackGeo(
    new THREE.ExtrudeGeometry(plazaShape, {
      depth: 0.14,
      bevelEnabled: false,
      curveSegments: 24,
    })
  );
  plazaGeo.rotateX(Math.PI / 2);
  plazaGeo.translate(0, 0.14, 0);

  const plazaMesh = new THREE.Mesh(plazaGeo, mats.plazaPaving);
  plazaMesh.receiveShadow = true;
  group.add(plazaMesh);

  // Sculpted teardrop green lawn planters in front plaza (Images 1, 3, 4)
  const addPlanterIsland = (x: number, z: number, rx: number, rz: number, rotY = 0) => {
    const islandGeo = trackGeo(new THREE.CylinderGeometry(1, 1.06, 0.24, 24));
    islandGeo.scale(rx, 1, rz);
    const island = new THREE.Mesh(islandGeo, mats.lawnGreen);
    island.position.set(x, 0.16, z);
    island.rotation.y = rotY;
    island.receiveShadow = true;
    group.add(island);
  };
  addPlanterIsland(-13.5, 29.5, 4.2, 1.6, -0.35);
  addPlanterIsland(14.5, 29.5, 4.2, 1.6, 0.35);
  addPlanterIsland(-22.5, 25.0, 3.6, 1.4, -0.5);
  addPlanterIsland(25.5, 23.0, 4.4, 1.5, 0.45);

  // =========================================================================
  // 2. SWITCHABLE PLAZA CENTERPIECE (Upbeat Totem vs Festive Tree, Images 2 & 4)
  // =========================================================================
  const upbeatCenterpiece = new THREE.Group();
  upbeatCenterpiece.position.set(0, 0.16, 37.5);

  const uBaseGeo = trackGeo(new THREE.CylinderGeometry(2.6, 3.0, 0.4, 24));
  const uBase = new THREE.Mesh(uBaseGeo, mats.classicalStone);
  uBase.position.y = 0.2;
  uBase.receiveShadow = true;
  upbeatCenterpiece.add(uBase);

  const uPillarMat = new THREE.MeshStandardMaterial({
    color: '#0284c7',
    emissive: '#38bdf8',
    emissiveIntensity: 0.45,
    roughness: 0.3,
    metalness: 0.4,
  });
  extraMaterials.push(uPillarMat);

  const uPillarGeo = trackGeo(new THREE.CylinderGeometry(0.45, 0.75, 4.2, 12));
  const uPillar = new THREE.Mesh(uPillarGeo, uPillarMat);
  uPillar.position.y = 2.3;
  uPillar.castShadow = true;
  upbeatCenterpiece.add(uPillar);

  const uCrownGeo = trackGeo(new THREE.ConeGeometry(2.2, 0.9, 8));
  uCrownGeo.rotateX(Math.PI);
  const uCrown = new THREE.Mesh(uCrownGeo, mats.vinpalaceGold);
  uCrown.position.y = 4.6;
  uCrown.castShadow = true;
  upbeatCenterpiece.add(uCrown);

  // Surrounding pastel fins
  for (let i = 0; i < 6; i++) {
    const ang = (i / 6) * Math.PI * 2;
    const finGeo = trackGeo(new THREE.BoxGeometry(0.28, 1.8, 0.85));
    const fin = new THREE.Mesh(finGeo, uPillarMat);
    fin.position.set(Math.cos(ang) * 1.4, 1.1, Math.sin(ang) * 1.4);
    fin.rotation.y = -ang;
    upbeatCenterpiece.add(fin);
  }
  group.add(upbeatCenterpiece);

  // Festive Christmas Tree centerpiece (Image 4)
  const tetCenterpiece = new THREE.Group();
  tetCenterpiece.position.set(0, 0.16, 37.5);

  const tBaseGeo = trackGeo(new THREE.CylinderGeometry(2.8, 3.1, 0.35, 24));
  const tBase = new THREE.Mesh(tBaseGeo, mats.classicalStone);
  tBase.position.y = 0.18;
  tetCenterpiece.add(tBase);

  const treeTiers = [
    { rB: 2.3, rT: 1.3, h: 2.0, y: 1.3 },
    { rB: 1.7, rT: 0.85, h: 1.8, y: 2.9 },
    { rB: 1.1, rT: 0.1, h: 1.7, y: 4.3 },
  ];
  for (const t of treeTiers) {
    const coneGeo = trackGeo(new THREE.ConeGeometry(t.rB, t.h, 16));
    const cone = new THREE.Mesh(coneGeo, mats.hedgeGreen);
    cone.position.y = t.y;
    cone.castShadow = true;
    tetCenterpiece.add(cone);
  }

  const starGeo = trackGeo(new THREE.OctahedronGeometry(0.45, 0));
  const star = new THREE.Mesh(starGeo, mats.vinpalaceGold);
  star.position.y = 5.4;
  tetCenterpiece.add(star);

  // Gift boxes & bow around tree base
  const giftColors = ['#ef4444', '#facc15', '#ec4899', '#38bdf8'];
  for (let i = 0; i < 8; i++) {
    const ang = (i / 8) * Math.PI * 2;
    const gMat = new THREE.MeshStandardMaterial({
      color: giftColors[i % giftColors.length],
      roughness: 0.45,
    });
    extraMaterials.push(gMat);
    const gGeo = trackGeo(new THREE.BoxGeometry(0.65, 0.55, 0.65));
    const gMesh = new THREE.Mesh(gGeo, gMat);
    gMesh.position.set(Math.cos(ang) * 2.1, 0.6, Math.sin(ang) * 2.1);
    gMesh.rotation.y = ang;
    gMesh.castShadow = true;
    tetCenterpiece.add(gMesh);
  }
  group.add(tetCenterpiece);

  const applyThemeVisibility = (theme: FacadeTheme) => {
    upbeatCenterpiece.visible = theme === 'upbeat';
    tetCenterpiece.visible = theme === 'tet';
  };
  applyThemeVisibility(initialTheme);

  // =========================================================================
  // 3. ICONIC RED WAVE PEDESTRIAN BRIDGE (-X FRONT-LEFT, Images 1, 3, 4, 6, 7)
  // =========================================================================
  const bridgeGroup = new THREE.Group();
  bridgeGroup.name = 'RedWaveBridge';

  // Bridge spans diagonally from Mall Front-Left (-29, 23) to Grand World corner (-53, 40)
  const bridgeStart = new THREE.Vector3(-28.5, 3.6, 22.5);
  const bridgeMid = new THREE.Vector3(-40.5, 3.9, 31.5);
  const bridgeEnd = new THREE.Vector3(-52.5, 3.5, 40.5);

  const deckCurve = new THREE.CatmullRomCurve3([bridgeStart, bridgeMid, bridgeEnd]);
  const deckSegs = 36;
  const deckPts = deckCurve.getPoints(deckSegs);

  // Build custom rainbow pedestrian deck ribbon
  const deckPos: number[] = [];
  const deckUvs: number[] = [];
  const deckIdx: number[] = [];
  const deckHalfW = 1.45;

  for (let i = 0; i <= deckSegs; i++) {
    const t = i / deckSegs;
    const p = deckPts[i];
    const tan = deckCurve.getTangent(t).normalize();
    const sideX = -tan.z;
    const sideZ = tan.x;

    // Slight widening at mid-span viewing platform (as seen in Image 6 & 7!)
    const widen = Math.sin(t * Math.PI) * 0.7;
    const hw = deckHalfW + widen;

    deckPos.push(p.x - sideX * hw, p.y, p.z - sideZ * hw);
    deckPos.push(p.x + sideX * hw, p.y, p.z + sideZ * hw);
    deckUvs.push(t, 0, t, 1);

    if (i < deckSegs) {
      const b = i * 2;
      deckIdx.push(b, b + 1, b + 2, b + 1, b + 3, b + 2);
    }
  }
  const deckGeo = trackGeo(new THREE.BufferGeometry());
  deckGeo.setAttribute('position', new THREE.Float32BufferAttribute(deckPos, 3));
  deckGeo.setAttribute('uv', new THREE.Float32BufferAttribute(deckUvs, 2));
  deckGeo.setIndex(deckIdx);
  deckGeo.computeVertexNormals();

  const deckMesh = new THREE.Mesh(deckGeo, mats.bridgeRainbowDeck);
  deckMesh.castShadow = true;
  deckMesh.receiveShadow = true;
  deckMesh.userData = {
    landmarkId: 'red-bridge',
    title: 'Cầu Sóng Đỏ (Red Wave Bridge)',
    subtitle: 'Cầu đi bộ kiến trúc uốn lượn kết nối Vincom với phân khu Grand World',
  };
  bridgeGroup.add(deckMesh);
  interactables.push(deckMesh);

  // Two intertwined sinusoidal crimson steel tubular arches
  const createWaveArch = (phaseOffset: number, lateralSign: number) => {
    const archPts: THREE.Vector3[] = [];
    for (let i = 0; i <= 24; i++) {
      const t = i / 24;
      const baseP = deckCurve.getPoint(t);
      const tan = deckCurve.getTangent(t).normalize();
      const sideX = -tan.z;
      const sideZ = tan.x;

      // Double-wave sinusoidal vertical arch profile (Images 1, 3, 7)
      const waveY =
        Math.sin(t * Math.PI * 2 + phaseOffset) * 2.5 +
        Math.sin(t * Math.PI) * 2.2;
      const y = Math.max(0.2, 3.6 + waveY);
      const lat = lateralSign * (1.5 + Math.sin(t * Math.PI) * 0.85);
      archPts.push(new THREE.Vector3(baseP.x + sideX * lat, y, baseP.z + sideZ * lat));
    }
    const archCurve = new THREE.CatmullRomCurve3(archPts);
    const tubeGeo = trackGeo(new THREE.TubeGeometry(archCurve, 64, 0.26, 10, false));
    const tube = new THREE.Mesh(tubeGeo, mats.bridgeRedSteel);
    tube.castShadow = true;
    bridgeGroup.add(tube);
  };

  createWaveArch(0, 1);
  createWaveArch(Math.PI * 0.35, -1);

  // Red structural V-piers supporting the bridge over the boulevard median
  const pierLocations = [
    new THREE.Vector3(-36.5, 0, 28.5),
    new THREE.Vector3(-44.5, 0, 34.5),
  ];
  for (const pierPos of pierLocations) {
    for (const s of [-1, 1]) {
      const legGeo = trackGeo(new THREE.CylinderGeometry(0.18, 0.24, 3.8, 10));
      const leg = new THREE.Mesh(legGeo, mats.bridgeRedSteel);
      leg.position.set(pierPos.x + s * 0.55, 1.85, pierPos.z - s * 0.45);
      leg.rotation.z = s * 0.18;
      leg.castShadow = true;
      bridgeGroup.add(leg);
    }
  }

  // Glass Elevator Tower at Mall-side bridge landing (Images 1, 4, 7)
  const elevGroup = new THREE.Group();
  elevGroup.position.set(-28.0, 0, 21.8);
  elevGroup.rotation.y = 0.65;

  const elevCoreGeo = trackGeo(new THREE.BoxGeometry(1.8, 5.4, 1.8));
  const elevCore = new THREE.Mesh(elevCoreGeo, mats.elevatorGlass);
  elevCore.position.y = 2.7;
  elevGroup.add(elevCore);

  const elevCapGeo = trackGeo(new THREE.BoxGeometry(2.1, 0.35, 2.1));
  const elevCap = new THREE.Mesh(elevCapGeo, mats.rooftopDuct);
  elevCap.position.y = 5.5;
  elevGroup.add(elevCap);

  // Steel frame mullions on elevator corners
  for (const sx of [-0.92, 0.92]) {
    for (const sz of [-0.92, 0.92]) {
      const postGeo = trackGeo(new THREE.BoxGeometry(0.12, 5.4, 0.12));
      const post = new THREE.Mesh(postGeo, mats.rooftopDuct);
      post.position.set(sx, 2.7, sz);
      elevGroup.add(post);
    }
  }
  bridgeGroup.add(elevGroup);

  // Access staircases on both ends of bridge
  const addStairRamp = (pos: THREE.Vector3, rotY: number) => {
    const rampGeo = trackGeo(new THREE.BoxGeometry(1.8, 0.35, 6.2));
    const ramp = new THREE.Mesh(rampGeo, mats.classicalStone);
    ramp.position.copy(pos);
    ramp.rotation.y = rotY;
    ramp.rotation.x = 0.52;
    ramp.castShadow = true;
    bridgeGroup.add(ramp);
  };
  addStairRamp(new THREE.Vector3(-25.8, 1.8, 20.5), 0.8);
  addStairRamp(new THREE.Vector3(-55.2, 1.8, 42.5), -0.8);

  group.add(bridgeGroup);

  // =========================================================================
  // 4. COLORFUL VERTICAL LED LIGHT-TREE POLES ALONG FRONT-RIGHT BOULEVARD
  // =========================================================================
  const poleColors = ['#facc15', '#ef4444', '#06b6d4', '#22c55e', '#3b82f6', '#a855f7'];
  const poleMaterials = poleColors.map((hex) => {
    const m = new THREE.MeshStandardMaterial({
      color: hex,
      emissive: hex,
      emissiveIntensity: 0.35,
      roughness: 0.3,
      metalness: 0.25,
    });
    extraMaterials.push(m);
    return m;
  });

  const poleGeo = trackGeo(new THREE.CylinderGeometry(0.11, 0.14, 4.6, 8));
  const branchGeo = trackGeo(new THREE.BoxGeometry(0.95, 0.1, 0.1));

  // Row of colorful LED light-tree poles along the front sidewalk beside Đ. Tô Quyền
  for (let i = 0; i < 8; i++) {
    const mapX = -14 + i * 6.4;
    const mapZ = -40.5 + (mapX - 4) * 0.1468;
    const px = -0.7071 * (mapX + mapZ);
    const pz = 0.7071 * (mapX - mapZ);
    const pMat = poleMaterials[i % poleMaterials.length];

    const pole = new THREE.Mesh(poleGeo, pMat);
    pole.position.set(px, 2.3, pz);
    pole.castShadow = true;
    group.add(pole);

    for (let b = 0; b < 3; b++) {
      const br = new THREE.Mesh(branchGeo, pMat);
      br.position.set(px, 2.6 + b * 0.7, pz);
      br.rotation.y = b * 1.05;
      group.add(br);
    }
  }

  // =========================================================================
  // 5. REAR EUROPEAN CLASSICAL GARDEN COURTYARD (-Z, Matching aerial photo)
  // =========================================================================
  const gardenGroup = new THREE.Group();
  gardenGroup.name = 'EuropeanGardenCourtyard';

  // Courtyard dark asphalt drop-off plaza immediately behind VinPalace
  const dropOffGeo = trackGeo(new THREE.PlaneGeometry(12, 63));
  dropOffGeo.rotateX(-Math.PI / 2);
  const dropOff = new THREE.Mesh(dropOffGeo, mats.roadAsphalt);
  dropOff.position.set(0, 0.05, -23.5);
  dropOff.rotation.y = Math.PI / 2;
  dropOff.receiveShadow = true;
  gardenGroup.add(dropOff);

  // Symmetric 45-45-90 isosceles right triangle green park centered on x = 0
  // Inside the symmetric L-shaped shophouses (inner corner at (0, -60.67))
  const gardenBaseShape = new THREE.Shape();
  gardenBaseShape.moveTo(31.3, -29.2);
  gardenBaseShape.lineTo(0.0, -60.5);
  gardenBaseShape.lineTo(-31.3, -29.2);
  gardenBaseShape.closePath();

  const gardenBaseGeo = trackGeo(
    new THREE.ExtrudeGeometry(gardenBaseShape, { depth: 0.09, bevelEnabled: false })
  );
  gardenBaseGeo.rotateX(Math.PI / 2);
  gardenBaseGeo.translate(0, 0.09, 0);
  const gardenBase = new THREE.Mesh(gardenBaseGeo, mats.lawnGreen);
  gardenBase.receiveShadow = true;
  gardenBase.userData = {
    landmarkId: 'rear-garden',
    title: 'Vườn Châu Âu & Đài Phun Nước Cổ Điển',
    subtitle: 'Công viên cảnh quan đối xứng với quảng trường đá, hàng cột La Mã, đài phun nước & 2 chòi mái vòm',
  };
  gardenGroup.add(gardenBase);
  interactables.push(gardenBase);

  // Helper to add flat cream-stone walkways & plazas over the green turf
  const addStoneStrip = (x: number, z: number, w: number, d: number, rotY = 0, y = 0.12) => {
    const g = trackGeo(new THREE.BoxGeometry(w, 0.06, d));
    const m = new THREE.Mesh(g, mats.classicalStone);
    m.position.set(x, y, z);
    m.rotation.y = rotY;
    m.receiveShadow = true;
    gardenGroup.add(m);
  };

  const addStoneCircle = (x: number, z: number, radius: number, y = 0.125) => {
    const g = trackGeo(new THREE.CylinderGeometry(radius, radius, 0.06, 24));
    const m = new THREE.Mesh(g, mats.classicalStone);
    m.position.set(x, y, z);
    m.receiveShadow = true;
    gardenGroup.add(m);
  };

  // 1) Top Promenade along drop-off (connecting White Gazebo <-> Fountain <-> Red Gazebo) + VinPalace apron
  addStoneStrip(0, -31.2, 36.5, 3.6, 0, 0.12);
  addStoneStrip(0, -29.9, 12.0, 2.2, 0, 0.12);

  // 2) Symmetric L-shaped perimeter stone promenades along Wing A & Wing B shophouses
  // Wing A promenade (mapX = -40.7, mapZ = +1.0..+40.7) -> meets Wing B at (0, -57.56)
  addStoneStrip(14.04, -43.52, 2.6, 39.7, Math.PI / 4, 0.12);
  // Wing B promenade (mapZ = +40.7, mapX = -40.7..-1.0) -> exact mirror across x = 0
  addStoneStrip(-14.04, -43.52, 2.6, 39.7, -Math.PI / 4, 0.12);
  // Symmetric radial connectors from both Gazebos to their adjacent shophouse promenades
  addStoneStrip(18.94, -34.34, 2.2, 6.2, -Math.PI / 4, 0.12);
  addStoneStrip(-18.94, -34.34, 2.2, 6.2, Math.PI / 4, 0.12);

  // 3) Central Axial Walkway from Fountain (-31.2) to Central Stone Plaza (-43.5)
  addStoneStrip(0, -37.2, 2.4, 12.0, 0, 0.125);

  // 4) Transverse Stone Cross-Walkways passing through parterres & circular hedge nodes
  addStoneStrip(0, -35.8, 32.0, 1.5, 0, 0.122);
  addStoneStrip(-11.2, -38.8, 1.5, 10.6, 0, 0.122);
  addStoneStrip(11.2, -38.8, 1.5, 10.6, 0, 0.122);
  addStoneStrip(0, -44.2, 22.4, 1.7, 0, 0.122);

  // 5) Central Rectangular Stone Event Plaza + Semicircular Colonnade Forecourt
  addStoneStrip(0, -44.2, 12.4, 8.2, 0, 0.125);
  addStoneCircle(0, -47.4, 5.8, 0.122);

  // 6) Circular Stone Plazas under the two Gazebos + two Circular Hedge-Ring Nodes
  addStoneCircle(16.8, -32.2, 3.4, 0.125);
  addStoneCircle(-16.8, -32.2, 3.4, 0.125);
  addStoneCircle(11.2, -35.8, 1.85, 0.126);
  addStoneCircle(-11.2, -35.8, 1.85, 0.126);

  // Small manicured green rings inside the two circular hedge nodes
  for (const nx of [-11.2, 11.2]) {
    const innerTurf = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.9, 0.9, 0.12, 16)),
      mats.hedgeGreen
    );
    innerTurf.position.set(nx, 0.17, -35.8);
    innerTurf.castShadow = true;
    gardenGroup.add(innerTurf);
  }

  // 7) Formal Boxwood Hedges & Topiary Shrubs (InstancedMesh for crisp geometry)
  const hedgeBlockGeo = trackGeo(new THREE.BoxGeometry(1, 1, 1));
  const hedgeBlocks: { x: number; z: number; sx: number; sy: number; sz: number; rot?: number }[] = [
    // Inner-left & inner-right square parterre border hedges (around x = +-4.5, z = -35.8)
    { x: -4.5, z: -33.6, sx: 4.4, sy: 0.32, sz: 0.45 },
    { x: -4.5, z: -38.6, sx: 4.4, sy: 0.32, sz: 0.45 },
    { x: -2.4, z: -36.1, sx: 0.45, sy: 0.32, sz: 4.8 },
    { x: -6.6, z: -36.1, sx: 0.45, sy: 0.32, sz: 4.8 },

    { x: 4.5, z: -33.6, sx: 4.4, sy: 0.32, sz: 0.45 },
    { x: 4.5, z: -38.6, sx: 4.4, sy: 0.32, sz: 0.45 },
    { x: 2.4, z: -36.1, sx: 0.45, sy: 0.32, sz: 4.8 },
    { x: 6.6, z: -36.1, sx: 0.45, sy: 0.32, sz: 4.8 },

    // Outer twin parallel rectangular hedged beds (symmetrically inside the triangle legs)
    { x: -12.4, z: -39.8, sx: 1.6, sy: 0.3, sz: 4.4 },
    { x: -9.8, z: -39.8, sx: 1.6, sy: 0.3, sz: 4.4 },
    { x: 12.4, z: -39.8, sx: 1.6, sy: 0.3, sz: 4.4 },
    { x: 9.8, z: -39.8, sx: 1.6, sy: 0.3, sz: 4.4 },

    // Symmetric stepped terraced hedge strips in the outer corners beside both Gazebos
    { x: 21.43, z: -30.19, sx: 3.4, sy: 0.36, sz: 0.5, rot: -Math.PI / 4 },
    { x: 22.13, z: -30.9, sx: 3.0, sy: 0.36, sz: 0.5, rot: -Math.PI / 4 },
    { x: 22.84, z: -31.61, sx: 2.6, sy: 0.36, sz: 0.5, rot: -Math.PI / 4 },
    { x: -21.43, z: -30.19, sx: 3.4, sy: 0.36, sz: 0.5, rot: Math.PI / 4 },
    { x: -22.13, z: -30.9, sx: 3.0, sy: 0.36, sz: 0.5, rot: Math.PI / 4 },
    { x: -22.84, z: -31.61, sx: 2.6, sy: 0.36, sz: 0.5, rot: Math.PI / 4 },
  ];

  const hedgeInst = new THREE.InstancedMesh(hedgeBlockGeo, mats.hedgeGreen, hedgeBlocks.length);
  hedgeInst.castShadow = true;
  hedgeInst.receiveShadow = true;
  const gDummy = new THREE.Object3D();
  hedgeBlocks.forEach((hb, idx) => {
    gDummy.position.set(hb.x, 0.1 + hb.sy * 0.5, hb.z);
    gDummy.rotation.set(0, hb.rot ?? 0, 0);
    gDummy.scale.set(hb.sx, hb.sy, hb.sz);
    gDummy.updateMatrix();
    hedgeInst.setMatrixAt(idx, gDummy.matrix);
  });
  hedgeInst.instanceMatrix.needsUpdate = true;
  hedgeInst.computeBoundingSphere();
  gardenGroup.add(hedgeInst);

  // Ornamental sculpted garden shrubs / trees strictly inside the symmetric triangle
  const shrubCoords: [number, number, number][] = [
    [-4.5, -36.1, 1.0],
    [4.5, -36.1, 1.0],
    [-11.2, -31.0, 0.9],
    [11.2, -31.0, 0.9],
    [-17.2, -30.4, 0.95],
    [17.2, -30.4, 0.95],
    [-8.2, -45.5, 0.95],
    [8.2, -45.5, 0.95],
    [-4.2, -49.5, 1.05],
    [4.2, -49.5, 1.05],
    [-2.2, -51.5, 1.0],
    [2.2, -51.5, 1.0],
    [0.0, -54.5, 1.15],
  ];
  const shrubGeo = trackGeo(new THREE.IcosahedronGeometry(0.95, 1));
  const shrubInst = new THREE.InstancedMesh(shrubGeo, mats.treeCanopy, shrubCoords.length);
  shrubInst.castShadow = true;
  shrubCoords.forEach(([sx, sz, sc], idx) => {
    gDummy.position.set(sx, 0.9 * sc, sz);
    gDummy.rotation.set(0, idx * 0.8, 0);
    gDummy.scale.set(sc, sc * 1.15, sc);
    gDummy.updateMatrix();
    shrubInst.setMatrixAt(idx, gDummy.matrix);
  });
  shrubInst.instanceMatrix.needsUpdate = true;
  shrubInst.computeBoundingSphere();
  gardenGroup.add(shrubInst);

  // 8) Small Park Service Pavilion in the Corner Outside Wing B (matching aerial photo)
  const pavilionMat = new THREE.MeshStandardMaterial({ color: '#9f6b64', roughness: 0.72 });
  extraMaterials.push(pavilionMat);
  const kioskBase = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.4, 2.2, 3.2)), mats.classicalStone);
  kioskBase.position.set(-29.7, 1.1, -34.2);
  kioskBase.rotation.y = Math.PI / 4;
  kioskBase.castShadow = true;
  const kioskRoof = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.7, 0.4, 3.5)), pavilionMat);
  kioskRoof.position.set(-29.7, 2.35, -34.2);
  kioskRoof.rotation.y = Math.PI / 4;
  kioskRoof.castShadow = true;
  gardenGroup.add(kioskBase, kioskRoof);

  // 9) Elongated 3-Lobed Baroque White Fountain & 2 Flanking Pedestal Statues
  const fountainGroup = new THREE.Group();
  fountainGroup.position.set(0, 0.14, -31.2);
  for (const fx of [-1.8, 0, 1.8]) {
    const r = fx === 0 ? 1.55 : 1.1;
    const basin = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(r, r + 0.2, 0.42, 20)),
      mats.classicalStone
    );
    basin.position.set(fx, 0.21, 0);
    basin.receiveShadow = true;
    fountainGroup.add(basin);

    const water = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(r - 0.22, r - 0.22, 0.44, 20)),
      mats.vinpalaceGlass
    );
    water.position.set(fx, 0.22, 0);
    fountainGroup.add(water);
  }
  const fCenterTier = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.45, 0.7, 1.25, 14)),
    mats.classicalStone
  );
  fCenterTier.position.y = 0.75;
  fCenterTier.castShadow = true;
  fountainGroup.add(fCenterTier);

  for (const sx of [-4.1, 4.1]) {
    const ped = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.75, 1.1, 0.75)),
      mats.classicalStone
    );
    ped.position.set(sx, 0.55, 0);
    ped.castShadow = true;
    fountainGroup.add(ped);
  }
  gardenGroup.add(fountainGroup);

  // 10) Semicircular Classical Colonnade / Pergola bordering the Central Stone Plaza
  const colonnadeGroup = new THREE.Group();
  colonnadeGroup.position.set(0, 0.15, -47.2);
  const colGeo = trackGeo(new THREE.CylinderGeometry(0.22, 0.26, 3.0, 12));
  const arcCols = 11;
  for (let i = 0; i < arcCols; i++) {
    const ang = (i / (arcCols - 1)) * Math.PI;
    const col = new THREE.Mesh(colGeo, mats.classicalStone);
    col.position.set(Math.cos(ang) * 5.6, 1.5, -Math.sin(ang) * 3.6);
    col.castShadow = true;
    colonnadeGroup.add(col);
  }
  const entablatureGeo = trackGeo(new THREE.TorusGeometry(4.8, 0.34, 8, 28, Math.PI));
  entablatureGeo.rotateX(-Math.PI / 2);
  entablatureGeo.scale(1.18, 1, 0.78);
  const entablature = new THREE.Mesh(entablatureGeo, mats.classicalStone);
  entablature.position.y = 3.1;
  entablature.castShadow = true;
  colonnadeGroup.add(entablature);
  gardenGroup.add(colonnadeGroup);

  // 11) Two Neoclassical Domed Gazebos (White-silver dome on +X, Red dome on -X)
  const buildGazebo = (x: number, z: number, domeMat: THREE.Material) => {
    const gGroup = new THREE.Group();
    gGroup.position.set(x, 0.15, z);

    const plinthGeo = trackGeo(new THREE.CylinderGeometry(2.1, 2.3, 0.32, 16));
    const plinth = new THREE.Mesh(plinthGeo, mats.classicalStone);
    plinth.position.y = 0.16;
    gGroup.add(plinth);

    const pGeo = trackGeo(new THREE.CylinderGeometry(0.15, 0.17, 2.6, 10));
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * Math.PI * 2;
      const p = new THREE.Mesh(pGeo, mats.classicalStone);
      p.position.set(Math.cos(a) * 1.7, 1.48, Math.sin(a) * 1.7);
      p.castShadow = true;
      gGroup.add(p);
    }

    const corniceGeo = trackGeo(new THREE.CylinderGeometry(2.1, 2.0, 0.32, 16));
    const cornice = new THREE.Mesh(corniceGeo, mats.classicalStone);
    cornice.position.y = 2.88;
    cornice.castShadow = true;
    gGroup.add(cornice);

    const domeGeo = trackGeo(
      new THREE.SphereGeometry(1.9, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.5)
    );
    const dome = new THREE.Mesh(domeGeo, domeMat);
    dome.position.y = 3.02;
    dome.castShadow = true;
    gGroup.add(dome);

    const finialGeo = trackGeo(new THREE.ConeGeometry(0.16, 0.7, 10));
    const finial = new THREE.Mesh(finialGeo, mats.vinpalaceGold);
    finial.position.y = 5.1;
    gGroup.add(finial);

    gardenGroup.add(gGroup);
  };

  buildGazebo(-16.8, -32.2, mats.redDome);
  buildGazebo(16.8, -32.2, mats.whiteDome);

  group.add(gardenGroup);

  return {
    group,
    interactables,
    setTheme: applyThemeVisibility,
    setNightFactor(nightFactor: number) {
      uPillarMat.emissiveIntensity = 0.4 + nightFactor * 1.1;
      for (const pm of poleMaterials) {
        pm.emissiveIntensity = 0.35 + nightFactor * 1.3;
      }
    },
    dispose() {
      geometriesToDispose.forEach((g) => g.dispose());
      extraMaterials.forEach((m) => m.dispose());
    },
  };
}
