const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const { execFileSync } = require('node:child_process');

const repositoryRoot = path.resolve(__dirname, '..');
const expectedConnectors = {
  cybercam: ['ssh', 'serial'],
  jetson_agx_orin: ['ssh'],
  jetson_orin_nano: ['ssh'],
  jetson_orin_nx: ['ssh'],
  microduck: ['ssh'],
  radxa_zero_3w: ['ssh'],
  raspberrypi_0_2w: ['ssh'],
  raspberrypi_4b: ['ssh'],
  raspberrypi_5b: ['ssh'],
  walnutpi_2: ['ssh'],
};

const jetsonBoards = [
  'jetson_orin_nano',
  'jetson_orin_nx',
  'jetson_agx_orin',
];

const portableFeatureLibraries = [
  '@aily-project-linux/lib-file',
  '@aily-project-linux/lib-json',
  '@aily-project-linux/lib-vision',
  '@aily-project-linux/lib-network',
  '@aily-project-linux/lib-filesystem',
  '@aily-project-linux/lib-camera',
  '@aily-project-linux/lib-serial',
  '@aily-project-linux/lib-audio',
];

const templateLibraries = {
  cybercam: [
    '@aily-project-linux/lib-cybercam',
    '@aily-project-linux/lib-cybercam-cv',
    '@aily-project-linux/lib-cybercam-gpio',
    '@aily-project-linux/lib-vision',
    '@aily-project-linux/lib-network',
    '@aily-project-linux/lib-file',
    '@aily-project-linux/lib-json',
    '@aily-project-linux/lib-filesystem',
    '@aily-project-linux/lib-serial',
  ],
  jetson_agx_orin: [...portableFeatureLibraries, '@aily-project-linux/lib-jetson-gpio', '@aily-project-linux/lib-gstreamer'],
  jetson_orin_nano: [...portableFeatureLibraries, '@aily-project-linux/lib-jetson-gpio', '@aily-project-linux/lib-gstreamer'],
  jetson_orin_nx: [...portableFeatureLibraries, '@aily-project-linux/lib-jetson-gpio', '@aily-project-linux/lib-gstreamer'],
  microduck: [
    '@aily-project-linux/lib-file',
    '@aily-project-linux/lib-json',
    '@aily-project-linux/lib-network',
    '@aily-project-linux/lib-filesystem',
    '@aily-project-linux/lib-serial',
  ],
  radxa_zero_3w: [
    '@aily-project-linux/lib-file',
    '@aily-project-linux/lib-json',
    '@aily-project-linux/lib-network',
    '@aily-project-linux/lib-filesystem',
    '@aily-project-linux/lib-serial',
  ],
  raspberrypi_0_2w: [
    ...portableFeatureLibraries,
    '@aily-project-linux/lib-gpio',
    '@aily-project-linux/lib-gpiozero-devices',
    '@aily-project-linux/lib-rpi-i2c',
    '@aily-project-linux/lib-rpi-spi',
    '@aily-project-linux/lib-rpi-picamera2',
  ],
  raspberrypi_4b: [
    ...portableFeatureLibraries,
    '@aily-project-linux/lib-gpio',
    '@aily-project-linux/lib-gpiozero-devices',
    '@aily-project-linux/lib-rpi-i2c',
    '@aily-project-linux/lib-rpi-spi',
    '@aily-project-linux/lib-rpi-picamera2',
  ],
  raspberrypi_5b: [
    ...portableFeatureLibraries,
    '@aily-project-linux/lib-gpio',
    '@aily-project-linux/lib-gpiozero-devices',
    '@aily-project-linux/lib-rpi-i2c',
    '@aily-project-linux/lib-rpi-spi',
    '@aily-project-linux/lib-rpi-picamera2',
  ],
  walnutpi_2: [...portableFeatureLibraries, '@aily-project-linux/lib-adafruit-blinka', '@aily-project-linux/lib-gstreamer'],
};

