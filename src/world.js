/*
  ============================================================================
  KANGRA VALLEY — Complete 20-Detail Himalayan Landscape & Landmarks
  File: src/world.js
  ============================================================================
  What this file does:
  Builds the authentic Himachal Pradesh Kangra Valley 3D landscape:
  - Jagged snow-dusted Dhauladhar granite range + Shivalik rolling hills
  - Crystal-clear GLSL stream with underwater caustics, shoreline foam,
    smooth granite boulders, river-stone cairns, log plank & Suspension Jhula Pul
  - Traditional stone Gharat (watermill) with spinning wooden waterwheel
  - Palampur terraced tea bushes with woven tokri baskets + curved step-farms
  - Meera Didi's Kath-Kuni cottage (slate roof, wooden balcony with hanging
    lal mirch & corn, blue window shutters, ochre angan courtyard & charpai)
  - Lala Ji's Kiryana Store (rice sacks, honey jars, brass scale, shawls)
  - Chacha Ji's Chai Tapri (steaming brass kettle, Maggi packets, kulhads)
  - Riverside Mandir (stone archway, shoe rack, marigolds, diyas, agarbatti
    incense smoke, tilak tray & ringable brass Ghanti)
  - Hilltop Bodh Math (golden roof, Buddha statue, butter lamps, spinning
    prayer wheels, bronze Singing Bowl, Lungta flags & viewpoint terrace)
  - Yellow-and-black Indian kilometer stones & ancient Roadside Naun spring

  Where you can customize things:
  - Landmark coordinates: edit the exported *_POS constants below.
  - Water shader colors: edit createStream() uniforms.
  ==========================================================================
*/

import * as THREE from 'three';

/* ==========================================================================
   EXPORTED VALLEY LANDMARKS & SHARED HEIGHT HELPERS
   ========================================================================== */
export const WATER_LEVEL = -0.35;
export const BRIDGE_CENTER = { x: 6, z: 0 };
export const BRIDGE_HALF_LEN = 6.8;
export const BRIDGE_HALF_WIDTH = 1.9;

export const JHULA_BRIDGE_Z = 26;
export const JHULA_HALF_LEN = 6.8;
export const JHULA_HALF_WIDTH = 1.5;

export const COTTAGE_POS = { x: 38, z: 11.5 };
export const MONASTERY_POS = { x: -26, z: -68 };
export const CHAI_STALL_POS = { x: -5.5, z: -7.2 };
export const SHRINE_POS = { x: 2.0, z: 15.5 };
export const KIRYANA_POS = { x: -19, z: -4.2 };
export const GHARAT_POS = { x: -4.2, z: -24 };
export const TEA_GARDEN_POS = { x: 28, z: 24 };
export const NAUN_POS = { x: -42, z: 34 };

export const BENCH_CONFIGS = [
  { id: 'bench-west', x: -12, z: -13.5, yaw: -0.35, label: 'Trailside Overlook Bench' },
  { id: 'bench-stream', x: 0.2, z: 8.8, yaw: 1.35, label: 'Stream & Bridge Bench' },
  { id: 'bench-meadow', x: 25, z: 16.5, yaw: -2.4, label: 'Dhauladhar View Bench' }
];

export function getTrailZ(x) {
  return 10 * Math.sin((x - 6) * 0.06);
}

export function getStreamX(z) {
  return 6 + 6.5 * Math.sin(z * 0.038);
}

export function getTrailDistance(x, z) {
  if (x < -46 || x > 44) return 999;
  return Math.abs(z - getTrailZ(x));
}

export function getTrekX(z) {
  const t = THREE.MathUtils.clamp((-10 - z) / 56, 0, 1);
  return -15.5 - t * 10.5 + Math.sin(z * 0.14) * 3.0;
}

export function getTrekDistance(x, z) {
  if (z > -9 || z < -69) return 999;
  return Math.abs(x - getTrekX(z));
}

export function getRoadPoint(angle) {
  return {
    x: Math.cos(angle) * 64,
    z: Math.sin(angle) * 54
  };
}

export function getRoadDistance(x, z) {
  const norm = Math.hypot(x / 64, z / 54);
  return Math.abs(norm - 1) * 58;
}

export function getTerrainHeight(x, z) {
  let h =
    Math.sin(x * 0.038) * Math.cos(z * 0.036) * 2.4 +
    Math.sin(x * 0.085 + 1.1) * 0.6 +
    Math.cos(z * 0.075 - 0.5) * 0.5;

  const distFromCenter = Math.hypot(x, z);
  if (distFromCenter > 42) {
    h += Math.min(6.5, (distFromCenter - 42) * 0.11);
  }

  const trailDist = getTrailDistance(x, z);
  if (trailDist < 5.5) {
    const blend = Math.max(0, 1 - trailDist / 5.5);
    const smoothTrailH = 0.55 + Math.sin(x * 0.03) * 0.35;
    h = THREE.MathUtils.lerp(h, smoothTrailH, blend * 0.74);
  }

  const cottageDist = Math.hypot(x - COTTAGE_POS.x, z - COTTAGE_POS.z);
  if (cottageDist < 11) {
    const cBlend = Math.max(0, 1 - cottageDist / 11);
    h = THREE.MathUtils.lerp(h, 0.95, cBlend * 0.88);
  }

  const kiryanaDist = Math.hypot(x - KIRYANA_POS.x, z - KIRYANA_POS.z);
  if (kiryanaDist < 7.5) {
    const kBlend = Math.max(0, 1 - kiryanaDist / 7.5);
    h = THREE.MathUtils.lerp(h, 0.7, kBlend * 0.85);
  }

  const roadDist = getRoadDistance(x, z);
  if (roadDist < 5.2) {
    const rBlend = Math.max(0, 1 - roadDist / 5.2);
    h = THREE.MathUtils.lerp(h, 2.2, rBlend * 0.85);
  }

  const summitDist = Math.hypot(x - MONASTERY_POS.x, z - MONASTERY_POS.z);
  const summitElevation = 14.2;
  if (summitDist < 30) {
    const ridgeWeight = Math.cos(Math.min(1, summitDist / 30) * Math.PI * 0.5);
    const plateauH =
      summitDist < 12.5
        ? summitElevation
        : THREE.MathUtils.lerp(h, summitElevation, ridgeWeight * ridgeWeight);
    h = Math.max(h, plateauH);
    if (summitDist < 12.5) {
      h = THREE.MathUtils.lerp(h, summitElevation, 0.95);
    }
  }

  const trekDist = getTrekDistance(x, z);
  if (trekDist < 7.5 && z <= -12 && z >= -68) {
    const tClimb = THREE.MathUtils.clamp((-12 - z) / 53, 0, 1);
    const targetRampH = 0.8 + Math.pow(tClimb, 1.35) * (summitElevation - 0.8);
    const rampBlend = Math.max(0, 1 - trekDist / 7.5);
    h = THREE.MathUtils.lerp(h, targetRampH, rampBlend * 0.88);
  }

  const streamDist = Math.abs(x - getStreamX(z));
  if (streamDist < 7.8) {
    const sFactor = Math.cos((streamDist / 7.8) * Math.PI * 0.5);
    h -= sFactor * sFactor * 3.15;
  }

  return h;
}

/**
 * Supports walking smoothly across both the Wooden Arch Bridge (z = 0)
 * and the Suspension Jhula Pul (z = 26).
 */
export function getBridgeDeckHeight(x, z) {
  // 1. Main Wooden Arch Bridge
  const dx = x - BRIDGE_CENTER.x;
  const dz = z - BRIDGE_CENTER.z;
  if (Math.abs(dx) <= BRIDGE_HALF_LEN && Math.abs(dz) <= BRIDGE_HALF_WIDTH) {
    const t = dx / BRIDGE_HALF_LEN;
    return 0.48 + Math.cos(t * Math.PI * 0.5) * 1.45;
  }

  // 2. Swaying Suspension Bridge (Jhula Pul)
  const jCenterX = getStreamX(JHULA_BRIDGE_Z);
  const jdx = x - jCenterX;
  const jdz = z - JHULA_BRIDGE_Z;
  if (Math.abs(jdx) <= JHULA_HALF_LEN && Math.abs(jdz) <= JHULA_HALF_WIDTH) {
    const jt = jdx / JHULA_HALF_LEN;
    // Slight realistic suspension dip in center
    return 1.35 - Math.cos(jt * Math.PI * 0.5) * 0.28;
  }

  return null;
}

export function getSurfaceHeight(x, z) {
  const bridgeH = getBridgeDeckHeight(x, z);
  const terrainH = getTerrainHeight(x, z);
  if (bridgeH !== null) {
    return Math.max(bridgeH, terrainH);
  }
  return terrainH;
}

/* ==========================================================================
   PROCEDURAL TEXTURES
   ========================================================================== */
function createWoodGrainTexture(baseHex, streakHex) {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 256, 256);
  ctx.strokeStyle = streakHex;
  ctx.lineWidth = 2.5;
  for (let y = 6; y < 256; y += 10) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.bezierCurveTo(80, y + 4, 176, y - 4, 256, y);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

function createSoftCircleTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  const grad = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
  grad.addColorStop(0, 'rgba(255, 250, 220, 1)');
  grad.addColorStop(0.45, 'rgba(255, 232, 160, 0.75)');
  grad.addColorStop(1, 'rgba(255, 232, 160, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(canvas);
}

function createSignboardTexture(title, subtitle, bg = '#4a2e1a', border = '#f6c465') {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 160;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 512, 160);
  ctx.strokeStyle = border;
  ctx.lineWidth = 8;
  ctx.strokeRect(8, 8, 496, 144);

  ctx.fillStyle = '#fff5dc';
  ctx.font = 'bold 40px "Segoe UI", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(title, 256, 72);

  ctx.fillStyle = '#ffd07b';
  ctx.font = 'bold 26px "Segoe UI", sans-serif';
  ctx.fillText(subtitle, 256, 122);
  return new THREE.CanvasTexture(canvas);
}

/* ==========================================================================
   MAIN WORLD BUILDER
   ========================================================================== */
