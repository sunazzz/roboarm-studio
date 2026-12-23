import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Blocks,
  Code2,
  Gauge,
  Play,
  RotateCcw,
  Square,
  Trash2,
  X,
} from 'lucide-react';
import { Header } from './components/Header';
import { RobotStage3D } from './components/RobotStage3D';
import {
  BlocklyWorkspace,
  BlocklyWorkspaceHandle,
} from './components/BlocklyWorkspace';
import { MissionCompleteModal } from './components/MissionCompleteModal';
import { QrShareModal } from './components/QrShareModal';
import { ParsedWorkspace } from './engine/blocklySetup';
import { HOME_POSE, MISSION_SCENES } from './engine/kinematics3d';
import {
  cloneMissionCubes,
  crossesBarrier,
  dropHeldCube,
  findGrabbableCube,
  isAboveBarrier,
  isMissionComplete,
} from './engine/missionLogic';
import {
  applyServoAngle,
  countAllNodes,
  programToPython,
} from './engine/runner';
import {
  CubeItem,
  MissionId,
  ProgramNode,
  RobotPose,
  RobotState,
} from './types/robot';

const INITIAL_ROBOT_STATE: RobotState = {
  ...HOME_POSE,
  gripperAngle: 30,
  heldCubeId: null,
  status: 'idle',
};

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => window.setTimeout(resolve, ms));
}

