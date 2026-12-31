p5.disableFriendlyErrors = true;

// -----------------------------------------------------------------------------
// Game architecture
// -----------------------------------------------------------------------------
// This file keeps the whole project in one place on purpose:
// - preview mode procedurally generates alien sprites and formations
// - battle mode reuses that same batch inside an arcade shooter
// - pet mode lets the player save individual aliens as compact shareable codes
//
// The result is a long file, but it also makes the game easier to study for
// people who want to understand how the systems connect end-to-end.

const LOGICAL_WIDTH = 1120;
const LOGICAL_HEIGHT = 760;

// Layout, persistence, and code-encoding constants.
const OUTER_MARGIN = 24;
const BOARD_PADDING = 22;
const PET_STORAGE_KEY = "aliens-aliens-pets-v1";
const PET_CODE_LENGTH = 14;
const PET_GRID_SIZE = 8;
const PET_HALF_GRID_WIDTH = 4;
// Base-62 alphabet used for compact pet codenames.
const PET_CODE_ALPHABET = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz";
const PALETTE_PERMUTATIONS = [
  [0, 1, 2],
  [0, 2, 1],
  [1, 0, 2],
  [1, 2, 0],
  [2, 0, 1],
  [2, 1, 0],
];

const ARENA_LEFT = 42;
const ARENA_RIGHT = LOGICAL_WIDTH - 42;
const ARENA_TOP = 92;
const ARENA_BOTTOM = LOGICAL_HEIGHT - 38;
const DEFENSE_LINE_Y = LOGICAL_HEIGHT - 166;
const PREVIEW_STAGE_X = 44;
const PREVIEW_STAGE_Y = 28;
const PREVIEW_STAGE_WIDTH = 980;
const PREVIEW_STAGE_HEIGHT = 286;

const PLAYER_SPEED = 7;
const PLAYER_BULLET_SPEED = 15;
const ALIEN_BULLET_SPEED = 6;
const PLAYER_FIRE_COOLDOWN = 15;
const MAX_PLAYER_BULLETS = 2;

// Procedural generation presets for wave layouts and sprite sizes.
const LAYOUTS = [
  { cols: 4, rows: 4 },
  { cols: 6, rows: 3 },
  { cols: 5, rows: 4 },
  { cols: 6, rows: 4 },
  { cols: 5, rows: 5 },
  { cols: 7, rows: 4 },
  { cols: 6, rows: 5 },
  { cols: 8, rows: 4 },
  { cols: 7, rows: 5 },
  { cols: 8, rows: 5 },
];

