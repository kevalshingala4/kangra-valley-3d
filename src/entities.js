/*
  ============================================================================
  KANGRA VALLEY — Villagers, Pandit Ji, Lala Ji, Wildlife & Bir Paraglider
  File: src/entities.js
  ============================================================================
  What this file does:
  Builds all living characters & Himalayan wildlife with soft contact shadows:
  - 7 Villagers & Hosts (linked to Hindi/English scripts in src/dialogue.js):
      * Farmer Arjun (Meadow & Terraced Fields)
      * Meera Didi (Kath-Kuni Cottage & Hot Siddu)
      * Traveler Kabir (Wooden Bridge)
      * Chacha Ji (Pahadi Chai Tapri)
      * Lala Ji (Valley Kiryana Store)
      * Pandit Sharma Ji (Riverside Mandir)
      * Lama Tenzin (Hilltop Bodh Math)
  - Sheru the friendly golden Gaddi village dog
  - 7 fluffy grazing sheep + 3 mountain goats near the upper ridge
  - 28 colorful koi & mountain trout swimming under the clear stream
  - 16 swept-wing Himalayan birds + 1 colorful Bir-Billing paraglider soaring high
  - 1 green-and-white Himachal mountain jeep cruising the outer hillside road

  Where you can customize things:
  - Villager positions & colors: edit VILLAGER_CONFIGS below.
  - Dialogue text: edit src/dialogue.js.
  ==========================================================================
*/

import * as THREE from 'three';
import {
  getTerrainHeight,
  getSurfaceHeight,
  getRoadPoint,
  getStreamX,
  WATER_LEVEL,
  COTTAGE_POS,
  MONASTERY_POS,
  CHAI_STALL_POS,
  SHRINE_POS,
  KIRYANA_POS
} from './world.js';
import { NPC_DIALOGUES } from './dialogue.js';

const VILLAGER_CONFIGS = [
  {
    id: 'arjun',
    dialogueKey: 'farmer_arjun',
    shirtColor: 0x3b82c4,
    shawlColor: 0x8b4a2b,
    capColor: 0x2d6a4f,
    patrolCenter: { x: 22, z: -12 },
    patrolRadius: 5.5
  },
  {
    id: 'meera',
    dialogueKey: 'meera_siddu',
    shirtColor: 0xd96b43,
    shawlColor: 0xe6a15c,
    capColor: 0xf4a261,
    patrolCenter: { x: COTTAGE_POS.x - 4.2, z: COTTAGE_POS.z - 2.4 },
    patrolRadius: 1.2
  },
  {
    id: 'kabir',
    dialogueKey: 'traveler_kabir',
    shirtColor: 0x6b5b95,
    shawlColor: 0xd97742,
    capColor: 0xe9c46a,
    patrolCenter: { x: -1.8, z: 2.6 },
    patrolRadius: 2.2
  },
  {
    id: 'raju',
    dialogueKey: 'chai_tapri',
    shirtColor: 0x2f6b56,
    shawlColor: 0xd97706,
    capColor: 0xb45309,
    patrolCenter: { x: CHAI_STALL_POS.x + 1.8, z: CHAI_STALL_POS.z + 1.6 },
    patrolRadius: 0.8
  },
  {
    id: 'lala',
    dialogueKey: 'lala_ji_kiryana',
    shirtColor: 0xeab308,
    shawlColor: 0x7c2d12,
    capColor: 0xfef3c7,
    patrolCenter: { x: KIRYANA_POS.x + 1.4, z: KIRYANA_POS.z + 2.4 },
    patrolRadius: 0.7
  },
  {
    id: 'pandit',
    dialogueKey: 'pandit_ji',
    shirtColor: 0xf97316,
    shawlColor: 0xfef08a,
    capColor: 0xfef3c7,
    patrolCenter: { x: SHRINE_POS.x - 1.8, z: SHRINE_POS.z + 1.4 },
    patrolRadius: 0.7
  },
  {
    id: 'tenzin',
    dialogueKey: 'lama_ji',
    shirtColor: 0x8f2424,
    shawlColor: 0xeab308,
    capColor: 0x7f1d1d,
    patrolCenter: { x: MONASTERY_POS.x + 1.2, z: MONASTERY_POS.z + 4.8 },
    patrolRadius: 1.0
  }
];

/* ==========================================================================
   MAIN ENTITIES BUILDER
   ========================================================================== */