export function createWorld(scene) {
  const worldGroup = new THREE.Group();
  scene.add(worldGroup);

  const sharedTimeUniform = { value: 0 };
  const woodTex = createWoodGrainTexture('#8c5933', 'rgba(48, 26, 10, 0.25)');

  // 1. Sky Dome + Jagged Snow-Dusted Dhauladhar Range
  const sky = createSkyDome(worldGroup);
  createDhauladharRange(worldGroup);

  // 2. Rolling Terrain with Trail, Trek, Step-Farms & Underwater Caustics
  createTerrain(worldGroup, sharedTimeUniform);

  // 3. Crystal-Clear Stream + Boulders + Cairns + Log Plank + Rowboat + Bridges
  const waterData = createStream(worldGroup, sharedTimeUniform);
  const streambedDetails = createStreambedEcosystem(worldGroup, woodTex);
  const rowboat = createVillageRowboat(worldGroup, woodTex);
  createArchBridge(worldGroup, woodTex);
  const jhulaBridge = createSuspensionBridge(worldGroup, woodTex);
  createRoadCulvertBridges(worldGroup);

  // 4. All Cultural & Village Landmarks
  const cottageData = createKangraCottage(worldGroup, woodTex);
  const chaiStall = createChaiStall(worldGroup, woodTex);
  const kiryana = createKiryanaStore(worldGroup, woodTex);
  const gharat = createGharatWatermill(worldGroup, woodTex);
  const shrine = createMandirShrine(worldGroup);
  const bodhMath = createBodhMath(worldGroup, woodTex);
  const prayerFlags = createPrayerFlags(worldGroup);

  // 5. Palampur Tea Terraces, Step-Farms, Mile Stones, Naun Spring & Benches
  createTeaTerracesAndStepFarms(worldGroup);
  createMileMarkersAndNaun(worldGroup);
  const benches = BENCH_CONFIGS.map((cfg) => createBench(worldGroup, cfg, woodTex));
  createTrekSignposts(worldGroup, woodTex);

  // 6. Trees, Wind-Swaying Grass & Wildflowers
  createTrees(worldGroup);
  createGrassAndFlowers(worldGroup, sharedTimeUniform);

  // 7. Pollen Motes, Under-Tinted Clouds & Footstep Ripples
  const pollen = createPollen(worldGroup);
  const clouds = createClouds(worldGroup);
  const footRipples = createFootRippleManager(worldGroup);

  function updateWorld(elapsed, dt, isGoldenAfternoon, sunDir) {
    sharedTimeUniform.value = elapsed;

    waterData.uniforms.uTime.value = elapsed;
    if (sunDir) waterData.uniforms.uSunDir.value.copy(sunDir).normalize();
    waterData.uniforms.uSkyColor.value.set(isGoldenAfternoon ? '#ffbe82' : '#bde8ff');
    waterData.uniforms.uSunColor.value.set(isGoldenAfternoon ? '#ffe5b0' : '#ffffff');

    // Expanding water ripples
    for (const r of streambedDetails.ripples) {
      r.phase = (r.phase + dt * 0.42) % 1;
      const scale = 0.65 + r.phase * 2.15;
      r.mesh.scale.set(scale, scale, 1);
      r.mesh.material.opacity = (1 - r.phase) * 0.56;
    }
    footRipples.update(dt);

    // Spinning Gharat Waterwheel
    gharat.wheel.rotation.z -= dt * 1.45;

    // Gentle sway on Jhula Pul suspension cables
    jhulaBridge.deckGroup.rotation.x = Math.sin(elapsed * 1.4) * 0.015;

    // Moored rowboat bob
    rowboat.position.y = WATER_LEVEL + 0.06 + Math.sin(elapsed * 1.5) * 0.04;
    rowboat.rotation.z = Math.sin(elapsed * 1.1) * 0.035;
    rowboat.rotation.x = Math.cos(elapsed * 0.9) * 0.025;

    // Rising smoke & steam (Cottage, Siddu steamer, Chai kettle, Mandir agarbatti)
    for (const puff of cottageData.smokePuffs) {
      puff.phase = (puff.phase + dt * 0.24) % 1;
      puff.mesh.position.y = puff.phase * 3.8;
      puff.mesh.position.x = Math.sin(elapsed * 0.9 + puff.offset) * 0.35 + puff.phase * 0.7;
      puff.mesh.scale.setScalar(0.45 + puff.phase * 1.1);
      puff.mesh.material.opacity = (1 - puff.phase) * 0.36;
    }
    for (const steam of chaiStall.steamPuffs) {
      steam.phase = (steam.phase + dt * 0.45) % 1;
      steam.mesh.position.y = steam.phase * 1.15;
      steam.mesh.position.x = Math.sin(elapsed * 2 + steam.offset) * 0.1;
      steam.mesh.scale.setScalar(0.4 + steam.phase * 0.7);
      steam.mesh.material.opacity = (1 - steam.phase) * 0.38;
    }
    for (const inc of shrine.incensePuffs) {
      inc.phase = (inc.phase + dt * 0.35) % 1;
      inc.mesh.position.y = inc.phase * 1.4;
      inc.mesh.position.x = Math.sin(elapsed * 1.8 + inc.offset) * 0.12;
      inc.mesh.scale.setScalar(0.35 + inc.phase * 0.8);
      inc.mesh.material.opacity = (1 - inc.phase) * 0.4;
    }

    // Mandir bell swing decay
    if (shrine.bellSwing > 0.001) {
      shrine.bellTimer += dt * 11;
      shrine.bellPivot.rotation.z = Math.sin(shrine.bellTimer) * shrine.bellSwing;
      shrine.bellSwing *= Math.pow(0.32, dt);
    } else {
      shrine.bellPivot.rotation.z = THREE.MathUtils.lerp(shrine.bellPivot.rotation.z, 0, dt * 6);
    }

    // Bodh Math spinning prayer wheels
    for (const wheel of bodhMath.wheels) {
      if (wheel.spinSpeed > 0.05) {
        wheel.mesh.rotation.y += wheel.spinSpeed * dt;
        wheel.spinSpeed *= Math.pow(0.45, dt);
      } else {
        wheel.mesh.rotation.y += dt * 0.25;
      }
    }

    // Fluttering colorful Lungta prayer flags smoothly around their rope axis
    for (const flag of prayerFlags) {
      flag.mesh.rotation.z = Math.sin(elapsed * 3.8 + flag.phase) * 0.26 + 0.1;
    }

    // Floating circular golden pollen
    const posAttr = pollen.geometry.attributes.position;
    for (let i = 0; i < posAttr.count; i++) {
      let px = posAttr.getX(i) + Math.sin(elapsed * 0.4 + i) * 0.35 * dt;
      let py = posAttr.getY(i) + Math.sin(elapsed * 0.9 + i * 1.7) * 0.16 * dt;
      let pz = posAttr.getZ(i) + Math.cos(elapsed * 0.35 + i) * 0.35 * dt;
      if (px > 55) px = -55;
      if (px < -55) px = 55;
      posAttr.setXYZ(i, px, py, pz);
    }
    posAttr.needsUpdate = true;

    // Warm under-tinted clouds during Golden Afternoon
    clouds.mat.color.set(isGoldenAfternoon ? 0xffe6cc : 0xffffff);
    clouds.mat.emissive.set(isGoldenAfternoon ? 0x5c2d18 : 0x102030);
    clouds.mat.emissiveIntensity = isGoldenAfternoon ? 0.22 : 0.05;
    for (const cloud of clouds.list) {
      cloud.mesh.position.x += cloud.speed * dt;
      if (cloud.mesh.position.x > 165) cloud.mesh.position.x = -165;
    }

    const hearthStrength = isGoldenAfternoon ? 1.25 + Math.sin(elapsed * 5.0) * 0.12 : 0.38;
    cottageData.windowMat.emissiveIntensity = hearthStrength;
    cottageData.hearthLight.intensity = isGoldenAfternoon ? 2.5 : 0.65;
    gharat.windowMat.emissiveIntensity = hearthStrength;
  }

  return {
    sky,
    benches,
    cottageData,
    chaiStall,
    kiryana,
    gharat,
    shrine,
    bodhMath,
    ringBell: () => {
      shrine.bellSwing = 0.48;
      shrine.bellTimer = 0;
    },
    spinPrayerWheels: () => {
      for (const w of bodhMath.wheels) w.spinSpeed = 12;
    },
    spawnFootRipple: (x, z) => footRipples.spawn(x, z),
    updateWorld
  };
}

/* ==========================================================================
   1. SKY DOME & JAGGED DHAULADHAR GRANITE-AND-SNOW RANGE
   ========================================================================== */
function createSkyDome(parent) {
  const skyGeo = new THREE.SphereGeometry(390, 36, 24);
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      topColor: { value: new THREE.Color('#4a72b8') },
      horizonColor: { value: new THREE.Color('#ffbd80') }
    },
    vertexShader: `
      varying vec3 vWorldPosition;
      void main() {
        vec4 worldPos = modelMatrix * vec4(position, 1.0);
        vWorldPosition = worldPos.xyz;
        gl_Position = projectionMatrix * viewMatrix * worldPos;
      }
    `,
    fragmentShader: `
      uniform vec3 topColor;
      uniform vec3 horizonColor;
      varying vec3 vWorldPosition;
      void main() {
        float h = clamp(normalize(vWorldPosition).y * 1.55, 0.0, 1.0);
        vec3 col = mix(horizonColor, topColor, pow(h, 0.65));
        gl_FragColor = vec4(col, 1.0);
      }
    `
  });

  const skyMesh = new THREE.Mesh(skyGeo, skyMat);
  parent.add(skyMesh);
  return skyMesh;
}

/**
 * Multi-peak jagged Dhauladhar Range: dark granite steep cliffs with
 * normal-and-noise blended snow resting naturally on upper ledges and gullies!
 */
function createDhauladharRange(parent) {
  const mountainGroup = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    flatShading: true,
    roughness: 0.9,
    metalness: 0.04
  });

  const rockCol = new THREE.Color(0x475569);
  const snowCol = new THREE.Color(0xf8fbff);
  const tmpCol = new THREE.Color();

  const peakCount = 36;
  for (let i = 0; i < peakCount; i++) {
    const t = i / (peakCount - 1);
    const angle = THREE.MathUtils.lerp(-Math.PI * 0.96, -Math.PI * 0.04, t);
    const radius = 238 + (i % 3) * 24;
    const px = Math.cos(angle) * radius;
    const pz = Math.sin(angle) * radius;

    const height = 78 + Math.sin(i * 1.8) * 22 + (i % 3) * 16;
    const baseRadius = 50 + (i % 4) * 10;

    const geo = new THREE.ConeGeometry(baseRadius, height, 9, 7);
    const pos = geo.attributes.position;
    for (let k = 0; k < pos.count; k++) {
      const vx = pos.getX(k);
      const vy = pos.getY(k);
      const vz = pos.getZ(k);
      const disp =
        1 +
        0.22 * Math.sin(vx * 0.16 + i * 1.3) +
        0.18 * Math.cos(vz * 0.18 - i * 0.9) +
        0.1 * Math.sin(vy * 0.25 + vx * 0.1);
      pos.setXYZ(k, vx * disp, vy, vz * disp);
    }
    geo.computeVertexNormals();

    const norm = geo.attributes.normal;
    const colors = new Float32Array(pos.count * 3);
    for (let k = 0; k < pos.count; k++) {
      const vy = pos.getY(k);
      const ny = norm.getY(k);
      const heightRatio = (vy + height * 0.5) / height;
      const snowScore = heightRatio * 0.85 + ny * 0.45 + Math.sin(pos.getX(k) * 0.22) * 0.08;
      const snowBlend = THREE.MathUtils.smoothstep(snowScore, 0.58, 0.82);
      tmpCol.copy(rockCol).lerp(snowCol, snowBlend);
      colors[k * 3] = tmpCol.r;
      colors[k * 3 + 1] = tmpCol.g;
      colors[k * 3 + 2] = tmpCol.b;
    }
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

    const peak = new THREE.Mesh(geo, mat);
    peak.position.set(px, height * 0.41 - 4, pz);
    mountainGroup.add(peak);
  }

  parent.add(mountainGroup);
}

/* ==========================================================================
   2. TERRAIN WITH TREK TRAIL, STEP-FARMS & CAUSTICS
   ========================================================================== */