const SPRITE_TYPES = [
  { cols: 6, rows: 6 },
  { cols: 7, rows: 7 },
  { cols: 8, rows: 8 },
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

const SHIELD_MASK = [
  "0011111100",
  "0111111110",
  "1111111111",
  "1110010011",
  "11000000011",
].map((row) => row.slice(0, 10));

const MYSTERY_SHIP_MASK = [
  "..xxxx..",
  ".xxxxxx.",
  "xxxxxxxx",
  "xx.xx.xx",
  "..x..x..",
];

const DIFFICULTY_PRESETS = {
  chill: {
    swarmSpeed: 0.86,
    fireRate: 0.86,
    bossSpeed: 0.88,
    bossHp: 0.9,
    label: "Chill",
  },
  normal: {
    swarmSpeed: 1,
    fireRate: 1,
    bossSpeed: 1,
    bossHp: 1,
    label: "Arcade",
  },
  onslaught: {
    swarmSpeed: 1.18,
    fireRate: 1.18,
    bossSpeed: 1.14,
    bossHp: 1.18,
    label: "Onslaught",
  },
};

// UFO rewards are data-driven so behavior, colors, and labels stay in sync.
const WEAPON_TYPES = {
  default: {
    label: "Pulse",
    color: "#f4f0d7",
    family: "default",
    shots: 0,
    timer: 0,
    palette: ["#f4f0d7", "#ffffff", "#fff8cc"],
  },
  phaserBolt: {
    label: "Phaser Bolt",
    color: "#ff5f66",
    family: "beam",
    shots: 14,
    timer: 760,
    palette: ["#ff3048", "#ff8e3c", "#fff176"],
  },
  ionLance: {
    label: "Ion Lance",
    color: "#6ff4ff",
    family: "beam",
    shots: 16,
    timer: 860,
    palette: ["#39f0ff", "#4a74ff", "#ffffff"],
  },
  plasmaShard: {
    label: "Plasma Shard",
    color: "#ff9d42",
    family: "missile",
    shots: 10,
    timer: 900,
    palette: ["#ff8a3d", "#ff4f8b", "#ffe666"],
  },
  neonPulse: {
    label: "Neon Pulse",
    color: "#ff58f7",
    family: "spread",
    shots: 18,
    timer: 820,
    palette: ["#ff33d1", "#35f0ff", "#fff066"],
  },
  quantumSpike: {
    label: "Quantum Spike",
    color: "#a78dff",
    family: "pierce",
    shots: 11,
    timer: 900,
    palette: ["#7d6bff", "#ff64f7", "#dff7ff"],
  },
  arcBeam: {
    label: "Arc Beam",
    color: "#2df6c7",
    family: "beam",
    shots: 15,
    timer: 820,
    palette: ["#00ffd9", "#00a6ff", "#f8ff8a"],
  },
  voltBurst: {
    label: "Volt Burst",
    color: "#dfff4a",
    family: "spray",
    shots: 9,
    timer: 700,
    palette: ["#d9ff00", "#56d6ff", "#fffbe0"],
  },
  hypercoilShot: {
    label: "Hypercoil Shot",
    color: "#ffbe6b",
    family: "heavy",
    shots: 8,
    timer: 760,
    palette: ["#ff9c2b", "#ff5c47", "#fff4a0"],
  },
  fireburstOrb: {
    label: "Fireburst Orb",
    color: "#ff7a2a",
    family: "bomb",
    shots: 8,
    timer: 760,
    palette: ["#ff5c1c", "#ffcc33", "#fff0a0"],
  },
  infernoLance: {
    label: "Inferno Lance",
    color: "#ff5533",
    family: "beam",
    shots: 13,
    timer: 760,
    palette: ["#ff2f2f", "#ff9f1c", "#fff3a1"],
  },
  frostSpike: {
    label: "Frost Spike",
    color: "#9beaff",
    family: "pierce",
    shots: 12,
    timer: 900,
    palette: ["#c7f7ff", "#7fd8ff", "#eefcff"],
  },
  cryoShard: {
    label: "Cryo Shard",
    color: "#d6fbff",
    family: "missile",
    shots: 10,
    timer: 920,
    palette: ["#dffcff", "#7dd6ff", "#9d7cff"],
  },
  forcePulse: {
    label: "Force Pulse",
    color: "#8be2ff",
    family: "spray",
    shots: 10,
    timer: 720,
    palette: ["#8be2ff", "#d7fbff", "#6c90ff"],
  },
  vortexBolt: {
    label: "Vortex Bolt",
    color: "#7d7bff",
    family: "spread",
    shots: 16,
    timer: 820,
    palette: ["#6052ff", "#29e4ff", "#f7fcff"],
  },
  voidOrb: {
    label: "Void Orb",
    color: "#8658ff",
    family: "bomb",
    shots: 7,
    timer: 820,
    palette: ["#4d1a8f", "#8c57ff", "#ff5ede"],
  },
  shadowLance: {
    label: "Shadow Lance",
    color: "#8575ff",
    family: "beam",
    shots: 15,
    timer: 860,
    palette: ["#2d214f", "#7c62ff", "#d5b7ff"],
  },
  soulShard: {
    label: "Soul Shard",
    color: "#9affc9",
    family: "pierce",
    shots: 12,
    timer: 880,
    palette: ["#60f0c0", "#ac74ff", "#f8f1ff"],
  },
  venomGlobule: {
    label: "Venom Globule",
    color: "#91ff43",
    family: "bomb",
    shots: 8,
    timer: 760,
    palette: ["#7dff3b", "#20c95b", "#efff8c"],
  },
  toxinBurst: {
    label: "Toxin Burst",
    color: "#7df95f",
    family: "spray",
    shots: 10,
    timer: 740,
    palette: ["#62ff54", "#e3ff51", "#2fd89d"],
  },
  railSpike: {
    label: "Rail Spike",
    color: "#cfd8e6",
    family: "heavy",
    shots: 8,
    timer: 800,
    palette: ["#d8dee9", "#79a9ff", "#ffffff"],
  },
  magshotRound: {
    label: "Magshot Round",
    color: "#ffaf76",
    family: "missile",
    shots: 10,
    timer: 860,
    palette: ["#ff9458", "#cfd6df", "#fff0b8"],
  },
  gravSlug: {
    label: "Grav Slug",
    color: "#69b8ff",
    family: "heavy",
    shots: 9,
    timer: 820,
    palette: ["#4c7dff", "#6ef2ff", "#ecf5ff"],
  },
};

const UFO_REWARD_POOL = Object.keys(WEAPON_TYPES).filter((type) => type !== "default");

// Mutable runtime state shared by the preview, battle, and pet systems.
const GAME_SETTINGS = {
  minAliens: 24,
  difficulty: "normal",
  bossMode: true,
  animated: true,
  showErrors: true,
  maxBossMinions: 8,
};

let canvas;
let currentBoard;
let battleState = null;
let gameState = "preview";
let stageColumn;

let regenButton;
let fightButton;
let modePill;
let statusText;
let minAliensInput;
let minAliensValue;
let difficultySelect;
let bossModeToggle;
let animatedToggle;
let showErrorsToggle;
let gameOverlay;
let overlayTitle;
let overlayBody;
let overlayHint;
let previewBoard;
let debugError;
let battleToolbar;
let returnButton;
let runtimeErrorMessage = "";
let previewRenderTick = -1;
let petShelf;
let petList;
let petShelfTitle;
let petCodeInput;
let petCodeButton;
let savedPets = [];

let previewMessage = "Preview the next invasion, then launch the attack.";
let universe;

// -----------------------------------------------------------------------------
// Bootstrapping and main loop
// -----------------------------------------------------------------------------
function setup() {
  const parent = document.getElementById("canvasWrap");
  stageColumn = document.querySelector(".stage-column");
  const overlayMarkup = `
    <div id="previewBoard" class="preview-board" hidden></div>
    <div id="debugError" class="debug-error" hidden></div>
    <div id="gameOverlay" class="game-overlay" hidden>
      <div class="game-overlay__panel">
        <h2 id="overlayTitle">Wave Lost</h2>
        <p id="overlayBody">Retry this invasion or generate a new alien batch.</p>
        <p id="overlayHint">Press Enter to retry quickly.</p>
      </div>
    </div>
  `;

  parent.innerHTML = overlayMarkup;

  canvas = createCanvas(LOGICAL_WIDTH, LOGICAL_HEIGHT);
  canvas.parent(parent);

  pixelDensity(1);
  noSmooth();
  rectMode(CORNER);
  textFont("Trebuchet MS");
  angleMode(RADIANS);

  regenButton = document.getElementById("regenButton");
  fightButton = document.getElementById("fightButton");
  modePill = document.getElementById("modePill");
  statusText = document.getElementById("statusText");
  minAliensInput = document.getElementById("minAliensInput");
  minAliensValue = document.getElementById("minAliensValue");
  difficultySelect = document.getElementById("difficultySelect");
  bossModeToggle = document.getElementById("bossModeToggle");
  animatedToggle = document.getElementById("animatedToggle");
  showErrorsToggle = document.getElementById("showErrorsToggle");
  previewBoard = document.getElementById("previewBoard");
  debugError = document.getElementById("debugError");
  battleToolbar = document.getElementById("battleToolbar");
  returnButton = document.getElementById("returnButton");
  petShelf = document.getElementById("petShelf");
  petList = document.getElementById("petList");
  petShelfTitle = document.getElementById("petShelfTitle");
  petCodeInput = document.getElementById("petCodeInput");
  petCodeButton = document.getElementById("petCodeButton");
  gameOverlay = document.getElementById("gameOverlay");
  overlayTitle = document.getElementById("overlayTitle");
  overlayBody = document.getElementById("overlayBody");
  overlayHint = document.getElementById("overlayHint");
  canvas.elt.style.position = "absolute";
  canvas.elt.style.left = "0";
  canvas.elt.style.top = "0";
  canvas.elt.style.zIndex = "1";
  gameOverlay.style.zIndex = "5";
  parent.appendChild(gameOverlay);
  document.querySelectorAll("canvas").forEach((node) => {
    if (node !== canvas.elt) {
      node.remove();
    }
  });

  regenButton.addEventListener("click", handleRegenerateClick);
  fightButton.addEventListener("click", handleFightClick);
  minAliensInput.addEventListener("input", handleSettingsChange);
  difficultySelect.addEventListener("change", handleSettingsChange);
  bossModeToggle.addEventListener("change", handleSettingsChange);
  animatedToggle.addEventListener("change", handleSettingsChange);
  showErrorsToggle.addEventListener("change", handleSettingsChange);
  petCodeButton.addEventListener("click", handlePetCodeAdoption);
  returnButton.addEventListener("click", returnToPreviewFromBattle);
  petCodeInput.addEventListener("keydown", (event) => {
    if (event.key === "Enter") {
      handlePetCodeAdoption();
    }
  });

  universe = buildUniverse();
  savedPets = loadSavedPets();
  syncSettingsUI();
  renderPetShelf();
  regenerateBoard("A fresh alien wave is waiting in the preview bay.");
  requestAnimationFrame(layoutStage);
}

function draw() {
  try {
    // The canvas is fully redrawn every frame. Preview sprites themselves are
    // DOM nodes, but the space backdrop and battle action are pure canvas.
    background("#040611");

    if (GAME_SETTINGS.animated) {
      updateUniverse();
    }

    if (gameState === "battle") {
      updateBattle();
    } else if (gameState === "lost" || gameState === "victory") {
      updateParticles();
    }

    setupLights();
    drawUniverse();
    drawScenePanels();

    if (gameState === "preview") {
      if (currentBoard && GAME_SETTINGS.animated) {
        const tick = floor(frameCount / 20);
        if (tick !== previewRenderTick) {
          previewRenderTick = tick;
          renderPreviewBoardDOM();
        }
      }
    } else {
      drawBattleScene();
    }

    drawOverlay();
    runtimeErrorMessage = "";
    if (debugError) {
      debugError.hidden = true;
      debugError.textContent = "";
    }
  } catch (error) {
    runtimeErrorMessage = `${error.name}: ${error.message}${error.stack ? `\n\n${error.stack}` : ""}`;
    console.error(error);
    if (debugError && GAME_SETTINGS.showErrors) {
      debugError.hidden = false;
      debugError.textContent = `Runtime error:\n${runtimeErrorMessage}`;
    } else if (debugError) {
      debugError.hidden = true;
      debugError.textContent = "";
    }
  }
}

function windowResized() {
  layoutStage();
}

function setBattleFullscreen(active) {
  document.body.classList.toggle("battle-fullscreen", active);
  if (battleToolbar) {
    battleToolbar.hidden = !active;
  }
}

function layoutStage() {
  const parent = document.getElementById("canvasWrap");
  if (!canvas || !parent || !stageColumn) {
    return;
  }

  const isBattleFullscreen = document.body.classList.contains("battle-fullscreen");
  const isDesktop = window.innerWidth > 900;
  const margin = 12;
  const gap = 12;
  const panelWidth = 300;
  const availableWidth = isBattleFullscreen
    ? max(320, window.innerWidth - margin * 2)
    : isDesktop
    ? max(320, window.innerWidth - panelWidth - gap - margin * 2)
    : max(320, stageColumn.clientWidth || window.innerWidth - 28);
  const availableHeight = isBattleFullscreen
    ? max(260, window.innerHeight - margin * 2)
    : isDesktop
    ? max(260, window.innerHeight - margin * 2)
    : max(260, window.innerHeight - 28);
  let cssWidth;
  let cssHeight;

  // One logical coordinate system keeps gameplay math simple. We only scale
  // the final canvas element for responsive layout.
  const scale = isBattleFullscreen
    ? min(availableWidth / LOGICAL_WIDTH, availableHeight / LOGICAL_HEIGHT)
    : min(availableWidth / LOGICAL_WIDTH, availableHeight / LOGICAL_HEIGHT, 1);
  cssWidth = floor(LOGICAL_WIDTH * scale);
  cssHeight = floor(LOGICAL_HEIGHT * scale);

  parent.style.width = `${cssWidth}px`;
  parent.style.height = `${cssHeight}px`;
  canvas.elt.style.width = `${cssWidth}px`;
  canvas.elt.style.height = `${cssHeight}px`;

  if (!petShelf) {
    return;
  }

  if (isDesktop) {
    petShelf.style.width = `${cssWidth}px`;
    stageColumn.style.width = `${cssWidth}px`;
    petShelf.style.marginLeft = "";
    petShelf.style.marginTop = "";
    petShelf.style.marginBottom = "";
    stageColumn.style.minHeight = "";
  } else {
    petShelf.style.width = "";
    stageColumn.style.width = "";
    stageColumn.style.minHeight = "";
  }
}

// -----------------------------------------------------------------------------
// Preview board rendering and pet adoption
// -----------------------------------------------------------------------------
function renderPreviewBoardDOM() {
  if (!previewBoard || !currentBoard) {
    return;
  }

  const metrics = getPreviewMetrics(currentBoard);
  const grid = document.createElement("div");
  grid.className = "preview-board__grid";
  grid.style.width = `${metrics.boardWidth}px`;
  grid.style.height = `${metrics.boardHeight}px`;
  const scaleLimitX = (previewBoard.clientWidth - 120) / metrics.boardWidth;
  const scaleLimitY = (previewBoard.clientHeight - 190) / metrics.boardHeight;
  const previewScale = constrain(min(scaleLimitX, scaleLimitY, 1.24), 1, 1.24);
  grid.style.transform = `scale(${previewScale})`;
  grid.style.transformOrigin = "top center";
  grid.style.marginBottom = `${max(0, (previewScale - 1) * metrics.boardHeight)}px`;

  const frame = document.createElement("div");
  frame.className = "preview-board__frame";
  grid.appendChild(frame);

  // DOM rendering makes each preview alien easy to click and adopt as a pet.
  for (const alien of currentBoard.aliens) {
    const sprite = alien.sprite;
    const frameIndex = GAME_SETTINGS.animated
      ? floor(frameCount / 20 + sprite.phase * 10) % sprite.frames.length
      : 0;
    const frameData = sprite.frames[frameIndex];
    const alienNode = document.createElement("button");
    alienNode.type = "button";
    alienNode.className = "preview-alien";
    const startX =
      BOARD_PADDING +
      alien.col * (currentBoard.spriteType.cols * currentBoard.pixelSize + currentBoard.gap);
    const startY =
      BOARD_PADDING +
      alien.row * (currentBoard.spriteType.rows * currentBoard.pixelSize + currentBoard.gap);
    alienNode.style.left = `${startX}px`;
    alienNode.style.top = `${startY}px`;
    alienNode.style.width = `${currentBoard.spriteType.cols * currentBoard.pixelSize}px`;
    alienNode.style.height = `${currentBoard.spriteType.rows * currentBoard.pixelSize}px`;
    alienNode.title = "Save this alien as a pet";
    alienNode.addEventListener("click", () => {
      adoptAlienPet(alien);
    });

    for (let row = 0; row < frameData.length; row += 1) {
      for (let col = 0; col < frameData[row].length; col += 1) {
        const shade = frameData[row][col];
        if (!shade) {
          continue;
        }

        const pixel = document.createElement("div");
        pixel.className = "preview-pixel";
        pixel.style.left = `${col * currentBoard.pixelSize}px`;
        pixel.style.top = `${row * currentBoard.pixelSize}px`;
        pixel.style.width = `${currentBoard.pixelSize}px`;
        pixel.style.height = `${currentBoard.pixelSize}px`;
        pixel.style.background = shade === "#0a0a0f" ? "#04070c" : boostHex(shade, 1.2, 1.05);
        pixel.style.boxShadow = shade === "#0a0a0f"
          ? "inset 0 0 0 1px rgba(0,0,0,0.32)"
          : `inset 0 0 0 1px ${boostHex(shade, 0.68, 0.84)}`;
        alienNode.appendChild(pixel);
      }
    }

    grid.appendChild(alienNode);
  }

  const meta = document.createElement("div");
  meta.className = "preview-board__meta";
  meta.textContent = `${currentBoard.layout.cols}x${currentBoard.layout.rows} formation | ${currentBoard.spriteType.cols}x${currentBoard.spriteType.rows} sprite`;

  const count = document.createElement("div");
  count.className = "preview-board__count";
  count.textContent = `${currentBoard.alienCount} invaders | ${GAME_SETTINGS.bossMode ? "boss phase ready" : "boss phase off"}`;

  previewBoard.replaceChildren(grid, meta, count);
}

function adoptAlienPet(alien) {
  const pet = {
    id: createPetId(),
    name: generatePetName(),
    cols: alien.sprite.cols,
    rows: alien.sprite.rows,
    frames: alien.sprite.frames.map((frame) => frame.map((row) => [...row])),
    palette: [...alien.sprite.palette],
    createdAt: Date.now(),
  };
  pet.code = encodePetCodeFromPet(pet);

  savedPets.unshift(pet);
  savePets();
  renderPetShelf();

  if (gameState === "preview") {
    statusText.textContent = `${pet.name} joined your Alien Pets. ${currentBoard.alienCount} invaders loaded. ${GAME_SETTINGS.bossMode ? "Boss mode armed." : "Boss mode off."} ${GAME_SETTINGS.animated ? "Sprite animation on." : "Sprite animation off."}`;
  }
}

function handlePetCodeAdoption() {
  const input = petCodeInput ? petCodeInput.value : "";
  const pet = createPetFromCodeInput(input);
  savedPets.unshift(pet);
  savePets();
  renderPetShelf();

  if (petCodeInput) {
    petCodeInput.value = pet.code;
  }

  if (statusText) {
    statusText.textContent = `${pet.name} arrived from code ${pet.code}.`;
  }
}

function renderPetShelf() {
  if (!petList || !petShelfTitle) {
    return;
  }

  petShelfTitle.textContent = savedPets.length === 0 ? "No pets yet" : `${savedPets.length} alien pet${savedPets.length === 1 ? "" : "s"}`;

  if (savedPets.length === 0) {
    const empty = document.createElement("div");
    empty.className = "pet-empty";
    empty.textContent = "Click an alien in preview mode to save it here.";
    petList.replaceChildren(empty);
    layoutStage();
    return;
  }

  const cards = savedPets.map((pet) => buildPetCard(pet));
  petList.replaceChildren(...cards);
  layoutStage();
}

function buildPetCard(pet) {
  const card = document.createElement("article");
  card.className = "pet-card";

  const top = document.createElement("div");
  top.className = "pet-card__top";

  const nameInput = document.createElement("input");
  nameInput.className = "pet-card__name";
  nameInput.type = "text";
  nameInput.maxLength = 32;
  nameInput.value = pet.name;
  nameInput.addEventListener("input", () => {
    pet.name = nameInput.value;
    savePets();
  });

  const forgetButton = document.createElement("button");
  forgetButton.type = "button";
  forgetButton.className = "secondary pet-card__forget";
  forgetButton.textContent = "Forget";
  forgetButton.addEventListener("click", () => {
    savedPets = savedPets.filter((entry) => entry.id !== pet.id);
    savePets();
    renderPetShelf();
  });

  top.append(nameInput, forgetButton);

  const spriteShell = document.createElement("div");
  spriteShell.className = "pet-card__sprite-shell";
  const spriteNode = buildPetSpriteNode(pet);
  spriteShell.appendChild(spriteNode);

  const meta = document.createElement("div");
  meta.className = "pet-card__meta";
  meta.textContent = `${pet.cols}x${pet.rows} sprite`;

  const code = document.createElement("div");
  code.className = "pet-card__code";
  code.textContent = pet.code;
  code.title = "Pet codename";

  card.append(top, spriteShell, meta, code);
  return card;
}

function buildPetSpriteNode(pet) {
  const wrap = document.createElement("div");
  wrap.className = "pet-card__sprite";
  const pixelSize = constrain(floor(48 / max(pet.cols, pet.rows)), 4, 7);
  const frame = pet.frames[0];
  wrap.style.width = `${pet.cols * pixelSize}px`;
  wrap.style.height = `${pet.rows * pixelSize}px`;

  for (let row = 0; row < frame.length; row += 1) {
    for (let col = 0; col < frame[row].length; col += 1) {
      const shade = frame[row][col];
      if (!shade) {
        continue;
      }

      const pixel = document.createElement("div");
      pixel.className = "preview-pixel";
      pixel.style.left = `${col * pixelSize}px`;
      pixel.style.top = `${row * pixelSize}px`;
      pixel.style.width = `${pixelSize}px`;
      pixel.style.height = `${pixelSize}px`;
      pixel.style.background = shade === "#0a0a0f" ? "#04070c" : boostHex(shade, 1.12, 1.02);
      pixel.style.boxShadow = shade === "#0a0a0f"
        ? "inset 0 0 0 1px rgba(0,0,0,0.28)"
        : `inset 0 0 0 1px ${boostHex(shade, 0.66, 0.8)}`;
      wrap.appendChild(pixel);
    }
  }

  return wrap;
}

// -----------------------------------------------------------------------------
// Pet persistence and compact code system
// -----------------------------------------------------------------------------
function savePets() {
  try {
    window.localStorage.setItem(PET_STORAGE_KEY, JSON.stringify(savedPets));
  } catch (error) {
    console.warn("Could not save alien pets.", error);
  }
}

function loadSavedPets() {
  try {
    const raw = window.localStorage.getItem(PET_STORAGE_KEY);
    if (!raw) {
      return [];
    }

    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      return [];
    }

    return parsed
      .filter((pet) => pet && Array.isArray(pet.frames) && typeof pet.name === "string")
      .map((pet) => ({
        id: typeof pet.id === "string" ? pet.id : createPetId(),
        name: pet.name,
        cols: pet.cols,
        rows: pet.rows,
        frames: pet.frames.map((frame) => frame.map((row) => [...row])),
        palette: Array.isArray(pet.palette) ? [...pet.palette] : [],
        code: typeof pet.code === "string" ? normalizePetCode(pet.code) : "",
        createdAt: pet.createdAt || Date.now(),
      }))
      .map((pet) => {
        if (!pet.code || pet.code.length !== PET_CODE_LENGTH) {
          pet.code = encodePetCodeFromPet(pet);
        }
        return pet;
      });
  } catch (error) {
    console.warn("Could not load alien pets.", error);
    return [];
  }
}

function createPetId() {
  if (window.crypto && typeof window.crypto.randomUUID === "function") {
    return window.crypto.randomUUID();
  }
  return `pet-${Date.now()}-${floor(random(1000, 9999))}`;
}

function generatePetName() {
  const first = random(["Nova", "Glimmer", "Orbit", "Zippy", "Bloop", "Pixel", "Quasar", "Nibble", "Comet", "Spark"]);
  const second = random(["Wobble", "Munch", "Blink", "Cricket", "Pogo", "Fizzle", "Noodle", "Radar", "Bouncer", "Mite"]);
  return `${first} ${second}`;
}

