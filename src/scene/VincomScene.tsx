import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import type { FpsTouchBridge } from '../components/FpsOverlay';
import { buildBridgeAndPlaza, BridgeAndPlazaResult } from './buildBridgeAndPlaza';
import { buildOceanCityDistrict, DistrictBuildResult } from './buildDistrict';
import { buildVincomMall, MallBuildResult } from './buildMall';
import { buildMetro, MetroBuildResult } from './buildMetro';
import { pickSafeSpawnForPreset } from './fpsCollision';
import { FpsController } from './fpsController';
import { createSceneMaterials, SceneMaterials } from './materials';
import {
  CAMERA_PRESETS,
  CameraPresetId,
  LANDMARK_PRESETS,
  LightingMode,
} from './presets';
import { FacadeTheme } from './textures';

export interface SelectedLandmark {
  title: string;
  subtitle: string;
}

interface VincomSceneProps {
  activePreset: CameraPresetId;
  presetNonce: number;
  lightingMode: LightingMode;
  facadeTheme: FacadeTheme;
  trafficEnabled: boolean;
  autoRotate: boolean;
  fpsMode: boolean;
  touchBridgeRef: React.MutableRefObject<FpsTouchBridge | null>;
  onPointerLockChange: (locked: boolean) => void;
  onExitFps: () => void;
  onSelectLandmark: (info: SelectedLandmark | null, presetId?: CameraPresetId) => void;
}

// Pre-allocated math helpers outside render loop (zero GC)
const _targetPos = new THREE.Vector3();
const _targetLook = new THREE.Vector3();
const _fpsForward = new THREE.Vector3();
const _mouse = new THREE.Vector2();