const pythonFoundationLibraries = [
  '@aily-project-linux/lib-core',
  '@aily-project-linux/lib-core-logic',
  '@aily-project-linux/lib-core-loop',
  '@aily-project-linux/lib-core-math',
  '@aily-project-linux/lib-core-text',
  '@aily-project-linux/lib-core-variables',
  '@aily-project-linux/lib-datetime',
];

const cybercamTemplateLibraries = [
  ...pythonFoundationLibraries,
  '@aily-project-linux/lib-cybercam',
  '@aily-project-linux/lib-cybercam-cv',
  '@aily-project-linux/lib-cybercam-gpio',
  '@aily-project-linux/lib-vision',
  '@aily-project-linux/lib-network',
  '@aily-project-linux/lib-file',
  '@aily-project-linux/lib-json',
  '@aily-project-linux/lib-filesystem',
  '@aily-project-linux/lib-serial',
];

function readJson(...segments) {
  return JSON.parse(fs.readFileSync(path.join(repositoryRoot, ...segments), 'utf8'));
}

test('info generation accepts a new SoC without registration', t => {
  const temporaryRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'aily-new-soc-'));
  t.after(() => fs.rmSync(temporaryRoot, { recursive: true, force: true }));
  const scriptsDirectory = path.join(temporaryRoot, '.scripts');
  const boardDirectory = path.join(temporaryRoot, 'new_board');
  fs.mkdirSync(scriptsDirectory);
  fs.mkdirSync(boardDirectory);
  const generatorPath = path.join(scriptsDirectory, 'generate-info.js');
  fs.copyFileSync(path.join(repositoryRoot, '.scripts', 'generate-info.js'), generatorPath);
  const board = { ...readJson('cybercam', 'board.json'), type: 'new_vendor:new_soc:new_board' };
  fs.writeFileSync(path.join(boardDirectory, 'board.json'), JSON.stringify(board));
  fs.writeFileSync(path.join(boardDirectory, 'package.json'), JSON.stringify({
    name: '@aily-project-linux/board-new_board',
  }));

  execFileSync(process.execPath, [generatorPath, '--all'], { stdio: 'pipe' });
  const info = JSON.parse(fs.readFileSync(path.join(boardDirectory, 'info.json'), 'utf8'));
  assert.deepEqual(info.mcu, { model: 'new_soc' });
  assert.equal(info.core, board.type);
});

