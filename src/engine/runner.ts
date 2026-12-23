import {
  CountLoopBlock,
  InitDriverBlock,
  ProgramNode,
  RobotPose,
  SERVO_CHANNELS,
  ServoAngleBlock,
  ServoChannel,
  WaitBlock,
} from '../types/robot';

let uidCounter = 0;
function nextId(prefix: string): string {
  uidCounter += 1;
  return `${prefix}-${Date.now()}-${uidCounter}`;
}

export function createInitBlock(): InitDriverBlock {
  return { id: nextId('init'), kind: 'init_driver' };
}

export function createServoBlock(
  channel: ServoChannel = 1,
  angle?: number,
  angleMode: 'number' | 'var' = 'number',
): ServoAngleBlock {
  const meta = SERVO_CHANNELS[channel];
  return {
    id: nextId('servo'),
    kind: 'servo',
    channel,
    angleMode,
    angle: angle ?? meta.defaultAngle,
    varName: 'aci',
  };
}

export function createWaitBlock(ms = 300): WaitBlock {
  return { id: nextId('wait'), kind: 'wait', ms };
}

export function createCountLoopBlock(): CountLoopBlock {
  return {
    id: nextId('loop'),
    kind: 'count_loop',
    varName: 'aci',
    from: 45,
    to: 135,
    step: 15,
    children: [createServoBlock(1, 90, 'var'), createWaitBlock(120)],
  };
}

export function countAllNodes(nodes: ProgramNode[]): number {
  let total = 0;
  for (const n of nodes) {
    total += 1;
    if (n.kind === 'count_loop') {
      total += countAllNodes(n.children);
    }
  }
  return total;
}

/**
 * Applies a single servo channel angle (0..180) onto a RobotPose.
 */
export function applyServoAngle(
  pose: RobotPose,
  channel: ServoChannel,
  rawAngle: number,
): { pose: RobotPose; gripperAngle?: number } {
  const meta = SERVO_CHANNELS[channel];
  const clamped = Math.max(meta.min, Math.min(meta.max, rawAngle));

  switch (channel) {
    case 1: // Taban: 0..180 => -90..+90
      return { pose: { ...pose, baseAngle: clamped - 90 } };
    case 2: // Omuz: 0..90
      return { pose: { ...pose, shoulderAngle: clamped } };
    case 3: // Dirsek: 0..135
      return { pose: { ...pose, elbowAngle: clamped } };
    case 4: // Tutucu: <= 60 open, > 60 closed
      return {
        pose: { ...pose, gripperOpen: clamped <= 60 },
        gripperAngle: clamped,
      };
  }
}

function renderNodesToPython(nodes: ProgramNode[], indent = ''): string[] {
  const lines: string[] = [];

  for (const node of nodes) {
    if (node.kind === 'init_driver') {
      lines.push(`${indent}roboarm.baslat()`);
    } else if (node.kind === 'servo') {
      const val = node.angleMode === 'var' ? node.varName : String(node.angle);
      lines.push(`${indent}roboarm.servo(${node.channel}, ${val})`);
    } else if (node.kind === 'wait') {
      lines.push(`${indent}bekle_ms(${node.ms})`);
    } else if (node.kind === 'count_loop') {
      const step = Math.max(1, Math.abs(node.step || 1));
      const signedStep = node.from <= node.to ? step : -step;
      const endExclusive = node.from <= node.to ? node.to + 1 : node.to - 1;
      lines.push(
        `${indent}for ${node.varName} in range(${node.from}, ${endExclusive}, ${signedStep}):`,
      );
      if (node.children.length === 0) {
        lines.push(`${indent}    pass`);
      } else {
        lines.push(...renderNodesToPython(node.children, `${indent}    `));
      }
    }
  }

  return lines;
}

export function programToPython(nodes: ProgramNode[]): string {
  const header = [
    '# Roboarm Studio — MicroPython Kodu',
    'from roboarm import Roboarm, bekle_ms',
    '',
    'roboarm = Roboarm()',
    '',
    '# Başlangıçta',
  ];

  if (nodes.length === 0) {
    return [...header, '# Blok ekledikçe kod burada oluşur...'].join('\n');
  }

  return [...header, ...renderNodesToPython(nodes)].join('\n');
}
