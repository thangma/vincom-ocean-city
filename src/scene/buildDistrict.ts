import * as THREE from 'three';
import { SceneMaterials } from './materials';
import { createShophouseFacadeTexture } from './textures';

interface MovingVehicle {
  mesh: THREE.Group;
  axis: 'front' | 'leftDiag' | 'eastAve';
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
  // 1. EXTENSIVE GROUND PLANE & MULTI-LANE BOULEVARD NETWORK
  // =========================================================================
  const groundGeo = trackGeo(new THREE.PlaneGeometry(900, 900));
  groundGeo.rotateX(-Math.PI / 2);
  const ground = new THREE.Mesh(groundGeo, mats.groundEarth);
  ground.position.y = -0.02;
  ground.receiveShadow = true;
  group.add(ground);

  const addRoadSegment = (
    x: number,
    z: number,
    width: number,
    length: number,
    rotY: number,
    hasMedian = false
  ) => {
    const roadGeo = trackGeo(new THREE.PlaneGeometry(width, length));
    roadGeo.rotateX(-Math.PI / 2);
    const road = new THREE.Mesh(roadGeo, mats.roadAsphalt);
    road.position.set(x, 0.03, z);
    road.rotation.y = rotY;
    road.receiveShadow = true;
    group.add(road);

    if (hasMedian) {
      const medGeo = trackGeo(new THREE.BoxGeometry(2.2, 0.14, length));
      const med = new THREE.Mesh(medGeo, mats.lawnGreen);
      med.position.set(x, 0.07, z);
      med.rotation.y = rotY;
      med.receiveShadow = true;
      group.add(med);
    }
  };

  // Keep only rear background avenues and connect both flanks seamlessly into VinPalace drop-off (z = -23.5)
  // Rear-East background street behind the East Anchor & French villas (ends cleanly at +60, -23.5)
  addRoadSegment(79.9, -58.2, 11.2, 80, -0.52, false);
  // Rear-West background street behind the West Anchor & Venice blocks (ends cleanly at -59, -23.5)
  addRoadSegment(-80.2, -57.4, 11.2, 80, 0.56, false);
  // East & West horizontal connectors linking into VinPalace drop-off (x = +-29, z = -23.5)
  addRoadSegment(44.5, -23.5, 12.0, 32.0, Math.PI / 2, false);
  addRoadSegment(-44.0, -23.5, 12.0, 31.0, Math.PI / 2, false);

  // Smooth asphalt corner junction pads so the angled streets blend cleanly into the connectors
  const plainAsphaltMat = trackMat(
    new THREE.MeshStandardMaterial({ color: '#3f4650', roughness: 0.88, metalness: 0.04 })
  );
  const cornerPadGeo = trackGeo(new THREE.CircleGeometry(6.0, 24));
  cornerPadGeo.rotateX(-Math.PI / 2);
  for (const cx of [-59, 60]) {
    const pad = new THREE.Mesh(cornerPadGeo, plainAsphaltMat);
    pad.position.set(cx, 0.036, -23.5);
    pad.receiveShadow = true;
    group.add(pad);
  }

  // Far rear avenue behind European Garden
  addRoadSegment(0, -68, 12.0, 240, Math.PI / 2, false);

  // Palm grove park triangle across the Red Wave Bridge (-X, +Z, Images 1 & 3)
  const parkGeo = trackGeo(new THREE.BoxGeometry(28, 0.14, 34));
  const parkMesh = new THREE.Mesh(parkGeo, mats.lawnGreen);
  parkMesh.position.set(-64, 0.06, 52);
  parkMesh.rotation.y = -0.66;
  parkMesh.receiveShadow = true;
  group.add(parkMesh);

  // Red Art Bear Sculpture on the Front-Left corner plaza (visible bottom-left of Image 1!)
  const bearGroup = new THREE.Group();
  bearGroup.position.set(-55, 0.15, 58);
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
  group.add(bearGroup);

  // =========================================================================
  // 2. MEDITERRANEAN / VENETIAN PASTEL SHOPHOUSES AROUND REAR GARDEN (Images 5, 6, 8, 11)
  // =========================================================================
  const pastelColors = ['#f5d0c5', '#bfe3dc', '#f6e8c6', '#e8d7f1', '#d2e4f6'];
  const pastelMats = pastelColors.map((hex) => {
    const tex = createShophouseFacadeTexture(maxAnisotropy, hex, '#334155');
    textures.push(tex);
    return trackMat(new THREE.MeshStandardMaterial({ map: tex, roughness: 0.78 }));
  });