test('repository scripts support the Linux npm scope', () => {
  assert.doesNotThrow(() => execFileSync(
    process.execPath,
    ['.scripts/validate-boards-compliance.js', 'cybercam'],
    { cwd: repositoryRoot, stdio: 'pipe' },
  ));

  const infoPreview = execFileSync(
    process.execPath,
    ['.scripts/generate-info.js', '--all', '--dry-run', 'cybercam'],
    { cwd: repositoryRoot, encoding: 'utf8' },
  );
  assert.match(infoPreview, /"name": "board-cybercam"/);
  assert.doesNotMatch(infoPreview, /"name": "@aily-project-linux\//);
});

for (const [boardDirectory, connectors] of Object.entries(expectedConnectors)) {
  test(`${boardDirectory} uses the compact Python board metadata contract`, () => {
    const board = readJson(boardDirectory, 'board.json');
    const project = readJson(boardDirectory, 'template', 'package.json');
    const starter = readJson(boardDirectory, 'template', 'project.abi');

    assert.equal(board.core, 'linux:python');
    assert.deepEqual(board.mode, ['python']);
    assert.deepEqual(board.connector, connectors);
    assert.equal(Object.hasOwn(board, 'runtime'), false);
    assert.equal(Object.hasOwn(board, 'devmode'), false);
    assert.ok(board.connector.every(connector => connector === 'ssh' || connector === 'serial'));

    assert.equal(project.devmode, 'python');
    for (const packageName of pythonFoundationLibraries) {
      assert.equal(project.dependencies[packageName], '0.0.1');
    }
    assert.deepEqual(
      Object.keys(project.dependencies).filter(packageName => packageName.startsWith('@aily-project-linux/lib-')),
      [...pythonFoundationLibraries, ...templateLibraries[boardDirectory]],
    );
    assert.deepEqual(
      Object.keys(project.dependencies).filter(packageName => packageName.startsWith('@aily-project-linux/lib-')),
      [...pythonFoundationLibraries, ...templateLibraries[boardDirectory]],
    );
    assert.deepEqual(
      starter.blocks.blocks.map(block => block.type),
      ['python_start', 'python_forever'],
    );
  });
}

test('cybercam template declares the current foundation and board-specific libraries', () => {
  const project = readJson('cybercam', 'template', 'package.json');
  for (const packageName of cybercamTemplateLibraries) {
    assert.equal(project.dependencies[packageName], '0.0.1');
  }
});

for (const boardDirectory of jetsonBoards) {
  test(`${boardDirectory} is a complete NVIDIA SSH board package`, () => {
    const board = readJson(boardDirectory, 'board.json');
    const packageMetadata = readJson(boardDirectory, 'package.json');
    const project = readJson(boardDirectory, 'template', 'package.json');

    assert.match(board.type, /^nvidia:tegra234:jetson_/);
    assert.equal(packageMetadata.nickname, board.name);
    assert.equal(packageMetadata.name, `@aily-project-linux/board-${boardDirectory}`);
    assert.equal(project.board, board.name);
    assert.equal(project.dependencies[packageMetadata.name], '0.0.1');
    assert.deepEqual(readJson(boardDirectory, 'menu.json'), []);
    assert.ok(fs.readFileSync(path.join(repositoryRoot, boardDirectory, 'readme.md'), 'utf8').length > 0);
    assert.deepEqual(board.cameraConfig.supportedModels, ['usb-uvc']);
    assert.equal(new Set(board.digitalPins.map(([, value]) => value)).size, board.digitalPins.length);
    assert.deepEqual(
      board.serialPort.map(([, value]) => value).sort(),
      Object.keys(board.serialPins).sort(),
    );
    assert.deepEqual(
      board.i2c.map(([, value]) => value).sort(),
      Object.keys(board.i2cPins).sort(),
    );
    assert.deepEqual(
      board.spi.map(([, value]) => value).sort(),
      Object.keys(board.spiPins).sort(),
    );
    const image = fs.readFileSync(path.join(repositoryRoot, boardDirectory, 'board.webp'));
    assert.ok(image.length > 0);
    const imageHeader = image.subarray(0, 12);
    assert.equal(imageHeader.subarray(0, 4).toString('ascii'), 'RIFF');
    assert.equal(imageHeader.subarray(8, 12).toString('ascii'), 'WEBP');
    assert.equal(image.subarray(12, 16).toString('ascii'), 'VP8X');
    assert.notEqual(image[20] & 0x10, 0, 'board.webp must contain an alpha channel');
    assert.equal(image.readUIntLE(24, 3) + 1, 200);
    assert.equal(image.readUIntLE(27, 3) + 1, 200);

    for (const locale of ['ar', 'de', 'en', 'es', 'fr', 'ja', 'ko', 'pt', 'ru', 'zh_cn', 'zh_hk']) {
      assert.deepEqual(readJson(boardDirectory, 'i18n', `${locale}.json`), {});
    }
  });
}

test('Jetson Orin Nano and Orin NX share the P3768 header profile', () => {
  const nano = readJson('jetson_orin_nano', 'board.json');
  const nx = readJson('jetson_orin_nx', 'board.json');
  for (const field of ['digitalPins', 'pwmPins', 'serialPort', 'serialPins', 'i2c', 'i2cPins', 'spi', 'spiPins']) {
    assert.deepEqual(nx[field], nano[field]);
  }
});