export function createEntities(scene) {
  const entitiesGroup = new THREE.Group();
  scene.add(entitiesGroup);

  const shadowMat = new THREE.MeshBasicMaterial({
    color: 0x0f172a,
    transparent: true,
    opacity: 0.28,
    depthWrite: false
  });

  const villagers = VILLAGER_CONFIGS.map((cfg, idx) =>
    createVillager(entitiesGroup, cfg, idx, shadowMat)
  );
  const dog = createVillageDog(entitiesGroup, shadowMat);
  const sheep = createSheepFlock(entitiesGroup, shadowMat);
  const goats = createMountainGoats(entitiesGroup, shadowMat);
  const fish = createStreamTrout(entitiesGroup);
  const birds = createBirds(entitiesGroup);
  const paraglider = createBirParaglider(entitiesGroup);
  const jeep = createMountainJeep(entitiesGroup);
  const cyclist = createVillageCyclist(entitiesGroup);
  const hearts = createFloatingHearts(entitiesGroup);

  function updateEntities(elapsed, dt, playerPos, onSheepBaa) {
    // 1. Update all 7 Villagers
    for (const v of villagers) {
      const distToPlayer = Math.hypot(
        playerPos.x - v.group.position.x,
        playerPos.z - v.group.position.z
      );

      if (distToPlayer < 4.5) {
        const lookAngle = Math.atan2(
          playerPos.x - v.group.position.x,
          playerPos.z - v.group.position.z
        );
        v.group.rotation.y = lerpAngle(v.group.rotation.y, lookAngle, dt * 6);
        v.leftLeg.rotation.x = THREE.MathUtils.lerp(v.leftLeg.rotation.x, 0, dt * 8);
        v.rightLeg.rotation.x = THREE.MathUtils.lerp(v.rightLeg.rotation.x, 0, dt * 8);
        v.leftArm.rotation.x = THREE.MathUtils.lerp(v.leftArm.rotation.x, 0, dt * 8);
        v.rightArm.rotation.x = THREE.MathUtils.lerp(v.rightArm.rotation.x, 0, dt * 8);
      } else {
        v.angle += dt * v.speed;
        const tx = v.patrolCenter.x + Math.cos(v.angle) * v.patrolRadius;
        const tz = v.patrolCenter.z + Math.sin(v.angle) * v.patrolRadius;
        const dx = tx - v.group.position.x;
        const dz = tz - v.group.position.z;
        v.group.position.x = tx;
        v.group.position.z = tz;
        v.group.position.y = getTerrainHeight(tx, tz);
        v.group.rotation.y = lerpAngle(v.group.rotation.y, Math.atan2(dx, dz), dt * 5);

        const swing = Math.sin(elapsed * 5.2 + v.phase) * 0.5;
        v.leftLeg.rotation.x = swing;
        v.rightLeg.rotation.x = -swing;
        v.leftArm.rotation.x = -swing * 0.65;
        v.rightArm.rotation.x = swing * 0.65;
      }
    }

    // 2. Update Sheru
    const dogDist = Math.hypot(
      playerPos.x - dog.group.position.x,
      playerPos.z - dog.group.position.z
    );
    const tailSpeed = dog.isFollowing || dogDist < 7 ? 14 : 6;
    dog.tail.rotation.z = Math.sin(elapsed * tailSpeed) * 0.45;

    if (dog.isFollowing && dogDist > 2.7) {
      const dirX = (playerPos.x - dog.group.position.x) / dogDist;
      const dirZ = (playerPos.z - dog.group.position.z) / dogDist;
      const moveSpeed = dogDist > 8 ? 6.4 : 4.4;
      dog.group.position.x += dirX * moveSpeed * dt;
      dog.group.position.z += dirZ * moveSpeed * dt;
      dog.group.position.y = getSurfaceHeight(dog.group.position.x, dog.group.position.z);
      dog.group.rotation.y = lerpAngle(dog.group.rotation.y, Math.atan2(dirX, dirZ), dt * 8);

      const trot = Math.sin(elapsed * 12) * 0.45;
      dog.legs[0].rotation.x = trot;
      dog.legs[1].rotation.x = -trot;
      dog.legs[2].rotation.x = -trot;
      dog.legs[3].rotation.x = trot;
    } else {
      for (const leg of dog.legs) {
        leg.rotation.x = THREE.MathUtils.lerp(leg.rotation.x, 0, dt * 8);
      }
      if (dogDist < 6) {
        dog.group.rotation.y = lerpAngle(
          dog.group.rotation.y,
          Math.atan2(playerPos.x - dog.group.position.x, playerPos.z - dog.group.position.z),
          dt * 5
        );
      }
    }

    // 3. Update Sheep & Mountain Goats
    for (const s of [...sheep, ...goats]) {
      const dist = Math.hypot(
        playerPos.x - s.group.position.x,
        playerPos.z - s.group.position.z
      );
      if (dist < 4.5) {
        s.head.rotation.x = THREE.MathUtils.lerp(s.head.rotation.x, -0.15, dt * 4);
        if (!s.greetedRecently && dist < 3.6 && s.isSheep) {
          s.greetedRecently = true;
          if (onSheepBaa) onSheepBaa();
        }
      } else {
        if (dist > 6.5) s.greetedRecently = false;
        s.timer -= dt;
        if (s.timer <= 0) {
          s.grazing = !s.grazing;
          s.timer = 2.5 + Math.random() * 3.5;
          if (!s.grazing) s.targetAngle = Math.random() * Math.PI * 2;
        }

        if (s.grazing) {
          s.head.rotation.x = THREE.MathUtils.lerp(
            s.head.rotation.x,
            0.55 + Math.sin(elapsed * 4 + s.phase) * 0.1,
            dt * 5
          );
        } else {
          s.head.rotation.x = THREE.MathUtils.lerp(s.head.rotation.x, 0.05, dt * 5);
          const nx = s.group.position.x + Math.sin(s.targetAngle) * 1.0 * dt;
          const nz = s.group.position.z + Math.cos(s.targetAngle) * 1.0 * dt;
          if (Math.hypot(nx - s.homeX, nz - s.homeZ) < 11) {
            s.group.position.x = nx;
            s.group.position.z = nz;
            s.group.position.y = getTerrainHeight(nx, nz);
            s.group.rotation.y = lerpAngle(s.group.rotation.y, s.targetAngle, dt * 4);
          } else {
            s.targetAngle += Math.PI * 0.8;
          }
        }
      }
    }

    // 4. Update 28 Colorful Fishes
    for (const f of fish) {
      const distPlayer = Math.hypot(
        playerPos.x - f.group.position.x,
        playerPos.z - f.group.position.z
      );
      const boost = distPlayer < 3.2 && playerPos.y < WATER_LEVEL + 0.35 ? 2.4 : 1.0;

      f.phase += dt * f.speed * boost;
      const z = f.baseZ + Math.sin(f.phase) * f.swimSpan;
      const x = getStreamX(z) + f.offsetX + Math.cos(f.phase * 1.35) * 1.25;
      const prevZ = f.baseZ + Math.sin(f.phase - 0.05) * f.swimSpan;
      const prevX = getStreamX(prevZ) + f.offsetX + Math.cos((f.phase - 0.05) * 1.35) * 1.25;
      const bedY = getTerrainHeight(x, z);
      const swimY = Math.min(WATER_LEVEL - 0.22, Math.max(bedY + 0.28, WATER_LEVEL - 0.58));

      f.group.position.set(x, swimY, z);
      f.group.rotation.y = Math.atan2(x - prevX, z - prevZ);
      f.tail.rotation.y = Math.sin(elapsed * 10 * boost + f.seed) * 0.5;
    }

    // 5. Update 16 Birds + Bir-Billing Paraglider
    for (const b of birds) {
      b.angle += b.speed * dt;
      const bx = b.centerX + Math.cos(b.angle) * b.radius;
      const bz = b.centerZ + Math.sin(b.angle) * b.radius;
      const by = b.height + Math.sin(elapsed * 1.3 + b.phase) * 1.2;
      b.group.position.set(bx, by, bz);
      b.group.rotation.y = -b.angle;

      const flap = Math.sin(elapsed * 7.8 + b.phase) * 0.58;
      b.leftWing.rotation.z = flap;
      b.rightWing.rotation.z = -flap;
    }

    paraglider.angle += dt * 0.14;
    const gx = 24 + Math.cos(paraglider.angle) * 44;
    const gz = -28 + Math.sin(paraglider.angle) * 34;
    const gy = 33 + Math.sin(elapsed * 0.6) * 2.2;
    paraglider.group.position.set(gx, gy, gz);
    paraglider.group.rotation.y = -paraglider.angle;
    paraglider.group.rotation.z = 0.14;

    // 6. Update Himachal Mountain Jeep & Village Cyclist along scenic road
    jeep.angle += dt * 0.11;
    const posNow = getRoadPoint(jeep.angle);
    const posAhead = getRoadPoint(jeep.angle + 0.03);
    const roadY = getTerrainHeight(posNow.x, posNow.z);
    jeep.group.position.set(posNow.x, Math.max(roadY, 1.95), posNow.z);
    jeep.group.rotation.y = Math.atan2(posAhead.x - posNow.x, posAhead.z - posNow.z);
    for (const wheel of jeep.wheels) {
      wheel.rotation.x += dt * 5.5;
    }

    cyclist.angle -= dt * 0.085;
    const cNow = getRoadPoint(cyclist.angle);
    const cAhead = getRoadPoint(cyclist.angle - 0.03);
    const cY = getTerrainHeight(cNow.x, cNow.z);
    cyclist.group.position.set(cNow.x, Math.max(cY, 1.95), cNow.z);
    cyclist.group.rotation.y = Math.atan2(cAhead.x - cNow.x, cAhead.z - cNow.z);
    for (const wheel of cyclist.wheels) {
      wheel.rotation.x += dt * 6.5;
    }
    const pedalSwing = Math.sin(elapsed * 8.5) * 0.55;
    cyclist.leftLeg.rotation.x = pedalSwing;
    cyclist.rightLeg.rotation.x = -pedalSwing;

    hearts.update(dt);
  }

  return {
    villagers,
    dog,
    sheep,
    goats,
    fish,
    birds,
    paraglider,
    jeep,
    cyclist,
    spawnPetHearts: () => hearts.burst(dog.group.position),
    updateEntities
  };
}