function normalizePetCode(input) {
  return String(input || "")
    .replace(/[^0-9A-Za-z]/g, "")
    .slice(0, PET_CODE_LENGTH);
}

function encodePetCodeFromPet(pet) {
  // Pets are mirror-symmetrical sprites. To keep codes short, we only encode
  // the left half of the first frame plus enough header bits to restore the
  // sprite size and palette selection.
  const sizeIndex = max(0, SPRITE_TYPES.findIndex((type) => type.cols === pet.cols && type.rows === pet.rows));
  const paletteDescriptor = findPaletteDescriptor(pet.palette);
  let gridValue = 0n;
  const frame = pet.frames[0];

  for (let row = 0; row < PET_GRID_SIZE; row += 1) {
    const halfCols = ceil(pet.cols / 2);
    for (let col = 0; col < PET_HALF_GRID_WIDTH; col += 1) {
      const shade = row < pet.rows && col < halfCols ? frame[row][col] : null;
      gridValue = gridValue * 5n + BigInt(getPetCellDigit(shade, pet.palette));
    }
  }

  let header = BigInt(sizeIndex);
  header = header * BigInt(PALETTE_SETS.length) + BigInt(paletteDescriptor.setIndex);
  header = header * BigInt(PALETTE_PERMUTATIONS.length) + BigInt(paletteDescriptor.permutationIndex);

  const combined = header * 5n ** 32n + gridValue;
  return bigIntToFixedAlphabetCode(combined, PET_CODE_LENGTH);
}

function createPetFromCodeInput(input) {
  // This feature is designed to be forgiving: any string can produce a pet.
  // Exact-length valid codes decode directly; everything else is hashed into a
  // deterministic fallback code so the UI never dead-ends.
  const normalized = normalizePetCode(input);
  const code = normalized.length === PET_CODE_LENGTH
    ? normalized
    : bigIntToFixedAlphabetCode(hashStringToBigInt(String(input || random(100000, 999999))), PET_CODE_LENGTH);
  return decodePetCode(code);
}

function decodePetCode(code) {
  const normalized = normalizePetCode(code);
  const value = alphabetCodeToBigInt(normalized.padStart(PET_CODE_LENGTH, "0"));
  const gridBase = 5n ** 32n;
  let header = value / gridBase;
  let gridValue = value % gridBase;

  const permutationIndex = Number(header % BigInt(PALETTE_PERMUTATIONS.length));
  header /= BigInt(PALETTE_PERMUTATIONS.length);
  const setIndex = Number(header % BigInt(PALETTE_SETS.length));
  header /= BigInt(PALETTE_SETS.length);
  const sizeIndex = Number(header % BigInt(SPRITE_TYPES.length));

  const spriteType = SPRITE_TYPES[sizeIndex] || SPRITE_TYPES[0];
  const palette = applyPalettePermutation(PALETTE_SETS[setIndex] || PALETTE_SETS[0], permutationIndex);
  const frame = Array.from({ length: spriteType.rows }, () => Array(spriteType.cols).fill(null));
  const digits = Array(32).fill(0);

  for (let index = 31; index >= 0; index -= 1) {
    digits[index] = Number(gridValue % 5n);
    gridValue /= 5n;
  }

  let cellIndex = 0;
  for (let row = 0; row < PET_GRID_SIZE; row += 1) {
    const halfCols = ceil(spriteType.cols / 2);
    for (let col = 0; col < PET_HALF_GRID_WIDTH; col += 1) {
      const digit = digits[cellIndex];
      cellIndex += 1;
      if (row < spriteType.rows && col < halfCols) {
        setMirrorCell(frame, col, row, decodePetCellDigit(digit, palette));
      }
    }
  }

  const pet = {
    id: createPetId(),
    name: generatePetName(),
    cols: spriteType.cols,
    rows: spriteType.rows,
    frames: [frame, buildAlienVariant(frame, palette)],
    palette: [...palette],
    code: normalized.padStart(PET_CODE_LENGTH, "0"),
    createdAt: Date.now(),
  };

  return pet;
}

function getPetCellDigit(shade, palette) {
  if (!shade) {
    return 0;
  }
  if (shade === "#0a0a0f") {
    return 4;
  }

  const index = palette.findIndex((colorValue) => colorValue === shade);
  return index >= 0 ? index + 1 : 0;
}

function decodePetCellDigit(digit, palette) {
  if (digit === 0) {
    return null;
  }
  if (digit === 4) {
    return "#0a0a0f";
  }
  return palette[digit - 1] || null;
}

function findPaletteDescriptor(palette) {
  for (let setIndex = 0; setIndex < PALETTE_SETS.length; setIndex += 1) {
    const set = PALETTE_SETS[setIndex];
    for (let permutationIndex = 0; permutationIndex < PALETTE_PERMUTATIONS.length; permutationIndex += 1) {
      const permuted = applyPalettePermutation(set, permutationIndex);
      if (permuted.every((shade, index) => shade === palette[index])) {
        return { setIndex, permutationIndex };
      }
    }
  }

  return { setIndex: 0, permutationIndex: 0 };
}

function applyPalettePermutation(set, permutationIndex) {
  const permutation = PALETTE_PERMUTATIONS[permutationIndex] || PALETTE_PERMUTATIONS[0];
  return permutation.map((index) => set[index]);
}

function bigIntToFixedAlphabetCode(value, length) {
  let remaining = value;
  let output = "";
  const base = BigInt(PET_CODE_ALPHABET.length);

  while (remaining > 0n) {
    const digit = Number(remaining % base);
    output = PET_CODE_ALPHABET[digit] + output;
    remaining /= base;
  }

  return output.padStart(length, "0").slice(-length);
}

function alphabetCodeToBigInt(value) {
  let result = 0n;
  const base = BigInt(PET_CODE_ALPHABET.length);
  for (const char of value) {
    const digit = PET_CODE_ALPHABET.indexOf(char);
    result = result * base + BigInt(max(0, digit));
  }
  return result;
}

function hashStringToBigInt(value) {
  let hash = 1469598103934665603n;
  const modulus = BigInt(PET_CODE_ALPHABET.length) ** BigInt(PET_CODE_LENGTH);
  for (const char of String(value)) {
    hash ^= BigInt(char.charCodeAt(0));
    hash *= 1099511628211n;
    hash %= modulus;
  }
  return hash;
}

// -----------------------------------------------------------------------------
// Input handling and UI state
// -----------------------------------------------------------------------------
function keyPressed() {
  if (gameState === "lost" && keyCode === ENTER) {
    beginBattle();
    return false;
  }

  if (gameState === "victory" && keyCode === ENTER) {
    regenerateBoard("Mission accomplished. A fresh alien wave is waiting.");
    return false;
  }

  return true;
}

function getPreviewStatusText() {
  if (!currentBoard) {
    return previewMessage;
  }

  return `${previewMessage} ${currentBoard.alienCount} invaders loaded. ${GAME_SETTINGS.bossMode ? "Boss mode armed." : "Boss mode off."} ${GAME_SETTINGS.animated ? "Sprite animation on." : "Sprite animation off."}`;
}

function getBattleStatusText() {
  const phaseHint =
    battleState && battleState.phase === "boss"
      ? "Boss phase active: break the core and control the spawnlings."
      : "Break the wave, defend your shields, and stop the mystery ship.";

  return `Arrow keys or A/D move. Space shoots. ${phaseHint} ${GAME_SETTINGS.animated ? "Animated sprites enabled." : "Animated sprites disabled."}`;
}

function returnToPreviewFromBattle() {
  if (gameState !== "battle" || !currentBoard) {
    return;
  }

  battleState = null;
  gameState = "preview";
  previewRenderTick = -1;
  previewMessage = "Fight stopped. The current invasion is waiting in the preview bay.";
  updateInterface();
}

function handleRegenerateClick() {
  regenerateBoard(
    gameState === "battle"
      ? "You bailed out and rolled a new invasion."
      : "A new alien wave has been rolled."
  );
}

function handleFightClick() {
  if (gameState === "preview" || gameState === "lost") {
    beginBattle();
  } else if (gameState === "victory") {
    regenerateBoard("Mission accomplished. A fresh alien wave is waiting.");
  }
}

function handleSettingsChange() {
  GAME_SETTINGS.minAliens = Number(minAliensInput.value);
  GAME_SETTINGS.difficulty = difficultySelect.value;
  GAME_SETTINGS.bossMode = bossModeToggle.checked;
  GAME_SETTINGS.animated = animatedToggle.checked;
  GAME_SETTINGS.showErrors = showErrorsToggle.checked;
  syncSettingsUI();

  if (gameState !== "battle") {
    regenerateBoard("Settings updated. A tuned invasion is ready.");
  }
}

function syncSettingsUI() {
  minAliensInput.value = String(GAME_SETTINGS.minAliens);
  minAliensValue.textContent = String(GAME_SETTINGS.minAliens);
  difficultySelect.value = GAME_SETTINGS.difficulty;
  bossModeToggle.checked = GAME_SETTINGS.bossMode;
  animatedToggle.checked = GAME_SETTINGS.animated;
  showErrorsToggle.checked = GAME_SETTINGS.showErrors;
  if (debugError && !GAME_SETTINGS.showErrors) {
    debugError.hidden = true;
    debugError.textContent = "";
  }
}

function getDifficultyPreset() {
  return DIFFICULTY_PRESETS[GAME_SETTINGS.difficulty] || DIFFICULTY_PRESETS.normal;
}

function getEligibleLayouts() {
  const eligible = LAYOUTS.filter((layout) => layout.cols * layout.rows >= GAME_SETTINGS.minAliens);
  const compact = eligible.filter(
    (layout) => layout.cols * layout.rows <= GAME_SETTINGS.minAliens + 12
  );

  if (compact.length > 0) {
    return compact;
  }

  if (eligible.length > 0) {
    return eligible;
  }

  return [LAYOUTS[LAYOUTS.length - 1]];
}

function regenerateBoard(message) {
  // Preview mode and battle mode share the same underlying board definition, so
  // what the player sees in preview is exactly what they fight next.
  const layout = random(getEligibleLayouts());
  const spriteType = random(SPRITE_TYPES);
  const palette = shuffle([...random(PALETTE_SETS)]);
  const gapRatio = random(1.08, 1.6);
  const pixelSize = choosePreviewPixelSize(layout, spriteType, gapRatio);
  const gap = max(8, floor(pixelSize * gapRatio));

  currentBoard = {
    layout,
    spriteType,
    palette,
    pixelSize,
    gap,
    aliens: [],
    accent: palette[0],
    alienCount: layout.cols * layout.rows,
  };

  for (let row = 0; row < layout.rows; row += 1) {
    for (let col = 0; col < layout.cols; col += 1) {
      const alienPalette = shuffle([...random(PALETTE_SETS)]);
      currentBoard.aliens.push({
        row,
        col,
        sprite: createAlienSprite(spriteType.cols, spriteType.rows, alienPalette),
      });
    }
  }

  battleState = null;
  gameState = "preview";
  previewRenderTick = -1;
  previewMessage = message;
  updateInterface();
}

function beginBattle() {
  // Translate the abstract board description into battle entities with live
  // positions, hitboxes, timers, bullets, and score state.
  const metrics = getBattleMetrics(currentBoard);
  const difficulty = getDifficultyPreset();
  const player = {
    x: LOGICAL_WIDTH / 2 - 25,
    y: ARENA_BOTTOM - 40,
    width: 50,
    height: 26,
    lives: 3,
    cooldown: 0,
    invulnerable: 0,
    weaponType: "default",
    weaponShots: 0,
    weaponTimer: 0,
  };

  battleState = {
    aliens: currentBoard.aliens.map((alien, index) => ({
      row: alien.row,
      col: alien.col,
      sprite: alien.sprite,
      alive: true,
      x: metrics.startX + alien.col * (metrics.spriteWidth + metrics.gap),
      y: metrics.startY + alien.row * (metrics.spriteHeight + metrics.gap),
      width: metrics.spriteWidth,
      height: metrics.spriteHeight,
      floatPhase: alien.sprite.phase + index * 0.2,
    })),
    spritePixelSize: metrics.pixelSize,
    direction: 1,
    dropDistance: max(16, floor(metrics.pixelSize * 1.75)),
    baseSpeed: 0.64 * difficulty.swarmSpeed,
    bullets: [],
    enemyBullets: [],
    particles: [],
    minions: [],
    boss: null,
    phase: "swarm",
    phaseMessage: "Swarm",
    player,
    shields: createShields(),
    mysteryShip: createMysteryShip(),
    enemyShotTimer: floor(42 / difficulty.fireRate),
    score: 0,
    waveSize: currentBoard.aliens.length,
    accent: currentBoard.palette[0],
    difficulty,
    spritePool: currentBoard.aliens.map((alien) => alien.sprite),
    announcement: "",
    announcementTimer: 0,
    graceTimer: 75,
  };

  gameState = "battle";
  updateInterface();
}