function createTerrain(parent, timeUniform) {
  const size = 230;
  const segments = 200;
  const geo = new THREE.PlaneGeometry(size, size, segments, segments);
  geo.rotateX(-Math.PI / 2);

  const pos = geo.attributes.position;
  const colors = new Float32Array(pos.count * 3);

  const grassA = new THREE.Color(0x47853c);
  const grassB = new THREE.Color(0x6da84e);
  const trailCol = new THREE.Color(0xc9a477);
  const trekCol = new THREE.Color(0xb89c78);
  const roadCol = new THREE.Color(0x7d8287);
  const bankCol = new THREE.Color(0x9b9079);
  const riverbedCol = new THREE.Color(0x4a7363);
  const anganCol = new THREE.Color(0xc8754b); // Ochre red-clay courtyard
  const tmpColor = new THREE.Color();

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const y = getTerrainHeight(x, z);
    pos.setY(i, y);

    const n = 0.5 + 0.5 * Math.sin(x * 0.08 + z * 0.06) * Math.cos(x * 0.04 - z * 0.05);
    tmpColor.copy(grassA).lerp(grassB, n);

    const trailDist = getTrailDistance(x, z);
    if (trailDist < 2.7) {
      const tBlend = Math.pow(Math.max(0, 1 - trailDist / 2.7), 1.3);
      tmpColor.lerp(trailCol, tBlend * 0.92);
    }

    const trekDist = getTrekDistance(x, z);
    if (trekDist < 2.4) {
      const mBlend = Math.pow(Math.max(0, 1 - trekDist / 2.4), 1.2);
      tmpColor.lerp(trekCol, mBlend * 0.88);
    }

    // Ochre mud-plastered angan around Meera's cottage
    const anganDist = Math.hypot(x - (COTTAGE_POS.x - 3), z - (COTTAGE_POS.z - 2));
    if (anganDist < 5.5) {
      tmpColor.lerp(anganCol, (1 - anganDist / 5.5) * 0.65);
    }

    // Stone courtyard around Bodh Math
    const summitDist = Math.hypot(x - MONASTERY_POS.x, z - MONASTERY_POS.z);
    if (summitDist < 11) {
      const sBlend = Math.max(0, 1 - summitDist / 11);
      tmpColor.lerp(new THREE.Color(0xc7bca8), sBlend * 0.85);
    }

    const roadDist = getRoadDistance(x, z);
    if (roadDist < 2.9) {
      const rBlend = Math.max(0, 1 - roadDist / 2.9);
      tmpColor.lerp(roadCol, rBlend * 0.9);
    }

    const streamDist = Math.abs(x - getStreamX(z));
    if (streamDist < 6.4 && y < WATER_LEVEL + 0.85) {
      const sBlend = Math.max(0, 1 - streamDist / 6.4);
      tmpColor.lerp(bankCol, sBlend * 0.78);
      if (y < WATER_LEVEL - 0.1) {
        tmpColor.lerp(riverbedCol, 0.78);
      }
    }

    colors[i * 3] = tmpColor.r;
    colors[i * 3 + 1] = tmpColor.g;
    colors[i * 3 + 2] = tmpColor.b;
  }

  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();

  const mat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.9,
    metalness: 0.02
  });

  mat.customProgramCacheKey = () => 'terrain-caustics';
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = timeUniform;
    shader.uniforms.uWaterLevel = { value: WATER_LEVEL };

    shader.vertexShader =
      `varying vec3 vTerrainWorldPos;\n` +
      shader.vertexShader.replace(
        '#include <project_vertex>',
        `
        #include <project_vertex>
        vTerrainWorldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;
        `
      );

    shader.fragmentShader =
      `
      uniform float uTime;
      uniform float uWaterLevel;
      varying vec3 vTerrainWorldPos;

      float riverCaustics(vec2 uv, float t) {
        vec2 p = uv * 1.15;
        float c1 = sin(p.x * 3.1 + t * 1.45 + sin(p.y * 2.6 - t * 1.15));
        float c2 = sin(p.y * 3.4 - t * 1.3 + cos(p.x * 2.8 + t * 1.25));
        float net = 1.0 - abs(c1 + c2) * 0.5;
        return pow(clamp(net, 0.0, 1.0), 5.5);
      }
      \n` +
      shader.fragmentShader.replace(
        '#include <dithering_fragment>',
        `
        if (vTerrainWorldPos.y < uWaterLevel + 0.06) {
          float subDepth = clamp((uWaterLevel + 0.06 - vTerrainWorldPos.y) * 2.2, 0.0, 1.0);
          float c = riverCaustics(vTerrainWorldPos.xz, uTime);
          gl_FragColor.rgb += vec3(0.32, 0.48, 0.45) * c * subDepth;
        }
        #include <dithering_fragment>
        `
      );
  };

  const terrain = new THREE.Mesh(geo, mat);
  terrain.receiveShadow = true;
  parent.add(terrain);
}

/* ==========================================================================
   3. CRYSTAL-CLEAR WATER, BOULDERS, CAIRNS, LOG PLANK & BRIDGES
   ========================================================================== */
function createStream(parent, timeUniform) {
  const lengthSegs = 140;
  const widthSegs = 16;
  const width = 11.2;
  const positions = [];
  const depths = [];
  const indices = [];

  for (let i = 0; i <= lengthSegs; i++) {
    const t = i / lengthSegs;
    const z = THREE.MathUtils.lerp(-105, 105, t);
    const cx = getStreamX(z);

    for (let j = 0; j <= widthSegs; j++) {
      const u = j / widthSegs - 0.5;
      const x = cx + u * width;
      const bedY = getTerrainHeight(x, z);
      const depth = Math.max(0, WATER_LEVEL - bedY);

      positions.push(x, WATER_LEVEL, z);
      depths.push(depth);

      if (i < lengthSegs && j < widthSegs) {
        const a = i * (widthSegs + 1) + j;
        const b = a + widthSegs + 1;
        indices.push(a, b, a + 1);
        indices.push(a + 1, b, b + 1);
      }
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('aDepth', new THREE.Float32BufferAttribute(depths, 1));
  geo.setIndex(indices);
  geo.computeVertexNormals();

  const uniforms = {
    uTime: timeUniform,
    uSunDir: { value: new THREE.Vector3(-0.6, 0.55, -0.5).normalize() },
    uSkyColor: { value: new THREE.Color('#ffbe82') },
    uSunColor: { value: new THREE.Color('#ffe5b0') },
    uShallowColor: { value: new THREE.Color('#5be0d2') },
    uDeepColor: { value: new THREE.Color('#0c6978') }
  };

  const waterMat = new THREE.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    vertexShader: `
      attribute float aDepth;
      uniform float uTime;
      varying vec3 vWorldPos;
      varying float vDepth;

      void main() {
        vDepth = aDepth;
        vec3 pos = position;
        pos.y += sin(pos.x * 1.4 + uTime * 1.8) * 0.015 + cos(pos.z * 1.1 - uTime * 1.4) * 0.015;
        vec4 world = modelMatrix * vec4(pos, 1.0);
        vWorldPos = world.xyz;
        gl_Position = projectionMatrix * viewMatrix * world;
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform vec3 uSunDir;
      uniform vec3 uSkyColor;
      uniform vec3 uSunColor;
      uniform vec3 uShallowColor;
      uniform vec3 uDeepColor;

      varying vec3 vWorldPos;
      varying float vDepth;

      void main() {
        if (vDepth <= 0.01) discard;

        vec2 p = vWorldPos.xz;
        float w1 = sin(p.x * 2.6 + p.y * 1.9 - uTime * 2.1);
        float w2 = cos(p.x * 3.8 - p.y * 2.9 + uTime * 1.7);
        float w3 = sin(p.x * 6.5 + p.y * 5.2 - uTime * 2.8) * 0.45;
        vec3 n = normalize(vec3((w1 + w3) * 0.09, 1.0, (w2 - w3) * 0.09));

        vec3 viewDir = normalize(cameraPosition - vWorldPos);
        float fresnel = pow(1.0 - max(dot(viewDir, n), 0.0), 3.2);

        float depthFactor = clamp(vDepth / 1.9, 0.0, 1.0);
        vec3 waterBody = mix(uShallowColor, uDeepColor, depthFactor);

        vec3 color = mix(waterBody, uSkyColor, fresnel * 0.55);

        vec3 halfVec = normalize(uSunDir + viewDir);
        float spec = pow(max(dot(n, halfVec), 0.0), 110.0);
        color += uSunColor * spec * 1.55;

        float edgeFoam = smoothstep(0.24, 0.03, vDepth) * (0.65 + 0.35 * sin(p.y * 4.5 + uTime * 2.5));
        color = mix(color, vec3(0.95, 0.99, 1.0), edgeFoam * 0.72);

        float alpha = mix(0.18, 0.58, depthFactor) + fresnel * 0.25 + spec * 0.4 + edgeFoam * 0.35;
        gl_FragColor = vec4(color, clamp(alpha, 0.0, 0.92));
      }
    `
  });

  const waterMesh = new THREE.Mesh(geo, waterMat);
  waterMesh.renderOrder = 3;
  parent.add(waterMesh);
  return { mesh: waterMesh, uniforms };
}

function createSculptedBoulder(radius, mossCap = true, seedOffset = 0, granite = false) {
  const group = new THREE.Group();
  const geo = new THREE.IcosahedronGeometry(radius, 2);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const deform =
      1 +
      0.18 * Math.sin(x * 2.4 + seedOffset) +
      0.14 * Math.cos(z * 2.1 - seedOffset);
    pos.setXYZ(i, x * deform, y * 0.72 * deform, z * deform);
  }
  geo.computeVertexNormals();

  const rockMat = new THREE.MeshStandardMaterial({
    color: granite ? 0xb8bec4 : 0x6f7980,
    roughness: 0.85
  });
  const rock = new THREE.Mesh(geo, rockMat);
  rock.castShadow = true;
  rock.receiveShadow = true;
  group.add(rock);

  if (mossCap) {
    const mossGeo = new THREE.SphereGeometry(radius * 0.72, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.5);
    const mossMat = new THREE.MeshStandardMaterial({ color: 0x4f8e48, roughness: 0.88 });
    const moss = new THREE.Mesh(mossGeo, mossMat);
    moss.position.y = radius * 0.24;
    moss.scale.set(1.05, 0.48, 0.95);
    group.add(moss);
  }

  return group;
}

function createStreambedEcosystem(parent, woodTex) {
  const ripples = [];
  const pebbleMat = new THREE.MeshStandardMaterial({ color: 0x9aa09a, roughness: 0.82 });
  const lilyMat = new THREE.MeshStandardMaterial({ color: 0x4b9944, roughness: 0.65, side: THREE.DoubleSide });
  const lotusMat = new THREE.MeshStandardMaterial({ color: 0xf7b2c4, roughness: 0.5 });
  const reedMat = new THREE.MeshStandardMaterial({ color: 0x3b7d4a, roughness: 0.78 });

  // Granite boulders & mossy river stones
  for (let i = 0; i < 40; i++) {
    const z = THREE.MathUtils.lerp(-65, 65, i / 39);
    const sx = getStreamX(z);
    const offsetX = Math.sin(i * 3.7) * 4.0;
    const bx = sx + offsetX;
    const by = getTerrainHeight(bx, z);
    const radius = 0.46 + (i % 4) * 0.24;

    const boulder = createSculptedBoulder(radius, by > WATER_LEVEL - 0.55, i * 1.3, i % 3 === 0);
    boulder.position.set(bx, by + radius * 0.15, z);
    boulder.rotation.y = i * 1.1;
    parent.add(boulder);

    if (Math.abs(by - WATER_LEVEL) < 0.48 && i % 2 === 0) {
      const ringGeo = new THREE.RingGeometry(radius * 0.95, radius * 1.07, 28);
      ringGeo.rotateX(-Math.PI / 2);
      const ringMat = new THREE.MeshBasicMaterial({
        color: 0xf0fcff,
        transparent: true,
        opacity: 0.48,
        depthWrite: false
      });
      const ring = new THREE.Mesh(ringGeo, ringMat);
      ring.position.set(bx, WATER_LEVEL + 0.025, z);
      parent.add(ring);
      ripples.push({ mesh: ring, phase: (i * 0.27) % 1 });
    }
  }

  // Stacked River-Stone Cairns along the banks (Authentic Detail #11)
  const cairnSpots = [
    [getStreamX(6.5) - 5.0, 6.5],
    [getStreamX(-17) + 4.9, -17],
    [getStreamX(20) + 5.1, 20]
  ];
  for (const [cx, cz] of cairnSpots) {
    const cy = getTerrainHeight(cx, cz);
    for (let s = 0; s < 5; s++) {
      const r = 0.28 - s * 0.04;
      const stone = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.9, r, 0.11, 10), pebbleMat);
      stone.position.set(cx, cy + 0.06 + s * 0.1, cz);
      stone.castShadow = true;
      parent.add(stone);
    }
  }

  // Mossy Wooden Log Plank crossing at z = -36 (Authentic Detail #12)
  const logX = getStreamX(-36);
  const log = new THREE.Mesh(
    new THREE.CylinderGeometry(0.32, 0.36, 9.8, 12),
    new THREE.MeshStandardMaterial({ map: woodTex, color: 0x5c3e26, roughness: 0.9 })
  );
  log.rotation.z = Math.PI * 0.5;
  log.position.set(logX, WATER_LEVEL + 0.38, -36);
  log.castShadow = true;
  parent.add(log);

  // Riverbed pebbles
  for (let i = 0; i < 72; i++) {
    const z = (Math.sin(i * 5.9) * 0.5 + 0.5) * 90 - 45;
    const sx = getStreamX(z) + Math.cos(i * 4.3) * 3.4;
    const sy = getTerrainHeight(sx, z);
    const pebble = new THREE.Mesh(new THREE.SphereGeometry(0.16 + (i % 3) * 0.07, 10, 8), pebbleMat);
    pebble.scale.set(1.2, 0.55, 1.0);
    pebble.position.set(sx, sy + 0.04, z);
    parent.add(pebble);
  }

  // Lily pads & lotuses
  for (let i = 0; i < 24; i++) {
    const z = THREE.MathUtils.lerp(-36, 36, i / 23);
    if (Math.abs(z) < 3.2 || Math.abs(z - JHULA_BRIDGE_Z) < 3.0) continue;
    const side = i % 2 === 0 ? -1 : 1;
    const lx = getStreamX(z) + side * (2.1 + (i % 3) * 0.55);
    const padGeo = new THREE.CircleGeometry(0.45 + (i % 3) * 0.12, 18, 0.2, Math.PI * 1.85);
    padGeo.rotateX(-Math.PI / 2);
    const pad = new THREE.Mesh(padGeo, lilyMat);
    pad.position.set(lx, WATER_LEVEL + 0.028, z);
    pad.rotation.y = i * 1.4;
    parent.add(pad);

    if (i % 3 === 0) {
      const lotus = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 8), lotusMat);
      lotus.scale.set(1.2, 0.65, 1.2);
      lotus.position.set(lx, WATER_LEVEL + 0.08, z);
      parent.add(lotus);
    }
  }

  // Reeds
  for (let i = 0; i < 38; i++) {
    const z = THREE.MathUtils.lerp(-42, 42, i / 37);
    const rx = getStreamX(z) + Math.sin(i * 7.1) * 3.2;
    const ry = getTerrainHeight(rx, z);
    const reed = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.9, 6), reedMat);
    reed.position.set(rx, ry + 0.38, z);
    reed.rotation.z = Math.sin(i) * 0.18;
    parent.add(reed);
  }

  const boatPos = { x: getStreamX(-12) - 0.6, z: -12 };
  const boatRingGeo = new THREE.RingGeometry(1.5, 1.68, 32);
  boatRingGeo.rotateX(-Math.PI / 2);
  const boatRing = new THREE.Mesh(
    boatRingGeo,
    new THREE.MeshBasicMaterial({ color: 0xf0fcff, transparent: true, opacity: 0.48, depthWrite: false })
  );
  boatRing.position.set(boatPos.x, WATER_LEVEL + 0.03, boatPos.z);
  parent.add(boatRing);
  ripples.push({ mesh: boatRing, phase: 0.1 });

  return { ripples };
}

