import * as Blockly from 'blockly';
import {
  CountLoopBlock,
  InitDriverBlock,
  ProgramNode,
  ServoAngleBlock,
  ServoChannel,
  WaitBlock,
} from '../types/robot';

let registered = false;

export function registerRoboarmBlocks(): void {
  if (registered) return;
  registered = true;

  // 1. Başlangıçta (C-Block Hat)
  Blockly.Blocks['roboarm_on_start'] = {
    init(this: Blockly.Block) {
      this.appendDummyInput().appendField('⚡ Başlangıçta');
      this.appendStatementInput('DO').setCheck(null);
      this.setStyle('start_blocks');
      this.setTooltip('Program çalıştırıldığında içindeki bloklar sırayla yürütülür.');
    },
  };

  // 2. Motor sürücü başlat
  Blockly.Blocks['roboarm_init_driver'] = {
    init(this: Blockly.Block) {
      this.appendDummyInput().appendField('⚙ Motor sürücü başlat · PWM 4 Kanal');
      this.setPreviousStatement(true, null);
      this.setNextStatement(true, null);
      this.setStyle('servo_blocks');
      this.setTooltip('Robot kol servolarını başlangıç konumuna kalibre eder.');
    },
  };

  // 3. Sürücü Servo [1..4] açı [Number/Var] °
  Blockly.Blocks['roboarm_servo_angle'] = {
    init(this: Blockly.Block) {
      this.appendValueInput('ANGLE')
        .setCheck('Number')
        .appendField('Sürücü Servo')
        .appendField(
          new Blockly.FieldDropdown([
            ['1: Taban', '1'],
            ['2: Omuz', '2'],
            ['3: Dirsek', '3'],
            ['4: Tutucu', '4'],
          ]),
          'CHANNEL',
        )
        .appendField('açı');
      this.appendDummyInput().appendField('°');
      this.setInputsInline(true);
      this.setPreviousStatement(true, null);
      this.setNextStatement(true, null);
      this.setStyle('servo_blocks');
      this.setTooltip('Seçilen servoyu belirtilen dereceye (0-180°) döndürür.');
    },
  };

  // 4. [MS] ms bekle
  Blockly.Blocks['roboarm_wait_ms'] = {
    init(this: Blockly.Block) {
      this.appendValueInput('MS').setCheck('Number');
      this.appendDummyInput().appendField('ms bekle');
      this.setInputsInline(true);
      this.setPreviousStatement(true, null);
      this.setNextStatement(true, null);
      this.setStyle('time_blocks');
      this.setTooltip('Belirtilen milisaniye kadar bekler.');
    },
  };

  // 5. Say [var] başlangıç [FROM] bitiş [TO] adım [STEP] yap
  Blockly.Blocks['roboarm_count_loop'] = {
    init(this: Blockly.Block) {
      this.appendDummyInput()
        .appendField('Say')
        .appendField(
          new Blockly.FieldDropdown([
            ['aci', 'aci'],
            ['hiz', 'hiz'],
            ['i', 'i'],
          ]),
          'VAR',
        );
      this.appendValueInput('FROM').setCheck('Number').appendField('başlangıç');
      this.appendValueInput('TO').setCheck('Number').appendField('bitiş');
      this.appendValueInput('STEP').setCheck('Number').appendField('adım');
      this.appendStatementInput('DO').setCheck(null).appendField('yap');
      this.setInputsInline(true);
      this.setPreviousStatement(true, null);
      this.setNextStatement(true, null);
      this.setStyle('loop_blocks');
      this.setTooltip('Değişkeni başlangıçtan bitişe adım adım sayarak içindeki blokları tekrarlar.');
    },
  };

  // 6. Değişken bloğu ([aci])
  Blockly.Blocks['roboarm_var_get'] = {
    init(this: Blockly.Block) {
      this.appendDummyInput().appendField(
        new Blockly.FieldDropdown([
          ['aci', 'aci'],
          ['hiz', 'hiz'],
          ['i', 'i'],
        ]),
        'VAR',
      );
      this.setOutput(true, 'Number');
      this.setStyle('var_blocks');
      this.setTooltip('Döngü değişkeninin o anki değerini okur.');
    },
  };
}

