import * as THREE from 'three';
import {
  createDiagridTextures,
  createFrontBowGlassTexture,
  createPlazaPavingTexture,
  createRainbowDeckTexture,
  createRoadAsphaltTexture,
  createStandingSeamRoofTexture,
  createTriBillboardTexture,
  createWaveCladdingTextures,
  FacadeTheme,
} from './textures';

export interface SceneMaterials {
  bowGlass: THREE.MeshPhysicalMaterial;
  diagridCladding: THREE.MeshStandardMaterial;
  waveCladding: THREE.MeshStandardMaterial;
  copperCanopy: THREE.MeshStandardMaterial;
  standingSeamRoof: THREE.MeshStandardMaterial;
  rooftopDeck: THREE.MeshStandardMaterial;
  rooftopEquip: THREE.MeshStandardMaterial;
  rooftopDuct: THREE.MeshStandardMaterial;
  vincomRedSign: THREE.MeshStandardMaterial;
  vinpalaceGold: THREE.MeshStandardMaterial;
  vinpalaceGlass: THREE.MeshPhysicalMaterial;
  triBillboard: THREE.MeshStandardMaterial;
  bridgeRedSteel: THREE.MeshStandardMaterial;
  bridgeRainbowDeck: THREE.MeshStandardMaterial;
  elevatorGlass: THREE.MeshPhysicalMaterial;
  plazaPaving: THREE.MeshStandardMaterial;
  roadAsphalt: THREE.MeshStandardMaterial;
  lawnGreen: THREE.MeshStandardMaterial;
  hedgeGreen: THREE.MeshStandardMaterial;
  classicalStone: THREE.MeshStandardMaterial;
  redDome: THREE.MeshStandardMaterial;
  whiteDome: THREE.MeshStandardMaterial;
  groundEarth: THREE.MeshStandardMaterial;
  palmTrunk: THREE.MeshStandardMaterial;
  palmLeaf: THREE.MeshStandardMaterial;
  treeCanopy: THREE.MeshStandardMaterial;
  updateTheme: (theme: FacadeTheme) => void;
  setNightEmissive: (nightFactor: number) => void;
  dispose: () => void;
}

