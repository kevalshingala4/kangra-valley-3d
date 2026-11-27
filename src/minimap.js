/*
  ============================================================================
  KANGRA VALLEY — GTA-Style Rotating Circular Radar Minimap
  File: src/minimap.js
  ============================================================================
  What this file does:
  Draws the rotating circular radar onto <canvas id="minimap">:
  - Shows trail, mountain trek path, glacial stream, wooden bridge, Jhula Pul
    suspension bridge, Gharat watermill, Kiryana store, Chai tapri, Mandir,
    Palampur tea terraces, Kath-Kuni cottage, Bodh Math summit, benches,
    animals, villagers, jeep & edge-clamped colored task rings.

  Where you can customize things:
  - Zoom level: adjust RADAR_RANGE.
  ==========================================================================
*/

import {
  getTrailZ,
  getTrekX,
  getStreamX,
  BRIDGE_CENTER,
  JHULA_BRIDGE_Z,
  COTTAGE_POS,
  MONASTERY_POS,
  CHAI_STALL_POS,
  SHRINE_POS,
  KIRYANA_POS,
  GHARAT_POS,
  TEA_GARDEN_POS,
  BENCH_CONFIGS
} from './world.js';

const RADAR_RANGE = 56;

function worldToRadar(wx, wz, playerX, playerZ, yaw, half, scale) {
  const dx = wx - playerX;
  const dz = wz - playerZ;
  const rx = (dx * Math.cos(yaw) - dz * Math.sin(yaw)) * scale;
  const ry = (dx * Math.sin(yaw) + dz * Math.cos(yaw)) * scale;
  return { x: half + rx, y: half + ry, dx: rx, dy: ry };
}

