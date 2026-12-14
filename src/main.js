import * as THREE from "three";
import "./style.css";
import { createCreature } from "./creature.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import defaultEvents from "./default-events.json";

const map = [
  "###############",
  "#.....#.......#",
  "#.###.#.#####.#",
  "#...#.....#...#",
  "###.#.#####.#.#",
  "#...#..#..#...#",
  "#.#######.#.###",
  "#...#...#.#...#",
  "#.#####.###.#.#",
  "#...#...#.....#",
  "#.###.#######.#",
  "#...#.........#",
  "###############",
];

const tileSize = 3;
const wallHeight = 4;
const clueLocations = [
  {
    x: 5,
    z: 3,
    title: "A carta dobrada",
    text: "“Mãe, fiquei esperando você. Você prometeu que hoje ia me ouvir.”",
    kind: "letter",
  },
  {
    x: 12,
    z: 7,
    title: "A fotografia queimada",
    text: "No verso, uma frase escrita pela mãe: “Ele pediu um abraço. Eu disse que depois.”",
    kind: "photo",
  },
  {
    x: 3,
    z: 9,
    title: "O desenho",
    text: "O menino desenhou a si mesmo no escuro. Atrás dele, uma sombra com os mesmos olhos.",
    kind: "drawing",
  },
  {
    x: 13,
    z: 3,
    title: "A fita gravada",
    text: "“Mãe, sou eu. Eu só queria seu amor. A solidão virou dor. A dor virou ódio. Não me deixe sozinho de novo.”",
    kind: "recorder",
  },
];
const startCell = { x: 1, z: 1 };
const enemyStationaryCell = { x: 3, z: 1 };
let enemySpawnCell = enemyStationaryCell;
const exitCell = { x: 5, z: 7 };
const enemyAuraEnabled = true;
const playMode = new URLSearchParams(window.location.search).get("mode") !== "editor";
const enemyStationary = !playMode;

const viewport = document.querySelector("#viewport");
const overlay = document.querySelector("#overlay");
const overlayTitle = document.querySelector("#overlay-title");
const overlayDescription = document.querySelector("#overlay-description");
const primaryAction = document.querySelector("#primary-action");
const modeLabel = document.querySelector("#mode-label");
const modeSwitch = document.querySelector("#mode-switch");
const subtitle = document.querySelector("#subtitle");
const eventPanel = document.querySelector("#event-panel");
const eventPanelMinimize = document.querySelector("#event-panel-minimize");
const eventPanelRestore = document.querySelector("#event-panel-restore");
const teleportPanel = document.querySelector("#teleport-panel");
const eventMap = document.querySelector("#event-map");
const teleportMap = document.querySelector("#teleport-map");
const teleportStatus = document.querySelector("#teleport-status");
const eventCount = document.querySelector("#event-count");
const eventList = document.querySelector("#event-list");
const eventForm = document.querySelector("#event-form");
const eventNameInput = document.querySelector("#event-name");
const eventFormType = document.querySelector("#event-form-type");
const eventDescriptionInput = document.querySelector("#event-description");
const eventSubtitleInput = document.querySelector("#event-subtitle");
const eventAudioTypeInput = document.querySelector("#event-audio-type");
const eventAudioUrlInput = document.querySelector("#event-audio-url");
const eventAudioCreditInput = document.querySelector("#event-audio-credit");
const eventFormLocation = document.querySelector("#event-form-location");
const eventEditorStatus = document.querySelector("#event-editor-status");
const eventCancelButton = document.querySelector("#event-cancel");
const eventTools = [...document.querySelectorAll("[data-event-type]")];
const soundtrackForm = document.querySelector("#soundtrack-form");
const soundtrackUrlInput = document.querySelector("#soundtrack-url");
const soundtrackCreditInput = document.querySelector("#soundtrack-credit");
const monsterAudioUrlInput = document.querySelector("#monster-audio-url");
const monsterAudioCreditInput = document.querySelector("#monster-audio-credit");
const soundtrackStopButton = document.querySelector("#soundtrack-stop");
const soundtrackStatus = document.querySelector("#soundtrack-status");
const auraReducedInput = document.querySelector("#aura-reduced");
const auraStatus = document.querySelector("#aura-status");
const eventStorageKey = "matter-now-editor-events";
const audioSettingsStorageKey = "matter-now-audio-settings";
const visualSettingsStorageKey = "matter-now-visual-settings";
const legacyMonsterAudioUrls = [
  "/audio/monstro/enderman-sounds.mp3",
  "/audio/monstro/audio-monstro.m4a",
];
const defaultAudioSettings = {
  url: "/audio/trilha-sonora/courten-solitary.mp3",
  credit: "Courten - Solitary (Melody)",
  monsterUrl: "/audio/monstro/audio-monstro.mp3",
  monsterCredit: "Áudio do monstro editado",
};
const legacyYouTubeScreamAudio = [
  { videoId: "ZsM2oOsKVvM", url: "/audio/gritos/grito-de-miedo.mp3" },
  { videoId: "l6nZtFBEPGE", url: "/audio/gritos/scp-096-scream.mp3" },
  { videoId: "b6Zez_B8-qY", url: "/audio/gritos/screams-mix.mp3" },
  { videoId: "TdBNiwpZ6g0", url: "/audio/gritos/screams-mix.mp3" },
];
const audioTypeLabels = {
  whisper: "Sussurro",
  scream: "Grito",
  effect: "Outro efeito sonoro",
};
const activeEventSounds = new Set();
const pendingWhisperTimers = new Set();
const whisperActivationDelayMs = 5000;
let whisperBusyUntil = 0;
let eventSoundGeneration = 0;
const soundtrackAudio = new Audio();
soundtrackAudio.preload = "none";
soundtrackAudio.loop = true;
const monsterAudio = new Audio();
monsterAudio.preload = "none";
monsterAudio.loop = true;
const monsterAudioRadius = 8;
let audioPlaybackEnabled = false;
let audioActivationAttempted = false;
let loadedMonsterAudioUrl = "";
let failedMonsterAudioUrl = "";
let auraReduced = false;
let currentAudioSettings = { ...defaultAudioSettings };

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x040506);
scene.fog = new THREE.Fog(0x040506, 6, 32);

const camera = new THREE.PerspectiveCamera(
  72,
  viewport.clientWidth / viewport.clientHeight,
  0.1,
  90,
);
camera.rotation.order = "YXZ";

