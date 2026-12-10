import * as THREE from 'three';
import { SceneMaterials } from './materials';
import {
  createHeadhouseStoneTexture,
  createMetroEntranceSignTexture,
  createMetroStationSignTexture,
  createMetroTrainTexture,
} from './textures';

export interface MetroBuildResult {
  group: THREE.Group;
  interactables: THREE.Object3D[];
  setNightFactor: (nightFactor: number) => void;
  dispose: () => void;
}

export function buildMetro(
  mats: SceneMaterials,
  maxAnisotropy: number,
  isSoftwareGl: boolean
): MetroBuildResult {
  const group = new THREE.Group();
  group.name = 'CatLinhMetroStation';

  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];
  const textures: THREE.Texture[] = [];
  const interactables: THREE.Object3D[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    materials.push(m);
    return m;
  };
  const trackTex = <T extends THREE.Texture>(t: T): T => {
    textures.push(t);
    return t;
  };

  // =========================================================================
  // METRO TEXTURES & ARCHITECTURAL MATERIALS
  // =========================================================================
  const entranceSignTex = trackTex(createMetroEntranceSignTexture(maxAnisotropy));
  const headhouseStoneTex = trackTex(createHeadhouseStoneTexture(maxAnisotropy));
  const trainLiveryTex = trackTex(createMetroTrainTexture(maxAnisotropy));

  const signTicketHallTex = trackTex(
    createMetroStationSignTexture(maxAnisotropy, 'SẢNH VÉ · TICKET HALL', 'MUA VÉ & CỬA SOÁT VÉ')
  );
  const signGatesTex = trackTex(
    createMetroStationSignTexture(maxAnisotropy, 'CỬA SOÁT VÉ · TICKET GATES', 'XUỐNG KE GA · TO PLATFORM ↓')
  );
  const signToPlatformTex = trackTex(
    createMetroStationSignTexture(maxAnisotropy, 'XUỐNG KE GA ↓', 'TO PLATFORM · TUYẾN SỐ 1')
  );
  const signPlatformTex = trackTex(
    createMetroStationSignTexture(maxAnisotropy, 'KE GA · PLATFORM', 'GA VINCOM OCEAN CITY')
  );

  const headhouseStoneMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: headhouseStoneTex,
      roughness: 0.72,
      metalness: 0.05,
    })
  );

  const darkCanopyMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#1e293b',
      roughness: 0.36,
      metalness: 0.72,
    })
  );

  const canopyTealMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#0f3d2e',
      roughness: 0.42,
      metalness: 0.55,
    })
  );

  const entranceSignMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: entranceSignTex,
      emissiveMap: entranceSignTex,
      emissive: new THREE.Color('#ffffff'),
      emissiveIntensity: 0.25,
      roughness: 0.28,
      metalness: 0.08,
    })
  );

  const brushedSteelMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#cbd5e1',
      roughness: 0.28,
      metalness: 0.85,
    })
  );

  const concreteWallMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#d6d3cd',
      roughness: 0.82,
      metalness: 0.05,
    })
  );

  const darkTileWallMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#475569',
      roughness: 0.65,
      metalness: 0.18,
    })
  );

  const terrazzoFloorMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#e2ded5',
      roughness: 0.34,
      metalness: 0.08,
    })
  );

  const platformGraniteMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#cbd5e1',
      roughness: 0.42,
      metalness: 0.08,
    })
  );

  const stairStepMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#94a3b8',
      roughness: 0.68,
      metalness: 0.1,
    })
  );

  const tactileYellowMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#facc15',
      roughness: 0.55,
      metalness: 0.05,
    })
  );

  const ceilingLedMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#f8fafc',
      emissive: new THREE.Color('#fffbeb'),
      emissiveIntensity: 1.35,
      roughness: 0.2,
    })
  );

  const soffitLedMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#fef3c7',
      emissive: new THREE.Color('#fde68a'),
      emissiveIntensity: 0.9,
      roughness: 0.2,
    })
  );

  const glassBalustradeMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: '#bae6fd',
      transparent: true,
      opacity: 0.46,
      roughness: 0.08,
      metalness: 0.1,
      depthWrite: false,
    })
  );

  const gateFlapMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#ef4444',
      transparent: true,
      opacity: 0.72,
      roughness: 0.2,
    })
  );

  const tvmScreenMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#0284c7',
      emissive: new THREE.Color('#38bdf8'),
      emissiveIntensity: 0.85,
      roughness: 0.2,
    })
  );

  const emeraldAccentMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#145a3b',
      roughness: 0.4,
      metalness: 0.25,
    })
  );

  const ballastMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#3f3f46',
      roughness: 0.95,
      metalness: 0.02,
    })
  );

  const sleeperMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#52525b',
      roughness: 0.88,
      metalness: 0.08,
    })
  );

  const railSteelMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#cbd5e1',
      roughness: 0.25,
      metalness: 0.9,
    })
  );

  const trainSideMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: trainLiveryTex,
      roughness: 0.3,
      metalness: 0.45,
    })
  );

  const trainRoofMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#e2e8f0',
      roughness: 0.45,
      metalness: 0.35,
    })
  );

  const trainCabGreenMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#15803d',
      roughness: 0.32,
      metalness: 0.35,
    })
  );

  const trainHeadlightMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#fef08a',
      emissive: new THREE.Color('#fef08a'),
      emissiveIntensity: 1.5,
    })
  );

  const makeStationSignMat = (tex: THREE.CanvasTexture) =>
    trackMat(
      new THREE.MeshStandardMaterial({
        map: tex,
        emissiveMap: tex,
        emissive: new THREE.Color('#ffffff'),
        emissiveIntensity: 0.42,
        roughness: 0.3,
      })
    );

  const signTicketHallMat = makeStationSignMat(signTicketHallTex);
  const signGatesMat = makeStationSignMat(signGatesTex);
  const signToPlatformMat = makeStationSignMat(signToPlatformTex);
  const signPlatformMat = makeStationSignMat(signPlatformTex);

  const addBox = (
    parent: THREE.Object3D,
    w: number,
    h: number,
    d: number,
    x: number,
    y: number,
    z: number,
    mat: THREE.Material,
    castShadow = false,
    receiveShadow = true
  ) => {
    const mesh = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w, h, d)), mat);
    mesh.position.set(x, y, z);
    mesh.castShadow = castShadow;
    mesh.receiveShadow = receiveShadow;
    parent.add(mesh);
    return mesh;
  };

  // =========================================================================
  // A. SURFACE METRO ENTRANCE KIOSK & OPEN STAIRWELL (Plaza Front-Left)
  //    Stairwell hole footprint: x in [-17.4, -7.2], z in [32.3, 35.5]
  // =========================================================================
  const kioskGroup = new THREE.Group();
  kioskGroup.name = 'MetroEntranceKiosk';

  // 1) Low horizontally-layered beige/grey stone headhouse block (~2.2m x 4.0m x 3.1m)
  const headhouse = addBox(kioskGroup, 2.2, 3.12, 4.0, -18.5, 1.70, 33.9, headhouseStoneMat, true, true);
  headhouse.userData = {
    landmarkId: 'metro-entrance',
    title: 'Cửa xuống Ga Metro (Lối vào Tuyến số 1)',
    subtitle: 'Kiosk đá tầng thấp với mái canopy thép xanh đậm & cầu thang hở dẫn xuống ga ngầm',
  };
  interactables.push(headhouse);

  // Subtle architectural stone coping cap on top of headhouse
  addBox(kioskGroup, 2.38, 0.14, 4.18, -18.5, 3.31, 33.9, darkCanopyMat, true, true);
  // Headhouse stone plinth base band
  addBox(kioskGroup, 2.30, 0.24, 4.10, -18.5, 0.26, 33.9, darkTileWallMat, false, true);

  // 2) Low perimeter stone parapet walls framing the open stairwell shaft (leaving +X entry at x = -7.2 open!)
  // North parapet along z = 32.10, x in [-17.4, -7.2]
  addBox(kioskGroup, 10.2, 0.95, 0.40, -12.3, 0.615, 32.10, headhouseStoneMat, true, true);
  addBox(kioskGroup, 10.26, 0.08, 0.46, -12.3, 1.11, 32.10, brushedSteelMat, false, true);
  // South parapet along z = 35.70, x in [-17.4, -7.2]
  addBox(kioskGroup, 10.2, 0.95, 0.40, -12.3, 0.615, 35.70, headhouseStoneMat, true, true);
  addBox(kioskGroup, 10.26, 0.08, 0.46, -12.3, 1.11, 35.70, brushedSteelMat, false, true);

  // Side support piers at front (+X) supporting the overhanging canopy
  addBox(kioskGroup, 0.44, 3.12, 0.44, -8.35, 1.70, 31.30, headhouseStoneMat, true, true);
  addBox(kioskGroup, 0.44, 3.12, 0.44, -8.35, 1.70, 36.50, headhouseStoneMat, true, true);

  // 3) Slim flat overhanging canopy (~6.4m wide along Z x 3.1m deep along X)
  const canopy = addBox(kioskGroup, 3.10, 0.26, 6.40, -8.45, 3.36, 33.9, canopyTealMat, true, true);
  canopy.userData = {
    landmarkId: 'metro-entrance',
    title: 'Cửa xuống Ga Metro (Lối vào Tuyến số 1)',
    subtitle: 'Biển METRO CỬA XUỐNG · ENTRANCE hai mặt dẫn thẳng xuống sảnh vé và ke ga ngầm',
  };
  interactables.push(canopy);

  // Metallic canopy roof fascia trim
  addBox(kioskGroup, 3.22, 0.08, 6.52, -8.45, 3.51, 33.9, darkCanopyMat, true, false);

  // Under-canopy recessed LED soffit strips
  for (const lz of [31.9, 33.9, 35.9]) {
    addBox(kioskGroup, 2.2, 0.04, 0.24, -8.45, 3.21, lz, soffitLedMat, false, false);
  }
  const canopyLight = new THREE.PointLight('#fef3c7', 1.6, 11, 1.5);
  canopyLight.position.set(-8.4, 3.05, 33.9);
  kioskGroup.add(canopyLight);

  // 4) Double-sided signature dark-green Metro signboard (6.4m x 1.36m) on BOTH +X and -X faces
  addBox(kioskGroup, 0.10, 1.36, 6.40, -6.92, 3.22, 33.9, canopyTealMat, true, false);
  addBox(kioskGroup, 0.10, 1.36, 6.40, -9.98, 3.22, 33.9, canopyTealMat, true, false);

  const frontSignPlane = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(6.4, 1.36)),
    entranceSignMat
  );
  frontSignPlane.position.set(-6.86, 3.22, 33.9);
  frontSignPlane.rotation.y = Math.PI / 2;
  frontSignPlane.userData = canopy.userData;
  kioskGroup.add(frontSignPlane);
  interactables.push(frontSignPlane);

  const backSignPlane = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(6.4, 1.36)),
    entranceSignMat
  );
  backSignPlane.position.set(-10.04, 3.22, 33.9);
  backSignPlane.rotation.y = -Math.PI / 2;
  backSignPlane.userData = canopy.userData;
  kioskGroup.add(backSignPlane);
  interactables.push(backSignPlane);

  // Approach tactile path on plaza guiding pedestrians into the Metro entrance
  addBox(kioskGroup, 2.2, 0.02, 0.42, -6.1, 0.15, 33.9, tactileYellowMat, false, true);

  // =========================================================================
  // B1. OPEN STAIRWELL SHAFT & CONTINUOUS DESCENT TO UNDERGROUND VESTIBULE
  //     Surface (+0.14m) -> Mid Landing (-2.80m) -> Vestibule (-5.80m)
  // =========================================================================
  // North parapet retaining girder above station ceiling (y = -1.6..+0.14) across entire shaft & headhouse
  addBox(kioskGroup, 15.7, 1.74, 0.40, -14.85, -0.73, 32.10, concreteWallMat, false, true);
  // Structural pier at headhouse corner x = -17.4, leaving vestibule portal x in [-22.3, -17.6] open into Ticket Hall
  addBox(kioskGroup, 0.44, 4.3, 0.44, -17.4, -3.7, 32.10, concreteWallMat, false, true);
  // South vestibule/shaft wall along z = 35.70 spanning x in [-22.7, -7.0], y = -12.6..+0.14
  addBox(kioskGroup, 15.7, 12.74, 0.40, -14.85, -6.23, 35.70, concreteWallMat, false, true);
  // West & East shaft closure walls under surface threshold
  addBox(kioskGroup, 0.40, 12.74, 4.00, -22.5, -6.23, 33.9, concreteWallMat, false, true);
  addBox(kioskGroup, 0.40, 12.74, 3.80, -7.0, -6.23, 33.9, concreteWallMat, false, true);

  // Helper to construct realistic concrete/granite staircase flights with yellow nosing & steel handrails
  const buildStairFlight = (
    parent: THREE.Object3D,
    startPos: THREE.Vector3,
    endPos: THREE.Vector3,
    width: number,
    numSteps: number,
    axis: 'x' | 'z'
  ) => {
    const dx = (endPos.x - startPos.x) / numSteps;
    const dy = (endPos.y - startPos.y) / numSteps;
    const dz = (endPos.z - startPos.z) / numSteps;

    const treadRun = Math.abs(axis === 'x' ? dx : dz);
    const riserH = Math.abs(dy);

    for (let i = 0; i < numSteps; i++) {
      const sx = startPos.x + dx * (i + 0.5);
      const sy = startPos.y + dy * (i + 0.5);
      const sz = startPos.z + dz * (i + 0.5);

      const stepW = axis === 'x' ? treadRun + 0.06 : width;
      const stepD = axis === 'z' ? treadRun + 0.06 : width;
      addBox(parent, stepW, riserH + 0.24, stepD, sx, sy - 0.12, sz, stairStepMat, false, true);

      // Subtle yellow safety nosing on step front edge
      const nosingOffsetX = axis === 'x' ? Math.sign(dx) * (treadRun * 0.42) : 0;
      const nosingOffsetZ = axis === 'z' ? Math.sign(dz) * (treadRun * 0.42) : 0;
      addBox(
        parent,
        axis === 'x' ? 0.05 : width - 0.1,
        0.025,
        axis === 'z' ? 0.05 : width - 0.1,
        sx + nosingOffsetX,
        sy + riserH * 0.5 + 0.01,
        sz + nosingOffsetZ,
        tactileYellowMat,
        false,
        false
      );
    }

    // Sloped stainless steel handrails (Left, Center divider, Right)
    const spanLen = startPos.distanceTo(endPos);
    const dirVec = new THREE.Vector3().subVectors(endPos, startPos).normalize();
    const railOffsets = [-width * 0.46, 0, width * 0.46];
    const railGeo = trackGeo(new THREE.CylinderGeometry(0.032, 0.032, spanLen, 8));
    railGeo.rotateX(Math.PI / 2);

    const mid = new THREE.Vector3().addVectors(startPos, endPos).multiplyScalar(0.5);
    const lookTarget = new THREE.Vector3().copy(mid).add(dirVec);

    for (const off of railOffsets) {
      const rail = new THREE.Mesh(railGeo, brushedSteelMat);
      rail.position.set(
        mid.x + (axis === 'z' ? off : 0),
        mid.y + 0.92,
        mid.z + (axis === 'x' ? off : 0)
      );
      rail.lookAt(
        lookTarget.x + (axis === 'z' ? off : 0),
        lookTarget.y + 0.92,
        lookTarget.z + (axis === 'x' ? off : 0)
      );
      parent.add(rail);

      // Vertical rail stanchions
      for (const t of [0.1, 0.5, 0.9]) {
        const px = THREE.MathUtils.lerp(startPos.x, endPos.x, t) + (axis === 'z' ? off : 0);
        const py = THREE.MathUtils.lerp(startPos.y, endPos.y, t) + 0.46;
        const pz = THREE.MathUtils.lerp(startPos.z, endPos.z, t) + (axis === 'x' ? off : 0);
        addBox(parent, 0.04, 0.92, 0.04, px, py, pz, brushedSteelMat, false, false);
      }
    }
  };

  // Upper entrance flight: x = -7.4 (y = +0.14) -> x = -12.4 (y = -2.80)
  buildStairFlight(
    kioskGroup,
    new THREE.Vector3(-7.4, 0.14, 33.9),
    new THREE.Vector3(-12.4, -2.80, 33.9),
    3.0,
    15,
    'x'
  );

  // Mid landing slab: x in [-14.6, -12.4], y = -2.80
  addBox(kioskGroup, 2.2, 0.36, 3.2, -13.5, -2.98, 33.9, terrazzoFloorMat, false, true);

  // Lower entrance flight: x = -14.6 (y = -2.80) -> x = -19.8 (y = -5.80)
  buildStairFlight(
    kioskGroup,
    new THREE.Vector3(-14.6, -2.80, 33.9),
    new THREE.Vector3(-19.8, -5.80, 33.9),
    3.0,
    15,
    'x'
  );

  // Entry vestibule slab at y = -5.80 extending seamlessly into Ticket Hall
  addBox(kioskGroup, 15.5, 0.36, 3.8, -14.75, -5.98, 33.8, terrazzoFloorMat, false, true);
  addBox(kioskGroup, 2.8, 0.02, 0.45, -21.0, -5.79, 33.9, tactileYellowMat, false, true);
  addBox(kioskGroup, 0.45, 0.02, 4.4, -21.0, -5.79, 31.7, tactileYellowMat, false, true);

  group.add(kioskGroup);

  // =========================================================================
  // B2. UNDERGROUND METRO STATION BOX (80m x 30m x 11m)
  //     x in [-40, +40], z in [+4, +34], y in [-12.6, -1.6]
  // =========================================================================
  const stationGroup = new THREE.Group();
  stationGroup.name = 'UndergroundMetroStation';

  // Roof slab (y = -1.6 to -1.2) cleanly notched around the stairwell shaft (x in [-19.8, -7.0], z in [32.1, 34.4])
  const roofShape = new THREE.Shape();
  roofShape.moveTo(-40.4, 3.6);
  roofShape.lineTo(40.4, 3.6);
  roofShape.lineTo(40.4, 34.4);
  roofShape.lineTo(-7.0, 34.4);
  roofShape.lineTo(-7.0, 32.1);
  roofShape.lineTo(-19.8, 32.1);
  roofShape.lineTo(-19.8, 34.4);
  roofShape.lineTo(-40.4, 34.4);
  roofShape.closePath();

  const roofGeo = trackGeo(
    new THREE.ExtrudeGeometry(roofShape, { depth: 0.4, bevelEnabled: false })
  );
  roofGeo.rotateX(Math.PI / 2);
  roofGeo.translate(0, -1.2, 0);
  const stationRoof = new THREE.Mesh(roofGeo, concreteWallMat);
  stationRoof.receiveShadow = true;
  stationGroup.add(stationRoof);

  // Perimeter structural cavern walls (y = -12.6 to -1.6, H = 11.0m)
  // North tunnel wall (behind tracks at z = 3.8)
  addBox(stationGroup, 80.8, 11.0, 0.4, 0, -7.1, 3.8, darkTileWallMat, false, true);
  // West & East end walls with dark train tunnel portals along Track 1 (z = 9.6) & Track 2 (z = 6.2)
  for (const endX of [-40.2, 40.2]) {
    addBox(stationGroup, 0.4, 11.0, 21.6, endX, -7.1, 23.2, concreteWallMat, false, true);
    addBox(stationGroup, 0.4, 5.4, 8.8, endX, -4.3, 8.2, darkTileWallMat, false, true);
    // Dark tunnel bore void hint beyond end walls
    addBox(stationGroup, 0.25, 5.2, 3.4, endX - Math.sign(endX) * 0.1, -9.8, 9.6, darkCanopyMat, false, false);
    addBox(stationGroup, 0.25, 5.2, 3.4, endX - Math.sign(endX) * 0.1, -9.8, 6.2, darkCanopyMat, false, false);
  }

  // South concourse wall (z = 34.2) leaving stairwell alcove [-22.5, -7.0] open to its z = 35.7 enclosure
  addBox(stationGroup, 17.7, 11.0, 0.4, -31.35, -7.1, 34.2, concreteWallMat, false, true);
  addBox(stationGroup, 47.2, 11.0, 0.4, 16.6, -7.1, 34.2, concreteWallMat, false, true);

  // =========================================================================
  // B3. CONCOURSE / TICKET HALL LEVEL (y = -5.8m, z in [+20.0, +34.0])
  // =========================================================================
  // Concourse terrazzo floor slab (80m x 14m, y = -6.15 to -5.80)
  const concourseFloor = addBox(stationGroup, 80.0, 0.35, 14.0, 0, -5.975, 27.0, terrazzoFloorMat, false, true);
  concourseFloor.userData = {
    landmarkId: 'metro-station',
    title: 'Ga Metro Ngầm Ocean City (Kiểu Cát Linh)',
    subtitle: 'Quy mô 80m × 30m × 11m gồm Tầng Sảnh vé (máy bán vé, 10 cửa soát vé) và Ke ga tàu 4 toa',
  };
  interactables.push(concourseFloor);

  // Yellow tactile guide path across Ticket Hall
  addBox(stationGroup, 36.0, 0.02, 0.42, -3.0, -5.79, 29.8, tactileYellowMat, false, true);
  addBox(stationGroup, 0.42, 0.02, 6.8, -1.0, -5.79, 26.4, tactileYellowMat, false, true);
  addBox(stationGroup, 0.42, 0.02, 3.2, -12.0, -5.79, 21.6, tactileYellowMat, false, true);
  addBox(stationGroup, 0.42, 0.02, 3.2, 12.0, -5.79, 21.6, tactileYellowMat, false, true);

  // 1) 6 Ticket Vending Machines (Máy bán vé tự động) along south concourse wall
  for (let i = 0; i < 6; i++) {
    const mx = -12.5 + i * 2.1;
    addBox(stationGroup, 1.15, 2.05, 0.72, mx, -4.775, 33.4, brushedSteelMat, false, true);
    addBox(stationGroup, 1.17, 0.28, 0.74, mx, -3.65, 33.4, emeraldAccentMat, false, false);
    addBox(stationGroup, 0.78, 0.56, 0.04, mx, -4.45, 33.03, tvmScreenMat, false, false);
  }

  // 2) Customer Service / Ticket Booth (Quầy vé & thông tin)
  addBox(stationGroup, 5.4, 1.05, 2.2, 7.5, -5.275, 31.8, darkTileWallMat, false, true);
  addBox(stationGroup, 5.6, 0.12, 2.4, 7.5, -4.70, 31.8, brushedSteelMat, false, true);
  addBox(stationGroup, 5.2, 1.15, 1.9, 7.5, -4.05, 31.8, glassBalustradeMat, false, false);
  addBox(stationGroup, 5.4, 0.42, 2.2, 7.5, -3.28, 31.8, emeraldAccentMat, false, false);

  // 3) Small Convenience Kiosk (Cửa hàng tiện lợi)
  addBox(stationGroup, 6.2, 2.75, 3.2, 21.5, -4.425, 32.2, headhouseStoneMat, false, true);
  addBox(stationGroup, 5.4, 2.0, 0.08, 21.5, -4.75, 30.6, glassBalustradeMat, false, false);
  addBox(stationGroup, 6.2, 0.48, 0.16, 21.5, -3.25, 30.55, emeraldAccentMat, false, false);

  // 4) Horizontal Row of 10 Flap-Barrier Ticket Gates (Cửa soát vé) at z = +23.2
  for (let g = 0; g <= 10; g++) {
    const gx = -9.5 + g * 1.9;
    addBox(stationGroup, 0.22, 0.98, 1.45, gx, -5.31, 23.2, brushedSteelMat, false, true);
    addBox(stationGroup, 0.24, 0.08, 1.48, gx, -4.80, 23.2, emeraldAccentMat, false, false);
    if (g < 10 && g !== 4 && g !== 5) {
      // Closed flap gate leaves on outer aisles; central lanes 4 & 5 remain open for pedestrian passage
      addBox(stationGroup, 0.65, 0.72, 0.05, gx + 0.56, -5.25, 23.2, gateFlapMat, false, false);
      addBox(stationGroup, 0.65, 0.72, 0.05, gx + 1.34, -5.25, 23.2, gateFlapMat, false, false);
    }
  }

  // Stainless security barriers separating unpaid vs paid zones on both ends of gate row
  for (const [rx, rw] of [
    [-24.8, 30.2],
    [24.8, 30.2],
  ] as [number, number][]) {
    addBox(stationGroup, rw, 0.06, 0.08, rx, -4.78, 23.2, brushedSteelMat, false, false);
    addBox(stationGroup, rw, 0.85, 0.04, rx, -5.32, 23.2, glassBalustradeMat, false, false);
  }

  // 5) Mezzanine Glass Balustrade overlooking the Platform & Track cavern (z = +20.08)
  // Leaving openings at x in [-13.8, -10.2] and [+10.2, +13.8] for the two wide platform stairs
  for (const [bx, bw] of [
    [-26.8, 26.0],
    [0.0, 20.4],
    [26.8, 26.0],
  ] as [number, number][]) {
    addBox(stationGroup, bw, 1.05, 0.06, bx, -5.26, 20.1, glassBalustradeMat, false, false);
    addBox(stationGroup, bw, 0.06, 0.1, bx, -4.72, 20.1, brushedSteelMat, false, false);
  }

  // 6) Suspended Deep-Blue Bilingual Wayfinding Signs in Ticket Hall
  const addDoubleSidedSign = (
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    mat: THREE.Material,
    rotY = 0
  ) => {
    const sg = new THREE.Group();
    sg.position.set(x, y, z);
    sg.rotation.y = rotY;
    addBox(sg, w, h, 0.08, 0, 0, 0, darkCanopyMat, false, false);
    const pFront = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(w, h)), mat);
    pFront.position.z = 0.045;
    sg.add(pFront);
    const pBack = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(w, h)), mat);
    pBack.position.z = -0.045;
    pBack.rotation.y = Math.PI;
    sg.add(pBack);
    // Hanger rods to -1.6m ceiling
    const rodLen = Math.max(0.4, -1.6 - (y + h * 0.5));
    addBox(sg, 0.05, rodLen, 0.05, -w * 0.4, h * 0.5 + rodLen * 0.5, 0, brushedSteelMat, false, false);
    addBox(sg, 0.05, rodLen, 0.05, w * 0.4, h * 0.5 + rodLen * 0.5, 0, brushedSteelMat, false, false);
    stationGroup.add(sg);
  };

  addDoubleSidedSign(-14.0, -2.85, 29.0, 5.2, 1.15, signTicketHallMat, 0);
  addDoubleSidedSign(0.0, -2.85, 24.4, 5.8, 1.25, signGatesMat, 0);
  addDoubleSidedSign(-12.0, -2.85, 20.4, 4.6, 1.05, signToPlatformMat, 0);
  addDoubleSidedSign(12.0, -2.85, 20.4, 4.6, 1.05, signToPlatformMat, 0);

  // =========================================================================
  // B4. CONCOURSE-TO-PLATFORM STAIRCASES & PLATFORM LEVEL (y = -11.4m)
  // =========================================================================
  for (const sx of [-12.0, 12.0]) {
    buildStairFlight(
      stationGroup,
      new THREE.Vector3(sx, -5.80, 20.0),
      new THREE.Vector3(sx, -11.40, 14.0),
      3.4,
      20,
      'z'
    );
  }

  // Granite Platform deck (x in [-39.8, +39.8], z in [+11.5, +20.0], top at y = -11.4m)
  const platformDeck = addBox(
    stationGroup,
    79.6,
    1.2,
    8.5,
    0,
    -12.0,
    15.75,
    platformGraniteMat,
    false,
    true
  );
  platformDeck.userData = concourseFloor.userData;
  interactables.push(platformDeck);

  // Continuous yellow tactile warning edge strip along platform track edge (z = +11.82)
  addBox(stationGroup, 79.2, 0.02, 0.36, 0, -11.39, 11.82, tactileYellowMat, false, true);

  // Half-height Platform Screen Doors (Cửa chắn ke ga) along z = 11.62
  addBox(stationGroup, 62.0, 0.14, 0.18, 0, -9.85, 11.62, emeraldAccentMat, false, false);
  for (let p = -30; p <= 30; p += 3.0) {
    addBox(stationGroup, 0.16, 1.55, 0.16, p, -10.625, 11.62, brushedSteelMat, false, true);
    if (p < 30) {
      addBox(stationGroup, 2.84, 1.42, 0.05, p + 1.5, -10.68, 11.62, glassBalustradeMat, false, false);
    }
  }

  // Structural architectural tiled columns spanning Platform (-11.4m) to Ceiling (-1.6m)
  for (const cx of [-28, -18, -6, 6, 18, 28]) {
    addBox(stationGroup, 1.05, 9.8, 1.05, cx, -6.5, 16.5, darkTileWallMat, false, true);
    addBox(stationGroup, 1.15, 0.35, 1.15, cx, -11.22, 16.5, brushedSteelMat, false, true);
    addBox(stationGroup, 1.12, 0.25, 1.12, cx, -5.8, 16.5, emeraldAccentMat, false, false);
  }

  // Waiting benches on platform
  for (const bx of [-22, -1, 22]) {
    addBox(stationGroup, 3.2, 0.12, 0.65, bx, -10.92, 16.5, brushedSteelMat, false, true);
    addBox(stationGroup, 0.16, 0.45, 0.5, bx - 1.2, -11.17, 16.5, darkCanopyMat, false, true);
    addBox(stationGroup, 0.16, 0.45, 0.5, bx + 1.2, -11.17, 16.5, darkCanopyMat, false, true);
  }

  // Suspended "KE GA · PLATFORM" signs above platform
  for (const sx of [-18.0, 0.0, 18.0]) {
    addDoubleSidedSign(sx, -8.35, 13.4, 4.8, 1.05, signPlatformMat, 0);
  }

  // =========================================================================
  // B5. TWIN BALLASTED RAILWAY TRACKS & 4-CAR CAT LINH METRO TRAIN
  //     Trackbed floor at y = -12.6m, z in [+4.0, +11.5]
  // =========================================================================
  addBox(stationGroup, 80.0, 0.2, 7.5, 0, -12.7, 7.75, ballastMat, false, true);

  // Two parallel tracks: Track 1 (near platform) z = 9.6, Track 2 z = 6.2
  const trackCentersZ = [9.6, 6.2];
  const sleeperCountPerTrack = 110;
  const sleeperGeo = trackGeo(new THREE.BoxGeometry(0.24, 0.14, 2.2));
  const sleeperInst = new THREE.InstancedMesh(
    sleeperGeo,
    sleeperMat,
    sleeperCountPerTrack * trackCentersZ.length
  );
  const dummy = new THREE.Object3D();
  let sIdx = 0;
  for (const tz of trackCentersZ) {
    for (let i = 0; i < sleeperCountPerTrack; i++) {
      const tx = -39.0 + (i / (sleeperCountPerTrack - 1)) * 78.0;
      dummy.position.set(tx, -12.53, tz);
      dummy.rotation.set(0, 0, 0);
      dummy.updateMatrix();
      sleeperInst.setMatrixAt(sIdx++, dummy.matrix);
    }
    // Two continuous steel rails per track (gauge 1.435m)
    addBox(stationGroup, 79.6, 0.14, 0.09, 0, -12.40, tz - 0.72, railSteelMat, false, false);
    addBox(stationGroup, 79.6, 0.14, 0.09, 0, -12.40, tz + 0.72, railSteelMat, false, false);
  }
  sleeperInst.instanceMatrix.needsUpdate = true;
  sleeperInst.computeBoundingSphere();
  stationGroup.add(sleeperInst);

  // 4-Car Cat Linh Green-and-Silver Metro Train parked cleanly on Track 1 (z = 9.6)
  const trainGroup = new THREE.Group();
  trainGroup.position.set(0, -12.33, 9.6);
  const carCentersX = [-20.4, -6.8, 6.8, 20.4];
  const carLen = 13.0;
  const carH = 3.35;
  const carW = 2.68;

  carCentersX.forEach((cx, idx) => {
    const carMats = [
      darkCanopyMat, // +X end
      darkCanopyMat, // -X end
      trainRoofMat,  // top
      darkCanopyMat, // bottom
      trainSideMat,  // +Z (platform side)
      trainSideMat,  // -Z (far side)
    ];
    const carBody = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(carLen, carH, carW)),
      carMats
    );
    carBody.position.set(cx, carH * 0.5 + 0.25, 0);
    carBody.userData = {
      landmarkId: 'metro-station',
      title: 'Đoàn tàu Metro 4 toa (Cát Linh Style)',
      subtitle: 'Dừng đón trả khách tại Đường ray 1 · Ga ngầm Vincom Ocean City',
    };
    trainGroup.add(carBody);
    interactables.push(carBody);

    // Bogies / wheels under each car
    addBox(trainGroup, 2.2, 0.35, 1.9, cx - 4.0, 0.18, 0, darkCanopyMat, false, false);
    addBox(trainGroup, 2.2, 0.35, 1.9, cx + 4.0, 0.18, 0, darkCanopyMat, false, false);

    // Roof HVAC pods
    addBox(trainGroup, 3.0, 0.28, 1.6, cx - 2.6, carH + 0.38, 0, brushedSteelMat, false, false);
    addBox(trainGroup, 3.0, 0.28, 1.6, cx + 2.6, carH + 0.38, 0, brushedSteelMat, false, false);

    // Flexible rubber gangway bellows between adjacent cars
    if (idx < carCentersX.length - 1) {
      addBox(trainGroup, 0.72, 2.75, 2.15, cx + carLen * 0.5 + 0.3, 1.85, 0, darkCanopyMat, false, false);
    }
  });

  // Aerodynamic sloped front & rear driver cabs
  for (const cabDir of [-1, 1]) {
    const cabX = cabDir * 27.35;
    addBox(trainGroup, 1.15, 2.4, carW * 0.96, cabX, 1.45, 0, trainCabGreenMat, false, false);
    addBox(trainGroup, 0.9, 1.25, carW * 0.84, cabX + cabDir * 0.18, 2.55, 0, darkCanopyMat, false, false);
    addBox(trainGroup, 0.12, 0.22, 0.36, cabX + cabDir * 0.58, 0.95, -0.82, trainHeadlightMat, false, false);
    addBox(trainGroup, 0.12, 0.22, 0.36, cabX + cabDir * 0.58, 0.95, 0.82, trainHeadlightMat, false, false);
  }
  stationGroup.add(trainGroup);

  // =========================================================================
  // B6. BRIGHT UNDERGROUND LINEAR CEILING LEDS & INTERIOR POINT LIGHTS
  // =========================================================================
  for (const lz of [29.5, 24.5, 15.6, 9.6]) {
    addBox(stationGroup, 74.0, 0.12, 0.42, 0, -1.68, lz, ceilingLedMat, false, false);
  }
  // Under-concourse soffit linear LEDs lighting the rear platform edge
  addBox(stationGroup, 74.0, 0.1, 0.35, 0, -6.22, 18.2, ceilingLedMat, false, false);

  const interiorLights: THREE.PointLight[] = [];
  const lightSpecs: [number, number, number, number, number][] = [
    [-19.5, -2.8, 32.0, 2.6, 26], // Stairwell & Entry Vestibule
    [-10.0, -2.5, 27.5, 2.4, 34], // West Ticket Hall
    [10.0, -2.5, 27.5, 2.4, 34],  // East Ticket Hall
    [-14.0, -4.5, 13.0, 2.8, 42], // West Platform & Train
    [14.0, -4.5, 13.0, 2.8, 42],  // East Platform & Train
  ];
  const activeCount = isSoftwareGl ? 3 : lightSpecs.length;
  for (let i = 0; i < activeCount; i++) {
    const [lx, ly, lz, intensity, distance] = lightSpecs[i];
    const pl = new THREE.PointLight('#fffbeb', intensity, distance, 1.25);
    pl.position.set(lx, ly, lz);
    stationGroup.add(pl);
    interiorLights.push(pl);
  }

  group.add(stationGroup);

  return {
    group,
    interactables,
    setNightFactor(nightFactor: number) {
      entranceSignMat.emissiveIntensity = 0.25 + nightFactor * 0.75;
      soffitLedMat.emissiveIntensity = 0.85 + nightFactor * 0.85;
      canopyLight.intensity = 1.4 + nightFactor * 1.4;
      ceilingLedMat.emissiveIntensity = 1.35 + nightFactor * 0.3;
    },
    dispose() {
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      textures.forEach((t) => t.dispose());
    },
  };
}
