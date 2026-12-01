import assert from 'node:assert/strict';
import { chromium } from 'playwright';

const url = new URL('../../studio.html?all=1&test=1', import.meta.url);
const browser = await chromium.launch({ channel: 'chrome' });
try {
  const page = await browser.newPage({
    viewport: { width: 360, height: 640 }, isMobile: true, hasTouch: true
  });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto(url.href);
  await page.locator('#collection').tap();
  await page.locator('#material-cards button').nth(2).tap();
  await page.locator('#book-giant').tap();
  await page.locator('#book-confirm').tap();
  await page.locator('[data-hero="crusher"]').last().tap();
  await page.locator('#hero-confirm').tap();
  const readBoss = () => page.evaluate(() => ({
    mode: StudioTest.G.free,
    parts: StudioTest.G.boss.layers.map(layer => layer.length),
    mat: [...new Set(StudioTest.world.bodies.filter(b => b.bossPart).map(b => b.material))],
    damage: StudioTest.G.boss.totalHp - StudioTest.world.bodies.filter(b => b.bossPart).reduce((hp, b) => hp + b.hp, 0)
  }));
  assert.deepEqual(await readBoss(), { mode: 'giant', parts: [12, 8, 1], mat: ['soap'], damage: 0 });
  const point = await page.evaluate(() => {
    const body = StudioTest.targets().find(b => b.bossPart);
    const box = document.querySelector('#scene').getBoundingClientRect();
    return { x: box.x + box.width * body.x / 720, y: box.y + box.height * body.y / 1280 };
  });
  await page.touchscreen.tap(point.x, point.y);
  await page.evaluate(() => { for (let i = 0; i < 18; i++) StudioTest.step(1 / 60); });
  assert((await readBoss()).damage > 0);
  await page.locator('#free-refill').tap();
  assert.equal((await readBoss()).damage, 0);
  await page.locator('#free-hero').tap();
  assert.equal((await readBoss()).mode, 'giant');

  const outcomes = await page.evaluate(() => {
    const { G, input, step, start, targets } = StudioTest;
    const tick = () => step(1 / 60);
    const heroes = ['crusher', 'spinner', 'roller', 'caster', 'slasher', 'roller', 'spinner', 'slasher'];
    return StudioContent.stages.map((stage, index) => {
      const hero = heroes[index];
      const film = index === 0;
      start(hero, stage, 'giant', null, { film });
      const boss = G.boss;
      const materials = [...new Set(targets().map(body => body.material))];
      let nextAction = 0, rollerTarget, circleStart;
      for (let frame = 0; frame < 3600 && !G.bossDown; frame++) {
        const target = targets().find(body => body.bossPart);
        if (target && hero === 'roller') {
          if (rollerTarget !== target) {
            input.up();
            input.down(target);
            rollerTarget = target;
          }
          input.move({ x: target.x, y: target.y });
        } else if (target && hero === 'spinner') {
          const radius = [175, 130, 80][boss.phase];
          if (circleStart == null) {
            circleStart = G.rt;
            input.down({ x: boss.cx + radius, y: boss.core.y });
          }
          const angle = (G.rt - circleStart) * 12;
          input.move({ x: boss.cx + Math.cos(angle) * radius, y: boss.core.y + Math.sin(angle) * radius });
        } else if (target && G.rt >= nextAction) {
          if (hero === 'slasher') {
            const end = { x: target.x + 90, y: target.y };
            input.down({ x: target.x - 110, y: target.y });
            input.move(end);
            input.up(end);
          } else {
            const point = { x: target.x, y: target.y };
            input.down(point);
            tick();
            input.up(point);
          }
          nextAction = G.rt + 0.3;
        }
        tick();
      }
      const cleared = G.bossDown && boss.layerDone.slice(0, 2).every(Boolean) && boss.coreCracks.some(Boolean);
      const seconds = G.stats.bossSecs;
      input.cancel();
      for (let i = 0; i < 210; i++) tick();
      return { hero, material: stage.mat, materials, cleared, seconds, stillPlaying: G.state === 'play', refilled: G.boss !== boss };
    });
  });
  for (const [index, outcome] of outcomes.entries()) {
    assert.deepEqual(outcome.materials, [outcome.material]);
    assert(outcome.cleared && outcome.stillPlaying, JSON.stringify(outcome));
    assert.equal(outcome.refilled, index === 0, JSON.stringify(outcome));
  }
  assert.deepEqual(errors, []);
  console.table(outcomes.map(({ hero, material, seconds }) => ({ hero, material, seconds })));
} finally {
  await browser.close();
}
