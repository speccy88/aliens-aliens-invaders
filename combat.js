// Fixed-step simulation. Positions are centres in the logical playfield, in pixels.
// Rendering never advances the simulation, including while the parent is paused.
(() => {
  "use strict";
  const clamp = (x, lo, hi) => Math.max(lo, Math.min(x, hi));
  const pick = list => list[Math.floor(Math.random() * list.length)];
  const MINT = "#65ffcb", WHITE = "#f2fdff", GOLD = "#ffda65", RED = "#ff536c";

  // Keep the original UFO arsenal. Each family defines its own trajectory and
  // impact, while each variant has a distinct magazine and trail colour.
  const patterns = {
    pulse:   {speed: 13.5, delay: 13, damage: 1, radius: 2.5},
    beam:    {speed: 16, delay: 10, damage: 2, radius: 3, through: 2},
    missile: {speed: 10, delay: 15, damage: 4, radius: 5, blast: 1.3},
    spread:  {speed: 11, delay: 14, damage: 1, radius: 3, fan: 1},
    pierce:  {speed: 17, delay: 12, damage: 3, radius: 3, through: 4},
    spray:   {speed: 10, delay: 16, damage: 1, radius: 2.5, fan: 2},
    heavy:   {speed: 10, delay: 16, damage: 5, radius: 6, through: 1, blast: 1},
    bomb:    {speed: 8, delay: 18, damage: 3, radius: 7, blast: 2.05}
  };
  const pulse = {name: "Pulse", tint: "#48e9ff", ...patterns.pulse};
  const wingPulse = {...pulse, tint: "#bc98ff"};
  const rewards = [
    ["Phaser Bolt","beam",14,"#ff8a54"], ["Ion Lance","beam",16,"#50deff"],
    ["Plasma Shard","missile",10,"#ff9d42"], ["Neon Pulse","spread",18,"#ff66f7"],
    ["Quantum Spike","pierce",11,"#aa96ff"], ["Arc Beam","beam",15,"#3affbe"],
    ["Volt Burst","spray",9,"#deff59"], ["Hypercoil Shot","heavy",8,"#ffbe6b"],
    ["Fireburst Orb","bomb",8,"#ff8324"], ["Inferno Lance","beam",13,"#ff7636"],
    ["Frost Spike","pierce",12,"#9beaff"], ["Cryo Shard","missile",10,"#d6fbff"],
    ["Force Pulse","spray",10,"#8be2ff"], ["Vortex Bolt","spread",16,"#a49bff"],
    ["Void Orb","bomb",7,"#ad83ff"], ["Shadow Lance","beam",15,"#9c96ff"],
    ["Soul Shard","pierce",12,"#9affc9"], ["Venom Globule","bomb",8,"#91ff43"],
    ["Toxin Burst","spray",10,"#7dff5f"], ["Rail Spike","heavy",8,"#cfd8e6"],
    ["Magshot Round","missile",10,"#ffaf76"], ["Grav Slug","heavy",9,"#69b8ff"]
  ].map(([name, family, ammo, tint]) => ({name, ammo, tint, ...patterns[family]}));

  // Masks are mirrored at the central column. Keep the sprites on the pixel grid.
  const ship = [
    "........w", ".......sw", ".......sw", ".......sc",
    "...w..swc", "...s..wcd", ".w.sbswcd", ".swwswwws", ".wswbbwsc",
    "swssccssd", "sbdbbdsbd", "c..bc..b."
  ];
  const shipColors = {w:WHITE, s:"#b3caec", b:"#5275be", d:"#1a3574", c:"#48edff"};
  const saucer = ["......ww", ".....wcc", "....wccb", "..yyyyyy", ".yoyoyoy", "yyyyyyyy", "..oomoom", "....yyyy"];
  const saucerColors = {w:WHITE, c:"#96feff", b:"#22abf2", y:GOLD, o:"#ff883e", m:"#ce4462"};
  const shelter = ["..11111111..", ".1111111111.", "111111111111", "1111....1111", "111......111"];
  function stamp(ctx, mask, colors, cx, cy, unit) {
    const mid = mask[0].length - 1;
    const x = Math.round(cx - (mid + .5) * unit), y = Math.round(cy - mask.length * unit / 2);
    for (let i = 0; i < mask.length; i++) {
      for (let j = 0; j <= mid; j++) {
        const c = colors[mask[i][j]];
        if (!c) continue;
        ctx.fillStyle = c;
        ctx.fillRect(x + j * unit, y + i * unit, unit, unit);
        if (j < mid) ctx.fillRect(x + (2 * mid - j) * unit, y + i * unit, unit, unit);
      }
    }
  }

  window.createBattle = function createBattle({
    board, difficulty = "normal", boss = true, wave = 1, score = 0, lives = 3,
    portrait = false, sound = () => {}, reduced = false, wingman = null
  }) {
    const W = portrait ? 480 : 900, H = portrait ? 680 : 560;
    const unit = 3;
    const pace = {chill: .77, normal: 1, onslaught: 1.24}[difficulty] || 1;
    const ramp = Math.min(1, (wave - 1) / 8);
    const pressure = pace * (1 + ramp * .35);
    const speed = portrait ? 4.9 : 7.2;
    const player = {x: W / 2, y: H - (portrait ? 53 : 39), gun: pulse, ammo: 0, cooldown: 0, safe: 0};
    const ally = wingman && {sprite: wingman, side: 1, x: player.x + 48, y: player.y + 5, volleys: 0};
    const defence = H - (portrait ? 171 : 143);
    const armour = ["#c2ffed", MINT, "#35e9bf", "#23c8a9", "#22bba3"];
    const cell = portrait ? 5 : 6, blocks = [], bunkers = portrait ? 3 : 4;
    for (let i = 0; i < bunkers; i++) {
      const center = (i + .5) * W / bunkers;
      shelter.forEach((line, row) => {
        for (let j = 0; j < line.length; j++) {
          if (line[j] === "1") blocks.push({
            x: center + (j - 5.5) * cell, y: defence + 27 + row * cell, row, hp: 2
          });
        }
      });
    }
    const dx = Math.min(portrait ? 79 : 124, W * .77 / board.cols);
    const dy = Math.min(portrait ? 65 : 60, (defence - 184) / board.rows);
    const size = Math.floor(Math.min(dx * .73, dy * .81, portrait ? 44 : 48));
    let enemies = board.aliens.map(({row, col, sprite}) => ({
      x: W / 2 + (col - (board.cols - 1) / 2) * dx, y: 76 + row * dy,
      row, col, sprite, size, charge: 0
    }));
    const count = enemies.length;
    let tick = 0, direction = 1, nextFire = 56, shotNumber = 0, mothership = null;
    let craft = null, nextCraft = 280, shots = [], threats = [], sparks = [], labels = [];
    let combo = 1, streak = 0, chainUntil = 0, result = null, ending = null, endDelay = 0;

    function burst(x, y, tint, n = 12, force = 3.4) {
      if (reduced) n = Math.ceil(n / 4);
      for (let i = 0; i < n && sparks.length < 185; i++) {
        const angle = Math.random() * Math.PI * 2;
        const v = (.25 + Math.random() * .75) * force;
        const life = 9 + Math.floor(Math.random() * 14);
        sparks.push({x, y, vx: Math.cos(angle) * v, vy: Math.sin(angle) * v,
          tint: i % 4 ? tint : WHITE, t: life, life, size: 2 + Math.floor(Math.random() * 4)});
      }
    }
    function label(x, y, text, color, life = 38) {
      const pad = text.length * 5 + 6;
      labels.push({x: clamp(x, pad, W - pad), y: Math.max(y, 42), text, color, t: life});
      if (labels.length > 7) labels.shift();
    }
    function effects() {
      for (const p of sparks) {
        p.x += p.vx; p.y += p.vy;
        p.vx *= .94; p.vy = .94 * p.vy + .075; p.t--;
      }
      sparks = sparks.filter(p => p.t > 0);
      for (const l of labels) { l.t--; if (!reduced) l.y -= .41; }
      labels = labels.filter(l => l.t > 0);
    }
    function shoot() {
      const gun = player.gun, fan = gun.fan || 0;
      for (let i = -fan; i <= fan; i++) {
        shots.push({x: player.x, y: player.y - 6 * unit, vx: i * (portrait ? 1.23 : 1.83),
          vy: -gun.speed * (portrait ? 1.12 : 1), gun, through: gun.through || 0});
      }
      // Count volleys, not projectiles. The companion always uses its own pulse.
      if (ally && ++ally.volleys % 6 === 0) {
        shots.push({x: ally.x, y: ally.y - 30, vx: 0,
          vy: -wingPulse.speed * (portrait ? 1.12 : 1), gun: wingPulse, through: 0});
      }
      player.cooldown = gun.delay;
      if (player.ammo > 0) {
        player.ammo--;
        if (!player.ammo) player.gun = pulse;
      }
      sound("shoot");
    }
    function attack(e, fan, aimed) {
      const y = e.y + e.size * .5 + 6;
      const velocity = (portrait ? 5.9 : 4.55) * Math.sqrt(pressure);
      const aim = aimed ? clamp((player.x - e.x) * velocity / (player.y - y), -2.3, 2.3) : 0;
      for (let i = -fan; i <= fan; i++) {
        threats.push({x: e.x, y, vx: aim + i * (portrait ? .95 : 1.48), vy: velocity});
      }
      burst(e.x, y, RED, 4, 1.4);
    }
    function swarm() {
      const cleared = 1 - enemies.length / count;
      const stride = (portrait ? .55 : .93) * pressure * (1 + (difficulty === "chill" ? .74 : 1.36) * cleared);
      const margin = 12 + size * .5;
      const turn = enemies.some(e => Math.abs(e.x + stride * direction - W / 2) > W / 2 - margin);
      if (turn) direction *= -1;
      for (const e of enemies) {
        if (turn) e.y += portrait ? 15 : 12;
        else e.x += stride * direction;
        if (e.charge && --e.charge === 0) attack(e, 0, e.aim);
      }
      if (--nextFire <= 0) {
        const front = [];
        for (const e of enemies) if (!front[e.col] || e.y > front[e.col].y) front[e.col] = e;
        const shooter = pick(front.filter(Boolean));
        shooter.charge = 19;
        shooter.aim = ++shotNumber % 3 === 0;
        nextFire = Math.max(23, Math.round((53 - 18 * cleared + Math.random() * 8) / pressure));
      }
    }
    function startBoss() {
      threats = []; shots = []; craft = null;
      const hp = Math.round((9 + count / 5 + ramp * 4) * pace);
      mothership = {x: W / 2, y: -64, size: portrait ? 88 : 102, sprite: pick(board.aliens).sprite,
        hp, max: hp, age: 0, volley: 0, shootIn: 106, spawnIn: 152, flash: 0};
      sound("boss");
    }
    function bossStep(b) {
      b.age++;
      if (b.flash) b.flash--;
      const rage = b.hp <= b.max / 2;
      if (b.age <= 48) {
        b.y = 95 - 159 * Math.pow(1 - b.age / 48, 2);
        if (b.age === 48) burst(b.x, b.y, GOLD, 24, 5);
        return;
      }
      const a = b.age - 48;
      b.y = 95 + Math.sin(a * .037) * 12;
      b.x = W / 2 + Math.sin(a * .0097 * pressure) * W * .33;
      if (--b.shootIn <= 0) {
        attack(b, rage && b.volley % 2 ? 2 : 1, b.volley++ % 2 === 0);
        b.shootIn = Math.max(42, Math.floor((rage ? 68 : 85) / pressure));
      }
      if (--b.spawnIn <= 0) {
        for (const side of [-1, 1]) {
          if (enemies.length >= 4) break;
          enemies.push({sprite: pick(board.aliens).sprite, x: b.x + side * 30, y: b.y + b.size / 2,
            size: Math.min(size, 34), vx: side * .93, delay: side < 0 ? 88 : 136, charge: 0});
        }
        b.spawnIn = Math.round(245 / pressure);
      }
      for (const e of enemies) {
        e.x += e.vx;
        if (e.x < 26 || e.x > W - 26) e.vx *= -1;
        e.y = Math.min(defence - 74, e.y + .58);
        if (--e.delay <= 0) {
          e.charge = 21;
          e.delay = Math.round(170 / pressure);
        }
        if (e.charge && --e.charge === 0) attack(e, 0, false);
      }
    }
    function ufo() {
      if (craft) {
        craft.x += craft.vx;
        if (craft.x < -32 || craft.x > W + 32) craft = null;
      } else if (--nextCraft <= 0) {
        const side = Math.random() < .5 ? -1 : 1;
        craft = {x: W / 2 - side * (W / 2 + 30), y: 25, vx: side * (portrait ? 2.25 : 3.25)};
        nextCraft = 399 + Math.floor(Math.random() * 125);
        sound("ufo");
      }
    }
    function destroy(e) {
      e.dead = true;
      chainUntil = tick + 104;
      combo = Math.min(5, 1 + Math.floor(streak++ / 2));
      const points = (mothership ? 125 : 100) * combo;
      score += points;
      label(e.x, e.y - 7, "+" + points, combo > 1 ? GOLD : WHITE);
      burst(e.x, e.y, e.sprite.palette[0], 16);
      sound("hit");
    }

    // Resolve the closest contact first. Using the travelled interval prevents
    // fast shots from skipping a thin target or colliding with a farther row.
    function hitTargets(s) {
      const gun = s.gun, r = gun.radius;
      const overlaps = (e, w, h) => Math.abs(s.x - e.x) < w + r &&
        s.y - r <= e.y + h && s.y - s.vy + r >= e.y - h;
      for (;;) {
        let first = null;
        for (const e of enemies) {
          if (!e.dead && (!first || e.y > first.y) && overlaps(e, e.size * .48, e.size * .48)) first = e;
        }
        if (!first) break;
        destroy(first);
        if (gun.blast) {
          burst(first.x, first.y, gun.tint, 22, 6);
          for (const e of enemies) {
            if (!e.dead && Math.hypot(e.x - first.x, e.y - first.y) <= gun.blast * Math.max(size, dy * 1.01)) destroy(e);
          }
        }
        if (s.through-- <= 0) return true;
      }
      const b = mothership;
      if (b && b.hp > 0 && b.age >= 48 && overlaps(b, b.size * .49, b.size * .46)) {
        b.hp = Math.max(0, b.hp - gun.damage);
        b.flash = 5;
        score += 40;
        burst(s.x, s.y, gun.tint, 9);
        sound("hit");
        return true;
      }
      if (craft && overlaps(craft, 23, 12)) {
        player.gun = pick(rewards);
        player.ammo = player.gun.ammo;
        score += 250;
        burst(craft.x, craft.y, GOLD, 26, 4.9);
        label(craft.x, 61, player.gun.name, GOLD, 72);
        craft = null;
        sound("power");
        return true;
      }
      return false;
    }

    // Only incoming fire erodes bunkers. A narrow impact removes one cell
    // per contact, with splash damage to its immediate neighbours.
    function hitShelter(t) {
      if (t.y < defence + 17 || t.y > defence + 38 + 4 * cell) return false;
      let nearest = null;
      for (const c of blocks) {
        if (c.hp <= 0 || Math.abs(t.x - c.x) > cell / 2 + 2) continue;
        if (t.y + 5 < c.y - cell / 2 || t.y - t.vy - 5 > c.y + cell / 2) continue;
        if (!nearest || c.y < nearest.y) nearest = c;
      }
      if (!nearest) return false;
      for (const c of blocks) {
        if (Math.abs(c.x - nearest.x) <= cell && Math.abs(c.y - nearest.y) <= cell) c.hp--;
      }
      nearest.hp = 0;
      burst(nearest.x, nearest.y, MINT, 7, 2.3);
      sound("shield");
      return true;
    }
    function projectiles() {
      for (const t of threats) { t.x += t.vx; t.y += t.vy; }
      for (const s of shots) {
        s.x += s.vx; s.y += s.vy;
        for (const t of threats) {
          if (t.dead || Math.abs(t.x - s.x) > s.gun.radius + 3) continue;
          if (s.y - t.y > 6 || s.y - t.y - s.vy + t.vy < -6) continue;
          t.dead = true;
          score += 10;
          burst(t.x, t.y, WHITE, 6, 2);
          if (s.through-- <= 0) { s.dead = true; break; }
        }
        if (!s.dead && hitTargets(s)) s.dead = true;
      }
      enemies = enemies.filter(e => !e.dead);
      shots = shots.filter(s => !s.dead && s.y >= -15 && s.x > 0 && s.x < W);
      if (mothership ? !mothership.hp : !enemies.length) return;
      for (const t of threats) {
        if (t.dead) continue;
        if (hitShelter(t)) t.dead = true;
        else if (Math.abs(player.x - t.x) <= (portrait ? 14 : 18) && Math.abs(player.y - t.y) <= 4 * unit + 3) {
          t.dead = true;
          if (!player.safe) {
            player.safe = 117; lives--;
            combo = 1; streak = 0;
            sound("hurt");
            burst(player.x, player.y, RED, 25, 5.2);
          }
        }
      }
      threats = threats.filter(t => !t.dead && t.y < H + 15 && t.x > 0 && t.x < W);
    }
    function conclude(outcome) {
      ending = outcome;
      endDelay = reduced ? 10 : 34;
      if (outcome === "won") {
        if (mothership) {
          burst(mothership.x, mothership.y, GOLD, 74, 9);
          score += 1200;
        }
        for (const e of enemies) burst(e.x, e.y, e.sprite.palette[0]);
        enemies = [];
      } else {
        burst(player.x, player.y, RED, 45, 7);
      }
      craft = null; threats = []; shots = [];
      sound("boom");
    }
    function step(input = {}) {
      if (result) return;
      tick++;
      effects();
      if (ending) {
        if (--endDelay === 0) result = ending;
        return;
      }
      if (tick > chainUntil) { combo = 1; streak = 0; }
      if (player.safe) player.safe--;
      if (player.cooldown) player.cooldown--;
      const move = Number(!!input.right) - Number(!!input.left);
      const delta = move || !Number.isFinite(input.targetX)
        ? move * speed : clamp(input.targetX - player.x, -speed, speed);
      player.x = clamp(player.x + delta, unit * 9, W - unit * 9);
      if (ally) {
        // Keep the same flank until the sprite would cross a playfield edge.
        if (player.x < 64) ally.side = 1;
        if (player.x > W - 64) ally.side = -1;
        ally.x = player.x + 48 * ally.side;
        ally.y = player.y + 5 + (reduced ? 0 : Math.round(2 * Math.sin(tick * .07)));
      }
      if (input.fire && !player.cooldown) shoot();

      if (mothership) bossStep(mothership);
      else { swarm(); ufo(); }
      projectiles();
      if (lives <= 0 || (!mothership && enemies.some(e => e.y + size * .5 >= defence))) conclude("lost");
      else if (mothership && !mothership.hp) conclude("won");
      else if (!mothership && !enemies.length) {
        if (boss) startBoss();
        else conclude("won");
      }
    }

    function draw(ctx) {
      ctx.save();
      const rect = (x, y, w, h, color) => {
        ctx.fillStyle = color;
        ctx.fillRect(Math.round(x), Math.round(y), w, h);
      };
      // Bracket corners and four-point stars are drawn without shadow filters,
      // keeping the pixel edges crisp when the canvas is scaled for a phone.
      function corners(x, y, radius, color) {
        for (const sx of [-1, 1]) for (const sy of [-1, 1]) {
          rect(x + sx * radius, y + sy * radius, -10 * sx, -3 * sy, color);
          rect(x + sx * radius, y + sy * radius, -3 * sx, -10 * sy, color);
        }
      }
      function star(x, y, r, color) {
        rect(x - r, y - 1, 2 * r, 2, color);
        rect(x - 1, y - r, 2, 2 * r, color);
        rect(x - 2, y - 2, 4, 4, WHITE);
      }
      function warning(e, t) {
        const y = e.y + e.size / 2 + 6;
        const r = Math.max(4, Math.round(12 - .35 * t));
        rect(e.x - r, y - r / 2, r * 2, r, "#ff37633c");
        star(e.x, y, r, RED);
        rect(e.x - 2, y + r + 3, 4, 4, RED);
      }

      if (!mothership) {
        const danger = enemies.some(e => e.y + size / 2 >= defence - 48);
        const line = danger ? "#ff697f" : "#82c8e15a";
        for (let x = 10; x < W - 10; x += 18) rect(x, defence, 8, 2, line);
        for (const x of [3, W - 8]) rect(x, defence - 3, 5, 8, line);
      }
      for (const c of blocks) {
        if (c.hp <= 0) continue;
        rect(c.x - cell / 2, c.y - cell / 2, cell, cell, c.hp === 2 ? "#157d83" : "#155574");
        rect(c.x - cell / 2, c.y - cell / 2, cell - 1, cell - 1,
          c.hp === 1 ? "#3bad9b" : armour[c.row]);
      }
      for (const e of enemies) {
        const frame = reduced ? 0 : Math.floor((tick + (e.col || 0) * 3) / 26) % 2;
        window.paintAlien(ctx, e.sprite, e.x, e.y, e.size, frame);
        if (e.charge) warning(e, e.charge);
      }
      const b = mothership;
      if (b && b.hp > 0) {
        const frame = reduced ? 0 : Math.floor(tick / 17) % 2;
        corners(b.x, b.y, b.size / 2 + 8, b.flash ? WHITE : b.hp * 2 <= b.max ? RED : GOLD);
        window.paintAlien(ctx, b.sprite, b.x, b.y, b.size, frame);
        if (b.shootIn < 26) warning(b, b.shootIn);
      }
      if (craft) {
        const sign = Math.sign(craft.vx);
        for (let i = 0; i < 3; i++) {
          rect(craft.x - sign * (21 + i * 7), craft.y - 3 + i * 4, -sign * (12 + i * 3), 2, "#ffd56889");
        }
        stamp(ctx, saucer, saucerColors, craft.x, craft.y, 3);
        star(craft.x + 12, craft.y - 10, reduced ? 5 : 4 + Math.floor(tick / 7) % 4, WHITE);
      }

      if (ending !== "lost") {
        const p = player;
        if (ally) {
          const {sprite, x, y} = ally;
          window.paintAlien(ctx, sprite, x, y, 24, reduced ? 0 : Math.floor(tick / 22) % 2);
          const pink = "#ff79b2";
          rect(x - 5, y - 23, 4, 2, pink);
          rect(x + 1, y - 23, 4, 2, pink);
          rect(x - 5, y - 21, 10, 2, pink);
          rect(x - 3, y - 19, 6, 2, pink);
          rect(x - 1, y - 17, 2, 2, pink);
        }
        if (p.safe) {
          const safeColor = p.safe > 25 ? MINT : GOLD;
          corners(p.x, p.y, unit * 9 + 2, safeColor);
          if (!reduced && tick % 12 < 5) ctx.globalAlpha *= .66;
        }
        const flame = reduced ? 3 : [3, 5, 4, 6][Math.floor(tick / 4) % 4];
        for (const i of [-4, 4]) {
          const x = p.x + i * unit;
          rect(x - 1.5 * unit, p.y + 5 * unit, 3 * unit, (flame - 1) * unit, "#338aff");
          rect(x - .5 * unit, p.y + 5 * unit, unit, flame * unit, "#6afaff");
          rect(x - .5 * unit, p.y + 5 * unit, unit, 2 * unit, WHITE);
        }
        stamp(ctx, ship, shipColors, p.x, p.y, unit);
        if (p.ammo) {
          for (const i of [-5, 5]) rect(p.x + (i - 1) * unit, p.y, unit * 2, 2 * unit, p.gun.tint);
        }
        if (!reduced && p.cooldown >= p.gun.delay - 2) star(p.x, p.y - 7 * unit, 7, p.gun.tint);
        ctx.globalAlpha = 1;
      }

      for (const s of shots) {
        const {radius:r, tint} = s.gun;
        const trail = s.gun.through ? 24 : 13;
        rect(s.x - r - 2, s.y, 2 * r + 4, trail + 5, tint + "4d");
        rect(s.x - r, s.y - 1, 2 * r, trail, tint);
        rect(s.x - 1.5, s.y - 2, 3, trail - 4, WHITE);
        if (s.gun.blast) star(s.x, s.y + 2, 8, tint);
      }
      for (const t of threats) {
        rect(t.x - 6, t.y - 12, 12, 21, "#ff34503d");
        rect(t.x - 4, t.y - 10, 8, 14, "#ce2355");
        rect(t.x - 5, t.y - 4, 10, 7, RED);
        rect(t.x - 3, t.y, 6, 6, "#ff976c");
        rect(t.x - 2, t.y - 3, 4, 7, "#fff3c4");
      }
      for (const f of sparks) {
        ctx.globalAlpha = Math.min(1, f.t / 9);
        const extent = Math.ceil(f.size * f.t / f.life);
        rect(f.x, f.y, extent, extent, f.tint);
      }
      ctx.textAlign = "center";
      ctx.font = "bold 15px monospace";
      ctx.lineWidth = 4;
      ctx.strokeStyle = "#0a0c26";
      for (const l of labels) {
        ctx.globalAlpha = Math.min(1, l.t / 11);
        ctx.strokeText(l.text, l.x, l.y);
        ctx.fillStyle = l.color;
        ctx.fillText(l.text, l.x, l.y);
      }
      ctx.restore();
    }

    function status() {
      return {
        score, lives, weapon: player.gun.name, ammo: player.ammo, combo,
        remaining: enemies.length, bossHP: mothership?.hp || 0,
        bossMax: mothership?.max || 0, phase: mothership ? "boss" : "swarm", result
      };
    }
    return {step, draw, status};
  };
})();
