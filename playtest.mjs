// Play-test Emberfall in headless Chrome: start from the title, walk to a
// tree and a rock, gather, build a campfire, eat, pause and resume.
import { chromium } from 'playwright';
import { spawn } from 'node:child_process';

const REPO = '/home/hatch/workspace/makefun/best-survival-game-20261130-2200';
const PORT = 8094;
const server = spawn('node', ['serve.ts', '--port', String(PORT)], { cwd: REPO, stdio: 'pipe' });
await new Promise((r) => setTimeout(r, 1200));
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
const errors = [];
page.on('pageerror', (e) => errors.push('PAGEERROR: ' + e.message));
page.on('console', (m) => { if (m.type() === 'error') errors.push('CONSOLE: ' + m.text()); });

await page.goto(`http://localhost:${PORT}/?seed=11`, { waitUntil: 'load' });
await page.waitForTimeout(500);
await page.keyboard.press('Space');
await page.waitForTimeout(500);
const started = await page.evaluate(() => ({ day: window.__game.world.state.day, phase: window.__game.world.state.phase }));
console.log('started:', JSON.stringify(started));

// Walk toward a target with the arrow keys until close.
async function walkTo(getTarget, maxMs = 20000) {
  const start = Date.now();
  while (Date.now() - start < maxMs) {
    const s = await page.evaluate(() => {
      const w = window.__game.world.state;
      return { px: w.player.x, py: w.player.y };
    });
    const t = await page.evaluate(getTarget);
    if (!t) return false;
    const dx = t.x - s.px;
    const dy = t.y - s.py;
    if (Math.hypot(dx, dy) < 60) return true;
    const keys = [];
    if (dx > 12) keys.push('ArrowRight');
    else if (dx < -12) keys.push('ArrowLeft');
    if (dy > 12) keys.push('ArrowDown');
    else if (dy < -12) keys.push('ArrowUp');
    for (const k of keys) await page.keyboard.down(k);
    await page.waitForTimeout(250);
    for (const k of keys) await page.keyboard.up(k);
  }
  return false;
}

const tree = await page.evaluate(() => {
  const w = window.__game.world.state;
  const t = w.trees.find((x) => x.alive);
  return { x: t.x, y: t.y };
});
console.log('walk to tree:', await walkTo(() => {
  const w = window.__game.world.state;
  const t = w.trees.find((x) => x.alive);
  return t ? { x: t.x, y: t.y } : null;
}));
for (let i = 0; i < 3; i += 1) {
  await page.mouse.click(tree.x, tree.y - 8);
  await page.waitForTimeout(500);
}
console.log('after chopping:', await page.evaluate(() => JSON.stringify(window.__game.world.state.inventory)));

const rock = await page.evaluate(() => {
  const w = window.__game.world.state;
  const t = w.rocks.find((x) => x.alive);
  return { x: t.x, y: t.y };
});
console.log('walk to rock:', await walkTo(() => {
  const w = window.__game.world.state;
  const t = w.rocks.find((x) => x.alive);
  return t ? { x: t.x, y: t.y } : null;
}));
for (let i = 0; i < 3; i += 1) {
  await page.mouse.click(rock.x, rock.y - 8);
  await page.waitForTimeout(500);
}
console.log('after mining:', await page.evaluate(() => JSON.stringify(window.__game.world.state.inventory)));

await page.keyboard.press('KeyF');
await page.waitForTimeout(400);
console.log('fires after F:', await page.evaluate(() => window.__game.world.state.fires.length));
await page.keyboard.press('KeyP');
await page.waitForTimeout(200);
await page.keyboard.press('KeyP');
await page.waitForTimeout(200);
console.log('errors:', errors.length === 0 ? 'none' : errors.join(' | '));
await browser.close();
server.kill();
console.log('done');
