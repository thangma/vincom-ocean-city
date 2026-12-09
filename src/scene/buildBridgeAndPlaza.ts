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
  // 5. REAR EUROPEAN CLASSICAL GARDEN COURTYARD (-Z, Images 5, 6, 8, 11)
  // =========================================================================
  const gardenGroup = new THREE.Group();
  gardenGroup.name = 'EuropeanGardenCourtyard';

  // Courtyard dark asphalt drop-off plaza immediately behind VinPalace
  const dropOffGeo = trackGeo(new THREE.PlaneGeometry(12, 58));
  dropOffGeo.rotateX(-Math.PI / 2);
  const dropOff = new THREE.Mesh(dropOffGeo, mats.roadAsphalt);
  dropOff.position.set(0, 0.05, -23.5);
  dropOff.rotation.y = Math.PI / 2;
  dropOff.receiveShadow = true;
  gardenGroup.add(dropOff);

  // Triangular stone courtyard floor fitting cleanly inside the L-shaped shophouses
  const gardenBaseShape = new THREE.Shape();
  gardenBaseShape.moveTo(28.0, -30.5);
  gardenBaseShape.lineTo(-3.8, -62.5);
  gardenBaseShape.lineTo(-31.8, -34.8);
  gardenBaseShape.lineTo(-27.0, -29.2);
  gardenBaseShape.lineTo(27.0, -29.2);
  gardenBaseShape.closePath();

  const gardenBaseGeo = trackGeo(
    new THREE.ExtrudeGeometry(gardenBaseShape, { depth: 0.1, bevelEnabled: false })
  );
  gardenBaseGeo.rotateX(Math.PI / 2);
  gardenBaseGeo.translate(0, 0.1, 0);
  const gardenBase = new THREE.Mesh(gardenBaseGeo, mats.classicalStone);
  gardenBase.receiveShadow = true;
  gardenBase.userData = {
    landmarkId: 'rear-garden',
    title: 'Vườn Châu Âu & Đài Phun Nước Cổ Điển',
    subtitle: 'Quảng trường cảnh quan đối xứng với 2 chòi vọng cảnh mái vòm & hàng cột La Mã',
  };
  gardenGroup.add(gardenBase);
  interactables.push(gardenBase);

  // Symmetrical manicured green rectangular & curved lawns
  const lawnRectGeo = trackGeo(new THREE.BoxGeometry(6.8, 0.14, 7.6));
  for (const sx of [-5.2, 5.2]) {
    const lawn = new THREE.Mesh(lawnRectGeo, mats.lawnGreen);
    lawn.position.set(sx, 0.12, -37.0);
    lawn.receiveShadow = true;
    gardenGroup.add(lawn);
  }
  const sideLawnGeo = trackGeo(new THREE.BoxGeometry(5.6, 0.14, 9.6));
  for (const sx of [-11.5, 11.5]) {
    const sLawn = new THREE.Mesh(sideLawnGeo, mats.lawnGreen);
    sLawn.position.set(sx, 0.12, -39.5);
    sLawn.rotation.y = sx < 0 ? 0.65 : -0.65;
    sLawn.receiveShadow = true;
    gardenGroup.add(sLawn);
  }

  // Central White Stone Fountain & 2 Classical Sculptures (Image 11)
  const fountainBaseGeo = trackGeo(new THREE.CylinderGeometry(3.4, 3.8, 0.45, 24));
  const fountainBase = new THREE.Mesh(fountainBaseGeo, mats.classicalStone);
  fountainBase.position.set(0, 0.25, -31.0);
  fountainBase.receiveShadow = true;
  gardenGroup.add(fountainBase);

  const waterGeo = trackGeo(new THREE.CylinderGeometry(3.0, 3.0, 0.48, 24));
  const waterMesh = new THREE.Mesh(waterGeo, mats.vinpalaceGlass);
  waterMesh.position.set(0, 0.26, -31.0);
  gardenGroup.add(waterMesh);

  const fountainTierGeo = trackGeo(new THREE.CylinderGeometry(0.75, 1.0, 1.4, 16));
  const fountainTier = new THREE.Mesh(fountainTierGeo, mats.classicalStone);
  fountainTier.position.set(0, 0.85, -31.0);
  fountainTier.castShadow = true;
  gardenGroup.add(fountainTier);

  // Semicircular Classical Colonnade / Pergola at south garden apex (Images 5, 6, 8)
  const colonnadeGroup = new THREE.Group();
  colonnadeGroup.position.set(0, 0.12, -45.5);
  const colGeo = trackGeo(new THREE.CylinderGeometry(0.24, 0.28, 3.2, 12));
  const arcCols = 9;
  for (let i = 0; i < arcCols; i++) {
    const ang = Math.PI + (i / (arcCols - 1)) * Math.PI;
    const col = new THREE.Mesh(colGeo, mats.classicalStone);
    col.position.set(Math.cos(ang) * 5.2, 1.6, Math.sin(ang) * 4.2);
    col.castShadow = true;
    colonnadeGroup.add(col);
  }
  const entablatureGeo = trackGeo(new THREE.TorusGeometry(4.8, 0.32, 8, 24, Math.PI));
  entablatureGeo.rotateX(Math.PI / 2);
  const entablature = new THREE.Mesh(entablatureGeo, mats.classicalStone);
  entablature.position.y = 3.3;
  entablature.castShadow = true;
  colonnadeGroup.add(entablature);
  gardenGroup.add(colonnadeGroup);

  // Two Neoclassical Domed Gazebos:
  // -X side (Red Bridge side): BRIGHT RED DOME (Images 5, 6, 8, 11)
  // +X side (East Anchor side): WHITE / SILVER DOME (Images 5, 6, 8, 11)
  const buildGazebo = (x: number, z: number, domeMat: THREE.Material) => {
    const gGroup = new THREE.Group();
    gGroup.position.set(x, 0.12, z);

    const plinthGeo = trackGeo(new THREE.CylinderGeometry(2.3, 2.5, 0.35, 16));
    const plinth = new THREE.Mesh(plinthGeo, mats.classicalStone);
    plinth.position.y = 0.18;
    gGroup.add(plinth);

    const pGeo = trackGeo(new THREE.CylinderGeometry(0.16, 0.18, 2.7, 10));
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * Math.PI * 2;
      const p = new THREE.Mesh(pGeo, mats.classicalStone);
      p.position.set(Math.cos(a) * 1.85, 1.55, Math.sin(a) * 1.85);
      p.castShadow = true;
      gGroup.add(p);
    }

    const corniceGeo = trackGeo(new THREE.CylinderGeometry(2.25, 2.15, 0.35, 16));
    const cornice = new THREE.Mesh(corniceGeo, mats.classicalStone);
    cornice.position.y = 3.0;
    cornice.castShadow = true;
    gGroup.add(cornice);

    const domeGeo = trackGeo(
      new THREE.SphereGeometry(2.05, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.5)
    );
    const dome = new THREE.Mesh(domeGeo, domeMat);
    dome.position.y = 3.15;
    dome.castShadow = true;
    gGroup.add(dome);

    const finialGeo = trackGeo(new THREE.ConeGeometry(0.18, 0.75, 10));
    const finial = new THREE.Mesh(finialGeo, mats.vinpalaceGold);
    finial.position.y = 5.4;
    gGroup.add(finial);

    gardenGroup.add(gGroup);
  };

  buildGazebo(-11.8, -36.5, mats.redDome);
  buildGazebo(11.8, -36.5, mats.whiteDome);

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
