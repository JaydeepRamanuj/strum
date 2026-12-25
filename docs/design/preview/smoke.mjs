// Opens every page of the real app with sample data; reports errors and sideways scrolling, saves shots.
// Usage: node smoke.mjs [outDir] [mp3File]
import { createRequire } from 'node:module';import { readFileSync } from 'node:fs';
const { chromium } = createRequire(import.meta.url)('playwright');
const out = process.argv[2] ?? '.', mp3 = process.argv[3] && readFileSync(process.argv[3]);
const routes = ['/','/search?q=pa','/discover','/discover?tab=playlists','/discover?tab=artists','/discover?tab=podcasts','/podcasts','/podcast/ai','/podcast/cook','/podcasts/upload','/podcasts/upload?to=ai','/library?view=podcasts','/trending','/trending?tab=recent','/rooms','/rooms/u2','/rooms/u0','/library','/library?view=playlists','/library?view=downloads','/upload','/settings','/now-playing','/playlist/p1','/playlist/p6','/discover/playlist/q1','/folder/f1','/nowhere','/?empty','/podcasts?empty','/login?auth=signedOut','/?auth=notAllowed'];
const b = await chromium.launch(), bad = [];
for (const [mode, width, height] of [['d',1440,900],['m',375,812],['s',320,640]]) {
  const queue = routes.map((r,i)=>[r,i]);
  await Promise.all(Array.from({length:4}, async () => {
    for (let job; (job = queue.shift()); ) {
      const [r,i] = job, p = await b.newPage({ viewport:{width,height} });
      p.on('pageerror', e => bad.push(`${mode} ${r}: ${e.message}`));
      p.on('console', m => m.type()==='error' && !/Failed to load resource/.test(m.text()) && bad.push(`${mode} ${r}: ${m.text().slice(0,200)}`));
      await p.route('https://res.cloudinary.com/**', x => mp3 && /video/.test(x.request().url()) ? x.fulfill({ body: mp3, contentType:'audio/mpeg', headers:{'access-control-allow-origin':'*'} }) : x.abort());
      await p.goto('http://localhost:5199' + r); await p.waitForTimeout(900);
      const o = await p.evaluate(() => Math.max(...['main','html'].map(s => { const e = document.querySelector(s); return e ? e.scrollWidth - e.clientWidth : 0; })));
      if (o > 1) bad.push(`${mode} ${r}: scrolls sideways by ${o}px`);
      await p.screenshot({ path: `${out}/live-${mode}${i}.png` }); await p.close();
    }
  }));
}
console.log(bad.length ? [...new Set(bad)] : 'no problems'); await b.close();