function updateInterface() {
  setBattleFullscreen(gameState === "battle");

  // Centralizing UI mode changes here makes it easier to reason about what each
  // game state should show in the side panel and overlays.
  if (gameState === "preview") {
    gameOverlay.hidden = true;
    gameOverlay.dataset.state = "preview";
    previewBoard.hidden = false;
    modePill.textContent = "Preview Bay";
    statusText.textContent = getPreviewStatusText();
    regenButton.textContent = "Make New Aliens";
    fightButton.textContent = "Fight Them";
    fightButton.hidden = false;
    if (currentBoard) {
      renderPreviewBoardDOM();
    }
    layoutStage();
    return;
  }

  if (gameState === "battle") {
    gameOverlay.hidden = true;
    gameOverlay.dataset.state = "battle";
    previewBoard.hidden = true;
    modePill.textContent = "Battle";
    statusText.textContent = getBattleStatusText();
    regenButton.textContent = "New Set";
    fightButton.hidden = true;
    layoutStage();
    return;
  }

  if (gameState === "victory") {
    gameOverlay.hidden = false;
    gameOverlay.dataset.state = "victory";
    previewBoard.hidden = true;
    overlayTitle.textContent = "Success";
    overlayBody.textContent = "Mission Accomplished. The boss core shattered and the remaining spawnlings were wiped out.";
    overlayHint.textContent = "Press Enter or roll a new invasion to keep going.";
    modePill.textContent = "Victory";
    statusText.textContent = "Mission accomplished. Roll a new alien batch when you want the next fight.";
    regenButton.textContent = "Make New Aliens";
    fightButton.textContent = "Next Invasion";
    fightButton.hidden = false;
    layoutStage();
    return;
  }

  gameOverlay.hidden = false;
  gameOverlay.dataset.state = "lost";
  previewBoard.hidden = true;
  overlayTitle.textContent =
    battleState && battleState.phase === "boss" ? "Boss Fight Lost" : "Wave Lost";
  overlayBody.textContent = "Retry this invasion or generate a new alien batch.";
  overlayHint.textContent = "Press Enter to retry quickly.";
  modePill.textContent = "Defeat";
  statusText.textContent = "The wave broke through. Retry this invasion or generate a new alien batch.";
  regenButton.textContent = "Make New Aliens";
  fightButton.textContent = "Retry Wave";
  fightButton.hidden = false;
  layoutStage();
}

// -----------------------------------------------------------------------------
// Procedural alien generation
// -----------------------------------------------------------------------------
function createAlienSprite(cols, rows, palette) {
  const base = buildAlienPattern(cols, rows, palette);
  const alt = buildAlienVariant(base, palette);
  return {
    cols,
    rows,
    palette,
    frames: [base, alt],
    phase: random(TWO_PI),
    pulse: random(0.045, 0.075),
  };
}

function buildAlienPattern(cols, rows, palette) {
  // The sprite is built by deciding pixels on only one side, then mirroring
  // them across the center. This preserves the classic Space Invader silhouette.
  const halfCols = ceil(cols / 2);
  const grid = Array.from({ length: rows }, () => Array(cols).fill(null));
  const mode = random(["classic", "dense", "striped", "wideEyes"]);

  for (let y = 0; y < rows; y += 1) {
    for (let x = 0; x < halfCols; x += 1) {
      const mirrorX = cols - 1 - x;
      const isEyeBand = y === floor(rows * 0.28) || y === floor(rows * 0.43);
      const edgeBias = x === 0 || y === 0 || y === rows - 1;
      let fillChance = 0.6;

      if (mode === "dense") {
        fillChance = 0.82;
      }
      if (mode === "striped") {
        fillChance = y % 2 === 0 ? 0.86 : 0.54;
      }
      if (mode === "wideEyes" && isEyeBand) {
        fillChance = 0.94;
      }
      if (edgeBias) {
        fillChance -= 0.16;
      }

      let shade = null;
      if (random() < fillChance) {
        shade = pickWeightedColor(palette, mode, y, rows);
      }

      if (mode === "wideEyes" && isEyeBand && x === halfCols - 1) {
        shade = "#0a0a0f";
      }

      grid[y][x] = shade;
      grid[y][mirrorX] = shade;
    }
  }

  addLegs(grid, palette);
  addAntennae(grid, palette);
  addBlinks(grid, palette);

  return grid;
}

function buildAlienVariant(baseGrid, palette) {
  // The second frame is a lightweight mutation of the first frame so the alien
  // looks alive without becoming unrecognizable when animated.
  const grid = cloneGrid(baseGrid);
  const rows = grid.length;
  const cols = grid[0].length;
  const eyeRow = constrain(floor(rows * 0.33), 1, rows - 2);
  const footRow = rows - 1;

  setMirrorCell(grid, 1, footRow, null);
  setMirrorCell(grid, 0, footRow, palette[2]);
  setMirrorCell(grid, 2, footRow - 1, palette[1]);

  if (rows > 6) {
    setMirrorCell(grid, 1, 0, palette[1]);
    setMirrorCell(grid, 0, 1, null);
  } else {
    setMirrorCell(grid, 0, 0, palette[2]);
  }

  return grid;
}

function pickWeightedColor(palette, mode, y, rows) {
  if (mode === "striped") {
    return y < rows / 2 ? palette[0] : palette[1];
  }

  const roll = random();
  if (roll < 0.48) {
    return palette[0];
  }
  if (roll < 0.82) {
    return palette[1];
  }
  return palette[2];
}

function addLegs(grid, palette) {
  const rows = grid.length;
  const cols = grid[0].length;
  const footRow = rows - 1;
  const footColor = random([palette[0], palette[1], palette[2], "#0a0a0f"]);

  setMirrorCell(grid, 1, footRow, footColor);
  if (rows > 6) {
    setMirrorCell(grid, 1, footRow - 1, palette[2]);
  }
  if (cols > 6) {
    setMirrorCell(grid, 0, footRow - 1, palette[1]);
  }
}

function addAntennae(grid, palette) {
  const cols = grid[0].length;
  if (random() < 0.65) {
    setMirrorCell(grid, 1, 0, palette[2]);
  }
  if (cols >= 8 && random() < 0.44) {
    setMirrorCell(grid, 0, 1, palette[1]);
  }
}

function addBlinks(grid, palette) {
  const rows = grid.length;
  const cols = grid[0].length;
  const eyeRow = constrain(floor(rows * 0.33), 1, rows - 2);
  const eyeCol = max(1, floor(cols / 2) - 1);

  setMirrorCell(grid, eyeCol, eyeRow, "#0a0a0f");
}

function setMirrorCell(grid, x, y, value) {
  const cols = grid[0].length;
  if (x >= 0 && x < cols && y >= 0 && y < grid.length) {
    grid[y][x] = value;
    grid[y][cols - 1 - x] = value;
  }
}

function cloneGrid(grid) {
  return grid.map((row) => [...row]);
}

function choosePreviewPixelSize(layout, spriteType, gapRatio) {
  const usableWidth = PREVIEW_STAGE_WIDTH - BOARD_PADDING * 2;
  const usableHeight = PREVIEW_STAGE_HEIGHT - BOARD_PADDING * 2;

  const sizeFromWidth =
    usableWidth /
    (layout.cols * spriteType.cols + (layout.cols - 1) * gapRatio);
  const sizeFromHeight =
    usableHeight /
    (layout.rows * spriteType.rows + (layout.rows - 1) * gapRatio);

  return constrain(floor(min(sizeFromWidth, sizeFromHeight)), 6, 16);
}

function getBattleMetrics(board) {
  // Battle mode intentionally packs the formation tighter than preview mode so
  // larger swarms still fit above the defense line.
  const gapRatio = 0.82;
  const topBandHeight = 246;
  const availableWidth = ARENA_RIGHT - ARENA_LEFT - 72;
  const availableHeight = topBandHeight - 12;

  const pixelSize = floor(
    min(
      availableWidth /
        (board.layout.cols * board.spriteType.cols + (board.layout.cols - 1) * gapRatio),
      availableHeight /
        (board.layout.rows * board.spriteType.rows + (board.layout.rows - 1) * gapRatio)
    )
  );

  const safePixel = constrain(pixelSize, 4, 9);
  const gap = max(5, floor(safePixel * gapRatio));
  const spriteWidth = board.spriteType.cols * safePixel;
  const spriteHeight = board.spriteType.rows * safePixel;
  const formationWidth =
    board.layout.cols * spriteWidth + (board.layout.cols - 1) * gap;

  return {
    pixelSize: safePixel,
    gap,
    spriteWidth,
    spriteHeight,
    startX: floor((LOGICAL_WIDTH - formationWidth) / 2),
    startY: ARENA_TOP + 28,
  };
}

// -----------------------------------------------------------------------------
// Background universe
// -----------------------------------------------------------------------------
function buildUniverse() {
  return {
    starLayers: [
      createStarLayer(86, 0.08),
      createStarLayer(56, 0.16),
      createStarLayer(28, 0.28),
    ],
    planets: [
      {
        x: 84,
        y: 92,
        radius: 58,
        color: "#9fe4ff",
        alpha: 28,
        ring: { radiusX: 96, radiusY: 34, speed: 0.005, alpha: 18 },
        moons: [{ orbitRadius: 86, radius: 6, speed: 0.018, phase: 0.4, color: "#f4f0d7", alpha: 32 }],
      },
      {
        x: LOGICAL_WIDTH - 96,
        y: LOGICAL_HEIGHT - 92,
        radius: 34,
        color: "#ffd1a6",
        alpha: 18,
        ring: null,
        moons: [
          { orbitRadius: 52, radius: 4, speed: -0.022, phase: 1.4, color: "#9be0ff", alpha: 24 },
        ],
      },
    ],
    shootingStars: [],
    nextShootingStarAt: floor(random(180, 420)),
  };
}

function createStarLayer(count, driftAmount) {
  return {
    driftAmount,
    stars: Array.from({ length: count }, () => ({
      x: random(LOGICAL_WIDTH),
      y: random(LOGICAL_HEIGHT),
      size: random([1, 1, 2, 2, 2, 3]),
      alpha: random(80, 200),
      hue: random([
        "#f6f1c4",
        "#e3fbff",
        "#9fe4ff",
        "#ffd8b4",
      ]),
      twinkle: random(TWO_PI),
    })),
  };
}

function updateUniverse() {
  if (frameCount >= universe.nextShootingStarAt) {
    spawnShootingStar();
    universe.nextShootingStarAt = frameCount + floor(random(180, 420));
  }

  for (const star of universe.shootingStars) {
    star.x += star.vx;
    star.y += star.vy;
    star.life += 1;
  }

  universe.shootingStars = universe.shootingStars.filter(
    (star) => star.life < star.ttl
  );
}

function spawnShootingStar() {
  universe.shootingStars.push({
    x: random(LOGICAL_WIDTH * 0.35, LOGICAL_WIDTH * 0.9),
    y: random(18, 160),
    vx: random(-13, -8),
    vy: random(4, 7),
    ttl: floor(random(18, 30)),
    life: 0,
    color: random(["#f4f0d7", "#9be0ff", "#ffd1a6"]),
  });
}

function setupLights() {
  return;
}

function drawUniverse() {
  const driftT = GAME_SETTINGS.animated ? frameCount * 0.0035 : 0;

  for (const layer of universe.starLayers) {
    for (const star of layer.stars) {
      const swayX = sin(driftT + star.twinkle) * layer.driftAmount * 24;
      const swayY = cos(driftT * 0.9 + star.twinkle) * layer.driftAmount * 18;
      const sparkle = GAME_SETTINGS.animated ? 0.65 + 0.35 * sin(frameCount * 0.04 + star.twinkle) : 0.92;
      drawCanvasRect(
        star.x + swayX,
        star.y + swayY,
        star.size,
        star.size,
        applyAlpha(star.hue, star.alpha * sparkle),
        -420
      );
    }
  }

  for (const planet of universe.planets) {
    drawPlanet(planet);
  }

  drawShootingStars();
}

function drawPlanet(planet) {
  const t = GAME_SETTINGS.animated ? frameCount * 0.01 : 0;
  const x = planet.x + sin(t * 0.37 + planet.radius) * 4;
  const y = planet.y + cos(t * 0.31 + planet.radius) * 3;

  drawCanvasCircle(x, y, planet.radius * 2, applyAlpha(planet.color, planet.alpha), -440);

  if (planet.ring) {
    drawCanvasEllipseOutline(
      x,
      y,
      planet.ring.radiusX * 2,
      planet.ring.radiusY * 2,
      applyAlpha("#bfe9ff", planet.ring.alpha),
      2,
      -438,
      sin(frameCount * planet.ring.speed) * 0.18
    );
  }

  for (const moon of planet.moons) {
    const orbitAngle = frameCount * moon.speed + moon.phase;
    const moonX = x + cos(orbitAngle) * moon.orbitRadius;
    const moonY = y + sin(orbitAngle) * moon.orbitRadius * 0.42;

    drawCanvasEllipseOutline(
      x,
      y,
      moon.orbitRadius * 2,
      moon.orbitRadius * 0.84,
      applyAlpha("#b7d7f3", moon.alpha * 0.42),
      1,
      -442,
      0
    );
    drawCanvasCircle(moonX, moonY, moon.radius * 2, applyAlpha(moon.color, moon.alpha), -437);
  }
}

function drawShootingStars() {
  if (!GAME_SETTINGS.animated) {
    return;
  }

  for (const star of universe.shootingStars) {
    const fade = 1 - star.life / star.ttl;
    const trailX = star.x - star.vx * 4.8;
    const trailY = star.y - star.vy * 4.8;

    drawCanvasLine(trailX, trailY, star.x, star.y, applyAlpha(star.color, 180 * fade), 2, -410);
    drawCanvasRect(star.x - 1, star.y - 1, 3, 3, applyAlpha(star.color, 220 * fade), -409);
  }
}

function drawScenePanels() {
  if (gameState === "preview") {
    return;
  }

  drawCanvasPanel(34, 78, 1052, 616, "#07101a", 56, "#65d5ff", null, -140);
  drawCanvasRect(56, 100, 1008, 572, applyAlpha("#0b1526", 12), -122);
}

