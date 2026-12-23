import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { Camera } from 'lucide-react';
import {
  BLUE_PALETTE,
  CubeItem,
  ObstacleItem,
  RobotState,
  ZoneItem,
} from '../types/robot';
import {
  ARM_DIMS,
  computeForwardKinematics,
  lerp,
} from '../engine/kinematics3d';

interface RobotStage3DProps {
  robotState: RobotState;
  cubes: CubeItem[];
  zones: ZoneItem[];
  obstacles: ObstacleItem[];
  isDark: boolean;
}

const DEFAULT_CAMERA_POS = new THREE.Vector3(0, 4.9, 6.9);
const DEFAULT_CAMERA_TARGET = new THREE.Vector3(0, 1.0, 1.05);

function createLabelTexture(
  text: string,
  bgHex: string,
  fgHex: string,
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = bgHex;
  ctx.fillRect(0, 0, 128, 128);

  ctx.strokeStyle = 'rgba(255,255,255,0.28)';
  ctx.lineWidth = 6;
  ctx.strokeRect(8, 8, 112, 112);

  ctx.fillStyle = fgHex;
  ctx.font = 'bold 64px Inter, system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 64, 68);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

export function RobotStage3D({
  robotState,
  cubes,
  zones,
  obstacles,
  isDark,
}: RobotStage3DProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const targetStateRef = useRef<RobotState>(robotState);
  const cubesRef = useRef<CubeItem[]>(cubes);
  const resetCameraFnRef = useRef<(() => void) | null>(null);

  // Refs to dynamic Three.js objects updated when props change
  const sceneRef = useRef<THREE.Scene | null>(null);
  const dynamicGroupRef = useRef<THREE.Group | null>(null);
  const cubeMeshesRef = useRef<Map<string, THREE.Mesh>>(new Map());
  const floorMatRef = useRef<THREE.MeshStandardMaterial | null>(null);

  targetStateRef.current = robotState;
  cubesRef.current = cubes;

  // Initialize Three.js scene once
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(isDark ? 0x0b1220 : 0xf1f5f9);
    sceneRef.current = scene;

    const width = container.clientWidth || 600;
    const height = container.clientHeight || 400;

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 60);
    camera.position.copy(DEFAULT_CAMERA_POS);

    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.copy(DEFAULT_CAMERA_TARGET);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.minDistance = 4.2;
    controls.maxDistance = 12;
    controls.maxPolarAngle = Math.PI / 2 - 0.08;
    controls.minPolarAngle = 0.2;
    controls.enablePan = false;
    controls.update();

    resetCameraFnRef.current = () => {
      camera.position.copy(DEFAULT_CAMERA_POS);
      controls.target.copy(DEFAULT_CAMERA_TARGET);
      controls.update();
    };

    // Lighting
    const hemiLight = new THREE.HemisphereLight(0xe0f2fe, 0x0f172a, 1.05);
    scene.add(hemiLight);

    const dirLight = new THREE.DirectionalLight(0xffffff, 1.25);
    dirLight.position.set(5, 9, 6);
    dirLight.castShadow = true;
    dirLight.shadow.mapSize.set(1024, 1024);
    dirLight.shadow.camera.near = 1;
    dirLight.shadow.camera.far = 25;
    const d = 6;
    dirLight.shadow.camera.left = -d;
    dirLight.shadow.camera.right = d;
    dirLight.shadow.camera.top = d;
    dirLight.shadow.camera.bottom = -d;
    dirLight.shadow.bias = -0.0008;
    scene.add(dirLight);

    const rimLight = new THREE.DirectionalLight(BLUE_PALETTE.light, 0.45);
    rimLight.position.set(-5, 4, -4);
    scene.add(rimLight);

    // Workshop circular platform + subtle grid
    const floorMat = new THREE.MeshStandardMaterial({
      color: isDark ? 0x111c33 : 0xe2e8f0,
      roughness: 0.85,
      metalness: 0.08,
    });
    floorMatRef.current = floorMat;

    const tableGeo = new THREE.CylinderGeometry(4.6, 4.8, 0.22, 64);
    const tableMesh = new THREE.Mesh(tableGeo, floorMat);
    tableMesh.position.set(0, -0.11, 0.7);
    tableMesh.receiveShadow = true;
    scene.add(tableMesh);

    const grid = new THREE.GridHelper(9, 18, 0x2563eb, 0x334155);
    grid.position.set(0, 0.005, 0.7);
    const gridMats = Array.isArray(grid.material) ? grid.material : [grid.material];
    gridMats.forEach((m) => {
      m.transparent = true;
      m.opacity = 0.22;
    });
    scene.add(grid);

    // Subtle work-arc ring showing reachable radius
    const arcGeo = new THREE.RingGeometry(
      ARM_DIMS.workRadius - 0.03,
      ARM_DIMS.workRadius + 0.03,
      64,
      1,
      -Math.PI * 0.42,
      Math.PI * 0.84,
    );
    const arcMat = new THREE.MeshBasicMaterial({
      color: BLUE_PALETTE.light,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.28,
    });
    const arcMesh = new THREE.Mesh(arcGeo, arcMat);
    arcMesh.rotation.x = -Math.PI / 2;
    arcMesh.rotation.z = -Math.PI / 2;
    arcMesh.position.y = 0.012;
    scene.add(arcMesh);

    // Subtle Protractor Degree Markers along outer edge (Servo 1 reference: 30°..150°)
    const tickAngles = [30, 60, 90, 120, 150];
    tickAngles.forEach((servoDeg) => {
      const worldRad = ((servoDeg - 90) * Math.PI) / 180;
      const rTick = ARM_DIMS.workRadius + 0.72;
      const tx = rTick * Math.sin(worldRad);
      const tz = rTick * Math.cos(worldRad);

      const canvas = document.createElement('canvas');
      canvas.width = 128;
      canvas.height = 64;
      const ctx = canvas.getContext('2d')!;
      ctx.fillStyle = 'rgba(125, 211, 252, 0.85)';
      ctx.font = 'bold 34px Inter, monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`${servoDeg}°`, 64, 34);

      const tex = new THREE.CanvasTexture(canvas);
      tex.colorSpace = THREE.SRGBColorSpace;
      const labelMesh = new THREE.Mesh(
        new THREE.PlaneGeometry(0.62, 0.31),
        new THREE.MeshBasicMaterial({ map: tex, transparent: true }),
      );
      labelMesh.rotation.x = -Math.PI / 2;
      labelMesh.position.set(tx, 0.02, tz);
      scene.add(labelMesh);
    });

    // --- 3D ROBOARM HIERARCHY (3 Shades of Blue + Matte Slate) ---
    const matDarkFrame = new THREE.MeshStandardMaterial({
      color: BLUE_PALETTE.dark,
      roughness: 0.42,
      metalness: 0.25,
    });
    const matMidBlue = new THREE.MeshStandardMaterial({
      color: BLUE_PALETTE.mid,
      roughness: 0.35,
      metalness: 0.22,
    });
    const matLightBlue = new THREE.MeshStandardMaterial({
      color: BLUE_PALETTE.light,
      roughness: 0.28,
      metalness: 0.35,
    });
    const matJointMetal = new THREE.MeshStandardMaterial({
      color: 0xcbd5e1,
      roughness: 0.3,
      metalness: 0.7,
    });

    const armRoot = new THREE.Group();
    scene.add(armRoot);

    // Static Base Pedestal
    const baseFoot = new THREE.Mesh(
      new THREE.CylinderGeometry(0.72, 0.85, 0.32, 32),
      matDarkFrame,
    );
    baseFoot.position.y = 0.16;
    baseFoot.castShadow = true;
    baseFoot.receiveShadow = true;
    armRoot.add(baseFoot);

    const baseAccentRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.74, 0.035, 12, 36),
      matLightBlue,
    );
    baseAccentRing.rotation.x = Math.PI / 2;
    baseAccentRing.position.y = 0.32;
    armRoot.add(baseAccentRing);

    // Rotating Turret (Base Yaw)
    const turretGroup = new THREE.Group();
    turretGroup.position.y = 0.32;
    armRoot.add(turretGroup);

    const turretBody = new THREE.Mesh(
      new THREE.CylinderGeometry(0.54, 0.62, 0.53, 28),
      matMidBlue,
    );
    turretBody.position.y = 0.265;
    turretBody.castShadow = true;
    turretGroup.add(turretBody);

    // Shoulder Pivot at y = ARM_DIMS.baseHeight (0.53 above turret)
    const shoulderPivot = new THREE.Group();
    shoulderPivot.position.y = ARM_DIMS.baseHeight - 0.32;
    turretGroup.add(shoulderPivot);

    const shoulderDrum = new THREE.Mesh(
      new THREE.CylinderGeometry(0.28, 0.28, 0.64, 24),
      matJointMetal,
    );
    shoulderDrum.rotation.z = Math.PI / 2;
    shoulderDrum.castShadow = true;
    shoulderPivot.add(shoulderDrum);

    // Upper Arm (dual sleek beams along +Y)
    const upperBeamGeo = new THREE.BoxGeometry(0.14, ARM_DIMS.upperArmLength, 0.24);
    const upperBeamLeft = new THREE.Mesh(upperBeamGeo, matDarkFrame);
    upperBeamLeft.position.set(-0.2, ARM_DIMS.upperArmLength / 2, 0);
    upperBeamLeft.castShadow = true;
    shoulderPivot.add(upperBeamLeft);

    const upperBeamRight = new THREE.Mesh(upperBeamGeo, matDarkFrame);
    upperBeamRight.position.set(0.2, ARM_DIMS.upperArmLength / 2, 0);
    upperBeamRight.castShadow = true;
    shoulderPivot.add(upperBeamRight);

    const upperStripe = new THREE.Mesh(
      new THREE.BoxGeometry(0.28, ARM_DIMS.upperArmLength * 0.62, 0.14),
      matMidBlue,
    );
    upperStripe.position.set(0, ARM_DIMS.upperArmLength / 2, 0);
    upperStripe.castShadow = true;
    shoulderPivot.add(upperStripe);

    // Elbow Pivot at top of upper arm
    const elbowPivot = new THREE.Group();
    elbowPivot.position.y = ARM_DIMS.upperArmLength;
    shoulderPivot.add(elbowPivot);

    const elbowDrum = new THREE.Mesh(
      new THREE.CylinderGeometry(0.22, 0.22, 0.54, 24),
      matJointMetal,
    );
    elbowDrum.rotation.z = Math.PI / 2;
    elbowDrum.castShadow = true;
    elbowPivot.add(elbowDrum);

    // Forearm (along +Y of elbowPivot)
    const forearmMesh = new THREE.Mesh(
      new THREE.BoxGeometry(0.22, ARM_DIMS.forearmLength, 0.2),
      matMidBlue,
    );
    forearmMesh.position.set(0, ARM_DIMS.forearmLength / 2, 0);
    forearmMesh.castShadow = true;
    elbowPivot.add(forearmMesh);

    const forearmTrim = new THREE.Mesh(
      new THREE.BoxGeometry(0.25, ARM_DIMS.forearmLength * 0.5, 0.08),
      matLightBlue,
    );
    forearmTrim.position.set(0, ARM_DIMS.forearmLength * 0.55, 0.09);
    elbowPivot.add(forearmTrim);

    // Wrist Group (kept vertical in world space by counter-rotating X)
    const wristGroup = new THREE.Group();
    wristGroup.position.y = ARM_DIMS.forearmLength;
    elbowPivot.add(wristGroup);

    const wristHub = new THREE.Mesh(
      new THREE.CylinderGeometry(0.16, 0.18, 0.24, 20),
      matDarkFrame,
    );
    wristHub.position.y = -0.12;
    wristHub.castShadow = true;
    wristGroup.add(wristHub);

    const gripperBar = new THREE.Mesh(
      new THREE.BoxGeometry(0.56, 0.1, 0.14),
      matJointMetal,
    );
    gripperBar.position.y = -0.25;
    gripperBar.castShadow = true;
    wristGroup.add(gripperBar);

    // Left & Right Gripper Jaws
    const jawGeo = new THREE.BoxGeometry(0.08, 0.34, 0.14);
    const leftJaw = new THREE.Mesh(jawGeo, matLightBlue);
    leftJaw.position.set(-0.22, -0.42, 0);
    leftJaw.castShadow = true;
    wristGroup.add(leftJaw);

    const rightJaw = new THREE.Mesh(jawGeo, matLightBlue);
    rightJaw.position.set(0.22, -0.42, 0);
    rightJaw.castShadow = true;
    wristGroup.add(rightJaw);

    // Ground Depth-Guide Ring (directly under gripper tip)
    const guideRingGeo = new THREE.RingGeometry(0.24, 0.31, 32);
    const guideRingMat = new THREE.MeshBasicMaterial({
      color: BLUE_PALETTE.light,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.72,
    });
    const guideRing = new THREE.Mesh(guideRingGeo, guideRingMat);
    guideRing.rotation.x = -Math.PI / 2;
    guideRing.position.y = 0.025;
    scene.add(guideRing);

    // Dynamic Mission Group (zones, cubes, obstacles)
    const dynamicGroup = new THREE.Group();
    scene.add(dynamicGroup);
    dynamicGroupRef.current = dynamicGroup;

    // Animated state for smooth servo interpolation
    const animated = {
      baseAngle: targetStateRef.current.baseAngle,
      shoulderAngle: targetStateRef.current.shoulderAngle,
      elbowAngle: targetStateRef.current.elbowAngle,
      jawOffset: targetStateRef.current.gripperOpen ? 0.24 : 0.13,
    };

    const DEG2RAD = Math.PI / 180;
    let rafId = 0;

    const animate = () => {
      rafId = window.requestAnimationFrame(animate);
      const target = targetStateRef.current;

      // Smoothly approach target joint angles
      animated.baseAngle = lerp(animated.baseAngle, target.baseAngle, 0.14);
      animated.shoulderAngle = lerp(animated.shoulderAngle, target.shoulderAngle, 0.14);
      animated.elbowAngle = lerp(animated.elbowAngle, target.elbowAngle, 0.14);
      const targetJaw = target.gripperOpen ? 0.25 : 0.135;
      animated.jawOffset = lerp(animated.jawOffset, targetJaw, 0.2);

      // Apply rotations
      turretGroup.rotation.y = animated.baseAngle * DEG2RAD;
      shoulderPivot.rotation.x = animated.shoulderAngle * DEG2RAD;
      elbowPivot.rotation.x = animated.elbowAngle * DEG2RAD;
      // Keep wrist hanging straight down
      wristGroup.rotation.x = -(animated.shoulderAngle + animated.elbowAngle) * DEG2RAD;

      leftJaw.position.x = -animated.jawOffset;
      rightJaw.position.x = animated.jawOffset;

      // Compute tip position for depth guide ring & held cube
      const fk = computeForwardKinematics({
        baseAngle: animated.baseAngle,
        shoulderAngle: animated.shoulderAngle,
        elbowAngle: animated.elbowAngle,
        gripperOpen: target.gripperOpen,
      });

      guideRing.position.x = fk.gripperTip.x;
      guideRing.position.z = fk.gripperTip.z;

      // If holding a cube, attach it smoothly to gripper tip
      if (target.heldCubeId) {
        const heldMesh = cubeMeshesRef.current.get(target.heldCubeId);
        if (heldMesh) {
          heldMesh.position.set(
            fk.gripperTip.x,
            Math.max(ARM_DIMS.cubeSize / 2, fk.gripperTip.y - 0.08),
            fk.gripperTip.z,
          );
          heldMesh.rotation.y = animated.baseAngle * DEG2RAD;
        }
      }

      controls.update();
      renderer.render(scene, camera);
    };

    animate();

    const resizeObserver = new ResizeObserver(() => {
      if (!container) return;
      const w = container.clientWidth;
      const h = container.clientHeight;
      if (w === 0 || h === 0) return;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    });
    resizeObserver.observe(container);

    return () => {
      window.cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      controls.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Update scene theme colors when dark/light mode changes
  useEffect(() => {
    if (sceneRef.current) {
      sceneRef.current.background = new THREE.Color(isDark ? 0x0b1220 : 0xf1f5f9);
    }
    if (floorMatRef.current) {
      floorMatRef.current.color.setHex(isDark ? 0x111c33 : 0xe2e8f0);
    }
  }, [isDark]);

  // Rebuild zones, cubes, and obstacles when mission items change
  useEffect(() => {
    const group = dynamicGroupRef.current;
    if (!group) return;

    // Clear previous mission objects
    while (group.children.length > 0) {
      const child = group.children[0];
      group.remove(child);
    }
    cubeMeshesRef.current.clear();

    // Zones (Target & Start pads)
    zones.forEach((zone) => {
      const colorHex =
        zone.shade === 'light'
          ? BLUE_PALETTE.light
          : zone.shade === 'mid'
            ? BLUE_PALETTE.mid
            : BLUE_PALETTE.dark;

      const padGeo = new THREE.CylinderGeometry(0.46, 0.5, 0.04, 32);
      const padMat = new THREE.MeshStandardMaterial({
        color: colorHex,
        roughness: 0.45,
        metalness: 0.2,
        transparent: true,
        opacity: zone.isTarget ? 0.85 : 0.45,
      });
      const pad = new THREE.Mesh(padGeo, padMat);
      pad.position.set(zone.position.x, zone.position.y, zone.position.z);
      pad.receiveShadow = true;
      group.add(pad);

      // Outer target halo ring
      if (zone.isTarget) {
        const ring = new THREE.Mesh(
          new THREE.RingGeometry(0.5, 0.58, 32),
          new THREE.MeshBasicMaterial({
            color: colorHex,
            side: THREE.DoubleSide,
            transparent: true,
            opacity: 0.85,
          }),
        );
        ring.rotation.x = -Math.PI / 2;
        ring.position.set(zone.position.x, 0.03, zone.position.z);
        group.add(ring);
      }

      // Label decal on pad
      const bg =
        zone.shade === 'light'
          ? '#7dd3fc'
          : zone.shade === 'mid'
            ? '#2563eb'
            : '#1e3a8a';
      const fg = zone.shade === 'light' ? '#0f172a' : '#f8fafc';
      const labelTex = createLabelTexture(zone.label, bg, fg);
      const labelPlane = new THREE.Mesh(
        new THREE.PlaneGeometry(0.42, 0.42),
        new THREE.MeshBasicMaterial({ map: labelTex, transparent: true }),
      );
      labelPlane.rotation.x = -Math.PI / 2;
      labelPlane.position.set(zone.position.x, 0.045, zone.position.z);
      group.add(labelPlane);
    });

    // Cubes
    cubes.forEach((cube) => {
      const bg = cube.shade === 'light' ? '#7dd3fc' : '#1e3a8a';
      const fg = cube.shade === 'light' ? '#0f172a' : '#f8fafc';
      const tex = createLabelTexture(cube.label, bg, fg);

      const cubeMesh = new THREE.Mesh(
        new THREE.BoxGeometry(
          ARM_DIMS.cubeSize,
          ARM_DIMS.cubeSize,
          ARM_DIMS.cubeSize,
        ),
        new THREE.MeshStandardMaterial({
          map: tex,
          roughness: 0.32,
          metalness: 0.15,
        }),
      );
      cubeMesh.position.set(cube.position.x, cube.position.y, cube.position.z);
      cubeMesh.castShadow = true;
      cubeMesh.receiveShadow = true;
      group.add(cubeMesh);
      cubeMeshesRef.current.set(cube.id, cubeMesh);
    });

    // Obstacles (Mission 2 Barrier)
    obstacles.forEach((obs) => {
      const barrier = new THREE.Mesh(
        new THREE.BoxGeometry(obs.size.x, obs.size.y, obs.size.z),
        new THREE.MeshStandardMaterial({
          color: BLUE_PALETTE.mid,
          roughness: 0.25,
          metalness: 0.1,
          transparent: true,
          opacity: 0.55,
        }),
      );
      barrier.position.set(obs.position.x, obs.position.y, obs.position.z);
      barrier.castShadow = true;
      barrier.receiveShadow = true;
      group.add(barrier);

      // Crisp top highlight strip on barrier
      const cap = new THREE.Mesh(
        new THREE.BoxGeometry(obs.size.x + 0.03, 0.08, obs.size.z + 0.03),
        new THREE.MeshStandardMaterial({
          color: BLUE_PALETTE.light,
          roughness: 0.3,
        }),
      );
      cap.position.set(obs.position.x, obs.position.y + obs.size.y / 2, obs.position.z);
      group.add(cap);
    });
  }, [cubes, zones, obstacles]);

  return (
    <div className="relative h-full w-full min-h-[260px] sm:min-h-[380px] lg:min-h-[480px]">
      <div ref={containerRef} className="h-full w-full cursor-grab active:cursor-grabbing" />

      {/* Subtle 3D Camera Reset & Hint Overlay */}
      <div className="pointer-events-none absolute top-3 left-3 right-3 flex items-center justify-between">
        <span className="rounded-lg bg-slate-950/60 px-2.5 py-1 text-[11px] font-medium text-sky-200 backdrop-blur-md">
          3D Sahne · Döndürmek için sürükle
        </span>
        <button
          type="button"
          onClick={() => resetCameraFnRef.current?.()}
          title="Kamerayı varsayılan açıya döndür"
          className="pointer-events-auto inline-flex items-center gap-1.5 rounded-lg border border-sky-400/30 bg-slate-950/70 px-2.5 py-1 text-[11px] font-semibold text-sky-200 backdrop-blur-md transition hover:bg-blue-900/80 active:scale-95"
        >
          <Camera className="h-3.5 w-3.5 text-sky-300" />
          <span>Kamerayı Sıfırla</span>
        </button>
      </div>
    </div>
  );
}
