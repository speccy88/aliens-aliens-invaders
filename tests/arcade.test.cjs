const test = require('node:test');
const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const {join} = require('node:path');
const {runInNewContext} = require('node:vm');

const source = readFileSync(join(__dirname, '..', 'aliens.js'), 'utf8');

// Each session gets an independent, repeatable sequence of random draws.
function session(seed) {
  const math = Object.create(Math);
  math.random = () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 2 ** 32;
  };
  const window = {};
  runInNewContext(source, {window, Math: math}, {filename: 'aliens.js'});
  return window;
}

// A recoloured sprite still has the same silhouette.
function silhouette(frame) {
  return frame.map(row => row.map(pixel => pixel === null ? '0' : '1').join('')).join('/');
}

test('arcade formations fill each cell with a distinct, reversible animated alien', () => {
  const {generateBoard, alienCode, alienFromCode} = session(123);
  for (const count of [18, 20, 24, 28, 32, 35, 40]) {
    const {rows, cols, aliens} = generateBoard(count, 'arcade');
    assert.equal(rows * cols, count);
    assert.equal(aliens.length, count);
    const cells = new Set(), codes = new Set(), shapes = new Set();
    for (const {row, col, sprite} of aliens) {
      assert.ok(Number.isInteger(row) && row >= 0 && row < rows);
      assert.ok(Number.isInteger(col) && col >= 0 && col < cols);
      cells.add(row * cols + col);
      assert.equal(sprite.rows, 15);
      assert.equal(sprite.cols, 15);
      assert.equal(sprite.frames.length, 2);
      for (const frame of sprite.frames) {
        assert.equal(frame.length, 15);
        for (const line of frame) {
          assert.equal(line.length, 15);
          assert.deepEqual(line, line.slice().reverse());
          for (const pixel of line) {
            if (pixel !== null) assert.match(pixel, /^#[0-9a-f]{6}$/i);
          }
        }
      }
      const first = silhouette(sprite.frames[0]);
      assert.match(first, /1/);
      assert.notEqual(first, silhouette(sprite.frames[1]), sprite.code);
      shapes.add(first);
      assert.match(sprite.code, /^[0-9A-Za-z]{14}$/);
      assert.equal(alienCode(sprite), sprite.code);
      assert.deepEqual(alienFromCode(sprite.code), sprite);
      codes.add(sprite.code);
    }
    assert.equal(cells.size, count);
    assert.equal(codes.size, count);
    assert.equal(shapes.size, count);
  }
});

test('repeated rolls and fresh sessions change shapes beyond shuffling the opening grid', () => {
  const game = session(42);
  function roll(api) {
    return new Set(api.generateBoard(24, 'arcade').aliens.map(a => silhouette(a.sprite.frames[0])));
  }
  const first = roll(game);
  for (const next of [roll(game), roll(game), roll(session(2718)), roll(session(3141))]) {
    const newShapes = [...next].filter(shape => !first.has(shape));
    assert.ok(newShapes.length >= 12, 'Expected at least half the formation to change shape');
  }
});

test('codes restore the same poses across sessions and generator styles', () => {
  const game = session(17), other = session(29);
  for (const style of ['arcade', 'classic', 'modern', 'mixed']) {
    const {aliens} = game.generateBoard(24, style);
    for (const {sprite} of aliens) {
      const restored = other.alienFromCode(sprite.code);
      assert.equal(other.alienCode(restored), sprite.code);
      assert.equal(restored.name, sprite.name);
      assert.deepEqual(structuredClone(restored.frames), structuredClone(sprite.frames));
    }
  }
});

test('palette choices leave adjacent waves free of repeated silhouettes', () => {
  const {generateBoard} = session(302);
  let previous = new Set();
  for (const scheme of ['varied', 'green', 'rows', 'rows', 'green', 'varied']) {
    const {rows, aliens} = generateBoard(40, 'arcade', scheme);
    const current = new Set();
    const colorsByRow = Array.from({length:rows}, () => new Set());
    for (const {row, sprite} of aliens) {
      const shape = silhouette(sprite.frames[0]);
      assert.ok(!previous.has(shape) && !current.has(shape));
      current.add(shape);
      colorsByRow[row].add(sprite.palette[0]);
    }
    const colors = new Set(aliens.map(a => a.sprite.palette[0]));
    if (scheme === 'green') assert.deepEqual([...colors], ['#7bf46e']);
    if (scheme === 'rows') {
      assert.equal(colors.size, rows);
      assert.ok(colorsByRow.every(row => row.size === 1));
    }
    if (scheme === 'varied') assert.ok(colors.size >= 8);
    previous = current;
  }
});

test('both retro poses keep every limb attached to the body', () => {
  const {generateBoard} = session(515);
  for (let wave = 0; wave < 12; wave++) {
    for (const {sprite} of generateBoard(40).aliens) {
      for (const frame of sprite.frames) {
        const seen = new Set();
        function visit(x,y) {
          const cell = y * sprite.cols + x;
          if (!frame[y]?.[x] || seen.has(cell)) return;
          seen.add(cell);
          for (let i = -1; i <= 1; i++) {
            for (let j = -1; j <= 1; j++) visit(x+i,y+j);
          }
        }
        visit(7, 5);
        assert.equal(seen.size, frame.flat().filter(Boolean).length, sprite.code);
      }
    }
  }
});
