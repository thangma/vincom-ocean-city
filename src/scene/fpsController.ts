import * as THREE from 'three';
import { FpsWorldCollider, FpsSpawnZone, PLAYER_EYE_HEIGHT } from './fpsCollision';

const _forward = new THREE.Vector3();
const _right = new THREE.Vector3();
const _wishDir = new THREE.Vector3();

const WALK_SPEED = 7.2; // m/s
const SPRINT_SPEED = 12.0; // m/s
const MAX_STEP_DIST = 0.22; // sub-stepping prevents tunneling during sprinting or low FPS
const PITCH_LIMIT = Math.PI * 0.44;
const LOOK_SENSITIVITY_MOUSE = 0.0022;
const LOOK_SENSITIVITY_TOUCH = 0.0042;

export interface FpsControllerCallbacks {
  onPointerLockChange: (locked: boolean) => void;
  onRequestExitFps: () => void;
}

export class FpsController {
  private readonly camera: THREE.PerspectiveCamera;
  private readonly domElement: HTMLElement;
  private readonly collider: FpsWorldCollider;
  private readonly callbacks: FpsControllerCallbacks;

  private enabled = false;
  private pointerLocked = false;
  private isDraggingFallback = false;
  private lastDragX = 0;
  private lastDragY = 0;

  private yaw = 0;
  private pitch = 0;
  private footY = 0.14;
  private readonly position = new THREE.Vector3();
  private readonly velocity = new THREE.Vector3();

  // Keyboard & virtual joystick input state
  private readonly keys = {
    forward: false,
    backward: false,
    left: false,
    right: false,
    sprint: false,
  };
  private joyX = 0;
  private joyZ = 0;

  constructor(
    camera: THREE.PerspectiveCamera,
    domElement: HTMLElement,
    callbacks: FpsControllerCallbacks
  ) {
    this.camera = camera;
    this.domElement = domElement;
    this.collider = new FpsWorldCollider();
    this.callbacks = callbacks;

    this.handleKeyDown = this.handleKeyDown.bind(this);
    this.handleKeyUp = this.handleKeyUp.bind(this);
    this.handleMouseMove = this.handleMouseMove.bind(this);
    this.handlePointerDown = this.handlePointerDown.bind(this);
    this.handlePointerMove = this.handlePointerMove.bind(this);
    this.handlePointerUp = this.handlePointerUp.bind(this);
    this.handlePointerLockChange = this.handlePointerLockChange.bind(this);
    this.handlePointerLockError = this.handlePointerLockError.bind(this);
    this.handleWindowBlur = this.handleWindowBlur.bind(this);
    this.handleVisibilityChange = this.handleVisibilityChange.bind(this);
  }

  public isActive(): boolean {
    return this.enabled;
  }

  public enter(spawn: FpsSpawnZone, requestLock: boolean): void {
    this.enabled = true;
    this.stopMovement();

    this.position.set(spawn.position[0], spawn.position[1], spawn.position[2]);
    this.footY = spawn.position[1] - PLAYER_EYE_HEIGHT;
    this.yaw = spawn.yaw;
    this.pitch = THREE.MathUtils.clamp(spawn.pitch, -PITCH_LIMIT, PITCH_LIMIT);

    // Ensure initial spawn is clean against colliders
    this.collider.resolveHorizontalCollision(this.position, this.footY);
    this.applyCameraTransform();

    this.attachListeners();
    if (requestLock) {
      this.tryRequestPointerLock();
    }
  }

  public exit(): void {
    if (!this.enabled) return;
    this.enabled = false;
    this.stopMovement();
    this.isDraggingFallback = false;
    this.detachListeners();

    if (document.pointerLockElement === this.domElement) {
      try {
        document.exitPointerLock();
      } catch {
        // Ignore if already unlocked
      }
    }
    this.pointerLocked = false;
    this.callbacks.onPointerLockChange(false);
  }

  public tryRequestPointerLock(): void {
    if (!this.enabled || typeof this.domElement.requestPointerLock !== 'function') return;
    try {
      const maybePromise = this.domElement.requestPointerLock() as unknown as Promise<void> | undefined;
      if (maybePromise && typeof maybePromise.catch === 'function') {
        maybePromise.catch(() => {
          // Fallback drag-look stays active if browser/iframe blocks PointerLock
        });
      }
    } catch {
      // Fallback drag-look stays active
    }
  }

