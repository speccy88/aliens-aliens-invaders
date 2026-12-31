// A 14-character code stores a palette and either cells or retro sprite traits.
// The right half is mirrored. The second frame and name are derived locally.
(() => {
  'use strict';

  const alphabet = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz';
  const eye = '#0a0a0f';
  const gridBase = 5n ** 32n;

  // Legacy headers 0–431: 3 sizes × 24 sets × 6 permutations, in original order.
  const PALETTE_PERMUTATIONS = [
    [0, 1, 2],
    [0, 2, 1],
    [1, 0, 2],
    [1, 2, 0],
    [2, 0, 1],
    [2, 1, 0],
  ];
  const PALETTE_SETS = [
    ["#66ffcc", "#ff4fd8", "#ffe066"],
    ["#81f7ff", "#ff7b54", "#f9f871"],
    ["#f25f5c", "#ffe066", "#70c1b3"],
    ["#6fffe9", "#5bc0eb", "#fde74c"],
    ["#ff99c8", "#a9def9", "#fcf6bd"],
    ["#f6bd60", "#84a59d", "#f28482"],
    ["#00f5d4", "#9b5de5", "#fee440"],
    ["#90be6d", "#f94144", "#577590"],
    ["#df8ca7", "#61bb85", "#6ecfd1"],
    ["#d633d2", "#4ae39d", "#000000"],
    ["#6bb9e8", "#8a56c7", "#1a1a1a"],
    ["#8cf06a", "#e6a5d8", "#26e39d"],
    ["#88d2a0", "#dde3d3", "#f4f4ef"],
    ["#8d676c", "#efe15c", "#7ad16e"],
    ["#fb8b42", "#7be064", "#7f6b49"],
    ["#cfeaa1", "#5e96ad", "#99cce4"],
    ["#f3f81e", "#4d7fb5", "#f4f81e"],
    ["#6df95f", "#6c865f", "#4336f0"],
    ["#d94570", "#85d9d0", "#3640b7"],
    ["#8efe45", "#ff2f46", "#8efe45"],
    ["#d8a6e2", "#4d3aa6", "#526277"],
    ["#4bd7d0", "#6a317f", "#84d2a4"],
    ["#78d0a3", "#a7bbcf", "#d7dfe7"],
    ["#2d93d5", "#b3374b", "#69d9df"],
  ];
  const legacy = PALETTE_SETS.flatMap(set =>
    PALETTE_PERMUTATIONS.map(order => order.map(i => set[i]))
  );
  const firstNew = 3 * legacy.length;

  // New 8×8 designs use a main colour, a highlight and a shadow.
  // Headers 432–455 identify these palettes. Retro codes start at 456.
  // Preserve this order and range for previously adopted pets.
  const colours = [
    ['#30e8fa', '#c3ffff', '#148dde'],
    ['#bb87ff', '#ffe2ff', '#7643ea'],
    ['#ff6596', '#ffdfdf', '#ce2379'],
    ['#ffba38', '#fff794', '#fa6521'],
    ['#45f5b1', '#cfffc4', '#00ada8'],
    ['#61aaff', '#b7faff', '#535cef'],
    ['#ff8267', '#ffed98', '#f83a68'],
    ['#b2f647', '#ffffaf', '#56be51'],

    ['#58f3fd', '#f0ffff', '#287fff'],
    ['#da80ff', '#ffd7fd', '#9349e4'],
    ['#ff69d2', '#ffdaed', '#da2f90'],
    ['#ffde4c', '#fffbbe', '#ff9235'],
    ['#25f2cd', '#cbfff7', '#0ab79b'],
    ['#889aff', '#cfe9ff', '#6552f3'],
    ['#ff656e', '#ffdfb1', '#e92a72'],
    ['#7bf46e', '#edffab', '#2db768'],

    ['#3fd4ff', '#c1fff9', '#246dff'],
    ['#a999ff', '#efe1ff', '#8753e2'],
    ['#ff93b8', '#fff2e0', '#fa4f83'],
    ['#ff9941', '#fff28d', '#f44929'],
    ['#55f7a3', '#dcffaa', '#11b389'],
    ['#5abbff', '#ddfbff', '#425bea'],
    ['#ff8243', '#fff8b4', '#ff443c'],
    ['#bcf46e', '#faffc4', '#54bf66']
  ];

  // Hand-drawn half-silhouettes. X = body, + = light, - = shade, o = eye.
  const shapes = [
    '.+.. ..X. .X++ XXXX XXoX -XoX .XX- .-..', // scout
    '.++. .+X. .XX+ XXXX XXoX XXoX .XX- ..-.', // hare
    '+... X..+ XX+X .XXX .XoX XXoX -XXX .-.-', // bat
    '...+ ..+X .+XX XXoX XXoX -XXX .-X. X..-', // squid
    '.+.. .X.+ .XXX +XoX XXoX .XXX .-.- -...', // crab
    '.... ..++ .+XX +XXX XoXX -oXX .XXX .-.-', // jellyfish
    '.+.. .XX+ .XXX XXoX XXoX +XX- .X-X .-..', // cat
    '..++ .+XX XX-X XooX -ooX XX-X .XXX -..-', // astronaut
    '.+.+ .X+X .XXX .XoX +XoX XXXX -XX- ..-.', // crown
    '..+. .+X+ XX-X -XoX .XoX XX-X -XX- .-..', // knight
    '+..+ X.+X XXoX .XoX .XXX XX-- .-X. ..-.', // bull
    '...+ +..X X+XX .XoX .XoX +XXX -XX- ..-.', // moth
    '..++ .+XX +X++ XXXX -XoX .XoX .XXX .-.-', // mushroom
    '..+. ..X. .+XX XXoX -XoX .XXX .--X ..-.', // bot
    '.+.. +X.+ .XXX .XoX XXoX -XXX ..XX .--.', // imp
    '...+ .+XX .X+X XXoX XXoX -XXX .X-. .-..', // orb
    '.+.. ..X+ .XXX +XXo -XXo .XXX .X-X -.--', // cyclops
    '+... X+.. +XXX XXoX .XoX XX-X .--X -.--', // dragon
    '.... .+.+ +XXX XXXX XXoX -XoX X--X .-.-', // slime
    '.++. .X-. .XXX XXoX -XoX .XXX XX-X -..-', // fox
    '...+ +.+X XX-X .XoX .XoX XX-X -XXX ..-.', // mantis
    '.... .+++ .XXX XooX XooX -XXX .-X- ..-.', // helmet
    '+.+. X.X+ .XXX .XoX .XoX +X-X -XX- .-..', // sprite
    '..+. .+X+ .XXX XXoX XXoX .XX- X.X. .--.'  // diver
  ].map(pattern => pattern.split(' '));
  const starts = 'Bi Bo Chi Co Da Fi Flo Glu Go Ja Ki Ko Kyu Li Lo Lu Mi Mo Mu Na Ni No Nu Pa Pi Po Qu Ri Ro Ru Sa Ti To Tu Vi Wi Yo Za Zi Zo'.split(' ');
  const ends = 'bo bu chi co do ffi fu jo ki ko la li lo lu mi mo mu na ni no nu pi po ra ri ro ru so ta ti to tu xi ya yo zi zo zu'.split(' ');

  function petName(code) {
    let value = 0;
    for (const c of code) value = (Math.imul(value, 31) + c.charCodeAt(0)) >>> 0;
    return starts[value % starts.length] + ends[Math.floor(value / starts.length) % ends.length];
  }

  function mirror(row, x, value) {
    row[x] = row[row.length - x - 1] = value;
  }

  function alternate(frame, palette, classic) {
    const result = frame.map(row => row.slice());
    const last = result.length - 1;
    if (classic) {
      // Match the animation in the original p5.js sketch, including 6×6 pets.
      mirror(result[last], 1, null);
      mirror(result[last], 0, palette[2]);
      mirror(result[last - 1], 2, palette[1]);
      if (last > 5) {
        mirror(result[0], 1, palette[1]);
        mirror(result[1], 0, null);
      } else {
        mirror(result[0], 0, palette[2]);
      }
    } else {
      // Alternate feet and lift the free outer wing, if there is one.
      for (const x of [0, 2]) {
        mirror(result[7], x, frame[7][x + 1]);
        mirror(result[7], x + 1, frame[7][x]);
      }
      if (!result[4][0] && result[5][0]) {
        mirror(result[4], 0, result[5][0]);
        mirror(result[5], 0, null);
      }
      if (result[0][1] && !result[0][2] && !result[0][0]) {
        mirror(result[0], 0, result[0][1]);
        mirror(result[0], 1, null);
      }
    }
    return result;
  }

  // Rétro: a small grammar of mirrored body parts. Each digit is the
  // distance from the centre of the sprite, in pixels. A row contains
  // only the occupied distances. Arms and legs have two articulated poses.
  const shells = [
    [2,3,4,4,5,3,2], [3,4,5,5,5,4,3], [1,3,4,5,4,3,3], [2,4,4,4,4,4,2],
    [0,2,3,4,5,5,3], [3,3,5,4,4,3,2], [2,3,3,4,4,3,2], [3,4,5,5,4,3,2],
    [1,2,4,5,5,4,4], [4,4,4,5,4,4,3], [0,2,3,4,4,3,2], [2,4,5,4,5,4,2],
  ];
  const crowns = [
    '5 4 3 2 12', '3 34 3 3 23', '0 01 012 0123 01234',
    '4 4 45 34 23', '. . 012 0123 01234', '01 0 0 01 012',
    '. 6 45 34 23', '24 24 234 2 12', '. 3 23 0123 01234',
    '23 23 2 2 2', '. . . 01 012', '1 12 23 34 234',
    '5 56 5 45 234', '. 0 02 012 0123', '6 5 45 34 23',
    '0 03 023 0123 0123'
  ];
  // The anchors on rows 6–9 touch the core, even on the narrowest body.
  const arms = [
    ['. . . . 345 56 6 67 7', '7 67 6 56 345 . . . .'],
    ['. 57 57 567 3456 . . . .', '. . . . 3456 567 57 57 .'],
    ['. . . 567 34567 67 7 . .', '. . 7 67 34567 567 . . .'],
    ['. . . 345 6 7 7 57 67', '67 57 7 7 3456 . . . .'],
    ['. . . . 34 45 56 67 .', '. 67 56 45 34 . . . .'],
    ['. . . . 345 456 4567 5 56', '. . 56 5 34567 456 45 . .'],
    ['. . 67 67 34567 67 67 . .', '. . . 567 3456 567 . . .'],
    ['7 67 567 4567 3456 . . . .', '. . . . 3456 4567 567 67 7'],
    ['. . . 34 345 456 567 7 .', '. 7 567 456 345 34 . . .'],
    ['. . . . 34567 . 3456 . .', '. . 3456 . 34567 . . . .'],
    ['. . . . 3456 6 6 67 6', '. 6 67 6 3456 . . . .'],
    ['. . . 345 456 56 67 67 .', '. 67 67 56 3456 45 . . .'],
  ];
  const legs = [
    ['23 34 4 45 .','23 23 2 12 .'],
    ['123 13 14 25 .','123 13 23 14 .'],
    ['23 34 5 56 .','23 34 4 34 .'],
    ['12 12 12 123 .','12 23 23 234 .'],
    ['123 24 34 23 .','123 24 45 56 .'],
    ['2 23 2 1 .','2 23 3 4 .'],
    ['123 1234 24 35 .','123 1234 14 24 .'],
    ['23 3 34 45 5','23 3 23 12 1'],
    ['012 03 04 05 .','012 03 02 01 .'],
    ['23 34 45 . .','23 2 12 . .'],
    ['123 13 24 24 35','123 13 13 24 13'],
    ['2 23 34 4 34','2 23 34 4 45'],
  ];
  const eyes = [
    ['23','23'],['3','23'],['23','2'],['12','12'],
    ['012','12'],['2','2'],['23','12'],['13','13']
  ];
  const parts = [shells,crowns,arms,legs,eyes];
  const firstArcade = 456;
  // Headers 456–479 retain the original single-colour sprites.
  const firstMulticolor = 480;
  // One hexadecimal digit per part and one for the face detail. The
  // unused interval between adjacent values catches malformed codes.
  const stride = gridBase / (1n << 24n);
  const retroValue = (traits,tint,multicolor) => BigInt((multicolor ? firstMulticolor : firstArcade)+tint)*gridBase +
    BigInt(traits.reduce((n,d)=>n*16+d,0))*stride;

  // Each of the eight shell hues has three pairs of trim colours. Index
  // from the stored traits so that both poses and restored pets match.
  const accents = [
    [['#9053ff','#ffde43'], ['#ff4796','#ffdf53'], ['#646bff','#ff8249']],
    [['#36edff','#ffdf57'], ['#ff5983','#51ffd9'], ['#824fff','#baff42']],
    [['#794cff','#47fff1'], ['#35e1ff','#ffeb65'], ['#ff8540','#71ffe5']],
    [['#ff455f','#4ffffa'], ['#9b53ff','#5affda'], ['#3685ff','#ff4979']],
    [['#775aff','#ffdc39'], ['#ff507e','#ffe342'], ['#278cff','#ff8046']],
    [['#ff5db0','#fff15a'], ['#8d4dff','#77ffee'], ['#ff842f','#7dffea']],
    [['#ff3686','#4efffc'], ['#814aff','#ffe840'], ['#328aff','#ffec50']],
    [['#22b5fa','#ff517d'], ['#8f53ff','#4ffff4'], ['#ff644f','#fff273']]
  ];

  function paintMarkings(frame, traits, palette) {
    const [shell,crown,,leg,face,trim] = traits;
    const [body,light,shade,secondary,accent] = palette;
    const pattern = (shell + crown + trim) % 4;
    const eyeRow = 6 + (trim & 1);
    const firstRow = frame.findIndex(row => row.some(Boolean));
    const lastRow = frame.findLastIndex(row => row.some(Boolean));
    for (let y=0; y<15; y++) {
      const radius = shells[shell][y-4];
      for (let d=0; d<=7; d++) {
        const x = 7-d, pixel = frame[y][x];
        if (!pixel || pixel === eye) continue;
        let ink = body;
        if (d <= radius) {
          // Carapace markings stay anchored to the head as the limbs move.
          if (pattern === 0) {
            if (y <= 5 && d >= 2) ink = secondary;
            if ((y === 5 && d <= 1) || (y === 4 && !d)) ink = accent;
          } else if (pattern === 1) {
            if ((d === 0 && y <= 6) || (d === 1 && y === 4)) ink = accent;
            if (d === radius && d >= 3) ink = secondary;
          } else if (pattern === 2) {
            if (y === 4 || (y === 5 && d <= 1)) ink = secondary;
            if (y === 5 && d >= 2) ink = accent;
          } else {
            if ((y === 5 && d === 0) || (y === 4 && d === 1)) ink = accent;
            if (y === 10 || (y === 9 && d >= 2)) ink = secondary;
          }
          if (y === eyeRow+1 && d === 4) ink = accent;
          if (y === 10 && ink === body) ink = shade;
          if (y === 9 && d <= 1 && (trim & 2)) ink = accent;
          if (pixel === light && ink === body) ink = light;
        } else if (y < 4 && d < 7) {
          ink = y === firstRow ? accent : body;
        } else if (y >= 11 && d < 7) {
          ink = y === lastRow ? accent : (leg % 2 && y > 11 ? secondary : shade);
        } else {
          // Elbows and hands are coloured as units in both poses.
          ink = d >= 7 || (d >= 5 && Math.abs(y-7) >= 3) ? accent : secondary;
        }
        mirror(frame[y],x,ink);
      }
    }
    // A single catchlight leaves the small dark sockets easy to read.
    if (face === 0 || face === 3) mirror(frame[eyeRow],face === 0 ? 5 : 6, '#ffffff');
  }

  function retroFrame(traits, palette, pose) {
    const [shell, crown, arm, leg, face, trim] = traits;
    const [body, light, dark] = palette;
    const frame = Array.from({length:15},()=>Array(15).fill(null));
    function line(y, digits, colour = body) {
      for (const d of digits) if (d !== '.') mirror(frame[y],7-Number(d),colour);
    }
    function stamp(top, pattern) {
      pattern.split(' ').forEach((row,i) => line(top+i,row));
    }
    stamp(0,crowns[crown]);
    stamp(3,arms[arm][pose]);
    stamp(10,legs[leg][pose]);
    shells[shell].forEach((r,i) => {
      for(let d=0;d<=r;d++) mirror(frame[4+i],7-d,body);
    });
    const y = 6 + (trim & 1);
    line(y,eyes[face][0],eye);
    line(y+1,eyes[face][1],eye);
    if (face === 4) line(y+1,'0',light);
    if (trim & 2) line(5,'0',light);
    if (trim & 4) line(10,trim & 8?'1':'0',null);
    else if (trim & 8) line(9,'01',eye);
    // The original bevel is also the base for multicolour markings.
    for (let row=0; row<15; row++) for (let x=0;x<15;x++) {
      if (frame[row][x] !== body) continue;
      if (row<6 && !frame[row-1]?.[x] && row!==y-1) frame[row][x]=light;
      else if (row>=9 && !frame[row+1]?.[x] && frame[row-1]?.[x]) frame[row][x]=dark;
    }
    if (palette.length > 3) paintMarkings(frame, traits, palette);
    return frame;
  }

  function retroSprite(traits,tint,multicolor) {
    const palette = colours[tint].slice();
    if (multicolor) {
      const variant = (Math.floor(tint/8) + traits[2] + traits[3]) % 3;
      palette.push(...accents[tint % 8][variant]);
    }
    const code = fixedCode(retroValue(traits,tint,multicolor));
    return {rows:15,cols:15,style:'arcade',traits,tint,multicolor,code,name:petName(code),palette,
      frames:[retroFrame(traits,palette,0),retroFrame(traits,palette,1)]};
  }

  function readRetro(value,header) {
    const payload = value % gridBase;
    const multicolor = header >= firstMulticolor;
    if (header>=firstMulticolor+colours.length || payload%stride!==0n) return null;
    let n = Number(payload/stride);
    if (n >= 0x1000000) return null;
    const traits = Array(6);
    for (let i=5;i>=0;i--) { traits[i]=n%16; n=Math.floor(n/16); }
    if (parts.some((set,i) => traits[i]>=set.length)) return null;
    return retroSprite(traits,header-(multicolor ? firstMulticolor : firstArcade),multicolor);
  }

  // Deal each feature independently, cycling through all choices before
  // reshuffling. Reject repeated outlines regardless of colour or facial detail.
  const recentOutlines = new Set();
  function retroWave(rows,cols,scheme) {
    const decks = parts.map(()=>[]);
    const aliens = [], names = new Set(), outlines = new Set();
    const usedTints = [], tones = [];
    const bands = shuffle([0,1,2,3,4,5,6,7]).map(h => h + 8*Math.floor(Math.random()*3));
    for (let i=0;i<rows*cols;i++) {
      if (!tones.length) tones.push(...shuffle([0,1,2,3,4,5,6,7]));
      const match = tones.findIndex(c=>c!==usedTints[i-1] && c!==usedTints[i-cols]);
      const hue = tones.splice(Math.max(0,match),1)[0];
      usedTints.push(hue);
      const tint = scheme === 'green' ? 15 : scheme === 'rows' ? bands[Math.floor(i/cols)] :
        hue + 8*Math.floor(Math.random()*3);
      let sprite, outline;
      for(let trial=0;trial<64;trial++) {
        const traits = parts.map((set,k)=>{
          if (!decks[k].length) decks[k]=shuffle(set.map((_,id)=>id));
          return decks[k].pop();
        });
        traits.push(Math.floor(Math.random()*16));
        sprite = retroSprite(traits,tint,scheme === 'varied' || scheme === 'rows');
        outline = sprite.frames[0].map(row=>row.slice(0,8).reduce((m,s)=>m*2+Number(!!s),0)).join(',');
        if (!outlines.has(outline) && !recentOutlines.has(outline) && !names.has(sprite.name)) break;
      }
      outlines.add(outline); names.add(sprite.name);
      aliens.push({row:Math.floor(i/cols),col:i%cols,sprite});
    }
    recentOutlines.clear();
    for(const outline of outlines) recentOutlines.add(outline);
    return {rows,cols,aliens};
  }

  function alienCode(sprite) {
    if (sprite?.style === 'arcade') return fixedCode(retroValue(sprite.traits,sprite.tint,sprite.multicolor));
    if (!sprite?.frames?.[0] || !Array.isArray(sprite.palette)) return null;
    const { cols, rows, palette } = sprite;
    if (cols !== rows || ![6, 7, 8].includes(cols)) return null;
    const matches = set => set.every((colour, i) => palette[i] === colour);
    const index = legacy.findIndex(matches);
    const modern = index < 0 ? colours.findIndex(matches) : -1;
    if (index < 0 && (modern < 0 || cols !== 8)) return null;
    const header = index >= 0 ? (cols - 6) * legacy.length + index : firstNew + modern;
    let value = BigInt(header);
    for (let y = 0; y < 8; y++) {
      for (let x = 0; x < 4; x++) {
        const cell = x < Math.ceil(cols / 2) ? sprite.frames[0][y]?.[x] : null;
        const digit = !cell ? 0 : cell === eye ? 4 : palette.indexOf(cell) + 1;
        value = value * 5n + BigInt(digit);
      }
    }
    return fixedCode(value);
  }

  function fixedCode(value) {
    let code = '';
    for (; value; value /= 62n) code = alphabet[Number(value % 62n)] + code;
    return code.padStart(14, '0');
  }

  function alienFromCode(input) {
    const code = String(input ?? '').trim();
    if (!/^[0-9A-Za-z]{14}$/.test(code)) return null;
    let value = 0n;
    for (const c of code) value = value * 62n + BigInt(alphabet.indexOf(c));
    const header = Number(value / gridBase);
    if (header >= firstArcade) return readRetro(value, header);
    const classic = header < firstNew;
    const palette = classic ? legacy[header % legacy.length] : colours[header - firstNew];
    if (!palette) return null;
    const size = classic ? 6 + Math.floor(header / legacy.length) : 8;
    const frame = Array.from({length: size}, () => Array(size).fill(null));
    const ink = [null, ...palette, eye];
    for (let cell = 31; cell >= 0; cell--) {
      const x = cell % 4;
      const y = Math.floor(cell / 4);
      if (y < size && x < Math.ceil(size / 2)) mirror(frame[y], x, ink[Number(value % 5n)]);
      value /= 5n;
    }
    if (!frame.some(row => row.some(Boolean))) return null;
    const species = classic ? undefined : speciesOf(frame, palette);
    if (!classic && species == null) return null;
    return {
      rows: size, cols: size, species, code, name: petName(code), palette: palette.slice(),
      frames: [frame, alternate(frame, palette, classic)]
    };
  }

  function shuffle(array) {
    for (let i = array.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [array[i], array[j]] = [array[j], array[i]];
    }
    return array;
  }

  function design(shape, palette) {
    const map = {'.': null, X: palette[0], '+': palette[1], '-': palette[2], o: eye};
    const frame = shape.map(row => {
      const cells = Array(8).fill(null);
      [...row].forEach((symbol, x) => mirror(cells, x, map[symbol]));
      return cells;
    });
    const pick = values => values[Math.floor(Math.random() * values.length)];
    // Vary features in pairs. Keep the face and silhouette legible at 20 px.
    if (frame[2][3] !== eye) mirror(frame[2], 3, pick(palette.slice(0, 2)));
    if (frame[5][3] && frame[5][3] !== eye) mirror(frame[5], 3, pick([palette[0], palette[2]]));
    if (!frame[0][0] && !frame[0][1] && frame[1][1] && Math.random() < .5) {
      mirror(frame[0], pick([0, 1]), palette[1]);
    }
    if (frame[6][2] && Math.random() < .45) {
      frame[7].fill(null);
      mirror(frame[7], pick([1, 2, 3]), palette[2]);
    }
    const code = alienCode({ cols: 8, rows: 8, palette, frames: [frame] });
    return alienFromCode(code);
  }

  // Original p5.js generator, with native random draws. All classic sprites
  // in a formation share a size, but each rolls its own pattern and palette.
  function classicPattern(size, palette) {
    const half = Math.ceil(size / 2);
    const frame = Array.from({length: size}, () => Array(size).fill(null));
    const mode = ['classic', 'dense', 'striped', 'wideEyes'][Math.floor(Math.random() * 4)];
    for (let y = 0; y < size; y++) {
      const eyeBand = y === Math.floor(size * .28) || y === Math.floor(size * .43);
      let chance = .6;
      if (mode === 'dense') chance = .82;
      if (mode === 'striped') chance = y % 2 ? .54 : .86;
      if (mode === 'wideEyes' && eyeBand) chance = .94;
      for (let x = 0; x < half; x++) {
        const edge = x === 0 || y === 0 || y === size - 1;
        let tint = null;
        if (Math.random() < chance - (edge ? .16 : 0)) {
          if (mode === 'striped') tint = palette[y < size / 2 ? 0 : 1];
          else {
            const roll = Math.random();
            tint = palette[roll < .48 ? 0 : roll < .82 ? 1 : 2];
          }
        }
        if (mode === 'wideEyes' && eyeBand && x === half - 1) tint = eye;
        mirror(frame[y], x, tint);
      }
    }
    mirror(frame[size - 1], 1, [...palette, eye][Math.floor(Math.random() * 4)]);
    if (size > 6) {
      mirror(frame[size - 2], 1, palette[2]);
      mirror(frame[size - 2], 0, palette[1]);
    }
    if (Math.random() < .65) mirror(frame[0], 1, palette[2]);
    if (size === 8 && Math.random() < .44) mirror(frame[1], 0, palette[1]);
    mirror(frame[Math.floor(size * .33)], Math.floor(size / 2) - 1, eye);
    return frame;
  }

  // Prefer bright silhouettes against the dark sky without changing any RGB
  // value, the old code format, or the rendering of an imported collection.
  const brightness = new Map(PALETTE_SETS.flat().map(colour => {
    const rgb = parseInt(colour.slice(1), 16);
    return [colour, .213 * (rgb >> 16) + .715 * ((rgb >> 8) & 255) + .072 * (rgb & 255)];
  }));

  function classicDesign(size, used, names) {
    const start = Math.floor(Math.random() * legacy.length);
    let best = null;
    let bestLight = -1;
    for (let attempt = 0; attempt < legacy.length; attempt++) {
      const palette = legacy[(start + attempt * 37) % legacy.length];
      const frame = classicPattern(size, palette);
      const code = alienCode({cols: size, rows: size, palette, frames: [frame]});
      if (used.has(code)) continue;
      const light = frame.flat().reduce((sum, c) => sum + (brightness.get(c) || 0), 0) / (size * size);
      if (light > bestLight) {
        best = code;
        bestLight = light;
      }
      if (light >= 68 && !names.has(petName(code))) return alienFromCode(code);
      if (attempt >= 7) break;
    }
    return alienFromCode(best);
  }

  function generateBoard(count = 24, style = 'arcade', scheme = 'varied') {
    const dimensions = {18:6, 20:5, 24:6, 28:7, 32:8, 35:7, 40:8};
    const cols = dimensions[count] || 6;
    const rows = dimensions[count] ? count / cols : 4;
    if (style === 'arcade') return retroWave(rows,cols,scheme);
    const classicSize = style === 'classic' || style === 'mixed' ? 6 + Math.floor(Math.random() * 3) : 0;
    const offset = style === 'mixed' ? Math.floor(Math.random() * 2) : 0;
    const aliens = [];
    const used = new Set();
    const names = new Set();
    const hues = [];
    let deck = [];
    let tones = [];
    for (let i = 0; i < rows * cols; i++) {
      const row = Math.floor(i / cols), col = i % cols;
      if (style === 'classic' || (style === 'mixed' && (row + col + offset) % 2 === 0)) {
        const sprite = classicDesign(classicSize, used, names);
        used.add(sprite.code);
        names.add(sprite.name);
        aliens.push({row, col, sprite});
        continue;
      }
      if (!deck.length) deck = shuffle(shapes.slice());
      const shape = deck.pop();
      if (!tones.length) tones = shuffle([0,1,2,3,4,5,6,7]);
      const slot = tones.findIndex(h => h !== hues[i - 1] && h !== hues[i - cols]);
      const hue = tones.splice(slot, 1)[0];
      hues[i] = hue;
      let sprite;
      for (let attempt = 0; attempt < 12; attempt++) {
        sprite = design(shape, colours[hue + 8 * Math.floor(Math.random() * 3)]);
        if (!used.has(sprite.code) && !names.has(sprite.name)) break;
      }
      if (used.has(sprite.code)) {
        // The first 24 species are all distinct. For larger boards there is
        // always a second palette available for a repeated species.
        for (const palette of colours) {
          sprite = design(shape, palette);
          if (!used.has(sprite.code)) break;
        }
      }
      used.add(sprite.code);
      names.add(sprite.name);
      aliens.push({row, col, sprite});
    }
    return { rows, cols, aliens };
  }

  // The fixed rows identify the body; the crown, face markings and feet
  // vary procedurally. Derive the detailed silhouette from the stored pose
  // so importing a code reproduces exactly what was shown in the formation.
  const profile = rows => rows[1] + rows[2].slice(0, 3) + rows[3] + rows[4] + rows[5].slice(0, 3) + rows[6];
  const species = new Map(shapes.map((shape, id) => [profile(shape), id]));
  const order = [5,0,8,2,4,6,12,3,9,1,13,23,10,22,20,14,17,15,19,11,18,16,21,7];
  function speciesOf(frame, palette) {
    const ink = [null, ...palette, eye];
    const rows = frame.map(row => row.slice(0, 4).map(c => '.X+-o'[ink.indexOf(c)]).join(''));
    return species.get(profile(rows));
  }

  function detailedArt(ctx, sprite, tick) {
    const [body, light, dark] = sprite.palette;
    const white = '#fffbeb', black = '#0b0924';
    const kind = order.indexOf(sprite.species);
    const pose = sprite.frames[0];
    const toes = pose[7].findIndex(Boolean);
    const foot = tick + (toes === 2 ? 1 : 0);
    const tall = pose[2][3] === light ? 1 : 0;
    const dim = pose[5][3] === dark ? 1 : 0;
    function bar(x, y, w, h, c = body) {
      ctx.fillStyle = c;
      ctx.fillRect(x, y, w, h);
    }
    function pair(x, y, w, h, c) {
      bar(x, y, w, h, c);
      bar(24 - x - w, y, w, h, c);
    }
    function stripe(y, half, c) { bar(12 - half, y, half * 2, 1, c); }
    function stalk(x, y, bulb = true) {
      pair(x + 1, y + 1, 1, 8, dark);
      pair(x, y, 3, 3);
      pair(x, y, 2, 1, light);
      pair(x + 1, y + 1, 1, 1, bulb ? black : white);
    }
    function tentacles(y) {
      pair(5, y, 2, 2);
      pair(3, y + 1, 2, 2);
      pair(2 - tick, y + 2, 2 + tick, 3, dark);
      pair(2 - tick, y + 2, 1, 2, light);
      pair(8, y + 1, 2, 3, dark);
      pair(7 + tick, y + 4, 2, 2);
      pair(7 + tick, y + 5, 2, 1, dark);
    }
    function dome(y, widths, eyes, spacing = 7) {
      const bottom = widths.length - 1;
      widths.forEach((w, i) => {
        stripe(y + i, w, i >= bottom - dim ? dark : body);
        if (i < 4) bar(12 - w, y + i, 1, 1, light);
        if (i > 2 && i < bottom) bar(11 + w, y + i, 1, 1, dark);
      });
      // A few horizontal highlight bands suggest volume at small sizes.
      for (let i = 1; i < bottom; i++) {
        const c = i < 4 ? '#ffffff' : '#271a94';
        const opacity = i < 4 ? (4 - i) * .065 : .12 * (i - 4) / (bottom - 4);
        ctx.globalAlpha = opacity;
        stripe(y + i, widths[i], c);
      }
      ctx.globalAlpha = 1;
      stripe(y, widths[0], light);
      bar(13 - widths[2], y + 2, 2, 1, white);
      bar(12 - widths[3] + 1, y + 3, 1, 1, white);
      if (eyes !== null) pair(spacing, y + eyes, 2, 4, black);
    }
    const round = [3,5,6,7,8,8,8,8,8,7,6,4];
    const cap = [3,5,6,7,7,8,8,8,7,6];
    const feet = () => {
      pair(6, 17, 2, 3, dark);
      pair(5 + foot, 19, 3, 2);
    };

    if ([0,7,11,15,17,21].includes(kind)) {
      tentacles(15);
      if (kind === 0 || kind === 7) bar(11, 16, 2, 5 + tick, dark);
      if (kind === 15) {
        pair(3, 6 - tick, 1, 2);
        pair(4, 7 - tick, 2, 1);
        pair(5, 8 - tick, 2, 3);
      }
      const widths = kind === 17 || kind === 15
        ? [1,2,3,4,5,6,7,8,8,8,7,6,4] : round;
      dome(17 - widths.length, widths, kind === 21 ? null : widths.length - 7, widths.length > 12 ? 8 : 7);
      if (kind === 21) {
        bar(9, 7, 6, 8, white);
        bar(8, 8, 8, 6, white);
        bar(10, 9, 4, 4, black);
      }
      return;
    }
    if (kind === 2) {
      dome(2, [1,1,2,2,3,3,11,10,9,8,7,7,7,7,8,8,8,8,8,8], 8, 8);
      for (let i = 0; i < 4; i++) ctx.clearRect(11 - i * 2, 18 + i, 2 + i * 4, 1);
      return;
    }
    if (kind === 6 || kind === 23) {
      pair(5, 18, 3, 2 + tick, '#ffca31');
      bar(11, 18, 2, 3 - tick, '#fff583');
      stripe(14, 10, light);
      stripe(15, 12, light);
      stripe(16, 11, body);
      stripe(17, 10, dark);
      stripe(18, 7, dark);
      dome(5, [3,5,6,6,7,7,7,7,7,7,6], 5, 8);
      stripe(15, 9, light);
      return;
    }
    if (kind === 4 || kind === 10 || kind === 12 || kind === 14) {
      tentacles(15);
      if (kind === 4 || kind === 14) {
        stalk(6, 3 - tick);
        if (kind === 14) {
          pair(4, 2 - tick, 5, 5, light);
          pair(5, 3 - tick, 3, 3, black);
        }
      } else if (kind === 12) {
        pair(1, 5 + tick, 2, 4);
        pair(5, 5 + tick, 2, 4);
        pair(2, 7 + tick, 4, 3);
        pair(3, 10 + tick, 2, 3, dark);
      } else {
        bar(11, 7, 2, 4, dark);
        bar(9, 2 + tick, 6, 6, white);
        bar(10, 3 + tick, 4, 4, black);
      }
      dome(9, cap, kind === 10 || kind === 14 ? null : 3, 8);
      return;
    }
    if (kind === 3 || kind === 16 || kind === 19) {
      const wing = kind === 19 ? '#d8f6ff' : body;
      const shaft = kind === 19 ? '#86b8ff' : dark;
      const y = 4 + tick * 2;
      pair(0, y + 3, 8, 4, wing);
      pair(1, y + 1, 4, 3, wing);
      pair(2, y, 2, 2, light);
      pair(2, y + 7, 5, 1, shaft);
      pair(4, y + 8, 3, 1, shaft);
      if (kind === 3) {
        pair(0, y + 7, 2, 3, shaft);
        pair(3, y + 6, 2, 3, shaft);
      }
      if (kind === 19) {
        stalk(7, 3, false);
        pair(4, y + 6, 1, 2, '#ffffff');
      }
      feet();
      dome(8, [3,5,6,6,6,6,6,6,6,5,4], 3, 8);
      return;
    }
    if (kind === 8 || kind === 13) {
      pair(8, 2, 1, 5);
      pair(3, 5 + tick, 2, 3);
      pair(4, 6 + tick, 2, 3);
      pair(1, 10, 4, 1);
      pair(2, 15 + tick, 3, 1);
      pair(5, 18, 2, 2);
      pair(8, 19, 1, 3 - tick);
      dome(4, [3,5,6,7,8,8,9,9,9,9,8,8,7,6,5,3], 6);
      return;
    }
    if (kind === 20) {
      dome(5, [3,4,6,6,7,7,8,8,9,9,10,10,11,11,11], 5);
      pair(4, 16, 2, 2, light);
      pair(8, 17 - tick, 2, 1, dark);
      return;
    }
    if (kind === 9) {
      pair(6, 5, 2, 6);
      pair(4 + tick, 2, 4, 5);
      pair(4 + tick, 2, 3, 1, light);
      pair(5 + tick, 3, 1, 1, white);
    } else {
      pair(6, 5, 2, 4);
      pair(5, 4, 2, 2);
      if (kind === 1 || kind === 18) {
        pair(3 + tick, 2 + tall, 3, 3);
        pair(3 + tick, 2 + tall, 2, 1, light);
        pair(4 + tick, 3 + tall, 1, 1, white);
      }
      else pair(4 + tick, 3, 2, 2, light);
      if (kind === 22) tentacles(14);
    }
    feet();
    dome(7, round, 5, 8);
  }

  // Rasterize each pose once. Nearest-neighbour scaling keeps edges crisp on
  // high-density displays without issuing dozens of draw calls per invader.
  const cache = new WeakMap();
  function raster(sprite, frame) {
    const retro = sprite.style === 'arcade';
    const side = retro ? 15 : sprite.species == null ? sprite.cols * 6 : 24;
    const image = typeof OffscreenCanvas === 'function'
      ? new OffscreenCanvas(side, side)
      : document.createElement('canvas');
    image.width = image.height = side;
    const ctx = image.getContext('2d');
    if (retro) {
      frame.forEach((row,y) => row.forEach((cell,x) => {
        if (!cell) return;
        ctx.fillStyle=cell;
        ctx.fillRect(x,y,1,1);
      }));
      return image;
    }
    if (sprite.species != null) {
      detailedArt(ctx, sprite, Number(frame !== sprite.frames[0]));
      return image;
    }
    function box(x, y, w, h, colour) {
      ctx.fillStyle = colour;
      ctx.fillRect(x, y, w, h);
    }
    for (let row = 0; row < sprite.rows; row++) {
      for (let col = 0; col < sprite.cols; col++) {
        const cell = frame[row][col];
        if (!cell) continue;
        const x = col * 6, y = row * 6;
        box(x, y, 6, 6, cell);
        if (cell === eye) {
          if (frame[row - 1]?.[col] !== eye) box(x + 1, y + 1, 2, 2, '#ffffff');
          continue;
        }
        if (!frame[row - 1]?.[col]) box(x, y, 6, 1, '#ffffff80');
        if (!frame[row][col - 1]) box(x, y, 1, 5, '#ffffff42');
        if (!frame[row + 1]?.[col]) box(x, y + 4, 6, 2, '#14085a5c');
        if (!frame[row][col + 1]) box(x + 5, y, 1, 6, '#14085a38');
      }
    }
    return image;
  }

  function paintAlien(ctx, sprite, centerX, centerY, size, frameIndex = 0) {
    let images = cache.get(sprite);
    if (!images) cache.set(sprite, images = []);
    const index = frameIndex & 1;
    const image = images[index] ??= raster(sprite, sprite.frames[index] || sprite.frames[0]);
    const smooth = ctx.imageSmoothingEnabled;
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(image, Math.round(centerX - size / 2), Math.round(centerY - size / 2), size, size);
    ctx.imageSmoothingEnabled = smooth;
  }

  Object.assign(window, { generateBoard, paintAlien, alienCode, alienFromCode });
})();
