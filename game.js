(() => {
  "use strict";
  const $ = id => document.getElementById(id);
  const all = query => Array.from(document.querySelectorAll(query));
  const write = (id, value) => {
    if ($(id).textContent !== String(value)) $(id).textContent = value;
  };
  const pad = (n, length = 6) => String(n).padStart(length, '0');
  const symbols = {
    cup: '<path fill="#ffbe0a" d="M3 1h10v1h3v5h-1v1h-2v1h-2v1H9v3h3v2H4v-2h3v-3H5V9H3V8H1V7H0V2h3zm0 3H1v2h2zm10 0v2h2V4z"/><path fill="#ffed52" d="M3 1h9v5h-2v2H5V7H4V4H3zM5 13h5v1H5z"/><path fill="#fffac2" d="M4 1h7v1H4zm1 2h2v4H5z"/><path fill="#ed7304" d="M11 3h2v5h-2V7h-1V6h1zM5 9h6v1H5zM4 15h8v1H4z"/>',
    gear:'<path fill-rule="evenodd" d="M6 0h4v2h2V1h2v1h1v2h-1v2h2v4h-2v2h1v2h-1v1h-2v-1h-2v2H6v-2H4v1H2v-1H1v-2h1v-2H0V6h2V4H1V2h1V1h2v1h2zm0 5v1H5v4h1v1h4v-1h1V6h-1V5z"/>',
    play:'<path d="M2 0h2v1h2v1h1v1h2v1h2v1h1v1h2v1h1v2h-1v1h-2v1h-1v1H9v1H7v1H6v1H4v1H2z"/>',
    right:'<path d="M6 1h2v2h2v2h2v2h2v2h-2v2h-2v2H8v2H6v-2H4v-2h2V9h2V7H6V5H4V3h2z"/>',
    left:'<path d="M10 1H8v2H6v2H4v2H2v2h2v2h2v2h2v2h2v-2h2v-2h-2V9H8V7h2V5h2V3h-2z"/>',
    heart:'<path fill="#fa306d" d="M2 2h5v2h2V2h5v2h2v5h-2v2h-2v2h-2v2H6v-2H4v-2H2V9H0V4h2z"/><path fill="#ff73ab" d="M2 2h5v2h2V2h5v2h1v3H1V4h1z"/><path fill="#ffe2f3" d="M2 4h3v2H2z"/>',
    pause:'<path d="M3 2h4v12H3zm6 0h4v12H9z"/>',
    question:'<path d="M4 1h8v1h2v5h-2v1h-2v2H6V7h2V6h2V4H6v1H2V2h2zm2 11h4v3H6z"/>',
    close:'<path stroke="currentColor" stroke-width="2.7" d="m2 2 12 12m-12 0L14 2"/>',
    fire:'<path d="M8 0h3L9 6h5l-7 10H5l2-7H2z"/>',
    dice:'<path fill="#faf6ff" d="M7 0h2v1h2v1h2v1h2v10h-2v1h-2v1H9v1H7v-1H5v-1H3v-1H1V3h2V2h2V1h2z"/><path fill="#c1a9ff" d="M8 7h2V6h2V5h2V4h1v9h-2v1h-2v1H9v1H8z"/><path fill="#25144b" d="M6 2h3v2H6zM3 6h2v2H3zm2 3h2v2H5zm-2 2h2v2H3zm8-3h2v2h-2zm-2 4h2v2H9z"/>'
  };
  const speaker = '<path d="M0 5h3V4h1V3h1V2h2v12H5v-1H4v-1H3v-1H0z"/>';
  symbols.on = speaker + '<path d="M9 5h1v1h1v4h-1v1H9zm3-3h1v1h1v2h1v6h-1v2h-1v1h-1v-3h1V5h-1z"/>';
  symbols.off = speaker + '<path d="m9 5 6 6m0-6-6 6" stroke="currentColor" stroke-width="2"/>';
  const icon = key => '<svg aria-hidden="true" shape-rendering="crispEdges" viewBox="0 0 16 16">' + symbols[key] + '</svg>';
  all('[data-icon]').forEach(i => i.innerHTML = icon(i.dataset.icon));

  const isTouch = matchMedia('(pointer: coarse)').matches || navigator.maxTouchPoints > 0;
  document.body.classList.toggle('tactile', isTouch);
  function read(key, fallback) {
    try { return JSON.parse(localStorage.getItem(key)) ?? fallback; }
    catch { return fallback; }
  }
  function save(key, data) {
    try { localStorage.setItem(key, JSON.stringify(data)); return true; }
    catch { return false; }
  }
  const prefsKey = 'aliens-invaders.v2.settings';
  const petsKey = 'aliens-invaders.v2.pets';
  const scoreKey = 'aliens-invaders.v2.best';
  const prefs = {count:24, style:'arcade', scheme:'varied', wing:null, difficulty:'normal', boss:true, auto:isTouch, sound:true,
    reduced:matchMedia('(prefers-reduced-motion: reduce)').matches, ...read(prefsKey, {})};
  // Use the new generator once for returning players. A later explicit
  // style choice survives reloads along with the previous game preferences.
  if (!prefs.retroEnabled || !['arcade','classic','mixed','modern'].includes(prefs.style)) {
    prefs.style = 'arcade';
    prefs.retroEnabled = true;
  }
  if (![18,20,24,28,32,35,40].includes(prefs.count)) prefs.count = 24;
  if (!['varied','rows','solid','green'].includes(prefs.scheme)) prefs.scheme = 'varied';
  const levels = {chill:'Détente',normal:'Arcade',onslaught:'Assaut'};
  if (!Object.hasOwn(levels,prefs.difficulty)) prefs.difficulty = 'normal';
  let best = Number(read(scoreKey,0)) || 0;
  write('best',pad(best));

  // Short synthesized effects are unlocked by the first gesture on iOS.
  let audio;
  function unlock() {
    if (!prefs.sound) return;
    try {
      const Engine = window.AudioContext || window.webkitAudioContext;
      if (!Engine) return;
      audio ??= new Engine();
      if (audio.state === 'suspended' || audio.state === 'interrupted') audio.resume().catch(()=>{});
    } catch { /* Sound is optional. */ }
  }
  const fx = {
    shoot:[790,170,.085,.03,'triangle'],hit:[360,60,.09,.045,'square'],
    hurt:[190,32,.34,.085,'sawtooth'],boom:[143,25,.54,.1,'sawtooth'],
    power:[280,1380,.22,.055,'triangle'],boss:[58,178,.55,.055,'sawtooth'],
    shield:[200,55,.076,.026,'square'],ufo:[940,520,.15,.045,'sine'],
    adopt:[560,1210,.14,.08,'sine'],start:[140,610,.25,.08,'triangle'],
    click:[432,270,.058,.047,'square'],roll:[710,130,.12,.05,'triangle']
  };
  function sound(name) {
    if (!prefs.sound || !audio || audio.state !== 'running') return;
    const [from,to,duration,volume,type] = fx[name] || fx.click;
    const tone = audio.createOscillator(), gain = audio.createGain(), t = audio.currentTime;
    tone.type = type;
    tone.frequency.setValueAtTime(from,t);
    tone.frequency.exponentialRampToValueAtTime(to,t+duration);
    gain.gain.setValueAtTime(.0001,t);
    gain.gain.linearRampToValueAtTime(volume,t+.004);
    gain.gain.exponentialRampToValueAtTime(.0001,t+duration);
    tone.connect(gain).connect(audio.destination);
    tone.start(t); tone.stop(t+duration+.01);
  }
  function syncSound() {
    for (const btn of all('.sound')) {
      btn.innerHTML = '<i>' + icon(prefs.sound?'on':'off') + '</i>';
      btn.title = prefs.sound?'Couper le son':'Activer le son';
      btn.setAttribute('aria-pressed',String(prefs.sound));
    }
  }
  document.addEventListener('pointerdown',unlock,{passive:true,capture:true});
  all('.sound').forEach(button => button.onclick = () => {
    prefs.sound = !prefs.sound; save(prefsKey,prefs); unlock(); sound('adopt'); syncSound();
    button.blur();
  });
  syncSound();

  // The classic storage key is read once. Only the code and nickname are
  // needed to rebuild a modern pet. Leave the legacy data intact.
  const saved = read(petsKey,read('aliens-aliens-pets-v1',[]));
  let pets = [];
  if (Array.isArray(saved)) {
    const seen = new Set();
    for (const record of saved) {
      const sprite = alienFromCode(record?.code);
      if (!sprite || seen.has(sprite.code)) continue;
      seen.add(sprite.code);
      if (typeof record.name === 'string') sprite.name = record.name.slice(0,32) || sprite.name;
      pets.push(sprite);
    }
  }
  const storePets = () => save(petsKey, pets.map(({code,name})=>({code,name})));
  const owns = code => pets.find(s => s.code === code);
  const panel = $('panel');
  let page = '', selection = null, mode = 'home', board, wave, battle, recordAtStart;
  function open(id,title) {
    for (const e of all('.window > section')) e.hidden = e.id !== id;
    $('close').hidden = id === 'outcome' && mode !== 'paused';
    write('heading',title);
    page = id;
    if (!panel.open) panel.showModal();
    document.querySelector('.window').scrollTop = 0;
    ($('close').hidden ? $('advance') : $('close')).focus({preventScroll:true});
  }
  function close() {
    if (mode === 'paused') return resume();
    if (mode !== 'home') return;
    if (page === 'detail') commitName();
    panel.close(); page = '';
    clearHint();
  }
  panel.oncancel = e => {e.preventDefault();close();};
  panel.onclick = e => {if (e.target === panel) close();};
  $('close').onclick = $('understood').onclick = close;
  $('help').onclick = () => open('guide','Comment jouer');
  function showPaletteOptions() {
    $('paletteOptions').hidden = $('style').value !== 'arcade';
  }
  $('style').onchange = showPaletteOptions;
  all('.config').forEach(btn => btn.onclick = () => {
    for (const id of ['count','style','scheme','difficulty']) $(id).value = prefs[id];
    for (const id of ['boss','auto','reduced']) $(id).checked = prefs[id];
    showPaletteOptions();
    open('settings','Réglages');
  });
  $('apply').onclick = () => {
    const change = prefs.style !== $('style').value || prefs.scheme !== $('scheme').value;
    prefs.scheme = $('scheme').value;
    prefs.style = $('style').value;
    prefs.count = Number($('count').value);
    prefs.difficulty = $('difficulty').value;
    for (const id of ['boss','auto','reduced']) prefs[id] = $(id).checked;
    save(prefsKey,prefs); sound('click'); close(); syncPrefs();
    if (change || board.aliens.length !== prefs.count) buildBoard();
    else drawFleet(0);
  };
  function syncPrefs() {
    document.body.classList.toggle('reduced',!!prefs.reduced);
    write('summary',prefs.count + ' aliens • ' + levels[prefs.difficulty] + ' • ' + (prefs.boss?'Boss activé':'Sans boss'));
    $('autoToggle').setAttribute('aria-pressed',String(prefs.auto));
    $('autoToggle').title = prefs.auto ? 'Désactiver le tir automatique' : 'Activer le tir automatique';
    paintSky(performance.now());
  }

  let hintTimer, displayed = [];
  function clearHint() {
    clearTimeout(hintTimer);
    $('hint').className = '';
    write('hint',(isTouch?'Touche':'Clique sur') + ' un alien pour l’adopter');
  }
  function hint(message) {
    clearTimeout(hintTimer);
    $('hint').className = 'success';write('hint',message);
    hintTimer = setTimeout(clearHint,2300);
  }
  function updateMarks() {
    for (const {sprite,button} of displayed) {
      const known = owns(sprite.code);
      button.title = known ? known.name + ' · Collection' : 'Adopter ' + sprite.name;
      button.setAttribute('aria-label',button.title);
      button.querySelector('i').hidden = !known;
    }
  }
  function drawPet(canvas, sprite, pose = 0) {
    const ctx = canvas.getContext('2d'), w = canvas.width;
    ctx.clearRect(0,0,w,w);
    paintAlien(ctx,sprite,w/2,w/2,w,pose);
  }
  function drawFleet(t) {
    for (const [index,item] of displayed.entries()) {
      const offset = item.sprite.style === 'arcade' ? Math.floor(index / board.cols) * .12 : index * .16;
      const pose = prefs.reduced ? 0 : Math.floor(t / 430 + offset) % 2;
      if (item.pose !== pose) drawPet(item.canvas,item.sprite,item.pose = pose);
    }
  }
  function buildBoard() {
    board = generateBoard(prefs.count,prefs.style,prefs.scheme);
    const fleet = $('formation');
    fleet.style.setProperty('--cols',board.cols);
    fleet.style.setProperty('--rows',board.rows);
    displayed = board.aliens.map(({sprite,row,col}) => {
      const button = document.createElement('button');
      button.className = 'invader new';
      button.style.setProperty('--glow',sprite.palette[0]);
      button.style.animationDelay = ((row+col)*21) + 'ms';
      const canvas = document.createElement('canvas');
      canvas.width = canvas.height = 120;
      const badge = document.createElement('i');
      badge.innerHTML = icon('heart');
      button.append(canvas,badge);
      button.onclick = () => {
        const known = owns(sprite.code);
        if (known) return details(known);
        pets.unshift({...sprite});
        hint(storePets() ? sprite.name + ' rejoint ta collection !' : 'Collection temporaire sur ce navigateur.');
        sound('adopt'); updateMarks();
      };
      return {sprite,button,canvas};
    });
    fleet.replaceChildren(...displayed.map(item => item.button));
    clearHint();updateMarks();drawFleet(0);
  }
  $('generate').onclick = () => {sound('roll');buildBoard();};
  function collection(message = '') {
    open('collection','Collection (' + pets.length + ')');
    const companion = owns(prefs.wing);
    $('activeWing').hidden = !companion;
    if (companion) write('activeWing',companion.name + ' vole à tes côtés.');
    $('empty').hidden = pets.length > 0;
    $('code').value = '';
    write('notice',message);
    $('pets').replaceChildren(...pets.map(sprite => {
      const button = document.createElement('button');
      const canvas = document.createElement('canvas');
      canvas.width = canvas.height = 96;
      drawPet(canvas,sprite);
      button.append(canvas,document.createTextNode(sprite.name));
      button.title = sprite.name;
      button.classList.toggle('flying',sprite.code===prefs.wing);
      button.onclick = () => details(sprite);
      return button;
    }));
    $('pets').scrollTop = 0;
  }
  $('shelf').onclick = () => collection();
  $('importForm').onsubmit = e => {
    e.preventDefault();
    const sprite = alienFromCode($('code').value);
    if (!sprite) return write('notice','Vérifie les 14 caractères, y compris les majuscules.');
    const known = owns(sprite.code);
    if (known) return write('notice', known.name + ' est déjà dans ta collection.');
    pets.unshift(sprite);
    sound('adopt');updateMarks();
    collection(storePets()?sprite.name + ' rejoint ta collection !':'Sauvegarde indisponible dans ce navigateur.');
  };
  function details(sprite) {
    selection = sprite;
    open('detail','Mon alien');
    drawPet($('portrait'),sprite);
    $('name').value = sprite.name;
    $('petCode').value = sprite.code;
    write('wing',prefs.wing === sprite.code?'Désactiver l’ailier':'Choisir comme ailier');
    write('copied',''); write('remove','Retirer');
  }
  function commitName() {
    selection.name = $('name').value.trim() || selection.name;
    updateMarks();
    return storePets();
  }
  $('name').onkeydown = e => {if (e.key === 'Enter') $('back').click();};
  $('name').oninput = () => write('remove','Retirer');
  $('back').onclick = () => collection(commitName()?'':'Sauvegarde indisponible.');
  $('wing').onclick = () => {
    commitName();
    prefs.wing = prefs.wing === selection.code?null:selection.code;
    save(prefsKey,prefs);sound('adopt');collection();
  };
  $('remove').onclick = () => {
    if ($('remove').textContent === 'Retirer') return write('remove','Confirmer ?');
    if (prefs.wing === selection.code) {prefs.wing=null;save(prefsKey,prefs);}
    pets = pets.filter(p=>p.code !== selection.code);
    updateMarks();collection(storePets()?'Alien retiré.':'Sauvegarde indisponible.');
  };
  $('copy').onclick = async () => {
    try {
      await navigator.clipboard.writeText(selection.code);
      write('copied','Code copié.');
    } catch {
      $('petCode').focus();$('petCode').select();
      write('copied','Utilise la commande Copier.');
    }
  };

  // A single lightweight layer for the small stars, glints and meteors.
  const sky = $('stars'), skyCtx = sky.getContext('2d');
  let dust = [], lastSky = -Infinity;
  function resizeSky() {
    sky.width = sky.clientWidth;
    sky.height = sky.clientHeight;
    dust = Array.from({length:Math.min(400,Math.floor(sky.width*sky.height/3400))},()=>({
      x:Math.floor(Math.random()*sky.width),y:Math.floor(Math.random()*sky.height*.84),
      size:Math.random()<.75?1:2,phase:Math.random()*6.28,
      color:['#dac9ff','#6f93ff','#fbdfff','#ffffff','#8cb8ff'][Math.floor(Math.random()*5)]
    }));
    paintSky(performance.now());
  }
  function paintSky(t) {
    lastSky = t;
    const c = skyCtx,w = sky.width,h = sky.height;
    c.clearRect(0,0,w,h);
    const dim = mode === 'home'?1:.48;
    for (const s of dust) {
      c.globalAlpha = dim*(.58+.35*Math.sin(s.phase+t*.0016));
      c.fillStyle = s.color;c.fillRect(s.x,s.y,s.size,s.size);
    }
    if (mode === 'home') {
      const glints = [[.164,.115,1.2],[.188,.144,.55],[.371,.038,.65],[.623,.042,1.1],
        [.837,.119,1.2],[.809,.165,.6],[.154,.57,.75],[.864,.47,.85],[.758,.676,.55],[.272,.626,.5]];
      for (const [fx,fy,r] of glints) {
        if(w<=h && (fy>.21 || fy<.06))continue;
        const x=Math.round(w*fx), y=Math.round(h*fy);
        const s=Math.max(1,Math.round(Math.min(w,h)/365*r));
        c.globalAlpha = .65+.3*Math.sin(fx*50+t*.002);
        c.fillStyle = '#ff69ab';c.fillRect(x-3*s,y-s,7*s,3*s);c.fillRect(x-s,y-3*s,3*s,7*s);
        c.fillStyle = '#ffefcf';c.fillRect(x-5*s,y,11*s,s);c.fillRect(x,y-5*s,s,11*s);c.fillRect(x-s,y-s,3*s,3*s);
      }
    }
    if (!prefs.reduced && mode === 'home' && t%8800 < 820) {
      const k=t%8800/820, x = w*(.86-k*.35), y = h*(.24*k-.04);
      c.fillStyle='#cfe7ff';
      for(let i=0;i<14;i++){
        c.globalAlpha = dim*(1-i/14)*Math.sin(k*Math.PI);
        c.fillRect(x+i*3,y-i*1.6,4,i<2?3:1.5);
      }
    }
    c.globalAlpha=1;
  }

  const arena = $('arena'), ctx = arena.getContext('2d');
  let portrait = false, currentScore = 0, lastLives = -1, startLives = 3, startScore = 0;
  let previousTime = 0, accumulated = 0, lastFrame = 0;
  const keys = new Set(), pointers = new Map();
  function clearInput() {
    keys.clear();
    pointers.clear();
    all('#touch .block').forEach(btn=>btn.classList.remove('held'));
  }
  function updateHud(state) {
    write('score',pad(state.score));
    write('wave',pad(wave,2));
    if (lastLives !== state.lives) {
      lastLives = state.lives;
      $('lives').innerHTML = ('<i>' + icon('heart') + '</i>').repeat(lastLives);
      $('lives').setAttribute('aria-label',lastLives + ' vies');
    }
    write('weapon',state.ammo ? state.weapon + ' · ' + state.ammo : 'Pulse');
    write('combo',state.combo > 1 ? '×' + state.combo : '');
    const boss = state.phase === 'boss';
    write('targets',boss?'Boss':state.remaining + (state.remaining===1?' alien':' aliens'));
    $('bossbar').hidden = !boss;
    if (boss) $('bossbar').firstElementChild.style.width = state.bossHP/state.bossMax*100 + '%';
    if (currentScore !== state.score) {
      currentScore = state.score;
      best = Math.max(best,currentScore);
    }
  }
  function saveRecord() {
    write('best',pad(best));
    if (best > recordAtStart) save(scoreKey,best);
  }
  function sizeBattle() {
    const container = $('battle'), cockpit = $('cockpit');
    const overlayKeys = getComputedStyle($('touch')).position === 'absolute';
    const pad = overlayKeys ? Math.min(160,container.clientWidth*.225) : 0;
    const room = container.clientHeight - document.querySelector('.hud').offsetHeight
      - document.querySelector('.strip').offsetHeight - document.querySelector('.keyhint').offsetHeight
      - (overlayKeys ? 0 : $('touch').offsetHeight) - 2;
    const width = Math.max(1,Math.floor(Math.min(container.clientWidth-2*pad,room*arena.width/arena.height)));
    cockpit.style.width = Math.max(310,width)+'px';
    arena.style.width = width+'px';
    arena.style.height = Math.round(width*arena.height/arena.width)+'px';
    cockpit.classList.toggle('compact',width<350);
  }
  function begin(action) {
    if (action === 'next') {
      wave++; startLives = Math.min(3,battle.status().lives+1);
      startScore = currentScore; buildBoard();
    } else if (action !== 'retry') {
      wave = 1; startScore=0;startLives=3;
    }
    recordAtStart = best;currentScore = startScore;
    clearInput(); panel.close();page = ''; mode = 'running';
    document.activeElement?.blur();
    $('home').hidden = true;$('battle').hidden = false;
    document.body.classList.add('playing');
    portrait = innerWidth/innerHeight < 1.03;
    arena.width = portrait?480:900;arena.height = portrait?680:560;
    battle = createBattle({...prefs,wingman:owns(prefs.wing) || null,board,wave,score:startScore,lives:startLives,portrait,sound});
    lastLives = -1;
    sizeBattle(); updateHud(battle.status());
    previousTime = performance.now(); accumulated = 0;
    paintSky(previousTime);sound('start');renderBattle();
  }
  function renderBattle() {
    ctx.clearRect(0,0,arena.width,arena.height);
    battle.draw(ctx);
  }
  function stateLabel() {
    const state = battle.status();
    const foe = state.phase === 'boss' ? 'Boss · ' + state.bossHP + ' PV' :
      state.remaining + (state.remaining === 1 ? ' alien' : ' aliens');
    return levels[prefs.difficulty] + ' · ' + foe + ' · ' + state.weapon;
  }
  function outcome(result) {
    mode = result;clearInput();saveRecord();
    const won = result === 'won', paused = result === 'paused';
    open('outcome',paused?'Pause':won?'Vague terminée':'Partie terminée');
    write('endWave','Vague ' + wave);
    write('endScore',pad(currentScore));
    const reason = paused?(stateLabel()):
      won?'Tu conserves tes points pour la prochaine vague.' :
      battle.status().lives===0?'Il ne te reste plus de vies.':'Les aliens ont franchi la ligne de défense.';
    write('reason',(!paused && currentScore > recordAtStart?'Nouveau record ! ':'') + reason);
    write('advance',paused?'Reprendre':won?'Vague suivante':'Réessayer');
  }
  function pause() { if (mode === 'running') outcome('paused'); }
  function resume() {
    clearInput();panel.close();page = '';mode = 'running';
    document.activeElement?.blur();
    previousTime = performance.now();accumulated = 0;sizeBattle();
  }
  $('advance').onclick = () => {
    if (mode === 'paused') resume();
    else begin(mode === 'won'?'next':'retry');
  };
  $('menu').onclick = () => {
    mode = 'home';page = '';battle = null;clearInput();panel.close();
    $('home').hidden = false; $('battle').hidden = true;
    document.body.classList.remove('playing');
    clearHint();paintSky(performance.now());updateMarks();
  };
  $('play').onclick = () => begin('new');
  $('pause').onclick = pause;
  document.addEventListener('visibilitychange',()=>{if(document.hidden)pause();});
  window.addEventListener('pagehide',pause);
  window.addEventListener('blur',pause);
  window.addEventListener('resize',()=>{
    resizeSky();if (battle) sizeBattle();
  });
  document.addEventListener('keydown',e=>{
    if (e.ctrlKey || e.metaKey || e.altKey || e.target.matches('input,select')) return;
    if (!e.repeat) unlock();
    if (panel.open) {
      if (!e.repeat && mode==='paused' && e.code==='KeyP') {e.preventDefault();resume();}
      return;
    }
    if (mode === 'home') {
      if (!e.repeat && e.code === 'KeyG') {e.preventDefault();$('generate').click();}
      if (!e.repeat && e.code === 'Enter' && e.target === document.body) {e.preventDefault();begin('new');}
      return;
    }
    if (mode !== 'running') return;
    if (['KeyP','Escape'].includes(e.code)) {
      e.preventDefault();if (!e.repeat) pause();return;
    }
    if (['ArrowLeft','ArrowRight','KeyA','KeyD','Space'].includes(e.code)) {
      if (e.code==='Space' && e.target.matches('button:focus-visible')) return;
      e.preventDefault(); keys.add(e.code);
    }
  });
  document.addEventListener('keyup',e=>keys.delete(e.code));
  const target = e => {
    const r = arena.getBoundingClientRect();
    return (e.clientX-r.left)*arena.width/r.width;
  };
  function release(e) {
    const prev = pointers.get(e.pointerId);
    if (!prev) return;
    pointers.delete(e.pointerId);
    if (![...pointers.values()].some(p=>p.id===prev.id)) $(prev.id).classList.remove('held');
  }
  $('autoToggle').onclick = () => {
    prefs.auto = !prefs.auto;save(prefsKey,prefs);syncPrefs();sound('click');
    $('autoToggle').blur();
  };
  for (const id of ['left','right','fire','arena']) {
    const button = $(id);
    button.oncontextmenu = e=>e.preventDefault();
    button.onpointerdown = e => {
      if (mode !== 'running' || e.button !== 0) return;
      e.preventDefault();button.setPointerCapture(e.pointerId);
      pointers.set(e.pointerId,{id,x:target(e)});
      button.classList.add('held');
    };
    button.onpointermove = e => {
      const p = pointers.get(e.pointerId);
      if (p && id==='arena') p.x = target(e);
    };
    button.onlostpointercapture = button.onpointerup = button.onpointercancel = release;
  }
  function input() {
    let left = keys.has('ArrowLeft')||keys.has('KeyA'), right = keys.has('ArrowRight')||keys.has('KeyD');
    let fire = prefs.auto || keys.has('Space'),targetX = null;
    for (const p of pointers.values()) {
      if (p.id === 'left') left=true;
      if (p.id === 'right') right=true;
      if (p.id === 'arena') targetX=p.x;
      if (p.id==='arena' || p.id==='fire') fire=true;
    }
    return {left,right,fire,targetX};
  }
  const dt = 1000/60;
  function loop(now) {
    if (!document.hidden && !panel.open) {
      if (!prefs.reduced && now-lastSky>49) paintSky(now);
      if (mode==='home' && !prefs.reduced && now-lastFrame>85) {
        drawFleet(now);lastFrame=now;
      } else if (mode==='running') {
        accumulated += Math.min(100,Math.max(0,now-previousTime));
        previousTime=now;
        if (accumulated >= dt) {
          const controls = input();
          while (accumulated >= dt) {battle.step(controls);accumulated-=dt;}
          const state = battle.status();
          updateHud(state);renderBattle();
          if (state.result) outcome(state.result);
        }
      }
    }
    requestAnimationFrame(loop);
  }
  resizeSky();syncPrefs();buildBoard();requestAnimationFrame(loop);
})();
