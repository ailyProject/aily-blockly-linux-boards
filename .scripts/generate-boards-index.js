/**
 * 从各开发板目录的 info.json 生成 boards-python-index.json。
 * 使用方法: node generate-boards-index.js
 */

const fs = require('fs');
const path = require('path');

const BOARDS_DIR = path.join(__dirname, '..');
const OUTPUT_FILE = path.join(BOARDS_DIR, 'boards-python-index.json');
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

function getBoardDirs() {
  const boardDirs = [];
  for (const item of fs.readdirSync(BOARDS_DIR)) {
    const itemPath = path.join(BOARDS_DIR, item);
    if (EXCLUDE_DIRS.includes(item) || !fs.statSync(itemPath).isDirectory()) continue;

    const boardPath = path.join(itemPath, 'board.json');
    if (!fs.existsSync(boardPath)) continue;

    boardDirs.push({
      name: item,
      packagePath: path.join(itemPath, 'package.json'),
      infoPath: path.join(itemPath, 'info.json'),
    });
  }
  return boardDirs;
}

function convertToKB(memory) {
  if (!memory || memory.value == null) return 0;

  const value = memory.value;
  const unit = (memory.unit || 'KB').toUpperCase();
  switch (unit) {
    case 'B':
      return Math.round(value / 1024);
    case 'KB':
      return value;
    case 'MB':
      return value * 1024;
    case 'GB':
      return value * 1024 * 1024;
    default:
      return value;
  }
}

function parseBoardInfo(infoPath, dirName) {
  let info;
  try {
    info = JSON.parse(fs.readFileSync(infoPath, 'utf8'));
  } catch (error) {
    throw new Error(`解析 ${infoPath} 失败: ${error.message}`);
  }

  if (!info || typeof info !== 'object' || Array.isArray(info)) {
    throw new Error(`${infoPath} 的根节点必须为对象`);
  }

  if (info.type === 'series') {
    return {
      name: info.name || dirName,
      displayName: info.displayName || info.name || dirName,
      brand: info.brand || '',
      type: 'series',
      mcu: info.seriesInfo?.baseArchitecture ? `${info.displayName} Series` : '',
      architecture: info.seriesInfo?.baseArchitecture || '',
      cores: 0,
      frequency: info.seriesInfo?.frequencyRange?.max ?? 0,
      frequencyMin: info.seriesInfo?.frequencyRange?.min ?? 0,
      frequencyUnit: info.seriesInfo?.frequencyRange?.unit || 'MHz',
      flash: convertToKB(info.seriesInfo?.flashRange
        ? { value: info.seriesInfo.flashRange.max, unit: info.seriesInfo.flashRange.unit }
        : null),
      flashMin: convertToKB(info.seriesInfo?.flashRange
        ? { value: info.seriesInfo.flashRange.min, unit: info.seriesInfo.flashRange.unit }
        : null),
      sram: convertToKB(info.seriesInfo?.sramRange
        ? { value: info.seriesInfo.sramRange.max, unit: info.seriesInfo.sramRange.unit }
        : null),
      sramMin: convertToKB(info.seriesInfo?.sramRange
        ? { value: info.seriesInfo.sramRange.min, unit: info.seriesInfo.sramRange.unit }
        : null),
      psram: 0,
      connectivity: info.commonSpecs?.connectivity || [],
      interfaces: info.commonSpecs?.interfaces || [],
      gpio: { digital: 0, analog: 0, pwm: 0 },
      voltage: info.commonSpecs?.voltage?.operating ?? 0,
      core: info.core || '',
      features: info.commonSpecs?.features || [],
      tags: info.tags || [],
      variantCount: (info.variants || []).length,
      variants: (info.variants || []).map(variant => variant.model),
      packageOptions: info.seriesInfo?.packageOptions || [],
      selectionGuide: info.selectionGuide || null,
    };
  }

  if (info.type !== 'board') {
    throw new Error(`${infoPath} 的 type 必须为 board 或 series`);
  }

  return {
    name: info.name || dirName,
    displayName: info.displayName || info.name || dirName,
    brand: info.brand || '',
    type: 'board',
    mcu: info.mcu?.model || '',
    architecture: info.mcu?.architecture || '',
    cores: info.mcu?.cores ?? 0,
    frequency: info.mcu?.frequency?.value ?? 0,
    frequencyUnit: info.mcu?.frequency?.unit || 'MHz',
    flash: convertToKB(info.memory?.flash),
    sram: convertToKB(info.memory?.sram),
    psram: convertToKB(info.memory?.psram),
    connectivity: info.connectivity || [],
    interfaces: info.interfaces || [],
    gpio: {
      digital: info.gpio?.digital ?? 0,
      analog: info.gpio?.analog ?? 0,
      pwm: info.gpio?.pwm ?? 0,
    },
    voltage: info.voltage?.operating ?? 0,
    core: info.core || '',
    features: info.features || [],
    tags: info.tags || [],
  };
}