// 3-Shades-of-Blue Blockly Styles
const BLOCK_STYLES = {
  start_blocks: {
    colourPrimary: '#1e3a8a',   // Gece Laciverti
    colourSecondary: '#172554',
    colourTertiary: '#3b82f6',
  },
  servo_blocks: {
    colourPrimary: '#2563eb',   // Kraliyet Mavisi
    colourSecondary: '#1d4ed8',
    colourTertiary: '#60a5fa',
  },
  loop_blocks: {
    colourPrimary: '#1e40af',   // Koyu Mavi
    colourSecondary: '#1e3a8a',
    colourTertiary: '#38bdf8',
  },
  time_blocks: {
    colourPrimary: '#0284c7',   // Açık/Gök Mavisi
    colourSecondary: '#0369a1',
    colourTertiary: '#7dd3fc',
  },
  var_blocks: {
    colourPrimary: '#38bdf8',   // Buz Mavisi
    colourSecondary: '#0ea5e9',
    colourTertiary: '#bae6fd',
  },
  math_blocks: {
    colourPrimary: '#0ea5e9',
    colourSecondary: '#0284c7',
    colourTertiary: '#7dd3fc',
  },
};

export const ROBOARM_DARK_THEME = Blockly.Theme.defineTheme('roboarm_dark', {
  name: 'roboarm_dark',
  base: Blockly.Themes.Classic,
  blockStyles: BLOCK_STYLES,
  componentStyles: {
    workspaceBackgroundColour: '#090f1d',
    toolboxBackgroundColour: '#0f172a',
    toolboxForegroundColour: '#e2e8f0',
    flyoutBackgroundColour: '#111c33',
    flyoutForegroundColour: '#f8fafc',
    flyoutOpacity: 0.96,
    scrollbarColour: '#1e3a8a',
    scrollbarOpacity: 0.28,
    insertionMarkerColour: '#7dd3fc',
    insertionMarkerOpacity: 0.5,
  },
  fontStyle: {
    family: 'Inter, -apple-system, BlinkMacSystemFont, sans-serif',
    weight: '600',
    size: 11,
  },
});

export const ROBOARM_LIGHT_THEME = Blockly.Theme.defineTheme('roboarm_light', {
  name: 'roboarm_light',
  base: Blockly.Themes.Classic,
  blockStyles: BLOCK_STYLES,
  componentStyles: {
    workspaceBackgroundColour: '#f8fafc',
    toolboxBackgroundColour: '#e2e8f0',
    toolboxForegroundColour: '#0f172a',
    flyoutBackgroundColour: '#f1f5f9',
    flyoutForegroundColour: '#0f172a',
    flyoutOpacity: 0.96,
    scrollbarColour: '#2563eb',
    scrollbarOpacity: 0.45,
    insertionMarkerColour: '#2563eb',
    insertionMarkerOpacity: 0.4,
  },
  fontStyle: {
    family: 'Inter, -apple-system, BlinkMacSystemFont, sans-serif',
    weight: '600',
    size: 11,
  },
});

