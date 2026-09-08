const fs = require('fs');
const path = require('path');

const fsp = fs.promises;

// 默认要提取的 package.json 键
const defaultKeysToExtract = [
  'name',
  'nickname',
  'version',
  'description',
  'author',
  'brand',
  'url',
  'compatibility',
  'img',
  'pinmap',
  'state',
  'type',
  'mode',
];

// 与 README 中的板卡展示顺序保持一致
const directoryOrder = [
  'cybercam',
  'jetson_orin_nano',
  'jetson_orin_nx',
  'jetson_agx_orin',
  'raspberrypi_5b',
  'raspberrypi_4b',
  'raspberrypi_0_2w',
  'walnutpi_2',
  'microduck',
  'radxa_zero_3w',
];

async function pathExists(filePath) {
  try {
    await fsp.access(filePath, fs.constants.F_OK);
    return true;
  } catch (error) {
    if (error.code === 'ENOENT') return false;
    throw error;
  }
}

async function readJson(filePath) {
  let content;
  try {
    content = await fsp.readFile(filePath, 'utf8');
  } catch (error) {
    throw new Error(`读取 ${filePath} 失败: ${error.message}`);
  }

  try {
    return JSON.parse(content);
  } catch (error) {
    throw new Error(`解析 ${filePath} 失败: ${error.message}`);
  }
}

function getBoardMetadata(boardJson, subdir) {
  if (typeof boardJson.type !== 'string' || boardJson.type.length === 0) {
    throw new Error(`${subdir}/board.json 缺少有效的 type`);
  }

  const mode = typeof boardJson.mode === 'string' ? [boardJson.mode] : boardJson.mode;
  if (!Array.isArray(mode) || mode.length === 0 || mode.some(item => typeof item !== 'string' || item.length === 0)) {
    throw new Error(`${subdir}/board.json 缺少有效的 mode`);
  }

  return { type: boardJson.type, mode };
}

async function filterPackageJson(packageJson, keysToExtract, subdir, currentDir, boardJson) {
  const filteredJson = {};
  const boardMetadata = getBoardMetadata(boardJson, subdir);
  const descriptionKeys = Object.keys(packageJson).filter(key => key.startsWith('description_'));
  const allKeys = [...keysToExtract, ...descriptionKeys.filter(key => !keysToExtract.includes(key))];

  for (const key of allKeys) {
    if (key === 'mode') {
      filteredJson.mode = boardMetadata.mode;
    } else if (key === 'type') {
      filteredJson.type = boardMetadata.type;
    } else if (key === 'img') {
      filteredJson.img = `${subdir}/board.webp`;
    } else if (key === 'pinmap') {
      const pinmapPath = path.join(currentDir, subdir, 'pinmap.webp');
      filteredJson.pinmap = await pathExists(pinmapPath) ? `${subdir}/pinmap.webp` : '';
    } else if (Object.prototype.hasOwnProperty.call(packageJson, key)) {
      filteredJson[key] = packageJson[key];
    } else {
      filteredJson[key] = key === 'disabled' ? false : '';
    }
  }

  if (packageJson.auth === true) {
    filteredJson.auth = true;
  }

  return filteredJson;
}

function sortDirectories(subdirs) {
  return subdirs.sort((a, b) => {
    const indexA = directoryOrder.indexOf(a);
    const indexB = directoryOrder.indexOf(b);

    if (indexA >= 0 && indexB >= 0) return indexA - indexB;
    if (indexA >= 0) return -1;
    if (indexB >= 0) return 1;
    return a.localeCompare(b);
  });
}

async function main() {
  const currentDir = path.join(__dirname, '..');
  const dirents = await fsp.readdir(currentDir, { withFileTypes: true });
  const subdirs = sortDirectories(
    dirents.filter(dirent => dirent.isDirectory()).map(dirent => dirent.name),
  );
  const libraries = [];

  for (const subdir of subdirs) {
    const boardJsonPath = path.join(currentDir, subdir, 'board.json');
    if (!(await pathExists(boardJsonPath))) continue;

    const packageJsonPath = path.join(currentDir, subdir, 'package.json');
    if (!(await pathExists(packageJsonPath))) {
      throw new Error(`${subdir} 是开发板目录，但缺少 package.json`);
    }

    const packageJson = await readJson(packageJsonPath);
    if (packageJson.hide === true) {
      console.log(`${subdir}/package.json 设置了 hide:true，跳过`);
      continue;
    }

    const boardWebpPath = path.join(currentDir, subdir, 'board.webp');
    if (!(await pathExists(boardWebpPath))) {
      throw new Error(`${subdir} 是开发板目录，但缺少 board.webp`);
    }

    const boardJson = await readJson(boardJsonPath);
    libraries.push(
      await filterPackageJson(packageJson, defaultKeysToExtract, subdir, currentDir, boardJson),
    );
    console.log(`成功读取 ${subdir}/package.json`);
  }

  libraries.sort((a, b) => {
    if (a.disabled === true && b.disabled !== true) return 1;
    if (b.disabled === true && a.disabled !== true) return -1;
    return 0;
  });

  const outputPath = path.join(currentDir, 'boards-linux.json');
  await fsp.writeFile(outputPath, JSON.stringify(libraries, null, 2), 'utf8');
  console.log(`成功将${libraries.length}个库的信息写入到${outputPath}`);
}

main().catch(error => {
  console.error('发生错误:', error.message);
  process.exitCode = 1;
});
