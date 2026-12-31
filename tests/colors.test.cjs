const test = require('node:test');
const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const {join} = require('node:path');
const {runInNewContext} = require('node:vm');

const source = readFileSync(join(__dirname, '..', 'aliens.js'), 'utf8');

function session(seed) {
  const math = Object.create(Math);
  math.random = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 2 ** 32;
  };
  const window = {};
  runInNewContext(source, {window, Math: math}, {filename: 'aliens.js'});
  return window;
}

// Ignore near-white highlights, dark outlines and eye cutouts.
function vivid(hex) {
  const rgb = hex.slice(1).match(/../g).map(c => parseInt(c, 16));
  const brightest = Math.max(...rgb);
  return brightest >= 145 && brightest - Math.min(...rgb) >= 80;
}

test('default, varied and row palettes give each retro pose several vivid colors', () => {
  const {generateBoard} = session(445);
  for (const wave of [generateBoard(), generateBoard(40, 'arcade', 'varied'), generateBoard(40, 'arcade', 'rows')]) {
    for (const {sprite} of wave.aliens) {
      for (const frame of sprite.frames) {
        const colors = new Set(frame.flat().filter(Boolean).filter(vivid));
        assert.ok(colors.size >= 3, sprite.code + ' has only ' + [...colors].join(', '));
      }
    }
  }
});

test('adoption codes preserve both painted poses across repeated imports and sessions', () => {
  const game = session(117), other = session(456);
  for (const scheme of ['varied', 'rows', 'green', 'solid']) {
    for (const {sprite} of game.generateBoard(24, 'arcade', scheme).aliens) {
      const code = game.alienCode(sprite);
      const expected = structuredClone(sprite.frames);
      for (const imported of [game.alienFromCode(code), other.alienFromCode(code), other.alienFromCode(code)]) {
        assert.equal(other.alienCode(imported), code);
        assert.deepEqual(structuredClone(imported.frames), expected);
      }
      if (scheme === 'solid' || scheme === 'green') {
        const ink = new Set(sprite.frames.flat(2).filter(Boolean));
        assert.ok(ink.size <= 4, 'Expected the original three shades and dark eyes');
        if (scheme === 'green') assert.ok(ink.has('#7bf46e'));
      }
    }
  }
});

test('retro codes from 2.1 still restore the exact original pixels', () => {
  const {alienFromCode, alienCode} = session(13);
  // Rows from the original encoder include the centre pixel and mirror to the right.
  const fixtures = [
    ['sBX5ST0sWKSoNv', ['#da80ff', '#ffd7fd', '#9349e4'], [
      '00000022/00000001/00000001/00000021/00000211/00000112/00011441/00111441/01111111/13111144/00111113/01313130/00030300/00101000/00000000',
      '00000022/00000001/00000001/00000021/00000211/01100112/00111441/11111441/01111111/00311144/00011113/00013310/00010030/00030100/00000000'
    ]],
    ['ssGQG2RtabGKu2', ['#7bf46e', '#edffab', '#2db768'], [
      '00002000/00021000/00001000/00001000/00001222/00021112/11111111/11114111/11014411/30001131/00001103/00013110/00030300/00101000/00000000',
      '00002000/00021000/00001000/00001000/00001222/20021112/11111111/11114111/11114411/00001131/00001103/00013310/00010030/00030100/00000000'
    ]]
  ];
  for (const [code, palette, poses] of fixtures) {
    const sprite = alienFromCode(code);
    assert.equal(alienCode(sprite), code);
    const ink = [null, ...palette, '#0a0a0f'];
    const expected = poses.map(pose => pose.split('/').map(row => {
      const half = Array.from(row, digit => ink[digit]);
      return half.concat(half.slice(0, -1).reverse());
    }));
    assert.deepEqual(structuredClone(sprite.frames), expected);
  }
});
