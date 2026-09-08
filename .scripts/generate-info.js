/**
 * 从 package.json 和 board.json 生成 Linux 开发板 info.json。
 *
 * 使用方法:
 *   node generate-info.js
 *   node generate-info.js --all
 *   node generate-info.js cybercam
 *   node generate-info.js --dry-run
 */

const fs = require('fs');
const path = require('path');

const BOARDS_DIR = path.join(__dirname, '..');
const EXCLUDE_DIRS = [
  'node_modules',
  '.git',
  '.github',
  '.scripts',
  'test',
  '参考',
  'archive',
  'template',
];

// Linux 板卡沿用既有 info.json 的 mcu 字段承载主 SoC 信息。
// 已知 SoC 的可选补充信息；新增 SoC 无需在此登记。
const SOC_PROFILES = {
  'canaan:k230': {
    model: 'K230',
    architecture: 'riscv64',
    cores: 2,
    frequency: 1600,
  },
  'nvidia:tegra234': {
    model: 'Tegra234',
    architecture: 'arm64',
  },
  'broadcom:bcm2710a1': {
    model: 'BCM2710A1',
    architecture: 'arm64',
    cores: 4,
    frequency: 1000,
  },
  'broadcom:bcm2711': {
    model: 'BCM2711',
    architecture: 'arm64',
    cores: 4,
    frequency: 1500,
  },
  'broadcom:bcm2712': {
    model: 'BCM2712',
    architecture: 'arm64',
    cores: 4,
    frequency: 2400,
  },
  'allwinner:t527': {
    model: 'T527',
    architecture: 'arm64',
    cores: 8,
    frequency: 1800,
  },
  'rockchip:rk3566': {
    model: 'RK3566',
    architecture: 'arm64',
    cores: 4,
    frequency: 1600,
  },
};

const CONNECTIVITY_CAPABILITIES = {
  wifi: 'wifi',
  bluetooth: 'bluetooth',
  ble: 'ble',
  ethernet: 'ethernet',
  cellular: 'cellular',
  zigbee: 'zigbee',
  thread: 'thread',
};

const INTERFACE_CAPABILITIES = {
  gpio: 'gpio',
  pwm: 'pwm',
  uart: 'uart',
  i2c: 'i2c',
  spi: 'spi',
  i2s: 'i2s',
  can: 'can',
  usb: 'usb',
};

const FEATURE_CAPABILITIES = {
  camera: 'camera',
  display: 'display',
  touch: 'touch',
  audioInput: 'audio-input',
  audioOutput: 'audio-output',
  imu: 'imu',
};

function readJson(filePath) {
  let content;
  try {
    content = fs.readFileSync(filePath, 'utf8');
  } catch (error) {
    throw new Error(`读取 ${filePath} 失败: ${error.message}`);
  }

  try {
    return JSON.parse(content);
  } catch (error) {
    throw new Error(`解析 ${filePath} 失败: ${error.message}`);
  }
}

function validateBoardJson(boardJson, dirName) {
  if (boardJson.core !== 'linux:python') {
    throw new Error(`${dirName}/board.json 的 core 必须为 linux:python`);
  }
  if (
    typeof boardJson.type !== 'string'
    || boardJson.type.split(':').length !== 3
    || boardJson.type.split(':').some(segment => segment.length === 0)
  ) {
    throw new Error(`${dirName}/board.json 缺少有效的 type`);
  }
  if (!boardJson.capabilities || typeof boardJson.capabilities !== 'object' || Array.isArray(boardJson.capabilities)) {
    throw new Error(`${dirName}/board.json 缺少有效的 capabilities`);
  }
  for (const pinKey of ['digitalPins', 'analogPins', 'pwmPins']) {
    if (!Array.isArray(boardJson[pinKey])) {
      throw new Error(`${dirName}/board.json 的 ${pinKey} 必须为数组`);
    }
  }
}

function getSocProfile(boardType) {
  const segments = boardType.split(':');
  const profileKey = `${segments[0]}:${segments[1]}`.toLowerCase();
  const profile = SOC_PROFILES[profileKey] || {};
  const mcu = {
    model: profile.model || segments[1],
  };

  if (profile.architecture) mcu.architecture = profile.architecture;
  if (profile.cores != null) mcu.cores = profile.cores;
  if (profile.frequency != null) {
    mcu.frequency = { value: profile.frequency, unit: 'MHz' };
  }

  return mcu;
}

function extractEnabledCapabilities(capabilities, mapping) {
  return Object.entries(mapping)
    .filter(([capability]) => capabilities[capability] === true)
    .map(([, outputName]) => outputName);
}