/* ==========================================================================
   VILLAGER BUILDER WITH CONTACT SHADOW
   ========================================================================== */
function createVillager(parent, cfg, index, shadowMat) {
  const group = new THREE.Group();
  const startY = getTerrainHeight(cfg.patrolCenter.x, cfg.patrolCenter.z);
  group.position.set(cfg.patrolCenter.x, startY, cfg.patrolCenter.z);

  const dInfo = NPC_DIALOGUES[cfg.dialogueKey];
  const shadow = new THREE.Mesh(new THREE.CircleGeometry(0.45, 14), shadowMat);
  shadow.rotation.x = -Math.PI * 0.5;
  shadow.position.y = 0.03;
  group.add(shadow);

  const skinMat = new THREE.MeshStandardMaterial({ color: 0xdca57c, roughness: 0.72 });
  const shirtMat = new THREE.MeshStandardMaterial({ color: cfg.shirtColor, roughness: 0.8 });
  const shawlMat = new THREE.MeshStandardMaterial({ color: cfg.shawlColor, roughness: 0.85 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: 0x3b4252, roughness: 0.88 });
  const capMat = new THREE.MeshStandardMaterial({ color: cfg.capColor, roughness: 0.78 });
  const capRimMat = new THREE.MeshStandardMaterial({ color: 0xe9c46a, roughness: 0.7 });

  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.26, 0.42, 8, 14), shirtMat);
  torso.position.y = 1.12;
  torso.castShadow = true;
  group.add(torso);

  const shawl = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.075, 10, 18), shawlMat);
  shawl.rotation.x = Math.PI * 0.48;
  shawl.position.y = 1.4;
  group.add(shawl);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.22, 16, 14), skinMat);
  head.position.y = 1.72;
  head.castShadow = true;
  group.add(head);

  // Expressive Facial Details (Eyes, Irises, Catchlights, Eyebrows, Nose, Smile, Ears, Mustache/Bindi/Tilak)
  const scleraMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const pupilMat = new THREE.MeshBasicMaterial({ color: 0x111827 });
  const browMat = new THREE.MeshStandardMaterial({ color: 0x261c15, roughness: 0.9 });
  const lipMat = new THREE.MeshBasicMaterial({ color: 0x9e4747 });

  for (const ex of [-0.075, 0.075]) {
    const eyeWhite = new THREE.Mesh(new THREE.SphereGeometry(0.032, 10, 8), scleraMat);
    eyeWhite.position.set(ex, 1.75, 0.195);
    group.add(eyeWhite);

    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.018, 8, 8), pupilMat);
    pupil.position.set(ex, 1.75, 0.222);
    group.add(pupil);

    const sparkle = new THREE.Mesh(new THREE.SphereGeometry(0.006, 6, 6), scleraMat);
    sparkle.position.set(ex + 0.006, 1.758, 0.236);
    group.add(sparkle);

    const brow = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.016, 0.02), browMat);
    brow.position.set(ex, 1.805, 0.2);
    brow.rotation.z = ex > 0 ? -0.1 : 0.1;
    group.add(brow);
  }

  // Ears & Nose
  for (const side of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 8), skinMat);
    ear.position.set(side * 0.215, 1.72, 0.0);
    group.add(ear);
  }
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.03, 8, 8), skinMat);
  nose.position.set(0, 1.705, 0.225);
  group.add(nose);

  const smile = new THREE.Mesh(new THREE.TorusGeometry(0.045, 0.011, 6, 12, Math.PI), lipMat);
  smile.rotation.z = Math.PI;
  smile.position.set(0, 1.655, 0.202);
  group.add(smile);

  if (cfg.id === 'arjun' || cfg.id === 'lala' || cfg.id === 'raju' || cfg.id === 'pandit') {
    const mustache = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.024, 0.03), browMat);
    mustache.position.set(0, 1.675, 0.214);
    group.add(mustache);
  }
  if (cfg.id === 'meera') {
    const bindi = new THREE.Mesh(
      new THREE.SphereGeometry(0.018, 8, 8),
      new THREE.MeshBasicMaterial({ color: 0xdc2626 })
    );
    bindi.position.set(0, 1.795, 0.212);
    group.add(bindi);
  }
  if (cfg.id === 'pandit') {
    const tilak = new THREE.Mesh(
      new THREE.BoxGeometry(0.018, 0.06, 0.02),
      new THREE.MeshBasicMaterial({ color: 0xfacc15 })
    );
    tilak.position.set(0, 1.805, 0.212);
    group.add(tilak);
  }

  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.22, 0.14, 16), capMat);
  cap.position.y = 1.9;
  group.add(cap);

  const capBand = new THREE.Mesh(new THREE.CylinderGeometry(0.225, 0.225, 0.05, 16), capRimMat);
  capBand.position.y = 1.85;
  group.add(capBand);

  const shoeMat = new THREE.MeshStandardMaterial({ color: 0x2b211a, roughness: 0.9 });

  const leftLeg = new THREE.Group();
  leftLeg.position.set(-0.13, 0.76, 0);
  const legMeshL = new THREE.Mesh(new THREE.CapsuleGeometry(0.095, 0.48, 6, 10), pantsMat);
  legMeshL.position.y = -0.34;
  legMeshL.castShadow = true;
  leftLeg.add(legMeshL);
  const shoeL = new THREE.Mesh(new THREE.CapsuleGeometry(0.085, 0.1, 6, 8), shoeMat);
  shoeL.rotation.x = Math.PI * 0.5;
  shoeL.position.set(0, -0.68, 0.05);
  leftLeg.add(shoeL);
  group.add(leftLeg);

  const rightLeg = new THREE.Group();
  rightLeg.position.set(0.13, 0.76, 0);
  const legMeshR = new THREE.Mesh(new THREE.CapsuleGeometry(0.095, 0.48, 6, 10), pantsMat);
  legMeshR.position.y = -0.34;
  legMeshR.castShadow = true;
  rightLeg.add(legMeshR);
  const shoeR = new THREE.Mesh(new THREE.CapsuleGeometry(0.085, 0.1, 6, 8), shoeMat);
  shoeR.rotation.x = Math.PI * 0.5;
  shoeR.position.set(0, -0.68, 0.05);
  rightLeg.add(shoeR);
  group.add(rightLeg);

  const leftArm = new THREE.Group();
  leftArm.position.set(-0.32, 1.38, 0);
  const armMeshL = new THREE.Mesh(new THREE.CapsuleGeometry(0.075, 0.42, 6, 10), shirtMat);
  armMeshL.position.y = -0.26;
  armMeshL.castShadow = true;
  leftArm.add(armMeshL);
  const handL = new THREE.Mesh(new THREE.SphereGeometry(0.068, 8, 8), skinMat);
  handL.position.y = -0.52;
  leftArm.add(handL);
  group.add(leftArm);

  const rightArm = new THREE.Group();
  rightArm.position.set(0.32, 1.38, 0);
  const armMeshR = new THREE.Mesh(new THREE.CapsuleGeometry(0.075, 0.42, 6, 10), shirtMat);
  armMeshR.position.y = -0.26;
  armMeshR.castShadow = true;
  rightArm.add(armMeshR);
  const handR = new THREE.Mesh(new THREE.SphereGeometry(0.068, 8, 8), skinMat);
  handR.position.y = -0.52;
  rightArm.add(handR);
  group.add(rightArm);

  parent.add(group);
  return {
    ...cfg,
    name: dInfo ? dInfo.name : cfg.id,
    group,
    leftLeg,
    rightLeg,
    leftArm,
    rightArm,
    angle: index * 1.8,
    speed: 0.35,
    phase: index * 1.4,
    lineCursor: 0
  };
}

