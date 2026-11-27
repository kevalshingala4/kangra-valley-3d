/*
  ============================================================================
  KANGRA VALLEY — Main Game Loop, Buffs, Bilingual Voice & Interactions
  File: src/main.js
  ============================================================================
  What this file does:
  Connects the full Kangra Valley world, Hindi NPC voice, interactive shrines/
  shops/food mechanics, and responsive controls:
  - Eat Meera Didi's Kangri Siddu -> +50% Jog/Sprint speed boost for 3 mins
  - Drink Chacha Ji's Adrak-Elaichi Chai -> warm golden glow + cozy refreshment
  - Get Dog Biscuits at Lala Ji's Kiryana Store -> feed Sheru for extra hearts
  - Ring Mandir Ghanti & talk to Pandit Sharma Ji -> Tilak & Prasad blessing
  - Strike Bodh Math Singing Bowl -> 5.2s calming harmonic hum & steady camera
  - Spin Bodh Math Prayer Wheels & talk to Lama Tenzin at the summit
  - Bilingual Hindi (spoken aloud via hi-IN TTS) + English toast subtitles
  - Desktop WASD/Arrows + Shift + Mouse Drag & Mobile Multi-Touch Controls

  Where you can customize things:
  - Player speed & bounds: edit PLAYER_CONFIG below.
  - Sky mood colors: edit SKY_MOODS below.
  ==========================================================================
*/

import * as THREE from 'three';
import {
  createWorld,
  getSurfaceHeight,
  getTrailZ,
  getStreamX,
  WATER_LEVEL,
  COTTAGE_POS,
  MONASTERY_POS,
  SHRINE_POS,
  CHAI_STALL_POS,
  KIRYANA_POS
} from './world.js';
import { createEntities } from './entities.js';
import { renderMinimap } from './minimap.js';
import { createAudioEngine } from './audio.js';
import { NPC_DIALOGUES, speakNPC, stopNPCSpeech } from './dialogue.js';

/* ==========================================================================
   PLAYER & LIGHTING MOOD SETTINGS
   ========================================================================== */
const PLAYER_CONFIG = {
  eyeHeight: 1.72,
  walkSpeed: 5.4,
  jogSpeed: 9.2,
  worldBound: 92
};

const SKY_MOODS = {
  golden: {
    label: 'Golden Afternoon',
    icon: '&#127749;',
    topColor: '#4a72b8',
    horizonColor: '#ffbd80',
    fogColor: 0xf6c79c,
    fogNear: 90,
    fogFar: 360,
    sunColor: 0xffd28f,
    sunIntensity: 2.35,
    sunOffset: new THREE.Vector3(-42, 34, -34),
    hemiSky: 0xffe4bd,
    hemiGround: 0x4b633c,
    hemiIntensity: 0.94
  },
  morning: {
    label: 'Clear Morning',
    icon: '&#9728;&#65039;',
    topColor: '#2d78c9',
    horizonColor: '#d4f0ff',
    fogColor: 0xd0ebfa,
    fogNear: 105,
    fogFar: 390,
    sunColor: 0xfffaf0,
    sunIntensity: 2.55,
    sunOffset: new THREE.Vector3(46, 52, -26),
    hemiSky: 0xdff4ff,
    hemiGround: 0x4d6b43,
    hemiIntensity: 1.0
  }
};

/* ==========================================================================
   DOM REFERENCES
   ========================================================================== */
const viewport = document.getElementById('game-viewport');
const warmGlowOverlay = document.getElementById('warm-glow-overlay');
const startOverlay = document.getElementById('start-overlay');
const startBtn = document.getElementById('start-btn');
const bootNotice = document.getElementById('boot-notice');
const hud = document.getElementById('hud');

const minimapCanvas = document.getElementById('minimap');
const minimapCtx = minimapCanvas.getContext('2d');
const buffBar = document.getElementById('buff-bar');