function detectSoftwareWebGL(): boolean {
  try {
    const probeCanvas = document.createElement('canvas');
    const gl = probeCanvas.getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export function VincomScene({
  activePreset,
  presetNonce,
  lightingMode,
  facadeTheme,
  trafficEnabled,
  autoRotate,
  fpsMode,
  touchBridgeRef,
  onPointerLockChange,
  onExitFps,
  onSelectLandmark,
}: VincomSceneProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [contextLost, setContextLost] = useState(false);

  // Refs to synchronize React props into WebGL scene without tearing down canvas
  const sceneControllersRef = useRef<{
    materials: SceneMaterials;
    bridgePlaza: BridgeAndPlazaResult;
    district: DistrictBuildResult;
    controls: OrbitControls;
    camera: THREE.PerspectiveCamera;
    fps: FpsController;
    applyLighting: (mode: LightingMode) => void;
    transitionTo: (presetId: CameraPresetId) => void;
    cancelTransition: () => void;
    activePreset: CameraPresetId;
    trafficEnabled: boolean;
    autoRotate: boolean;
  } | null>(null);

  const onSelectLandmarkRef = useRef(onSelectLandmark);
  onSelectLandmarkRef.current = onSelectLandmark;
  const onPointerLockChangeRef = useRef(onPointerLockChange);
  onPointerLockChangeRef.current = onPointerLockChange;
  const onExitFpsRef = useRef(onExitFps);
  onExitFpsRef.current = onExitFps;

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareWebGL();
    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';

    container.appendChild(renderer.domElement);

    const handleContextLost = (e: Event) => {
      e.preventDefault();
      if (sceneControllersRef.current?.fps.isActive()) {
        sceneControllersRef.current.fps.exit();
        onExitFpsRef.current();
      }
      setContextLost(true);
    };
    const handleContextRestored = () => {
      setContextLost(false);
    };
    renderer.domElement.addEventListener('webglcontextlost', handleContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', handleContextRestored);

    const scene = new THREE.Scene();
    const skyColor = new THREE.Color('#c7ddf0');
    scene.background = skyColor;
    scene.fog = new THREE.FogExp2('#c7ddf0', 0.0028);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTex = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmremGenerator.dispose();

    const camera = new THREE.PerspectiveCamera(
      46,
      container.clientWidth / container.clientHeight,
      0.25,
      900
    );
    const initialPreset = CAMERA_PRESETS[0];
    camera.position.set(...initialPreset.position);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(...initialPreset.target);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.minDistance = 2.5;
    controls.maxDistance = 240;
    controls.maxPolarAngle = Math.PI * 0.485;
    controls.minPolarAngle = 0.05;
    controls.autoRotate = false;
    controls.autoRotateSpeed = 0.55;
    controls.update();

    // 3-Point Warm/Cool Architectural Lighting Rig
    const hemiLight = new THREE.HemisphereLight('#b9dcff', '#5d6b58', 0.72);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight('#fff2dc', 1.85);
    keyLight.position.set(75, 95, 70);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(2048, 2048);
    keyLight.shadow.camera.near = 10;
    keyLight.shadow.camera.far = 320;
    const d = 125;
    keyLight.shadow.camera.left = -d;
    keyLight.shadow.camera.right = d;
    keyLight.shadow.camera.top = d;
    keyLight.shadow.camera.bottom = -d;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.025;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight('#93c5fd', 0.55);
    rimLight.position.set(-80, 45, -75);
    scene.add(rimLight);

    // Build Procedural Materials & 3D Architectural Subsystems
    const maxAnisotropy = renderer.capabilities.getMaxAnisotropy();
    const materials = createSceneMaterials(maxAnisotropy, isSoftwareGl, facadeTheme);
    const mall: MallBuildResult = buildVincomMall(materials, maxAnisotropy);
    const bridgePlaza: BridgeAndPlazaResult = buildBridgeAndPlaza(materials, facadeTheme);
    const district: DistrictBuildResult = buildOceanCityDistrict(materials, maxAnisotropy);
    const metro: MetroBuildResult = buildMetro(materials, maxAnisotropy, isSoftwareGl);

    scene.add(district.group);
    scene.add(bridgePlaza.group);
    scene.add(mall.group);
    scene.add(metro.group);

    const interactables = [
      ...mall.interactables,
      ...bridgePlaza.interactables,
      ...district.interactables,
      ...metro.interactables,
    ];

    // Lighting Mode Switcher
    const applyLighting = (mode: LightingMode) => {
      if (mode === 'day') {
        skyColor.set('#c7ddf0');
        scene.background = skyColor;
        (scene.fog as THREE.FogExp2).color.copy(skyColor);
        (scene.fog as THREE.FogExp2).density = 0.0026;
        keyLight.color.set('#fff3de');
        keyLight.intensity = 1.9;
        keyLight.position.set(75, 95, 70);
        hemiLight.color.set('#bae0ff');
        hemiLight.groundColor.set('#5e6d58');
        hemiLight.intensity = 0.72;
        rimLight.color.set('#93c5fd');
        rimLight.intensity = 0.52;
        renderer.toneMappingExposure = 1.08;
        materials.setNightEmissive(0);
        bridgePlaza.setNightFactor(0);
        metro.setNightFactor(0);
      } else if (mode === 'golden') {
        skyColor.set('#e8b896');
        scene.background = skyColor;
        (scene.fog as THREE.FogExp2).color.copy(skyColor);
        (scene.fog as THREE.FogExp2).density = 0.0032;
        keyLight.color.set('#ffb469');
        keyLight.intensity = 2.15;
        keyLight.position.set(-95, 28, 65);
        hemiLight.color.set('#94a3b8');
        hemiLight.groundColor.set('#4c3d35');
        hemiLight.intensity = 0.62;
        rimLight.color.set('#7dd3fc');
        rimLight.intensity = 0.58;
        renderer.toneMappingExposure = 1.04;
        materials.setNightEmissive(0.48);
        bridgePlaza.setNightFactor(0.55);
        metro.setNightFactor(0.55);
      } else {
        skyColor.set('#0e1a2b');
        scene.background = skyColor;
        (scene.fog as THREE.FogExp2).color.copy(skyColor);
        (scene.fog as THREE.FogExp2).density = 0.0036;
        keyLight.color.set('#7aa6db');
        keyLight.intensity = 0.72;
        keyLight.position.set(-55, 75, 65);
        hemiLight.color.set('#223a5e');
        hemiLight.groundColor.set('#141c29');
        hemiLight.intensity = 0.45;
        rimLight.color.set('#38bdf8');
        rimLight.intensity = 0.48;
        renderer.toneMappingExposure = 1.15;
        materials.setNightEmissive(1.0);
        bridgePlaza.setNightFactor(1.0);
        metro.setNightFactor(1.0);
      }
    };

    applyLighting(lightingMode);

    // Pre-warm shaders on GPU devices
    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // Smooth camera preset transition state
    let isTransitioning = false;
    const transitionTo = (presetId: CameraPresetId) => {
      const preset = CAMERA_PRESETS.find((p) => p.id === presetId);
      if (!preset) return;
      _targetPos.set(...preset.position);
      _targetLook.set(...preset.target);
      isTransitioning = true;
    };

    const cancelTransition = () => {
      isTransitioning = false;
    };
    controls.addEventListener('start', cancelTransition);

    // Raycasting for clicking landmarks (distinguish click from drag)
    const raycaster = new THREE.Raycaster();
    let pointerDownX = 0;
    let pointerDownY = 0;

    const fps = new FpsController(camera, renderer.domElement, {
      onPointerLockChange: (locked) => onPointerLockChangeRef.current(locked),
      onRequestExitFps: () => onExitFpsRef.current(),
    });

    touchBridgeRef.current = {
      setMove: (x, z) => fps.setVirtualMove(x, z),
      lookDelta: (dx, dy) => fps.applyTouchLookDelta(dx, dy),
      requestLock: () => fps.tryRequestPointerLock(),
    };

    const handlePointerDown = (e: PointerEvent) => {
      pointerDownX = e.clientX;
      pointerDownY = e.clientY;
    };

    const handlePointerUp = (e: PointerEvent) => {
      if (fps.isActive()) return; // Do not jump Orbit presets or trigger popups while walking
      const dist = Math.hypot(e.clientX - pointerDownX, e.clientY - pointerDownY);
      if (dist > 6) return; // Dragging orbit controls, not a click

      const rect = renderer.domElement.getBoundingClientRect();
      _mouse.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      _mouse.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

      raycaster.setFromCamera(_mouse, camera);
      const hits = raycaster.intersectObjects(interactables, false);
      if (hits.length > 0) {
        const hitObj = hits[0].object;
        const { landmarkId, title, subtitle } = hitObj.userData as {
          landmarkId?: string;
          title?: string;
          subtitle?: string;
        };
        if (title && subtitle) {
          const pId = landmarkId ? LANDMARK_PRESETS[landmarkId] : undefined;
          onSelectLandmarkRef.current({ title, subtitle }, pId);
        }
      }
    };

    renderer.domElement.addEventListener('pointerdown', handlePointerDown);
    renderer.domElement.addEventListener('pointerup', handlePointerUp);

    sceneControllersRef.current = {
      materials,
      bridgePlaza,
      district,
      controls,
      camera,
      fps,
      applyLighting,
      transitionTo,
      cancelTransition,
      activePreset,
      trafficEnabled,
      autoRotate,
    };

    // Resize listener
    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth;
      const h = container.clientHeight;
      if (w === 0 || h === 0) return;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', handleResize);

    // Animation loop (paced via afterDraw on Software WebGL, rAF on GPU)
    let frameId = 0;
    let disposed = false;
    let lastTime = performance.now();

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    function tick() {
      if (disposed) return;
      const now = performance.now();
      const delta = Math.min((now - lastTime) / 1000, 0.1);
      lastTime = now;

      const ctrl = sceneControllersRef.current;

      if (ctrl?.trafficEnabled) {
        district.updateTraffic(delta);
      }

      if (fps.isActive()) {
        fps.update(delta);
      } else {
        if (isTransitioning) {
          camera.position.x = THREE.MathUtils.damp(camera.position.x, _targetPos.x, 4.8, delta);
          camera.position.y = THREE.MathUtils.damp(camera.position.y, _targetPos.y, 4.8, delta);
          camera.position.z = THREE.MathUtils.damp(camera.position.z, _targetPos.z, 4.8, delta);

          controls.target.x = THREE.MathUtils.damp(controls.target.x, _targetLook.x, 5.2, delta);
          controls.target.y = THREE.MathUtils.damp(controls.target.y, _targetLook.y, 5.2, delta);
          controls.target.z = THREE.MathUtils.damp(controls.target.z, _targetLook.z, 5.2, delta);

          if (
            camera.position.distanceTo(_targetPos) < 0.25 &&
            controls.target.distanceTo(_targetLook) < 0.25
          ) {
            camera.position.copy(_targetPos);
            controls.target.copy(_targetLook);
            isTransitioning = false;
          }
        }

        controls.maxPolarAngle = controls.target.y < -0.5 ? Math.PI * 0.72 : Math.PI * 0.485;
        controls.autoRotate = Boolean(!isSoftwareGl && ctrl?.autoRotate && !isTransitioning);
        controls.update();
      }
      renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    }

    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('resize', handleResize);
      controls.removeEventListener('start', cancelTransition);
      renderer.domElement.removeEventListener('pointerdown', handlePointerDown);
      renderer.domElement.removeEventListener('pointerup', handlePointerUp);
      renderer.domElement.removeEventListener('webglcontextlost', handleContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', handleContextRestored);

      touchBridgeRef.current = null;
      fps.dispose();
      controls.dispose();
      metro.dispose();
      mall.dispose();
      bridgePlaza.dispose();
      district.dispose();
      materials.dispose();
      envTex.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
      sceneControllersRef.current = null;
    };
    // Initialize WebGL scene once on mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Synchronize React props cleanly without re-creating WebGL context
  useEffect(() => {
    const ctrl = sceneControllersRef.current;
    if (!ctrl) return;
    ctrl.activePreset = activePreset;
    if (!ctrl.fps.isActive()) {
      ctrl.transitionTo(activePreset);
    }
  }, [activePreset, presetNonce]);

  useEffect(() => {
    const ctrl = sceneControllersRef.current;
    if (!ctrl) return;
    if (fpsMode) {
      ctrl.cancelTransition();
      ctrl.controls.enabled = false;
      ctrl.controls.autoRotate = false;
      const spawn = pickSafeSpawnForPreset(ctrl.activePreset, ctrl.controls.target.y);
      const isCoarseOnly =
        typeof window !== 'undefined' &&
        Boolean(
          window.matchMedia?.('(pointer: coarse)').matches &&
            !window.matchMedia?.('(hover: hover)').matches
        );
      ctrl.fps.enter(spawn, !isCoarseOnly);
    } else if (ctrl.fps.isActive()) {
      ctrl.camera.getWorldDirection(_fpsForward);
      ctrl.fps.exit();
      ctrl.camera.rotation.order = 'XYZ';
      ctrl.controls.target.copy(ctrl.camera.position).addScaledVector(_fpsForward, 9.0);
      ctrl.controls.target.y = Math.max(-11.4, ctrl.controls.target.y - 0.6);
      ctrl.controls.enabled = true;
      ctrl.controls.update();
    }
  }, [fpsMode]);

  useEffect(() => {
    sceneControllersRef.current?.applyLighting(lightingMode);
  }, [lightingMode]);

  useEffect(() => {
    sceneControllersRef.current?.materials.updateTheme(facadeTheme);
    sceneControllersRef.current?.bridgePlaza.setTheme(facadeTheme);
  }, [facadeTheme]);

  useEffect(() => {
    if (sceneControllersRef.current) {
      sceneControllersRef.current.trafficEnabled = trafficEnabled;
      sceneControllersRef.current.district.setTrafficVisible(trafficEnabled);
    }
  }, [trafficEnabled]);

  useEffect(() => {
    if (sceneControllersRef.current) {
      sceneControllersRef.current.autoRotate = autoRotate;
    }
  }, [autoRotate]);

  return (
    <div className="relative w-full h-full bg-slate-950">
      <div ref={mountRef} className="w-full h-full" />
      {contextLost && (
        <div className="absolute inset-0 flex items-center justify-center bg-slate-950/90 text-slate-200 z-20">
          <p className="text-sm font-medium">
            Đang khôi phục trình kết xuất đồ họa 3D...
          </p>
        </div>
      )}
    </div>
  );
}
