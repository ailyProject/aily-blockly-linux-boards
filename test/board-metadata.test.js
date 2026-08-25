const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const repositoryRoot = path.resolve(__dirname, '..');
const expectedConnectors = {
  cybercam: ['ssh', 'serial'],
  jetson_agx_orin: ['ssh'],
  jetson_orin_nano: ['ssh'],
  jetson_orin_nx: ['ssh'],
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
  '@aily-project/lib-file',
  '@aily-project/lib-json',
  '@aily-project/lib-vision',
  '@aily-project/lib-network',
  '@aily-project/lib-filesystem',
  '@aily-project/lib-camera',
  '@aily-project/lib-serial',
  '@aily-project/lib-audio',
];

const templateLibraries = {
  cybercam: [
    '@aily-project/lib-cybercam',
    '@aily-project/lib-cybercam-cv',
    '@aily-project/lib-cybercam-gpio',
    '@aily-project/lib-vision',
    '@aily-project/lib-network',
    '@aily-project/lib-file',
    '@aily-project/lib-json',
    '@aily-project/lib-filesystem',
    '@aily-project/lib-serial',
  ],
  jetson_agx_orin: [...portableFeatureLibraries, '@aily-project/lib-jetson-gpio', '@aily-project/lib-gstreamer'],
  jetson_orin_nano: [...portableFeatureLibraries, '@aily-project/lib-jetson-gpio', '@aily-project/lib-gstreamer'],
  jetson_orin_nx: [...portableFeatureLibraries, '@aily-project/lib-jetson-gpio', '@aily-project/lib-gstreamer'],
  raspberrypi_0_2w: [
    ...portableFeatureLibraries,
    '@aily-project/lib-gpio',
    '@aily-project/lib-gpiozero-devices',
    '@aily-project/lib-rpi-i2c',
    '@aily-project/lib-rpi-spi',
    '@aily-project/lib-rpi-picamera2',
  ],
  raspberrypi_4b: [
    ...portableFeatureLibraries,
    '@aily-project/lib-gpio',
    '@aily-project/lib-gpiozero-devices',
    '@aily-project/lib-rpi-i2c',
    '@aily-project/lib-rpi-spi',
    '@aily-project/lib-rpi-picamera2',
  ],
  raspberrypi_5b: [
    ...portableFeatureLibraries,
    '@aily-project/lib-gpio',
    '@aily-project/lib-gpiozero-devices',
    '@aily-project/lib-rpi-i2c',
    '@aily-project/lib-rpi-spi',
    '@aily-project/lib-rpi-picamera2',
  ],
  walnutpi_2: [...portableFeatureLibraries, '@aily-project/lib-adafruit-blinka', '@aily-project/lib-gstreamer'],
};

const pythonFoundationLibraries = [
  '@aily-project/lib-core',
  '@aily-project/lib-core-logic',
  '@aily-project/lib-core-loop',
  '@aily-project/lib-core-math',
  '@aily-project/lib-core-text',
  '@aily-project/lib-core-variables',
  '@aily-project/lib-datetime',
];

const cybercamTemplateLibraries = [
  ...pythonFoundationLibraries,
  '@aily-project/lib-cybercam',
  '@aily-project/lib-cybercam-cv',
  '@aily-project/lib-cybercam-gpio',
  '@aily-project/lib-vision',
  '@aily-project/lib-network',
  '@aily-project/lib-file',
  '@aily-project/lib-json',
  '@aily-project/lib-filesystem',
  '@aily-project/lib-serial',
];

function readJson(...segments) {
  return JSON.parse(fs.readFileSync(path.join(repositoryRoot, ...segments), 'utf8'));
}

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
      Object.keys(project.dependencies).filter(packageName => packageName.startsWith('@aily-project/lib-')),
      [...pythonFoundationLibraries, ...templateLibraries[boardDirectory]],
    );
    assert.deepEqual(
      Object.keys(project.dependencies).filter(packageName => packageName.startsWith('@aily-project/lib-')),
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
    assert.equal(packageMetadata.name, `@aily-project/board-${boardDirectory}`);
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
