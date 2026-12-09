import * as THREE from 'three';
import { SceneMaterials } from './materials';
import { createSignageBannerTexture } from './textures';

export interface MallBuildResult {
  group: THREE.Group;
  interactables: THREE.Object3D[];
  dispose: () => void;
}

/**
 * Builds a tilted curved parametric ribbon wall (used for the flared front glass bow
 * and curved upper glass wave clerestories).
 */
function createCurvedTiltedRibbonGeometry(
  curvePoints: THREE.Vector2[],
  yBottom: number,
  yTop: number,
  topOutwardLean: number,
  segments = 48
): THREE.BufferGeometry {
  const curve = new THREE.SplineCurve(curvePoints);
  const pts = curve.getPoints(segments);

  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    const p = pts[i];
    const tangent = curve.getTangent(t).normalize();
    // Outward normal in XZ plane (pointing toward +Z when curve goes from -X to +X)
    const nx = -tangent.y;
    const nz = tangent.x;

    // Bottom vertex
    positions.push(p.x, yBottom, p.y);
    uvs.push(t, 0);

    // Top vertex leaned outward
    positions.push(p.x + nx * topOutwardLean, yTop, p.y + nz * topOutwardLean);
    uvs.push(t, 1);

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
 * Builds a 3D curved wave canopy ribbon along the front bow.
 */
function createWaveCanopyMesh(material: THREE.Material): THREE.Mesh {
  const segs = 56;
  const pts: THREE.Vector3[] = [];
  for (let i = 0; i <= segs; i++) {
    const u = (i / segs) * 2 - 1; // -1..1
    const x = u * 23.5;
    const z = 25.4 - u * u * 5.2;
    // Center rises up in a warm wave arch over the entrance, dips gently on flanks
    const y = 3.55 + Math.cos(u * Math.PI * 0.9) * 0.85 + Math.exp(-u * u * 10) * 0.65;
    pts.push(new THREE.Vector3(x, y, z));
  }

  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  const canopyDepth = 2.6;
  const thickness = 0.28;

  for (let i = 0; i <= segs; i++) {
    const p = pts[i];
    const t = i / segs;
    const u = t * 2 - 1;
    // Taper depth slightly at tips
    const d = canopyDepth * (1 - 0.35 * Math.pow(u, 2));

    // 4 cross-section vertices: inner-top, outer-top, outer-bottom, inner-bottom
    positions.push(p.x, p.y + thickness * 0.5, p.z - 0.5);
    positions.push(p.x, p.y + thickness * 0.35, p.z + d);
    positions.push(p.x, p.y - thickness * 0.5, p.z + d - 0.15);
    positions.push(p.x, p.y - thickness * 0.5, p.z - 0.5);

    uvs.push(t, 0, t, 0.4, t, 0.7, t, 1);

    if (i < segs) {
      const a = i * 4;
      const b = (i + 1) * 4;
      // Top surface
      indices.push(a + 0, a + 1, b + 0, a + 1, b + 1, b + 0);
      // Front edge
      indices.push(a + 1, a + 2, b + 1, a + 2, b + 2, b + 1);
      // Bottom soffit
      indices.push(a + 2, a + 3, b + 2, a + 3, b + 3, b + 2);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();

  const mesh = new THREE.Mesh(geo, material);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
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
  // 1. MAIN CRESCENT PODIUM BODY (Extruded architectural mass)
  // =========================================================================
  const podiumShape = new THREE.Shape();
  // Define in XZ plane mapped to Shape (x, y -> x, -z when rotated)
  // Using Shape (x, z) then rotating X by +PI/2 puts +Y_shape to +Z_world!
  podiumShape.moveTo(-40, -9);
  podiumShape.lineTo(-33, -16.8);
  podiumShape.lineTo(33, -16.8);
  podiumShape.lineTo(41, -8);
  podiumShape.lineTo(39, 10.5);
  podiumShape.quadraticCurveTo(27, 19.0, 21.5, 20.2);
  podiumShape.quadraticCurveTo(0, 24.4, -21.5, 20.2);
  podiumShape.quadraticCurveTo(-28, 18.8, -39, 10.5);
  podiumShape.closePath();

  const podiumGeo = trackGeo(
    new THREE.ExtrudeGeometry(podiumShape, {
      depth: 10.8,
      bevelEnabled: false,
      curveSegments: 32,
    })
  );
  // Rotate so extrusion goes upward along +Y (from y=0 to y=10.8)
  podiumGeo.rotateX(Math.PI / 2);
  podiumGeo.translate(0, 10.8, 0);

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
  // 2. ICONIC TILTED CURVED FRONT GLASS BOW (+Z CENTER)
  // =========================================================================
  const bowCurvePts: THREE.Vector2[] = [];
  for (let i = 0; i <= 16; i++) {
    const u = (i / 16) * 2 - 1;
    const x = u * 22.8;
    const z = 25.0 - u * u * 4.4;
    bowCurvePts.push(new THREE.Vector2(x, z));
  }

  // Main curved leaning curtain-wall glass facade
  const bowGlassGeo = trackGeo(
    createCurvedTiltedRibbonGeometry(bowCurvePts, 0.2, 11.4, 2.5, 48)
  );
  const bowGlassMesh = new THREE.Mesh(bowGlassGeo, mats.bowGlass);
  bowGlassMesh.castShadow = true;
  bowGlassMesh.receiveShadow = true;
  bowGlassMesh.userData = {
    landmarkId: 'vincom-bow',
    title: 'Mặt tiền kính cong biểu tượng',
    subtitle: 'Thiết kế mũi thuyền vươn ra quảng trường trung tâm, cao 23m',
  };
  group.add(bowGlassMesh);
  interactables.push(bowGlassMesh);

  // Sleek metallic parapet cap along top of curved glass bow
  const bowCapGeo = trackGeo(
    createCurvedTiltedRibbonGeometry(bowCurvePts, 11.35, 11.75, 2.58, 48)
  );
  const bowCapMesh = new THREE.Mesh(bowCapGeo, mats.rooftopDuct);
  group.add(bowCapMesh);

  // Ground-floor recessed entrance vestibule under the bow
  const entryBoxGeo = trackGeo(new THREE.BoxGeometry(7.2, 2.7, 2.2));
  const entryBox = new THREE.Mesh(entryBoxGeo, mats.vinpalaceGlass);
  entryBox.position.set(0, 1.35, 24.4);
  group.add(entryBox);

  const entryFrameGeo = trackGeo(new THREE.BoxGeometry(7.6, 2.9, 0.35));
  const entryFrame = new THREE.Mesh(entryFrameGeo, mats.rooftopDuct);
  entryFrame.position.set(0, 1.45, 25.45);
  group.add(entryFrame);

  // Undulating golden-copper wave canopy
  const copperWave = createWaveCanopyMesh(mats.copperCanopy);
  geometriesToDispose.push(copperWave.geometry);
  group.add(copperWave);

  // "VINCOM MEGA MALL" 3D curved rooftop lettering sign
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

  const signCurvePts: THREE.Vector2[] = [];
  for (let i = 0; i <= 12; i++) {
    const u = (i / 12) * 2 - 1;
    signCurvePts.push(new THREE.Vector2(u * 13.5, 27.1 - u * u * 1.9));
  }
  const signGeo = trackGeo(
    createCurvedTiltedRibbonGeometry(signCurvePts, 11.75, 13.5, 0.1, 24)
  );
  const vincomSignMesh = new THREE.Mesh(signGeo, vincomSignMat);
  group.add(vincomSignMesh);

  // =========================================================================
  // 3. FRONT FLANKING DIAGRID LOUVER WINGS & UPPER WAVE GLASS BANDS
  // =========================================================================
  const buildFrontFlank = (side: -1 | 1) => {
    const flankPts: THREE.Vector2[] = [];
    for (let i = 0; i <= 12; i++) {
      const t = i / 12;
      const x = side * (22.6 + t * 20.5);
      const z = 20.6 - t * 9.5 - Math.sin(t * Math.PI) * 1.2;
      flankPts.push(new THREE.Vector2(x, z));
    }
    if (side === -1) flankPts.reverse();

    // Diamond-lattice louver cladding base
    const louverGeo = trackGeo(
      createCurvedTiltedRibbonGeometry(flankPts, 2.2, 10.6, 0.55, 24)
    );
    const louverMesh = new THREE.Mesh(louverGeo, mats.diagridCladding);
    louverMesh.castShadow = true;
    louverMesh.receiveShadow = true;
    group.add(louverMesh);

    // Sweeping dark glass wave clerestory along top edge (Images 1, 3, 4, 7, 10)
    const wavePts: THREE.Vector2[] = [];
    for (let i = 0; i <= 12; i++) {
      const t = i / 12;
      const x = side * (22.6 + t * 19.5);
      const z = 20.8 - t * 9.0 - Math.sin(t * Math.PI) * 1.2;
      wavePts.push(new THREE.Vector2(x, z));
    }
    if (side === -1) wavePts.reverse();

    const waveGlassGeo = trackGeo(
      createCurvedTiltedRibbonGeometry(wavePts, 7.6, 11.2, 0.9, 24)
    );
    const waveGlassMesh = new THREE.Mesh(waveGlassGeo, mats.vinpalaceGlass);
    group.add(waveGlassMesh);

    // Ground level retail colonnade glazing + copper-orange entrance canopy
    const groundGlassGeo = trackGeo(
      createCurvedTiltedRibbonGeometry(flankPts, 0.1, 2.2, 0.1, 20)
    );
    const groundGlass = new THREE.Mesh(groundGlassGeo, mats.vinpalaceGlass);
    group.add(groundGlass);

    // Secondary copper canopy wing
    const sideCanopyGeo = trackGeo(new THREE.BoxGeometry(9.5, 0.25, 2.2));
    const sideCanopy = new THREE.Mesh(sideCanopyGeo, mats.copperCanopy);
    sideCanopy.position.set(side * 33.5, 2.65, 16.5);
    sideCanopy.rotation.y = side * -0.44;
    sideCanopy.castShadow = true;
    group.add(sideCanopy);
  };

  buildFrontFlank(-1);
  buildFrontFlank(1);

  // Large curved LED screen on Front-Left wing (seen in Images 1, 3, 7)
  const leftWingScreenGeo = trackGeo(new THREE.BoxGeometry(6.8, 3.8, 0.35));
  const leftWingScreen = new THREE.Mesh(leftWingScreenGeo, mats.triBillboard);
  leftWingScreen.position.set(-29.2, 6.2, 18.0);
  leftWingScreen.rotation.y = 0.43;
  group.add(leftWingScreen);

  // =========================================================================
  // 4. EAST (+X) & WEST (-X) PROJECTING ANCHOR BLOCKS (Images 6, 7, 9, 10)
  // =========================================================================
  // East / Right Anchor Wing (large rectangular block from Images 6 & 10)
  const eastAnchor = new THREE.Group();
  eastAnchor.position.set(45.5, 0, -0.5);
  eastAnchor.rotation.y = -0.52; // Angled ~30 deg as in Image 6

  const eastBodyGeo = trackGeo(new THREE.BoxGeometry(27.5, 11.6, 25.0));
  const eastBody = new THREE.Mesh(eastBodyGeo, mats.waveCladding);
  eastBody.position.y = 5.8;
  eastBody.castShadow = true;
  eastBody.receiveShadow = true;
  eastBody.userData = {
    landmarkId: 'east-anchor',
    title: 'Phân khu Cánh Đông & Quảng trường LED',
    subtitle: 'Khối đại siêu thị & tổ hợp giải trí với cụm màn hình LED 3 mặt lớn',
  };
  eastAnchor.add(eastBody);
  interactables.push(eastBody);

  // East Wing diagrid accent band facing front-right
  const eastDiagridGeo = trackGeo(new THREE.BoxGeometry(11.5, 8.6, 0.4));
  const eastDiagrid = new THREE.Mesh(eastDiagridGeo, mats.diagridCladding);
  eastDiagrid.position.set(-7.2, 6.3, 12.6);
  eastAnchor.add(eastDiagrid);

  // East Wing 3-panel billboard on front-right facade (Image 10)
  const eastBillboardGeo = trackGeo(new THREE.BoxGeometry(9.6, 3.6, 0.35));
  const eastBillboard = new THREE.Mesh(eastBillboardGeo, mats.triBillboard);
  eastBillboard.position.set(3.2, 6.4, 12.65);
  eastAnchor.add(eastBillboard);

  // East Wing wavy parapet crown & white standing-seam roof + raised fly-tower block
  const eastRoofGeo = trackGeo(new THREE.BoxGeometry(26.5, 0.7, 24.0));
  const eastRoof = new THREE.Mesh(eastRoofGeo, mats.standingSeamRoof);
  eastRoof.position.y = 11.9;
  eastRoof.receiveShadow = true;
  eastAnchor.add(eastRoof);

  const eastStageTowerGeo = trackGeo(new THREE.BoxGeometry(15.0, 2.2, 10.5));
  const eastStageTower = new THREE.Mesh(eastStageTowerGeo, mats.standingSeamRoof);
  eastStageTower.position.set(-2.5, 13.0, -4.5);
  eastStageTower.castShadow = true;
  eastAnchor.add(eastStageTower);

  // Ground-floor dark glass storefront along East Anchor
  const eastGroundGlassGeo = trackGeo(new THREE.BoxGeometry(27.6, 2.2, 25.1));
  const eastGroundGlass = new THREE.Mesh(eastGroundGlassGeo, mats.vinpalaceGlass);
  eastGroundGlass.position.y = 1.1;
  eastAnchor.add(eastGroundGlass);

  group.add(eastAnchor);

  // West / Left Anchor Wing (smaller angled block next to Red Wave Bridge, Images 6 & 7)
  const westAnchor = new THREE.Group();
  westAnchor.position.set(-43.0, 0, -2.5);
  westAnchor.rotation.y = 0.56;

  const westBodyGeo = trackGeo(new THREE.BoxGeometry(22.0, 11.0, 21.5));
  const westBody = new THREE.Mesh(westBodyGeo, mats.waveCladding);
  westBody.position.y = 5.5;
  westBody.castShadow = true;
  westBody.receiveShadow = true;
  westAnchor.add(westBody);

  // West 3-panel billboard facing the West street (Image 7)
  const westBillboardGeo = trackGeo(new THREE.BoxGeometry(0.35, 3.6, 9.2));
  const westBillboard = new THREE.Mesh(westBillboardGeo, mats.triBillboard);
  westBillboard.position.set(-11.1, 6.2, 2.5);
  westAnchor.add(westBillboard);

  // West white roof + raised skylight ridge (Image 6 & 7)
  const westRoofGeo = trackGeo(new THREE.BoxGeometry(21.2, 0.7, 20.6));
  const westRoof = new THREE.Mesh(westRoofGeo, mats.standingSeamRoof);
  westRoof.position.y = 11.35;
  westAnchor.add(westRoof);

  const westRidgeGeo = trackGeo(new THREE.BoxGeometry(14.0, 1.2, 6.2));
  const westRidge = new THREE.Mesh(westRidgeGeo, mats.standingSeamRoof);
  westRidge.position.set(0, 12.1, 0);
  westRidge.castShadow = true;
  westAnchor.add(westRidge);

  const westGroundGlassGeo = trackGeo(new THREE.BoxGeometry(22.1, 2.1, 21.6));
  const westGroundGlass = new THREE.Mesh(westGroundGlassGeo, mats.vinpalaceGlass);
  westGroundGlass.position.y = 1.05;
  westAnchor.add(westGroundGlass);

  group.add(westAnchor);

  // =========================================================================
  // 5. MULTI-TIER CURVED WHITE VAULTED ROOF & ROOFTOP MEP (Images 1, 6, 7)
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
    shape.lineTo(hw, 1.1);
    shape.quadraticCurveTo(0, 1.1 + archHeight, -hw, 1.1);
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

  // Central tall longitudinal vaulted pavilion (Image 6 center)
  group.add(buildVaultedRoofVolume(24.0, 29.0, 10.8, 3.0, 3.0));
  // Left & right slightly lower flanking curved roof aisles
  const leftVault = buildVaultedRoofVolume(18.0, 22.0, 10.6, 2.0, 0.5);
  leftVault.position.x = -17.5;
  leftVault.rotation.y = 0.14;
  group.add(leftVault);

  const rightVault = buildVaultedRoofVolume(18.0, 22.0, 10.6, 2.0, 0.5);
  rightVault.position.x = 17.5;
  rightVault.rotation.y = -0.14;
  group.add(rightVault);

  // Rooftop MEP Chiller Banks & HVAC Ductwork (InstancedMesh for crisp low-draw-call detail)
  const chillerGeo = trackGeo(new THREE.BoxGeometry(1.5, 1.15, 2.4));
  const chillerInst = new THREE.InstancedMesh(chillerGeo, mats.rooftopEquip, 24);
  chillerInst.castShadow = true;
  chillerInst.receiveShadow = true;
  const dummy = new THREE.Object3D();
  let cIdx = 0;

  // Left roof deck chillers (12 units in 3x4 grid, clearly visible in Images 6 & 7)
  for (let row = 0; row < 3; row++) {
    for (let col = 0; col < 4; col++) {
      dummy.position.set(-22.5 + col * 2.2, 11.4, 14.5 - row * 3.0);
      dummy.rotation.set(0, 0.2, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      chillerInst.setMatrixAt(cIdx++, dummy.matrix);
    }
  }
  // Right roof deck chillers (12 units)
  for (let row = 0; row < 3; row++) {
    for (let col = 0; col < 4; col++) {
      dummy.position.set(16.0 + col * 2.2, 11.4, 14.5 - row * 3.0);
      dummy.rotation.set(0, -0.2, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      chillerInst.setMatrixAt(cIdx++, dummy.matrix);
    }
  }
  chillerInst.instanceMatrix.needsUpdate = true;
  chillerInst.computeBoundingSphere();
  group.add(chillerInst);

  // Silver HVAC duct trunk lines on rear & side roof deck
  const ductPositions: [number, number, number, number, number][] = [
    [0, 11.2, -13.5, 48, 0.9],
    [-28, 11.2, -3.5, 0.9, 18],
    [28, 11.2, -3.5, 0.9, 18],
  ];
  for (const [dx, dy, dz, sx, sz] of ductPositions) {
    const dGeo = trackGeo(new THREE.BoxGeometry(sx, 0.8, sz));
    const dMesh = new THREE.Mesh(dGeo, mats.rooftopDuct);
    dMesh.position.set(dx, dy, dz);
    dMesh.castShadow = true;
    group.add(dMesh);
  }

  // =========================================================================
  // 6. REAR FACADE — VINPALACE CONVENTION & THEATER ENTRANCE (Images 5, 8, 11)
  // =========================================================================
  const vinPalaceGroup = new THREE.Group();
  vinPalaceGroup.position.set(0, 0, -17.5);

  // Left & Right Rear Diamond-Lattice Louver Wings
  const rearLouverGeo = trackGeo(new THREE.BoxGeometry(68.0, 9.2, 0.6));
  const rearLouver = new THREE.Mesh(rearLouverGeo, mats.diagridCladding);
  rearLouver.position.set(0, 6.2, -0.15);
  rearLouver.castShadow = true;
  rearLouver.receiveShadow = true;
  vinPalaceGroup.add(rearLouver);

  // Continuous warm copper-orange horizontal awning along rear wings (Images 5, 8, 11)
  const rearAwningGeo = trackGeo(new THREE.BoxGeometry(66.0, 0.35, 1.8));
  const rearAwning = new THREE.Mesh(rearAwningGeo, mats.copperCanopy);
  rearAwning.position.set(0, 2.35, -0.9);
  rearAwning.castShadow = true;
  vinPalaceGroup.add(rearAwning);

  // Ground-floor glass under rear awning
  const rearGroundGlassGeo = trackGeo(new THREE.BoxGeometry(65.0, 2.2, 0.3));
  const rearGroundGlass = new THREE.Mesh(rearGroundGlassGeo, mats.vinpalaceGlass);
  rearGroundGlass.position.set(0, 1.1, -0.1);
  vinPalaceGroup.add(rearGroundGlass);

  // Central Royal VinPalace Pavilion (facing -Z into the Classical Garden)
  const centralBayGeo = trackGeo(new THREE.BoxGeometry(10.8, 11.2, 1.4));
  const centralBay = new THREE.Mesh(centralBayGeo, mats.vinpalaceGlass);
  centralBay.position.set(0, 5.6, -0.6);
  centralBay.castShadow = true;
  centralBay.userData = {
    landmarkId: 'vinpalace',
    title: 'VinPalace — Trung tâm Hội nghị & Nhà hát',
    subtitle: 'Mặt tiền tân cổ điển sang trọng với hệ cột kính xanh & viền vàng kim loại',
  };
  vinPalaceGroup.add(centralBay);
  interactables.push(centralBay);

  // Central golden diagrid overlay screen on VinPalace upper center
  const centerGoldLatticeGeo = trackGeo(new THREE.BoxGeometry(8.2, 7.6, 0.25));
  const centerGoldLattice = new THREE.Mesh(centerGoldLatticeGeo, mats.diagridCladding);
  centerGoldLattice.position.set(0, 6.9, -1.25);
  vinPalaceGroup.add(centerGoldLattice);

  // 6 Tall Blue-Glass & Gold-Banded Fluted Columns (3 on each side of center bay, Image 11!)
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

    // Gold capital & intermediate gold ring bands
    for (const ry of [2.4, 4.8, 7.2, 9.6, 10.6]) {
      const ring = new THREE.Mesh(colRingGeo, mats.vinpalaceGold);
      ring.position.y = ry;
      colGroup.add(ring);
    }

    vinPalaceGroup.add(colGroup);
  }

  // Grand curved gold-trimmed Porte-Cochere Canopy over VinPalace entrance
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

  // Triple golden entrance portals beneath Porte-Cochere
  for (const px of [-2.4, 0, 2.4]) {
    const portalGeo = trackGeo(new THREE.BoxGeometry(1.75, 2.75, 0.3));
    const portal = new THREE.Mesh(portalGeo, mats.vinpalaceGold);
    portal.position.set(px, 1.38, -1.32);
    vinPalaceGroup.add(portal);
  }

  // Golden "VINPALACE" parapet signage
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
  vpSignMesh.position.set(0, 11.75, -1.35);
  vpSignMesh.rotation.y = Math.PI; // Face -Z outward toward the rear garden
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
