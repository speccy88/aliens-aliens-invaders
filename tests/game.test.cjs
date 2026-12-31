// Run from the repository root with node --test.
const test = require('node:test');
const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const {join} = require('node:path');
const {runInNewContext} = require('node:vm');

// Each replay has a fresh random stream. Never change Node's global Math.
function load(file) {
  let seed = 42;
  const math = Object.create(Math);
  math.random = () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 2 ** 32;
  };
  const window = {};
  const source = readFileSync(join(__dirname, '..', file), 'utf8');
  runInNewContext(source, {window, Math: math}, {filename: file});
  return window;
}

test('collection codes preserve legacy and modern colours and poses', () => {
  const {alienFromCode, alienCode} = load('aliens.js');
  // The 6×6 fixture came from the original p5.js encoder.
  const fixtures = [
    ['00ZpR0mFfK40JQ', ['#66ffcc', '#ff4fd8', '#ffe066'],
      ['020020', '011110', '114411', '311113', '033330', '030030']],
    ['oHce4wQvdoG22H', ['#30e8fa', '#c3ffff', '#148dde'],
      ['00000000', '00222200', '02122120', '21111112', '14111141', '34133143', '01111110', '03033030']]
  ];
  for (const [code, palette, rows] of fixtures) {
    const sprite = alienFromCode(code);
    assert.equal(alienCode(sprite), code);
    assert.deepEqual([...sprite.palette], palette);
    const ink = [null, ...palette, '#0a0a0f'];
    assert.deepEqual(Array.from(sprite.frames[0], row => row.map(c => ink.indexOf(c)).join('')), rows);
  }
  for (const code of ['', 'too-short', '00000000000000', '!!!!!!!!!!!!!!', 'zzzzzzzzzzzzzz']) {
    assert.equal(alienFromCode(code), null);
  }
});

test('all formation sizes use unique cells and reversible symmetric sprites', () => {
  const {generateBoard, alienCode, alienFromCode} = load('aliens.js');
  for (const count of [24, 18, 20, 28, 32, 35, 40]) {
    const {cols, rows, aliens} = generateBoard(count,'modern');
    assert.equal(cols * rows, count);
    assert.equal(aliens.length, count);
    assert.equal(new Set(aliens.map(a => a.sprite.code)).size, count);
    aliens.forEach(({row, col, sprite}, index) => {
      assert.equal(row, Math.floor(index / cols));
      assert.equal(col, index % cols);
      assert.match(sprite.code, /^[0-9A-Za-z]{14}$/);
      assert.equal(alienCode(sprite), sprite.code);
      assert.deepEqual(alienFromCode(sprite.code), sprite);
      assert.equal(sprite.frames.length, 2);
      for (const frame of sprite.frames) {
        assert.equal(frame.length, 8);
        for (const line of frame) {
          assert.equal(line.length, 8);
          assert.deepEqual(line, line.slice().reverse());
        }
      }
    });
  }
});

for (const portrait of [false, true]) {
  const width = portrait ? 480 : 900;
  for (const mode of ['idle', 'swarm', 'boss']) {
    test(`${width}px playfield, ${mode} replay reaches a stable result`, () => {
      const board = load('aliens.js').generateBoard();
      const start = 500;
      const battle = load('combat.js').createBattle({
        board, portrait, difficulty: 'chill', boss: mode === 'boss', lives: 3, score: start
      });
      let state = battle.status();
      assert.equal(state.remaining, board.aliens.length);
      assert.equal(state.score, start);
      assert.equal(state.result, null);
      let sawBoss = false;
      // Sweep across the playfield every three seconds, firing continuously.
      for (let frame = 0; frame < 90 * 60 && !state.result; frame++) {
        const targetX = width * (1 - Math.abs((frame % 360) / 180 - 1));
        battle.step(mode === 'idle' ? {} : {targetX, fire: true});
        const next = battle.status();
        assert.ok(next.score >= state.score && next.lives <= state.lives);
        if (next.phase === 'boss' && next.bossHP > 0) sawBoss = true;
        state = next;
      }
      assert.equal(sawBoss, mode === 'boss');
      assert.equal(state.result, mode === 'idle' ? 'lost' : 'won');
      if (mode === 'idle') assert.equal(state.score, start);
      else {
        assert.equal(state.remaining, 0);
        assert.equal(state.bossHP, 0);
        assert.ok(state.lives > 0);
        assert.ok(state.score >= start + board.aliens.length * 100 + (sawBoss ? 1200 : 0));
      }
      for (let i = 0; i < 60; i++) battle.step({right: true, fire: true});
      assert.deepEqual(battle.status(), state);
    });
  }
}

test('the adopted wingman stays in bounds and fires once every six volleys', () => {
  const {generateBoard, alienFromCode} = load('aliens.js');
  const wingman = alienFromCode('00ZpR0mFfK40JQ');
  for (const portrait of [false, true]) {
    const game = load('combat.js');
    const width = portrait ? 480 : 900;
    let volley = 0, ally, fired;
    game.paintAlien = (ctx, sprite, x, y, size) => {
      if (sprite === wingman) ally = {x, y, size};
    };
    const ctx = {
      save() {}, restore() {}, strokeText() {}, fillText() {},
      fillRect(x, y, w) {
        if (this.fillStyle === '#bc98ff' && y > ally.y - 52) {
          assert.ok(Math.abs(x + w / 2 - ally.x) <= 1);
          fired = true;
        }
      }
    };
    const battle = game.createBattle({
      portrait, wingman, board: generateBoard(),
      sound(name) { if (name === 'shoot') volley++; }
    });
    for (let frame = 0; frame < 210; frame++) {
      const previous = volley;
      battle.step({left: frame < 75, right: frame >= 75, fire: true});
      ally = null;
      fired = false;
      battle.draw(ctx);
      assert.ok(ally && ally.x >= ally.size / 2 && ally.x <= width - ally.size / 2);
      if (volley !== previous) assert.equal(fired, volley % 6 === 0);
    }
    assert.ok(volley >= 12);
  }
});

test('classic and mixed waves keep importable codes at each size', () => {
  const api = load('aliens.js');
  for (const count of [18, 20, 24, 28, 32, 35, 40]) {
    for (const style of ['classic','mixed']) {
      const {aliens} = api.generateBoard(count,style);
      const legacy = aliens.filter(a => a.sprite.species == null).length;
      if (style === 'classic') assert.equal(legacy,count);
      else assert.ok(Math.abs(legacy - count / 2) <= .5);
      for (const {sprite} of aliens) assert.deepEqual(api.alienFromCode(sprite.code),sprite);
    }
  }
});
