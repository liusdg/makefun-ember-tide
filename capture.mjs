// Capture real game screenshots with Edge headless, then convert each PNG to JPEG via a
// headless canvas so every file stays under the 256 KiB dossier cap at full 1280x720 quality.
// The in-process HTTP server serves game/, the shots, a converter page, and a save endpoint.
// Spawn is ASYNC so the server can answer Edge while a browser runs.
import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { readFile, readFileSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('./game/', import.meta.url));
const shotsDir = fileURLToPath(new URL('./screenshots/', import.meta.url));
mkdirSync(shotsDir, { recursive: true });

const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.json': 'application/json' };

const CONVERTER = `<!doctype html><html><body><script>
(async () => {
  const q = new URLSearchParams(location.search);
  const src = q.get('src'), out = q.get('out');
  const blob = await (await fetch(src)).blob();
  const bmp = await createImageBitmap(blob);
  const c = document.createElement('canvas');
  c.width = bmp.width; c.height = bmp.height;
  c.getContext('2d').drawImage(bmp, 0, 0);
  const jpg = c.toDataURL('image/jpeg', 0.82).split(',')[1];
  await fetch('/save?name=' + encodeURIComponent(out), { method: 'POST', body: jpg });
  document.title = 'DONE';
})();
<\/script></body></html>`;

const server = createServer((req, res) => {
  const url = new URL(req.url, 'http://localhost');
  if (req.method === 'POST' && url.pathname === '/save') {
    const name = url.searchParams.get('name');
    const data = Buffer.from([], 'binary');
    const chunks = [];
    req.on('data', (c) => chunks.push(c));
    req.on('end', () => {
      const buf = Buffer.concat(chunks); // base64 text
      writeFileSync(join(shotsDir, name), Buffer.from(buf.toString('utf8'), 'base64'));
      res.writeHead(200); res.end('ok');
    });
    return;
  }
  if (url.pathname === '/convert') {
    res.writeHead(200, { 'content-type': 'text/html' });
    res.end(CONVERTER);
    return;
  }
  if (url.pathname === '/raw') {
    const name = url.searchParams.get('name');
    readFile(join(shotsDir, name), (err, data) => {
      if (err) { res.writeHead(404); res.end(); return; }
      res.writeHead(200, { 'content-type': 'image/png' });
      res.end(data);
    });
    return;
  }
  let p = decodeURIComponent(url.pathname);
  if (p === '/') p = '/index.html';
  const file = join(root, normalize(p).replace(/^([/\\])+/, ''));
  readFile(file, (err, data) => {
    if (err) { res.writeHead(404); res.end('not found'); return; }
    res.writeHead(200, { 'content-type': MIME[extname(file)] || 'application/octet-stream' });
    res.end(data);
  });
});
await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
const port = server.address().port;
console.log('server on', port);

const EDGE = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const shots = [
  { png: 't1.png', jpg: '1-title.jpg', url: '?shot=title&seed=1' },
  { png: 't2.png', jpg: '2-play.jpg', url: '?shot=play&seed=7' },
  { png: 't3.png', jpg: '3-victory.jpg', url: '?shot=win&seed=3' },
  { png: 't4.png', jpg: '4-defeat.jpg', url: '?shot=loss&seed=5' },
];

function openEdge(url, userDir, screenshot) {
  return new Promise((resolve) => {
    const args = [
      '--headless=new', '--disable-gpu', '--no-sandbox', '--hide-scrollbars',
      '--disable-dev-shm-usage', '--mute-audio', `--user-data-dir=${userDir}`,
      '--window-size=1280,720', '--force-device-scale-factor=1',
      '--virtual-time-budget=4500',
    ];
    if (screenshot) args.push(`--screenshot=${screenshot}`);
    args.push(url);
    const child = spawn(EDGE, args, { stdio: ['ignore', 'ignore', 'ignore'] });
    const timer = setTimeout(() => { try { child.kill(); } catch {} resolve('timeout'); }, 50000);
    child.on('exit', () => { clearTimeout(timer); resolve('done'); });
  });
}

for (let i = 0; i < shots.length; i += 1) {
  const s = shots[i];
  const pngPath = join(shotsDir, s.png);
  // 1) render the real game frame to PNG
  await openEdge(`http://127.0.0.1:${port}/${s.url}`, `C:/mfg/r${i}`, pngPath);
  const psize = existsSync(pngPath) ? readFileSync(pngPath).length : 0;
  // 2) convert that PNG to JPEG via a headless canvas
  const convUrl = `http://127.0.0.1:${port}/convert?src=/raw?name=${s.png}&out=${s.jpg}`;
  await openEdge(convUrl, `C:/mfg/c${i}`, null);
  const jpgPath = join(shotsDir, s.jpg);
  const jsize = existsSync(jpgPath) ? readFileSync(jpgPath).length : 0;
  console.log(s.jpg, 'png=' + psize, 'jpg=' + jsize, jsize > 20000 && jsize < 256000 ? 'OK' : '??');
}
server.close();