  const buildRearGardenTerrace = (
    startX: number,
    startZ: number,
    endX: number,
    endZ: number,
    count: number,
    rotY: number
  ) => {
    const unitGeo = trackGeo(new THREE.BoxGeometry(5.8, 8.2, 6.2));
    const parapetGeo = trackGeo(new THREE.BoxGeometry(6.0, 0.55, 6.4));
    const acGeo = trackGeo(new THREE.BoxGeometry(0.9, 0.6, 0.7));

    for (let i = 0; i < count; i++) {
      const t = (i + 0.5) / count;
      const x = THREE.MathUtils.lerp(startX, endX, t);
      const z = THREE.MathUtils.lerp(startZ, endZ, t);

      const b = new THREE.Mesh(unitGeo, pastelMats[i % pastelMats.length]);
      b.position.set(x, 4.1, z);
      b.rotation.y = rotY;
      b.castShadow = true;
      b.receiveShadow = true;
      group.add(b);

      const cap = new THREE.Mesh(parapetGeo, mats.classicalStone);
      cap.position.set(x, 8.45, z);
      cap.rotation.y = rotY;
      group.add(cap);

      // Rooftop AC units (visible in Images 5, 6, 8!)
      const ac = new THREE.Mesh(acGeo, mats.rooftopDuct);
      ac.position.set(x, 8.95, z);
      ac.rotation.y = rotY;
      group.add(ac);
    }
  };

  // Left & right Mediterranean shophouse rows framing the V-garden
  buildRearGardenTerrace(-28, -32, -13, -57, 5, -1.0);
  buildRearGardenTerrace(28, -32, 13, -57, 5, 1.0);

