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

function readJson(...segments) {
  return JSON.parse(fs.readFileSync(path.join(repositoryRoot, ...segments), 'utf8'));
}

for (const [boardDirectory, connectors] of Object.entries(expectedConnectors)) {
  test(`${boardDirectory} uses the compact Python board metadata contract`, () => {
    const board = readJson(boardDirectory, 'board.json');
    const project = readJson(boardDirectory, 'template', 'package.json');

    assert.equal(board.core, 'linux:python');
    assert.deepEqual(board.mode, ['python']);
    assert.deepEqual(board.connector, connectors);
    assert.equal(Object.hasOwn(board, 'runtime'), false);
    assert.equal(Object.hasOwn(board, 'devmode'), false);
    assert.ok(board.connector.every(connector => connector === 'ssh' || connector === 'serial'));

    assert.equal(project.devmode, 'python');
  });
}
