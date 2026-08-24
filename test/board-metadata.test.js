const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const repositoryRoot = path.resolve(__dirname, '..');
const expectedConnectors = {
  cybercam: ['ssh', 'serial'],
  raspberrypi_0_2w: ['ssh'],
  raspberrypi_4b: ['ssh'],
  raspberrypi_5b: ['ssh'],
  walnutpi_2: ['ssh'],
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