// -----------------------------------------------------------------------------
// Battle update loop
// -----------------------------------------------------------------------------
function updateBattle() {
  const battle = battleState;
  const player = battle.player;

  battle.announcementTimer = max(0, battle.announcementTimer - 1);
  battle.graceTimer = max(0, battle.graceTimer - 1);
  if (battle.announcementTimer === 0 && battle.announcement) {
    battle.announcement = "";
  }

  if (keyIsDown(LEFT_ARROW) || keyIsDown(65)) {
    player.x -= PLAYER_SPEED;
  }
  if (keyIsDown(RIGHT_ARROW) || keyIsDown(68)) {
    player.x += PLAYER_SPEED;
  }

  player.x = constrain(player.x, ARENA_LEFT, ARENA_RIGHT - player.width);
  player.cooldown = max(0, player.cooldown - 1);
  player.invulnerable = max(0, player.invulnerable - 1);
  player.weaponTimer = max(0, player.weaponTimer - 1);
  if (player.weaponTimer === 0 && player.weaponType !== "default") {
    resetPlayerWeapon();
  }

  // Limiting the number of player shots on screen keeps the battle readable
  // and preserves the deliberate rhythm of classic invader games.
  if (
    keyIsDown(32) &&
    player.cooldown === 0 &&
    battle.bullets.length < MAX_PLAYER_BULLETS
  ) {
    firePlayerBullet();
  }

  updateMysteryShip();
  updateBullets();

  if (battle.phase === "swarm") {
    moveAliens();
    handleEnemyShots();
  } else {
    updateBossPhase();
  }

  resolveBulletCollisions();
  updateParticles();
  evaluateBattleState();
}

function getWeaponConfig(type) {
  return WEAPON_TYPES[type] || WEAPON_TYPES.default;
}

function firePlayerBullet() {
  const battle = battleState;
  const player = battle.player;
  const weapon = getWeaponConfig(player.weaponType);
  const family = weapon.family || "default";
  const centerX = player.x + player.width / 2;
  const baseY = player.y - 18;

  // The family determines shot behavior. Individual rewards mostly customize
  // names, colors, and ammo counts while sharing these core firing patterns.
  if (family === "beam") {
    battle.bullets.push({
      x: centerX - 2,
      y: baseY - 10,
      width: 4,
      height: 26,
      vy: -PLAYER_BULLET_SPEED * 1.35,
      color: weapon.color,
      damage: 2,
      pierce: 2,
      weaponType: player.weaponType,
      flashPhase: random(TWO_PI),
    });
  } else if (family === "spread") {
    for (const vx of [-2.4, 0, 2.4]) {
      battle.bullets.push({
        x: centerX - 2.5,
        y: baseY,
        width: 5,
        height: 18,
        vx,
        vy: -PLAYER_BULLET_SPEED * 0.95,
        color: weapon.color,
        damage: 1,
        weaponType: player.weaponType,
        flashPhase: random(TWO_PI),
      });
    }
  } else if (family === "spray") {
    for (const vx of [-4.2, -2.1, 0, 2.1, 4.2]) {
      battle.bullets.push({
        x: centerX - 2,
        y: baseY + random(-2, 2),
        width: 4,
        height: 16,
        vx,
        vy: -PLAYER_BULLET_SPEED * 0.9,
        color: weapon.color,
        damage: 1,
        weaponType: player.weaponType,
        flashPhase: random(TWO_PI),
      });
    }
  } else if (family === "missile") {
    battle.bullets.push({
      x: centerX - 4,
      y: baseY - 4,
      width: 8,
      height: 22,
      vy: -PLAYER_BULLET_SPEED * 0.74,
      color: weapon.color,
      damage: 4,
      explosionRadius: 54,
      weaponType: player.weaponType,
      flashPhase: random(TWO_PI),
    });
  } else if (family === "bomb") {
    battle.bullets.push({
      x: centerX - 6,
      y: baseY - 2,
      width: 12,
      height: 16,
      vy: -PLAYER_BULLET_SPEED * 0.58,
      color: weapon.color,
      damage: 2,
      explosionRadius: 86,
      weaponType: player.weaponType,
      flashPhase: random(TWO_PI),
    });
  } else if (family === "pierce") {
    battle.bullets.push({
      x: centerX - 1.5,
      y: baseY - 12,
      width: 3,
      height: 28,
      vy: -PLAYER_BULLET_SPEED * 1.45,
      color: weapon.color,
      damage: 3,
      pierce: 4,
      weaponType: player.weaponType,
      flashPhase: random(TWO_PI),
    });
  } else if (family === "heavy") {
    battle.bullets.push({
      x: centerX - 5,
      y: baseY - 4,
      width: 10,
      height: 20,
      vy: -PLAYER_BULLET_SPEED * 0.82,
      color: weapon.color,
      damage: 5,
      explosionRadius: 42,
      pierce: 1,
      weaponType: player.weaponType,
      flashPhase: random(TWO_PI),
    });
  } else {
    battle.bullets.push({
      x: centerX - 2.5,
      y: baseY,
      width: 5,
      height: 18,
      vy: -PLAYER_BULLET_SPEED,
      color: WEAPON_TYPES.default.color,
      damage: 1,
      weaponType: "default",
      flashPhase: random(TWO_PI),
    });
  }

  battle.player.cooldown = PLAYER_FIRE_COOLDOWN;
  consumePlayerWeaponShot();
}

function updateMysteryShip() {
  const ship = battleState.mysteryShip;

  if (!ship.active) {
    ship.timer -= 1;
    if (ship.timer <= 0) {
      const direction = random() < 0.5 ? 1 : -1;
      ship.active = true;
      ship.direction = direction;
      ship.x = direction === 1 ? ARENA_LEFT - 120 : ARENA_RIGHT + 120;
      ship.y = ARENA_TOP + 18;
    }
    return;
  }

  ship.x += ship.speed * ship.direction;

  if (ship.direction === 1 && ship.x > ARENA_RIGHT + 130) {
    resetMysteryShip(ship);
  }
  if (ship.direction === -1 && ship.x < ARENA_LEFT - 130) {
    resetMysteryShip(ship);
  }
}

function resetMysteryShip(ship) {
  ship.active = false;
  ship.timer = floor(random(420, 760));
}

function consumePlayerWeaponShot() {
  const player = battleState.player;
  if (player.weaponType === "default") {
    return;
  }

  player.weaponShots -= 1;
  if (player.weaponShots <= 0) {
    resetPlayerWeapon();
  }
}

function resetPlayerWeapon() {
  const player = battleState.player;
  player.weaponType = "default";
  player.weaponShots = 0;
  player.weaponTimer = 0;
}

function grantUfoBonus() {
  const battle = battleState;
  const player = battle.player;
  // UFO bonuses pull from the shared weapon table, so adding a new power-up is
  // mostly a data entry task instead of a large logic change.
  const reward = random(UFO_REWARD_POOL);
  const rewardConfig = getWeaponConfig(reward);
  player.weaponType = reward;
  player.weaponShots = rewardConfig.shots;
  player.weaponTimer = rewardConfig.timer;
  battle.announcement = `UFO bonus: ${rewardConfig.label}`;
  battle.announcementTimer = 220;
  statusText.textContent = `${rewardConfig.label} acquired from the UFO.`;
}

function updateBullets() {
  const battle = battleState;

  for (const bullet of battle.bullets) {
    bullet.x += bullet.vx || 0;
    bullet.y += bullet.vy !== undefined ? bullet.vy : -bullet.speed;
  }
  battle.bullets = battle.bullets.filter(
    (bullet) =>
      bullet.y + bullet.height > 0 &&
      bullet.x + bullet.width > ARENA_LEFT - 20 &&
      bullet.x < ARENA_RIGHT + 20
  );

  for (const bullet of battle.enemyBullets) {
    bullet.x += bullet.vx || 0;
    bullet.y += bullet.vy !== undefined ? bullet.vy : bullet.speed;
  }
  battle.enemyBullets = battle.enemyBullets.filter(
    (bullet) =>
      bullet.y < LOGICAL_HEIGHT &&
      bullet.x + bullet.width > ARENA_LEFT - 20 &&
      bullet.x < ARENA_RIGHT + 20
  );
}

function moveAliens() {
  const battle = battleState;
  const aliveAliens = battle.aliens.filter((alien) => alien.alive);

  if (aliveAliens.length === 0) {
    return;
  }

  const cleared = battle.waveSize - aliveAliens.length;
  const speed = battle.baseSpeed + cleared * 0.032;
  const nextStep = speed * battle.direction;
  const willHitWall = aliveAliens.some(
    (alien) =>
      alien.x + nextStep < ARENA_LEFT ||
      alien.x + alien.width + nextStep > ARENA_RIGHT
  );

  if (willHitWall) {
    battle.direction *= -1;
    for (const alien of aliveAliens) {
      alien.y += battle.dropDistance;
    }
    return;
  }

  for (const alien of aliveAliens) {
    alien.x += nextStep;
  }
}

function handleEnemyShots() {
  const battle = battleState;
  const aliveAliens = battle.aliens.filter((alien) => alien.alive);

  if (aliveAliens.length === 0) {
    return;
  }

  battle.enemyShotTimer -= 1;
  if (battle.enemyShotTimer > 0) {
    return;
  }

  const shootersByColumn = new Map();
  for (const alien of aliveAliens) {
    const existing = shootersByColumn.get(alien.col);
    if (!existing || alien.y > existing.y) {
      shootersByColumn.set(alien.col, alien);
    }
  }

  const shooters = [...shootersByColumn.values()];
  const shooter = random(shooters);

  battle.enemyBullets.push({
    x: shooter.x + shooter.width / 2 - 3,
    y: shooter.y + shooter.height + 6,
    width: 6,
    height: 16,
    vy: ALIEN_BULLET_SPEED + random(-0.8, 0.8),
    color: random(["#ff7b54", "#f94144", "#ffe066"]),
  });

  const pressure = map(aliveAliens.length, battle.waveSize, 1, 62, 20, true) / battle.difficulty.fireRate;
  battle.enemyShotTimer = floor(pressure + random(-6, 8));
}

function startBossPhase() {
  const battle = battleState;
  const template = random(battle.spritePool);
  const pixelSize = max(12, floor(battle.spritePixelSize * 1.85));
  const widthPx = template.cols * pixelSize;
  const heightPx = template.rows * pixelSize;
  const maxHp = max(10, floor(GAME_SETTINGS.minAliens * 0.42 * battle.difficulty.bossHp));

  battle.phase = "boss";
  battle.phaseMessage = "Boss";
  battle.enemyBullets = [];
  battle.bullets = [];
  battle.aliens = [];
  battle.minions = [];
  battle.boss = {
    sprite: template,
    x: LOGICAL_WIDTH / 2 - widthPx / 2,
    y: ARENA_TOP + 30,
    width: widthPx,
    height: heightPx,
    pixelSize,
    direction: 1,
    speed: 1.25 * battle.difficulty.bossSpeed,
    maxHp,
    hp: maxHp,
    floatPhase: random(TWO_PI),
    fireTimer: 68,
    summonTimer: 220,
  };

  spawnBurst(
    battle.boss.x + battle.boss.width / 2,
    battle.boss.y + battle.boss.height / 2,
    18,
    battle.boss.sprite.palette[1],
    30,
    5.2
  );
  updateInterface();
}

function updateBossPhase() {
  const battle = battleState;
  const boss = battle.boss;

  if (!boss) {
    return;
  }

  boss.x += boss.speed * boss.direction;
  boss.y = ARENA_TOP + 28 + sin(frameCount * 0.05 + boss.floatPhase) * 10;

  if (boss.x < ARENA_LEFT + 32 || boss.x + boss.width > ARENA_RIGHT - 32) {
    boss.direction *= -1;
  }

  boss.fireTimer -= 1;
  if (boss.fireTimer <= 0) {
    fireBossVolley(boss);
    boss.fireTimer = floor(random(70, 110) / battle.difficulty.fireRate);
  }

  boss.summonTimer -= 1;
  if (boss.summonTimer <= 0) {
    spawnBossMinions(boss);
    boss.summonTimer = floor(random(220, 320));
  }

  for (const minion of battle.minions) {
    minion.x += minion.vx + sin(frameCount * 0.04 + minion.phase) * 0.8;
    minion.y += minion.vy;
    if (minion.y > DEFENSE_LINE_Y - 120) {
      minion.y = DEFENSE_LINE_Y - 120;
      minion.vy = 0.04;
    }
  }

  battle.minions = battle.minions.filter(
    (minion) => minion.alive !== false && minion.y < LOGICAL_HEIGHT + 40
  );
}

function fireBossVolley(boss) {
  const centerX = boss.x + boss.width / 2;
  const baseY = boss.y + boss.height - 12;
  const bulletColor = random(["#ff7b54", "#ffe066", "#ff99c8"]);

  for (const vx of [-2.2, 0, 2.2]) {
    battleState.enemyBullets.push({
      x: centerX - 4,
      y: baseY,
      width: 8,
      height: 20,
      vx,
      vy: ALIEN_BULLET_SPEED + 1.2,
      color: bulletColor,
    });
  }
}

function spawnBossMinions(boss) {
  const battle = battleState;
  if (battle.minions.length >= 4) {
    return;
  }

  const count = min(2, 4 - battle.minions.length);
  for (let i = 0; i < count; i += 1) {
    const sprite = random(battle.spritePool);
    const pixelSize = max(4, floor(battle.spritePixelSize * 0.95));
    const widthPx = sprite.cols * pixelSize;
    const heightPx = sprite.rows * pixelSize;
    const offset = map(i, 0, max(1, count - 1), -boss.width * 0.24, boss.width * 0.24);

    battle.minions.push({
      sprite,
      x: boss.x + boss.width / 2 + offset - widthPx / 2,
      y: boss.y + boss.height - 4,
      width: widthPx,
      height: heightPx,
      pixelSize,
      vx: random(-0.25, 0.25),
      vy: random(0.18, 0.34),
      phase: random(TWO_PI),
      alive: true,
    });
  }
}

