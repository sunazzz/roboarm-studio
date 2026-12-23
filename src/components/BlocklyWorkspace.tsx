import { useEffect, useImperativeHandle, useRef, forwardRef } from 'react';
import * as Blockly from 'blockly';
import {
  ParsedWorkspace,
  ROBOARM_DARK_THEME,
  ROBOARM_LIGHT_THEME,
  ROBOARM_TOOLBOX,
  extractProgramFromWorkspace,
  registerRoboarmBlocks,
} from '../engine/blocklySetup';

export interface BlocklyWorkspaceHandle {
  highlightBlock: (blockId: string | null) => void;
  clearWorkspace: () => void;
  getParsedProgram: () => ParsedWorkspace;
  saveState: () => Record<string, unknown>;
  loadState: (state: Record<string, unknown> | null) => void;
}

interface BlocklyWorkspaceProps {
  isDark: boolean;
  visible: boolean;
  onProgramChange: (parsed: ParsedWorkspace) => void;
}

export const BlocklyWorkspace = forwardRef<
  BlocklyWorkspaceHandle,
  BlocklyWorkspaceProps
>(function BlocklyWorkspace({ isDark, visible, onProgramChange }, ref) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const workspaceRef = useRef<Blockly.WorkspaceSvg | null>(null);
  const onProgramChangeRef = useRef(onProgramChange);
  onProgramChangeRef.current = onProgramChange;

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    registerRoboarmBlocks();

    const workspace = Blockly.inject(container, {
      toolbox: ROBOARM_TOOLBOX,
      renderer: 'zelos',
      theme: isDark ? ROBOARM_DARK_THEME : ROBOARM_LIGHT_THEME,
      grid: {
        spacing: 22,
        length: 2,
        colour: 'rgba(125, 211, 252, 0.25)',
        snap: true,
      },
      zoom: {
        controls: true,
        wheel: false,
        startScale: 0.85,
        maxScale: 1.4,
        minScale: 0.5,
        scaleSpeed: 1.1,
      },
      trashcan: true,
      move: {
        scrollbars: true,
        drag: true,
        wheel: true,
      },
      sounds: false,
    });

    workspaceRef.current = workspace;

    const handleChange = () => {
      onProgramChangeRef.current(extractProgramFromWorkspace(workspace));
    };

    workspace.addChangeListener(handleChange);
    handleChange();

    const resizeObserver = new ResizeObserver(() => {
      Blockly.svgResize(workspace);
    });
    resizeObserver.observe(container);

    return () => {
      resizeObserver.disconnect();
      workspace.removeChangeListener(handleChange);
      workspace.dispose();
      workspaceRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Update theme dynamically
  useEffect(() => {
    const ws = workspaceRef.current;
    if (!ws) return;
    ws.setTheme(isDark ? ROBOARM_DARK_THEME : ROBOARM_LIGHT_THEME);
  }, [isDark]);

  // Trigger resize when tab becomes visible again
  useEffect(() => {
    if (visible && workspaceRef.current) {
      window.requestAnimationFrame(() => {
        if (workspaceRef.current) {
          Blockly.svgResize(workspaceRef.current);
        }
      });
    }
  }, [visible]);

  useImperativeHandle(ref, () => ({
    highlightBlock(blockId: string | null) {
      workspaceRef.current?.highlightBlock(blockId);
    },
    clearWorkspace() {
      workspaceRef.current?.clear();
    },
    getParsedProgram() {
      if (!workspaceRef.current) {
        return { hasStartBlock: false, nodes: [] };
      }
      return extractProgramFromWorkspace(workspaceRef.current);
    },
    saveState() {
      if (!workspaceRef.current) return {};
      return Blockly.serialization.workspaces.save(workspaceRef.current);
    },
    loadState(state: Record<string, unknown> | null) {
      const ws = workspaceRef.current;
      if (!ws) return;
      ws.clear();
      if (state && Object.keys(state).length > 0) {
        Blockly.serialization.workspaces.load(state, ws);
      }
    },
  }));

  return (
    <div
      ref={containerRef}
      className="relative isolate z-0 h-full min-h-[420px] w-full flex-1 overflow-hidden lg:min-h-[520px]"
    />
  );
});