export function createSceneMaterials(
  maxAnisotropy: number,
  isSoftwareGl: boolean,
  initialTheme: FacadeTheme
): SceneMaterials {
  const diagrid = createDiagridTextures(maxAnisotropy);
  const wave = createWaveCladdingTextures(maxAnisotropy);
  const bowUpbeat = createFrontBowGlassTexture(maxAnisotropy, 'upbeat');
  const bowTet = createFrontBowGlassTexture(maxAnisotropy, 'tet');
  const billboardTex = createTriBillboardTexture(maxAnisotropy);
  const rainbowDeck = createRainbowDeckTexture(maxAnisotropy);
  const plazaTex = createPlazaPavingTexture(maxAnisotropy);
  const roadTex = createRoadAsphaltTexture(maxAnisotropy);
  const roofTex = createStandingSeamRoofTexture(maxAnisotropy);

  const bowGlass = new THREE.MeshPhysicalMaterial({
    map: initialTheme === 'upbeat' ? bowUpbeat : bowTet,
    roughness: 0.14,
    metalness: 0.25,
    clearcoat: isSoftwareGl ? 0.4 : 0.95,
    clearcoatRoughness: 0.1,
    envMapIntensity: 1.3,
    emissive: new THREE.Color('#0c4a6e'),
    emissiveMap: initialTheme === 'upbeat' ? bowUpbeat : bowTet,
    emissiveIntensity: 0.15,
  });

  const diagridCladding = new THREE.MeshStandardMaterial({
    map: diagrid.map,
    bumpMap: diagrid.bumpMap,
    bumpScale: 0.38,
    roughness: 0.36,
    metalness: 0.65,
    envMapIntensity: 1.15,
  });

  const waveCladding = new THREE.MeshStandardMaterial({
    map: wave.map,
    bumpMap: wave.bumpMap,
    bumpScale: 0.22,
    roughness: 0.48,
    metalness: 0.5,
  });

  const copperCanopy = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#c27b38'),
    roughness: 0.3,
    metalness: 0.82,
    envMapIntensity: 1.2,
  });

  const standingSeamRoof = new THREE.MeshStandardMaterial({
    map: roofTex,
    color: new THREE.Color('#f1f5f9'),
    roughness: 0.52,
    metalness: 0.28,
  });

  const rooftopDeck = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#94a3b8'),
    roughness: 0.84,
    metalness: 0.12,
  });

  const rooftopEquip = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#64748b'),
    roughness: 0.58,
    metalness: 0.45,
  });

  const rooftopDuct = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#cbd5e1'),
    roughness: 0.36,
    metalness: 0.75,
  });

  const vincomRedSign = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#dc2626'),
    emissive: new THREE.Color('#ef4444'),
    emissiveIntensity: 0.35,
    roughness: 0.3,
    metalness: 0.2,
  });

  const vinpalaceGold = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#d4a035'),
    emissive: new THREE.Color('#f59e0b'),
    emissiveIntensity: 0.18,
    roughness: 0.26,
    metalness: 0.88,
  });

  const vinpalaceGlass = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#0c4a6e'),
    roughness: 0.12,
    metalness: 0.22,
    clearcoat: 0.9,
    clearcoatRoughness: 0.08,
    envMapIntensity: 1.4,
    emissive: new THREE.Color('#075985'),
    emissiveIntensity: 0.12,
  });

  const triBillboard = new THREE.MeshStandardMaterial({
    map: billboardTex,
    emissiveMap: billboardTex,
    emissive: new THREE.Color('#ffffff'),
    emissiveIntensity: 0.42,
    roughness: 0.25,
    metalness: 0.1,
  });

  const bridgeRedSteel = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#e11d48'),
    roughness: 0.32,
    metalness: 0.55,
    emissive: new THREE.Color('#9f1239'),
    emissiveIntensity: 0.08,
  });

  const bridgeRainbowDeck = new THREE.MeshStandardMaterial({
    map: rainbowDeck,
    roughness: 0.65,
    metalness: 0.08,
  });

  const elevatorGlass = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#7dd3fc'),
    transparent: true,
    opacity: isSoftwareGl ? 0.55 : 0.72,
    roughness: 0.08,
    metalness: 0.1,
    clearcoat: 1.0,
    depthWrite: false,
  });

  const plazaPaving = new THREE.MeshStandardMaterial({
    map: plazaTex,
    roughness: 0.76,
    metalness: 0.05,
  });

  const roadAsphalt = new THREE.MeshStandardMaterial({
    map: roadTex,
    roughness: 0.88,
    metalness: 0.04,
  });

  const lawnGreen = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#4d8b31'),
    roughness: 0.92,
    metalness: 0.0,
  });

  const hedgeGreen = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#2d5a27'),
    roughness: 0.9,
    metalness: 0.0,
  });

  const classicalStone = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#ebe6dc'),
    roughness: 0.72,
    metalness: 0.04,
  });

  const redDome = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#dc2626'),
    roughness: 0.42,
    metalness: 0.2,
  });

  const whiteDome = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#cbd5e1'),
    roughness: 0.38,
    metalness: 0.45,
  });

  const groundEarth = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#6d7c6b'),
    roughness: 0.96,
    metalness: 0.0,
  });

  const palmTrunk = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#8a725c'),
    roughness: 0.92,
    metalness: 0.0,
  });

  const palmLeaf = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#3b7a33'),
    roughness: 0.78,
    metalness: 0.02,
    side: THREE.DoubleSide,
  });

  const treeCanopy = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#478936'),
    roughness: 0.85,
    metalness: 0.0,
  });

  const allMaterials: THREE.Material[] = [
    bowGlass,
    diagridCladding,
    waveCladding,
    copperCanopy,
    standingSeamRoof,
    rooftopDeck,
    rooftopEquip,
    rooftopDuct,
    vincomRedSign,
    vinpalaceGold,
    vinpalaceGlass,
    triBillboard,
    bridgeRedSteel,
    bridgeRainbowDeck,
    elevatorGlass,
    plazaPaving,
    roadAsphalt,
    lawnGreen,
    hedgeGreen,
    classicalStone,
    redDome,
    whiteDome,
    groundEarth,
    palmTrunk,
    palmLeaf,
    treeCanopy,
  ];

  const allTextures: THREE.Texture[] = [
    diagrid.map,
    diagrid.bumpMap,
    wave.map,
    wave.bumpMap,
    bowUpbeat,
    bowTet,
    billboardTex,
    rainbowDeck,
    plazaTex,
    roadTex,
    roofTex,
  ];

  return {
    bowGlass,
    diagridCladding,
    waveCladding,
    copperCanopy,
    standingSeamRoof,
    rooftopDeck,
    rooftopEquip,
    rooftopDuct,
    vincomRedSign,
    vinpalaceGold,
    vinpalaceGlass,
    triBillboard,
    bridgeRedSteel,
    bridgeRainbowDeck,
    elevatorGlass,
    plazaPaving,
    roadAsphalt,
    lawnGreen,
    hedgeGreen,
    classicalStone,
    redDome,
    whiteDome,
    groundEarth,
    palmTrunk,
    palmLeaf,
    treeCanopy,
    updateTheme(theme: FacadeTheme) {
      const nextMap = theme === 'upbeat' ? bowUpbeat : bowTet;
      bowGlass.map = nextMap;
      bowGlass.emissiveMap = nextMap;
      bowGlass.needsUpdate = true;
    },
    setNightEmissive(nightFactor: number) {
      bowGlass.emissiveIntensity = 0.15 + nightFactor * 0.65;
      vincomRedSign.emissiveIntensity = 0.35 + nightFactor * 1.1;
      vinpalaceGold.emissiveIntensity = 0.18 + nightFactor * 0.7;
      vinpalaceGlass.emissiveIntensity = 0.12 + nightFactor * 0.45;
      triBillboard.emissiveIntensity = 0.42 + nightFactor * 0.75;
      bridgeRedSteel.emissiveIntensity = 0.08 + nightFactor * 0.35;
    },
    dispose() {
      allMaterials.forEach((m) => m.dispose());
      allTextures.forEach((t) => t.dispose());
    },
  };
}