function createFootRippleManager(parent) {
  const active = [];
  const geo = new THREE.RingGeometry(0.22, 0.3, 24);
  geo.rotateX(-Math.PI / 2);

  function spawn(x, z) {
    const mat = new THREE.MeshBasicMaterial({
      color: 0xf4fdff,
      transparent: true,
      opacity: 0.72,
      depthWrite: false
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(x, WATER_LEVEL + 0.035, z);
    parent.add(mesh);
    active.push({ mesh, life: 1.0 });
  }

  function update(dt) {
    for (let i = active.length - 1; i >= 0; i--) {
      const r = active[i];
      r.life -= dt * 0.9;
      const s = 1 + (1 - r.life) * 3.6;
      r.mesh.scale.set(s, 1, s);
      r.mesh.material.opacity = Math.max(0, r.life * 0.65);
      if (r.life <= 0) {
        parent.remove(r.mesh);
        r.mesh.material.dispose();
        active.splice(i, 1);
      }
    }
  }

  return { spawn, update };
}

function createVillageRowboat(parent, woodTex) {
  const boat = new THREE.Group();
  const bx = getStreamX(-12) - 0.6;
  const bz = -12;
  boat.position.set(bx, WATER_LEVEL + 0.06, bz);
  boat.rotation.y = 0.32;

  const hullMat = new THREE.MeshStandardMaterial({ map: woodTex, color: 0xb66a3c, roughness: 0.72 });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0xf4ead8, roughness: 0.6 });
  const seatMat = new THREE.MeshStandardMaterial({ map: woodTex, color: 0x7c4a27, roughness: 0.8 });

  const hull = new THREE.Mesh(new THREE.CylinderGeometry(0.82, 0.56, 2.8, 16), hullMat);
  hull.rotation.x = Math.PI * 0.5;
  hull.scale.set(1.0, 1.0, 0.52);
  hull.castShadow = true;
  boat.add(hull);

  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.9, 0.06, 10, 24), trimMat);
  rim.rotation.x = Math.PI * 0.5;
  rim.scale.set(0.88, 1.52, 1.0);
  rim.position.y = 0.34;
  boat.add(rim);

  const seat = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.08, 0.34), seatMat);
  seat.position.set(0, 0.25, 0);
  boat.add(seat);

  for (const side of [-1, 1]) {
    const oar = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 2.1, 8), seatMat);
    oar.rotation.z = Math.PI * 0.5;
    oar.rotation.y = side * 0.25;
    oar.position.set(side * 0.75, 0.32, 0.25);
    boat.add(oar);
  }

  const lantern = new THREE.Mesh(
    new THREE.SphereGeometry(0.11, 10, 8),
    new THREE.MeshStandardMaterial({ color: 0xffdf8e, emissive: 0xffa73b, emissiveIntensity: 1.2 })
  );
  lantern.position.set(0, 0.48, 1.15);
  boat.add(lantern);

  parent.add(boat);
  return boat;
}

function createArchBridge(parent, woodTex) {
  const bridge = new THREE.Group();
  bridge.position.set(BRIDGE_CENTER.x, 0, BRIDGE_CENTER.z);

  const woodMat = new THREE.MeshStandardMaterial({ map: woodTex, color: 0x8f5d38, roughness: 0.85 });
  const darkWoodMat = new THREE.MeshStandardMaterial({ map: woodTex, color: 0x5c3a21, roughness: 0.88 });

  const plankCount = 26;
  for (let i = 0; i < plankCount; i++) {
    const t = (i / (plankCount - 1)) * 2 - 1;
    const px = t * BRIDGE_HALF_LEN;
    const py = 0.45 + Math.cos(t * Math.PI * 0.5) * 1.45;
    const nextT = ((i + 0.5) / (plankCount - 1)) * 2 - 1;
    const slope = -Math.sin(nextT * Math.PI * 0.5) * 0.22;

    const plank = new THREE.Mesh(
      new THREE.BoxGeometry(0.5, 0.14, BRIDGE_HALF_WIDTH * 2),
      i % 2 === 0 ? woodMat : darkWoodMat
    );
    plank.position.set(px, py, 0);
    plank.rotation.z = slope;
    plank.castShadow = true;
    plank.receiveShadow = true;
    bridge.add(plank);
  }

  const postCount = 7;
  for (const side of [-1, 1]) {
    const pz = side * (BRIDGE_HALF_WIDTH - 0.12);
    const railPoints = [];

    for (let i = 0; i < postCount; i++) {
      const t = (i / (postCount - 1)) * 2 - 1;
      const px = t * (BRIDGE_HALF_LEN - 0.35);
      const py = 0.45 + Math.cos(t * Math.PI * 0.5) * 1.45;

      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.095, 1.05, 10), darkWoodMat);
      post.position.set(px, py + 0.52, pz);
      post.castShadow = true;
      bridge.add(post);

      railPoints.push(new THREE.Vector3(px, py + 1.0, pz));
    }

    const railCurve = new THREE.CatmullRomCurve3(railPoints);
    const railGeo = new THREE.TubeGeometry(railCurve, 28, 0.075, 10, false);
    const rail = new THREE.Mesh(railGeo, woodMat);
    rail.castShadow = true;
    bridge.add(rail);
  }

  parent.add(bridge);
}

/**
 * Swaying Suspension Footbridge (Jhula Pul) at z = 26 (Authentic Detail #9)
 */
function createSuspensionBridge(parent, woodTex) {
  const group = new THREE.Group();
  const cx = getStreamX(JHULA_BRIDGE_Z);
  group.position.set(cx, 0, JHULA_BRIDGE_Z);

  const woodMat = new THREE.MeshStandardMaterial({ map: woodTex, color: 0x7b4c29, roughness: 0.88 });
  const steelMat = new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.65, roughness: 0.4 });
  const towerMat = new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.7 });

  // Steel suspension towers on both banks
  for (const tx of [-JHULA_HALF_LEN, JHULA_HALF_LEN]) {
    for (const tz of [-JHULA_HALF_WIDTH, JHULA_HALF_WIDTH]) {
      const tower = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.13, 3.6, 8), towerMat);
      tower.position.set(tx, 1.9, tz);
      tower.castShadow = true;
      group.add(tower);
    }
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.18, JHULA_HALF_WIDTH * 2), towerMat);
    bar.position.set(tx, 3.65, 0);
    group.add(bar);
  }

  const deckGroup = new THREE.Group();
  group.add(deckGroup);

  const plankCount = 24;
  for (let i = 0; i < plankCount; i++) {
    const t = (i / (plankCount - 1)) * 2 - 1;
    const px = t * JHULA_HALF_LEN;
    const py = 1.32 - Math.cos(t * Math.PI * 0.5) * 0.28;
    const plank = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.1, JHULA_HALF_WIDTH * 2), woodMat);
    plank.position.set(px, py, 0);
    plank.castShadow = true;
    deckGroup.add(plank);
  }

  // Hanging steel cables & vertical suspender wires
  for (const sz of [-JHULA_HALF_WIDTH, JHULA_HALF_WIDTH]) {
    const cablePts = [];
    for (let i = 0; i <= 12; i++) {
      const t = (i / 12) * 2 - 1;
      const px = t * JHULA_HALF_LEN;
      const cy = 3.6 - Math.cos(t * Math.PI * 0.5) * 1.45;
      cablePts.push(new THREE.Vector3(px, cy, sz));
    }
    const curve = new THREE.CatmullRomCurve3(cablePts);
    const cable = new THREE.Mesh(new THREE.TubeGeometry(curve, 24, 0.035, 6, false), steelMat);
    group.add(cable);
  }

  parent.add(group);
  return { group, deckGroup };
}

function createRoadCulvertBridges(parent) {
  const stoneMat = new THREE.MeshStandardMaterial({ color: 0x767a7e, roughness: 0.9 });
  for (const zApprox of [-53.5, 53.5]) {
    const sx = getStreamX(zApprox);
    const slab = new THREE.Mesh(new THREE.BoxGeometry(11.5, 0.7, 5.4), stoneMat);
    slab.position.set(sx, 2.0, zApprox);
    slab.castShadow = true;
    slab.receiveShadow = true;
    parent.add(slab);
  }
}

/* ==========================================================================
   4. CULTURAL LANDMARKS: KATH-KUNI COTTAGE, CHAI TAPRI, KIRYANA, GHARAT, MANDIR, BODH MATH
   ========================================================================== */
