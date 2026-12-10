import * as THREE from 'three';
import { SceneMaterials } from './materials';
import { createShophouseFacadeTexture } from './textures';

interface MovingVehicle {
  mesh: THREE.Group;
  route: 'toquyen' | 'kinhdo' | 'kinhdo1' | 'sanhoL' | 'sanhoR';
  progress: number;
  speed: number;
  laneOffset: number;
  dir: 1 | -1;
}

export interface DistrictBuildResult {
  group: THREE.Group;
  interactables: THREE.Object3D[];
  updateTraffic: (delta: number) => void;
  setTrafficVisible: (visible: boolean) => void;
  dispose: () => void;
}

export function buildOceanCityDistrict(
  mats: SceneMaterials,
  maxAnisotropy: number
): DistrictBuildResult {
  const group = new THREE.Group();
  group.name = 'OceanCityDistrict';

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

  // =========================================================================
  // 1. EXTENSIVE GROUND PLANE (with open Metro stairwell cutout)
  // =========================================================================
  const groundShape = new THREE.Shape();
  groundShape.moveTo(-450, -450);
  groundShape.lineTo(450, -450);
  groundShape.lineTo(450, 450);
  groundShape.lineTo(-450, 450);
  groundShape.closePath();

  const metroGroundHole = new THREE.Path();
  metroGroundHole.moveTo(-17.4, 32.3);
  metroGroundHole.lineTo(-17.4, 35.5);
  metroGroundHole.lineTo(-7.2, 35.5);
  metroGroundHole.lineTo(-7.2, 32.3);
  metroGroundHole.closePath();
  groundShape.holes.push(metroGroundHole);

  const groundGeo = trackGeo(
    new THREE.ExtrudeGeometry(groundShape, { depth: 0.04, bevelEnabled: false })
  );
  groundGeo.rotateX(Math.PI / 2);
  const ground = new THREE.Mesh(groundGeo, mats.groundEarth);
  ground.position.y = -0.02;
  ground.receiveShadow = true;
  group.add(ground);

  // =========================================================================
  // 2. SATELLITE-ALIGNED ROAD NETWORK (Matching red-outlined plan)
  // Map frame rotated -135 deg (-3*PI/4) relative to mall local frame:
  //   - Top: Đ. Tô Quyền (dual boulevard, tilted ~8.3 deg)
  //   - Left: Đ. Kinh Đô (vertical)
  //   - Bottom: Kinh Đô 1 (horizontal)
  //   - Right: ĐL San Hô (dual vertical boulevard + central green park island)
  // =========================================================================
  const mapGroup = new THREE.Group();
  mapGroup.rotation.y = (-Math.PI * 3) / 4;
  group.add(mapGroup);

  const plainAsphaltMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#3f4650',
      roughness: 0.88,
      metalness: 0.04,
    })
  );

  const addRoadSegment = (
    x: number,
    z: number,
    width: number,
    length: number,
    rotY: number,
    yLevel = 0.03,
    hasMedian = false,
    medianWidth = 1.8
  ) => {
    const roadGeo = trackGeo(new THREE.PlaneGeometry(width, length));
    roadGeo.rotateX(-Math.PI / 2);
    const road = new THREE.Mesh(roadGeo, mats.roadAsphalt);
    road.position.set(x, yLevel, z);
    road.rotation.y = rotY;
    road.receiveShadow = true;
    mapGroup.add(road);

    if (hasMedian) {
      const medGeo = trackGeo(new THREE.BoxGeometry(medianWidth, 0.14, length));
      const med = new THREE.Mesh(medGeo, mats.lawnGreen);
      med.position.set(x, yLevel + 0.04, z);
      med.rotation.y = rotY;
      med.receiveShadow = true;
      mapGroup.add(med);
    }
  };

  // 1) Đ. Tô Quyền (Top dual-carriageway avenue with thin central median)
  // Passes through (-56, -59) at West corner and (+53, -43) at ĐL San Hô
  const toQuyenAngle = Math.atan2(16, 109); // ~0.1457 rad (~8.35 deg)
  const toQuyenRotY = Math.PI / 2 - toQuyenAngle;
  addRoadSegment(4, -50.2, 13.5, 280, toQuyenRotY, 0.035, true, 1.6);

  // 2) Đ. Kinh Đô (Left vertical avenue)
  addRoadSegment(-57.5, 12, 10.5, 190, 0, 0.032, false);

  // 3) Kinh Đô 1 (Bottom horizontal avenue)
  addRoadSegment(12, 57.5, 11.0, 265, Math.PI / 2, 0.034, false);

  // 4) ĐL San Hô (Right dual vertical boulevard + Central Green Park Island)
  // Left carriageway passes directly underneath the Red Wave Bridge (at mapX = +53)
  addRoadSegment(53, 18, 9.6, 175, 0, 0.033, false);
  // Right carriageway (at mapX = +82)
  addRoadSegment(82, 20, 9.6, 172, 0, 0.033, false);

  // Central Green Park Island between ĐL San Hô left & right carriageways
  // Features the exact V-pointed southern tip marked in red on the plan
  const parkIslandShape = new THREE.Shape();
  parkIslandShape.moveTo(58.8, -32.2);
  parkIslandShape.lineTo(76.2, -29.7);
  parkIslandShape.lineTo(76.2, 47.5);
  parkIslandShape.lineTo(58.8, 47.5);
  parkIslandShape.closePath();

  const parkIslandGeo = trackGeo(
    new THREE.ExtrudeGeometry(parkIslandShape, {
      depth: 0.14,
      bevelEnabled: false,
    })
  );
  parkIslandGeo.rotateX(Math.PI / 2);
  parkIslandGeo.translate(0, 0.14, 0);
  const parkIsland = new THREE.Mesh(parkIslandGeo, mats.lawnGreen);
  parkIsland.receiveShadow = true;
  mapGroup.add(parkIsland);

  // Internal VinPalace / Vinpearl Theatre service driveway connectors:
  // Top-left horizontal link from Đ. Kinh Đô (mapX = -57.5) into dropOff (-37.1, -3.9)
  addRoadSegment(-47.5, -3.9, 9.5, 22.0, Math.PI / 2, 0.042, false);
  // Bottom vertical link from dropOff (+4.0, +37.1) straight down into Kinh Đô 1 (mapZ = +57.5)
  addRoadSegment(4.2, 47.5, 9.5, 22.5, 0, 0.042, false);

  // Clean circular asphalt pads at road bends & intersections to eliminate seams
  const junctionPadGeo = trackGeo(new THREE.CircleGeometry(5.8, 24));
  junctionPadGeo.rotateX(-Math.PI / 2);
  const junctionCoords: [number, number][] = [
    [-37.1, -3.9],
    [4.0, 37.1],
    [-57.5, -3.9],
    [4.2, 57.5],
    [-57.5, 57.5],
    [53, 57.5],
    [82, 57.5],
    [-57.5, -59.2],
    [53, -43],
    [82, -38.8],
  ];
  for (const [jx, jz] of junctionCoords) {
    const pad = new THREE.Mesh(junctionPadGeo, plainAsphaltMat);
    pad.position.set(jx, 0.038, jz);
    pad.receiveShadow = true;
    mapGroup.add(pad);
  }

  // Red Art Bear Sculpture on the ĐL San Hô park landing near the Red Wave Bridge
  const bearGroup = new THREE.Group();
  bearGroup.position.set(66, 0.15, 13);
  const bearMat = trackMat(
    new THREE.MeshStandardMaterial({ color: '#dc2626', roughness: 0.35, metalness: 0.1 })
  );
  const bBody = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(1.1, 14, 12)), bearMat);
  bBody.position.y = 1.2;
  bBody.castShadow = true;
  const bHead = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.8, 14, 12)), bearMat);
  bHead.position.y = 2.6;
  bHead.castShadow = true;
  bearGroup.add(bBody, bHead);
  mapGroup.add(bearGroup);

  // =========================================================================
  // 3. SYMMETRIC L-SHAPED MEDITERRANEAN SHOPHOUSE TERRACES (Đ. KINH ĐÔ & KINH ĐÔ 1)
  // =========================================================================
  const pastelColors = ['#f5d0c5', '#bfe3dc', '#f6e8c6', '#e8d7f1', '#d2e4f6'];
  const pastelMats = pastelColors.map((hex) => {
    const tex = createShophouseFacadeTexture(maxAnisotropy, hex, '#334155');
    textures.push(tex);
    return trackMat(new THREE.MeshStandardMaterial({ map: tex, roughness: 0.78 }));
  });

  const addTerraceUnit = (
    mx: number,
    mz: number,
    width: number,
    depth: number,
    rotY: number,
    colorIndex: number
  ) => {
    const unitGeo = trackGeo(new THREE.BoxGeometry(width, 8.2, depth));
    const parapetGeo = trackGeo(new THREE.BoxGeometry(width + 0.15, 0.55, depth + 0.15));
    const acGeo = trackGeo(new THREE.BoxGeometry(0.95, 0.55, 0.75));

    const b = new THREE.Mesh(unitGeo, pastelMats[colorIndex % pastelMats.length]);
    b.position.set(mx, 4.1, mz);
    b.rotation.y = rotY;
    b.castShadow = true;
    b.receiveShadow = true;
    mapGroup.add(b);

    const cap = new THREE.Mesh(parapetGeo, mats.classicalStone);
    cap.position.set(mx, 8.45, mz);
    cap.rotation.y = rotY;
    mapGroup.add(cap);

    const ac = new THREE.Mesh(acGeo, mats.rooftopDuct);
    ac.position.set(mx, 8.95, mz);
    ac.rotation.y = rotY;
    mapGroup.add(ac);
  };

  // Wing A: 7 continuous shophouses parallel to Đ. Kinh Đô (mapX = -46.0, mapZ = +5.8..+42.9)
  const wingCount = 7;
  const wingStep = 5.3;
  for (let i = 0; i < wingCount; i++) {
    const mz = 5.8 + (i + 0.5) * wingStep;
    addTerraceUnit(-46.0, mz, wingStep, 6.2, Math.PI / 2, i);
  }

  // Wing B: 7 symmetric shophouses parallel to Kinh Đô 1 (mapZ = +46.0, mapX = -42.9..-5.8)
  for (let i = 0; i < wingCount; i++) {
    const mx = -42.9 + (i + 0.5) * wingStep;
    addTerraceUnit(mx, 46.0, wingStep, 6.2, 0, i + 2);
  }

  // Corner junction block connecting Wing A and Wing B at a crisp symmetric 90-degree L-corner
  addTerraceUnit(-46.0, 46.0, 6.2, 6.2, 0, 4);

  // =========================================================================
  // 4. SURROUNDING OCEAN CITY URBAN BLOCKS (Strictly outside the red road perimeter)
  // =========================================================================
  const frenchWallTex = createShophouseFacadeTexture(maxAnisotropy, '#f4f1ea', '#1e293b');
  textures.push(frenchWallTex);
  const frenchWallMat = trackMat(
    new THREE.MeshStandardMaterial({ map: frenchWallTex, roughness: 0.78 })
  );
  const mansardMat = trackMat(
    new THREE.MeshStandardMaterial({ color: '#1f2d3d', roughness: 0.72, metalness: 0.12 })
  );

  const villaTransforms: { x: number; z: number; rot: number; sx: number; sz: number }[] = [];

  // West of Đ. Kinh Đô (mapX < -66)
  for (let row = 0; row < 4; row++) {
    for (let col = 0; col < 10; col++) {
      const mx = -70 - row * 14.5;
      const mz = -48 + col * 12.0;
      villaTransforms.push({ x: mx, z: mz, rot: 0, sx: 6.4, sz: 7.4 });
    }
  }
  // East of ĐL San Hô (mapX > +92)
  for (let row = 0; row < 4; row++) {
    for (let col = 0; col < 10; col++) {
      const mx = 95 + row * 14.5;
      const mz = -32 + col * 11.5;
      villaTransforms.push({ x: mx, z: mz, rot: 0, sx: 6.4, sz: 7.4 });
    }
  }
  // South of Kinh Đô 1 (mapZ > +73)
  for (let row = 0; row < 4; row++) {
    for (let col = 0; col < 12; col++) {
      const mx = -52 + col * 12.2;
      const mz = 76 + row * 15.0;
      // Leave gap for ĐL San Hô south continuation (mapX 46..88)
      if (mx > 46 && mx < 88) continue;
      villaTransforms.push({ x: mx, z: mz, rot: Math.PI / 2, sx: 6.4, sz: 7.4 });
    }
  }

  const villaCount = villaTransforms.length;
  const villaBodyGeo = trackGeo(new THREE.BoxGeometry(1, 7.6, 1));
  const villaRoofGeo = trackGeo(new THREE.CylinderGeometry(0.45, 0.72, 2.2, 4));
  villaRoofGeo.rotateY(Math.PI / 4);

  const villaBodyInst = new THREE.InstancedMesh(villaBodyGeo, frenchWallMat, villaCount);
  const villaRoofInst = new THREE.InstancedMesh(villaRoofGeo, mansardMat, villaCount);
  villaBodyInst.castShadow = true;
  villaBodyInst.receiveShadow = true;
  villaRoofInst.castShadow = true;

  const dummy = new THREE.Object3D();
  villaTransforms.forEach((v, idx) => {
    dummy.position.set(v.x, 3.8, v.z);
    dummy.rotation.set(0, v.rot, 0);
    dummy.scale.set(v.sx, 1, v.sz);
    dummy.updateMatrix();
    villaBodyInst.setMatrixAt(idx, dummy.matrix);

    dummy.position.set(v.x, 8.7, v.z);
    dummy.scale.set(v.sx * 1.04, 1, v.sz * 1.04);
    dummy.updateMatrix();
    villaRoofInst.setMatrixAt(idx, dummy.matrix);
  });
  villaBodyInst.instanceMatrix.needsUpdate = true;
  villaRoofInst.instanceMatrix.needsUpdate = true;
  villaBodyInst.computeBoundingSphere();
  villaRoofInst.computeBoundingSphere();

  villaBodyInst.userData = {
    landmarkId: 'ocean-city-villas',
    title: 'Phân khu Đô thị & Shophouse Ocean City',
    subtitle: 'Quần thể nhà phố thương mại bao quanh trục Đ. Tô Quyền, Đ. Kinh Đô, Kinh Đô 1 & ĐL San Hô',
  };
  interactables.push(villaBodyInst);
  mapGroup.add(villaBodyInst, villaRoofInst);

  // =========================================================================
  // 5. TROPICAL PALMS & BOULEVARD TREES (Strictly inside parks & sidewalks)
  // =========================================================================
  const palmPositions: [number, number][] = [];
  // Palms along ĐL San Hô Central Green Park Island (mapX 61..74, mapZ -27.5..+40)
  for (let i = 0; i < 18; i++) {
    const px = 62 + (i % 3) * 5.2;
    const pz = -27.5 + Math.floor(i / 3) * 13.5;
    palmPositions.push([px, pz]);
  }
  // Palms along Front Plaza edge facing Đ. Tô Quyền
  for (let i = 0; i < 8; i++) {
    const t = i / 7;
    palmPositions.push([-16 + t * 52, -38 + t * 14]);
  }

  const pTrunkGeo = trackGeo(new THREE.CylinderGeometry(0.16, 0.28, 4.4, 7));
  const pCrownGeo = trackGeo(new THREE.ConeGeometry(2.1, 1.3, 7));
  pCrownGeo.rotateX(Math.PI);

  const palmTrunkInst = new THREE.InstancedMesh(pTrunkGeo, mats.palmTrunk, palmPositions.length);
  const palmLeafInst = new THREE.InstancedMesh(pCrownGeo, mats.palmLeaf, palmPositions.length);
  palmTrunkInst.castShadow = true;
  palmLeafInst.castShadow = true;

  palmPositions.forEach(([px, pz], idx) => {
    const s = 0.88 + ((idx * 7) % 5) * 0.07;
    dummy.position.set(px, 2.2 * s, pz);
    dummy.rotation.set(0, idx * 0.9, 0);
    dummy.scale.set(s, s, s);
    dummy.updateMatrix();
    palmTrunkInst.setMatrixAt(idx, dummy.matrix);

    dummy.position.set(px, 4.4 * s, pz);
    dummy.scale.set(s, s, s);
    dummy.updateMatrix();
    palmLeafInst.setMatrixAt(idx, dummy.matrix);
  });
  palmTrunkInst.instanceMatrix.needsUpdate = true;
  palmLeafInst.instanceMatrix.needsUpdate = true;
  palmTrunkInst.computeBoundingSphere();
  palmLeafInst.computeBoundingSphere();
  mapGroup.add(palmTrunkInst, palmLeafInst);

  // Broad-canopy trees along ĐL San Hô park & Đ. Kinh Đô / Kinh Đô 1 sidewalks
  const treePositions: [number, number][] = [];
  for (let i = 0; i < 8; i++) {
    treePositions.push([63 + (i % 2) * 8.5, -22 + Math.floor(i / 2) * 18]);
  }
  // Street trees along Đ. Kinh Đô sidewalk (mapX = -50.6)
  for (let i = 0; i < 6; i++) {
    treePositions.push([-50.6, 6.5 + i * 7.8]);
  }
  // Street trees along Kinh Đô 1 sidewalk (mapZ = +50.6)
  for (let i = 0; i < 6; i++) {
    treePositions.push([-45.0 + i * 7.8, 50.6]);
  }

  const tTrunkGeo = trackGeo(new THREE.CylinderGeometry(0.18, 0.24, 2.2, 6));
  const tLeafGeo = trackGeo(new THREE.IcosahedronGeometry(1.6, 1));
  const tTrunkInst = new THREE.InstancedMesh(tTrunkGeo, mats.palmTrunk, treePositions.length);
  const tLeafInst = new THREE.InstancedMesh(tLeafGeo, mats.treeCanopy, treePositions.length);
  tTrunkInst.castShadow = true;
  tLeafInst.castShadow = true;

  treePositions.forEach(([tx, tz], idx) => {
    const s = 0.85 + ((idx * 13) % 5) * 0.08;
    dummy.position.set(tx, 1.1 * s, tz);
    dummy.rotation.set(0, idx * 1.1, 0);
    dummy.scale.set(s, s, s);
    dummy.updateMatrix();
    tTrunkInst.setMatrixAt(idx, dummy.matrix);

    dummy.position.set(tx, 2.9 * s, tz);
    dummy.scale.set(s * 1.1, s * 0.9, s * 1.1);
    dummy.updateMatrix();
    tLeafInst.setMatrixAt(idx, dummy.matrix);
  });
  tTrunkInst.instanceMatrix.needsUpdate = true;
  tLeafInst.instanceMatrix.needsUpdate = true;
  tTrunkInst.computeBoundingSphere();
  tLeafInst.computeBoundingSphere();
  mapGroup.add(tTrunkInst, tLeafInst);

  // =========================================================================
  // 6. ANIMATED URBAN TRAFFIC ALONG THE 4 MAIN ROADS
  // =========================================================================
  const trafficGroup = new THREE.Group();
  const vehicles: MovingVehicle[] = [];

  const carBodyGeo = trackGeo(new THREE.BoxGeometry(1.1, 0.55, 2.2));
  const carCabGeo = trackGeo(new THREE.BoxGeometry(0.92, 0.42, 1.25));
  const busBodyGeo = trackGeo(new THREE.BoxGeometry(1.35, 1.35, 4.6));
  const cabGlassMat = trackMat(
    new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.2, metalness: 0.4 })
  );

  const carColors = ['#06b6d4', '#06b6d4', '#f8fafc', '#1e293b', '#06b6d4', '#e2e8f0'];
  const busColors = ['#22c55e', '#ef4444', '#f8fafc'];

  const createVehicleMesh = (isBus: boolean, colorHex: string): THREE.Group => {
    const vg = new THREE.Group();
    const vMat = trackMat(
      new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.35, metalness: 0.45 })
    );
    if (isBus) {
      const b = new THREE.Mesh(busBodyGeo, vMat);
      b.position.y = 0.72;
      b.castShadow = true;
      vg.add(b);
    } else {
      const body = new THREE.Mesh(carBodyGeo, vMat);
      body.position.y = 0.34;
      body.castShadow = true;
      const cab = new THREE.Mesh(carCabGeo, cabGlassMat);
      cab.position.set(0, 0.74, -0.05);
      vg.add(body, cab);
    }
    return vg;
  };

  const routes: MovingVehicle['route'][] = ['toquyen', 'kinhdo', 'kinhdo1', 'sanhoL', 'sanhoR'];
  for (let i = 0; i < 20; i++) {
    const isBus = i % 5 === 0;
    const color = isBus
      ? busColors[(i / 5) | 0 % busColors.length]
      : carColors[i % carColors.length];
    const vMesh = createVehicleMesh(isBus, color);
    const route = routes[i % routes.length];
    const dir: 1 | -1 = i % 2 === 0 ? 1 : -1;
    const laneOffset =
      route === 'toquyen'
        ? dir === 1
          ? 3.4
          : -3.4
        : dir === 1
          ? 2.2
          : -2.2;
    vehicles.push({
      mesh: vMesh,
      route,
      progress: (i * 0.13) % 1,
      speed: isBus ? 0.04 : 0.062 + (i % 3) * 0.01,
      laneOffset,
      dir,
    });
    trafficGroup.add(vMesh);
  }
  mapGroup.add(trafficGroup);

  const cosTQ = Math.cos(toQuyenAngle);
  const sinTQ = Math.sin(toQuyenAngle);

  const updateTraffic = (delta: number) => {
    for (const v of vehicles) {
      v.progress = (v.progress + v.dir * v.speed * delta + 1) % 1;
      const t = v.progress - 0.5;

      if (v.route === 'toquyen') {
        const along = t * 230;
        const cx = 4 + along * cosTQ - v.laneOffset * sinTQ;
        const cz = -50.2 + along * sinTQ + v.laneOffset * cosTQ;
        v.mesh.position.set(cx, 0.05, cz);
        v.mesh.rotation.y = toQuyenRotY + (v.dir === 1 ? 0 : Math.PI);
      } else if (v.route === 'kinhdo') {
        const cz = 12 + t * 170;
        v.mesh.position.set(-57.5 + v.laneOffset, 0.05, cz);
        v.mesh.rotation.y = v.dir === 1 ? 0 : Math.PI;
      } else if (v.route === 'kinhdo1') {
        const cx = 12 + t * 220;
        v.mesh.position.set(cx, 0.05, 57.5 + v.laneOffset);
        v.mesh.rotation.y = v.dir === 1 ? Math.PI / 2 : -Math.PI / 2;
      } else if (v.route === 'sanhoL') {
        const cz = 18 + t * 155;
        v.mesh.position.set(53 + v.laneOffset, 0.05, cz);
        v.mesh.rotation.y = v.dir === 1 ? 0 : Math.PI;
      } else {
        const cz = 20 + t * 150;
        v.mesh.position.set(82 + v.laneOffset, 0.05, cz);
        v.mesh.rotation.y = v.dir === 1 ? 0 : Math.PI;
      }
    }
  };
  updateTraffic(0.016);

  return {
    group,
    interactables,
    updateTraffic,
    setTrafficVisible(visible: boolean) {
      trafficGroup.visible = visible;
    },
    dispose() {
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      textures.forEach((t) => t.dispose());
    },
  };
}