function createVillageDog(parent, shadowMat) {
  const group = new THREE.Group();
  const startX = -22;
  const startZ = -6.8;
  group.position.set(startX, getTerrainHeight(startX, startZ), startZ);

  const shadow = new THREE.Mesh(new THREE.CircleGeometry(0.42, 14), shadowMat);
  shadow.rotation.x = -Math.PI * 0.5;
  shadow.position.y = 0.03;
  group.add(shadow);

  const furMat = new THREE.MeshStandardMaterial({ color: 0xe3a84f, roughness: 0.78 });
  const earMat = new THREE.MeshStandardMaterial({ color: 0xa66a24, roughness: 0.85 });
  const collarMat = new THREE.MeshStandardMaterial({ color: 0xd64545, roughness: 0.55 });
  const bellMat = new THREE.MeshStandardMaterial({ color: 0xffd166, metalness: 0.6, roughness: 0.3 });

  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.21, 0.48, 8, 14), furMat);
  body.rotation.x = Math.PI * 0.5;
  body.position.y = 0.46;
  body.castShadow = true;
  group.add(body);

  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.04, 8, 16), collarMat);
  collar.position.set(0, 0.53, 0.28);
  collar.rotation.x = 0.35;
  group.add(collar);

  const bell = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 8), bellMat);
  bell.position.set(0, 0.39, 0.38);
  group.add(bell);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.19, 14, 12), furMat);
  head.position.set(0, 0.68, 0.42);
  head.castShadow = true;
  group.add(head);

  // Sheru's Bright Eyes, Wet Black Nose & Happy Pink Tongue
  const dogEyeMat = new THREE.MeshBasicMaterial({ color: 0x111827 });
  const dogWhiteMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  for (const ex of [-0.072, 0.072]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.027, 8, 8), dogEyeMat);
    eye.position.set(ex, 0.72, 0.585);
    group.add(eye);
    const glint = new THREE.Mesh(new THREE.SphereGeometry(0.009, 6, 6), dogWhiteMat);
    glint.position.set(ex + 0.008, 0.73, 0.608);
    group.add(glint);
  }

  const snout = new THREE.Mesh(new THREE.CapsuleGeometry(0.08, 0.1, 6, 10), earMat);
  snout.rotation.x = Math.PI * 0.5;
  snout.position.set(0, 0.63, 0.58);
  group.add(snout);

  const wetNose = new THREE.Mesh(new THREE.SphereGeometry(0.036, 8, 8), dogEyeMat);
  wetNose.position.set(0, 0.655, 0.68);
  group.add(wetNose);

  const tongue = new THREE.Mesh(
    new THREE.SphereGeometry(0.028, 8, 8),
    new THREE.MeshBasicMaterial({ color: 0xf472b6 })
  );
  tongue.scale.set(0.9, 1.3, 0.5);
  tongue.position.set(0, 0.585, 0.66);
  group.add(tongue);

  for (const ex of [-0.15, 0.15]) {
    const ear = new THREE.Mesh(new THREE.CapsuleGeometry(0.045, 0.11, 6, 8), earMat);
    ear.position.set(ex, 0.72, 0.4);
    ear.rotation.z = ex > 0 ? -0.35 : 0.35;
    group.add(ear);
  }

  const tail = new THREE.Group();
  tail.position.set(0, 0.54, -0.38);
  const tailMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.045, 0.26, 6, 8), furMat);
  tailMesh.position.y = 0.15;
  tailMesh.rotation.x = -0.45;
  tail.add(tailMesh);
  group.add(tail);

  const legs = [];
  const legOffsets = [
    [-0.12, 0.28, 0.24],
    [0.12, 0.28, 0.24],
    [-0.12, 0.28, -0.24],
    [0.12, 0.28, -0.24]
  ];
  for (const [lx, ly, lz] of legOffsets) {
    const pivot = new THREE.Group();
    pivot.position.set(lx, ly, lz);
    const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.055, 0.2, 6, 8), furMat);
    leg.position.y = -0.14;
    leg.castShadow = true;
    pivot.add(leg);
    group.add(pivot);
    legs.push(pivot);
  }

  parent.add(group);
  return {
    name: 'Sheru the Village Dog',
    group,
    tail,
    legs,
    isFollowing: false
  };
}