function printStatistics(boards) {
  console.log('\n=== 统计信息 ===');

  const archCount = {};
  for (const board of boards) {
    const architecture = board.architecture || 'unknown';
    archCount[architecture] = (archCount[architecture] || 0) + 1;
  }
  console.log('\n架构分布:');
  for (const [architecture, count] of Object.entries(archCount).sort((a, b) => b[1] - a[1])) {
    console.log(`  ${architecture}: ${count}`);
  }

  const brandCount = {};
  for (const board of boards) {
    const brand = board.brand || 'unknown';
    brandCount[brand] = (brandCount[brand] || 0) + 1;
  }
  console.log('\n品牌分布:');
  for (const [brand, count] of Object.entries(brandCount).sort((a, b) => b[1] - a[1])) {
    console.log(`  ${brand}: ${count}`);
  }

  const connectivityCount = {};
  for (const board of boards) {
    for (const connectivity of board.connectivity || []) {
      connectivityCount[connectivity] = (connectivityCount[connectivity] || 0) + 1;
    }
  }
  console.log('\n连接方式分布:');
  for (const [connectivity, count] of Object.entries(connectivityCount).sort((a, b) => b[1] - a[1])) {
    console.log(`  ${connectivity}: ${count}`);
  }
}

function generateIndex() {
  console.log('开始生成开发板索引...\n');
  const boardDirs = getBoardDirs();
  console.log(`找到 ${boardDirs.length} 个开发板目录\n`);

  const boards = [];
  const failures = [];
  for (const { name, packagePath, infoPath } of boardDirs) {
    try {
      const packageJson = JSON.parse(fs.readFileSync(packagePath, 'utf8'));
      if (packageJson.hide === true) {
        console.log(`- ${name} (package.json 设置了 hide:true，跳过)`);
        continue;
      }
      boards.push(parseBoardInfo(infoPath, name));
      console.log(`✓ ${name}`);
    } catch (error) {
      failures.push(error.message);
      console.error(`✗ ${name}: ${error.message}`);
    }
  }

  if (failures.length > 0) {
    throw new Error(`${failures.length} 个 info.json 解析失败，未生成索引`);
  }

  boards.sort((a, b) => a.name.localeCompare(b.name));
  const index = {
    $schema: 'boards-index-schema',
    version: '1.0.0',
    generated: new Date().toISOString(),
    count: boards.length,
    boards,
  };
  fs.writeFileSync(OUTPUT_FILE, JSON.stringify(index), 'utf8');

  console.log('\n索引生成完成！');
  console.log(`成功: ${boards.length}, 失败: 0`);
  console.log(`输出文件: ${OUTPUT_FILE}`);
  printStatistics(boards);
}

try {
  generateIndex();
} catch (error) {
  console.error(`生成索引失败: ${error.message}`);
  process.exitCode = 1;
}
