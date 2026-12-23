import { CubeItem, MissionId, RobotPose, Vec3, ZoneItem } from '../types/robot';
import { ARM_DIMS, MISSION_SCENES, computeForwardKinematics } from './kinematics3d';

export function cloneMissionCubes(missionId: MissionId): CubeItem[] {
  return MISSION_SCENES[missionId].cubes.map((c) => ({
    ...c,
    position: { ...c.position },
  }));
}

function distXZ(a: Vec3, b: Vec3): number {
  return Math.hypot(a.x - b.x, a.z - b.z);
}

/**
 * Finds the closest cube within grabbing range of the gripper tip.
 */
export function findGrabbableCube(
  pose: RobotPose,
  cubes: CubeItem[],
): CubeItem | null {
  const { gripperTip } = computeForwardKinematics(pose);
  if (gripperTip.y > 0.85) return null;

  let best: CubeItem | null = null;
  let bestDist = 0.65;

  for (const cube of cubes) {
    const d = distXZ(gripperTip, cube.position);
    if (d < bestDist) {
      bestDist = d;
      best = cube;
    }
  }
  return best;
}

/**
 * Drops a held cube neatly onto the table (snapping to a zone center if close).
 */
export function dropHeldCube(
  heldCubeId: string,
  pose: RobotPose,
  cubes: CubeItem[],
  zones: ZoneItem[],
): CubeItem[] {
  const { gripperTip } = computeForwardKinematics(pose);

  let dropX = gripperTip.x;
  let dropZ = gripperTip.z;

  // Snap neatly to a zone center if dropped directly over it
  for (const zone of zones) {
    if (distXZ(gripperTip, zone.position) < 0.55) {
      dropX = zone.position.x;
      dropZ = zone.position.z;
      break;
    }
  }

  return cubes.map((cube) =>
    cube.id === heldCubeId
      ? {
          ...cube,
          position: {
            x: dropX,
            y: ARM_DIMS.cubeSize / 2,
            z: dropZ,
          },
        }
      : cube,
  );
}

/**
 * Determines whether transitioning from prevPose to nextPose crosses the Mission 2 barrier.
 */
export function crossesBarrier(
  prevPose: RobotPose,
  nextPose: RobotPose,
  missionId: MissionId,
): boolean {
  if (MISSION_SCENES[missionId].obstacles.length === 0) return false;
  return prevPose.baseAngle * nextPose.baseAngle < 0;
}

/**
 * Returns true if the arm is currently high enough to clear the center barrier.
 */
export function isAboveBarrier(pose: RobotPose): boolean {
  const { gripperTip } = computeForwardKinematics(pose);
  return gripperTip.y >= 1.4;
}

/**
 * Checks if every cube in the mission rests on its assigned target zone.
 */
export function isMissionComplete(
  missionId: MissionId,
  cubes: CubeItem[],
  heldCubeId: string | null,
): boolean {
  if (heldCubeId !== null) return false;
  const zones = MISSION_SCENES[missionId].zones;

  return cubes.every((cube) => {
    const target = zones.find((z) => z.id === cube.targetZoneId);
    if (!target) return false;
    return distXZ(cube.position, target.position) < 0.55;
  });
}
