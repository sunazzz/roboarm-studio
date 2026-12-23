import { MissionId, MissionSceneConfig, RobotPose, Vec3 } from '../types/robot';

// Physical dimensions of our 3D Roboarm (in Three.js world units)
export const ARM_DIMS = {
  baseHeight: 0.85,
  upperArmLength: 2.1,
  forearmLength: 1.9,
  gripperDrop: 0.45,
  workRadius: 2.83,
  cubeSize: 0.46,
} as const;

export const HOME_POSE: RobotPose = {
  baseAngle: 0,      // Servo 1 = 90°
  shoulderAngle: 20, // Servo 2 = 20°
  elbowAngle: 70,    // Servo 3 = 70°
  gripperOpen: true, // Servo 4 = 30°
};

const DEG2RAD = Math.PI / 180;

export function polarToWorld(angleDeg: number, radius: number, y = 0): Vec3 {
  const rad = angleDeg * DEG2RAD;
  return {
    x: Number((radius * Math.sin(rad)).toFixed(3)),
    y,
    z: Number((radius * Math.cos(rad)).toFixed(3)),
  };
}

export interface ArmJointPositions {
  shoulder: Vec3;
  elbow: Vec3;
  wrist: Vec3;
  gripperTip: Vec3;
}

/**
 * Computes 3D forward kinematics for the 3-DOF planar-plus-yaw robot arm.
 */
export function computeForwardKinematics(pose: RobotPose): ArmJointPositions {
  const baseRad = pose.baseAngle * DEG2RAD;
  const shoulderRad = pose.shoulderAngle * DEG2RAD;
  const phi = (pose.shoulderAngle + pose.elbowAngle) * DEG2RAD;

  const sinB = Math.sin(baseRad);
  const cosB = Math.cos(baseRad);

  const r1 = ARM_DIMS.upperArmLength * Math.sin(shoulderRad);
  const y1 = ARM_DIMS.baseHeight + ARM_DIMS.upperArmLength * Math.cos(shoulderRad);

  const r2 = r1 + ARM_DIMS.forearmLength * Math.sin(phi);
  const y2 = y1 + ARM_DIMS.forearmLength * Math.cos(phi);

  const tipY = Math.max(0.12, y2 - ARM_DIMS.gripperDrop);

  return {
    shoulder: { x: 0, y: ARM_DIMS.baseHeight, z: 0 },
    elbow: { x: r1 * sinB, y: y1, z: r1 * cosB },
    wrist: { x: r2 * sinB, y: y2, z: r2 * cosB },
    gripperTip: { x: r2 * sinB, y: tipY, z: r2 * cosB },
  };
}

export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

/**
 * Preset mission scenes using clean round Servo 1 angles:
 * Servo 1 = 90° => world 0° (center)
 * Mission 1: A = 45° (-45°), B = 135° (+45°)
 * Mission 2: Küp 1 = 35° (-55°), Küp 2 = 65° (-25°), Hedef 1 = 115° (+25°), Hedef 2 = 145° (+55°)
 */
export const MISSION_SCENES: Record<MissionId, MissionSceneConfig> = {
  'mission-1': {
    id: 'mission-1',
    badge: 'Görev 1',
    title: 'İlk Temas: Al ve Yerleştir',
    subtitle: 'Servo açılarını ayarlayarak küpü A (45°) noktasından al ve B (135°) hedefine bırak.',
    difficulty: 'Temel',
    cubes: [
      {
        id: 'cube-a',
        label: 'A',
        shade: 'light',
        position: polarToWorld(-45, ARM_DIMS.workRadius, ARM_DIMS.cubeSize / 2),
        targetZoneId: 'zone-b',
      },
    ],
    zones: [
      {
        id: 'zone-a',
        label: 'A',
        shade: 'dark',
        position: polarToWorld(-45, ARM_DIMS.workRadius, 0.02),
        isTarget: false,
      },
      {
        id: 'zone-b',
        label: 'B',
        shade: 'mid',
        position: polarToWorld(45, ARM_DIMS.workRadius, 0.02),
        isTarget: true,
      },
    ],
    obstacles: [],
  },
  'mission-2': {
    id: 'mission-2',
    badge: 'Görev 2',
    title: 'Engel Aşma & Ayıklama',
    subtitle: 'Bariyere çarpmadan Küp 1 (35°) ve Küp 2 (65°) nesnelerini kendi hedeflerine (115° / 145°) taşı.',
    difficulty: 'Meydan Okuma',
    cubes: [
      {
        id: 'cube-1',
        label: '1',
        shade: 'light',
        position: polarToWorld(-55, ARM_DIMS.workRadius, ARM_DIMS.cubeSize / 2),
        targetZoneId: 'target-1',
      },
      {
        id: 'cube-2',
        label: '2',
        shade: 'dark',
        position: polarToWorld(-25, ARM_DIMS.workRadius, ARM_DIMS.cubeSize / 2),
        targetZoneId: 'target-2',
      },
    ],
    zones: [
      {
        id: 'target-1',
        label: '1',
        shade: 'light',
        position: polarToWorld(25, ARM_DIMS.workRadius, 0.02),
        isTarget: true,
      },
      {
        id: 'target-2',
        label: '2',
        shade: 'dark',
        position: polarToWorld(55, ARM_DIMS.workRadius, 0.02),
        isTarget: true,
      },
    ],
    obstacles: [
      {
        id: 'barrier-center',
        position: polarToWorld(0, ARM_DIMS.workRadius, 0.65),
        size: { x: 0.24, y: 1.3, z: 1.25 },
      },
    ],
  },
};
