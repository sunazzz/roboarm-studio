export type MissionId = 'mission-1' | 'mission-2';

export type ServoChannel = 1 | 2 | 3 | 4;

export interface ServoChannelMeta {
  channel: ServoChannel;
  name: string;
  shortName: string;
  min: number;
  max: number;
  defaultAngle: number;
}

export const SERVO_CHANNELS: Record<ServoChannel, ServoChannelMeta> = {
  1: { channel: 1, name: '1: Taban', shortName: 'Taban', min: 0, max: 180, defaultAngle: 90 },
  2: { channel: 2, name: '2: Omuz', shortName: 'Omuz', min: 0, max: 90, defaultAngle: 50 },
  3: { channel: 3, name: '3: Dirsek', shortName: 'Dirsek', min: 0, max: 135, defaultAngle: 90 },
  4: { channel: 4, name: '4: Tutucu', shortName: 'Tutucu', min: 0, max: 180, defaultAngle: 120 },
};

export interface InitDriverBlock {
  id: string;
  kind: 'init_driver';
}

export interface ServoAngleBlock {
  id: string;
  kind: 'servo';
  channel: ServoChannel;
  angleMode: 'number' | 'var';
  angle: number;
  varName: string;
}

export interface WaitBlock {
  id: string;
  kind: 'wait';
  ms: number;
}

export interface CountLoopBlock {
  id: string;
  kind: 'count_loop';
  varName: string;
  from: number;
  to: number;
  step: number;
  children: ProgramNode[];
}

export type ProgramNode =
  | InitDriverBlock
  | ServoAngleBlock
  | WaitBlock
  | CountLoopBlock;

export interface RobotPose {
  baseAngle: number;     // -90 to +90 deg (servo 1 - 90)
  shoulderAngle: number; // 0 to 90 deg (servo 2)
  elbowAngle: number;    // 0 to 135 deg (servo 3)
  gripperOpen: boolean;  // servo 4 <= 60 => open, > 60 => closed
}

export interface RobotState extends RobotPose {
  gripperAngle: number;  // 0 to 180 deg (servo 4 raw angle)
  heldCubeId: string | null;
  status: 'idle' | 'running' | 'success' | 'collision';
}

export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

export interface CubeItem {
  id: string;
  label: string;
  shade: 'light' | 'dark';
  position: Vec3;
  targetZoneId: string;
}

export interface ZoneItem {
  id: string;
  label: string;
  shade: 'light' | 'mid' | 'dark';
  position: Vec3;
  isTarget: boolean;
}

export interface ObstacleItem {
  id: string;
  position: Vec3;
  size: Vec3;
}

export interface MissionSceneConfig {
  id: MissionId;
  badge: string;
  title: string;
  subtitle: string;
  difficulty: 'Temel' | 'Meydan Okuma';
  cubes: CubeItem[];
  zones: ZoneItem[];
  obstacles: ObstacleItem[];
}

/** 3-Shade Blue Design System */
export const BLUE_PALETTE = {
  light: 0x7dd3fc, // Buz Mavisi (Sky 300)
  mid: 0x2563eb,   // Kraliyet Mavisi (Blue 600)
  dark: 0x1e3a8a,  // Gece Laciverti (Blue 900)
} as const;