const soundBtn = document.getElementById('sound-btn');
const soundIcon = document.getElementById('sound-icon');
const soundLabel = document.getElementById('sound-label');
const skyBtn = document.getElementById('sky-btn');
const skyIcon = document.getElementById('sky-icon');
const skyLabel = document.getElementById('sky-label');

const tasksProgress = document.getElementById('tasks-progress');
const taskItems = {
  dog: document.querySelector('[data-task="dog"]'),
  arjun: document.querySelector('[data-task="arjun"]'),
  bench: document.querySelector('[data-task="bench"]'),
  cottage: document.querySelector('[data-task="cottage"]'),
  bodhmath: document.querySelector('[data-task="bodhmath"]')
};

const toastBanner = document.getElementById('toast-banner');
const toastSpeaker = document.getElementById('toast-speaker');
const toastText = document.getElementById('toast-text');
const toastSubtext = document.getElementById('toast-subtext');

const promptPill = document.getElementById('prompt-pill');
const promptKey = document.getElementById('prompt-key');
const promptText = document.getElementById('prompt-text');

const joystickZone = document.getElementById('joystick-zone');
const joystickKnob = document.getElementById('joystick-knob');
const jogBtn = document.getElementById('jog-btn');
const autowalkBtn = document.getElementById('autowalk-btn');

/* ==========================================================================
   SAFE INITIALIZATION
   ========================================================================== */
let scene;
let camera;
let renderer;
let hemiLight;
let sunLight;
let world;
let entities;
let audio;

try {
  scene = new THREE.Scene();
  scene.fog = new THREE.Fog(
    SKY_MOODS.golden.fogColor,
    SKY_MOODS.golden.fogNear,
    SKY_MOODS.golden.fogFar
  );

  camera = new THREE.PerspectiveCamera(64, window.innerWidth / window.innerHeight, 0.1, 500);
  camera.rotation.order = 'YXZ';

  renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  viewport.appendChild(renderer.domElement);

  hemiLight = new THREE.HemisphereLight(
    SKY_MOODS.golden.hemiSky,
    SKY_MOODS.golden.hemiGround,
    SKY_MOODS.golden.hemiIntensity
  );
  scene.add(hemiLight);

  sunLight = new THREE.DirectionalLight(SKY_MOODS.golden.sunColor, SKY_MOODS.golden.sunIntensity);
  sunLight.position.copy(SKY_MOODS.golden.sunOffset);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.set(2048, 2048);
  sunLight.shadow.bias = -0.0005;
  sunLight.shadow.camera.near = 4;
  sunLight.shadow.camera.far = 155;
  const shadowBound = 36;
  sunLight.shadow.camera.left = -shadowBound;
  sunLight.shadow.camera.right = shadowBound;
  sunLight.shadow.camera.top = shadowBound;
  sunLight.shadow.camera.bottom = -shadowBound;
  scene.add(sunLight);
  scene.add(sunLight.target);

  world = createWorld(scene);
  entities = createEntities(scene);
  audio = createAudioEngine();

  window.__kangraBooted = true;
  if (bootNotice) bootNotice.classList.add('hidden');
} catch (err) {
  console.error('Kangra Valley initialization error:', err);
  if (bootNotice) {
    bootNotice.textContent = `Could not start 3D graphics (${err.message}). Make sure WebGL is enabled in your browser.`;
    bootNotice.classList.remove('hidden');
  }
}

/* ==========================================================================
   GAME STATE & INTERACTIVE BUFFS
   ========================================================================== */
const startX = -28;
const startZ = getTrailZ(startX);
const playerPos = new THREE.Vector3(startX, getSurfaceHeight(startX, startZ), startZ);

let yaw = -Math.PI * 0.48;
let pitch = -0.04;
let walkBobTimer = 0;
let waterRippleTimer = 0;
let currentMood = 'golden';
let hasEnteredWorld = false;

let activeBench = null;
let savedStandPos = null;

// Interactive Buffs & Inventory
const buffs = {
  sidduTimer: 0,      // +50% Jog/Sprint Stamina for 180s
  tilakActive: false, // Mandir Prasad & Tilak blessing
  calmTimer: 0,       // Singing Bowl steady camera
  hasBiscuits: false, // Bought at Lala Ji's Kiryana for Sheru
  sheruFed: false
};