const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
renderer.setSize(viewport.clientWidth, viewport.clientHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.9;
viewport.appendChild(renderer.domElement);

const clock = new THREE.Clock();
const keys = new Set();
const clues = [];
const flickeringLights = [];
const plannedEvents = [];
const triggeredEventIds = new Set();
const enemySmoke = [];
const phantoms = new Set();
const script = {};
const lookVector = new THREE.Vector3();
let corraBanner = null;
let whiteScreen = null;
let wallWritingMesh = null;
let collectedClues = 0;
let gameState = "playing";
let pointerLocked = false;
let draggingToLook = false;
let lastPointerX = 0;
let lastPointerY = 0;
let enemy = null;
let enemyAuraMaterial = null;
let enemySmokeLight = null;
let portalLight = null;
let portalMaterial = null;
let portalGlowMaterial = null;
let enemyHead = null;
let enemyTorso = null;
let enemyModelRoot = null;
const enemyArms = [];
const enemyLegs = [];
let enemyAwakened = false;
let enemyTargetCell = null;
let pathRefresh = 0;
let subtitleTimeout = 0;
let activeSubtitleKind = "";
let activeInteractionPrompt = "";
let lastThreatCaption = 0;
let selectedEventType = "jumpscare";
let nextEventId = 1;
let editingEventId = null;
let draftEventLocation = null;

scene.add(new THREE.HemisphereLight(0x48515a, 0x090807, 0.19));

const flashlight = new THREE.SpotLight(0xd8d2ba, 39, 23, Math.PI / 7, 0.42, 1.5);
flashlight.castShadow = true;
flashlight.shadow.mapSize.set(512, 512);
scene.add(flashlight);
scene.add(flashlight.target);

const floorMaterial = new THREE.MeshStandardMaterial({ color: 0x20211f, roughness: 0.96 });
const wallMaterial = new THREE.MeshStandardMaterial({
  color: 0x202220,
  roughness: 0.98,
  metalness: 0.01,
});
const ceilingMaterial = new THREE.MeshStandardMaterial({
  color: 0x101211,
  roughness: 1,
  side: THREE.DoubleSide,
});
wallMaterial.map = createWallTexture();
wallMaterial.color.set(0xffffff);
const wallGeometry = new THREE.BoxGeometry(tileSize, tileSize, wallHeight);
const floorGeometry = new THREE.PlaneGeometry(tileSize, tileSize);

buildLevel();
createAtmosphereLights();
createClues();
createExit();
createEnemy();
createEnemySmoke();
createWallWriting();
createEventEditor();
loadPlannedEvents();
loadAudioSettings();
loadVisualSettings();
renderPlannedEvents();
document.body.classList.toggle("play-mode", playMode);
eventPanel.hidden = playMode;
eventPanelRestore.hidden = true;
teleportPanel.hidden = playMode;
modeLabel.textContent = playMode ? "MODO JOGO" : "MODO EDITOR";
modeSwitch.href = playMode ? "?mode=editor" : "?mode=play";
modeSwitch.textContent = playMode ? "Abrir editor" : "Iniciar jogo";
document.title = playMode ? "Matter Now — Jogo" : "Matter Now — Editor";
if (playMode) {
  resetGame();
} else {
  resetPlayer();
  updateEventEditorMarkers();
}

eventTools.forEach((tool) => {
  tool.addEventListener("click", () => {
    selectedEventType = tool.dataset.eventType;
    eventTools.forEach((candidate) => {
      const selected = candidate === tool;
      candidate.classList.toggle("selected", selected);
      candidate.setAttribute("aria-pressed", String(selected));
    });
  });
});

eventForm.addEventListener("submit", savePlannedEvent);
eventCancelButton.addEventListener("click", closeEventForm);
soundtrackForm.addEventListener("submit", saveAndPlaySoundtrack);
soundtrackStopButton.addEventListener("click", stopSoundtrack);
auraReducedInput.addEventListener("change", saveVisualSettings);
eventPanelMinimize.addEventListener("click", () => {
  eventPanel.hidden = true;
  eventPanelRestore.hidden = false;
});
eventPanelRestore.addEventListener("click", () => {
  eventPanel.hidden = false;
  eventPanelRestore.hidden = true;
});
primaryAction.addEventListener("click", handlePrimaryAction);
document.addEventListener("pointerlockchange", () => {
  const wasLocked = pointerLocked;
  pointerLocked = document.pointerLockElement === renderer.domElement;
  if (wasLocked && !pointerLocked && gameState === "playing") {
    pauseGame();
  }
});
document.addEventListener("pointerlockerror", () => {
  showSubtitle("Clique e arraste o mouse para olhar ao redor.", 3000, "system");
});
renderer.domElement.addEventListener("mousedown", (event) => {
  if (!pointerLocked && gameState === "playing") {
    startAudioPlayback();
    draggingToLook = true;
    lastPointerX = event.clientX;
    lastPointerY = event.clientY;
  }
});
window.addEventListener("mouseup", () => {
  draggingToLook = false;
});
window.addEventListener("mousemove", handleMouseLook);

window.addEventListener("keydown", (event) => {
  if (isEditorInput(event.target)) {
    keys.clear();
    return;
  }
  if (gameState === "playing" && ["KeyW", "KeyA", "KeyS", "KeyD", "Space", "KeyE"].includes(event.code)) {
    startAudioPlayback();
  }
  keys.add(event.code);
  if (event.code === "KeyE" && gameState === "playing") {
    interact();
  }
  if (event.code === "Escape" && gameState === "playing" && !pointerLocked) {
    pauseGame();
  }
  if (["KeyW", "KeyA", "KeyS", "KeyD", "Space"].includes(event.code)) {
    event.preventDefault();
  }
});

window.addEventListener("keyup", (event) => keys.delete(event.code));
window.addEventListener("blur", () => keys.clear());
window.addEventListener("resize", resizeRenderer);

function cellToWorld(x, z) {
  const worldX = (x - (map[0].length - 1) / 2) * tileSize;
  const worldY = (z - (map.length - 1) / 2) * tileSize;
  return [worldX, worldY];
}

function worldToCell(x, z) {
  return {
    x: Math.round(x / tileSize + (map[0].length - 1) / 2),
    z: Math.round(z / tileSize + (map.length - 1) / 2),
  };
}

function isWalkable(x, z) {
  return map[z]?.[x] !== undefined && map[z][x] !== "#";
}

function chooseEnemySpawnCell() {
  const excludedCells = new Set([
    ...clueLocations.map(({ x, z }) => `${x},${z}`),
    `${exitCell.x},${exitCell.z}`,
    ...plannedEvents.map(({ x, z }) => `${x},${z}`),
  ]);
  const [startX, startY] = cellToWorld(startCell.x, startCell.z);
  const startWorldZ = -startY;
  const forwardConeCosine = Math.cos(Math.PI / 4);
  const candidates = [];

  map.forEach((row, z) => {
    [...row].forEach((cell, x) => {
      if (cell !== "." || excludedCells.has(`${x},${z}`)) {
        return;
      }

      const gridDistance = Math.abs(x - startCell.x) + Math.abs(z - startCell.z);
      if (gridDistance < 5) {
        return;
      }

      const [worldX, worldY] = cellToWorld(x, z);
      const deltaX = worldX - startX;
      const deltaZ = -worldY - startWorldZ;
      const distance = Math.hypot(deltaX, deltaZ);
      const facingDot = deltaX / distance;
      if (facingDot > forwardConeCosine) {
        return;
      }

      candidates.push({ x, z });
    });
  });

  if (candidates.length === 0) {
    throw new Error("No suitable walkable cell is available for the monster spawn.");
  }
  return candidates[Math.floor(Math.random() * candidates.length)];
}

function isEditorInput(target) {
  return target instanceof HTMLInputElement
    || target instanceof HTMLTextAreaElement
    || target instanceof HTMLSelectElement
    || (target instanceof HTMLElement && target.isContentEditable);
}

function createWallTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  const context = canvas.getContext("2d");
  context.fillStyle = "#292a27";
  context.fillRect(0, 0, canvas.width, canvas.height);

  for (let index = 0; index < 1400; index += 1) {
    const shade = Math.random() > 0.52 ? 34 : 7;
    const alpha = Math.random() * 0.12;
    context.fillStyle = `rgba(${shade}, ${shade + 2}, ${shade}, ${alpha})`;
    context.fillRect(Math.random() * 256, Math.random() * 256, 1 + Math.random() * 3, 1 + Math.random() * 4);
  }

  for (let index = 0; index < 24; index += 1) {
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    context.beginPath();
    context.moveTo(x, y);
    context.bezierCurveTo(
      x + Math.random() * 18 - 9,
      y + 20,
      x + Math.random() * 16 - 8,
      y + 45,
      x + Math.random() * 12 - 6,
      y + 70,
    );
    context.strokeStyle = `rgba(4, 5, 5, ${0.08 + Math.random() * 0.18})`;
    context.lineWidth = 1 + Math.random() * 3;
    context.stroke();
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function buildLevel() {
  for (let z = 0; z < map.length; z += 1) {
    for (let x = 0; x < map[z].length; x += 1) {
      const [worldX, worldY] = cellToWorld(x, z);
      const floor = new THREE.Mesh(floorGeometry, floorMaterial);
      floor.rotation.x = -Math.PI / 2;
      floor.position.set(worldX, 0, -worldY);
      floor.receiveShadow = true;
      scene.add(floor);

      if (map[z][x] === "#") {
        const wall = new THREE.Mesh(wallGeometry, wallMaterial);
        wall.position.set(worldX, wallHeight / 2, -worldY);
        wall.castShadow = true;
        wall.receiveShadow = true;
        scene.add(wall);
      }
    }
  }

  const ceiling = new THREE.Mesh(
    new THREE.PlaneGeometry(map[0].length * tileSize, map.length * tileSize),
    ceilingMaterial,
  );
  ceiling.rotation.x = Math.PI / 2;
  ceiling.position.y = wallHeight;
  scene.add(ceiling);
}

function createAtmosphereLights() {
  const positions = [
    { x: 7, z: 3 },
    { x: 11, z: 7 },
    { x: 5, z: 9 },
  ];

  positions.forEach((cell, index) => {
    if (!isWalkable(cell.x, cell.z)) {
      return;
    }
    const [x, y] = cellToWorld(cell.x, cell.z);
    const light = new THREE.PointLight(0x80594b, 1.2, 7, 2);
    light.position.set(x, 2.8, -y);
    light.userData.phase = index * 1.7;
    flickeringLights.push(light);
    scene.add(light);
  });
}

function createClues() {
  const materials = {
    paper: new THREE.MeshStandardMaterial({
      color: 0xb9ae8e,
      emissive: 0x17130b,
      roughness: 0.9,
    }),
    photo: new THREE.MeshStandardMaterial({
      color: 0x837a68,
      emissive: 0x100e0a,
      roughness: 0.85,
    }),
    recorder: new THREE.MeshStandardMaterial({
      color: 0x302d28,
      emissive: 0x160c08,
      roughness: 0.7,
      metalness: 0.25,
    }),
  };
  const geometries = {
    letter: new THREE.BoxGeometry(0.52, 0.045, 0.36),
    photo: new THREE.BoxGeometry(0.4, 0.05, 0.32),
    drawing: new THREE.BoxGeometry(0.46, 0.045, 0.38),
    recorder: new THREE.BoxGeometry(0.34, 0.12, 0.24),
  };

  clueLocations.forEach((location, index) => {
    const [x, y] = cellToWorld(location.x, location.z);
    const material = location.kind === "photo" ? materials.photo
      : location.kind === "recorder" ? materials.recorder
        : materials.paper;
    const mesh = new THREE.Mesh(geometries[location.kind], material);
    mesh.position.set(x, location.kind === "recorder" ? 0.16 : 0.12, -y);
    mesh.rotation.y = index * 0.55;
    mesh.castShadow = true;
    scene.add(mesh);

    const glow = new THREE.PointLight(0x9c7951, 0.8, 3.2);
    glow.position.set(x, 0.5, -y);
    scene.add(glow);
    clues.push({ ...location, mesh, glow, collected: false });
  });
}

function createExit() {
  const [x, y] = cellToWorld(exitCell.x, exitCell.z);
  const frame = new THREE.Group();
  const frameMaterial = new THREE.MeshStandardMaterial({
    color: 0xe9f5ff,
    emissive: 0xc3e6ff,
    emissiveIntensity: 1.8,
    roughness: 0.3,
    metalness: 0.05,
  });
  const postGeometry = new THREE.BoxGeometry(0.2, 2.5, 0.35);
  const leftPost = new THREE.Mesh(postGeometry, frameMaterial);
  leftPost.position.set(-0.9, 1.25, 0);
  const rightPost = leftPost.clone();
  rightPost.position.x = 0.9;
  const lintel = new THREE.Mesh(new THREE.BoxGeometry(2, 0.2, 0.35), frameMaterial);
  lintel.position.set(0, 2.5, 0);

  portalGlowMaterial = new THREE.MeshBasicMaterial({
    color: 0xb9e3ff,
    transparent: true,
    opacity: 0.3,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const glow = new THREE.Mesh(new THREE.PlaneGeometry(2.5, 3.2), portalGlowMaterial);
  glow.position.set(0, 1.3, -0.15);
  portalMaterial = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.94,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const portal = new THREE.Mesh(new THREE.PlaneGeometry(1.55, 2.25), portalMaterial);
  portal.position.set(0, 1.22, -0.08);

  frame.add(leftPost, rightPost, lintel, glow, portal);
  frame.position.set(x, 0, -y);
  scene.add(frame);

  portalLight = new THREE.PointLight(0xd8efff, 8, 13, 1.5);
  portalLight.position.set(x, 1.45, -y);
  scene.add(portalLight);
}

function createEnemy() {
  enemy = new THREE.Group();
  const modelContainer = new THREE.Group();
  enemy.add(modelContainer);
  const clothMaterial = createCreatureMaterial("cloth");
  const skinMaterial = createCreatureMaterial("skin");
  const maskMaterial = createCreatureMaterial("mask");
  const creature = createCreature({ clothMaterial, skinMaterial, maskMaterial });
  modelContainer.add(creature.root);
  enemyHead = creature.head;
  enemyTorso = creature.torso;
  enemyArms.push(...creature.arms);
  enemyLegs.push(...creature.legs);

  const loader = new GLTFLoader();
  loader.load(
    new URL("./assets/creature.glb", import.meta.url).href,
    (gltf) => {
      const model = gltf.scene;
      model.updateMatrixWorld(true);
      const bounds = new THREE.Box3().setFromObject(model);
      const size = bounds.getSize(new THREE.Vector3());
      if (!Number.isFinite(size.y) || size.y <= 0) {
        const error = new Error("Creature GLB has no valid vertical size.");
        console.error("Could not use the creature GLB.", error);
        showSubtitle("O modelo 3D da criatura não tem dimensões válidas.", 6000, "system");
        return;
      }

      const center = bounds.getCenter(new THREE.Vector3());
      const scale = 1.85 / size.y;
      model.position.set(-center.x, -bounds.min.y, -center.z);
      model.scale.multiplyScalar(scale);
      const silhouetteMaterial = new THREE.MeshBasicMaterial({
        color: 0x020204,
        side: THREE.DoubleSide,
      });
      model.traverse((object) => {
        if (object.isMesh) {
          object.castShadow = true;
          object.receiveShadow = true;
          object.material = Array.isArray(object.material)
            ? object.material.map(() => silhouetteMaterial)
            : silhouetteMaterial;
        }
      });
      modelContainer.remove(creature.root);
      modelContainer.add(model);
      // Align the imported model's forward direction with the pursuit rotation.
      modelContainer.rotation.y = Math.PI;
      enemyHead = null;
      enemyTorso = null;
      enemyArms.length = 0;
      enemyLegs.length = 0;
      enemyModelRoot = model;
    },
    undefined,
    (error) => {
      console.error("Could not load the creature GLB.", error);
      showSubtitle("Não foi possível carregar o modelo 3D da criatura.", 6000, "system");
    },
  );

  const auraTexture = createAuraTexture();
  enemyAuraMaterial = new THREE.SpriteMaterial({
    map: auraTexture,
    color: 0xff2828,
    transparent: true,
    opacity: 0.92,
    blending: THREE.AdditiveBlending,
    depthTest: false,
    depthWrite: false,
  });
  attachEnemyAura(enemy);

  const [x, y] = cellToWorld(enemySpawnCell.x, enemySpawnCell.z);
  enemy.position.set(x, 0, -y);
  enemy.rotation.y = -Math.PI / 2;
  enemyAwakened = true;
  scene.add(enemy);
}

function createEventEditor() {
  createMapGrid(eventMap, "evento", handleMapTileClick);
  createMapGrid(teleportMap, "teleportar", teleportPlayer);
}

function createMapGrid(container, action, onFloorClick) {
  map.forEach((row, z) => {
    [...row].forEach((cell, x) => {
      const tile = document.createElement("button");
      tile.type = "button";
      tile.className = `event-map-cell ${cell === "#" ? "wall" : "floor"}`;
      tile.setAttribute(
        "aria-label",
        cell === "#" ? "Parede" : `Casa livre: coluna ${x + 1}, linha ${z + 1}`,
      );
      tile.dataset.x = String(x);
      tile.dataset.z = String(z);
      if (cell === ".") {
        tile.setAttribute("aria-label", `Casa livre para ${action}: coluna ${x + 1}, linha ${z + 1}`);
        tile.addEventListener("click", () => onFloorClick(x, z));
      } else {
        tile.disabled = true;
      }
      container.append(tile);
    });
  });
}

function teleportPlayer(x, z) {
  const [worldX, worldZ] = cellToWorld(x, z);
  camera.position.set(worldX, 1.65, -worldZ);
  keys.clear();
  draggingToLook = false;
  updateEventEditorMarkers();
  teleportStatus.textContent = `Jogador na coluna ${x + 1}, linha ${z + 1}.`;
  triggerPlannedEvents();
}

function handleMapTileClick(x, z) {
  if (!eventForm.hidden) {
    eventEditorStatus.textContent = "Salve ou cancele a anotação atual antes de escolher outra casa.";
    return;
  }

  const existingEvent = plannedEvents.find((event) => event.x === x && event.z === z);
  openEventForm(existingEvent ?? {
    id: null,
    x,
    z,
    type: selectedEventType,
    name: "",
    description: "",
  });
}

function openEventForm(event) {
  editingEventId = event.id;
  draftEventLocation = { x: event.x, z: event.z };
  eventNameInput.value = event.name;
  eventFormType.value = event.type;
  eventDescriptionInput.value = event.description;
  eventSubtitleInput.value = event.subtitle || "";
  eventAudioTypeInput.value = event.audioType || "";
  eventAudioUrlInput.value = event.audioUrl || "";
  eventAudioCreditInput.value = event.audioCredit || "";
  eventFormLocation.textContent = `Posição no mapa: coluna ${event.x + 1}, linha ${event.z + 1}`;
  eventForm.querySelector(".event-save").textContent = editingEventId === null
    ? "Salvar evento"
    : "Salvar alterações";
  eventForm.hidden = false;
  eventEditorStatus.textContent = editingEventId === null
    ? "Descreva o evento e salve para registrá-lo."
    : `Editando Evento ${event.id}.`;
  eventNameInput.focus();
}

function closeEventForm() {
  eventForm.hidden = true;
  editingEventId = null;
  draftEventLocation = null;
  eventEditorStatus.textContent = "";
}

function savePlannedEvent(event) {
  event.preventDefault();
  const name = eventNameInput.value.trim();
  const description = eventDescriptionInput.value.trim();
  const subtitleText = eventSubtitleInput.value.trim();
  const audioType = eventAudioTypeInput.value;
  const audioUrl = eventAudioUrlInput.value.trim();
  const audioCredit = eventAudioCreditInput.value.trim();
  if (!name || !description || !draftEventLocation) {
    eventEditorStatus.textContent = "Preencha o nome e a descrição antes de salvar.";
    return;
  }
  if (audioUrl) {
    if (!audioType) {
      eventEditorStatus.textContent = "Escolha se o áudio é um sussurro, grito ou outro efeito.";
      return;
    }
    try {
      resolveAudioUrl(audioUrl);
    } catch (error) {
      eventEditorStatus.textContent = error.message;
      return;
    }
  } else if (audioType) {
    eventEditorStatus.textContent = "Cole um link de áudio ou selecione “Sem áudio”.";
    return;
  }

  let savedEvent;
  if (editingEventId === null) {
    savedEvent = {
      id: nextEventId,
      ...draftEventLocation,
      type: eventFormType.value,
      name,
      description,
      subtitle: subtitleText,
      audioType,
      audioUrl,
      audioCredit,
    };
    plannedEvents.push(savedEvent);
    nextEventId += 1;
  } else {
    savedEvent = plannedEvents.find((item) => item.id === editingEventId);
    if (!savedEvent) {
      eventEditorStatus.textContent = "Esse evento não está mais na lista. Feche e escolha outra casa.";
      return;
    }
    Object.assign(savedEvent, {
      type: eventFormType.value,
      name,
      description,
      subtitle: subtitleText,
      audioType,
      audioUrl,
      audioCredit,
    });
  }

  triggeredEventIds.delete(savedEvent.id);
  const savedName = `Evento ${savedEvent.id}`;
  renderPlannedEvents();
  closeEventForm();
  eventEditorStatus.textContent = `${savedName} salvo.`;
  persistPlannedEvents();
}

function deletePlannedEvent(id) {
  const index = plannedEvents.findIndex((event) => event.id === id);
  if (index < 0) {
    eventEditorStatus.textContent = `Evento ${id} já foi removido.`;
    return;
  }
  plannedEvents.splice(index, 1);
  triggeredEventIds.delete(id);
  if (editingEventId === id) {
    closeEventForm();
  }
  renderPlannedEvents();
  eventEditorStatus.textContent = `Evento ${id} removido.`;
  persistPlannedEvents();
}

function loadPlannedEvents() {
  try {
    const storedEvents = window.localStorage.getItem(eventStorageKey);
    const parsedEvents = JSON.parse(storedEvents ?? JSON.stringify(defaultEvents));
    const validEvents = Array.isArray(parsedEvents) && parsedEvents.every((event) => (
      Number.isInteger(event.id)
      && event.id > 0
      && isWalkable(event.x, event.z)
      && ["jumpscare", "terror"].includes(event.type)
      && typeof event.name === "string"
      && typeof event.description === "string"
      && (event.subtitle === undefined || typeof event.subtitle === "string")
      && (event.audioType === undefined || ["", ...Object.keys(audioTypeLabels)].includes(event.audioType))
      && (event.audioUrl === undefined || typeof event.audioUrl === "string")
      && (event.audioCredit === undefined || typeof event.audioCredit === "string")
    ));
    if (!validEvents) {
      throw new Error("Saved event data has an invalid shape.");
    }
    let migratedAudioCount = 0;
    let removedAudioCount = 0;
    parsedEvents.forEach((event) => {
      if (typeof event.subtitle !== "string") {
        event.subtitle = "";
      }
      if (typeof event.audioUrl !== "string") {
        event.audioUrl = "";
      }
      if (typeof event.audioType !== "string") {
        event.audioType = "";
      }
      if (typeof event.audioCredit !== "string") {
        event.audioCredit = "";
      }
      if (isYouTubePage(event.audioUrl)) {
        const replacement = legacyYouTubeScreamAudio.find((audio) => event.audioUrl.includes(audio.videoId));
        event.audioUrl = replacement ? replacement.url : "";
        if (replacement) {
          event.audioType = event.audioType || "scream";
        } else {
          event.audioType = "";
          event.audioCredit = "";
          removedAudioCount += 1;
        }
        migratedAudioCount += 1;
      }
      plannedEvents.push(event);
    });
    nextEventId = plannedEvents.reduce((nextId, event) => Math.max(nextId, event.id + 1), 1);
    if (migratedAudioCount > 0) {
      persistPlannedEvents();
      eventEditorStatus.textContent = removedAudioCount > 0
        ? "Links de vídeo removidos das anotações; os sons sem arquivo local foram retirados."
        : "Links de vídeo substituídos pelos arquivos MP3 locais.";
    }
  } catch (error) {
    console.error("Could not load saved editor events.", error);
    eventEditorStatus.textContent = "Não foi possível carregar as anotações salvas neste navegador.";
  }
}

function persistPlannedEvents() {
  try {
    window.localStorage.setItem(eventStorageKey, JSON.stringify(plannedEvents));
  } catch (error) {
    console.error("Could not save editor events.", error);
    eventEditorStatus.textContent = "Não foi possível salvar neste navegador. Suas anotações ficam nesta página até ela ser fechada.";
  }
}

function loadAudioSettings() {
  try {
    const storedSettings = window.localStorage.getItem(audioSettingsStorageKey);
    let migratedMonsterAudio = false;
    if (storedSettings !== null) {
      const settings = JSON.parse(storedSettings);
      if (
        settings === null
        || typeof settings.url !== "string"
        || typeof settings.credit !== "string"
        || (settings.monsterUrl !== undefined && typeof settings.monsterUrl !== "string")
        || (settings.monsterCredit !== undefined && typeof settings.monsterCredit !== "string")
      ) {
        throw new Error("Saved soundtrack settings have an invalid shape.");
      }
      migratedMonsterAudio = legacyMonsterAudioUrls.some((url) => (
        settings.monsterUrl === url || settings.monsterUrl?.endsWith(url)
      ));
      currentAudioSettings = {
        url: settings.url,
        credit: settings.credit,
        monsterUrl: settings.monsterUrl === undefined || migratedMonsterAudio
          ? defaultAudioSettings.monsterUrl
          : settings.monsterUrl,
        monsterCredit: settings.monsterCredit === undefined || migratedMonsterAudio
          ? defaultAudioSettings.monsterCredit
          : settings.monsterCredit,
      };
    }
    const hadYouTubeLink = [
      currentAudioSettings.url,
      currentAudioSettings.monsterUrl,
    ].some(isYouTubePage);
    if (isYouTubePage(currentAudioSettings.url)) {
      currentAudioSettings.url = defaultAudioSettings.url;
      currentAudioSettings.credit = defaultAudioSettings.credit;
    }
    if (isYouTubePage(currentAudioSettings.monsterUrl)) {
      currentAudioSettings.monsterUrl = defaultAudioSettings.monsterUrl;
      currentAudioSettings.monsterCredit = defaultAudioSettings.monsterCredit;
    }
    if (hadYouTubeLink || migratedMonsterAudio) {
      window.localStorage.setItem(
        audioSettingsStorageKey,
        JSON.stringify(currentAudioSettings),
      );
    }
    soundtrackUrlInput.value = currentAudioSettings.url;
    soundtrackCreditInput.value = currentAudioSettings.credit;
    monsterAudioUrlInput.value = currentAudioSettings.monsterUrl;
    monsterAudioCreditInput.value = currentAudioSettings.monsterCredit;
    if (hadYouTubeLink) {
      soundtrackStatus.textContent = "As fontes antigas foram trocadas pelos áudios locais. O áudio inicia no primeiro movimento.";
    } else if (migratedMonsterAudio) {
      soundtrackStatus.textContent = "O som antigo do monstro foi trocado pela versão editada.";
    } else if (currentAudioSettings.url || currentAudioSettings.monsterUrl) {
      soundtrackStatus.textContent = "Áudios prontos. Mova o jogador ou clique em “Salvar e iniciar áudio”.";
    }
  } catch (error) {
    console.error("Could not load saved soundtrack settings.", error);
    soundtrackStatus.textContent = "Não foi possível carregar as configurações da trilha salvas.";
  }
}

function loadVisualSettings() {
  try {
    auraReduced = window.localStorage.getItem(visualSettingsStorageKey) === "reduced";
    auraReducedInput.checked = auraReduced;
    auraStatus.textContent = auraReduced
      ? "Aura vermelha reduzida."
      : "Aura vermelha padrão.";
  } catch (error) {
    console.error("Could not load visual settings.", error);
    auraStatus.textContent = "Não foi possível carregar a opção visual salva.";
  }
}

function saveVisualSettings() {
  auraReduced = auraReducedInput.checked;
  auraStatus.textContent = auraReduced
    ? "Aura vermelha reduzida."
    : "Aura vermelha padrão.";
  try {
    window.localStorage.setItem(visualSettingsStorageKey, auraReduced ? "reduced" : "standard");
  } catch (error) {
    console.error("Could not save visual settings.", error);
    auraStatus.textContent = "A opção mudou, mas não foi possível salvá-la neste navegador.";
  }
}

function saveAndPlaySoundtrack(event) {
  event.preventDefault();
  const source = soundtrackUrlInput.value.trim();
  const credit = soundtrackCreditInput.value.trim();
  const monsterSource = monsterAudioUrlInput.value.trim();
  const monsterCredit = monsterAudioCreditInput.value.trim();
  if (!source && !monsterSource) {
    soundtrackStatus.textContent = "Informe um caminho ou link direto de áudio para salvar.";
    return;
  }

  try {
    [source, monsterSource].filter(Boolean).forEach((audioSource) => {
      resolveAudioUrl(audioSource);
    });
  } catch (error) {
    soundtrackStatus.textContent = error.message;
    return;
  }

  const settings = {
    url: source,
    credit,
    monsterUrl: monsterSource,
    monsterCredit,
  };
  try {
    window.localStorage.setItem(
      audioSettingsStorageKey,
      JSON.stringify(settings),
    );
  } catch (error) {
    console.error("Could not save soundtrack settings.", error);
    soundtrackStatus.textContent = "Não foi possível salvar as configurações da trilha neste navegador.";
    return;
  }

  currentAudioSettings = settings;
  audioPlaybackEnabled = true;
  audioActivationAttempted = true;
  monsterAudio.pause();
  loadedMonsterAudioUrl = "";
  failedMonsterAudioUrl = "";
  if (source) {
    playMainTrack(source, credit);
  } else if (monsterSource) {
    soundtrackAudio.pause();
    soundtrackStatus.textContent = "Som do monstro salvo; a trilha principal ainda não foi configurada.";
  }
  updateMonsterProximityAudio();
}

function startAudioPlayback() {
  if (audioActivationAttempted) {
    return;
  }
  audioActivationAttempted = true;
  audioPlaybackEnabled = true;
  if (currentAudioSettings.url) {
    playMainTrack(currentAudioSettings.url, currentAudioSettings.credit);
  }
  updateMonsterProximityAudio();
}

function stopSoundtrack() {
  soundtrackAudio.pause();
  if (soundtrackAudio.src) {
    soundtrackAudio.currentTime = 0;
  }
  monsterAudio.pause();
  if (monsterAudio.src) {
    monsterAudio.currentTime = 0;
  }
  stopAllEventSounds();
  audioPlaybackEnabled = false;
  audioActivationAttempted = true;
  soundtrackStatus.textContent = "Áudios parados.";
}

function resolveAudioUrl(source) {
  if (isYouTubePage(source)) {
    throw new Error("Links de páginas do YouTube não podem tocar como áudio. Use um arquivo MP3, OGG ou WAV, ou um link direto para áudio.");
  }
  let audioUrl;
  try {
    audioUrl = new URL(source, window.location.href);
  } catch {
    throw new Error("Informe um caminho de áudio ou um link HTTP/HTTPS válido.");
  }
  if (!["http:", "https:"].includes(audioUrl.protocol)) {
    throw new Error("Os áudios precisam usar um caminho local ou um link HTTP/HTTPS.");
  }
  return audioUrl.href;
}

function isYouTubePage(source) {
  try {
    const host = new URL(source, window.location.href).hostname.toLowerCase().replace(/^www\./, "");
    return host === "youtu.be"
      || host === "youtube.com"
      || host.endsWith(".youtube.com")
      || host === "youtube-nocookie.com";
  } catch {
    return false;
  }
}

function playMainTrack(source, credit = "") {
  if (!source) {
    return;
  }

  let audioUrl;
  try {
    audioUrl = resolveAudioUrl(source);
  } catch (error) {
    soundtrackStatus.textContent = error.message;
    return;
  }
  soundtrackAudio.src = audioUrl;
  soundtrackAudio.load();
  soundtrackAudio.play().then(() => {
    soundtrackStatus.textContent = credit
      ? `Trilha principal tocando · Crédito: ${credit}`
      : "Trilha principal tocando.";
  }).catch((error) => {
    console.error("Could not play the background soundtrack.", error);
    soundtrackStatus.textContent = "Não foi possível tocar a trilha. Confira se o link aponta diretamente para um arquivo de áudio.";
  });
}

function stopMainTrackAtChaseEvent() {
  soundtrackAudio.pause();
  if (soundtrackAudio.src) {
    soundtrackAudio.currentTime = 0;
  }
  soundtrackStatus.textContent = "Trilha principal pausada no evento de correr até a porta.";
}

function updateMonsterProximityAudio() {
  const nearMonster = (gameState === "playing" || gameState === "lost")
    && audioPlaybackEnabled
    && Boolean(currentAudioSettings.monsterUrl)
    && distanceTo(enemy.position, camera.position) <= monsterAudioRadius;
  if (!nearMonster) {
    if (!monsterAudio.paused) {
      monsterAudio.pause();
      monsterAudio.currentTime = 0;
    }
    return;
  }
  if (!monsterAudio.paused) {
    return;
  }

  let audioUrl;
  try {
    audioUrl = resolveAudioUrl(currentAudioSettings.monsterUrl);
  } catch (error) {
    reportAudioFailure("monster", error);
    return;
  }
  if (loadedMonsterAudioUrl !== audioUrl) {
    monsterAudio.src = audioUrl;
    monsterAudio.load();
    loadedMonsterAudioUrl = audioUrl;
    failedMonsterAudioUrl = "";
  }
  if (failedMonsterAudioUrl === audioUrl) {
    return;
  }
  monsterAudio.play().catch((error) => {
    failedMonsterAudioUrl = audioUrl;
    reportAudioFailure("monster", error);
  });
}

function isWhisperEvent(event) {
  if (event.audioType === "whisper") {
    return true;
  }
  if (event.audioType) {
    return false;
  }
  const text = `${event.name} ${event.description}`.toLowerCase();
  return text.includes("sussurr") || text.includes("susurr");
}

function stopAllEventSounds() {
  eventSoundGeneration += 1;
  pendingWhisperTimers.forEach((timer) => clearTimeout(timer));
  pendingWhisperTimers.clear();
  activeEventSounds.forEach((sound) => {
    sound.pause();
  });
  activeEventSounds.clear();
  whisperBusyUntil = 0;
}

function startEventSound(event, audioUrl) {
  const generation = eventSoundGeneration;
  const sound = new Audio(audioUrl);
  sound.preload = "auto";
  activeEventSounds.add(sound);

  let released = false;
  const release = () => {
    if (released) {
      return;
    }
    released = true;
    activeEventSounds.delete(sound);
  };
  sound.addEventListener("ended", release, { once: true });
  sound.addEventListener("error", release, { once: true });
  sound.play().then(() => {
    if (generation === eventSoundGeneration) {
      eventEditorStatus.textContent = `Áudio do Evento ${event.id} tocando.`;
    }
  }).catch((error) => {
    release();
    if (generation === eventSoundGeneration) {
      reportAudioFailure("event", error, event.id);
    }
  });
  return sound;
}

function playEventAudio(event) {
  if (!event.audioUrl) {
    return;
  }

  let audioUrl;
  try {
    audioUrl = resolveAudioUrl(event.audioUrl);
  } catch (error) {
    reportAudioFailure("event", error, event.id);
    return;
  }

  if (!isWhisperEvent(event)) {
    startEventSound(event, audioUrl);
    return;
  }

  const now = performance.now();
  const startAt = Math.max(now + whisperActivationDelayMs, whisperBusyUntil);
  whisperBusyUntil = startAt + whisperActivationDelayMs;
  const timer = window.setTimeout(() => {
    pendingWhisperTimers.delete(timer);
    if (!audioPlaybackEnabled) {
      return;
    }
    const generation = eventSoundGeneration;
    const sound = startEventSound(event, audioUrl);
    sound.addEventListener("loadedmetadata", () => {
      if (generation === eventSoundGeneration && Number.isFinite(sound.duration)) {
        whisperBusyUntil = Math.max(whisperBusyUntil, performance.now() + sound.duration * 1000);
      }
    });
  }, startAt - now);
  pendingWhisperTimers.add(timer);
}

function reportAudioFailure(role, error, eventId = 0) {
  console.error(`Could not play ${role} audio.`, error);
  const message = role === "event"
    ? `Não foi possível tocar o áudio do Evento ${eventId}. Confira o caminho ou link direto do arquivo.`
    : "Não foi possível tocar o som do monstro. Confira o caminho ou link direto do arquivo.";
  if (role === "event") {
    eventEditorStatus.textContent = message;
    showSubtitle(message, 5000, "system");
  } else {
    soundtrackStatus.textContent = message;
  }
}

function renderPlannedEvents() {
  [eventMap, teleportMap].forEach((container) => {
    container.querySelectorAll(".event-marker").forEach((marker) => marker.remove());
    plannedEvents.forEach((event) => {
      const tile = container.querySelector(`[data-x="${event.x}"][data-z="${event.z}"]`);
      if (!tile) {
        return;
      }
      const marker = document.createElement("span");
      marker.className = `event-marker ${event.type}`;
      marker.textContent = String(event.id);
      marker.setAttribute("aria-label", `Evento ${event.id}: ${event.name}`);
      tile.append(marker);
    });
  });
  eventCount.textContent = `${plannedEvents.length} evento${plannedEvents.length === 1 ? "" : "s"} marcado${plannedEvents.length === 1 ? "" : "s"}`;
  eventList.replaceChildren();
  if (plannedEvents.length === 0) {
    const emptyMessage = document.createElement("p");
    emptyMessage.className = "event-list-empty";
    emptyMessage.textContent = "Ainda não há eventos. Clique em uma casa livre para começar.";
    eventList.append(emptyMessage);
    return;
  }

  plannedEvents.forEach((event) => {
    const card = document.createElement("article");
    card.className = `event-card ${event.type}`;
    const heading = document.createElement("h4");
    heading.textContent = `Evento ${event.id}: ${event.name}`;
    const details = document.createElement("p");
    details.className = "event-card-meta";
    details.textContent = `${event.type === "jumpscare" ? "Jumpscare" : "Evento de terror"} · coluna ${event.x + 1}, linha ${event.z + 1}`;
    const description = document.createElement("p");
    description.className = "event-card-description";
    description.textContent = event.description;
    const caption = document.createElement("p");
    caption.className = "event-card-caption";
    caption.textContent = `Legenda ao ativar: ${getEventCaption(event)}`;
    const audioDetails = [];
    if (event.audioType) {
      audioDetails.push(`Tipo de áudio: ${audioTypeLabels[event.audioType]}`);
    }
    if (event.audioUrl) {
      audioDetails.push(`Áudio: ${event.audioUrl}`);
    }
    if (event.audioCredit) {
      audioDetails.push(`Crédito: ${event.audioCredit}`);
    }
    const audio = document.createElement("p");
    audio.className = "event-card-audio";
    audio.textContent = audioDetails.join(" · ");
    const actions = document.createElement("div");
    actions.className = "event-card-actions";
    const editButton = document.createElement("button");
    editButton.type = "button";
    editButton.className = "event-edit";
    editButton.textContent = "Editar";
    editButton.setAttribute("aria-label", `Editar Evento ${event.id}`);
    editButton.addEventListener("click", () => {
      if (!eventForm.hidden) {
        eventEditorStatus.textContent = "Salve ou cancele a anotação atual antes de editar outra.";
        return;
      }
      openEventForm(event);
    });
    const deleteButton = document.createElement("button");
    deleteButton.type = "button";
    deleteButton.className = "event-delete";
    deleteButton.textContent = "Remover";
    deleteButton.setAttribute("aria-label", `Remover Evento ${event.id}`);
    deleteButton.addEventListener("click", () => deletePlannedEvent(event.id));
    actions.append(editButton, deleteButton);
    card.append(heading, details, description, caption);
    if (audioDetails.length > 0) {
      card.append(audio);
    }
    card.append(actions);
    eventList.append(card);
  });
}

function updateEventEditorMarkers() {
  const playerCell = worldToCell(camera.position.x, -camera.position.z);
  const enemyCell = worldToCell(enemy.position.x, -enemy.position.z);
  [eventMap, teleportMap].forEach((container) => {
    updateMapOccupant(container, playerCell, "player-marker", "P", "Jogador");
    updateMapOccupant(container, enemyCell, "monster-marker", "M", "Monstro parado");
    updateMapOccupant(container, exitCell, "door-marker", "D", "Porta branca");
  });
}

function updateMapOccupant(container, cell, className, text, label) {
  const tile = container.querySelector(`[data-x="${cell.x}"][data-z="${cell.z}"]`);
  const currentMarker = container.querySelector(`.${className}`);
  if (currentMarker?.parentElement === tile) {
    return;
  }
  currentMarker?.remove();
  if (!tile) {
    return;
  }

  const marker = document.createElement("span");
  marker.className = `editor-occupant ${className}`;
  marker.textContent = text;
  marker.setAttribute("aria-label", label);
  tile.append(marker);
}

function triggerPlannedEvents() {
  const playerCell = worldToCell(camera.position.x, -camera.position.z);
  const event = plannedEvents.find((candidate) => (
    candidate.x === playerCell.x
    && candidate.z === playerCell.z
    && !triggeredEventIds.has(candidate.id)
  ));
  if (!event) {
    return;
  }

  if (scriptedEventHandlers[event.id]) {
    if (scriptedEventHandlers[event.id](event) === false) {
      return;
    }
    triggeredEventIds.add(event.id);
    return;
  }

  triggeredEventIds.add(event.id);
  showSubtitle(getEventCaption(event), 6000, "event");
  playEventAudio(event);
}

function findEvent(id) {
  return plannedEvents.find((event) => event.id === id);
}

function cellPosition(x, z, y = 0) {
  const [worldX, worldY] = cellToWorld(x, z);
  return new THREE.Vector3(worldX, y, -worldY);
}

function spawnPhantom(position) {
  const phantom = new THREE.Group();
  phantom.add(enemy.children[0].clone(true));
  attachEnemyAura(phantom);
  phantom.position.copy(position);
  scene.add(phantom);
  phantoms.add(phantom);
  facePlayer(phantom);
  return phantom;
}

function attachEnemyAura(target) {
  if (!enemyAuraEnabled || !enemyAuraMaterial) {
    return;
  }
  const aura = new THREE.Sprite(enemyAuraMaterial);
  aura.position.y = 1.65;
  aura.scale.set(7.5, 7.5, 1);
  aura.renderOrder = 10;
  target.add(aura);
}

function removePhantom(phantom) {
  if (phantom) {
    scene.remove(phantom);
    phantoms.delete(phantom);
  }
}

function facePlayer(object) {
  const deltaX = camera.position.x - object.position.x;
  const deltaZ = camera.position.z - object.position.z;
  object.rotation.y = Math.atan2(-deltaX, -deltaZ);
}

function playerLooksAt(position) {
  camera.getWorldDirection(lookVector);
  lookVector.y = 0;
  lookVector.normalize();
  const toTarget = new THREE.Vector3(
    position.x - camera.position.x,
    0,
    position.z - camera.position.z,
  );
  if (toTarget.length() < 0.001) {
    return 1;
  }
  return lookVector.dot(toTarget.normalize());
}

function playEventSoundAndCaption(id, caption) {
  const event = findEvent(id);
  if (!event) {
    return;
  }
  triggeredEventIds.add(id);
  showSubtitle(caption ?? getEventCaption(event), 5000, "event");
  playEventAudio(event);
}

function ensureOverlayElements() {
  if (!corraBanner) {
    corraBanner = document.createElement("div");
    corraBanner.textContent = "CORRA";
    Object.assign(corraBanner.style, {
      position: "fixed",
      inset: "0",
      display: "none",
      alignItems: "center",
      justifyContent: "center",
      fontSize: "min(22vw, 220px)",
      fontWeight: "900",
      letterSpacing: "0.12em",
      color: "#b30000",
      textShadow: "0 0 24px #ff0000, 0 0 4px #000",
      pointerEvents: "none",
      zIndex: "40",
      fontFamily: "Georgia, serif",
      transition: "opacity 0.6s",
    });
    document.body.append(corraBanner);
  }
  if (!whiteScreen) {
    whiteScreen = document.createElement("div");
    Object.assign(whiteScreen.style, {
      position: "fixed",
      inset: "0",
      background: "#fff",
      opacity: "0",
      pointerEvents: "none",
      zIndex: "45",
      transition: "opacity 2.5s",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      color: "#555",
      fontSize: "28px",
      fontFamily: "Georgia, serif",
    });
    document.body.append(whiteScreen);
  }
}

function createWallWriting() {
  const canvas = document.createElement("canvas");
  canvas.width = 1024;
  canvas.height = 512;
  const context = canvas.getContext("2d");
  context.fillStyle = "rgba(120, 0, 0, 0.92)";
  context.font = "bold italic 92px Georgia, serif";
  context.textAlign = "center";
  context.shadowColor = "#300";
  context.shadowBlur = 18;
  context.translate(512, 256);
  context.rotate(-0.04);
  context.fillText("VOCÊ NUNCA", 0, -60);
  context.fillText("OLHOU PRA MIM", 0, 70);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  wallWritingMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(2.8, 1.4),
    new THREE.MeshBasicMaterial({ map: texture, transparent: true }),
  );
  const wall = cellPosition(4, 11, 2.1);
  wallWritingMesh.position.set(wall.x - tileSize / 2 - 0.02, 2.1, wall.z);
  wallWritingMesh.rotation.y = -Math.PI / 2;
  wallWritingMesh.visible = false;
  scene.add(wallWritingMesh);
}

const scriptedEventHandlers = {
  1: (event) => {
    const phantom = spawnPhantom(cellPosition(5, 1));
    showSubtitle(getEventCaption(event), 6000, "event");
    playEventAudio(event);
    window.setTimeout(() => removePhantom(phantom), 9000);
  },
  2: () => false,
  13: () => false,
  12: (event) => {
    if (event.subtitle) {
      showSubtitle(event.subtitle, 3000, "event");
    }
    const phantom = spawnPhantom(cellPosition(7, 1));
    script.dash = {
      phantom,
      path: [cellPosition(7, 1), cellPosition(7, 3), cellPosition(8, 5)],
      index: 1,
    };
    playEventSoundAndCaption(2);
    playEventAudio(event);
    window.setTimeout(() => {
      const thirteen = findEvent(13);
      if (thirteen) {
        triggeredEventIds.add(13);
        showSubtitle(thirteen.subtitle || getEventCaption(thirteen), 3500, "event");
      }
    }, 700);
  },
  4: (event) => {
    if (collectedClues < clueLocations.length) {
      return false;
    }
    stopMainTrackAtChaseEvent();
    ensureOverlayElements();
    corraBanner.style.display = "flex";
    corraBanner.style.opacity = "1";
    window.setTimeout(() => { corraBanner.style.opacity = "0"; }, 2200);
    window.setTimeout(() => { corraBanner.style.display = "none"; }, 2900);
    script.chase = { event, musicStarted: false };
    enemyAwakened = true;
  },
  5: () => false,
  6: (event) => {
    showSubtitle(event.subtitle || "Não olhe para trás.", 5000, "event");
    playEventAudio(event);
    script.chain = { phase: "armed" };
  },
  7: () => false,
  8: () => false,
  14: (event) => {
    if (wallWritingMesh) {
      wallWritingMesh.visible = true;
    }
    if (event.subtitle) {
      showSubtitle(event.subtitle, 4000, "event");
    }
    playEventAudio(event);
  },
};

function resetEventScripts() {
  [...phantoms].forEach(removePhantom);
  Object.keys(script).forEach((key) => delete script[key]);
  if (wallWritingMesh) {
    wallWritingMesh.visible = false;
  }
  if (corraBanner) {
    corraBanner.style.display = "none";
  }
  if (whiteScreen) {
    whiteScreen.style.opacity = "0";
    whiteScreen.textContent = "";
  }
  document.querySelector("#good-ending-choice")?.remove();
  if (playMode && findEvent(5)) {
    script.ambush = { phantom: spawnPhantom(cellPosition(3, 11)), rushing: false };
  }
}

function updateEventScripts(delta) {
  const playerCell = worldToCell(camera.position.x, -camera.position.z);

  if (script.dash) {
    const { phantom, path } = script.dash;
    const target = path[script.dash.index];
    const step = target.clone().sub(phantom.position);
    const move = 14 * delta;
    if (step.length() <= move) {
      phantom.position.copy(target);
      script.dash.index += 1;
      if (script.dash.index >= path.length) {
        removePhantom(phantom);
        delete script.dash;
      }
    } else {
      step.normalize();
      phantom.position.addScaledVector(step, move);
      phantom.rotation.y = Math.atan2(-step.x, -step.z);
    }
  }

  if (script.ambush) {
    const { phantom } = script.ambush;
    const distance = distanceTo(phantom.position, camera.position);
    if (!script.ambush.rushing) {
      facePlayer(phantom);
      if (distance < 4.8) {
        script.ambush.rushing = true;
        playEventSoundAndCaption(5);
      }
    } else {
      const toPlayer = new THREE.Vector3(
        camera.position.x - phantom.position.x,
        0,
        camera.position.z - phantom.position.z,
      );
      if (toPlayer.length() < 0.9) {
        removePhantom(phantom);
        delete script.ambush;
      } else {
        phantom.position.addScaledVector(toPlayer.normalize(), 11 * delta);
        facePlayer(phantom);
      }
    }
  }

  if (script.chain && findEvent(7)) {
    const spot = cellPosition(13, 3);
    const looking = playerLooksAt(spot);
    if (script.chain.phase === "armed" && looking < 0.2) {
      script.chain.phase = "hidden";
      script.chain.phantom = spawnPhantom(spot);
    } else if (script.chain.phase === "hidden") {
      facePlayer(script.chain.phantom);
      if (looking > 0.8) {
        script.chain.phase = "done";
        playEventSoundAndCaption(7);
        const phantom = script.chain.phantom;
        window.setTimeout(() => removePhantom(phantom), 1600);
      }
    }
  }

  if (script.chase) {
    if (!script.chase.musicStarted && playerLooksAt(enemy.position) > 0.6) {
      script.chase.musicStarted = true;
      playEventAudio(script.chase.event);
    }
  }

  const eight = findEvent(8);
  if (eight && !triggeredEventIds.has(8) && playerCell.x === eight.x && playerCell.z === eight.z) {
    const moving = ["KeyW", "KeyA", "KeyS", "KeyD"].some((key) => keys.has(key));
    script.stillTime = moving ? 0 : (script.stillTime ?? 0) + delta;
    if (script.stillTime > 4) {
      startGoodEndingChoice(eight);
    }
  } else {
    script.stillTime = 0;
  }
}

function isEnemyHeldByScript() {
  return Boolean(script.goodEnding);
}

function startGoodEndingChoice(event) {
  triggeredEventIds.add(8);
  script.goodEnding = true;
  camera.getWorldDirection(lookVector);
  lookVector.y = 0;
  lookVector.normalize();
  const behind = camera.position.clone().addScaledVector(lookVector, -1.6);
  behind.y = 0;
  const phantom = spawnPhantom(behind);
  showSubtitle(event.subtitle || "…me dê uma… oportunidade…", 4500, "event");
  playEventAudio(event);
  window.setTimeout(() => {
    if (gameState !== "playing") {
      return;
    }
    gameState = "ending";
    if (pointerLocked) {
      document.exitPointerLock();
    }
    const choice = document.createElement("div");
    choice.id = "good-ending-choice";
    Object.assign(choice.style, {
      position: "fixed",
      left: "50%",
      bottom: "14%",
      transform: "translateX(-50%)",
      display: "flex",
      gap: "16px",
      zIndex: "42",
    });
    const door = document.createElement("button");
    door.type = "button";
    door.textContent = "Entrar pela porta";
    const stay = document.createElement("button");
    stay.type = "button";
    stay.textContent = "Chegar perto da criatura";
    choice.append(door, stay);
    document.body.append(choice);
    door.addEventListener("click", () => {
      choice.remove();
      removePhantom(phantom);
      script.goodEnding = false;
      startEndingSequence();
    });
    stay.addEventListener("click", () => {
      choice.remove();
      ensureOverlayElements();
      whiteScreen.style.opacity = "1";
      window.setTimeout(() => {
        whiteScreen.textContent = "“Mãe… eu te amo.”";
      }, 2600);
      window.setTimeout(() => {
        whiteScreen.style.opacity = "0";
        removePhantom(phantom);
        gameState = "ended";
        showOverlay(
          "Final bom",
          "Você não fugiu. Pela primeira vez, você olhou para ele. E, no meio da luz, ouviu a voz do seu filho.",
          "Voltar ao início",
        );
      }, 6500);
    });
  }, 4800);
}

function getEventCaption(event) {
  const savedCaption = event.subtitle?.trim();
  if (savedCaption) {
    return savedCaption;
  }

  const description = `${event.name} ${event.description}`
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
  if (/\b(?:nao|n)\s+olhe\s+para\s+(?:tras|atras)\b/.test(description)) {
    return "Não olhe para trás.";
  }
  if (description.includes("me de uma oportunidade")) {
    return "Me dê uma oportunidade.";
  }
  if (/\bcorra\b/.test(description)) {
    return "CORRA!";
  }
  if (event.audioType === "whisper") {
    return "[Um sussurro atravessa o corredor.]";
  }
  if (event.audioType === "scream") {
    return "[Um grito ecoa pelo corredor.]";
  }
  if (description.includes("batida de porta")) {
    return "[Uma batida ecoa pelo corredor.]";
  }
  if (description.includes("grit")) {
    return "[Um grito de lamentação ecoa pelo corredor.]";
  }
  if (description.includes("sussurr") || description.includes("susurr")) {
    return "[Um sussurro atravessa o corredor.]";
  }
  if (event.audioType === "effect") {
    return "[Um efeito sonoro ecoa pelo corredor.]";
  }
  return `Evento ${event.id}: ${event.name}`;
}

function createCreatureMaterial(kind) {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  const context = canvas.getContext("2d");
  const palettes = {
    cloth: { base: "#08090a", light: 28, crack: 14 },
    skin: { base: "#030304", light: 22, crack: 9 },
    mask: { base: "#0a0a0b", light: 32, crack: 12 },
  };
  const palette = palettes[kind];
  context.fillStyle = palette.base;
  context.fillRect(0, 0, canvas.width, canvas.height);

  for (let index = 0; index < 2200; index += 1) {
    const shade = Math.floor(Math.random() * palette.light);
    const alpha = Math.random() * (kind === "cloth" ? 0.22 : 0.3);
    context.fillStyle = `rgba(${shade}, ${shade}, ${shade}, ${alpha})`;
    context.fillRect(
      Math.random() * 256,
      Math.random() * 256,
      1 + Math.random() * 5,
      1 + Math.random() * 5,
    );
  }

  for (let index = 0; index < 28; index += 1) {
    const startX = Math.random() * 256;
    const startY = Math.random() * 256;
    context.beginPath();
    context.moveTo(startX, startY);
    context.lineTo(startX + Math.random() * 22 - 11, startY + 18);
    context.lineTo(startX + Math.random() * 18 - 9, startY + 34);
    context.lineTo(startX + Math.random() * 28 - 14, startY + 58);
    context.strokeStyle = `rgba(${palette.crack}, ${palette.crack}, ${palette.crack}, ${0.22 + Math.random() * 0.5})`;
    context.lineWidth = kind === "cloth" ? 1 + Math.random() * 2 : 1 + Math.random() * 3;
    context.stroke();
  }

  if (kind === "cloth") {
    for (let index = 0; index < 36; index += 1) {
      const x = Math.random() * 256;
      context.fillStyle = `rgba(126, 112, 91, ${Math.random() * 0.13})`;
      context.fillRect(x, Math.random() * 256, 1, 30 + Math.random() * 100);
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  return new THREE.MeshStandardMaterial({
    map: texture,
    bumpMap: texture,
    bumpScale: kind === "mask" ? 0.12 : 0.18,
    color: kind === "cloth" ? 0xaaa79f : 0xffffff,
    roughness: kind === "mask" ? 0.88 : 0.97,
    metalness: 0.01,
    side: kind === "cloth" ? THREE.DoubleSide : THREE.FrontSide,
  });
}

function createAuraTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 128;
  canvas.height = 128;
  const context = canvas.getContext("2d");
  const gradient = context.createRadialGradient(64, 64, 5, 64, 64, 64);
  gradient.addColorStop(0, "rgba(255, 24, 18, 0.9)");
  gradient.addColorStop(0.25, "rgba(255, 18, 12, 0.55)");
  gradient.addColorStop(0.65, "rgba(235, 8, 8, 0.16)");
  gradient.addColorStop(1, "rgba(220, 0, 0, 0)");
  context.fillStyle = gradient;
  context.fillRect(0, 0, canvas.width, canvas.height);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function resetPlayer() {
  const [x, y] = cellToWorld(startCell.x, startCell.z);
  camera.position.set(x, 1.65, -y);
  camera.rotation.set(0, -Math.PI / 2, 0);
  updateEventEditorMarkers();
}

function faceEnemyTowardPlayer() {
  const deltaX = camera.position.x - enemy.position.x;
  const deltaZ = camera.position.z - enemy.position.z;
  if (Math.hypot(deltaX, deltaZ) > 0.001) {
    enemy.rotation.y = Math.atan2(-deltaX, -deltaZ);
  }
}

function handlePrimaryAction() {
  if (gameState === "ended" || gameState === "lost") {
    resetGame();
    startGame();
    return;
  }
  if (gameState === "menu" || gameState === "paused") {
    startGame();
  }
}

function startGame() {
  gameState = "playing";
  overlay.hidden = true;
  startAudioPlayback();
  showSubtitle(
    playMode
      ? "Encontre as quatro lembranças e tente escapar do labirinto."
      : "O monstro permanece imóvel. Explore o labirinto e marque seus eventos no painel.",
    5000,
    "system",
  );
}

function pauseGame() {
  if (gameState !== "playing") {
    return;
  }
  gameState = "paused";
  draggingToLook = false;
  clearSubtitle();
  showOverlay("Pausado", "A criatura espera no labirinto.", "Continuar");
}

function handleMouseLook(event) {
  if (gameState !== "playing" || (!pointerLocked && !draggingToLook)) {
    return;
  }

  const movementX = pointerLocked ? event.movementX : event.clientX - lastPointerX;
  const movementY = pointerLocked ? event.movementY : event.clientY - lastPointerY;
  lastPointerX = event.clientX;
  lastPointerY = event.clientY;
  camera.rotation.y -= movementX * 0.002;
  camera.rotation.x = THREE.MathUtils.clamp(
    camera.rotation.x - movementY * 0.002,
    -Math.PI / 2.4,
    Math.PI / 2.4,
  );
}

function resetGame() {
  stopAllEventSounds();
  collectedClues = 0;
  triggeredEventIds.clear();
  resetEventScripts();
  enemyAwakened = false;
  enemyTargetCell = null;
  pathRefresh = 0;
  lastThreatCaption = 0;
  clues.forEach((clue) => {
    clue.collected = false;
    clue.mesh.visible = true;
    clue.glow.visible = true;
  });
  enemySpawnCell = playMode ? chooseEnemySpawnCell() : enemyStationaryCell;
  const [x, y] = cellToWorld(enemySpawnCell.x, enemySpawnCell.z);
  enemy.position.set(x, 0, -y);
  enemy.rotation.set(0, 0, 0);
  enemyAwakened = true;
  updateEventEditorMarkers();
  resetPlayer();
  faceEnemyTowardPlayer();
  clearSubtitle();
  gameState = "menu";
  showOverlay(
    "Matter Now",
    "Depois de uma briga, seu filho desapareceu. Você passou a noite procurando por ele. Ao adormecer, a busca continuou — só que agora alguma coisa também procura por você.",
    "Começar a procurar",
  );
}

function showOverlay(title, description, actionLabel) {
  clearSubtitle();
  overlayTitle.textContent = title;
  overlayDescription.textContent = description;
  primaryAction.textContent = actionLabel;
  overlay.hidden = false;
}

function showSubtitle(text, duration = 4200, kind = "story") {
  window.clearTimeout(subtitleTimeout);
  subtitle.textContent = text;
  subtitle.classList.add("visible");
  activeSubtitleKind = kind;
  subtitleTimeout = window.setTimeout(() => {
    subtitle.classList.remove("visible");
    if (activeSubtitleKind === kind) {
      activeSubtitleKind = "";
    }
  }, duration);
}

function clearSubtitle() {
  window.clearTimeout(subtitleTimeout);
  subtitle.textContent = "";
  subtitle.classList.remove("visible");
  activeSubtitleKind = "";
  activeInteractionPrompt = "";
}

function distanceTo(a, b) {
  return Math.hypot(a.x - b.x, a.z - b.z);
}

function interact() {
  const nearestClue = clues
    .filter((clue) => !clue.collected)
    .map((clue) => ({ clue, distance: distanceTo(clue.mesh.position, camera.position) }))
    .sort((a, b) => a.distance - b.distance)[0];

  if (nearestClue && nearestClue.distance < 2.3) {
    nearestClue.clue.collected = true;
    nearestClue.clue.mesh.visible = false;
    nearestClue.clue.glow.visible = false;
    collectedClues += 1;
    activeInteractionPrompt = "";
    enemyAwakened = true;
    showSubtitle(nearestClue.clue.text, 5600, "story");
    if (collectedClues === clueLocations.length) {
      window.setTimeout(() => {
        if (gameState === "playing") {
          showSubtitle("As quatro lembranças apontam para o quarto do menino.", 4200, "story");
        }
      }, 5800);
    }
    return;
  }

  const [exitX, exitY] = cellToWorld(exitCell.x, exitCell.z);
  const distanceToExit = Math.hypot(camera.position.x - exitX, camera.position.z + exitY);
  if (distanceToExit < 2.5) {
    if (collectedClues === clueLocations.length) {
      startEndingSequence();
    } else {
      const remaining = clueLocations.length - collectedClues;
      showSubtitle(`A porta do quarto não abre. Ainda falta${remaining === 1 ? "" : "m"} ${remaining} lembrança${remaining === 1 ? "" : "s"}.`, 4200, "story");
    }
    return;
  }

  showSubtitle("Só o eco responde.", 2600, "story");
}

function updateInteractionPrompt() {
  const nearestClue = clues
    .filter((clue) => !clue.collected)
    .map((clue) => ({ clue, distance: distanceTo(clue.mesh.position, camera.position) }))
    .sort((a, b) => a.distance - b.distance)[0];

  let nextPrompt = "";
  if (nearestClue && nearestClue.distance < 2.3) {
    nextPrompt = `[E] Investigar — ${nearestClue.clue.title}`;
  } else {
    const [exitX, exitY] = cellToWorld(exitCell.x, exitCell.z);
    if (Math.hypot(camera.position.x - exitX, camera.position.z + exitY) < 2.5) {
      nextPrompt = "[E] Abrir a porta do quarto";
    }
  }

  if (nextPrompt !== activeInteractionPrompt) {
    activeInteractionPrompt = nextPrompt;
    if (nextPrompt) {
      showSubtitle(nextPrompt, 2600, "prompt");
    } else if (activeSubtitleKind === "prompt") {
      clearSubtitle();
    }
  }
}

function startEndingSequence() {
  gameState = "ending";
  draggingToLook = false;
  if (pointerLocked) {
    document.exitPointerLock();
  }

  const lines = [
    "A porta se abre para o quarto do menino. O desenho está no mesmo lugar.",
    "A criatura para. Pela primeira vez, ela não tenta avançar.",
    "Sob a sombra, você reconhece os olhos do seu filho.",
    "Ele não queria presentes. Só queria que a mãe o visse. Que o abraçasse.",
    "A solidão virou tristeza. A tristeza virou dor. A dor se transformou em ódio.",
    "A criatura nunca levou seu filho. A criatura é tudo o que restou dele.",
    "Você chama pelo menino. Ele não responde.",
    "A mãe nunca encontrará o filho que perdeu. O pesadelo continua.",
  ];
  let lineIndex = 0;

  const showNextLine = () => {
    if (gameState !== "ending") {
      return;
    }
    if (lineIndex === lines.length) {
      gameState = "ended";
      showOverlay(
        "O que restou",
        "A verdade não trouxe o filho de volta. Presa no próprio pesadelo, a mãe continua chamando por alguém que já não pode responder.",
        "Voltar ao início",
      );
      return;
    }
    showSubtitle(lines[lineIndex], 3500, "ending");
    lineIndex += 1;
    window.setTimeout(showNextLine, 3900);
  };

  showNextLine();
}

function finishGame() {
  if (gameState !== "playing") {
    return;
  }

  gameState = "lost";
  draggingToLook = false;
  if (pointerLocked) {
    document.exitPointerLock();
  }
  showOverlay(
    "A sombra alcançou você",
    "No último instante, a criatura sussurra uma palavra que você conhece. O labirinto engole o resto.",
    "Tentar novamente",
  );
}

function updateClue(clue, time) {
  if (clue.mesh.visible && clue.kind === "recorder") {
    clue.mesh.rotation.z = Math.sin(time * 1.7) * 0.035;
  }
}

function createSmokeTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 128;
  canvas.height = 128;
  const context = canvas.getContext("2d");
  for (let index = 0; index < 14; index += 1) {
    const x = 64 + (Math.random() - 0.5) * 50;
    const y = 64 + (Math.random() - 0.5) * 50;
    const radius = 20 + Math.random() * 26;
    const gradient = context.createRadialGradient(x, y, 0, x, y, radius);
    gradient.addColorStop(0, "rgba(255,255,255,0.35)");
    gradient.addColorStop(1, "rgba(255,255,255,0)");
    context.fillStyle = gradient;
    context.fillRect(0, 0, 128, 128);
  }
  return new THREE.CanvasTexture(canvas);
}

function resetSmokePuff(puff, initial) {
  const angle = Math.random() * Math.PI * 2;
  const radius = 0.25 + Math.random() * 0.75;
  puff.sprite.position.set(
    Math.cos(angle) * radius,
    initial ? Math.random() * 3 : Math.random() * 0.4,
    Math.sin(angle) * radius,
  );
  puff.life = initial ? Math.random() : 0;
  puff.speed = 0.25 + Math.random() * 0.35;
  puff.drift = (Math.random() - 0.5) * 0.3;
  puff.spin = (Math.random() - 0.5) * 0.8;
  puff.size = 0.9 + Math.random() * 1.1;
}

function createEnemySmoke() {
  const texture = createSmokeTexture();
  for (let index = 0; index < 46; index += 1) {
    const dark = index % 3 !== 0;
    const material = new THREE.SpriteMaterial({
      map: texture,
      color: dark ? 0x0a0606 : 0x7a1010,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      blending: dark ? THREE.NormalBlending : THREE.AdditiveBlending,
    });
    const sprite = new THREE.Sprite(material);
    const puff = { sprite };
    resetSmokePuff(puff, true);
    enemy.add(sprite);
    enemySmoke.push(puff);
  }
  enemySmokeLight = new THREE.PointLight(0xff2a1a, 2.2, 6, 2);
  enemySmokeLight.position.y = 1.4;
  enemy.add(enemySmokeLight);
}

function updateEnemySmoke(delta, time) {
  const visible = Boolean(enemy && enemy.visible);
  enemySmoke.forEach((puff) => {
    puff.life += delta * puff.speed * 0.45;
    if (puff.life >= 1) {
      resetSmokePuff(puff, false);
    }
    const position = puff.sprite.position;
    position.y += delta * puff.speed;
    position.x += delta * puff.drift;
    position.z += delta * puff.drift * 0.6;
    const scale = puff.size * (0.6 + puff.life * 1.6);
    puff.sprite.scale.set(scale, scale, 1);
    puff.sprite.material.rotation += delta * puff.spin;
    puff.sprite.material.opacity = !visible
      ? 0
      : auraReduced ? 0.08 : Math.sin(puff.life * Math.PI) * 0.55;
  });
  if (enemySmokeLight) {
    enemySmokeLight.intensity = !visible
      ? 0
      : auraReduced ? 0.25 : 1.6 + Math.sin(time * 3.1) * 0.6 + Math.random() * 0.3;
  }
}

function updatePlayer(delta) {
  if (isEditorInput(document.activeElement)) {
    keys.clear();
    return;
  }

  const forward = Number(keys.has("KeyW")) - Number(keys.has("KeyS"));
  const sideways = Number(keys.has("KeyD")) - Number(keys.has("KeyA"));
  if (forward === 0 && sideways === 0) {
    return;
  }

  const direction = new THREE.Vector3(sideways, 0, -forward)
    .normalize()
    .applyAxisAngle(new THREE.Vector3(0, 1, 0), camera.rotation.y);
  const step = direction.multiplyScalar(3.35 * delta);
  const radius = 0.32;

  moveIfClear(camera.position.x + step.x, camera.position.z, radius);
  moveIfClear(camera.position.x, camera.position.z + step.z, radius);
}

function moveIfClear(nextX, nextZ, radius) {
  const samples = [
    [nextX - radius, nextZ - radius],
    [nextX + radius, nextZ - radius],
    [nextX - radius, nextZ + radius],
    [nextX + radius, nextZ + radius],
  ];

  if (samples.every(([x, z]) => {
    const cell = worldToCell(x, -z);
    return isWalkable(cell.x, cell.z);
  })) {
    camera.position.x = nextX;
    camera.position.z = nextZ;
  }
}

function updateEnemy(delta, time) {
  if (!enemyAwakened || enemyStationary || isEnemyHeldByScript()) {
    return;
  }

  pathRefresh -= delta;
  const playerCell = worldToCell(camera.position.x, -camera.position.z);
  if (pathRefresh <= 0 || !enemyTargetCell) {
    enemyTargetCell = findNextStep(worldToCell(enemy.position.x, -enemy.position.z), playerCell);
    pathRefresh = 0.55;
  }

  if (enemyTargetCell) {
    const [targetX, targetY] = cellToWorld(enemyTargetCell.x, enemyTargetCell.z);
    const direction = new THREE.Vector3(targetX - enemy.position.x, 0, -targetY - enemy.position.z);
    if (direction.length() > 0.08) {
      direction.normalize();
      const distance = distanceTo(enemy.position, camera.position);
      const speed = (distance < 13 ? 2.35 : 1.55) * (script.chase ? 1.5 : 1);
      enemy.position.addScaledVector(direction, speed * delta);
      enemy.rotation.y = Math.atan2(-direction.x, -direction.z);
    }
  }

  const distance = distanceTo(enemy.position, camera.position);
  if (distance < 1.15) {
    finishGame();
    return;
  }
  if (distance < 15 && time - lastThreatCaption > 12) {
    lastThreatCaption = time;
    showSubtitle("Passos arrastados correm pelo corredor.", 3000, "story");
  }
}

function findNextStep(start, goal) {
  const startKey = `${start.x},${start.z}`;
  const goalKey = `${goal.x},${goal.z}`;
  if (!isWalkable(start.x, start.z) || !isWalkable(goal.x, goal.z)) {
    return null;
  }

  const queue = [start];
  const previous = new Map([[startKey, null]]);
  const directions = [
    { x: 1, z: 0 },
    { x: -1, z: 0 },
    { x: 0, z: 1 },
    { x: 0, z: -1 },
  ];

  for (let index = 0; index < queue.length; index += 1) {
    const current = queue[index];
    const currentKey = `${current.x},${current.z}`;
    if (currentKey === goalKey) {
      let step = current;
      let parent = previous.get(`${step.x},${step.z}`);
      while (parent && `${parent.x},${parent.z}` !== startKey) {
        step = parent;
        parent = previous.get(`${step.x},${step.z}`);
      }
      return step;
    }

    for (const direction of directions) {
      const next = { x: current.x + direction.x, z: current.z + direction.z };
      const nextKey = `${next.x},${next.z}`;
      if (isWalkable(next.x, next.z) && !previous.has(nextKey)) {
        previous.set(nextKey, current);
        queue.push(next);
      }
    }
  }
  return null;
}

function updateFlashlight() {
  flashlight.position.copy(camera.position);
  const lookDirection = new THREE.Vector3();
  camera.getWorldDirection(lookDirection);
  flashlight.target.position.copy(camera.position).addScaledVector(lookDirection, 7);
}

function resizeRenderer() {
  const width = viewport.clientWidth;
  const height = viewport.clientHeight;
  camera.aspect = width / height;
  camera.updateProjectionMatrix();
  renderer.setSize(width, height);
}

function animate() {
  requestAnimationFrame(animate);
  const delta = Math.min(clock.getDelta(), 0.05);
  const time = clock.elapsedTime;

  if (gameState === "playing") {
    updatePlayer(delta);
    updateEnemy(delta, time);
    updateFlashlight();
    if (gameState === "playing") {
      updateInteractionPrompt();
      triggerPlannedEvents();
      updateEventScripts(delta);
    }
  } else {
    draggingToLook = false;
  }

  updateMonsterProximityAudio();
  if (enemyAuraMaterial) {
    enemyAuraMaterial.opacity = auraReduced ? 0.12 : 0.76 + Math.sin(time * 2.2) * 0.16;
  }
  updateEnemySmoke(delta, time);
  if (portalMaterial && portalGlowMaterial && portalLight) {
    const pulse = 0.84 + Math.sin(time * 1.7) * 0.12;
    portalMaterial.opacity = pulse;
    portalGlowMaterial.opacity = 0.22 + Math.sin(time * 1.7) * 0.08;
    portalLight.intensity = 7 + Math.sin(time * 1.7) * 1.5;
  }
  updateEventEditorMarkers();
  if (enemy && enemyAwakened && !enemyStationary) {
    enemy.position.y = Math.sin(time * 3.2) * 0.055;
    if (enemyTorso) {
      enemyTorso.rotation.x = Math.sin(time * 1.4) * 0.025;
    }
    enemyArms.forEach((arm, index) => {
      arm.rotation.z = (index === 0 ? -1 : 1) * (0.13 + Math.sin(time * 4.1 + index) * 0.09);
    });
    enemyLegs.forEach((leg, index) => {
      leg.rotation.x = Math.sin(time * 2.2 + index * Math.PI) * 0.055;
    });
    if (enemyHead) {
      enemyHead.rotation.x = Math.sin(time * 2.3) * 0.035;
    } else if (enemyModelRoot) {
      enemyModelRoot.rotation.z = Math.sin(time * 2.3) * 0.012;
    }
  }
  flickeringLights.forEach((light) => {
    light.intensity = 0.75 + Math.max(0, Math.sin(time * 2.6 + light.userData.phase)) * 0.8;
  });
  clues.forEach((clue) => updateClue(clue, time));

  renderer.render(scene, camera);
}

animate();
