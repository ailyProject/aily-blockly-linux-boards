const fs = require('fs');
const path = require('path');

const fsp = fs.promises;

const defaultKeysToExtract = [
  'name',
  'nickname',
  'description',
  'brand',
  'url',
  'compatibility',
];

const directoryOrder = [
  'cybercam',
  'jetson_orin_nano',
  'jetson_orin_nx',
  'jetson_agx_orin',
  'raspberrypi_5b',
  'raspberrypi_4b',
  'raspberrypi_0_2w',
  'walnutpi_2',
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

function filterPackageJson(packageJson, keysToExtract) {
  const filteredJson = {};
  for (const key of keysToExtract) {
    filteredJson[key] = Object.prototype.hasOwnProperty.call(packageJson, key)
      ? packageJson[key]
      : '';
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

    libraries.push(filterPackageJson(packageJson, defaultKeysToExtract));
    console.log(`成功读取 ${subdir}/package.json`);
  }

  libraries.sort((a, b) => {
    if (a.disabled === true && b.disabled !== true) return 1;
    if (b.disabled === true && a.disabled !== true) return -1;
    return 0;
  });

  const outputPath = path.join(currentDir, 'boards-python-ai.json');
  await fsp.writeFile(outputPath, JSON.stringify(libraries), 'utf8');
  console.log(`成功将${libraries.length}个库的信息写入到${outputPath}`);
}

main().catch(error => {
  console.error('发生错误:', error.message);
  process.exitCode = 1;
});
