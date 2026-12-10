import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Camera,
  Car,
  ChevronDown,
  ChevronUp,
  Footprints,
  Images,
  Moon,
  RotateCw,
  Sparkles,
  Sun,
  Sunset,
  X,
} from 'lucide-react';
import { FpsOverlay, FpsTouchBridge } from './components/FpsOverlay';
import { REFERENCE_VIEWS, ReferenceViewItem } from './data/referenceViews';
import { CAMERA_PRESETS, CameraPresetId, LightingMode } from './scene/presets';
import { FacadeTheme } from './scene/textures';
import { SelectedLandmark, VincomScene } from './scene/VincomScene';

export default function App() {
  const [activePreset, setActivePreset] = useState<CameraPresetId>('overview');
  const [presetNonce, setPresetNonce] = useState<number>(0);
  const [lightingMode, setLightingMode] = useState<LightingMode>('day');
  const [facadeTheme, setFacadeTheme] = useState<FacadeTheme>('upbeat');
  const [trafficEnabled, setTrafficEnabled] = useState<boolean>(true);
  const [autoRotate, setAutoRotate] = useState<boolean>(false);
  const [fpsMode, setFpsMode] = useState<boolean>(false);
  const [pointerLocked, setPointerLocked] = useState<boolean>(false);
  const [hudCollapsed, setHudCollapsed] = useState<boolean>(false);
  const [showGallery, setShowGallery] = useState<boolean>(false);
  const [selectedLandmark, setSelectedLandmark] = useState<SelectedLandmark | null>(null);
  const fpsTouchBridgeRef = useRef<FpsTouchBridge | null>(null);

  const handleExitFps = useCallback(() => {
    setFpsMode(false);
    setPointerLocked(false);
  }, []);

  // Keyboard shortcut 'H' to toggle HUD Zen Mode (disabled during FPS walk)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (fpsMode) return;
      if (e.key === 'h' || e.key === 'H') {
        setHudCollapsed((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [fpsMode]);

  const handleSelectLandmark = (
    info: SelectedLandmark | null,
    presetId?: CameraPresetId
  ) => {
    setSelectedLandmark(info);
    if (presetId) {
      setActivePreset(presetId);
      setPresetNonce((n) => n + 1);
    }
  };

  const handlePickReferenceView = (item: ReferenceViewItem) => {
    setActivePreset(item.presetId);
    setPresetNonce((n) => n + 1);
    if (item.lightingMode) setLightingMode(item.lightingMode);
    if (item.facadeTheme) setFacadeTheme(item.facadeTheme);
    setShowGallery(false);
  };

  return (
    <main className="relative w-screen h-screen overflow-hidden bg-slate-950">
      {/* Unobstructed 100% 3D Scene Viewport */}
      <VincomScene
        activePreset={activePreset}
        presetNonce={presetNonce}
        lightingMode={lightingMode}
        facadeTheme={facadeTheme}
        trafficEnabled={trafficEnabled}
        autoRotate={autoRotate}
        fpsMode={fpsMode}
        touchBridgeRef={fpsTouchBridgeRef}
        onPointerLockChange={setPointerLocked}
        onExitFps={handleExitFps}
        onSelectLandmark={handleSelectLandmark}
      />

      <FpsOverlay
        fpsMode={fpsMode}
        pointerLocked={pointerLocked}
        touchBridgeRef={fpsTouchBridgeRef}
        onExitFps={handleExitFps}
      />

      {/* Minimal Top-Left Architectural Title & Metadata (Zero-Pill Unboxed Text) */}
      <header className="pointer-events-none absolute top-5 left-6 z-10 max-w-md">
        <div className="pointer-events-auto inline-block rounded-xl bg-slate-950/85 border border-white/10 px-4 py-2.5 shadow-lg">
          <h1 className="text-base font-semibold tracking-tight text-slate-50 leading-snug">
            Vincom Mega Mall Ocean City
          </h1>
          <div className="mt-0.5 flex items-center gap-2 text-xs text-slate-300">
            <span>Mô hình kiến trúc 3D</span>
            <span aria-hidden="true">·</span>
            <span>VinPalace &amp; Cầu Sóng Đỏ</span>
          </div>
        </div>
      </header>

      {/* Selected Landmark Inspection Strip (appears cleanly above bottom dock when clicked) */}
      {selectedLandmark && !hudCollapsed && !fpsMode && (
        <div className="pointer-events-auto absolute bottom-32 left-1/2 -translate-x-1/2 z-10 w-[min(560px,90vw)] rounded-xl bg-slate-950/92 border border-amber-400/35 px-4 py-2.5 shadow-xl flex items-start justify-between gap-4">
          <div className="min-w-0">
            <p className="text-sm font-semibold text-amber-300 truncate">
              {selectedLandmark.title}
            </p>
            <p className="text-xs text-slate-200 mt-0.5 leading-relaxed">
              {selectedLandmark.subtitle}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setSelectedLandmark(null)}
            aria-label="Đóng thông tin khu vực"
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition-colors shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Unified Collapsible Bottom Control Dock (Hidden in FPS Walk Mode) */}
      {!fpsMode && (
      <div
        className={`fixed bottom-5 left-1/2 -translate-x-1/2 z-10 w-[min(940px,94vw)] transition-transform duration-300 ease-out ${
          hudCollapsed ? 'translate-y-[calc(100%+20px)]' : 'translate-y-0'
        }`}
      >
        {/* Collapse / Expand Toggle Handle */}
        <div className="flex justify-center mb-1.5">
          <button
            type="button"
            onClick={() => setHudCollapsed((c) => !c)}
            className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-t-lg text-xs font-medium bg-slate-950/90 text-slate-200 border border-b-0 border-white/15 hover:bg-slate-900 hover:text-white transition-colors ${
              hudCollapsed ? '-translate-y-10 rounded-b-lg border-b shadow-lg' : ''
            }`}
          >
            {hudCollapsed ? (
              <>
                <ChevronUp className="w-3.5 h-3.5" />
                <span>Hiện điều khiển (H)</span>
              </>
            ) : (
              <>
                <ChevronDown className="w-3.5 h-3.5" />
                <span>Ẩn điều khiển</span>
              </>
            )}
          </button>
        </div>

        {/* Main Dock Panel */}
        <div className="rounded-2xl bg-slate-950/90 border border-white/12 px-4 py-3 shadow-2xl flex flex-col gap-2.5">
          {/* Row 1: Camera Presets matching real-world reference angles */}
          <div className="flex items-center gap-2 overflow-x-auto pb-0.5">
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-400 whitespace-nowrap shrink-0 pr-1">
              <Camera className="w-3.5 h-3.5" />
              Góc nhìn
            </span>
            <div className="flex items-center gap-1.5">
              {CAMERA_PRESETS.map((preset) => {
                const isActive = activePreset === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => {
                      setActivePreset(preset.id);
                      setPresetNonce((n) => n + 1);
                    }}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                      isActive
                        ? 'bg-amber-500 text-slate-950'
                        : 'bg-slate-800/90 text-slate-200 hover:bg-slate-700 hover:text-white'
                    }`}
                  >
                    {preset.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Hairline Divider */}
          <div className="h-px w-full bg-white/10" />

          {/* Row 2: Lighting, Facade Theme, Traffic & Orbit Controls */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            {/* Lighting Mode Segmented Selector */}
            <div className="flex items-center gap-1 bg-slate-900 p-1 rounded-lg border border-white/10">
              <button
                type="button"
                onClick={() => setLightingMode('day')}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                  lightingMode === 'day'
                    ? 'bg-slate-100 text-slate-950'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                <Sun className="w-3.5 h-3.5" />
                <span>Ban ngày</span>
              </button>
              <button
                type="button"
                onClick={() => setLightingMode('golden')}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                  lightingMode === 'golden'
                    ? 'bg-amber-400 text-slate-950'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                <Sunset className="w-3.5 h-3.5" />
                <span>Hoàng hôn</span>
              </button>
              <button
                type="button"
                onClick={() => setLightingMode('night')}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                  lightingMode === 'night'
                    ? 'bg-sky-400 text-slate-950'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                <Moon className="w-3.5 h-3.5" />
                <span>Buổi tối</span>
              </button>
            </div>

            {/* Secondary Toggles: Facade Theme, Traffic, Auto-Orbit */}
            <div className="flex items-center gap-2 overflow-x-auto">
              <button
                type="button"
                onClick={() =>
                  setFacadeTheme((prev) => (prev === 'upbeat' ? 'tet' : 'upbeat'))
                }
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 border transition-colors ${
                  facadeTheme === 'tet'
                    ? 'bg-rose-600 border-rose-400/50 text-white'
                    : 'bg-slate-800/90 border-white/10 text-slate-200 hover:bg-slate-700'
                }`}
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>
                  {facadeTheme === 'upbeat' ? 'Mặt tiền: Upbeat' : 'Mặt tiền: Lễ hội Tết'}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setTrafficEnabled((prev) => !prev)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 border transition-colors ${
                  trafficEnabled
                    ? 'bg-teal-600/90 border-teal-400/40 text-white'
                    : 'bg-slate-800/90 border-white/10 text-slate-300 hover:bg-slate-700'
                }`}
              >
                <Car className="w-3.5 h-3.5" />
                <span>Xe cộ</span>
              </button>

              <button
                type="button"
                onClick={() => setAutoRotate((prev) => !prev)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 border transition-colors ${
                  autoRotate
                    ? 'bg-amber-500 border-amber-400 text-slate-950'
                    : 'bg-slate-800/90 border-white/10 text-slate-300 hover:bg-slate-700'
                }`}
              >
                <RotateCw className="w-3.5 h-3.5" />
                <span>Tự xoay</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setSelectedLandmark(null);
                  setShowGallery(false);
                  setFpsMode(true);
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 border bg-emerald-600 border-emerald-400/50 text-white hover:bg-emerald-500 transition-colors shadow-sm"
              >
                <Footprints className="w-3.5 h-3.5" />
                <span>Đi dạo FPS</span>
              </button>

              <button
                type="button"
                onClick={() => setShowGallery((prev) => !prev)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 border transition-colors ${
                  showGallery
                    ? 'bg-sky-500 border-sky-400 text-slate-950'
                    : 'bg-slate-800/90 border-white/10 text-slate-200 hover:bg-slate-700'
                }`}
              >
                <Images className="w-3.5 h-3.5" />
                <span>Ảnh gốc (11)</span>
              </button>
            </div>
          </div>
        </div>
      </div>
      )}

      {/* Dismissible Reference Gallery Overlay */}
      {showGallery && (
        <div
          role="dialog"
          aria-label="Thư viện 11 ảnh góc nhìn thực tế Vincom Ocean City"
          className="fixed inset-0 z-30 flex items-center justify-center bg-slate-950/80 p-6"
          onClick={() => setShowGallery(false)}
        >
          <div
            className="w-full max-w-5xl max-h-[84vh] rounded-2xl bg-slate-900 border border-white/15 p-5 shadow-2xl flex flex-col gap-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-4">
              <div>
                <h2 className="text-base font-semibold text-slate-100">
                  11 Ảnh Góc Nhìn Đầu Vào
                </h2>
                <p className="text-xs text-slate-400 mt-0.5">
                  Chọn một ảnh để đưa góc máy 3D đến vị trí đối chiếu tương ứng
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowGallery(false)}
                aria-label="Đóng thư viện ảnh"
                className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 overflow-y-auto pr-1">
              {REFERENCE_VIEWS.map((item, idx) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handlePickReferenceView(item)}
                  className="group text-left rounded-xl overflow-hidden bg-slate-950 border border-white/10 hover:border-amber-400/60 transition-colors flex flex-col"
                >
                  <div className="aspect-video w-full bg-slate-800 overflow-hidden">
                    <img
                      src={item.src}
                      alt={item.title}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
                    />
                  </div>
                  <div className="p-2.5">
                    <p className="text-xs font-medium text-slate-200 line-clamp-2 leading-snug">
                      {idx + 1}. {item.title}
                    </p>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
