// Take Emberfall's 4 screenshots with Playwright: serve game/ from the repo,
// open each ?shot= scene at 1280x720, wait for window.__shotReady, save JPEG.
import { chromium } from 'playwright';
import { spawn } from 'node:child_process';

const REPO = '/home/hatch/workspace/makefun/best-survival-game-20261130-2200';
const PORT = 8093;
const SHOTS = [
  { name: '1-day.jpg', query: '?shot=day&seed=7' },
  { name: '2-build.jpg', query: '?shot=build&seed=7' },
  { name: '3-night.jpg', query: '?shot=night&seed=7' },
  { name: '4-dawn.jpg', query: '?shot=dawn&seed=7' },
];

const server = spawn('node', ['serve.ts', '--port', String(PORT)], { cwd: REPO, stdio: 'pipe' });
await new Promise((r) => setTimeout(r, 1200));

const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
page.on('pageerror', (e) => console.log('PAGEERROR:', e.message));
page.on('console', (m) => { if (m.type() === 'error') console.log('CONSOLE ERROR:', m.text()); });

for (const shot of SHOTS) {
  await page.goto(`http://localhost:${PORT}/${shot.query}`, { waitUntil: 'load' });
  try {
    await page.waitForFunction(() => window.__shotReady === true, null, { timeout: 30000 });
  } catch {
    console.log(shot.name, 'TIMEOUT waiting for __shotReady');
  }
  await page.waitForTimeout(300);
  await page.screenshot({ path: `${REPO}/screenshots/${shot.name}`, type: 'jpeg', quality: 85 });
  const state = await page.evaluate(() => {
    const s = window.__game.world.state;
    return {
      day: s.day, phase: s.phase, health: Math.round(s.health), hunger: Math.round(s.hunger),
      inv: s.inventory, fires: s.fires.length, walls: s.walls.length, wolves: s.wolves.length,
      gathered: s.gathered, built: s.built, slain: s.wolvesSlain, over: s.over,
    };
  });
  console.log(shot.name, JSON.stringify(state));
}
await browser.close();
server.kill();
console.log('done');
