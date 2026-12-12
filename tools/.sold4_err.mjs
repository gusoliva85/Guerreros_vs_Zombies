import { chromium } from 'playwright';
const b = await chromium.launch({ args: ['--use-angle=gl', '--enable-gpu', '--ignore-gpu-blocklist'] });
const p = await b.newPage();
const out = [];
p.on('pageerror', (e) => out.push('PAGEERR ' + e.message));
p.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') out.push(m.text()); });
for (const q of process.argv.slice(2)) {
  out.length = 0;
  await p.goto('http://localhost:5310/viewer.html?' + q);
  await p.waitForFunction(() => window.__ready === true, null, { timeout: 20000 }).catch(() => out.push('TIMEOUT'));
  console.log(q, '=>', out.join(' | ') || 'ok');
}
await b.close();