function createKangraCottage(parent, woodTex) {
  const cottage = new THREE.Group();
  const baseH = getTerrainHeight(COTTAGE_POS.x, COTTAGE_POS.z);
  cottage.position.set(COTTAGE_POS.x, baseH, COTTAGE_POS.z);
  cottage.rotation.y = -Math.PI * 0.62;

  const stoneBaseMat = new THREE.MeshStandardMaterial({ color: 0x8f8679, roughness: 0.92 });
  const plasterMat = new THREE.MeshStandardMaterial({ color: 0xf4ead7, roughness: 0.86 });
  const timberMat = new THREE.MeshStandardMaterial({ map: woodTex, color: 0x623f24, roughness: 0.84 });
  const slateMat = new THREE.MeshStandardMaterial({ color: 0x3b4654, roughness: 0.78 });
  const blueTrimMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.6 });
  const windowMat = new THREE.MeshStandardMaterial({
    color: 0xffd27d,
    emissive: 0xffaa33,
    emissiveIntensity: 1.25
  });

  const plinth = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.75, 5.8), stoneBaseMat);
  plinth.position.y = 0.37;
  plinth.castShadow = true;
  plinth.receiveShadow = true;
  cottage.add(plinth);

  const walls = new THREE.Mesh(new THREE.BoxGeometry(6.4, 3.6, 5.0), plasterMat);
  walls.position.y = 2.5;
  walls.castShadow = true;
  walls.receiveShadow = true;
  cottage.add(walls);

  // Kath-Kuni alternating horizontal deodar beams (Authentic Detail #2)
  for (const hy of [1.2, 2.1, 3.0, 3.9]) {
    const beamRing = new THREE.Mesh(new THREE.BoxGeometry(6.55, 0.18, 5.15), timberMat);
    beamRing.position.y = hy;
    cottage.add(beamRing);
  }
  for (const bx of [-3.15, 3.15]) {
    for (const bz of [-2.45, 2.45]) {
      const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 3.6, 10), timberMat);
      beam.position.set(bx, 2.5, bz);
      cottage.add(beam);
    }
  }

  // Carved Second-Story Wooden Verandah Balcony with Lal Mirch & Corn (Detail #3)
  const balcony = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.14, 1.35), timberMat);
  balcony.position.set(0, 2.85, 3.0);
  balcony.castShadow = true;
  cottage.add(balcony);

  const balRail = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.55, 0.1), timberMat);
  balRail.position.set(0, 3.18, 3.62);
  cottage.add(balRail);

  const chiliMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.6 });
  const cornMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.65 });
  for (let i = -3; i <= 3; i++) {
    const item = new THREE.Mesh(
      new THREE.ConeGeometry(0.06, 0.28, 6),
      i % 2 === 0 ? chiliMat : cornMat
    );
    item.rotation.x = Math.PI;
    item.position.set(i * 0.65, 2.65, 3.58);
    cottage.add(item);
  }

  // Heavy Overlapping Slate Roof
  const roof = new THREE.Mesh(new THREE.ConeGeometry(5.9, 2.6, 4), slateMat);
  roof.position.y = 5.5;
  roof.rotation.y = Math.PI * 0.25;
  roof.castShadow = true;
  cottage.add(roof);

  const chimney = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.48, 2.1, 10), stoneBaseMat);
  chimney.position.set(1.6, 5.6, -1.0);
  chimney.castShadow = true;
  cottage.add(chimney);

  const smokeGroup = new THREE.Group();
  smokeGroup.position.set(1.6, 6.75, -1.0);
  cottage.add(smokeGroup);
  const smokePuffs = [];
  for (let i = 0; i < 6; i++) {
    const puff = new THREE.Mesh(
      new THREE.SphereGeometry(0.28, 10, 8),
      new THREE.MeshBasicMaterial({ color: 0xf7f4ee, transparent: true, opacity: 0.3 })
    );
    smokeGroup.add(puff);
    smokePuffs.push({ mesh: puff, phase: i / 6, offset: i * 1.4 });
  }

  const door = new THREE.Mesh(new THREE.BoxGeometry(1.15, 2.05, 0.14), timberMat);
  door.position.set(0, 1.75, 2.52);
  cottage.add(door);

  const step = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.35, 1.1), stoneBaseMat);
  step.position.set(0, 0.18, 3.15);
  cottage.add(step);

  // Woven Charpai (Rope Bed) & Steaming Siddu Pot in the Angan Courtyard (Detail #4)
  const charpai = new THREE.Group();
  charpai.position.set(2.4, 0.0, 4.6);
  const frame = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.1, 1.0), timberMat);
  frame.position.y = 0.42;
  charpai.add(frame);
  const weave = new THREE.Mesh(
    new THREE.BoxGeometry(1.65, 0.06, 0.86),
    new THREE.MeshStandardMaterial({ color: 0xd9a76a, roughness: 0.95 })
  );
  weave.position.y = 0.46;
  charpai.add(weave);
  for (const [lx, lz] of [[-0.8, 0.4], [0.8, 0.4], [-0.8, -0.4], [0.8, -0.4]]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.04, 0.42, 6), timberMat);
    leg.position.set(lx, 0.21, lz);
    charpai.add(leg);
  }
  cottage.add(charpai);

  // Steaming Siddu Steamer & Tawa outside
  const potMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.6, roughness: 0.35 });
  const steamer = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.55, 14), potMat);
  steamer.position.set(-2.3, 1.02, 3.6);
  cottage.add(steamer);

  // Blue & White Painted Window Frames (Authentic Detail #5)
  const winPositions = [
    [-1.85, 2.1, 2.52, 0],
    [1.85, 2.1, 2.52, 0],
    [-3.22, 2.2, 0, Math.PI * 0.5],
    [3.22, 2.2, 0, Math.PI * 0.5]
  ];
  for (const [wx, wy, wz, ry] of winPositions) {
    const frameBox = new THREE.Mesh(new THREE.BoxGeometry(1.18, 1.18, 0.1), blueTrimMat);
    frameBox.position.set(wx, wy, wz);
    frameBox.rotation.y = ry;
    cottage.add(frameBox);

    const win = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.92, 0.14), windowMat);
    win.position.set(wx, wy, wz);
    win.rotation.y = ry;
    cottage.add(win);
  }

  const hearthLight = new THREE.PointLight(0xffad52, 2.5, 16);
  hearthLight.position.set(0, 2.7, 3.8);
  cottage.add(hearthLight);

  parent.add(cottage);
  return { group: cottage, windowMat, hearthLight, smokePuffs };
}

function createChaiStall(parent, woodTex) {
  const stall = new THREE.Group();
  const baseH = getTerrainHeight(CHAI_STALL_POS.x, CHAI_STALL_POS.z);
  stall.position.set(CHAI_STALL_POS.x, baseH, CHAI_STALL_POS.z);
  stall.rotation.y = 0.55;

  const woodMat = new THREE.MeshStandardMaterial({ map: woodTex, color: 0x7c4a26, roughness: 0.85 });
  const roofMat = new THREE.MeshStandardMaterial({ color: 0x2f6b56, roughness: 0.72 });
  const brassMat = new THREE.MeshStandardMaterial({ color: 0xe6b44c, metalness: 0.65, roughness: 0.3 });
  const cupMat = new THREE.MeshStandardMaterial({ color: 0xb9683f, roughness: 0.8 });

  const counter = new THREE.Mesh(new THREE.BoxGeometry(2.8, 1.0, 1.2), woodMat);
  counter.position.y = 0.5;
  counter.castShadow = true;
  stall.add(counter);

  for (const px of [-1.28, 1.28]) {
    for (const pz of [-0.5, 0.5]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.08, 2.4, 8), woodMat);
      post.position.set(px, 1.2, pz);
      stall.add(post);
    }
  }

  const awning = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.12, 1.85), roofMat);
  awning.position.set(0, 2.42, 0.08);
  awning.rotation.x = 0.12;
  awning.castShadow = true;
  stall.add(awning);

  const signTex = createSignboardTexture('PAHADI CHAI TAPRI', 'GARAM CHAI  •  MAGGI  •  SIDDU');
  const sign = new THREE.Mesh(
    new THREE.BoxGeometry(2.4, 0.72, 0.08),
    new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.5 })
  );
  sign.position.set(0, 2.75, 0.75);
  stall.add(sign);

  const kettle = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 10), brassMat);
  kettle.position.set(-0.45, 1.18, 0.1);
  stall.add(kettle);

  for (let i = 0; i < 3; i++) {
    const kulhad = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.055, 0.14, 10), cupMat);
    kulhad.position.set(0.35 + i * 0.25, 1.07, 0.2);
    stall.add(kulhad);
  }

  // Hanging Maggi packets strip
  const maggiMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.4 });
  for (let m = 0; m < 4; m++) {
    const pkt = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.26, 0.06), maggiMat);
    pkt.position.set(1.18, 2.0 - m * 0.28, 0.65);
    stall.add(pkt);
  }

  const steamGroup = new THREE.Group();
  steamGroup.position.set(-0.45, 1.42, 0.1);
  stall.add(steamGroup);
  const steamPuffs = [];
  for (let i = 0; i < 4; i++) {
    const p = new THREE.Mesh(
      new THREE.SphereGeometry(0.14, 8, 6),
      new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.35 })
    );
    steamGroup.add(p);
    steamPuffs.push({ mesh: p, phase: i / 4, offset: i * 1.1 });
  }

  const lantern = new THREE.PointLight(0xffb454, 1.5, 10);
  lantern.position.set(0, 2.1, 0.7);
  stall.add(lantern);

  parent.add(stall);
  return { group: stall, steamPuffs };
}

/**
 * Lala Ji's Valley Kiryana Store & Pahadi Handicraft Shop
 */
function createKiryanaStore(parent, woodTex) {
  const shop = new THREE.Group();
  const baseH = getTerrainHeight(KIRYANA_POS.x, KIRYANA_POS.z);
  shop.position.set(KIRYANA_POS.x, baseH, KIRYANA_POS.z);
  shop.rotation.y = 0.45;

  const woodMat = new THREE.MeshStandardMaterial({ map: woodTex, color: 0x734625, roughness: 0.85 });
  const wallMat = new THREE.MeshStandardMaterial({ color: 0xefe3cb, roughness: 0.88 });
  const roofMat = new THREE.MeshStandardMaterial({ color: 0x3f4e5e, roughness: 0.78 });
  const sackMat = new THREE.MeshStandardMaterial({ color: 0xc29b61, roughness: 0.92 });
  const honeyMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.25 });

  const body = new THREE.Mesh(new THREE.BoxGeometry(3.8, 2.6, 2.8), wallMat);
  body.position.y = 1.3;
  body.castShadow = true;
  shop.add(body);

  const roof = new THREE.Mesh(new THREE.ConeGeometry(3.1, 1.4, 4), roofMat);
  roof.position.y = 3.25;
  roof.rotation.y = Math.PI * 0.25;
  roof.castShadow = true;
  shop.add(roof);

  const counter = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.9, 0.8), woodMat);
  counter.position.set(0, 0.45, 1.65);
  shop.add(counter);

  const signTex = createSignboardTexture('LALA JI KIRYANA', 'HONEY  •  SHAWLS  •  DOG BISCUITS', '#233b2e', '#facc15');
  const sign = new THREE.Mesh(
    new THREE.BoxGeometry(2.8, 0.7, 0.08),
    new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.5 })
  );
  sign.position.set(0, 2.5, 1.45);
  shop.add(sign);

  // Sacks of Lal Chawal (red rice) & jars of mountain honey
  for (const sx of [-1.2, -0.65]) {
    const sack = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 0.55, 10), sackMat);
    sack.position.set(sx, 0.28, 2.25);
    shop.add(sack);
  }
  for (let h = 0; h < 3; h++) {
    const jar = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.22, 10), honeyMat);
    jar.position.set(0.5 + h * 0.25, 1.0, 1.65);
    shop.add(jar);
  }

  // Stacked colorful Kangra / Kullu shawls
  const shawlColors = [0xdc2626, 0x2563eb, 0xf59e0b];
  shawlColors.forEach((col, i) => {
    const s = new THREE.Mesh(
      new THREE.BoxGeometry(0.55, 0.1, 0.4),
      new THREE.MeshStandardMaterial({ color: col, roughness: 0.85 })
    );
    s.position.set(-0.9, 0.95 + i * 0.11, 1.65);
    shop.add(s);
  });

  parent.add(shop);
  return { group: shop };
}

/**
 * Traditional Stone Watermill (Gharat) with Spinning Wooden Wheel (Checklist #4)
 */