function resolveBulletCollisions() {
  const battle = battleState;

  battle.bullets = resolveBulletList(
    battle.bullets,
    "player",
    battle.enemyBullets
  );
  battle.enemyBullets = resolveBulletList(
    battle.enemyBullets,
    "enemy",
    battle.bullets
  );
}

function resolveBulletList(bullets, owner, opposingBullets) {
  const survivors = [];

  for (const bullet of bullets) {
    if (resolveBulletVsShields(bullet)) {
      continue;
    }

    if (resolveBulletVsOpposingBullet(bullet, opposingBullets)) {
      continue;
    }

    if (owner === "player") {
      if (resolvePlayerBulletHit(bullet)) {
        continue;
      }
    } else if (resolveEnemyBulletHit(bullet)) {
      continue;
    }

    survivors.push(bullet);
  }

  return survivors;
}

function resolveBulletVsShields(bullet) {
  for (const shield of battleState.shields) {
    for (const cell of shield.cells) {
      if (
        cell.health > 0 &&
        rectsOverlap(
          bullet.x,
          bullet.y,
          bullet.width,
          bullet.height,
          shield.x + cell.col * shield.cellSize,
          shield.y + cell.row * shield.cellSize,
          shield.cellSize,
          shield.cellSize
        )
      ) {
        cell.health -= 1;
        spawnBurst(
          shield.x + cell.col * shield.cellSize + shield.cellSize / 2,
          shield.y + cell.row * shield.cellSize + shield.cellSize / 2,
          -10,
          "#9be0ff",
          7,
          2.4
        );
        return true;
      }
    }
  }

  return false;
}

function resolveBulletVsOpposingBullet(bullet, opposingBullets) {
  for (let i = opposingBullets.length - 1; i >= 0; i -= 1) {
    const other = opposingBullets[i];
    if (
      rectsOverlap(
        bullet.x,
        bullet.y,
        bullet.width,
        bullet.height,
        other.x,
        other.y,
        other.width,
        other.height
      )
    ) {
      opposingBullets.splice(i, 1);
      spawnBurst(bullet.x, bullet.y, 0, "#f4f0d7", 6, 2.2);
      return true;
    }
  }

  return false;
}

function resolvePlayerBulletHit(bullet) {
  for (const minion of battleState.minions) {
    if (
      minion.alive &&
      rectsOverlap(
        bullet.x,
        bullet.y,
        bullet.width,
        bullet.height,
        minion.x,
        minion.y,
        minion.width,
        minion.height
      )
    ) {
      minion.alive = false;
      battleState.score += 125;
      explodeBulletIfNeeded(bullet, minion.x + minion.width / 2, minion.y + minion.height / 2);
      spawnBurst(
        minion.x + minion.width / 2,
        minion.y + minion.height / 2,
        10,
        minion.sprite.palette[0],
        16,
        3.6
      );
      return true;
    }
  }

  for (const alien of battleState.aliens) {
    if (
      alien.alive &&
      rectsOverlap(
        bullet.x,
        bullet.y,
        bullet.width,
        bullet.height,
        alien.x,
        alien.y,
        alien.width,
        alien.height
      )
    ) {
      alien.alive = false;
      battleState.score += 100;
      explodeBulletIfNeeded(bullet, alien.x + alien.width / 2, alien.y + alien.height / 2);
      spawnBurst(
        alien.x + alien.width / 2,
        alien.y + alien.height / 2,
        10,
        alien.sprite.palette[0],
        18,
        4.2
      );
      return true;
    }
  }

  const boss = battleState.boss;
  if (
    boss &&
    rectsOverlap(
      bullet.x,
      bullet.y,
      bullet.width,
      bullet.height,
      boss.x,
      boss.y,
      boss.width,
      boss.height
    )
  ) {
    boss.hp -= bullet.damage || 1;
    battleState.score += 40;
    explodeBulletIfNeeded(bullet, bullet.x, bullet.y);
    spawnBurst(
      bullet.x,
      bullet.y,
      10,
      boss.sprite.palette[1],
      10,
      2.8
    );
    if (boss.hp <= 0) {
      triggerBossVictory(boss);
    }
    return true;
  }

  const ship = battleState.mysteryShip;
  if (
    ship.active &&
    rectsOverlap(
      bullet.x,
      bullet.y,
      bullet.width,
      bullet.height,
      ship.x,
      ship.y,
      ship.width,
      ship.height
    )
  ) {
    ship.active = false;
    ship.timer = floor(random(480, 820));
    battleState.score += 250;
    grantUfoBonus();
    spawnBurst(
      ship.x + ship.width / 2,
      ship.y + ship.height / 2,
      16,
      ship.sprite.palette[0],
      16,
      4.4
    );
    spawnBurst(
      ship.x + ship.width / 2,
      ship.y + ship.height / 2,
      16,
      ship.sprite.palette[1],
      20,
      5.1
    );
    spawnBurst(
      ship.x + ship.width / 2,
      ship.y + ship.height / 2,
      16,
      ship.sprite.palette[2],
      24,
      5.8
    );
    return true;
  }

  return false;
}

function triggerBossVictory(boss) {
  const battle = battleState;
  const centerX = boss.x + boss.width / 2;
  const centerY = boss.y + boss.height / 2;

  spawnBurst(centerX, centerY, 18, boss.sprite.palette[0], 42, 6);
  spawnBurst(centerX, centerY, 24, boss.sprite.palette[1], 26, 4.8);

  for (const minion of battle.minions) {
    if (minion.alive === false) {
      continue;
    }

    minion.alive = false;
    spawnBurst(
      minion.x + minion.width / 2,
      minion.y + minion.height / 2,
      14,
      minion.sprite.palette[0],
      18,
      4.2
    );
  }

  for (const enemyBullet of battle.enemyBullets) {
    spawnBurst(
      enemyBullet.x + enemyBullet.width / 2,
      enemyBullet.y + enemyBullet.height / 2,
      10,
      enemyBullet.color,
      8,
      2.6
    );
  }

  battle.score += 1200;
  battle.enemyBullets = [];
  battle.bullets = [];
  battle.minions = [];
  battle.boss = null;
  gameState = "victory";
  updateInterface();
}

function explodeBulletIfNeeded(bullet, x, y) {
  if (!bullet.explosionRadius) {
    return;
  }

  const radius = bullet.explosionRadius;

  for (const alien of battleState.aliens) {
    if (!alien.alive) {
      continue;
    }
    const dx = alien.x + alien.width / 2 - x;
    const dy = alien.y + alien.height / 2 - y;
    if (sqrt(dx * dx + dy * dy) <= radius) {
      alien.alive = false;
      battleState.score += 60;
      spawnBurst(alien.x + alien.width / 2, alien.y + alien.height / 2, 12, alien.sprite.palette[1], 12, 3.2);
    }
  }

  for (const minion of battleState.minions) {
    if (minion.alive === false) {
      continue;
    }
    const dx = minion.x + minion.width / 2 - x;
    const dy = minion.y + minion.height / 2 - y;
    if (sqrt(dx * dx + dy * dy) <= radius) {
      minion.alive = false;
      battleState.score += 75;
      spawnBurst(minion.x + minion.width / 2, minion.y + minion.height / 2, 12, minion.sprite.palette[1], 12, 3.2);
    }
  }

  if (battleState.boss) {
    const boss = battleState.boss;
    const dx = boss.x + boss.width / 2 - x;
    const dy = boss.y + boss.height / 2 - y;
    if (sqrt(dx * dx + dy * dy) <= radius + 24) {
      boss.hp -= max(1, floor((bullet.damage || 1) * 0.8));
    }
  }

  spawnBurst(x, y, 18, bullet.color, 20, 4.8);
}

function resolveEnemyBulletHit(bullet) {
  const player = battleState.player;
  if (
    player.invulnerable === 0 &&
    rectsOverlap(
      bullet.x,
      bullet.y,
      bullet.width,
      bullet.height,
      player.x,
      player.y,
      player.width,
      player.height
    )
  ) {
    player.lives -= 1;
    player.invulnerable = 120;
    battleState.bullets = [];

    spawnBurst(
      player.x + player.width / 2,
      player.y + player.height / 2,
      20,
      "#ff8b61",
      22,
      5
    );

    if (player.lives > 0) {
      player.x = LOGICAL_WIDTH / 2 - player.width / 2;
    }
    return true;
  }

  return false;
}

function createShields() {
  const bunkerCount = 4;
  const cellSize = 9;
  const shieldWidth = SHIELD_MASK[0].length * cellSize;
  const spread = (ARENA_RIGHT - ARENA_LEFT - shieldWidth * bunkerCount) / (bunkerCount + 1);
  const y = DEFENSE_LINE_Y + 42;

  return Array.from({ length: bunkerCount }, (_, index) => ({
    x: ARENA_LEFT + spread + index * (shieldWidth + spread),
    y,
    cellSize,
    cells: buildShieldCells(),
  }));
}

function buildShieldCells() {
  const cells = [];
  for (let row = 0; row < SHIELD_MASK.length; row += 1) {
    for (let col = 0; col < SHIELD_MASK[row].length; col += 1) {
      if (SHIELD_MASK[row][col] === "1") {
        cells.push({
          row,
          col,
          health: 3,
        });
      }
    }
  }
  return cells;
}

function createMysteryShip() {
  return {
    active: false,
    x: 0,
    y: ARENA_TOP + 18,
    width: 72,
    height: 42,
    speed: 3.6,
    direction: 1,
    timer: floor(random(300, 620)),
    sprite: createMysteryShipSprite(),
  };
}

function createMysteryShipSprite() {
  const rainbow = [
    ["#ff5f66", "#ffcf5a", "#6dff6d", "#57f0ff", "#57f0ff", "#6dff6d", "#ffcf5a", "#ff5f66"],
    ["#ff7bc1", "#ffa85b", "#f4ff7a", "#6dff6d", "#6dff6d", "#f4ff7a", "#ffa85b", "#ff7bc1"],
    ["#845dff", "#ff58d4", "#57f0ff", "#ffffff", "#ffffff", "#57f0ff", "#ff58d4", "#845dff"],
    ["#57f0ff", "#ffffff", "#0a0a0f", "#ffd84f", "#ffd84f", "#0a0a0f", "#ffffff", "#57f0ff"],
    ["#ff5f66", "#ff9b58", "#57f0ff", "#0a0a0f", "#0a0a0f", "#57f0ff", "#ff9b58", "#ff5f66"],
  ];
  const grid = MYSTERY_SHIP_MASK.map((row, rowIndex) =>
    [...row].map((cell, colIndex) => {
      if (cell === "x") {
        return rainbow[rowIndex][colIndex];
      }
      return null;
    })
  );
  const alt = cloneGrid(grid);
  if (alt[0]) {
    alt[0][2] = "#ffffff";
    alt[0][5] = "#ffffff";
  }
  if (alt[2]) {
    alt[2][1] = "#ffe95e";
    alt[2][6] = "#ffe95e";
  }
  if (alt[4]) {
    alt[4][2] = "#ff43ef";
    alt[4][5] = "#66ffcc";
  }
  return {
    cols: grid[0].length,
    rows: grid.length,
    frames: [grid, alt],
    palette: ["#ff5f66", "#57f0ff", "#ffcf5a", "#6dff6d", "#ff58d4"],
    phase: 0,
    pulse: 0.04,
  };
}

function spawnBurst(x, y, z, shade, count, force) {
  for (let i = 0; i < count; i += 1) {
    battleState.particles.push({
      x,
      y,
      z,
      vx: random(-force, force),
      vy: random(-force, force),
      vz: random(-1.2, 1.2),
      size: random(3, 7),
      color: shade,
      life: 0,
      ttl: floor(random(18, 36)),
    });
  }
}

function updateParticles() {
  if (!battleState) {
    return;
  }

  for (const particle of battleState.particles) {
    particle.x += particle.vx;
    particle.y += particle.vy;
    particle.z += particle.vz;
    particle.vy += 0.02;
    particle.life += 1;
  }

  battleState.particles = battleState.particles.filter(
    (particle) => particle.life < particle.ttl
  );
}

// -----------------------------------------------------------------------------
// Win/lose evaluation and rendering
// -----------------------------------------------------------------------------
function evaluateBattleState() {
  const battle = battleState;
  if (!battle || gameState === "victory") {
    return;
  }
  // A short grace period after wave start prevents instant losses when a large
  // formation spawns close to the defense line.
  if (battle.graceTimer > 0) {
    return;
  }
  let invaded = false;

  if (battle.phase === "swarm") {
    const aliveAliens = battle.aliens.filter((alien) => alien.alive);

    if (aliveAliens.length === 0) {
      if (GAME_SETTINGS.bossMode) {
        startBossPhase();
      } else {
        regenerateBoard("Wave cleared. A fresh alien set is ready to fight.");
      }
      return;
    }

    invaded = aliveAliens.some(
      (alien) =>
        alien.y + alien.height >= DEFENSE_LINE_Y ||
        rectsOverlap(
          alien.x,
          alien.y,
          alien.width,
          alien.height,
          battle.player.x,
          battle.player.y,
          battle.player.width,
          battle.player.height
        )
    );
  } else {
    const activeBoss = battle.boss;
    const liveMinions = battle.minions.filter((minion) => minion.alive !== false);

    if (!activeBoss && liveMinions.length === 0) {
      regenerateBoard("Boss down. A fresh alien set is waiting for the next round.");
      return;
    }

    invaded =
      liveMinions.some(
        (minion) =>
          minion.y + minion.height >= DEFENSE_LINE_Y ||
          rectsOverlap(
            minion.x,
            minion.y,
            minion.width,
            minion.height,
            battle.player.x,
            battle.player.y,
            battle.player.width,
            battle.player.height
          )
      ) ||
      (activeBoss &&
        (activeBoss.y + activeBoss.height >= DEFENSE_LINE_Y ||
          rectsOverlap(
            activeBoss.x,
            activeBoss.y,
            activeBoss.width,
            activeBoss.height,
            battle.player.x,
            battle.player.y,
            battle.player.width,
            battle.player.height
          )));
  }

  if (invaded || battle.player.lives <= 0) {
    gameState = "lost";
    updateInterface();
  }
}