const tasks = {
  dog: false,
  arjun: false,
  bench: false,
  cottage: false,
  bodhmath: false
};
let allTasksCelebrated = false;

let toastTimeout = null;
let glowTimeout = null;
let activePromptAction = null;

/* ==========================================================================
   INPUT STATE
   ========================================================================== */
const keys = new Set();
let isJogToggled = false;
let isAutoWalk = false;

const joystickVec = { x: 0, y: 0 };
let joystickPointerId = null;

let lookPointerId = null;
let lastLookX = 0;
let lastLookY = 0;

window.addEventListener('keydown', (e) => {
  keys.add(e.code);
  if (e.code === 'KeyE' && hasEnteredWorld && activePromptAction) {
    activePromptAction();
  }
});

window.addEventListener('keyup', (e) => {
  keys.delete(e.code);
});

viewport.addEventListener('pointerdown', (e) => {
  if (!hasEnteredWorld) return;
  if (lookPointerId === null) {
    lookPointerId = e.pointerId;
    lastLookX = e.clientX;
    lastLookY = e.clientY;
  }
});

window.addEventListener('pointermove', (e) => {
  if (e.pointerId === lookPointerId) {
    const dx = e.clientX - lastLookX;
    const dy = e.clientY - lastLookY;
    lastLookX = e.clientX;
    lastLookY = e.clientY;

    const sensitivity = e.pointerType === 'touch' ? 0.0046 : 0.0034;
    yaw -= dx * sensitivity;
    pitch = THREE.MathUtils.clamp(pitch - dy * sensitivity, -1.15, 1.15);
  } else if (e.pointerId === joystickPointerId) {
    updateJoystickFromClient(e.clientX, e.clientY);
  }
});

window.addEventListener('pointerup', (e) => {
  if (e.pointerId === lookPointerId) lookPointerId = null;
  if (e.pointerId === joystickPointerId) resetJoystick();
});

window.addEventListener('pointercancel', (e) => {
  if (e.pointerId === lookPointerId) lookPointerId = null;
  if (e.pointerId === joystickPointerId) resetJoystick();
});

joystickZone.addEventListener('pointerdown', (e) => {
  e.stopPropagation();
  if (joystickPointerId === null) {
    joystickPointerId = e.pointerId;
    updateJoystickFromClient(e.clientX, e.clientY);
  }
});

function updateJoystickFromClient(clientX, clientY) {
  const rect = joystickZone.getBoundingClientRect();
  const cx = rect.left + rect.width * 0.5;
  const cy = rect.top + rect.height * 0.5;
  const maxR = 36;

  let dx = clientX - cx;
  let dy = clientY - cy;
  const dist = Math.hypot(dx, dy);
  if (dist > maxR) {
    dx = (dx / dist) * maxR;
    dy = (dy / dist) * maxR;
  }

  joystickVec.x = dx / maxR;
  joystickVec.y = dy / maxR;
  joystickKnob.style.transform = `translate(${dx}px, ${dy}px)`;
}

function resetJoystick() {
  joystickPointerId = null;
  joystickVec.x = 0;
  joystickVec.y = 0;
  joystickKnob.style.transform = 'translate(0px, 0px)';
}

jogBtn.addEventListener('pointerdown', (e) => e.stopPropagation());
jogBtn.addEventListener('click', () => {
  isJogToggled = !isJogToggled;
  jogBtn.classList.toggle('active', isJogToggled);
  jogBtn.setAttribute('aria-pressed', String(isJogToggled));
});

autowalkBtn.addEventListener('pointerdown', (e) => e.stopPropagation());
autowalkBtn.addEventListener('click', () => {
  isAutoWalk = !isAutoWalk;
  autowalkBtn.classList.toggle('active', isAutoWalk);
  autowalkBtn.setAttribute('aria-pressed', String(isAutoWalk));
});

/* ==========================================================================
   HUD & OVERLAY BUTTONS
   ========================================================================== */