  public setVirtualMove(x: number, z: number): void {
    this.joyX = THREE.MathUtils.clamp(x, -1, 1);
    this.joyZ = THREE.MathUtils.clamp(z, -1, 1);
  }

  public applyTouchLookDelta(dx: number, dy: number): void {
    if (!this.enabled) return;
    this.yaw -= dx * LOOK_SENSITIVITY_TOUCH;
    this.pitch = THREE.MathUtils.clamp(
      this.pitch - dy * LOOK_SENSITIVITY_TOUCH,
      -PITCH_LIMIT,
      PITCH_LIMIT
    );
  }

  public stopMovement(): void {
    this.keys.forward = false;
    this.keys.backward = false;
    this.keys.left = false;
    this.keys.right = false;
    this.keys.sprint = false;
    this.joyX = 0;
    this.joyZ = 0;
    this.velocity.set(0, 0, 0);
  }

  public update(delta: number): void {
    if (!this.enabled) return;

    const dt = Math.min(delta, 0.08);
    const kbForward = (this.keys.forward ? 1 : 0) - (this.keys.backward ? 1 : 0);
    const kbRight = (this.keys.right ? 1 : 0) - (this.keys.left ? 1 : 0);

    const inputForward = THREE.MathUtils.clamp(kbForward + this.joyZ, -1, 1);
    const inputRight = THREE.MathUtils.clamp(kbRight + this.joyX, -1, 1);

    // Build horizontal basis vectors from current camera yaw
    _forward.set(-Math.sin(this.yaw), 0, -Math.cos(this.yaw));
    _right.set(Math.cos(this.yaw), 0, -Math.sin(this.yaw));

    _wishDir.set(0, 0, 0);
    _wishDir.addScaledVector(_forward, inputForward);
    _wishDir.addScaledVector(_right, inputRight);

    const lenSq = _wishDir.lengthSq();
    if (lenSq > 1e-5) {
      const mag = Math.min(1, Math.sqrt(lenSq));
      _wishDir.normalize().multiplyScalar(mag);
    }

    const speed = this.keys.sprint ? SPRINT_SPEED : WALK_SPEED;
    const targetVx = _wishDir.x * speed;
    const targetVz = _wishDir.z * speed;

    const dampingLambda = lenSq > 1e-5 ? 14 : 12;
    this.velocity.x = THREE.MathUtils.damp(this.velocity.x, targetVx, dampingLambda, dt);
    this.velocity.z = THREE.MathUtils.damp(this.velocity.z, targetVz, dampingLambda, dt);

    const moveDx = this.velocity.x * dt;
    const moveDz = this.velocity.z * dt;
    const totalMove = Math.hypot(moveDx, moveDz);

    if (totalMove > 1e-5) {
      const steps = Math.max(1, Math.ceil(totalMove / MAX_STEP_DIST));
      const stepDx = moveDx / steps;
      const stepDz = moveDz / steps;

      for (let s = 0; s < steps; s++) {
        this.position.x += stepDx;
        this.position.z += stepDz;
        this.collider.resolveHorizontalCollision(this.position, this.footY);
        const targetFloorY = this.collider.resolveFloorHeight(
          this.position.x,
          this.position.z,
          this.footY
        );
        this.footY = THREE.MathUtils.damp(this.footY, targetFloorY, 20, dt / steps);
      }
    } else {
      const targetFloorY = this.collider.resolveFloorHeight(
        this.position.x,
        this.position.z,
        this.footY
      );
      this.footY = THREE.MathUtils.damp(this.footY, targetFloorY, 16, dt);
    }

    this.position.y = this.footY + PLAYER_EYE_HEIGHT;
    this.applyCameraTransform();
  }

  public dispose(): void {
    this.exit();
  }

  private applyCameraTransform(): void {
    this.camera.position.copy(this.position);
    this.camera.rotation.order = 'YXZ';
    this.camera.rotation.y = this.yaw;
    this.camera.rotation.x = this.pitch;
    this.camera.rotation.z = 0;
  }

  private attachListeners(): void {
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
    window.addEventListener('blur', this.handleWindowBlur);
    document.addEventListener('visibilitychange', this.handleVisibilityChange);
    document.addEventListener('mousemove', this.handleMouseMove);
    document.addEventListener('pointerlockchange', this.handlePointerLockChange);
    document.addEventListener('pointerlockerror', this.handlePointerLockError);
    this.domElement.addEventListener('pointerdown', this.handlePointerDown);
    window.addEventListener('pointermove', this.handlePointerMove);
    window.addEventListener('pointerup', this.handlePointerUp);
  }