function createGharatWatermill(parent, woodTex) {
  const gharat = new THREE.Group();
  const baseH = getTerrainHeight(GHARAT_POS.x, GHARAT_POS.z);
  gharat.position.set(GHARAT_POS.x, Math.max(baseH, WATER_LEVEL + 0.1), GHARAT_POS.z);

  const stoneMat = new THREE.MeshStandardMaterial({ color: 0x76726a, roughness: 0.92 });
  const slateMat = new THREE.MeshStandardMaterial({ color: 0x3b444e, roughness: 0.8 });
  const woodMat = new THREE.MeshStandardMaterial({ map: woodTex, color: 0x6e4322, roughness: 0.85 });
  const windowMat = new THREE.MeshStandardMaterial({
    color: 0xffd27d,
    emissive: 0xffaa33,
    emissiveIntensity: 1.25
  });

  const hut = new THREE.Mesh(new THREE.BoxGeometry(3.4, 2.4, 3.0), stoneMat);
  hut.position.y = 1.2;
  hut.castShadow = true;
  hut.receiveShadow = true;
  gharat.add(hut);

  const roof = new THREE.Mesh(new THREE.ConeGeometry(2.8, 1.4, 4), slateMat);
  roof.position.y = 3.1;
  roof.rotation.y = Math.PI * 0.25;
  roof.castShadow = true;
  gharat.add(roof);

  const win = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.68, 0.12), windowMat);
  win.position.set(0, 1.3, 1.52);
  gharat.add(win);

  // Spinning Wooden Paddle Wheel dipping toward the stream (+X side)
  const wheel = new THREE.Group();
  wheel.position.set(1.95, 0.95, 0);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.08, 8, 18), woodMat);
  wheel.add(rim);
  for (let i = 0; i < 8; i++) {
    const paddle = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.9, 0.35), woodMat);
    paddle.rotation.z = (i / 8) * Math.PI;
    wheel.add(paddle);
  }
  gharat.add(wheel);

  parent.add(gharat);
  return { group: gharat, wheel, windowMat };
}

/**
 * Riverside Mandir with 3 Solid Stone Walls, Shivling & Golden Trishul Sanctum,
 * Marigold Garlands, Shoe Rack, Agarbatti Incense, Diyas & Brass Ghanti
 */
function createMandirShrine(parent) {
  const shrine = new THREE.Group();
  const baseH = getTerrainHeight(SHRINE_POS.x, SHRINE_POS.z);
  shrine.position.set(SHRINE_POS.x, baseH, SHRINE_POS.z);
  shrine.rotation.y = 0.8;

  const stoneMat = new THREE.MeshStandardMaterial({ color: 0xc5b8a4, roughness: 0.88 });
  const sanctumMat = new THREE.MeshStandardMaterial({ color: 0xf0dfc8, roughness: 0.85 });
  const saffronMat = new THREE.MeshStandardMaterial({ color: 0xe86f2c, roughness: 0.75 });
  const brassMat = new THREE.MeshStandardMaterial({ color: 0xf4c44e, metalness: 0.75, roughness: 0.25 });
  const graniteMat = new THREE.MeshStandardMaterial({ color: 0x1e242b, roughness: 0.3, metalness: 0.15 });
  const marigoldMat = new THREE.MeshStandardMaterial({ color: 0xffa61a, roughness: 0.65 });

  const base = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.45, 3.2), stoneMat);
  base.position.y = 0.22;
  base.castShadow = true;
  base.receiveShadow = true;
  shrine.add(base);

  // 4 Corner Stone Pillars
  for (const px of [-1.1, 1.1]) {
    for (const pz of [-1.1, 1.1]) {
      const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 2.05, 10), stoneMat);
      pillar.position.set(px, 1.45, pz);
      pillar.castShadow = true;
      shrine.add(pillar);
    }
  }

  // 3 Solid Sanctum Walls (Back + Left + Right), leaving the Front open!
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(2.35, 2.05, 0.22), sanctumMat);
  backWall.position.set(0, 1.45, -1.12);
  backWall.castShadow = true;
  backWall.receiveShadow = true;
  shrine.add(backWall);

  const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.22, 2.05, 2.35), sanctumMat);
  leftWall.position.set(-1.12, 1.45, 0);
  leftWall.castShadow = true;
  leftWall.receiveShadow = true;
  shrine.add(leftWall);

  const rightWall = new THREE.Mesh(new THREE.BoxGeometry(0.22, 2.05, 2.35), sanctumMat);
  rightWall.position.set(1.12, 1.45, 0);
  rightWall.castShadow = true;
  rightWall.receiveShadow = true;
  shrine.add(rightWall);

  // Sacred Sinhasan Pedestal & Lord Shiva Sanctum Inside the 3 Walls
  const pedestal = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.42, 0.9), stoneMat);
  pedestal.position.set(0, 0.65, -0.35);
  shrine.add(pedestal);

  // Glowing Golden Aura Halo behind the Deity
  const aura = new THREE.Mesh(
    new THREE.CircleGeometry(0.55, 20),
    new THREE.MeshBasicMaterial({ color: 0xffd166, transparent: true, opacity: 0.45, side: THREE.DoubleSide })
  );
  aura.position.set(0, 1.45, -0.96);
  shrine.add(aura);

  // Carved Yoni Base + Black Granite Shivling
  const yoniBase = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.36, 0.16, 16), graniteMat);
  yoniBase.position.set(0, 0.94, -0.32);
  shrine.add(yoniBase);

  const shivling = new THREE.Mesh(new THREE.CapsuleGeometry(0.14, 0.28, 10, 14), graniteMat);
  shivling.position.set(0, 1.18, -0.32);
  shrine.add(shivling);

  // Sacred White Tripundra Markings on Shivling
  const tripundra = new THREE.Mesh(
    new THREE.BoxGeometry(0.16, 0.03, 0.04),
    new THREE.MeshBasicMaterial({ color: 0xf8fafc })
  );
  tripundra.position.set(0, 1.24, -0.18);
  shrine.add(tripundra);

  // Golden Nag Canopy & Tall Golden Trishul
  const nagArch = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.035, 8, 14, Math.PI), brassMat);
  nagArch.position.set(0, 1.38, -0.35);
  shrine.add(nagArch);

  const trishulStaff = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.05, 8), brassMat);
  trishulStaff.position.set(0.42, 1.32, -0.42);
  shrine.add(trishulStaff);
  const trishulFork = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.022, 6, 12, Math.PI), brassMat);
  trishulFork.rotation.z = Math.PI;
  trishulFork.position.set(0.42, 1.82, -0.42);
  shrine.add(trishulFork);

  // Flower offerings & Brass Diyas on the Pedestal
  const diyaMat = new THREE.MeshStandardMaterial({ color: 0xffd166, emissive: 0xff9800, emissiveIntensity: 1.4 });
  for (const dx of [-0.36, 0.36]) {
    const diyaCup = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 6), diyaMat);
    diyaCup.position.set(dx, 0.92, -0.05);
    shrine.add(diyaCup);
  }

  const roofBase = new THREE.Mesh(new THREE.BoxGeometry(2.75, 0.25, 2.75), saffronMat);
  roofBase.position.y = 2.55;
  shrine.add(roofBase);

  const spire = new THREE.Mesh(new THREE.ConeGeometry(1.5, 1.9, 8), saffronMat);
  spire.position.y = 3.62;
  spire.castShadow = true;
  shrine.add(spire);

  const kalash = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 8), brassMat);
  kalash.position.y = 4.66;
  shrine.add(kalash);

  // Fluttering Red Triangular Temple Flag (Dhwaja)
  const dhwaja = new THREE.Mesh(
    new THREE.ConeGeometry(0.28, 0.65, 3),
    new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.6 })
  );
  dhwaja.rotation.z = -Math.PI * 0.5;
  dhwaja.position.set(0.32, 4.84, 0);
  shrine.add(dhwaja);

  // Marigold Garlands across front arch
  for (let i = -4; i <= 4; i++) {
    const flower = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 6), marigoldMat);
    flower.position.set(i * 0.22, 2.32 - Math.cos(i * 0.35) * 0.18, 1.25);
    shrine.add(flower);
  }

  // Shoe Rack outside entrance
  const shoeRack = new THREE.Mesh(
    new THREE.BoxGeometry(0.9, 0.3, 0.4),
    new THREE.MeshStandardMaterial({ color: 0x6b4123, roughness: 0.85 })
  );
  shoeRack.position.set(-1.85, 0.15, 1.3);
  shrine.add(shoeRack);

  // Tilak & Prasad Brass Tray
  const tray = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.2, 0.04, 14), brassMat);
  tray.position.set(0.45, 0.52, 0.85);
  shrine.add(tray);

  // Rising Agarbatti Incense Smoke Wisps
  const incenseGroup = new THREE.Group();
  incenseGroup.position.set(-0.4, 0.88, -0.02);
  shrine.add(incenseGroup);
  const incensePuffs = [];
  for (let i = 0; i < 5; i++) {
    const p = new THREE.Mesh(
      new THREE.SphereGeometry(0.08, 8, 6),
      new THREE.MeshBasicMaterial({ color: 0xf1f5f9, transparent: true, opacity: 0.35 })
    );
    incenseGroup.add(p);
    incensePuffs.push({ mesh: p, phase: i / 5, offset: i * 1.3 });
  }

  // Ringable Brass Ghanti hanging in front arch
  const bellPivot = new THREE.Group();
  bellPivot.position.set(0, 2.42, 0.82);
  const bellBody = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.34, 14), brassMat);
  bellBody.position.y = -0.28;
  bellPivot.add(bellBody);
  shrine.add(bellPivot);

  const diya = new THREE.PointLight(0xff9b33, 2.2, 10);
  diya.position.set(0, 1.35, 0.1);
  shrine.add(diya);

  parent.add(shrine);
  return {
    group: shrine,
    bellPivot,
    bellSwing: 0,
    bellTimer: 0,
    incensePuffs
  };
}

/**
 * Hilltop Bodh Math with Buddha Statue, Butter Lamps, Prayer Wheels & Singing Bowl
 */
function createBodhMath(parent, woodTex) {
  const math = new THREE.Group();
  const baseH = getTerrainHeight(MONASTERY_POS.x, MONASTERY_POS.z);
  math.position.set(MONASTERY_POS.x, baseH, MONASTERY_POS.z);
  math.rotation.y = 0.38;

  const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf7f2e8, roughness: 0.85 });
  const crimsonMat = new THREE.MeshStandardMaterial({ color: 0x8f2424, roughness: 0.78 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xf5c443, metalness: 0.72, roughness: 0.28 });
  const woodMat = new THREE.MeshStandardMaterial({ map: woodTex, color: 0x6b3e21, roughness: 0.8 });

  const plinth = new THREE.Mesh(new THREE.BoxGeometry(10.5, 0.9, 8.2), whiteMat);
  plinth.position.y = 0.45;
  plinth.castShadow = true;
  plinth.receiveShadow = true;
  math.add(plinth);

  const hall = new THREE.Mesh(new THREE.BoxGeometry(8.2, 3.8, 6.0), whiteMat);
  hall.position.y = 2.8;
  hall.castShadow = true;
  hall.receiveShadow = true;
  math.add(hall);

  const band = new THREE.Mesh(new THREE.BoxGeometry(8.35, 0.7, 6.15), crimsonMat);
  band.position.y = 4.35;
  math.add(band);

  const roofLower = new THREE.Mesh(new THREE.ConeGeometry(7.2, 1.8, 4), crimsonMat);
  roofLower.position.y = 5.6;
  roofLower.rotation.y = Math.PI * 0.25;
  roofLower.castShadow = true;
  math.add(roofLower);

  const upperRoom = new THREE.Mesh(new THREE.BoxGeometry(4.2, 1.5, 3.4), crimsonMat);
  upperRoom.position.y = 6.2;
  math.add(upperRoom);

  const roofTop = new THREE.Mesh(new THREE.ConeGeometry(4.1, 1.7, 4), goldMat);
  roofTop.position.y = 7.7;
  roofTop.rotation.y = Math.PI * 0.25;
  roofTop.castShadow = true;
  math.add(roofTop);

  const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.52, 0.08, 10, 20), goldMat);
  wheel.position.set(0, 6.3, 2.2);
  math.add(wheel);

  const door = new THREE.Mesh(new THREE.BoxGeometry(1.5, 2.4, 0.2), crimsonMat);
  door.position.set(0, 2.1, 3.05);
  math.add(door);

  // Serene Golden Buddha Statue in Courtyard Niche
  const buddha = new THREE.Group();
  buddha.position.set(-3.4, 0.9, 4.4);
  const lotusBase = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.75, 0.35, 14), crimsonMat);
  lotusBase.position.y = 0.18;
  buddha.add(lotusBase);
  const bBody = new THREE.Mesh(new THREE.ConeGeometry(0.52, 0.95, 14), goldMat);
  bBody.position.y = 0.8;
  buddha.add(bBody);
  const bHead = new THREE.Mesh(new THREE.SphereGeometry(0.24, 14, 12), goldMat);
  bHead.position.y = 1.42;
  buddha.add(bHead);
  math.add(buddha);

  // Bronze Singing Bowl on Pedestal (Strike with E!)
  const bowlStand = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.38, 0.9, 12), woodMat);
  bowlStand.position.set(3.4, 0.45, 4.4);
  math.add(bowlStand);
  const singingBowl = new THREE.Mesh(
    new THREE.SphereGeometry(0.28, 16, 12, 0, Math.PI * 2, Math.PI * 0.4, Math.PI * 0.6),
    goldMat
  );
  singingBowl.position.set(3.4, 1.05, 4.4);
  math.add(singingBowl);

  // Glowing Butter Lamps
  const lampMat = new THREE.MeshStandardMaterial({ color: 0xffe082, emissive: 0xffa726, emissiveIntensity: 1.4 });
  for (let l = -1; l <= 1; l++) {
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 6), lampMat);
    lamp.position.set(-3.4 + l * 0.35, 1.0, 5.1);
    math.add(lamp);
  }

  // 3 Spinning Golden Prayer Wheels
  const wheels = [];
  for (let i = -1; i <= 1; i++) {
    const stand = new THREE.Mesh(new THREE.BoxGeometry(0.8, 1.1, 0.5), woodMat);
    stand.position.set(i * 1.45, 1.45, 4.4);
    math.add(stand);

    const cyl = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.68, 16), goldMat);
    cyl.position.set(i * 1.45, 1.55, 4.4);
    cyl.castShadow = true;
    math.add(cyl);
    wheels.push({ mesh: cyl, spinSpeed: 0 });
  }

  // Valley Overlook Viewing Railing
  const railZ = 6.8;
  for (let px = -4.5; px <= 4.5; px += 2.25) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 1.15, 8), woodMat);
    post.position.set(px, 0.55, railZ);
    math.add(post);
  }
  const topRail = new THREE.Mesh(new THREE.BoxGeometry(9.4, 0.1, 0.14), woodMat);
  topRail.position.set(0, 1.08, railZ);
  math.add(topRail);

  const signTex = createSignboardTexture('BODH MATH SUMMIT', 'KANGRA VALLEY VIEWPOINT');
  const sign = new THREE.Mesh(
    new THREE.BoxGeometry(2.6, 0.78, 0.1),
    new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.55 })
  );
  sign.position.set(4.5, 1.75, 5.2);
  sign.rotation.y = -0.35;
  math.add(sign);

  parent.add(math);
  return { group: math, wheels };
}