function createSheepFlock(parent, shadowMat) {
  const flock = [];
  const woolMat = new THREE.MeshStandardMaterial({ color: 0xf8f4ec, roughness: 0.92 });
  const faceMat = new THREE.MeshStandardMaterial({ color: 0x3c3631, roughness: 0.85 });

  const spots = [
    [28, -14],
    [32, -17],
    [35, -12],
    [38, -16],
    [30, -9],
    [36, -8],
    [40, -13]
  ];

  spots.forEach(([sx, sz], i) => {
    const group = new THREE.Group();
    group.position.set(sx, getTerrainHeight(sx, sz), sz);
    group.rotation.y = i * 1.1;

    const shadow = new THREE.Mesh(new THREE.CircleGeometry(0.42, 12), shadowMat);
    shadow.rotation.x = -Math.PI * 0.5;
    shadow.position.y = 0.03;
    group.add(shadow);

    const woolParts = [
      [0, 0.56, 0, 0.36],
      [0, 0.58, 0.22, 0.29],
      [0, 0.58, -0.24, 0.29],
      [-0.18, 0.55, 0, 0.26],
      [0.18, 0.55, 0, 0.26]
    ];
    for (const [wx, wy, wz, wr] of woolParts) {
      const puff = new THREE.Mesh(new THREE.SphereGeometry(wr, 12, 10), woolMat);
      puff.position.set(wx, wy, wz);
      puff.castShadow = true;
      group.add(puff);
    }

    const head = new THREE.Group();
    head.position.set(0, 0.66, 0.44);
    const face = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 10), faceMat);
    face.scale.set(0.95, 0.9, 1.2);
    face.position.z = 0.12;
    head.add(face);
    // Sheep Eyes & Cute Nose
    const sEyeWhite = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const sPupil = new THREE.MeshBasicMaterial({ color: 0x0f172a });
    for (const ex of [-0.075, 0.075]) {
      const ew = new THREE.Mesh(new THREE.SphereGeometry(0.026, 8, 8), sEyeWhite);
      ew.position.set(ex, 0.04, 0.305);
      head.add(ew);
      const ep = new THREE.Mesh(new THREE.SphereGeometry(0.015, 6, 6), sPupil);
      ep.position.set(ex, 0.04, 0.326);
      head.add(ep);
    }
    const sNose = new THREE.Mesh(
      new THREE.SphereGeometry(0.028, 8, 8),
      new THREE.MeshBasicMaterial({ color: 0xf4a8b8 })
    );
    sNose.position.set(0, -0.04, 0.33);
    head.add(sNose);
    for (const ex of [-0.16, 0.16]) {
      const ear = new THREE.Mesh(new THREE.CapsuleGeometry(0.035, 0.08, 4, 6), faceMat);
      ear.position.set(ex, 0.02, 0.08);
      ear.rotation.z = ex > 0 ? -0.9 : 0.9;
      head.add(ear);
    }
    group.add(head);

    for (const [lx, lz] of [[-0.17, 0.24], [0.17, 0.24], [-0.17, -0.24], [0.17, -0.24]]) {
      const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.05, 0.26, 6, 8), faceMat);
      leg.position.set(lx, 0.17, lz);
      group.add(leg);
    }

    parent.add(group);
    flock.push({
      group,
      head,
      isSheep: true,
      homeX: 32,
      homeZ: -14,
      grazing: i % 2 === 0,
      timer: 1.5 + i * 0.6,
      targetAngle: i * 0.9,
      phase: i * 1.3,
      greetedRecently: false
    });
  });

  return flock;
}

/**
 * 3 Mountain Goats wandering along the upper trek ridge
 */