export function renderMinimap(ctx, canvas, state) {
  const { playerPos, yaw, entities, tasks } = state;
  const w = canvas.width;
  const h = canvas.height;
  const half = w * 0.5;
  const scale = (half - 6) / RADAR_RANGE;

  ctx.clearRect(0, 0, w, h);

  ctx.save();
  ctx.beginPath();
  ctx.arc(half, half, half - 2, 0, Math.PI * 2);
  ctx.clip();

  ctx.fillStyle = '#233b2e';
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = 'rgba(255, 248, 235, 0.09)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(half, half, half * 0.5, 0, Math.PI * 2);
  ctx.stroke();

  // 1. Palampur Tea Terraces patch
  const tea = worldToRadar(TEA_GARDEN_POS.x, TEA_GARDEN_POS.z, playerPos.x, playerPos.z, yaw, half, scale);
  ctx.fillStyle = 'rgba(74, 222, 128, 0.28)';
  ctx.beginPath();
  ctx.arc(tea.x, tea.y, 11, 0, Math.PI * 2);
  ctx.fill();

  // 2. Glacial Stream
  ctx.strokeStyle = '#3ea6d4';
  ctx.lineWidth = 8;
  ctx.lineCap = 'round';
  ctx.beginPath();
  for (let z = -95; z <= 95; z += 5) {
    const pt = worldToRadar(getStreamX(z), z, playerPos.x, playerPos.z, yaw, half, scale);
    if (z === -95) ctx.moveTo(pt.x, pt.y);
    else ctx.lineTo(pt.x, pt.y);
  }
  ctx.stroke();

  // 3. Dirt Trail & Uphill Mountain Trek
  ctx.strokeStyle = '#c49b6c';
  ctx.lineWidth = 4.5;
  ctx.beginPath();
  for (let x = -46; x <= 44; x += 4) {
    const pt = worldToRadar(x, getTrailZ(x), playerPos.x, playerPos.z, yaw, half, scale);
    if (x === -46) ctx.moveTo(pt.x, pt.y);
    else ctx.lineTo(pt.x, pt.y);
  }
  ctx.stroke();

  ctx.strokeStyle = '#d6c3a5';
  ctx.lineWidth = 3.5;
  ctx.setLineDash([4, 3]);
  ctx.beginPath();
  for (let z = -10; z >= -68; z -= 4) {
    const pt = worldToRadar(getTrekX(z), z, playerPos.x, playerPos.z, yaw, half, scale);
    if (z === -10) ctx.moveTo(pt.x, pt.y);
    else ctx.lineTo(pt.x, pt.y);
  }
  ctx.stroke();
  ctx.setLineDash([]);

  // 4. Bridges (Wooden Arch Bridge + Jhula Pul)
  const br = worldToRadar(BRIDGE_CENTER.x, BRIDGE_CENTER.z, playerPos.x, playerPos.z, yaw, half, scale);
  ctx.save();
  ctx.translate(br.x, br.y);
  ctx.rotate(-yaw);
  ctx.fillStyle = '#9c663a';
  ctx.fillRect(-7, -3, 14, 6);
  ctx.restore();

  const jh = worldToRadar(getStreamX(JHULA_BRIDGE_Z), JHULA_BRIDGE_Z, playerPos.x, playerPos.z, yaw, half, scale);
  ctx.save();
  ctx.translate(jh.x, jh.y);
  ctx.rotate(-yaw);
  ctx.fillStyle = '#ef4444';
  ctx.fillRect(-7, -2.5, 14, 5);
  ctx.restore();

  // 5. Landmarks (Cottage, Chai, Kiryana, Gharat, Mandir, Bodh Math)
  const cot = worldToRadar(COTTAGE_POS.x, COTTAGE_POS.z, playerPos.x, playerPos.z, yaw, half, scale);
  ctx.fillStyle = '#e76f51';
  ctx.fillRect(cot.x - 4.5, cot.y - 4.5, 9, 9);

  const chai = worldToRadar(CHAI_STALL_POS.x, CHAI_STALL_POS.z, playerPos.x, playerPos.z, yaw, half, scale);
  ctx.fillStyle = '#34d399';
  ctx.fillRect(chai.x - 3.5, chai.y - 3.5, 7, 7);

  const kir = worldToRadar(KIRYANA_POS.x, KIRYANA_POS.z, playerPos.x, playerPos.z, yaw, half, scale);
  ctx.fillStyle = '#fbbf24';
  ctx.fillRect(kir.x - 3.5, kir.y - 3.5, 7, 7);

  const ghr = worldToRadar(GHARAT_POS.x, GHARAT_POS.z, playerPos.x, playerPos.z, yaw, half, scale);
  ctx.fillStyle = '#94a3b8';
  ctx.fillRect(ghr.x - 3.5, ghr.y - 3.5, 7, 7);

  const shr = worldToRadar(SHRINE_POS.x, SHRINE_POS.z, playerPos.x, playerPos.z, yaw, half, scale);
  ctx.fillStyle = '#fb923c';
  ctx.fillRect(shr.x - 3.5, shr.y - 3.5, 7, 7);

  const mon = worldToRadar(MONASTERY_POS.x, MONASTERY_POS.z, playerPos.x, playerPos.z, yaw, half, scale);
  ctx.fillStyle = '#facc15';
  ctx.strokeStyle = '#b91c1c';
  ctx.lineWidth = 1.6;
  ctx.fillRect(mon.x - 5.5, mon.y - 5.5, 11, 11);
  ctx.strokeRect(mon.x - 5.5, mon.y - 5.5, 11, 11);

  // 6. Benches
  ctx.fillStyle = '#facc15';
  for (const b of BENCH_CONFIGS) {
    const bp = worldToRadar(b.x, b.z, playerPos.x, playerPos.z, yaw, half, scale);
    ctx.fillRect(bp.x - 2.4, bp.y - 2.4, 4.8, 4.8);
  }

  // 7. Animals, Jeep & Villagers
  for (const s of [...entities.sheep, ...entities.goats]) {
    const sp = worldToRadar(s.group.position.x, s.group.position.z, playerPos.x, playerPos.z, yaw, half, scale);
    ctx.fillStyle = s.isSheep ? '#ffe6f0' : '#d6b48c';
    ctx.beginPath();
    ctx.arc(sp.x, sp.y, 2.3, 0, Math.PI * 2);
    ctx.fill();
  }

  const dp = worldToRadar(
    entities.dog.group.position.x,
    entities.dog.group.position.z,
    playerPos.x,
    playerPos.z,
    yaw,
    half,
    scale
  );
  ctx.fillStyle = '#f59e0b';
  ctx.beginPath();
  ctx.arc(dp.x, dp.y, 3.3, 0, Math.PI * 2);
  ctx.fill();

  const jp = worldToRadar(
    entities.jeep.group.position.x,
    entities.jeep.group.position.z,
    playerPos.x,
    playerPos.z,
    yaw,
    half,
    scale
  );
  ctx.fillStyle = '#6ee7b7';
  ctx.beginPath();
  ctx.arc(jp.x, jp.y, 2.7, 0, Math.PI * 2);
  ctx.fill();

  if (entities.cyclist) {
    const cp = worldToRadar(
      entities.cyclist.group.position.x,
      entities.cyclist.group.position.z,
      playerPos.x,
      playerPos.z,
      yaw,
      half,
      scale
    );
    ctx.fillStyle = '#fde047';
    ctx.beginPath();
    ctx.arc(cp.x, cp.y, 2.5, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.fillStyle = '#38bdf8';
  for (const v of entities.villagers) {
    const vp = worldToRadar(v.group.position.x, v.group.position.z, playerPos.x, playerPos.z, yaw, half, scale);
    ctx.beginPath();
    ctx.arc(vp.x, vp.y, 3.2, 0, Math.PI * 2);
    ctx.fill();
  }

  // 8. Edge-Clamped Waypoint Rings for Incomplete Tasks
  const waypoints = [];
  if (!tasks.dog) {
    waypoints.push({ x: entities.dog.group.position.x, z: entities.dog.group.position.z, color: '#f59e0b' });
  }
  if (!tasks.arjun) {
    const arjun = entities.villagers.find((v) => v.id === 'arjun');
    if (arjun) waypoints.push({ x: arjun.group.position.x, z: arjun.group.position.z, color: '#38bdf8' });
  }
  if (!tasks.bench) {
    let nearest = BENCH_CONFIGS[0];
    let bestDist = Infinity;
    for (const b of BENCH_CONFIGS) {
      const d = Math.hypot(b.x - playerPos.x, b.z - playerPos.z);
      if (d < bestDist) {
        bestDist = d;
        nearest = b;
      }
    }
    waypoints.push({ x: nearest.x, z: nearest.z, color: '#facc15' });
  }
  if (!tasks.cottage) {
    waypoints.push({ x: COTTAGE_POS.x, z: COTTAGE_POS.z, color: '#fb7185' });
  }
  if (!tasks.bodhmath) {
    waypoints.push({ x: MONASTERY_POS.x, z: MONASTERY_POS.z, color: '#c084fc' });
  }

  const maxR = half - 9;
  for (const wp of waypoints) {
    const p = worldToRadar(wp.x, wp.z, playerPos.x, playerPos.z, yaw, half, scale);
    const dist = Math.hypot(p.dx, p.dy);
    const clampedX = dist > maxR ? half + (p.dx / dist) * maxR : p.x;
    const clampedY = dist > maxR ? half + (p.dy / dist) * maxR : p.y;

    ctx.strokeStyle = wp.color;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(clampedX, clampedY, 5.2, 0, Math.PI * 2);
    ctx.stroke();
  }

  // 9. Player View Cone & Center Arrow
  const coneGrad = ctx.createRadialGradient(half, half, 2, half, half, 32);
  coneGrad.addColorStop(0, 'rgba(255, 248, 220, 0.38)');
  coneGrad.addColorStop(1, 'rgba(255, 248, 220, 0)');
  ctx.fillStyle = coneGrad;
  ctx.beginPath();
  ctx.moveTo(half, half);
  ctx.arc(half, half, 32, -Math.PI * 0.5 - 0.45, -Math.PI * 0.5 + 0.45);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#fffaf0';
  ctx.beginPath();
  ctx.moveTo(half, half - 6);
  ctx.lineTo(half + 4.5, half + 5);
  ctx.lineTo(half, half + 2.5);
  ctx.lineTo(half - 4.5, half + 5);
  ctx.closePath();
  ctx.fill();

  ctx.restore();
}