function extractTags(pkg) {
  const tags = [];
  const seen = new Set();
  const excluded = new Set(['aily', 'blockly', 'board']);

  for (const keyword of Array.isArray(pkg.keywords) ? pkg.keywords : []) {
    if (typeof keyword !== 'string') continue;
    const normalized = keyword.toLowerCase();
    if (excluded.has(normalized) || seen.has(normalized)) continue;
    seen.add(normalized);
    tags.push(keyword);
  }

  return tags;
}

function generateBoardInfo(dirName, pkg, boardJson) {
  validateBoardJson(boardJson, dirName);
  if (typeof pkg.name !== 'string' || pkg.name.length === 0) {
    throw new Error(`${dirName}/package.json 缺少有效的 name`);
  }

  return {
    $schema: 'board-info-schema',
    name: pkg.name.replace('@aily-project-linux/', ''),
    displayName: pkg.nickname || boardJson.name || pkg.name.replace('@aily-project-linux/', ''),
    brand: pkg.brand || '',
    type: 'board',
    mcu: getSocProfile(boardJson.type),
    connectivity: extractEnabledCapabilities(boardJson.capabilities, CONNECTIVITY_CAPABILITIES),
    gpio: {
      digital: boardJson.digitalPins.length,
      analog: boardJson.analogPins.length,
      pwm: boardJson.pwmPins.length,
    },
    interfaces: extractEnabledCapabilities(boardJson.capabilities, INTERFACE_CAPABILITIES),
    features: extractEnabledCapabilities(boardJson.capabilities, FEATURE_CAPABILITIES),
    core: boardJson.type,
    tags: extractTags(pkg),
  };
}

function getBoardDirs() {
  const boardDirs = [];
  for (const item of fs.readdirSync(BOARDS_DIR)) {
    const itemPath = path.join(BOARDS_DIR, item);
    if (EXCLUDE_DIRS.includes(item) || !fs.statSync(itemPath).isDirectory()) continue;

    const boardPath = path.join(itemPath, 'board.json');
    if (!fs.existsSync(boardPath)) continue;

    boardDirs.push({
      name: item,
      pkgPath: path.join(itemPath, 'package.json'),
      boardPath,
      infoPath: path.join(itemPath, 'info.json'),
    });
  }

  return boardDirs;
}

function main() {
  const args = process.argv.slice(2);
  const supportedFlags = new Set(['--all', '--dry-run', '--help']);
  const unknownFlags = args.filter(arg => arg.startsWith('--') && !supportedFlags.has(arg));
  if (unknownFlags.length > 0) {
    throw new Error(`未知参数: ${unknownFlags.join(', ')}`);
  }
  if (args.includes('--help')) {
    console.log('使用方法: node .scripts/generate-info.js [--all] [--dry-run] [开发板目录]');
    return;
  }
  const regenerateAll = args.includes('--all');
  const dryRun = args.includes('--dry-run');
  const specificBoards = args.filter(arg => !arg.startsWith('--'));
  if (specificBoards.length > 1) {
    throw new Error('一次只能指定一个开发板目录');
  }
  const specificBoard = specificBoards[0];

  console.log('info.json 自动生成脚本');
  console.log('========================\n');
  if (dryRun) console.log('[ 预览模式 - 不会实际写入文件 ]\n');

  const boardDirs = getBoardDirs();
  if (specificBoard && !boardDirs.some(board => board.name === specificBoard)) {
    throw new Error(`未找到开发板目录: ${specificBoard}`);
  }

  let generated = 0;
  let skipped = 0;
  let errors = 0;

  for (const board of boardDirs) {
    if (specificBoard && board.name !== specificBoard) continue;

    try {
      const pkg = readJson(board.pkgPath);
      if (pkg.hide === true) {
        console.log(`⏭  ${board.name} - package.json 设置了 hide:true，跳过`);
        skipped++;
        continue;
      }
      if (!regenerateAll && fs.existsSync(board.infoPath)) {
        console.log(`⏭  ${board.name} - 已存在，跳过`);
        skipped++;
        continue;
      }
      const boardJson = readJson(board.boardPath);
      const info = generateBoardInfo(board.name, pkg, boardJson);

      if (dryRun) {
        console.log(`\n📋 ${board.name} (Linux 板卡):`);
        console.log(`${JSON.stringify(info, null, 2)}\n`);
      } else {
        fs.writeFileSync(board.infoPath, JSON.stringify(info, null, 2), 'utf8');
        console.log(`✅ ${board.name} - Linux 板卡`);
      }
      generated++;
    } catch (error) {
      console.error(`❌ ${board.name} - 错误: ${error.message}`);
      errors++;
    }
  }

  console.log('\n========================');
  console.log(`生成: ${generated}, 跳过: ${skipped}, 错误: ${errors}`);
  if (errors > 0) process.exitCode = 1;
}

try {
  main();
} catch (error) {
  console.error(`发生错误: ${error.message}`);
  process.exitCode = 1;
}