function drawPreviewScene() {
  const metrics = getPreviewMetrics(currentBoard);

  drawFrameBox(
    metrics.originX - 12,
    metrics.originY - 12,
    metrics.boardWidth + 24,
    metrics.boardHeight + 24,
    -16,
    applyAlpha("#6fdcff", 170)
  );

  for (const alien of currentBoard.aliens) {
    const spriteX =
      metrics.originX +
      BOARD_PADDING +
      alien.col * (currentBoard.spriteType.cols * currentBoard.pixelSize + currentBoard.gap);
    const spriteY =
      metrics.originY +
      BOARD_PADDING +
      alien.row * (currentBoard.spriteType.rows * currentBoard.pixelSize + currentBoard.gap);

    drawFlatPreviewAlien(
      alien.sprite,
      spriteX,
      spriteY,
      currentBoard.pixelSize,
      frameCount * 0.03 + alien.sprite.phase
    );
  }

  drawCanvasText(
    metrics.originX,
    metrics.originY + metrics.boardHeight + 22,
    `${currentBoard.layout.cols}x${currentBoard.layout.rows} formation  |  ${currentBoard.spriteType.cols}x${currentBoard.spriteType.rows} sprite`,
    15,
    "#f4f0d7",
    LEFT,
    TOP
  );

  drawCanvasText(
    metrics.originX,
    metrics.originY + metrics.boardHeight + 42,
    `${currentBoard.alienCount} invaders  |  ${GAME_SETTINGS.bossMode ? "boss phase ready" : "boss phase off"}`,
    12,
    "#d8d4b9",
    LEFT,
    TOP
  );
}

function drawFlatPreviewAlien(sprite, x, y, pixelSize, timePhase) {
  // Preview sprites are drawn as layered rectangles. We fake depth with an
  // inner face color and a darker offset shadow instead of true 3D geometry.
  const frameIndex = GAME_SETTINGS.animated
    ? floor(frameCount / 20 + sprite.phase * 10) % sprite.frames.length
    : 0;
  const frame = sprite.frames[frameIndex];
  const bob = GAME_SETTINGS.animated ? sin(timePhase) * 1.4 : 0;

  for (let row = 0; row < frame.length; row += 1) {
    for (let col = 0; col < frame[row].length; col += 1) {
      const shade = frame[row][col];
      if (!shade) {
        continue;
      }

      const isEye = shade === "#0a0a0f";
      const px = x + col * pixelSize;
      const py = y + row * pixelSize + bob;
      const inset = isEye ? pixelSize * 0.26 : pixelSize * 0.08;
      const shadowInset = isEye ? pixelSize * 0.18 : pixelSize * 0.03;
      const faceShade = isEye ? "#04070c" : boostColor(shade, 1.2, 1.08);
      const shadowShade = isEye ? "#020307" : shadeColor(faceShade, 0.55, 255);

      drawCanvasRect(
        px + shadowInset,
        py + shadowInset,
        pixelSize - shadowInset * 2,
        pixelSize - shadowInset * 2,
        shadowShade,
        32
      );
      drawCanvasRect(
        px + inset,
        py + inset,
        pixelSize - inset * 2,
        pixelSize - inset * 2,
        faceShade,
        38
      );
    }
  }
}

function drawBattleScene() {
  // Battle mode draws in a stable order: frame first, then gameplay layers from
  // back to front, then the player ship last so it always reads clearly.
  drawArenaFrame();
  drawDefenseLine();
  drawBattleHud();
  drawBattleDepthGrid();
  drawShields();
  drawAliens();
  drawMysteryShip();
  drawProjectiles();
  drawParticles();
  drawPlayerShip();
}

function drawArenaFrame() {
  drawFrameBox(ARENA_LEFT, ARENA_TOP, ARENA_RIGHT - ARENA_LEFT, ARENA_BOTTOM - ARENA_TOP, -8, "#82d5ff");
}

function drawDefenseLine() {
  drawCanvasLine(ARENA_LEFT + 14, DEFENSE_LINE_Y, ARENA_RIGHT - 14, DEFENSE_LINE_Y, "#ffe066", 2);
  drawCanvasText(
    ARENA_LEFT + 16,
    DEFENSE_LINE_Y - 8,
    "defense line",
    11,
    "#ffe066",
    LEFT,
    BOTTOM
  );
}

function drawBattleHud() {
  const aliensLeft =
    battleState.phase === "swarm"
      ? battleState.aliens.filter((alien) => alien.alive).length
      : battleState.minions.filter((minion) => minion.alive !== false).length;
  const phaseLabel = battleState.phase === "boss" ? "Boss" : "Swarm";
  const weaponInfo =
    battleState.player.weaponType === "default"
      ? WEAPON_TYPES.default.label
      : `${WEAPON_TYPES[battleState.player.weaponType].label} ${battleState.player.weaponShots}`;

  drawCanvasText(ARENA_LEFT, 22, `Lives ${battleState.player.lives}`, 15, "#f4f0d7", LEFT, TOP);
  drawCanvasText(ARENA_LEFT + 128, 22, `${phaseLabel} ${aliensLeft}`, 15, "#f4f0d7", LEFT, TOP);
  drawCanvasText(ARENA_LEFT + 286, 22, `Score ${battleState.score}`, 15, "#f4f0d7", LEFT, TOP);
  drawCanvasText(
    ARENA_LEFT + 434,
    22,
    `${getDifficultyPreset().label}  |  Min ${GAME_SETTINGS.minAliens}`,
    15,
    "#d8d4b9",
    LEFT,
    TOP
  );
  drawCanvasText(
    ARENA_LEFT + 680,
    22,
    weaponInfo,
    15,
    battleState.player.weaponType === "default" ? "#d8d4b9" : "#ffe066",
    LEFT,
    TOP
  );
  drawCanvasText(
    ARENA_RIGHT,
    22,
    "A/D or arrows to move  |  space to shoot",
    15,
    "#d8d4b9",
    RIGHT,
    TOP
  );

  if (battleState.announcementTimer > 0 && battleState.announcement) {
    const flare = 0.75 + 0.25 * sin(frameCount * 0.2);
    drawCanvasText(
      ARENA_LEFT,
      46,
      battleState.announcement,
      16,
      applyAlpha("#ffe066", 220 * flare),
      LEFT,
      TOP
    );
  }
}

function drawBattleDepthGrid() {
  for (let y = ARENA_TOP + 94; y < ARENA_BOTTOM - 56; y += 126) {
    drawCanvasLine(ARENA_LEFT + 38, y, ARENA_RIGHT - 38, y, applyAlpha("#65d5ff", 5), 1, -70);
  }
}

function drawAliens() {
  if (battleState.phase === "swarm") {
    for (const alien of battleState.aliens) {
      if (!alien.alive) {
        continue;
      }

      const bob = GAME_SETTINGS.animated ? sin(frameCount * 0.12 + alien.floatPhase) * 1.8 : 0;
      const lean =
        GAME_SETTINGS.animated
          ? sin(frameCount * 0.04 + alien.floatPhase) * 0.03 + battleState.direction * 0.01
          : 0;

      drawFlatBattleAlien(
        alien.sprite,
        alien.x,
        alien.y + bob,
        battleState.spritePixelSize,
        frameCount * alien.sprite.pulse + alien.floatPhase,
        lean
      );
    }
    return;
  }

  for (const minion of battleState.minions) {
    if (minion.alive === false) {
      continue;
    }

    drawFlatBattleAlien(
      minion.sprite,
      minion.x,
      minion.y + (GAME_SETTINGS.animated ? sin(frameCount * 0.08 + minion.phase) * 1.4 : 0),
      minion.pixelSize,
      frameCount * minion.sprite.pulse + minion.phase,
      GAME_SETTINGS.animated ? sin(frameCount * 0.03 + minion.phase) * 0.02 : 0
    );
  }

  if (battleState.boss) {
    const boss = battleState.boss;
    drawFlatBattleAlien(
      boss.sprite,
      boss.x,
      boss.y,
      boss.pixelSize,
      frameCount * boss.sprite.pulse + boss.floatPhase,
      GAME_SETTINGS.animated ? sin(frameCount * 0.02 + boss.floatPhase) * 0.03 : 0
    );
    drawBossHud(boss);
  }
}

function drawFlatBattleAlien(sprite, x, y, pixelSize, timePhase, lean = 0) {
  const offsetX = GAME_SETTINGS.animated ? sin(timePhase * 0.35 + lean * 18) * 0.9 : 0;
  drawFlatPreviewAlien(sprite, x + offsetX, y, pixelSize, timePhase);
}

// Legacy WEBGL renderer kept as a reference. The current game uses the flat
// renderer above because it is more reliable and easier to scale responsively.
function drawVoxelAlien(sprite, x, y, pixelSize, depth, timePhase, lean) {
  push();
  translate(-width / 2, -height / 2, 0);
  drawVoxelAlienLocal(sprite, x, y, pixelSize, depth, timePhase, lean);
  pop();
}

function drawVoxelAlienLocal(sprite, x, y, pixelSize, depth, timePhase, lean) {
  const frameIndex = GAME_SETTINGS.animated
    ? floor(frameCount / 20 + sprite.phase * 10) % sprite.frames.length
    : 0;
  const frame = sprite.frames[frameIndex];
  const totalWidth = sprite.cols * pixelSize;
  const totalHeight = sprite.rows * pixelSize;
  const wobble = GAME_SETTINGS.animated ? sin(timePhase) * 0.12 : 0;

  push();
  translate(
    x + totalWidth / 2,
    y + totalHeight / 2,
    34 + (GAME_SETTINGS.animated ? sin(timePhase * 1.4) * 2.4 : 0)
  );
  rotateX(GAME_SETTINGS.animated ? -0.08 : 0);
  rotateY(lean);
  rotateZ(wobble * 0.08);

  for (let row = 0; row < frame.length; row += 1) {
    for (let col = 0; col < frame[row].length; col += 1) {
      const shade = frame[row][col];
      if (!shade) {
        continue;
      }

      const isEye = shade === "#0a0a0f";
      const pulse =
        isEye || !GAME_SETTINGS.animated
          ? 1
          : 1 + sin(frameCount * sprite.pulse + row * 0.45 + col * 0.33) * 0.03;
      const frontShade = isEye ? "#020307" : boostColor(shade, 1.38, 1.08);
      const midShade = isEye ? "#04070c" : shadeColor(frontShade, 0.72, 255);
      const backShade = isEye ? "#020307" : shadeColor(frontShade, 0.4, 255);
      const pixelScale = isEye ? 0.44 : 0.94;

      push();
      translate(
        -totalWidth / 2 + col * pixelSize + pixelSize / 2,
        -totalHeight / 2 + row * pixelSize + pixelSize / 2,
        isEye ? -depth * 0.08 : 0
      );
      noStroke();

      push();
      translate(pixelSize * 0.1, pixelSize * 0.12, -depth * 0.22);
      fill(backShade);
      plane(pixelSize * pixelScale * pulse, pixelSize * pixelScale * pulse);
      pop();

      if (!isEye) {
        push();
        translate(pixelSize * 0.04, pixelSize * 0.05, -depth * 0.08);
        fill(midShade);
        plane(pixelSize * 0.96 * pulse, pixelSize * 0.96 * pulse);
        pop();
      }

      push();
      translate(0, 0, depth * (isEye ? 0.01 : 0.14));
      fill(frontShade);
      plane(pixelSize * pixelScale * pulse, pixelSize * pixelScale * pulse);
      pop();

      pop();
    }
  }

  pop();
}

function drawShields() {
  for (const shield of battleState.shields) {
    for (const cell of shield.cells) {
      if (cell.health <= 0) {
        continue;
      }

      const shade =
        cell.health === 3
          ? "#9be0ff"
          : cell.health === 2
            ? "#66ffcc"
            : "#f6bd60";

      const px = shield.x + cell.col * shield.cellSize;
      const py = shield.y + cell.row * shield.cellSize;
      drawCanvasRect(px, py, shield.cellSize, shield.cellSize, shade, 28);
      drawCanvasRect(
        px + 1,
        py + 1,
        shield.cellSize - 2,
        shield.cellSize - 2,
        shadeColor(shade, 0.78, 255),
        30
      );
    }
  }
}

function drawMysteryShip() {
  const ship = battleState.mysteryShip;
  if (!ship.active) {
    return;
  }

  drawFlatBattleAlien(ship.sprite, ship.x, ship.y, 9, frameCount * 0.05, 0.02);
}

function drawBossHud(boss) {
  const barWidth = 220;
  const barHeight = 10;
  const x = LOGICAL_WIDTH / 2 - barWidth / 2;
  const y = ARENA_TOP + 8;
  const fillWidth = (boss.hp / boss.maxHp) * barWidth;

  drawCanvasRect(x, y, barWidth, barHeight, applyAlpha("#102133", 220), 218);
  drawCanvasRect(x, y, fillWidth, barHeight, applyAlpha(boss.sprite.palette[0], 230), 219);
  drawCanvasLine(x, y, x + barWidth, y, applyAlpha("#82d5ff", 90), 1, 220);
  drawCanvasLine(x, y + barHeight, x + barWidth, y + barHeight, applyAlpha("#82d5ff", 90), 1, 220);
  drawCanvasText(LOGICAL_WIDTH / 2, y - 6, "Boss Core", 12, "#f4f0d7", CENTER, BOTTOM);
}

