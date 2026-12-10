import { useEffect, useRef, useState } from 'react';
import { Footprints, LogOut, MousePointerClick } from 'lucide-react';

export interface FpsTouchBridge {
  setMove: (x: number, z: number) => void;
  lookDelta: (dx: number, dy: number) => void;
  requestLock: () => void;
}

interface FpsOverlayProps {
  fpsMode: boolean;
  pointerLocked: boolean;
  touchBridgeRef: React.MutableRefObject<FpsTouchBridge | null>;
  onExitFps: () => void;
}

export function FpsOverlay({
  fpsMode,
  pointerLocked,
  touchBridgeRef,
  onExitFps,
}: FpsOverlayProps) {
  const [isTouchDevice, setIsTouchDevice] = useState(false);
  const [knobOffset, setKnobOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const joyPointerIdRef = useRef<number | null>(null);
  const joyCenterRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const lookPointerIdRef = useRef<number | null>(null);
  const lookLastPosRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });

  useEffect(() => {
    const checkTouch = () => {
      const coarseOnly =
        typeof window !== 'undefined' &&
        Boolean(
          window.matchMedia?.('(pointer: coarse)').matches &&
            !window.matchMedia?.('(hover: hover)').matches
        );
      setIsTouchDevice(coarseOnly);
    };
    const onFirstTouch = () => setIsTouchDevice(true);
    checkTouch();
    window.addEventListener('resize', checkTouch);
    window.addEventListener('touchstart', onFirstTouch, { passive: true, once: true });
    return () => {
      window.removeEventListener('resize', checkTouch);
      window.removeEventListener('touchstart', onFirstTouch);
    };
  }, []);

  // Reset joystick state cleanly when exiting FPS
  useEffect(() => {
    if (!fpsMode) {
      joyPointerIdRef.current = null;
      lookPointerIdRef.current = null;
      setKnobOffset({ x: 0, y: 0 });
      touchBridgeRef.current?.setMove(0, 0);
    }
  }, [fpsMode, touchBridgeRef]);

  if (!fpsMode) return null;

  const maxJoyRadius = 42;

  const updateJoystick = (clientX: number, clientY: number) => {
    const dx = clientX - joyCenterRef.current.x;
    const dy = clientY - joyCenterRef.current.y;
    const dist = Math.hypot(dx, dy);
    const clamped = Math.min(dist, maxJoyRadius);
    const angle = Math.atan2(dy, dx);
    const ox = Math.cos(angle) * clamped;
    const oy = Math.sin(angle) * clamped;
    setKnobOffset({ x: ox, y: oy });

    const nx = ox / maxJoyRadius;
    const nz = -oy / maxJoyRadius; // screen up (-Y) => forward (+Z)
    touchBridgeRef.current?.setMove(nx, nz);
  };

  const handleJoyPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.stopPropagation();
    setIsTouchDevice(true);
    const rect = e.currentTarget.getBoundingClientRect();
    joyCenterRef.current = {
      x: rect.left + rect.width * 0.5,
      y: rect.top + rect.height * 0.5,
    };
    joyPointerIdRef.current = e.pointerId;
    e.currentTarget.setPointerCapture(e.pointerId);
    updateJoystick(e.clientX, e.clientY);
  };

  const handleJoyPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (joyPointerIdRef.current !== e.pointerId) return;
    e.stopPropagation();
    updateJoystick(e.clientX, e.clientY);
  };

  const handleJoyPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (joyPointerIdRef.current !== e.pointerId) return;
    e.stopPropagation();
    joyPointerIdRef.current = null;
    setKnobOffset({ x: 0, y: 0 });
    touchBridgeRef.current?.setMove(0, 0);
  };

  const handleLookPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'mouse') return;
    e.stopPropagation();
    setIsTouchDevice(true);
    lookPointerIdRef.current = e.pointerId;
    lookLastPosRef.current = { x: e.clientX, y: e.clientY };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handleLookPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (lookPointerIdRef.current !== e.pointerId) return;
    e.stopPropagation();
    const dx = e.clientX - lookLastPosRef.current.x;
    const dy = e.clientY - lookLastPosRef.current.y;
    lookLastPosRef.current = { x: e.clientX, y: e.clientY };
    touchBridgeRef.current?.lookDelta(dx, dy);
  };

  const handleLookPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (lookPointerIdRef.current !== e.pointerId) return;
    e.stopPropagation();
    lookPointerIdRef.current = null;
  };

  return (
    <div className="pointer-events-none fixed inset-0 z-20 select-none">
      {/* Right-half touch look zone (touch only; lets desktop clicks reach canvas directly) */}
      {isTouchDevice && (
        <div
          aria-label="Khu vực vuốt xoay góc nhìn"
          onPointerDown={handleLookPointerDown}
          onPointerMove={handleLookPointerMove}
          onPointerUp={handleLookPointerUp}
          onPointerCancel={handleLookPointerUp}
          className="pointer-events-auto absolute top-20 right-0 bottom-0 left-[42%] touch-none"
        />
      )}

      {/* Subtle Center Crosshair */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 flex items-center justify-center"
      >
        <div className="relative w-4 h-4">
          <span className="absolute top-1/2 left-0 w-1.5 h-[1.5px] -translate-y-1/2 bg-white/85 shadow-[0_0_2px_rgba(0,0,0,0.85)]" />
          <span className="absolute top-1/2 right-0 w-1.5 h-[1.5px] -translate-y-1/2 bg-white/85 shadow-[0_0_2px_rgba(0,0,0,0.85)]" />
          <span className="absolute left-1/2 top-0 h-1.5 w-[1.5px] -translate-x-1/2 bg-white/85 shadow-[0_0_2px_rgba(0,0,0,0.85)]" />
          <span className="absolute left-1/2 bottom-0 h-1.5 w-[1.5px] -translate-x-1/2 bg-white/85 shadow-[0_0_2px_rgba(0,0,0,0.85)]" />
        </div>
      </div>

      {/* Top-Right Compact FPS Exit & Lock Action Strip (Does not cover central view) */}
      <div className="pointer-events-auto fixed top-5 right-6 z-30 flex items-center gap-2.5">
        {!isTouchDevice && !pointerLocked && (
          <button
            type="button"
            onClick={() => touchBridgeRef.current?.requestLock()}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-slate-950/90 border border-emerald-400/50 text-emerald-300 hover:bg-slate-900 hover:text-emerald-200 text-xs font-semibold shadow-lg transition-colors"
          >
            <MousePointerClick className="w-4 h-4" />
            <span>Bấm vào màn hình để khóa chuột</span>
          </button>
        )}

        <button
          type="button"
          onClick={onExitFps}
          className="inline-flex items-center gap-2 min-h-[40px] px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white border border-rose-300/40 text-xs font-semibold shadow-xl transition-colors"
        >
          <LogOut className="w-4 h-4" />
          <span>Thoát đi dạo</span>
        </button>
      </div>

      {/* Bottom-Left Virtual Joystick for Touch Devices */}
      {isTouchDevice && (
        <div
          role="application"
          aria-label="Joystick di chuyển"
          onPointerDown={handleJoyPointerDown}
          onPointerMove={handleJoyPointerMove}
          onPointerUp={handleJoyPointerUp}
          onPointerCancel={handleJoyPointerUp}
          className="pointer-events-auto fixed bottom-8 left-7 z-30 w-28 h-28 rounded-full bg-slate-950/75 border-2 border-white/30 shadow-2xl flex items-center justify-center touch-none"
        >
          <div
            style={{
              transform: `translate(${knobOffset.x}px, ${knobOffset.y}px)`,
            }}
            className="w-11 h-11 rounded-full bg-amber-400/95 border-2 border-white shadow-md pointer-events-none"
          />
        </div>
      )}

      {/* Compact Control Hint Pill at Bottom Center */}
      <div className="pointer-events-none fixed bottom-5 left-1/2 -translate-x-1/2 z-20 max-w-[92vw]">
        <div className="inline-flex items-center gap-2 rounded-xl bg-slate-950/88 border border-white/15 px-4 py-2 text-xs font-medium text-slate-100 shadow-xl whitespace-nowrap">
          <Footprints className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
          {isTouchDevice ? (
            <span>Joystick trái: Di chuyển · Vuốt bên phải: Nhìn quanh</span>
          ) : pointerLocked ? (
            <span>WASD / Mũi tên: Di chuyển · Shift: Chạy nhanh · Chuột: Nhìn · ESC: Mở chuột</span>
          ) : (
            <span>WASD di chuyển · Kéo hoặc bấm màn hình để nhìn · ESC thoát</span>
          )}
        </div>
      </div>
    </div>
  );
}