function createMountainGoats(parent, shadowMat) {
  const list = [];
  const coatMat = new THREE.MeshStandardMaterial({ color: 0x7c5c46, roughness: 0.88 });
  const hornMat = new THREE.MeshStandardMaterial({ color: 0x292524, roughness: 0.7 });

  const spots = [
    [-20, -34],
    [-28, -42],
    [-19, -56]
  ];
  spots.forEach(([gx, gz], i) => {
    const group = new THREE.Group();
    group.position.set(gx, getTerrainHeight(gx, gz), gz);

    const shadow = new THREE.Mesh(new THREE.CircleGeometry(0.36, 12), shadowMat);
    shadow.rotation.x = -Math.PI * 0.5;
    shadow.position.y = 0.03;
    group.add(shadow);

    const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.22, 0.46, 8, 10), coatMat);
    body.rotation.x = Math.PI * 0.5;
    body.position.y = 0.55;
    body.castShadow = true;
    group.add(body);

    const head = new THREE.Group();
    head.position.set(0, 0.72, 0.36);
    const skull = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), coatMat);
    skull.scale.set(0.85, 0.9, 1.3);
    head.add(skull);
    const gEyeWhite = new THREE.MeshBasicMaterial({ color: 0xfef08a });
    const gPupil = new THREE.MeshBasicMaterial({ color: 0x0f172a });
    for (const ex of [-0.07, 0.07]) {
      const ew = new THREE.Mesh(new THREE.SphereGeometry(0.024, 8, 8), gEyeWhite);
      ew.position.set(ex, 0.035, 0.17);
      head.add(ew);
      const ep = new THREE.Mesh(new THREE.SphereGeometry(0.013, 6, 6), gPupil);
      ep.position.set(ex, 0.035, 0.19);
      head.add(ep);
    }
    for (const hx of [-0.08, 0.08]) {
      const horn = new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.24, 6), hornMat);
      horn.position.set(hx, 0.16, -0.04);
      horn.rotation.x = -0.35;
      head.add(horn);
    }
    group.add(head);

    for (const [lx, lz] of [[-0.14, 0.2], [0.14, 0.2], [-0.14, -0.2], [0.14, -0.2]]) {
      const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.045, 0.28, 6, 8), hornMat);
      leg.position.set(lx, 0.18, lz);
      group.add(leg);
    }

    parent.add(group);
    list.push({
      group,
      head,
      isSheep: false,
      homeX: gx,
      homeZ: gz,
      grazing: i % 2 === 1,
      timer: 2.0 + i,
      targetAngle: i * 1.4,
      phase: i * 2.1,
      greetedRecently: false
    });
  });

  return list;
}

function createStreamTrout(parent) {
  const fishList = [];
  const palette = [
    [0xff8c1a, 0xfff3d6],
    [0xef4444, 0xfef08a],
    [0x38bdf8, 0xf8fafc],
    [0xfbbf24, 0xf97316],
    [0xec4899, 0xfce7f3],
    [0x2dd4bf, 0xfef9c3]
  ];

  for (let i = 0; i < 28; i++) {
    const group = new THREE.Group();
    const [bodyCol, finCol] = palette[i % palette.length];

    const bodyMat = new THREE.MeshStandardMaterial({ color: bodyCol, roughness: 0.35, metalness: 0.12 });
    const finMat = new THREE.MeshStandardMaterial({ color: finCol, roughness: 0.45 });

    const scale = 0.85 + (i % 4) * 0.22;
    group.scale.setScalar(scale);

    const body = new THREE.Mesh(new THREE.SphereGeometry(0.13, 12, 10), bodyMat);
    body.scale.set(0.62, 0.7, 2.15);
    group.add(body);

    // Expressive Fish Eyes
    const fishEyeMat = new THREE.MeshBasicMaterial({ color: 0x0f172a });
    for (const fx of [-0.052, 0.052]) {
      const fEye = new THREE.Mesh(new THREE.SphereGeometry(0.022, 6, 6), fishEyeMat);
      fEye.position.set(fx, 0.02, 0.17);
      group.add(fEye);
    }

    const dorsal = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.22, 6), finMat);
    dorsal.position.set(0, 0.1, -0.02);
    dorsal.rotation.x = -0.5;
    group.add(dorsal);

    const tail = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.26, 6), finMat);
    tail.rotation.x = Math.PI * 0.5;
    tail.scale.set(0.28, 1, 1);
    tail.position.z = -0.28;
    group.add(tail);

    parent.add(group);
    fishList.push({
      group,
      tail,
      baseZ: THREE.MathUtils.lerp(-26, 26, i / 27),
      offsetX: ((i % 5) - 2) * 0.85,
      swimSpan: 3.8 + (i % 4) * 1.5,
      speed: 0.42 + (i % 4) * 0.14,
      phase: i * 0.95,
      seed: i * 1.7
    });
  }

  return fishList;
}

function createBirds(parent) {
  const birds = [];
  const birdMat = new THREE.MeshStandardMaterial({ color: 0x2b3948, roughness: 0.72 });

  const wingShape = new THREE.Shape();
  wingShape.moveTo(0, 0);
  wingShape.quadraticCurveTo(0.24, 0.16, 0.56, 0.04);
  wingShape.quadraticCurveTo(0.28, -0.06, 0, -0.1);
  wingShape.closePath();
  const wingGeo = new THREE.ShapeGeometry(wingShape);
  wingGeo.rotateX(-Math.PI * 0.5);

  const wingMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    roughness: 0.75,
    side: THREE.DoubleSide
  });

  for (let i = 0; i < 16; i++) {
    const group = new THREE.Group();

    const body = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.44, 8), birdMat);
    body.rotation.x = Math.PI * 0.5;
    group.add(body);

    const leftWing = new THREE.Group();
    leftWing.position.set(-0.04, 0.02, 0.05);
    const lwMesh = new THREE.Mesh(wingGeo, wingMat);
    lwMesh.scale.x = -1;
    leftWing.add(lwMesh);
    group.add(leftWing);

    const rightWing = new THREE.Group();
    rightWing.position.set(0.04, 0.02, 0.05);
    const rwMesh = new THREE.Mesh(wingGeo, wingMat);
    rightWing.add(rwMesh);
    group.add(rightWing);

    parent.add(group);
    birds.push({
      group,
      leftWing,
      rightWing,
      centerX: (i % 4 - 1.5) * 14,
      centerZ: (Math.floor(i / 4) - 1.5) * 14,
      radius: 15 + (i % 5) * 4,
      height: 19 + (i % 4) * 3.5,
      angle: (i / 16) * Math.PI * 2,
      speed: 0.28 + (i % 3) * 0.08,
      phase: i * 0.9
    });
  }

  return birds;
}