  private detachListeners(): void {
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    window.removeEventListener('blur', this.handleWindowBlur);
    document.removeEventListener('visibilitychange', this.handleVisibilityChange);
    document.removeEventListener('mousemove', this.handleMouseMove);
    document.removeEventListener('pointerlockchange', this.handlePointerLockChange);
    document.removeEventListener('pointerlockerror', this.handlePointerLockError);
    this.domElement.removeEventListener('pointerdown', this.handlePointerDown);
    window.removeEventListener('pointermove', this.handlePointerMove);
    window.removeEventListener('pointerup', this.handlePointerUp);
  }

  private handleKeyDown(e: KeyboardEvent): void {
    if (!this.enabled) return;

    switch (e.code) {
      case 'KeyW':
      case 'ArrowUp':
        this.keys.forward = true;
        break;
      case 'KeyS':
      case 'ArrowDown':
        this.keys.backward = true;
        break;
      case 'KeyA':
      case 'ArrowLeft':
        this.keys.left = true;
        break;
      case 'KeyD':
      case 'ArrowRight':
        this.keys.right = true;
        break;
      case 'ShiftLeft':
      case 'ShiftRight':
        this.keys.sprint = true;
        break;
      case 'Escape':
        if (!this.pointerLocked) {
          this.callbacks.onRequestExitFps();
        }
        break;
      default:
        break;
    }
  }

  private handleKeyUp(e: KeyboardEvent): void {
    switch (e.code) {
      case 'KeyW':
      case 'ArrowUp':
        this.keys.forward = false;
        break;
      case 'KeyS':
      case 'ArrowDown':
        this.keys.backward = false;
        break;
      case 'KeyA':
      case 'ArrowLeft':
        this.keys.left = false;
        break;
      case 'KeyD':
      case 'ArrowRight':
        this.keys.right = false;
        break;
      case 'ShiftLeft':
      case 'ShiftRight':
        this.keys.sprint = false;
        break;
      default:
        break;
    }
  }

  private handleMouseMove(e: MouseEvent): void {
    if (!this.enabled || !this.pointerLocked) return;
    this.yaw -= e.movementX * LOOK_SENSITIVITY_MOUSE;
    this.pitch = THREE.MathUtils.clamp(
      this.pitch - e.movementY * LOOK_SENSITIVITY_MOUSE,
      -PITCH_LIMIT,
      PITCH_LIMIT
    );
  }

  private handlePointerDown(e: PointerEvent): void {
    if (!this.enabled) return;
    if (e.pointerType === 'mouse' && e.button === 0) {
      if (!this.pointerLocked) {
        this.tryRequestPointerLock();
        this.isDraggingFallback = true;
        this.lastDragX = e.clientX;
        this.lastDragY = e.clientY;
      }
    }
  }

  private handlePointerMove(e: PointerEvent): void {
    if (!this.enabled || this.pointerLocked || !this.isDraggingFallback) return;
    if (e.pointerType !== 'mouse') return;
    const dx = e.clientX - this.lastDragX;
    const dy = e.clientY - this.lastDragY;
    this.lastDragX = e.clientX;
    this.lastDragY = e.clientY;
    this.yaw -= dx * LOOK_SENSITIVITY_MOUSE * 1.4;
    this.pitch = THREE.MathUtils.clamp(
      this.pitch - dy * LOOK_SENSITIVITY_MOUSE * 1.4,
      -PITCH_LIMIT,
      PITCH_LIMIT
    );
  }

  private handlePointerUp(): void {
    this.isDraggingFallback = false;
  }

  private handlePointerLockChange(): void {
    const locked = document.pointerLockElement === this.domElement;
    this.pointerLocked = locked;
    if (!locked) {
      this.stopMovement();
      this.isDraggingFallback = false;
    }
    this.callbacks.onPointerLockChange(locked);
  }

  private handlePointerLockError(): void {
    this.pointerLocked = false;
    this.callbacks.onPointerLockChange(false);
  }

  private handleWindowBlur(): void {
    if (!this.enabled) return;
    this.stopMovement();
    this.isDraggingFallback = false;
  }

  private handleVisibilityChange(): void {
    if (!this.enabled) return;
    if (document.hidden) {
      this.stopMovement();
      this.isDraggingFallback = false;
    }
  }
}