function drawProjectiles() {
  for (const bullet of battleState.bullets) {
    drawProjectile(bullet, 26);
  }

  for (const bullet of battleState.enemyBullets) {
    drawProjectile(bullet, 18);
  }
}

function drawProjectile(bullet, depth) {
  if (bullet.weaponType && bullet.weaponType !== "default") {
    drawSpecialProjectile(bullet, depth);
    return;
  }

  drawCanvasRect(bullet.x, bullet.y, bullet.width, bullet.height, bullet.color, 70);
}

function drawSpecialProjectile(bullet, depth) {
  const pulse = 1 + sin(frameCount * 0.32 + (bullet.flashPhase || 0)) * 0.18;
  const colors = getSpecialProjectileColors(bullet.weaponType, bullet.flashPhase || 0);
  const family = getWeaponConfig(bullet.weaponType).family;
  const glowW = bullet.width * (2.6 + pulse);
  const glowH = bullet.height * (1.1 + pulse * 0.45);
  drawCanvasRect(
    bullet.x - (glowW - bullet.width) / 2,
    bullet.y - (glowH - bullet.height) / 2,
    glowW,
    glowH,
    applyAlpha(colors.outer, 72),
    66
  );
  drawCanvasRect(
    bullet.x - bullet.width * 0.4,
    bullet.y - bullet.height * 0.2,
    bullet.width * 1.8,
    bullet.height * 1.4,
    applyAlpha(colors.inner, 116),
    68
  );
  if (family === "beam" || family === "pierce") {
    drawCanvasRect(
      bullet.x + bullet.width * 0.42,
      bullet.y - bullet.height * 0.42,
      max(1, bullet.width * 0.16),
      bullet.height * 1.9,
      applyAlpha(colors.core, 180),
      70
    );
  } else if (family === "spread" || family === "spray") {
    drawCanvasRect(
      bullet.x - bullet.width * 0.55,
      bullet.y + bullet.height * 0.24,
      bullet.width * 0.44,
      bullet.height * 0.24,
      applyAlpha(colors.core, 155),
      70
    );
    drawCanvasRect(
      bullet.x + bullet.width * 1.12,
      bullet.y + bullet.height * 0.24,
      bullet.width * 0.44,
      bullet.height * 0.24,
      applyAlpha(colors.core, 155),
      70
    );
  } else if (family === "missile" || family === "heavy" || family === "bomb") {
    drawCanvasRect(
      bullet.x + bullet.width * 0.24,
      bullet.y + bullet.height * 0.78,
      bullet.width * 0.52,
      bullet.height * 0.42,
      applyAlpha(colors.core, 180),
      70
    );
  }
  drawCanvasRect(bullet.x, bullet.y, bullet.width, bullet.height, colors.outer, 72);
  drawCanvasRect(
    bullet.x + bullet.width * 0.16,
    bullet.y + bullet.height * 0.1,
    bullet.width * 0.68,
    bullet.height * 0.8,
    colors.inner,
    74
  );
  drawCanvasRect(
    bullet.x + bullet.width * 0.28,
    bullet.y + bullet.height * 0.22,
    bullet.width * 0.44,
    bullet.height * 0.42,
    colors.core,
    76
  );
}

function drawParticles() {
  for (const particle of battleState.particles) {
    const fade = 1 - particle.life / particle.ttl;
    const size = max(1, particle.size * fade);
    drawCanvasRect(
      particle.x - size / 2,
      particle.y - size / 2,
      size,
      size,
      applyAlpha(particle.color, 255 * fade),
      80 + particle.z
    );
  }
}

function drawVictoryOverlay() {
  const boxX = ARENA_LEFT + 148;
  const boxY = 232;
  const boxW = LOGICAL_WIDTH - 380;
  const boxH = 172;

  drawCanvasPanel(boxX, boxY, boxW, boxH, "#07161a", 220, "#72ffa8", null, 180);
  drawFrameBox(boxX, boxY, boxW, boxH, 188, "#72ffa8");
  drawCanvasText(boxX + 34, boxY + 38, "Success", 32, "#72ffa8", LEFT, TOP, 270);
  drawCanvasText(boxX + 34, boxY + 84, "Mission Accomplished", 20, "#f4f0d7", LEFT, TOP, 270);
  drawCanvasText(
    boxX + 34,
    boxY + 118,
    "The boss core collapsed and the remaining spawnlings detonated.",
    15,
    "#d8d4b9",
    LEFT,
    TOP,
    270
  );
}

function drawPlayerShip() {
  const player = battleState.player;
  if (player.invulnerable > 0 && frameCount % 6 < 3) {
    return;
  }

  const body = player.weaponType === "default" ? "#a9def9" : WEAPON_TYPES[player.weaponType].color;
  drawCanvasRect(player.x, player.y + 14, player.width, 8, "#6fa4cf", 52);
  drawCanvasRect(player.x + 10, player.y + 8, player.width - 20, 8, body, 54);
  drawCanvasRect(player.x + 20, player.y, player.width - 40, 10, "#d9fbff", 56);
  drawCanvasRect(player.x + player.width / 2 - 3, player.y - 2, 6, 6, "#f4f0d7", 58);
}

function drawOverlay() {
  drawScanlines();
}

function drawScanlines() {
  for (let y = 0; y < LOGICAL_HEIGHT; y += 4) {
    drawCanvasLine(0, y, LOGICAL_WIDTH, y, applyAlpha("#9dd4ff", 5), 1);
  }
}

function getPreviewMetrics(board) {
  const boardWidth =
    board.layout.cols * board.spriteType.cols * board.pixelSize +
    (board.layout.cols - 1) * board.gap +
    BOARD_PADDING * 2;
  const boardHeight =
    board.layout.rows * board.spriteType.rows * board.pixelSize +
    (board.layout.rows - 1) * board.gap +
    BOARD_PADDING * 2;

  return {
    boardWidth,
    boardHeight,
    originX: PREVIEW_STAGE_X,
    originY: PREVIEW_STAGE_Y,
  };
}

// -----------------------------------------------------------------------------
// Low-level drawing and color helpers
// -----------------------------------------------------------------------------
function drawFrameBox(x, y, widthPx, heightPx, z, shade) {
  drawCanvasLine(x, y, x + widthPx, y, shade, 2, z);
  drawCanvasLine(x, y + heightPx, x + widthPx, y + heightPx, shade, 2, z);
  drawCanvasLine(x, y, x, y + heightPx, shade, 2, z);
  drawCanvasLine(x + widthPx, y, x + widthPx, y + heightPx, shade, 2, z);
}

function drawCanvasPanel(x, y, widthPx, heightPx, fillShade, fillAlpha, strokeShade, glowShade, z) {
  drawCanvasRect(x, y, widthPx, heightPx, applyAlpha(fillShade, fillAlpha), z);
  drawCanvasLine(x, y, x + widthPx, y, applyAlpha(strokeShade, 120), 2, z + 1);
  drawCanvasLine(x, y + heightPx, x + widthPx, y + heightPx, applyAlpha(strokeShade, 120), 2, z + 1);
  drawCanvasLine(x, y, x, y + heightPx, applyAlpha(strokeShade, 120), 2, z + 1);
  drawCanvasLine(x + widthPx, y, x + widthPx, y + heightPx, applyAlpha(strokeShade, 120), 2, z + 1);

  if (glowShade) {
    drawCanvasLine(x + 18, y + 18, x + 120, y + 18, applyAlpha(glowShade, 60), 2, z + 2);
    drawCanvasLine(x + 18, y + 18, x + 18, y + 92, applyAlpha(glowShade, 60), 2, z + 2);
    drawCanvasLine(x + widthPx - 18, y + 18, x + widthPx - 120, y + 18, applyAlpha(glowShade, 60), 2, z + 2);
    drawCanvasLine(x + widthPx - 18, y + 18, x + widthPx - 18, y + 92, applyAlpha(glowShade, 60), 2, z + 2);
  }
}

function drawCanvasRect(x, y, widthPx, heightPx, shade, z = 210) {
  noStroke();
  fill(shade);
  rect(x, y, widthPx, heightPx);
}

function drawCanvasCircle(x, y, diameter, shade, z = 210) {
  noStroke();
  fill(shade);
  ellipse(x, y, diameter, diameter);
}

function drawCanvasEllipseOutline(x, y, widthPx, heightPx, shade, weightPx, z = 210, rotationAngle = 0) {
  push();
  translate(x, y);
  rotate(rotationAngle);
  noFill();
  stroke(shade);
  strokeWeight(weightPx);
  ellipse(0, 0, widthPx, heightPx);
  pop();
}

function drawCanvasLine(x1, y1, x2, y2, shade, weightPx, z = 210) {
  stroke(shade);
  strokeWeight(weightPx);
  line(x1, y1, x2, y2);
}

function drawCanvasText(x, y, content, sizePx, shade, xAlign, yAlign, z = 230) {
  push();
  noStroke();
  fill(normalizeTextShade(shade));
  textAlign(xAlign, yAlign);
  textSize(sizePx);
  text(content, x, y);
  pop();
}

function rectsOverlap(ax, ay, aw, ah, bx, by, bw, bh) {
  return ax < bx + bw && ax + aw > bx && ay < by + bh && ay + ah > by;
}

function toWorldX(x) {
  return x;
}

function toWorldY(y) {
  return y;
}

function applyAlpha(shade, alphaValue) {
  return colorToCss(shade, constrain(alphaValue, 0, 255));
}

function shadeColor(shade, multiplier, alphaValue = 255) {
  const c = color(safeColorInput(shade));
  return rgbaString(
    red(c) * multiplier,
    green(c) * multiplier,
    blue(c) * multiplier,
    alphaValue
  );
}

function boostColor(shade, saturationBoost = 1.3, brightnessBoost = 1.05) {
  const c = color(safeColorInput(shade));
  const average = (red(c) + green(c) + blue(c)) / 3;
  const boostedRed = constrain((average + (red(c) - average) * saturationBoost) * brightnessBoost, 0, 255);
  const boostedGreen = constrain((average + (green(c) - average) * saturationBoost) * brightnessBoost, 0, 255);
  const boostedBlue = constrain((average + (blue(c) - average) * saturationBoost) * brightnessBoost, 0, 255);
  return rgbaString(boostedRed, boostedGreen, boostedBlue, 255);
}

function boostHex(shade, saturationBoost = 1.3, brightnessBoost = 1.05) {
  const value = shade.replace("#", "");
  const r = parseInt(value.slice(0, 2), 16);
  const g = parseInt(value.slice(2, 4), 16);
  const b = parseInt(value.slice(4, 6), 16);
  const average = (r + g + b) / 3;
  const boostedRed = constrain((average + (r - average) * saturationBoost) * brightnessBoost, 0, 255);
  const boostedGreen = constrain((average + (g - average) * saturationBoost) * brightnessBoost, 0, 255);
  const boostedBlue = constrain((average + (b - average) * saturationBoost) * brightnessBoost, 0, 255);
  return `rgb(${round(boostedRed)}, ${round(boostedGreen)}, ${round(boostedBlue)})`;
}

function normalizeTextShade(shade) {
  if (typeof shade === "string") {
    return shade;
  }

  if (shade && Array.isArray(shade.levels) && shade.levels.length >= 3) {
    const [r, g, b, a = 255] = shade.levels;
    return rgbaString(r, g, b, a);
  }

  return "#f4f0d7";
}

function colorToCss(shade, alphaOverride = null) {
  if (shade === null || shade === undefined) {
    return alphaOverride === null ? "#f4f0d7" : rgbaString(244, 240, 215, alphaOverride);
  }

  if (typeof shade === "string") {
    if (alphaOverride === null) {
      return shade;
    }
    const c = color(safeColorInput(shade));
    return rgbaString(red(c), green(c), blue(c), alphaOverride);
  }

  if (shade && Array.isArray(shade.levels) && shade.levels.length >= 3) {
    const [r, g, b, a = 255] = shade.levels;
    return rgbaString(r, g, b, alphaOverride === null ? a : alphaOverride);
  }

  return alphaOverride === null ? "#f4f0d7" : rgbaString(244, 240, 215, alphaOverride);
}

function rgbaString(r, g, b, a = 255) {
  return `rgba(${round(constrain(r, 0, 255))}, ${round(constrain(g, 0, 255))}, ${round(constrain(b, 0, 255))}, ${constrain(a, 0, 255) / 255})`;
}

function safeColorInput(shade) {
  if (shade === null || shade === undefined) {
    return "#f4f0d7";
  }

  if (typeof shade === "string") {
    return shade;
  }

  if (shade && Array.isArray(shade.levels) && shade.levels.length >= 3) {
    const [r, g, b, a = 255] = shade.levels;
    return rgbaString(r, g, b, a);
  }

  return "#f4f0d7";
}

function getSpecialProjectileColors(type, phase) {
  const t = frameCount * 0.09 + phase;
  const weapon = getWeaponConfig(type);
  // Every special weapon carries its own small palette. The projectile shader
  // effect just cycles across those colors instead of hard-coding per-weapon
  // branches for every single reward name.
  const palette = Array.isArray(weapon.palette) && weapon.palette.length >= 3
    ? weapon.palette
    : [weapon.color || WEAPON_TYPES.default.color, "#ffffff", "#fff7b1"];

  return {
    outer: mixColors(palette[0], palette[1], 0.5 + 0.5 * sin(t)),
    inner: mixColors(palette[1], palette[2], 0.5 + 0.5 * cos(t * 1.18)),
    core: mixColors(palette[2], "#ffffff", 0.35 + 0.25 * sin(t * 1.6)),
  };
}

function mixColors(shadeA, shadeB, amount) {
  const c = lerpColor(
    color(safeColorInput(shadeA)),
    color(safeColorInput(shadeB)),
    constrain(amount, 0, 1)
  );
  return rgbaString(red(c), green(c), blue(c), alpha(c));
}