/**
 * Bir-Billing Paraglider gliding high across the eastern Kangra sky
 */
function createBirParaglider(parent) {
  const group = new THREE.Group();
  const canopyMat = new THREE.MeshStandardMaterial({
    color: 0xf97316,
    roughness: 0.6,
    side: THREE.DoubleSide
  });
  const stripeMat = new THREE.MeshStandardMaterial({
    color: 0xfacc15,
    roughness: 0.6,
    side: THREE.DoubleSide
  });
  const pilotMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.8 });

  const canopy = new THREE.Mesh(
    new THREE.CylinderGeometry(2.6, 2.6, 1.5, 14, 1, true, Math.PI * 0.15, Math.PI * 0.7),
    canopyMat
  );
  canopy.rotation.z = Math.PI * 0.5;
  canopy.rotation.y = Math.PI * 0.5;
  canopy.position.y = 2.0;
  group.add(canopy);

  const stripe = new THREE.Mesh(
    new THREE.CylinderGeometry(2.63, 2.63, 0.5, 14, 1, true, Math.PI * 0.2, Math.PI * 0.6),
    stripeMat
  );
  stripe.rotation.z = Math.PI * 0.5;
  stripe.rotation.y = Math.PI * 0.5;
  stripe.position.y = 2.0;
  group.add(stripe);

  const pilot = new THREE.Mesh(new THREE.CapsuleGeometry(0.2, 0.4, 6, 8), pilotMat);
  pilot.position.y = 0.2;
  group.add(pilot);

  parent.add(group);
  return { group, angle: 0.4 };
}

/**
 * Proper Sculpted Himachal Off-Road Mountain Jeep (Sloped Hood, Grille,
 * Fenders, Alloy Hubs, Roof Rack, Spare Tire, Driver & Tail/Headlights)
 */
function createMountainJeep(parent) {
  const group = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({ color: 0x26694a, roughness: 0.42, metalness: 0.15 });
  const roofMat = new THREE.MeshStandardMaterial({ color: 0xf4efe6, roughness: 0.55 });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0x1f2428, roughness: 0.85 });
  const chromeMat = new THREE.MeshStandardMaterial({ color: 0xdbe3ea, metalness: 0.85, roughness: 0.25 });
  const glassMat = new THREE.MeshStandardMaterial({ color: 0x9bd3f2, roughness: 0.18, metalness: 0.3, transparent: true, opacity: 0.78 });
  const lampMat = new THREE.MeshStandardMaterial({ color: 0xffe89e, emissive: 0xffc857, emissiveIntensity: 1.1 });
  const tailLampMat = new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xdc2626, emissiveIntensity: 0.9 });

  // Sculpted side-profile SUV body extruded along X for smooth sloped nose & curves
  const profile = new THREE.Shape();
  profile.moveTo(-1.85, 0.48);
  profile.lineTo(1.85, 0.48);
  profile.lineTo(1.92, 0.92);
  profile.lineTo(1.68, 1.15); // Sloped front nose
  profile.lineTo(0.85, 1.24); // Hood line
  profile.lineTo(0.45, 1.98); // Sloped windshield
  profile.lineTo(-1.45, 1.98); // Cabin roof
  profile.lineTo(-1.82, 1.25); // Rear slant
  profile.closePath();

  const bodyGeo = new THREE.ExtrudeGeometry(profile, {
    depth: 1.84,
    bevelEnabled: true,
    bevelThickness: 0.08,
    bevelSize: 0.07,
    bevelSegments: 3
  });
  bodyGeo.center();
  bodyGeo.rotateY(Math.PI * 0.5);
  const mainBody = new THREE.Mesh(bodyGeo, bodyMat);
  mainBody.position.y = 1.25;
  mainBody.castShadow = true;
  group.add(mainBody);

  // Cream hardtop roof cap & luggage rack
  const roofCap = new THREE.Mesh(new THREE.BoxGeometry(1.76, 0.14, 1.95), roofMat);
  roofCap.position.set(0, 2.04, -0.5);
  group.add(roofCap);

  const rack = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.08, 1.5), trimMat);
  rack.position.set(0, 2.15, -0.55);
  group.add(rack);
  const luggage = new THREE.Mesh(
    new THREE.BoxGeometry(0.95, 0.22, 0.7),
    new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.85 })
  );
  luggage.position.set(0, 2.28, -0.65);
  group.add(luggage);

  // Sloped Windshield & Side Windows
  const windshield = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.62, 0.06), glassMat);
  windshield.position.set(0, 1.62, 0.66);
  windshield.rotation.x = -0.48;
  group.add(windshield);

  for (const sx of [-0.95, 0.95]) {
    const sideWin = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.52, 1.55), glassMat);
    sideWin.position.set(sx, 1.62, -0.45);
    group.add(sideWin);

    // Side mirrors
    const mirror = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.12, 0.08), trimMat);
    mirror.position.set(sx * 1.12, 1.42, 0.55);
    group.add(mirror);
  }

  // Front Bumper, Chrome Grille Slats, Headlights & Taillights
  const bumperF = new THREE.Mesh(new THREE.BoxGeometry(2.05, 0.2, 0.24), trimMat);
  bumperF.position.set(0, 0.55, 1.96);
  group.add(bumperF);

  const bullBar = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.035, 8, 14, Math.PI), chromeMat);
  bullBar.position.set(0, 0.66, 2.04);
  group.add(bullBar);

  for (let g = -2; g <= 2; g++) {
    const slat = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.34, 0.05), chromeMat);
    slat.position.set(g * 0.14, 0.96, 1.96);
    group.add(slat);
  }

  for (const hx of [-0.66, 0.66]) {
    const lamp = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.08, 12), lampMat);
    lamp.rotation.x = Math.PI * 0.5;
    lamp.position.set(hx, 0.96, 1.95);
    group.add(lamp);

    const tail = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.12, 0.06), tailLampMat);
    tail.position.set(hx, 0.96, -1.96);
    group.add(tail);
  }

  // Wheel-arch fenders + 4 deep-tread wheels with silver alloy hubs
  const wheels = [];
  const tireGeo = new THREE.CylinderGeometry(0.44, 0.44, 0.32, 18);
  tireGeo.rotateZ(Math.PI * 0.5);
  const hubGeo = new THREE.CylinderGeometry(0.24, 0.24, 0.34, 12);
  hubGeo.rotateZ(Math.PI * 0.5);

  for (const [wx, wz] of [[-1.02, 1.18], [1.02, 1.18], [-1.02, -1.18], [1.02, -1.18]]) {
    const arch = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.07, 8, 14, Math.PI), trimMat);
    arch.rotation.y = Math.PI * 0.5;
    arch.position.set(wx * 0.96, 0.52, wz);
    group.add(arch);

    const wheelGroup = new THREE.Group();
    wheelGroup.position.set(wx, 0.44, wz);
    wheelGroup.add(new THREE.Mesh(tireGeo, trimMat));
    wheelGroup.add(new THREE.Mesh(hubGeo, chromeMat));
    group.add(wheelGroup);
    wheels.push(wheelGroup);
  }

  // Rear mounted spare tire
  const spare = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.24, 16), trimMat);
  spare.rotation.x = Math.PI * 0.5;
  spare.position.set(0, 1.12, -2.02);
  group.add(spare);

  parent.add(group);
  return { group, wheels, angle: 0.8 };
}

