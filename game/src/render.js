// Emberfall's renderer: one 2D canvas, a fixed 1280x720 field scaled to the
// window. It paints the clearing, its resources, the camp, the wolves, the
// player, the day/night light, and the survival HUD.
import { CRAFT, DAY, DAY_LENGTH, FIELD, PALETTE, PLAYER, WOLF } from './config.js';
import { daylightAt, phaseAt } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const light = document.createElement('canvas');
  light.width = FIELD.width;
  light.height = FIELD.height;
  const lctx = light.getContext('2d');

  function fit() {
    const scale = Math.min(canvas.clientWidth / FIELD.width, canvas.clientHeight / FIELD.height);
    canvas.width = Math.round(FIELD.width * scale * (window.devicePixelRatio || 1));
    canvas.height = Math.round(FIELD.height * scale * (window.devicePixelRatio || 1));
  }

  function bar(x, y, w, h, fraction, fill, label, icon) {
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.fillRect(x - 2, y - 2, w + 4, h + 4);
    ctx.fillStyle = '#222a22';
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = fill;
    ctx.fillRect(x, y, w * Math.max(0, Math.min(1, fraction)), h);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `bold 13px ${FONT}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(`${icon} ${label}`, x + 6, y + h / 2 + 0.5);
  }

  function phaseLabel(state) {
    const t = state.time;
    if (state.phase === 'dawn') return 'Dawn';
    if (state.phase === 'day') return 'Daytime';
    if (state.phase === 'dusk') return 'Dusk';
    return 'Night';
  }

  function drawGround(state) {
    ctx.fillStyle = PALETTE.grass;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    // Mottled grass: darker and lighter patches from the seeded tufts.
    for (const tuft of state.tufts) {
      ctx.fillStyle = (tuft.x + tuft.y) % 2 < 1 ? PALETTE.grassDark : PALETTE.grassLight;
      ctx.globalAlpha = 0.5;
      ctx.beginPath();
      ctx.arc(tuft.x, tuft.y, tuft.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    for (const flower of state.flowers) {
      ctx.fillStyle = flower.color;
      ctx.beginPath();
      ctx.arc(flower.x, flower.y, 3, 0, Math.PI * 2);
      ctx.fill();
    }
    // The pond, north-west.
    const p = state.pond;
    ctx.fillStyle = PALETTE.pondDeep;
    ctx.beginPath();
    ctx.ellipse(p.x, p.y, p.rx, p.ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.pond;
    ctx.beginPath();
    ctx.ellipse(p.x, p.y, p.rx - 12, p.ry - 9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(p.x - 18, p.y - 8, 52, 18, -0.2, 0.4, 2.2);
    ctx.stroke();
  }

  function drawTree(tree, time) {
    if (!tree.alive) {
      ctx.fillStyle = PALETTE.trunk;
      ctx.beginPath();
      ctx.arc(tree.x, tree.y, 10 * tree.size, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#a98a5f';
      ctx.beginPath();
      ctx.arc(tree.x, tree.y, 6 * tree.size, 0, Math.PI * 2);
      ctx.fill();
      return;
    }
    const sway = Math.sin(time * 0.7 + tree.sway) * 2;
    ctx.fillStyle = PALETTE.trunk;
    ctx.fillRect(tree.x - 4 * tree.size, tree.y - 6, 8 * tree.size, 22 * tree.size);
    if (tree.pine) {
      ctx.fillStyle = PALETTE.pineDark;
      ctx.beginPath();
      ctx.moveTo(tree.x - 30 * tree.size + sway, tree.y);
      ctx.lineTo(tree.x + sway, tree.y - 62 * tree.size);
      ctx.lineTo(tree.x + 30 * tree.size + sway, tree.y);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = PALETTE.pine;
      ctx.beginPath();
      ctx.moveTo(tree.x - 24 * tree.size + sway, tree.y - 14);
      ctx.lineTo(tree.x + sway, tree.y - 66 * tree.size);
      ctx.lineTo(tree.x + 24 * tree.size + sway, tree.y - 14);
      ctx.closePath();
      ctx.fill();
    } else {
      ctx.fillStyle = PALETTE.oak;
      ctx.beginPath();
      ctx.arc(tree.x - 14 * tree.size + sway, tree.y - 26 * tree.size, 20 * tree.size, 0, Math.PI * 2);
      ctx.arc(tree.x + 14 * tree.size + sway, tree.y - 26 * tree.size, 20 * tree.size, 0, Math.PI * 2);
      ctx.arc(tree.x + sway, tree.y - 40 * tree.size, 24 * tree.size, 0, Math.PI * 2);
      ctx.fill();
    }
    // Hits already taken show as chips in the trunk.
    if (tree.hits > 0) {
      ctx.fillStyle = '#e8d9a0';
      ctx.fillRect(tree.x - 3, tree.y + 2, 6, 5 * tree.hits);
    }
  }

  function drawRock(rock) {
    if (!rock.alive) {
      ctx.fillStyle = PALETTE.rockDark;
      ctx.beginPath();
      ctx.ellipse(rock.x, rock.y + 6, 16 * rock.size, 7 * rock.size, 0, 0, Math.PI * 2);
      ctx.fill();
      return;
    }
    ctx.fillStyle = PALETTE.rockDark;
    ctx.beginPath();
    ctx.moveTo(rock.x - 26 * rock.size, rock.y + 10);
    ctx.lineTo(rock.x - 14 * rock.size, rock.y - 20 * rock.size);
    ctx.lineTo(rock.x + 12 * rock.size, rock.y - 24 * rock.size);
    ctx.lineTo(rock.x + 26 * rock.size, rock.y + 10);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = PALETTE.rock;
    ctx.beginPath();
    ctx.moveTo(rock.x - 20 * rock.size, rock.y + 8);
    ctx.lineTo(rock.x - 10 * rock.size, rock.y - 16 * rock.size);
    ctx.lineTo(rock.x + 10 * rock.size, rock.y - 18 * rock.size);
    ctx.lineTo(rock.x + 20 * rock.size, rock.y + 8);
    ctx.closePath();
    ctx.fill();
  }

  function drawBush(bush) {
    ctx.fillStyle = PALETTE.bush;
    ctx.beginPath();
    ctx.arc(bush.x - 12 * bush.size, bush.y, 14 * bush.size, 0, Math.PI * 2);
    ctx.arc(bush.x + 12 * bush.size, bush.y, 14 * bush.size, 0, Math.PI * 2);
    ctx.arc(bush.x, bush.y - 10 * bush.size, 16 * bush.size, 0, Math.PI * 2);
    ctx.fill();
    if (bush.alive) {
      ctx.fillStyle = PALETTE.berry;
      for (const [dx, dy] of [[-10, -8], [8, -14], [14, 2], [-2, 4], [0, -18]]) {
        ctx.beginPath();
        ctx.arc(bush.x + dx * bush.size, bush.y + dy * bush.size, 3.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  function drawFire(fire, time) {
    const flicker = Math.sin(fire.flicker) * 4 + Math.sin(fire.flicker * 2.7) * 3;
    // Stone ring.
    ctx.fillStyle = PALETTE.rockDark;
    for (let i = 0; i < 7; i += 1) {
      const a = (i / 7) * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(fire.x + Math.cos(a) * 22, fire.y + Math.sin(a) * 14, 6, 0, Math.PI * 2);
      ctx.fill();
    }
    // Logs.
    ctx.strokeStyle = PALETTE.trunk;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(fire.x - 12, fire.y + 4);
    ctx.lineTo(fire.x + 12, fire.y - 4);
    ctx.moveTo(fire.x - 12, fire.y - 4);
    ctx.lineTo(fire.x + 12, fire.y + 4);
    ctx.stroke();
    // Flame.
    ctx.fillStyle = PALETTE.fire;
    ctx.beginPath();
    ctx.moveTo(fire.x - 12, fire.y + 2);
    ctx.quadraticCurveTo(fire.x - 8, fire.y - 26 + flicker, fire.x, fire.y - 34 + flicker);
    ctx.quadraticCurveTo(fire.x + 8, fire.y - 26 + flicker, fire.x + 12, fire.y + 2);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = PALETTE.fireCore;
    ctx.beginPath();
    ctx.moveTo(fire.x - 6, fire.y + 2);
    ctx.quadraticCurveTo(fire.x - 3, fire.y - 14 + flicker, fire.x, fire.y - 20 + flicker);
    ctx.quadraticCurveTo(fire.x + 3, fire.y - 14 + flicker, fire.x + 6, fire.y + 2);
    ctx.closePath();
    ctx.fill();
    // Embers rising.
    ctx.fillStyle = '#ffb35c';
    for (let i = 0; i < 4; i += 1) {
      const rise = ((time * 22 + i * 17) % 40);
      ctx.globalAlpha = 1 - rise / 40;
      ctx.beginPath();
      ctx.arc(fire.x + Math.sin(i * 2.4 + time) * 8, fire.y - 10 - rise, 2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function drawWall(wall) {
    ctx.save();
    ctx.translate(wall.x, wall.y);
    ctx.rotate(wall.angle);
    ctx.fillStyle = PALETTE.wall;
    ctx.fillRect(-32, -7, 64, 14);
    ctx.fillStyle = '#8a6238';
    ctx.fillRect(-32, -7, 64, 4);
    ctx.fillStyle = PALETTE.trunk;
    ctx.fillRect(-34, -9, 6, 18);
    ctx.fillRect(28, -9, 6, 18);
    ctx.restore();
  }

  function drawWolf(wolf, time) {
    const bob = Math.sin(time * 9 + wolf.x) * 1.5;
    ctx.save();
    ctx.translate(wolf.x, wolf.y + bob);
    ctx.rotate(wolf.angle);
    // Tail, body, head, ears.
    ctx.fillStyle = PALETTE.wolfDark;
    ctx.beginPath();
    ctx.moveTo(-18, 0);
    ctx.lineTo(-30, -8);
    ctx.lineTo(-28, 4);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = PALETTE.wolf;
    ctx.beginPath();
    ctx.ellipse(0, 0, 22, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(20, 0, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.wolfDark;
    ctx.beginPath();
    ctx.moveTo(14, -8);
    ctx.lineTo(18, -16);
    ctx.lineTo(22, -7);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(22, -6);
    ctx.lineTo(26, -14);
    ctx.lineTo(29, -5);
    ctx.closePath();
    ctx.fill();
    // Snout and a red eye that shows at night.
    ctx.fillStyle = PALETTE.wolfDark;
    ctx.beginPath();
    ctx.arc(29, 2, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ff5a4e';
    ctx.beginPath();
    ctx.arc(20, -3, 2.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    // Health pips over a hurt wolf.
    if (wolf.health < WOLF.health) {
      ctx.fillStyle = 'rgba(0,0,0,0.55)';
      ctx.fillRect(wolf.x - 18, wolf.y - 34, 36, 5);
      ctx.fillStyle = '#e5534b';
      ctx.fillRect(wolf.x - 18, wolf.y - 34, 36 * (wolf.health / WOLF.health), 5);
    }
  }

  function drawPlayer(state, time) {
    const p = state.player;
    const walk = p.moving ? Math.sin(time * 11) * 3 : 0;
    ctx.save();
    ctx.translate(p.x, p.y + walk * 0.3);
    // Shadow.
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.beginPath();
    ctx.ellipse(0, 12, 16, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    // Body, head, hair, backpack.
    ctx.fillStyle = PALETTE.player;
    ctx.beginPath();
    ctx.arc(0, 0, PLAYER.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.playerDark;
    ctx.beginPath();
    ctx.arc(-Math.cos(p.facing) * 8, -Math.sin(p.facing) * 8, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f2c98a';
    ctx.beginPath();
    ctx.arc(Math.cos(p.facing) * 4, Math.sin(p.facing) * 4, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#5a3a22';
    ctx.beginPath();
    ctx.arc(Math.cos(p.facing) * 4, Math.sin(p.facing) * 4 - 3, 8, Math.PI, Math.PI * 2);
    ctx.fill();
    // The axe, mid-swing.
    if (p.swing > 0) {
      const progress = 1 - p.swing / 0.32;
      const angle = p.facing - 1.1 + progress * 2.2;
      ctx.strokeStyle = '#8a6238';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(Math.cos(angle) * 10, Math.sin(angle) * 10);
      ctx.lineTo(Math.cos(angle) * 30, Math.sin(angle) * 30);
      ctx.stroke();
      ctx.fillStyle = '#c9ccd4';
      ctx.beginPath();
      ctx.arc(Math.cos(angle) * 32, Math.sin(angle) * 32, 7, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawParticles(state) {
    for (const pt of state.particles) {
      ctx.globalAlpha = Math.max(0, pt.life / pt.max);
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function drawLighting(state) {
    const daylight = daylightAt(state.time);
    const darkness = (1 - daylight) * 0.86;
    if (darkness <= 0.02) return;
    lctx.clearRect(0, 0, FIELD.width, FIELD.height);
    lctx.fillStyle = `rgba(8, 14, 32, ${darkness})`;
    lctx.fillRect(0, 0, FIELD.width, FIELD.height);
    lctx.globalCompositeOperation = 'destination-out';
    const cut = (x, y, radius, strength) => {
      const g = lctx.createRadialGradient(x, y, radius * 0.15, x, y, radius);
      g.addColorStop(0, `rgba(0,0,0,${strength})`);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      lctx.fillStyle = g;
      lctx.beginPath();
      lctx.arc(x, y, radius, 0, Math.PI * 2);
      lctx.fill();
    };
    cut(state.player.x, state.player.y, 150, 0.9);
    for (const fire of state.fires) {
      cut(fire.x, fire.y, CRAFT.fireLightRadius + Math.sin(fire.flicker) * 8, 0.97);
    }
    lctx.globalCompositeOperation = 'source-over';
    ctx.drawImage(light, 0, 0);
    // Stars at night.
    if (daylight < 0.25) {
      ctx.fillStyle = `rgba(255,255,255,${(0.25 - daylight) * 2.4})`;
      for (let i = 0; i < 40; i += 1) {
        const sx = (i * 173) % FIELD.width;
        const sy = (i * 97) % 220;
        ctx.fillRect(sx, sy, 2, 2);
      }
    }
  }

  function drawHud(state, screen) {
    // Top-left: health and hunger.
    ctx.fillStyle = PALETTE.panel;
    ctx.fillRect(12, 10, 320, 62);
    bar(22, 18, 190, 16, state.health / PLAYER.maxHealth, PALETTE.heart, `${Math.ceil(state.health)}`, '♥');
    bar(22, 44, 190, 16, state.hunger / PLAYER.maxHunger, PALETTE.hunger, `${Math.ceil(state.hunger)}`, '🍖');
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `12px ${FONT}`;
    ctx.textAlign = 'left';
    ctx.fillText('E berry · R meat', 220, 26);
    ctx.fillText('F fire · B wall', 220, 52);

    // Top-centre: the day and the time of day.
    const progress = state.time / DAY_LENGTH;
    ctx.fillStyle = PALETTE.panel;
    ctx.fillRect(FIELD.width / 2 - 130, 10, 260, 46);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `bold 17px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText(`Day ${state.day} — ${phaseLabel(state)}`, FIELD.width / 2, 28);
    ctx.strokeStyle = PALETTE.muted;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(FIELD.width / 2 - 110, 46);
    ctx.lineTo(FIELD.width / 2 + 110, 46);
    ctx.stroke();
    ctx.fillStyle = state.phase === 'night' ? '#e8e6c8' : '#ffd23e';
    ctx.beginPath();
    ctx.arc(FIELD.width / 2 - 110 + progress * 220, 46, 7, 0, Math.PI * 2);
    ctx.fill();
    if (state.wolves.length > 0) {
      ctx.fillStyle = '#ff5a4e';
      ctx.font = `bold 14px ${FONT}`;
      ctx.fillText(`⚠ ${state.wolves.length} ${state.wolves.length === 1 ? 'wolf' : 'wolves'} nearby!`, FIELD.width / 2, 72);
    }

    // Top-right: the current objective.
    const hasFire = state.fires.length > 0;
    const objective = state.phase === 'night'
      ? (hasFire ? 'Survive the night — stay near the fire!' : 'Night! Wolves hunt — build a fire (F)!')
      : hasFire
        ? 'Gather wood, stone, berries — dusk is coming'
        : 'Gather 3 wood + 2 stone, then build a campfire (F)';
    ctx.fillStyle = PALETTE.panel;
    ctx.fillRect(FIELD.width - 332, 10, 320, 46);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `13px ${FONT}`;
    ctx.textAlign = 'right';
    ctx.fillText(objective, FIELD.width - 22, 28);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `12px ${FONT}`;
    ctx.fillText(`Gathered ${state.gathered} · Built ${state.built} · Wolves ${state.wolvesSlain}`, FIELD.width - 22, 46);

    // Bottom: the small inventory.
    const inv = state.inventory;
    const slots = [
      ['🪵 Wood', inv.wood],
      ['🪨 Stone', inv.stone],
      ['🫐 Berry', inv.berry],
      ['🍖 Meat', inv.meat],
    ];
    const slotW = 118;
    const totalW = slots.length * slotW + 12;
    const startX = (FIELD.width - totalW) / 2;
    ctx.fillStyle = PALETTE.panel;
    ctx.fillRect(startX - 6, FIELD.height - 52, totalW + 12, 42);
    slots.forEach(([label, count], i) => {
      const x = startX + i * slotW;
      ctx.fillStyle = count > 0 ? 'rgba(255,255,255,0.12)' : 'rgba(255,255,255,0.04)';
      ctx.fillRect(x, FIELD.height - 46, slotW - 6, 30);
      ctx.fillStyle = PALETTE.text;
      ctx.font = `bold 14px ${FONT}`;
      ctx.textAlign = 'left';
      ctx.fillText(`${label} × ${count}`, x + 8, FIELD.height - 27);
    });
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `12px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText('WASD move · Click to chop, mine, pick & fight · P pause · M mute', FIELD.width / 2, FIELD.height - 58);

    // Toast messages.
    ctx.textAlign = 'left';
    ctx.font = `13px ${FONT}`;
    state.messages.forEach((message, i) => {
      const width = ctx.measureText(message.text).width + 16;
      ctx.globalAlpha = Math.min(1, message.ttl);
      ctx.fillStyle = PALETTE.panel;
      ctx.fillRect(12, FIELD.height - 110 - i * 26, width, 22);
      ctx.fillStyle = PALETTE.text;
      ctx.fillText(message.text, 20, FIELD.height - 95 - i * 26);
    });
    ctx.globalAlpha = 1;

    if (screen === SCREEN_PAUSED) {
      ctx.fillStyle = 'rgba(8, 12, 20, 0.6)';
      ctx.fillRect(0, 0, FIELD.width, FIELD.height);
      ctx.fillStyle = PALETTE.text;
      ctx.font = `bold 44px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.fillText('Paused', FIELD.width / 2, FIELD.height / 2 - 8);
      ctx.font = `16px ${FONT}`;
      ctx.fillText('Press P or Space to keep surviving', FIELD.width / 2, FIELD.height / 2 + 26);
    }
  }

  function drawTitle(state, best) {
    ctx.fillStyle = 'rgba(10, 16, 28, 0.55)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffd23e';
    ctx.font = `bold 76px ${FONT}`;
    ctx.fillText('EMBERFALL', FIELD.width / 2, 210);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `26px ${FONT}`;
    ctx.fillText('Survive the long night', FIELD.width / 2, 252);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `17px ${FONT}`;
    ctx.fillText('Chop wood. Mine stone. Pick berries. Raise a campfire and walls', FIELD.width / 2, 300);
    ctx.fillText('before dusk — then hold the clearing against the wolves.', FIELD.width / 2, 326);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `15px ${FONT}`;
    ctx.fillText('WASD / arrows — move      Click — chop, mine, pick, fight', FIELD.width / 2, 384);
    ctx.fillText('E — eat berry      R — eat meat      F — campfire      B — wall', FIELD.width / 2, 410);
    ctx.fillStyle = '#ffd23e';
    ctx.font = `bold 20px ${FONT}`;
    ctx.fillText('Press Space or click to start', FIELD.width / 2, 462);
    if (best > 0) {
      ctx.fillStyle = PALETTE.muted;
      ctx.font = `15px ${FONT}`;
      ctx.fillText(`Best run: survived ${best} ${best === 1 ? 'day' : 'days'}`, FIELD.width / 2, 500);
    }
  }

  function drawOver(state, best) {
    ctx.fillStyle = 'rgba(10, 8, 14, 0.72)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#e5534b';
    ctx.font = `bold 56px ${FONT}`;
    ctx.fillText('The night took you', FIELD.width / 2, 240);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `20px ${FONT}`;
    ctx.fillText(`You survived ${state.day} ${state.day === 1 ? 'day' : 'days'} in the clearing`, FIELD.width / 2, 292);
    ctx.font = `17px ${FONT}`;
    ctx.fillStyle = PALETTE.muted;
    ctx.fillText(`Gathered ${state.gathered} · Built ${state.built} · Wolves driven off ${state.wolvesSlain}`, FIELD.width / 2, 326);
    if (state.day > best) {
      ctx.fillStyle = '#ffd23e';
      ctx.fillText('A new best run!', FIELD.width / 2, 360);
    }
    ctx.fillStyle = PALETTE.text;
    ctx.font = `bold 20px ${FONT}`;
    ctx.fillText('Press Space to try again', FIELD.width / 2, 420);
  }

  function draw(state, screen, best) {
    fit();
    const scale = Math.min(canvas.width / FIELD.width, canvas.height / FIELD.height);
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    const time = state.time + state.day * DAY_LENGTH;
    drawGround(state);
    // Y-sorted draw: bushes, fires, walls, trees, rocks, wolves, player.
    const drawables = [];
    for (const bush of state.bushes) drawables.push({ y: bush.y, fn: () => drawBush(bush) });
    for (const fire of state.fires) drawables.push({ y: fire.y, fn: () => drawFire(fire, time) });
    for (const wall of state.walls) drawables.push({ y: wall.y, fn: () => drawWall(wall) });
    for (const tree of state.trees) drawables.push({ y: tree.y, fn: () => drawTree(tree, time) });
    for (const rock of state.rocks) drawables.push({ y: rock.y, fn: () => drawRock(rock) });
    for (const wolf of state.wolves) drawables.push({ y: wolf.y, fn: () => drawWolf(wolf, time) });
    drawables.push({ y: state.player.y, fn: () => drawPlayer(state, time) });
    drawables.sort((a, b) => a.y - b.y);
    for (const d of drawables) d.fn();
    drawParticles(state);
    drawLighting(state);
    if (screen === SCREEN_TITLE) drawTitle(state, best);
    else if (screen === SCREEN_OVER) drawOver(state, best);
    else drawHud(state, screen);
  }

  return { draw };
}