function createPrayerFlags(parent) {
  const flags = [];
  const colors = [0x2563eb, 0xf8fafc, 0xdc2626, 0x16a34a, 0xfacc15];
  const poleMat = new THREE.MeshStandardMaterial({ color: 0x5c3a21, roughness: 0.88 });
  const ropeMat = new THREE.MeshBasicMaterial({ color: 0x4b5563 });

  function addGroundedPole(x, z, topY) {
    const groundY = getTerrainHeight(x, z);
    const height = Math.max(1.5, topY - groundY + 0.2);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.1, height, 8), poleMat);
    pole.position.set(x, groundY + height * 0.5 - 0.1, z);
    pole.castShadow = true;
    parent.add(pole);
  }

  function addFlagLine(startVec, endVec, count, sag = 0.28) {
    const pts = [];
    for (let s = 0; s <= 12; s++) {
      const t = s / 12;
      const p = new THREE.Vector3().lerpVectors(startVec, endVec, t);
      p.y -= Math.sin(t * Math.PI) * sag;
      pts.push(p);
    }
    const ropeCurve = new THREE.CatmullRomCurve3(pts);
    const rope = new THREE.Mesh(new THREE.TubeGeometry(ropeCurve, 16, 0.018, 5, false), ropeMat);
    parent.add(rope);

    for (let i = 1; i < count - 1; i++) {
      const t = i / (count - 1);
      const pos = ropeCurve.getPoint(t);

      // Upright pivot aligned along the rope (+Z) so flags hang straight down and flutter cleanly
      const pivot = new THREE.Group();
      pivot.position.copy(pos);
      pivot.lookAt(endVec.x, pos.y, endVec.z);

      const swingPivot = new THREE.Group();
      const flag = new THREE.Mesh(
        new THREE.PlaneGeometry(0.36, 0.48),
        new THREE.MeshLambertMaterial({ color: colors[i % colors.length], side: THREE.DoubleSide })
      );
      flag.position.y = -0.25;
      flag.rotation.y = Math.PI * 0.5;
      swingPivot.add(flag);
      pivot.add(swingPivot);
      parent.add(pivot);

      flags.push({ mesh: swingPivot, phase: i * 0.65 });
    }
  }

  // 1. Wooden Arch Bridge Gateways (Grounded poles at west & east bridge entrances!)
  for (const bx of [-0.6, 12.6]) {
    addGroundedPole(bx, -2.05, 3.85);
    addGroundedPole(bx, 2.05, 3.85);
    addFlagLine(new THREE.Vector3(bx, 3.75, -2.05), new THREE.Vector3(bx, 3.75, 2.05), 11, 0.24);
  }

  // 2. Jhula Pul Suspension Bridge (Attached directly between the red steel tower tops!)
  const jx = getStreamX(JHULA_BRIDGE_Z);
  for (const jz of [JHULA_BRIDGE_Z - JHULA_HALF_WIDTH, JHULA_BRIDGE_Z + JHULA_HALF_WIDTH]) {
    addFlagLine(
      new THREE.Vector3(jx - JHULA_HALF_LEN, 3.65, jz),
      new THREE.Vector3(jx + JHULA_HALF_LEN, 3.65, jz),
      18,
      0.55
    );
  }

  // 3. Bodh Math Courtyard Poles
  const mh = getTerrainHeight(MONASTERY_POS.x, MONASTERY_POS.z);
  addGroundedPole(MONASTERY_POS.x - 5.8, MONASTERY_POS.z + 2.2, mh + 5.2);
  addGroundedPole(MONASTERY_POS.x + 5.8, MONASTERY_POS.z + 6.0, mh + 5.2);
  addFlagLine(
    new THREE.Vector3(MONASTERY_POS.x - 5.8, mh + 5.1, MONASTERY_POS.z + 2.2),
    new THREE.Vector3(MONASTERY_POS.x + 5.8, mh + 5.1, MONASTERY_POS.z + 6.0),
    18,
    0.45
  );

  return flags;
}

/* ==========================================================================
   5. PALAMPUR TEA TERRACES, STEP-FARMS, MILE MARKERS & NAUN SPRING
   ========================================================================== */
function createTeaTerracesAndStepFarms(parent) {
  const teaMatA = new THREE.MeshStandardMaterial({ color: 0x3b8c3b, roughness: 0.85 });
  const teaMatB = new THREE.MeshStandardMaterial({ color: 0x57ab46, roughness: 0.8 });
  const stemMat = new THREE.MeshStandardMaterial({ color: 0x543924, roughness: 0.9 });
  const terraceWallMat = new THREE.MeshStandardMaterial({ color: 0x7c7469, roughness: 0.92 });
  const basketMat = new THREE.MeshStandardMaterial({ color: 0xb68149, roughness: 0.9 });

  // Natural Palampur Kangra Tea Rows on neat stone-rimmed terraces (no giant eggs!)
  for (let row = 0; row < 5; row++) {
    const rz = TEA_GARDEN_POS.z + (row - 2) * 2.2;
    const midY = getTerrainHeight(TEA_GARDEN_POS.x, rz);

    // Low stone terrace ledge behind each tea row
    const ledge = new THREE.Mesh(new THREE.BoxGeometry(13.5, 0.28, 0.35), terraceWallMat);
    ledge.position.set(TEA_GARDEN_POS.x, midY + 0.08, rz - 0.85);
    parent.add(ledge);

    for (let col = 0; col < 10; col++) {
      const rx = TEA_GARDEN_POS.x + (col - 4.5) * 1.35;
      const ry = getTerrainHeight(rx, rz);

      const shrub = new THREE.Group();
      shrub.position.set(rx, ry, rz);

      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.08, 0.36, 6), stemMat);
      stem.position.y = 0.18;
      shrub.add(stem);

      // Multi-tuft crisp tea foliage cluster
      const tufts = [
        [0, 0.44, 0, 0.28, teaMatA],
        [-0.22, 0.39, 0.1, 0.22, teaMatB],
        [0.22, 0.41, -0.08, 0.23, teaMatB],
        [0.04, 0.56, 0.06, 0.2, teaMatB]
      ];
      for (const [tx, ty, tz, tr, tMat] of tufts) {
        const leaf = new THREE.Mesh(new THREE.DodecahedronGeometry(tr, 0), tMat);
        leaf.position.set(tx, ty, tz);
        leaf.rotation.set(col, row, col + row);
        leaf.castShadow = true;
        shrub.add(leaf);
      }
      parent.add(shrub);
    }
  }

  for (const [bx, bz] of [[TEA_GARDEN_POS.x - 4, TEA_GARDEN_POS.z - 5], [TEA_GARDEN_POS.x + 4, TEA_GARDEN_POS.z + 5]]) {
    const tokri = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.2, 0.48, 10), basketMat);
    tokri.position.set(bx, getTerrainHeight(bx, bz) + 0.24, bz);
    parent.add(tokri);
  }

  // Curved Golden & Green Step-Farms (Detail #13)
  const cropColors = [0x84b545, 0xd4b24c, 0x67a143];
  for (let tier = 0; tier < 3; tier++) {
    const tx = 44 + tier * 3.5;
    const tz = -18 + tier * 2.5;
    const ty = getTerrainHeight(tx, tz);
    const terrace = new THREE.Mesh(
      new THREE.BoxGeometry(3.2, 0.55, 12),
      new THREE.MeshStandardMaterial({ color: cropColors[tier], roughness: 0.92 })
    );
    terrace.position.set(tx, ty + 0.15, tz);
    terrace.rotation.y = 0.2;
    terrace.receiveShadow = true;
    parent.add(terrace);
  }
}

function createMileMarkersAndNaun(parent) {
  // Indian Yellow-and-Black Kilometer Stones (Detail #19)
  const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.85 });
  const yellowMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.7 });

  const markerCoords = [
    [-21, getTrailZ(-21) + 2.1],
    [getTrekX(-28) + 1.8, -28],
    [getTrekX(-50) + 1.8, -50]
  ];
  for (const [mx, mz] of markerCoords) {
    const my = getTerrainHeight(mx, mz);
    const base = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.45, 0.22), whiteMat);
    base.position.set(mx, my + 0.22, mz);
    parent.add(base);
    const top = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.21, 0.22, 10), yellowMat);
    top.rotation.x = Math.PI * 0.5;
    top.position.set(mx, my + 0.52, mz);
    parent.add(top);
  }

  // Roadside Carved Stone Naun (Water Spring Tank, Detail #17)
  const naun = new THREE.Group();
  const ny = getTerrainHeight(NAUN_POS.x, NAUN_POS.z);
  naun.position.set(NAUN_POS.x, ny, NAUN_POS.z);
  const stoneMat = new THREE.MeshStandardMaterial({ color: 0x87837b, roughness: 0.9 });
  const poolMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.2 });

  const tank = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.7, 2.2), stoneMat);
  tank.position.y = 0.35;
  naun.add(tank);
  const water = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.1, 1.6), poolMat);
  water.position.y = 0.68;
  naun.add(water);
  parent.add(naun);
}

function createTrekSignposts(parent, woodTex) {
  const mat = new THREE.MeshStandardMaterial({ map: woodTex, color: 0x6b4123, roughness: 0.85 });
  const signTex = createSignboardTexture('TREK TO BODH MATH', 'MOUNTAIN SUMMIT VIEW  ↑');

  const group = new THREE.Group();
  const sx = -15.2;
  const sz = -10.5;
  group.position.set(sx, getTerrainHeight(sx, sz), sz);
  group.rotation.y = 0.25;

  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.1, 2.2, 8), mat);
  post.position.y = 1.1;
  group.add(post);

  const board = new THREE.Mesh(
    new THREE.BoxGeometry(1.9, 0.62, 0.08),
    new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.55 })
  );
  board.position.y = 1.9;
  group.add(board);

  parent.add(group);
}