export const ROBOARM_TOOLBOX: Blockly.utils.toolbox.ToolboxDefinition = {
  kind: 'categoryToolbox',
  contents: [
    {
      kind: 'category',
      name: 'Başlangıç',
      colour: '#1e3a8a',
      contents: [
        { kind: 'block', type: 'roboarm_on_start' },
        { kind: 'block', type: 'roboarm_init_driver' },
      ],
    },
    {
      kind: 'category',
      name: 'Servo',
      colour: '#2563eb',
      contents: [
        {
          kind: 'block',
          type: 'roboarm_servo_angle',
          inputs: {
            ANGLE: {
              shadow: {
                type: 'math_number',
                fields: { NUM: 90 },
              },
            },
          },
        },
      ],
    },
    {
      kind: 'category',
      name: 'Döngü',
      colour: '#1e40af',
      contents: [
        {
          kind: 'block',
          type: 'roboarm_count_loop',
          inputs: {
            FROM: { shadow: { type: 'math_number', fields: { NUM: 45 } } },
            TO: { shadow: { type: 'math_number', fields: { NUM: 135 } } },
            STEP: { shadow: { type: 'math_number', fields: { NUM: 15 } } },
          },
        },
      ],
    },
    {
      kind: 'category',
      name: 'Zaman',
      colour: '#0284c7',
      contents: [
        {
          kind: 'block',
          type: 'roboarm_wait_ms',
          inputs: {
            MS: { shadow: { type: 'math_number', fields: { NUM: 300 } } },
          },
        },
      ],
    },
    {
      kind: 'category',
      name: 'Değişken',
      colour: '#38bdf8',
      contents: [
        { kind: 'block', type: 'roboarm_var_get' },
        { kind: 'block', type: 'math_number', fields: { NUM: 90 } },
      ],
    },
  ],
};

function readNumberInput(block: Blockly.Block, inputName: string, fallback: number): number {
  const target = block.getInputTargetBlock(inputName);
  if (!target) return fallback;
  if (target.type === 'math_number') {
    const val = Number(target.getFieldValue('NUM'));
    return Number.isNaN(val) ? fallback : val;
  }
  return fallback;
}

function parseStatementChain(firstBlock: Blockly.Block | null): ProgramNode[] {
  const nodes: ProgramNode[] = [];
  let current = firstBlock;

  while (current) {
    if (current.type === 'roboarm_init_driver') {
      const node: InitDriverBlock = { id: current.id, kind: 'init_driver' };
      nodes.push(node);
    } else if (current.type === 'roboarm_servo_angle') {
      const ch = Number(current.getFieldValue('CHANNEL')) as ServoChannel;
      const angleBlock = current.getInputTargetBlock('ANGLE');
      let angleMode: 'number' | 'var' = 'number';
      let angle = 90;
      let varName = 'aci';

      if (angleBlock?.type === 'roboarm_var_get') {
        angleMode = 'var';
        varName = String(angleBlock.getFieldValue('VAR') || 'aci');
      } else {
        angle = readNumberInput(current, 'ANGLE', 90);
      }

      const node: ServoAngleBlock = {
        id: current.id,
        kind: 'servo',
        channel: ch,
        angleMode,
        angle,
        varName,
      };
      nodes.push(node);
    } else if (current.type === 'roboarm_wait_ms') {
      const node: WaitBlock = {
        id: current.id,
        kind: 'wait',
        ms: Math.max(20, readNumberInput(current, 'MS', 300)),
      };
      nodes.push(node);
    } else if (current.type === 'roboarm_count_loop') {
      const varName = String(current.getFieldValue('VAR') || 'aci');
      const from = readNumberInput(current, 'FROM', 45);
      const to = readNumberInput(current, 'TO', 135);
      const step = Math.max(1, Math.abs(readNumberInput(current, 'STEP', 15)));
      const children = parseStatementChain(current.getInputTargetBlock('DO'));

      const node: CountLoopBlock = {
        id: current.id,
        kind: 'count_loop',
        varName,
        from,
        to,
        step,
        children,
      };
      nodes.push(node);
    }

    current = current.getNextBlock();
  }

  return nodes;
}

export interface ParsedWorkspace {
  hasStartBlock: boolean;
  nodes: ProgramNode[];
}

export function extractProgramFromWorkspace(
  workspace: Blockly.WorkspaceSvg,
): ParsedWorkspace {
  const startBlocks = workspace.getBlocksByType('roboarm_on_start', false);
  if (startBlocks.length === 0) {
    return { hasStartBlock: false, nodes: [] };
  }
  const firstChild = startBlocks[0].getInputTargetBlock('DO');
  return {
    hasStartBlock: true,
    nodes: parseStatementChain(firstChild),
  };
}