startBtn.addEventListener('click', () => {
  if (!window.__kangraBooted) return;
  hasEnteredWorld = true;
  if (audio) audio.start();
  startOverlay.classList.add('fade-out');
  hud.classList.remove('hidden');

  showToast(
    'Kangra Valley',
    'Swagat hai! Grab biscuits for Sheru at Lala Ji\'s Kiryana, wade the trout stream, or trek to Bodh Math.',
    'Welcome! Pet Sheru, sip hot chai, taste Meera Didi\'s Siddu, and explore from the stream to the summit.'
  );
});

soundBtn.addEventListener('pointerdown', (e) => e.stopPropagation());
soundBtn.addEventListener('click', () => {
  if (!audio) return;
  audio.start();
  const soundOn = audio.toggleMute();
  if (!soundOn) stopNPCSpeech();
  soundIcon.innerHTML = soundOn ? '&#128266;' : '&#128263;';
  soundLabel.textContent = soundOn ? 'Sound & Voice On' : 'Muted';
  soundBtn.setAttribute('aria-pressed', String(soundOn));
});

skyBtn.addEventListener('pointerdown', (e) => e.stopPropagation());
skyBtn.addEventListener('click', () => {
  currentMood = currentMood === 'golden' ? 'morning' : 'golden';
  applySkyMood(currentMood);
});

promptPill.addEventListener('pointerdown', (e) => e.stopPropagation());
promptPill.addEventListener('click', () => {
  if (activePromptAction) activePromptAction();
});

function applySkyMood(moodKey) {
  if (!world || !scene) return;
  const m = SKY_MOODS[moodKey];
  world.sky.material.uniforms.topColor.value.set(m.topColor);
  world.sky.material.uniforms.horizonColor.value.set(m.horizonColor);
  scene.fog.color.setHex(m.fogColor);
  scene.fog.near = m.fogNear;
  scene.fog.far = m.fogFar;

  sunLight.color.setHex(m.sunColor);
  sunLight.intensity = m.sunIntensity;

  hemiLight.color.setHex(m.hemiSky);
  hemiLight.groundColor.setHex(m.hemiGround);
  hemiLight.intensity = m.hemiIntensity;

  skyIcon.innerHTML = m.icon;
  skyLabel.textContent = m.label;
}

/* ==========================================================================
   TOASTS, BUFFS HUD & 5-TASK VALLEY JOURNEY TRACKER
   ========================================================================== */
function showToast(speaker, mainLine, englishLine = '', durationMs = 6200) {
  toastSpeaker.textContent = speaker;
  toastText.textContent = mainLine;
  toastSubtext.textContent = englishLine;
  toastBanner.classList.remove('hidden');

  if (toastTimeout) clearTimeout(toastTimeout);
  toastTimeout = setTimeout(() => {
    toastBanner.classList.add('hidden');
  }, durationMs);
}

function triggerWarmGlow(ms = 3500) {
  warmGlowOverlay.classList.add('active');
  if (glowTimeout) clearTimeout(glowTimeout);
  glowTimeout = setTimeout(() => {
    warmGlowOverlay.classList.remove('active');
  }, ms);
}

function renderBuffBar() {
  const pills = [];
  if (buffs.sidduTimer > 0) {
    const mins = Math.ceil(buffs.sidduTimer / 60);
    pills.push(`<div class="buff-pill">&#129375; Siddu Energy +50% (${mins}m)</div>`);
  }
  if (buffs.tilakActive) {
    pills.push(`<div class="buff-pill">&#128308; Mandir Tilak Blessing</div>`);
  }
  if (buffs.calmTimer > 0) {
    pills.push(`<div class="buff-pill">&#129688; Singing Bowl Calm</div>`);
  }
  if (buffs.hasBiscuits && !buffs.sheruFed) {
    pills.push(`<div class="buff-pill">&#129386; Biscuits for Sheru</div>`);
  }
  buffBar.innerHTML = pills.join('');
}