/* ==========================================================================
   6. BENCHES, TREES, GRASS, WILDFLOWERS, POLLEN & CLOUDS
   ========================================================================== */
function createBench(parent, cfg, woodTex) {
  const bench = new THREE.Group();
  const groundY = getTerrainHeight(cfg.x, cfg.z);
  bench.position.set(cfg.x, groundY, cfg.z);
  bench.rotation.y = cfg.yaw;

  const woodMat = new THREE.MeshStandardMaterial({ map: woodTex, color: 0x986138, roughness: 0.78 });
  const ironMat = new THREE.MeshStandardMaterial({ color: 0x262a2e, roughness: 0.55, metalness: 0.45 });

  for (const lx of [-0.95, 0.95]) {
    for (const lz of [-0.25, 0.25]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.52, 8), ironMat);
      leg.position.set(lx, 0.26, lz);
      leg.castShadow = true;
      bench.add(leg);
    }
    const backPost = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.045, 0.65, 8), ironMat);
    backPost.position.set(lx, 0.82, -0.28);
    backPost.rotation.x = -0.14;
    bench.add(backPost);
  }

  for (const sz of [-0.14, 0.04, 0.22]) {
    const slat = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.07, 0.15), woodMat);
    slat.position.set(0, 0.54, sz);
    slat.castShadow = true;
    bench.add(slat);
  }

  for (const by of [0.78, 0.98]) {
    const backSlat = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.13, 0.06), woodMat);
    backSlat.position.set(0, by, -0.31);
    backSlat.rotation.x = -0.14;
    backSlat.castShadow = true;
    bench.add(backSlat);
  }

  parent.add(bench);
  return { ...cfg, y: groundY, group: bench };
}

function createTrees(parent) {
  const TREE_COUNT = 96;
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x5c3d28, roughness: 0.92 });
  const deodarMat = new THREE.MeshStandardMaterial({ color: 0x2a5f36, roughness: 0.84 });
  const oakMat = new THREE.MeshStandardMaterial({ color: 0x417d3a, roughness: 0.8 });
  const rhodoMat = new THREE.MeshStandardMaterial({ color: 0xc2385c, roughness: 0.78 }); // Red Himalayan Rhododendron

  let seed = 4219;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  let placed = 0;
  let attempts = 0;
  while (placed < TREE_COUNT && attempts < 1200) {
    attempts++;
    const x = (rand() - 0.5) * 176;
    const z = (rand() - 0.5) * 176;

    if (getTrailDistance(x, z) < 5.2) continue;
    if (getTrekDistance(x, z) < 4.8) continue;
    if (Math.abs(x - getStreamX(z)) < 7.8) continue;
    if (getRoadDistance(x, z) < 5.8) continue;
    if (Math.hypot(x - COTTAGE_POS.x, z - COTTAGE_POS.z) < 11) continue;
    if (Math.hypot(x - MONASTERY_POS.x, z - MONASTERY_POS.z) < 14) continue;
    if (Math.hypot(x - CHAI_STALL_POS.x, z - CHAI_STALL_POS.z) < 5.5) continue;
    if (Math.hypot(x - KIRYANA_POS.x, z - KIRYANA_POS.z) < 6.0) continue;
    if (Math.hypot(x - SHRINE_POS.x, z - SHRINE_POS.z) < 5.5) continue;
    if (Math.hypot(x - TEA_GARDEN_POS.x, z - TEA_GARDEN_POS.z) < 10) continue;
    if (Math.hypot(x - 28, z + 14) < 10) continue;

    const y = getTerrainHeight(x, z);
    const roll = rand();
    const tree = new THREE.Group();
    tree.position.set(x, y, z);

    if (roll < 0.65) {
      // Towering Himalayan Deodar & Pine Trees (11m to 19m tall!)
      const scale = 1.15 + rand() * 0.8;
      tree.scale.setScalar(scale);

      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.46, 4.2, 12), trunkMat);
      trunk.position.y = 2.1;
      trunk.castShadow = true;
      tree.add(trunk);

      const tiers = [
        [2.9, 3.4, 3.6],
        [2.45, 3.1, 5.2],
        [1.95, 2.8, 6.7],
        [1.45, 2.5, 8.1],
        [0.9, 2.1, 9.3]
      ];
      for (const [r, h, ty] of tiers) {
        const cone = new THREE.Mesh(new THREE.ConeGeometry(r, h, 14), deodarMat);
        cone.position.y = ty;
        cone.castShadow = true;
        tree.add(cone);
      }
    } else {
      const scale = 0.95 + rand() * 0.65;
      tree.scale.setScalar(scale);

      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.34, 2.4, 12), trunkMat);
      trunk.position.y = 1.2;
      trunk.castShadow = true;
      tree.add(trunk);

      const canopyMat = roll > 0.9 ? rhodoMat : oakMat;
      const puffs = [
        [0, 3.3, 0, 1.65],
        [-0.85, 2.9, 0.45, 1.2],
        [0.9, 3.0, -0.35, 1.25],
        [0.1, 4.0, 0.35, 1.15]
      ];
      for (const [cx, cy, cz, cr] of puffs) {
        const crown = new THREE.Mesh(new THREE.SphereGeometry(cr, 14, 10), canopyMat);
        crown.position.set(cx, cy, cz);
        crown.castShadow = true;
        tree.add(crown);
      }
    }

    parent.add(tree);
    placed++;
  }
}

function createGrassAndFlowers(parent, windUniform) {
  const GRASS_COUNT = 5000;
  const FLOWER_COUNT = 450;

  let seed = 9187;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  const grassGeo = new THREE.ConeGeometry(0.06, 0.65, 5);
  grassGeo.translate(0, 0.32, 0);

  const grassMat = new THREE.MeshLambertMaterial({ color: 0x69aa48 });
  grassMat.customProgramCacheKey = () => 'wind-sway';
  grassMat.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = windUniform;
    shader.vertexShader =
      `uniform float uTime;\n` +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
        #include <begin_vertex>
        float tipFactor = clamp(position.y / 0.65, 0.0, 1.0);
        vec4 instPos = instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
        float sway = sin(uTime * 2.1 + instPos.x * 0.25 + instPos.z * 0.2) * 0.16;
        transformed.x += sway * tipFactor * tipFactor;
        transformed.z += sway * 0.45 * tipFactor * tipFactor;
        `
      );
  };

  const grassMesh = new THREE.InstancedMesh(grassGeo, grassMat, GRASS_COUNT);
  const dummy = new THREE.Object3D();
  const tint = new THREE.Color();

  let gIndex = 0;
  let attempts = 0;
  while (gIndex < GRASS_COUNT && attempts < GRASS_COUNT * 4) {
    attempts++;
    const x = (rand() - 0.5) * 145;
    const z = (rand() - 0.5) * 145;
    if (getTrailDistance(x, z) < 2.2) continue;
    if (getTrekDistance(x, z) < 2.4) continue;
    if (Math.hypot(x - MONASTERY_POS.x, z - MONASTERY_POS.z) < 11) continue;
    if (Math.hypot(x - KIRYANA_POS.x, z - KIRYANA_POS.z) < 4.5) continue;
    if (Math.abs(x - getStreamX(z)) < 5.6) continue;
    if (getRoadDistance(x, z) < 3.0) continue;

    const y = getTerrainHeight(x, z);
    if (y < WATER_LEVEL + 0.15) continue;

    dummy.position.set(x, y - 0.03, z);
    dummy.rotation.y = rand() * Math.PI * 2;
    const s = 0.7 + rand() * 0.85;
    dummy.scale.set(s, s, s);
    dummy.updateMatrix();
    grassMesh.setMatrixAt(gIndex, dummy.matrix);

    tint.setHSL(0.26 + (rand() - 0.5) * 0.05, 0.48, 0.42 + rand() * 0.14);
    grassMesh.setColorAt(gIndex, tint);
    gIndex++;
  }
  grassMesh.count = gIndex;
  grassMesh.instanceMatrix.needsUpdate = true;
  if (grassMesh.instanceColor) grassMesh.instanceColor.needsUpdate = true;
  parent.add(grassMesh);

  const flowerGeo = new THREE.SphereGeometry(0.11, 8, 6);
  flowerGeo.translate(0, 0.34, 0);
  const flowerMat = new THREE.MeshLambertMaterial({ color: 0xffffff });
  flowerMat.customProgramCacheKey = () => 'wind-sway';
  flowerMat.onBeforeCompile = grassMat.onBeforeCompile;

  const flowerMesh = new THREE.InstancedMesh(flowerGeo, flowerMat, FLOWER_COUNT);
  const palette = [
    new THREE.Color(0xfff4c2),
    new THREE.Color(0xffb84d),
    new THREE.Color(0xf472b6),
    new THREE.Color(0xc4b5fd)
  ];

  let fIndex = 0;
  attempts = 0;
  while (fIndex < FLOWER_COUNT && attempts < FLOWER_COUNT * 5) {
    attempts++;
    const x = (rand() - 0.5) * 125;
    const z = (rand() - 0.5) * 125;
    if (getTrailDistance(x, z) < 2.4) continue;
    if (getTrekDistance(x, z) < 2.5) continue;
    if (Math.hypot(x - MONASTERY_POS.x, z - MONASTERY_POS.z) < 11) continue;
    if (Math.abs(x - getStreamX(z)) < 5.8) continue;
    if (getRoadDistance(x, z) < 3.2) continue;

    const y = getTerrainHeight(x, z);
    if (y < WATER_LEVEL + 0.2) continue;

    dummy.position.set(x, y, z);
    dummy.rotation.y = rand() * Math.PI * 2;
    dummy.scale.setScalar(0.85 + rand() * 0.65);
    dummy.updateMatrix();
    flowerMesh.setMatrixAt(fIndex, dummy.matrix);
    flowerMesh.setColorAt(fIndex, palette[fIndex % palette.length]);
    fIndex++;
  }
  flowerMesh.count = fIndex;
  flowerMesh.instanceMatrix.needsUpdate = true;
  if (flowerMesh.instanceColor) flowerMesh.instanceColor.needsUpdate = true;
  parent.add(flowerMesh);
}

function createPollen(parent) {
  const count = 200;
  const positions = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    positions[i * 3] = (Math.random() - 0.5) * 105;
    positions[i * 3 + 1] = 1.0 + Math.random() * 6.0;
    positions[i * 3 + 2] = (Math.random() - 0.5) * 105;
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));

  const mat = new THREE.PointsMaterial({
    map: createSoftCircleTexture(),
    color: 0xffe494,
    size: 0.22,
    transparent: true,
    opacity: 0.72,
    depthWrite: false,
    blending: THREE.AdditiveBlending
  });

  const points = new THREE.Points(geo, mat);
  parent.add(points);
  return points;
}

function createClouds(parent) {
  const list = [];
  const mat = new THREE.MeshStandardMaterial({
    color: 0xffe6cc,
    emissive: 0x5c2d18,
    emissiveIntensity: 0.22,
    roughness: 0.95,
    transparent: true,
    opacity: 0.9
  });

  for (let i = 0; i < 14; i++) {
    const cloudGroup = new THREE.Group();
    const puffs = 3 + (i % 3);
    for (let p = 0; p < puffs; p++) {
      const puff = new THREE.Mesh(
        new THREE.SphereGeometry(3.8 + (p % 2) * 1.4, 14, 10),
        mat
      );
      puff.position.set((p - 1) * 3.4, (p % 2) * 0.8, (p % 3 - 1) * 1.2);
      puff.scale.set(1.3, 0.72, 1.0);
      cloudGroup.add(puff);
    }

    cloudGroup.position.set(
      (Math.random() - 0.5) * 280,
      36 + (i % 4) * 5,
      -90 + (i % 7) * 24
    );
    parent.add(cloudGroup);
    list.push({
      mesh: cloudGroup,
      speed: 1.1 + (i % 4) * 0.4
    });
  }

  return { list, mat };
}