  // Front-Left Grand World peaked-roof shophouse block across the street (Images 1 & 3)
  const gwRoofMat = trackMat(
    new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.65, metalness: 0.15 })
  );
  const gwWallTex = createShophouseFacadeTexture(maxAnisotropy, '#edeae4', '#1e293b');
  textures.push(gwWallTex);
  const gwWallMat = trackMat(new THREE.MeshStandardMaterial({ map: gwWallTex, roughness: 0.76 }));

  const gwBodyGeo = trackGeo(new THREE.BoxGeometry(6.8, 8.8, 7.2));
  const gwRoofGeo = trackGeo(new THREE.ConeGeometry(5.1, 2.8, 4));
  gwRoofGeo.rotateY(Math.PI / 4);

  for (let i = 0; i < 9; i++) {
    const x = -66 - i * 4.6;
    const z = 48 - i * 6.0;
    const body = new THREE.Mesh(gwBodyGeo, gwWallMat);
    body.position.set(x, 4.4, z);
    body.rotation.y = -0.66;
    body.castShadow = true;
    body.receiveShadow = true;
    group.add(body);

    const roof = new THREE.Mesh(gwRoofGeo, gwRoofMat);
    roof.position.set(x, 10.2, z);
    roof.rotation.y = -0.66 + Math.PI / 4;
    roof.castShadow = true;
    group.add(roof);
  }

  // =========================================================================
  // 3. SURROUNDING OCEAN CITY URBAN GRID (InstancedMesh French Villas & Venice Blocks)
  // =========================================================================
  const frenchWallTex = createShophouseFacadeTexture(maxAnisotropy, '#f4f1ea', '#1e293b');
  textures.push(frenchWallTex);
  const frenchWallMat = trackMat(
    new THREE.MeshStandardMaterial({ map: frenchWallTex, roughness: 0.78 })
  );
  const mansardMat = trackMat(
    new THREE.MeshStandardMaterial({ color: '#1f2d3d', roughness: 0.72, metalness: 0.12 })
  );

  // Collect villa positions in neat parallel avenues (+X side & -Z far horizon, Images 1, 3, 4, 9, 10)
  const villaTransforms: { x: number; z: number; rot: number; sx: number; sz: number }[] = [];
  for (let row = 0; row < 6; row++) {
    for (let col = 0; col < 14; col++) {
      const x = 62 + row * 19 + col * 8.2;
      const z = -12 - col * 9.5 + row * 4.5;
      if (x > 260 || z < -220) continue;
      villaTransforms.push({ x, z, rot: -0.52, sx: 6.2, sz: 7.4 });
    }
  }
  // Distant background French villas behind the garden & left
  for (let row = 0; row < 4; row++) {
    for (let col = 0; col < 16; col++) {
      const x = -120 + col * 14.5;
      const z = -92 - row * 19.0;
      villaTransforms.push({ x, z, rot: 0, sx: 6.4, sz: 7.2 });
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
    subtitle: 'Quần thể nhà phố thương mại tân cổ điển Pháp & Venice bao quanh trung tâm thương mại',
  };
  interactables.push(villaBodyInst);
  group.add(villaBodyInst, villaRoofInst);

  // Colorful Venice / K-Town Blocks on the -X, -Z quadrant (Images 5, 8, 9)
  const venicePalette = [
    new THREE.Color('#f97316'),
    new THREE.Color('#06b6d4'),
    new THREE.Color('#eab308'),
    new THREE.Color('#ec4899'),
    new THREE.Color('#f8fafc'),
    new THREE.Color('#38bdf8'),
  ];
  const veniceTransforms: { x: number; z: number; rot: number }[] = [];
  for (let row = 0; row < 4; row++) {
    for (let col = 0; col < 10; col++) {
      const x = -78 - col * 9.5 - row * 12;
      const z = -18 - col * 6.5 - row * 11;
      veniceTransforms.push({ x, z, rot: 0.56 });
    }
  }
  const veniceGeo = trackGeo(new THREE.BoxGeometry(6.8, 8.4, 6.8));
  const veniceMat = trackMat(new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.72 }));
  const veniceInst = new THREE.InstancedMesh(veniceGeo, veniceMat, veniceTransforms.length);
  veniceInst.castShadow = true;
  veniceInst.receiveShadow = true;
  veniceTransforms.forEach((vt, idx) => {
    dummy.position.set(vt.x, 4.2, vt.z);
    dummy.rotation.set(0, vt.rot, 0);
    dummy.scale.set(1, 0.9 + ((idx * 17) % 5) * 0.06, 1);
    dummy.updateMatrix();
    veniceInst.setMatrixAt(idx, dummy.matrix);
    veniceInst.setColorAt(idx, venicePalette[idx % venicePalette.length]);
  });
  veniceInst.instanceMatrix.needsUpdate = true;
  if (veniceInst.instanceColor) veniceInst.instanceColor.needsUpdate = true;
  veniceInst.computeBoundingSphere();
  group.add(veniceInst);

  // =========================================================================
  // 4. INSTANCED TROPICAL PALM TREES & BOULEVARD CANOPY TREES
  // =========================================================================
  const palmPositions: [number, number][] = [];
  // Front plaza & Red Bridge palm park
  for (let i = 0; i < 12; i++) {
    palmPositions.push([-48 - (i % 4) * 5.2, 34 + Math.floor(i / 4) * 6.5]);
  }
  // Front plaza promenade palms
  for (let i = 0; i < 10; i++) {
    palmPositions.push([-22 + i * 5.5, 29 + Math.abs(i - 4.5) * 0.8]);
  }
  // Right boulevard street palms
  for (let i = 0; i < 8; i++) {
    palmPositions.push([18 + i * 6.2, 46 - i * 3.1]);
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
  group.add(palmTrunkInst, palmLeafInst);

  // Broad-canopy boulevard & garden trees
  const treePositions: [number, number][] = [];
  for (let i = 0; i < 12; i++) {
    treePositions.push([10 + i * 7.5, 50 - i * 3.6]);
  }
  for (let i = 0; i < 10; i++) {
    treePositions.push([56 + i * 2.4, -8 - i * 4.8]);
  }
  for (let i = 0; i < 8; i++) {
    treePositions.push([-16 + (i % 4) * 10, -28 - Math.floor(i / 4) * 14]);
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
  group.add(tTrunkInst, tLeafInst);

  // =========================================================================
  // 5. ANIMATED URBAN TRAFFIC (Xanh SM Cyan Taxis, Buses, Sedans)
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

  // Spawn vehicles strictly along the remaining far-rear avenue (z = -68)
  for (let i = 0; i < 12; i++) {
    const isBus = i % 5 === 0;
    const color = isBus
      ? busColors[(i / 5) | 0 % busColors.length]
      : carColors[i % carColors.length];
    const vMesh = createVehicleMesh(isBus, color);
    const dir: 1 | -1 = i % 2 === 0 ? 1 : -1;
    const laneOffset = dir === 1 ? 2.6 + (i % 2) * 1.4 : -2.6 - (i % 2) * 1.4;
    vehicles.push({
      mesh: vMesh,
      axis: 'front',
      progress: (i * 0.17) % 1,
      speed: isBus ? 0.04 : 0.06 + (i % 3) * 0.01,
      laneOffset,
      dir,
    });
    trafficGroup.add(vMesh);
  }
  group.add(trafficGroup);

  const updateTraffic = (delta: number) => {
    for (const v of vehicles) {
      v.progress = (v.progress + v.dir * v.speed * delta + 1) % 1;
      const t = v.progress - 0.5; // -0.5 .. 0.5
      const cx = t * 210;
      const cz = -68 + v.laneOffset;
      v.mesh.position.set(cx, 0.05, cz);
      v.mesh.rotation.y = v.dir === 1 ? Math.PI / 2 : -Math.PI / 2;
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