export function App() {
  const [activeMission, setActiveMission] = useState<MissionId>('mission-1');
  const [isDark, setIsDark] = useState(true);
  const [editorTab, setEditorTab] = useState<'blocks' | 'code'>('blocks');
  const [robotState, setRobotState] = useState<RobotState>(INITIAL_ROBOT_STATE);
  const [cubes, setCubes] = useState<CubeItem[]>(() =>
    cloneMissionCubes('mission-1'),
  );
  const [parsedProgram, setParsedProgram] = useState<ParsedWorkspace>({
    hasStartBlock: false,
    nodes: [],
  });
  const [speed, setSpeed] = useState<1 | 2>(1);
  const [isRunning, setIsRunning] = useState(false);
  const [failureBanner, setFailureBanner] = useState<string | null>(null);
  const [completedStats, setCompletedStats] = useState<{
    blocks: number;
    seconds: number;
  } | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [qrModalOpen, setQrModalOpen] = useState(false);

  const blocklyRef = useRef<BlocklyWorkspaceHandle | null>(null);
  const savedWorkspacesRef = useRef<
    Record<MissionId, Record<string, unknown> | null>
  >({
    'mission-1': null,
    'mission-2': null,
  });

  const runTokenRef = useRef(0);
  const speedRef = useRef<1 | 2>(speed);
  speedRef.current = speed;

  useEffect(() => {
    const root = document.documentElement;
    if (isDark) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [isDark]);

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => {
      setToast((current) => (current === msg ? null : current));
    }, 2600);
  };

  const stopExecution = () => {
    runTokenRef.current += 1;
    setIsRunning(false);
    blocklyRef.current?.highlightBlock(null);
  };

  const resetStage = (missionId: MissionId) => {
    stopExecution();
    setRobotState(INITIAL_ROBOT_STATE);
    setCubes(cloneMissionCubes(missionId));
    setFailureBanner(null);
    setCompletedStats(null);
  };

  const handleSelectMission = (nextId: MissionId) => {
    if (nextId === activeMission) return;
    // Save current mission's Blockly workspace before switching
    if (blocklyRef.current) {
      savedWorkspacesRef.current[activeMission] = blocklyRef.current.saveState();
    }
    setActiveMission(nextId);
    resetStage(nextId);
    if (blocklyRef.current) {
      blocklyRef.current.loadState(savedWorkspacesRef.current[nextId]);
    }
  };

  const handleCalibrate = () => {
    resetStage(activeMission);
    showToast('Sahne ve robot kol sıfırlandı.');
  };

  const handleProgramChange = useCallback((parsed: ParsedWorkspace) => {
    setParsedProgram(parsed);
  }, []);

  const mission = MISSION_SCENES[activeMission];

  const handleRun = async () => {
    if (isRunning) {
      stopExecution();
      setRobotState((prev) => ({ ...prev, status: 'idle' }));
      return;
    }

    const parsed = blocklyRef.current?.getParsedProgram() ?? parsedProgram;

    if (!parsed.hasStartBlock) {
      showToast('Sol menüden "Başlangıçta" bloğunu çalışma alanına sürükle.');
      return;
    }

    if (parsed.nodes.length === 0) {
      showToast('"Başlangıçta" bloğunun içine en az 1 komut bloğu yerleştir.');
      return;
    }

    const token = runTokenRef.current + 1;
    runTokenRef.current = token;
    setIsRunning(true);
    setFailureBanner(null);
    setCompletedStats(null);

    const startTime = performance.now();
    let currentPose: RobotPose = { ...HOME_POSE };
    let currentGripperAngle = 30;
    let currentCubes = cloneMissionCubes(activeMission);
    let heldCubeId: string | null = null;
    let driverReady = false;
    let failed = false;

    setCubes(currentCubes);
    setRobotState({
      ...currentPose,
      gripperAngle: currentGripperAngle,
      heldCubeId: null,
      status: 'running',
    });
    await sleep(Math.round(240 / speedRef.current));

    const executeList = async (
      list: ProgramNode[],
      env: Record<string, number>,
      inLoop: boolean,
    ): Promise<void> => {
      for (const node of list) {
        if (runTokenRef.current !== token || failed) return;
        blocklyRef.current?.highlightBlock(node.id);

        if (node.kind === 'init_driver') {
          driverReady = true;
          currentPose = { ...HOME_POSE };
          currentGripperAngle = 30;
          setRobotState({
            ...currentPose,
            gripperAngle: currentGripperAngle,
            heldCubeId,
            status: 'running',
          });
          await sleep(Math.round(280 / speedRef.current));
        } else if (node.kind === 'wait') {
          await sleep(Math.round(Math.max(20, node.ms) / speedRef.current));
        } else if (node.kind === 'servo') {
          if (!driverReady) {
            failed = true;
            setRobotState((prev) => ({ ...prev, status: 'idle' }));
            setIsRunning(false);
            blocklyRef.current?.highlightBlock(null);
            setFailureBanner('Motor sürücü başlatılmadı — görev başarısız.');
            return;
          }

          const targetAngle =
            node.angleMode === 'var' && env[node.varName] !== undefined
              ? env[node.varName]
              : node.angle;

          const { pose: nextPose, gripperAngle } = applyServoAngle(
            currentPose,
            node.channel,
            targetAngle,
          );

          // Check Mission 2 center barrier collision on Base (Channel 1) sweep
          if (
            node.channel === 1 &&
            crossesBarrier(currentPose, nextPose, activeMission) &&
            !isAboveBarrier(currentPose)
          ) {
            failed = true;
            setRobotState({
              ...currentPose,
              baseAngle: 0,
              gripperAngle: currentGripperAngle,
              heldCubeId,
              status: 'collision',
            });
            setIsRunning(false);
            blocklyRef.current?.highlightBlock(null);
            setFailureBanner('Bariyere çarpıldı — görev başarısız.');
            return;
          }

          const wasOpen = currentPose.gripperOpen;
          currentPose = nextPose;
          if (gripperAngle !== undefined) {
            currentGripperAngle = gripperAngle;
          }

          // Gripper grab / release physics
          if (node.channel === 4) {
            if (wasOpen && !currentPose.gripperOpen && heldCubeId === null) {
              const grabbable = findGrabbableCube(currentPose, currentCubes);
              if (grabbable) {
                heldCubeId = grabbable.id;
              }
            } else if (!wasOpen && currentPose.gripperOpen && heldCubeId !== null) {
              currentCubes = dropHeldCube(
                heldCubeId,
                currentPose,
                currentCubes,
                mission.zones,
              );
              heldCubeId = null;
              setCubes(currentCubes);
            }
          }

          setRobotState({
            ...currentPose,
            gripperAngle: currentGripperAngle,
            heldCubeId,
            status: 'running',
          });

          const stepDelay = inLoop ? 55 : 320;
          await sleep(Math.round(stepDelay / speedRef.current));
        } else if (node.kind === 'count_loop') {
          const stepMag = Math.max(1, Math.abs(node.step || 1));
          const ascending = node.from <= node.to;
          let iter = 0;
          const MAX_ITERS = 200;

          for (
            let v = node.from;
            ascending ? v <= node.to : v >= node.to;
            v += ascending ? stepMag : -stepMag
          ) {
            if (runTokenRef.current !== token || failed || iter >= MAX_ITERS) {
              break;
            }
            iter += 1;
            const nextEnv = { ...env, [node.varName]: v };
            await executeList(node.children, nextEnv, true);
          }
        }
      }
    };

    await executeList(parsed.nodes, {}, false);

    if (runTokenRef.current !== token || failed) return;
    setIsRunning(false);
    blocklyRef.current?.highlightBlock(null);

    if (isMissionComplete(activeMission, currentCubes, heldCubeId)) {
      const elapsedSeconds = (performance.now() - startTime) / 1000;
      setRobotState((prev) => ({ ...prev, status: 'success' }));
      setCompletedStats({
        blocks: countAllNodes(parsed.nodes),
        seconds: elapsedSeconds,
      });
    } else {
      setRobotState((prev) => ({ ...prev, status: 'idle' }));
      setFailureBanner('Görev tamamlanmadı — tekrar dene.');
    }
  };

  return (
    <div className="flex min-h-dvh flex-col bg-slate-50 text-slate-900 transition-colors dark:bg-slate-950 dark:text-slate-100">
      <Header
        activeMission={activeMission}
        onSelectMission={handleSelectMission}
        isDark={isDark}
        onToggleTheme={() => setIsDark((prev) => !prev)}
        onCalibrate={handleCalibrate}
        onOpenQr={() => setQrModalOpen(true)}
      />

      {/* Mission Info Bar */}
      <div className="border-b border-slate-200 bg-white/80 px-3 py-2 sm:px-5 dark:border-slate-800/80 dark:bg-slate-900/60">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <span
              className={`rounded-md px-2 py-0.5 text-[11px] font-bold uppercase tracking-wide ${
                activeMission === 'mission-1'
                  ? 'bg-sky-400/20 text-blue-700 dark:text-sky-300'
                  : 'bg-blue-900 text-sky-200'
              }`}
            >
              {mission.difficulty}
            </span>
            <p className="text-xs font-semibold text-slate-800 sm:text-sm dark:text-slate-100">
              {mission.title}
              <span className="ml-2 hidden font-normal text-slate-500 md:inline dark:text-slate-400">
                — {mission.subtitle}
              </span>
            </p>
          </div>
          <span className="text-[11px] font-medium text-blue-600 dark:text-sky-300">
            {countAllNodes(parsedProgram.nodes)} blok
          </span>
        </div>
      </div>

      {/* Main Responsive Workspace */}
      <main className="mx-auto grid w-full max-w-[1440px] flex-1 grid-cols-1 gap-4 p-3 sm:p-5 lg:grid-cols-12">
        {/* LEFT COLUMN: 3D Stage (5 cols on desktop) */}
        <section className="sticky top-[57px] z-20 flex flex-col lg:static lg:col-span-5">
          <div className="relative flex flex-1 flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <div className="relative flex-1">
              <RobotStage3D
                robotState={robotState}
                cubes={cubes}
                zones={mission.zones}
                obstacles={mission.obstacles}
                isDark={isDark}
              />

              {/* Clean Failure Overlay Banner */}
              {failureBanner && (
                <div className="absolute bottom-3 left-3 right-3 z-10 flex items-center justify-between gap-2 rounded-xl border border-blue-800 bg-slate-950/90 px-3.5 py-2.5 text-xs font-semibold text-sky-100 shadow-lg backdrop-blur-md">
                  <div className="flex items-center gap-2">
                    <AlertTriangle className="h-4 w-4 shrink-0 text-sky-400" />
                    <span>{failureBanner}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setFailureBanner(null)}
                    aria-label="Uyarıyı kapat"
                    className="rounded-md p-0.5 text-slate-400 hover:text-white"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              )}
            </div>

            {/* Clean 4-Servo Angle Status Strip (0°..180°) */}
            <div className="grid grid-cols-4 divide-x divide-slate-200 border-t border-slate-200 bg-slate-50/90 text-center text-xs dark:divide-slate-800 dark:border-slate-800 dark:bg-slate-950/90">
              <div className="px-2 py-2">
                <div className="text-[10px] font-medium uppercase text-slate-500 dark:text-slate-400">
                  1: Taban
                </div>
                <div className="font-mono text-xs font-bold text-blue-700 sm:text-sm dark:text-sky-300">
                  {Math.round(robotState.baseAngle + 90)}°
                </div>
              </div>
              <div className="px-2 py-2">
                <div className="text-[10px] font-medium uppercase text-slate-500 dark:text-slate-400">
                  2: Omuz
                </div>
                <div className="font-mono text-xs font-bold text-blue-700 sm:text-sm dark:text-sky-300">
                  {Math.round(robotState.shoulderAngle)}°
                </div>
              </div>
              <div className="px-2 py-2">
                <div className="text-[10px] font-medium uppercase text-slate-500 dark:text-slate-400">
                  3: Dirsek
                </div>
                <div className="font-mono text-xs font-bold text-blue-700 sm:text-sm dark:text-sky-300">
                  {Math.round(robotState.elbowAngle)}°
                </div>
              </div>
              <div className="px-2 py-2">
                <div className="text-[10px] font-medium uppercase text-slate-500 dark:text-slate-400">
                  4: Tutucu
                </div>
                <div className="font-mono text-xs font-bold text-blue-700 sm:text-sm dark:text-sky-300">
                  {robotState.gripperAngle}° · {robotState.gripperOpen ? 'Açık' : 'Kapalı'}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* RIGHT COLUMN: Real Google Blockly IDE & Code Preview (7 cols on desktop) */}
        <section className="flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm lg:col-span-7 dark:border-slate-800 dark:bg-slate-900">
          {/* Panel Header / Tabs */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 px-3 py-2.5 dark:border-slate-800">
            <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1 dark:bg-slate-950">
              <button
                type="button"
                onClick={() => setEditorTab('blocks')}
                className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-semibold transition ${
                  editorTab === 'blocks'
                    ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-800 dark:text-white'
                    : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
                }`}
              >
                <Blocks className="h-3.5 w-3.5 text-blue-500 dark:text-sky-400" />
                Bloklar
              </button>
              <button
                type="button"
                onClick={() => setEditorTab('code')}
                className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-semibold transition ${
                  editorTab === 'code'
                    ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-800 dark:text-white'
                    : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
                }`}
              >
                <Code2 className="h-3.5 w-3.5 text-blue-600 dark:text-sky-300" />
                Kod
              </button>
            </div>

            {/* Speed Toggle + Clear + Reset + Run/Stop Controls */}
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setSpeed((s) => (s === 1 ? 2 : 1))}
                title="Simülasyon Hızı"
                className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1.5 text-xs font-bold transition active:scale-95 ${
                  speed === 2
                    ? 'border-sky-400/50 bg-sky-400/15 text-blue-700 dark:text-sky-300'
                    : 'border-slate-200 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800'
                }`}
              >
                <Gauge className="h-3.5 w-3.5" />
                <span>{speed}x</span>
              </button>

              <button
                type="button"
                disabled={isRunning}
                onClick={() => blocklyRef.current?.clearWorkspace()}
                title="Blokları Temizle"
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-600 transition hover:bg-slate-100 disabled:opacity-40 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>

              <button
                type="button"
                onClick={handleCalibrate}
                title="Sahneyi Sıfırla"
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-600 transition hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                <RotateCcw className="h-3.5 w-3.5" />
              </button>

              <button
                type="button"
                onClick={handleRun}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-bold text-white shadow-sm transition active:scale-95 ${
                  isRunning
                    ? 'bg-blue-900 hover:bg-blue-950'
                    : 'bg-blue-600 shadow-blue-600/25 hover:bg-blue-700'
                }`}
              >
                {isRunning ? (
                  <>
                    <Square className="h-3.5 w-3.5 fill-current" />
                    Durdur
                  </>
                ) : (
                  <>
                    <Play className="h-3.5 w-3.5 fill-current" />
                    Çalıştır
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Panel Body */}
          <div className="relative flex flex-1 flex-col">
            <div
              className={`flex flex-1 flex-col ${
                editorTab === 'blocks' ? '' : 'hidden'
              }`}
            >
              <BlocklyWorkspace
                ref={blocklyRef}
                isDark={isDark}
                visible={editorTab === 'blocks'}
                onProgramChange={handleProgramChange}
              />
            </div>

            {editorTab === 'code' && (
              <div className="flex flex-1 flex-col bg-slate-950 p-4 font-mono text-xs text-sky-200">
                <pre className="overflow-x-auto leading-relaxed">
                  {programToPython(parsedProgram.nodes)}
                </pre>
              </div>
            )}
          </div>
        </section>
      </main>

      {/* Mission Complete Modal */}
      {completedStats && (
        <MissionCompleteModal
          missionId={activeMission}
          missionTitle={mission.title}
          blockCount={completedStats.blocks}
          elapsedSeconds={completedStats.seconds}
          onNextMission={() => handleSelectMission('mission-2')}
          onRetry={() => resetStage(activeMission)}
          onClose={() => setCompletedStats(null)}
        />
      )}

      {/* Live QR Share Modal */}
      {qrModalOpen && <QrShareModal onClose={() => setQrModalOpen(false)} />}

      {/* Toast Notification */}
      {toast && (
        <div className="fixed bottom-4 left-1/2 z-50 -translate-x-1/2 rounded-xl border border-blue-800 bg-blue-950 px-4 py-2.5 text-xs font-medium text-sky-100 shadow-xl">
          {toast}
        </div>
      )}
    </div>
  );
}

export default App;