/**
 * Village Cyclist ("Cycle Man") riding a classic Indian bicycle with milk can
 */
function createVillageCyclist(parent) {
  const group = new THREE.Group();
  const frameMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.5, roughness: 0.45 });
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.9 });
  const chromeMat = new THREE.MeshStandardMaterial({ color: 0xdbe3ea, metalness: 0.8, roughness: 0.25 });
  const shirtMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.8 });
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xdca57c, roughness: 0.72 });
  const capMat = new THREE.MeshStandardMaterial({ color: 0x2d6a4f, roughness: 0.75 });

  // Two spoked wheels
  const wheels = [];
  for (const wz of [-0.62, 0.62]) {
    const wGroup = new THREE.Group();
    wGroup.position.set(0, 0.38, wz);
    const tire = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.045, 8, 20), tireMat);
    tire.rotation.y = Math.PI * 0.5;
    wGroup.add(tire);
    for (let s = 0; s < 4; s++) {
      const spoke = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.7, 6), chromeMat);
      spoke.rotation.x = (s / 4) * Math.PI;
      wGroup.add(spoke);
    }
    group.add(wGroup);
    wheels.push(wGroup);
  }

  // Tubular bicycle frame, seat, handlebars & rear milk-can carrier
  const topBar = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.75, 8), frameMat);
  topBar.rotation.x = Math.PI * 0.5;
  topBar.position.set(0, 0.84, 0);
  group.add(topBar);

  const seatPost = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.52, 8), frameMat);
  seatPost.position.set(0, 0.68, -0.25);
  group.add(seatPost);

  const fork = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.62, 8), frameMat);
  fork.position.set(0, 0.68, 0.52);
  fork.rotation.x = -0.25;
  group.add(fork);

  const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.56, 8), chromeMat);
  handle.rotation.z = Math.PI * 0.5;
  handle.position.set(0, 0.98, 0.48);
  group.add(handle);

  const milkCan = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 0.36, 12), chromeMat);
  milkCan.position.set(0, 0.96, -0.58);
  group.add(milkCan);

  // Cyclist Rider with Pahadi Cap, Eyes & Pedaling Legs
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.2, 0.38, 8, 12), shirtMat);
  torso.position.set(0, 1.24, -0.14);
  torso.rotation.x = 0.25;
  torso.castShadow = true;
  group.add(torso);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.19, 14, 12), skinMat);
  head.position.set(0, 1.66, -0.02);
  group.add(head);

  const eyeMat = new THREE.MeshBasicMaterial({ color: 0x111827 });
  for (const ex of [-0.065, 0.065]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.022, 6, 6), eyeMat);
    eye.position.set(ex, 1.68, 0.165);
    group.add(eye);
  }

  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.19, 0.12, 14), capMat);
  cap.position.set(0, 1.82, -0.02);
  group.add(cap);

  for (const side of [-1, 1]) {
    const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.055, 0.42, 6, 8), shirtMat);
    arm.position.set(side * 0.22, 1.2, 0.18);
    arm.rotation.x = -0.85;
    group.add(arm);
  }

  const leftLeg = new THREE.Group();
  leftLeg.position.set(-0.14, 0.95, -0.18);
  const legL = new THREE.Mesh(new THREE.CapsuleGeometry(0.07, 0.44, 6, 8), frameMat);
  legL.position.y = -0.24;
  leftLeg.add(legL);
  group.add(leftLeg);

  const rightLeg = new THREE.Group();
  rightLeg.position.set(0.14, 0.95, -0.18);
  const legR = new THREE.Mesh(new THREE.CapsuleGeometry(0.07, 0.44, 6, 8), frameMat);
  legR.position.y = -0.24;
  rightLeg.add(legR);
  group.add(rightLeg);

  parent.add(group);
  return { group, wheels, leftLeg, rightLeg, angle: 3.9 };
}

function createFloatingHearts(parent) {
  const particles = [];
  const heartMat = new THREE.MeshBasicMaterial({ color: 0xff5c8a });

  function burst(origin) {
    for (let i = 0; i < 6; i++) {
      const mesh = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), heartMat);
      mesh.position.set(
        origin.x + (Math.random() - 0.5) * 0.8,
        origin.y + 0.95 + Math.random() * 0.3,
        origin.z + (Math.random() - 0.5) * 0.8
      );
      parent.add(mesh);
      particles.push({ mesh, life: 1.4, vy: 1.1 + Math.random() * 0.6 });
    }
  }

  function update(dt) {
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.life -= dt;
      p.mesh.position.y += p.vy * dt;
      p.mesh.scale.setScalar(Math.max(0.01, p.life));
      if (p.life <= 0) {
        parent.remove(p.mesh);
        p.mesh.geometry.dispose();
        particles.splice(i, 1);
      }
    }
  }

  return { burst, update };
}

function lerpAngle(current, target, alpha) {
  let diff = ((target - current + Math.PI) % (Math.PI * 2)) - Math.PI;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return current + diff * Math.min(1, alpha);
}