function completeTask(taskKey, celebrationMessage) {
  if (tasks[taskKey]) return;
  tasks[taskKey] = true;

  if (taskItems[taskKey]) {
    taskItems[taskKey].classList.add('done');
  }

  const doneCount = Object.values(tasks).filter(Boolean).length;
  tasksProgress.textContent = `${doneCount} / 5`;

  const isAllDone = doneCount === 5;
  if (audio) audio.playTaskChime(isAllDone);

  if (isAllDone && !allTasksCelebrated) {
    allTasksCelebrated = true;
    showToast(
      'Kangra Valley Complete!',
      `${celebrationMessage} Poori Kangra Valley aapki apni ho gayi!`,
      'You experienced the stream, shrines, food, and Bodh Math summit—stay and wander freely.',
      8000
    );
  } else if (celebrationMessage) {
    showToast('Task Complete', celebrationMessage, '', 4800);
  }
}

/* ==========================================================================
   PROXIMITY INTERACTIONS (Villagers, Food, Biscuits, Mandir, Bodh Math)
   ========================================================================== */
const isTouchUI = () =>
  window.matchMedia('(hover: none) and (pointer: coarse)').matches ||
  window.innerWidth <= 820;

function updateProximityInteractions() {
  const keyBadge = isTouchUI() ? 'TAP' : 'E';

  if (activeBench) {
    promptKey.textContent = keyBadge;
    promptText.textContent = `Stand up from ${activeBench.label}`;
    promptPill.classList.remove('hidden');
    activePromptAction = standUpFromBench;
    return;
  }

  let bestOption = null;
  let bestDist = Infinity;

  // 1. Sheru the Village Dog (Only prompt to Pet once, or to Feed if carrying biscuits!)
  const dogDist = Math.hypot(
    playerPos.x - entities.dog.group.position.x,
    playerPos.z - entities.dog.group.position.z
  );
  const canPetSheru = !tasks.dog;
  const canFeedSheru = buffs.hasBiscuits && !buffs.sheruFed;
  if (dogDist < 3.4 && (canPetSheru || canFeedSheru) && dogDist < bestDist) {
    bestDist = dogDist;
    bestOption = {
      text: canFeedSheru ? 'Feed Lala Ji\'s Biscuit to Sheru' : 'Pet Sheru the village dog',
      action: () => {
        entities.dog.isFollowing = true;
        entities.spawnPetHearts();
        if (canFeedSheru) {
          buffs.sheruFed = true;
          entities.spawnPetHearts();
          renderBuffBar();
          showToast(
            'Sheru the Village Dog',
            'Bhau-bhau! *Crunch crunch!* Sheru devoured the biscuit and is wagging his tail beside you!',
            'Sheru loves his snack and follows you everywhere now.'
          );
        } else {
          showToast(
            'Sheru the Village Dog',
            'Woof! *Happy tail wags* Sheru loves you already and is trotting along beside you!'
          );
        }
        completeTask('dog', 'Sheru is now your loyal Kangra trail companion!');
      }
    };
  }

  // 2. All 7 Villagers (Speak Hindi via Web Speech + Show Bilingual Subtitles)
  for (const v of entities.villagers) {
    const vDist = Math.hypot(
      playerPos.x - v.group.position.x,
      playerPos.z - v.group.position.z
    );
    if (vDist < 3.5 && vDist < bestDist) {
      bestDist = vDist;
      bestOption = {
        text: `Talk to ${v.name}`,
        action: () => {
          const dInfo = NPC_DIALOGUES[v.dialogueKey];
          const entry = dInfo.lines[v.lineCursor % dInfo.lines.length];
          v.lineCursor++;

          showToast(dInfo.name, entry.hindiRoman, entry.english, 6800);
          speakNPC(entry.hindiRoman, dInfo.voiceType, audio ? audio.isSoundOn() : true);

          if (v.id === 'arjun') {
            completeTask('arjun', 'Farmer Arjun greeted you warmly!');
          } else if (v.id === 'meera') {
            buffs.sidduTimer = 180;
            if (audio) audio.playRefreshment();
            triggerWarmGlow(3200);
            renderBuffBar();
            completeTask('cottage', 'Ate Meera Didi\'s hot Siddu (+50% Sprint Stamina for 3m)!');
          } else if (v.id === 'raju') {
            if (audio) audio.playRefreshment();
            triggerWarmGlow(3600);
          } else if (v.id === 'lala' && !buffs.hasBiscuits) {
            buffs.hasBiscuits = true;
            renderBuffBar();
          } else if (v.id === 'pandit') {
            buffs.tilakActive = true;
            triggerWarmGlow(3500);
            renderBuffBar();
          } else if (v.id === 'tenzin') {
            completeTask('bodhmath', 'Lama Tenzin welcomed you at the Bodh Math summit!');
          }
        }
      };
    }
  }

  // 3. Dedicated Kiryana Biscuit Counter & Chai Cup Interaction
  const kirDist = Math.hypot(playerPos.x - KIRYANA_POS.x, playerPos.z - (KIRYANA_POS.z + 1.8));
  if (kirDist < 2.8 && !buffs.hasBiscuits && kirDist < bestDist) {
    bestDist = kirDist;
    bestOption = {
      text: 'Take Biscuits for Sheru (Lala Ji Kiryana)',
      action: () => {
        buffs.hasBiscuits = true;
        renderBuffBar();
        showToast(
          'Lala Ji Kiryana',
          'Le jao beta—Sheru ko yeh biscuit khila dena!',
          'You picked up crunchy biscuits for Sheru!'
        );
      }
    };
  }

  const chaiDist = Math.hypot(playerPos.x - CHAI_STALL_POS.x, playerPos.z - CHAI_STALL_POS.z);
  if (chaiDist < 2.8 && chaiDist < bestDist) {
    bestDist = chaiDist;
    bestOption = {
      text: 'Drink Adrak-Elaichi Kulhad Chai',
      action: () => {
        if (audio) audio.playRefreshment();
        triggerWarmGlow(4200);
        showToast(
          'Pahadi Chai Tapri',
          'Waah! Adrak-elaichi wali kadak chai pee kar dil khush ho gaya!',
          'Warm ginger-cardamom tea fills you with cozy mountain comfort.'
        );
      }
    };
  }

  // 4. Riverside Mandir Brass Bell (Ghanti)
  const shrineDist = Math.hypot(playerPos.x - SHRINE_POS.x, playerPos.z - SHRINE_POS.z);
  if (shrineDist < 3.4 && shrineDist < bestDist) {
    bestDist = shrineDist;
    bestOption = {
      text: 'Ring the Mandir Brass Bell (Ghanti)',
      action: () => {
        world.ringBell();
        if (audio) audio.playTempleBell();
        triggerWarmGlow(3200);
        showToast(
          'Riverside Mandir',
          'Tannn! Jai Mata Di — the resonant brass Ghanti echoes gently over the river.',
          'Peace of Mind golden aura surrounds you.'
        );
      }
    };
  }

  // 5. Bodh Math Bronze Singing Bowl & Prayer Wheels
  const bowlDist = Math.hypot(
    playerPos.x - (MONASTERY_POS.x + 3.4),
    playerPos.z - (MONASTERY_POS.z + 4.4)
  );
  if (bowlDist < 3.0 && bowlDist < bestDist) {
    bestDist = bowlDist;
    bestOption = {
      text: 'Strike the Bronze Singing Bowl',
      action: () => {
        if (audio) audio.playSingingBowl();
        buffs.calmTimer = 14;
        renderBuffBar();
        showToast(
          'Bodh Math Singing Bowl',
          'Ommmm... a deep vibrating harmonic hum stills the mountain breeze.',
          'Camera sway steadies into deep Himalayan calm.'
        );
        completeTask('bodhmath', 'You reached the Bodh Math summit!');
      }
    };
  }

  const wheelCenterDist = Math.hypot(
    playerPos.x - MONASTERY_POS.x,
    playerPos.z - (MONASTERY_POS.z + 4.4)
  );
  if (wheelCenterDist < 4.4 && wheelCenterDist < bestDist) {
    bestDist = wheelCenterDist;
    bestOption = {
      text: 'Spin the Golden Prayer Wheels',
      action: () => {
        world.spinPrayerWheels();
        if (audio) audio.playPrayerChime();
        showToast(
          'Bodh Math',
          'Om Mani Padme Hum — golden prayer wheels spin softly above the valley.',
          'Peace radiates across the Dhauladhars.'
        );
        completeTask('bodhmath', 'You reached the Bodh Math summit overlooking Kangra Valley!');
      }
    };
  }

  // 6. Three Wooden Benches
  for (const b of world.benches) {
    const bDist = Math.hypot(playerPos.x - b.x, playerPos.z - b.z);
    if (bDist < 3.0 && bDist < bestDist) {
      bestDist = bDist;
      bestOption = {
        text: `Sit on ${b.label}`,
        action: () => sitOnBench(b)
      };
    }
  }

  // Automatic arrival check for Bodh Math summit
  const summitDist = Math.hypot(playerPos.x - MONASTERY_POS.x, playerPos.z - MONASTERY_POS.z);
  if (!tasks.bodhmath && summitDist < 9.5) {
    completeTask('bodhmath', 'You hiked up to the Bodh Math summit! Look down over the whole valley.');
  }

  if (bestOption) {
    promptKey.textContent = keyBadge;
    promptText.textContent = bestOption.text;
    promptPill.classList.remove('hidden');
    activePromptAction = bestOption.action;
  } else {
    promptPill.classList.add('hidden');
    activePromptAction = null;
  }
}

function sitOnBench(bench) {
  savedStandPos = playerPos.clone();
  activeBench = bench;
  isAutoWalk = false;
  autowalkBtn.classList.remove('active');

  playerPos.set(bench.x, bench.y + 0.62, bench.z);
  yaw = bench.yaw + Math.PI;
  pitch = 0.04;

  showToast('Peaceful Moment', 'Gehri saans lo — watch the Dhauladhars, clouds, and gliding paraglider.');
  completeTask('bench', 'You paused to soak in the quiet Kangra view.');
}

function standUpFromBench() {
  if (!activeBench) return;
  if (savedStandPos) {
    playerPos.copy(savedStandPos);
  }
  activeBench = null;
  savedStandPos = null;
}

/* ==========================================================================
   MAIN ANIMATION LOOP
   ========================================================================== */
const clock = new THREE.Clock();
let buffRefreshTimer = 0;

function animate() {
  if (!renderer || !world || !entities) return;
  requestAnimationFrame(animate);

  const dt = Math.min(clock.getDelta(), 0.05);
  const elapsed = clock.elapsedTime;

  // Tick temporary buffs
  if (buffs.sidduTimer > 0) buffs.sidduTimer = Math.max(0, buffs.sidduTimer - dt);
  if (buffs.calmTimer > 0) buffs.calmTimer = Math.max(0, buffs.calmTimer - dt);
  buffRefreshTimer += dt;
  if (buffRefreshTimer >= 1.0) {
    buffRefreshTimer = 0;
    if (buffs.sidduTimer > 0 || buffs.calmTimer > 0) renderBuffBar();
  }

  let isMoving = false;
  const speedMultiplier = buffs.sidduTimer > 0 ? 1.5 : 1.0;
  let activeSpeed = PLAYER_CONFIG.walkSpeed;

  if (hasEnteredWorld && !activeBench) {
    let moveForward = 0;
    let moveRight = 0;

    if (keys.has('KeyW') || keys.has('ArrowUp')) moveForward += 1;
    if (keys.has('KeyS') || keys.has('ArrowDown')) moveForward -= 1;
    if (keys.has('KeyD') || keys.has('ArrowRight')) moveRight += 1;
    if (keys.has('KeyA') || keys.has('ArrowLeft')) moveRight -= 1;

    if (Math.abs(joystickVec.x) > 0.08 || Math.abs(joystickVec.y) > 0.08) {
      moveRight += joystickVec.x;
      moveForward -= joystickVec.y;
    } else if (isAutoWalk) {
      moveForward += 1;
    }

    const inputLen = Math.hypot(moveForward, moveRight);
    if (inputLen > 0.05) {
      isMoving = true;
      if (inputLen > 1) {
        moveForward /= inputLen;
        moveRight /= inputLen;
      }

      const isJogging =
        keys.has('ShiftLeft') || keys.has('ShiftRight') || isJogToggled;
      activeSpeed =
        (isJogging ? PLAYER_CONFIG.jogSpeed : PLAYER_CONFIG.walkSpeed) * speedMultiplier;

      const forwardX = -Math.sin(yaw);
      const forwardZ = -Math.cos(yaw);
      const rightX = Math.cos(yaw);
      const rightZ = -Math.sin(yaw);

      const nextX = THREE.MathUtils.clamp(
        playerPos.x + (forwardX * moveForward + rightX * moveRight) * activeSpeed * dt,
        -PLAYER_CONFIG.worldBound,
        PLAYER_CONFIG.worldBound
      );
      const nextZ = THREE.MathUtils.clamp(
        playerPos.z + (forwardZ * moveForward + rightZ * moveRight) * activeSpeed * dt,
        -PLAYER_CONFIG.worldBound,
        PLAYER_CONFIG.worldBound
      );

      const nextSurfaceY = getSurfaceHeight(nextX, nextZ);
      playerPos.x = nextX;
      playerPos.z = nextZ;
      playerPos.y = THREE.MathUtils.lerp(playerPos.y, nextSurfaceY, Math.min(1, dt * 14));

      const isInStream =
        playerPos.y < WATER_LEVEL - 0.02 &&
        Math.abs(playerPos.x - getStreamX(playerPos.z)) < 5.2;
      if (isInStream) {
        waterRippleTimer -= dt;
        if (waterRippleTimer <= 0) {
          world.spawnFootRipple(playerPos.x, playerPos.z);
          if (audio) audio.playWaterStep();
          waterRippleTimer = isJogging ? 0.24 : 0.38;
        }
      }
    } else {
      playerPos.y = THREE.MathUtils.lerp(
        playerPos.y,
        getSurfaceHeight(playerPos.x, playerPos.z),
        Math.min(1, dt * 12)
      );
    }
  }

  let bobOffsetY = 0;
  if (isMoving && !activeBench && buffs.calmTimer <= 0) {
    const bobRate = activeSpeed > PLAYER_CONFIG.walkSpeed + 1 ? 12.5 : 8.2;
    walkBobTimer += dt * bobRate;
    bobOffsetY = Math.sin(walkBobTimer) * 0.055;
  } else {
    walkBobTimer = 0;
  }

  const targetEyeHeight = activeBench ? 0.95 : PLAYER_CONFIG.eyeHeight;
  camera.position.set(playerPos.x, playerPos.y + targetEyeHeight + bobOffsetY, playerPos.z);
  camera.rotation.set(pitch, yaw, 0, 'YXZ');

  const sunOffset = SKY_MOODS[currentMood].sunOffset;
  sunLight.position.set(
    playerPos.x + sunOffset.x,
    playerPos.y + sunOffset.y,
    playerPos.z + sunOffset.z
  );
  sunLight.target.position.copy(playerPos);

  world.updateWorld(elapsed, dt, currentMood === 'golden', sunOffset);
  entities.updateEntities(elapsed, dt, playerPos, () => audio && audio.playSheepBaa());
  if (audio) {
    const streamDist = Math.abs(playerPos.x - getStreamX(playerPos.z));
    audio.setEnvironment(playerPos.y, streamDist);
    audio.update(dt);
  }

  if (hasEnteredWorld) {
    updateProximityInteractions();
  }

  renderMinimap(minimapCtx, minimapCanvas, {
    playerPos,
    yaw,
    entities,
    tasks
  });

  renderer.render(scene, camera);
}

window.addEventListener('resize', () => {
  if (!camera || !renderer) return;
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

animate();
