import { createServer } from 'node:http';
import { readFile, readdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const files = (await readdir(path.join(root, 'profile/cards'))).filter(n => n.endsWith('.svg') && !/-(light|dark)-[a-f0-9]{10}\.svg$/i.test(n)).sort();
const names = [...new Set(files.map(n => n.replace(/-(light|dark)\.svg$/, '')))];
const cardRows = names.map(name => `<section><h2>${name}</h2><div class="pair"><figure><figcaption>Light</figcaption><img src="/profile/cards/${name}-light.svg"></figure><figure class="dark"><figcaption>Dark</figcaption><img src="/profile/cards/${name}-dark.svg"></figure></div></section>`).join('');
const html = `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Dhyey profile cards preview</title><style>*{box-sizing:border-box}body{margin:0;background:#eee7e2;color:#1e0b0c;font:15px system-ui,sans-serif;overflow-x:auto}header{position:sticky;top:0;background:#fbf3ec;padding:12px 24px;border-bottom:1px solid #ead3cc;z-index:1}h1{font-size:20px;margin:0}main{width:2560px;margin:20px 0;padding:0 12px}section{margin:24px 0}h2{font:14px ui-monospace,monospace;text-transform:uppercase;color:#7a5e5a} .pair{display:grid;grid-template-columns:1280px 1280px;gap:0}figure{margin:0;min-width:0}figcaption{font:12px ui-monospace,monospace;margin:0 0 5px 3px;color:#7a5e5a}img{display:block;width:100%;height:auto}.dark{background:#140a0b;padding:8px;border-radius:18px}.dark figcaption{color:#a98f8b}</style><header><h1>Dhyey · profile card preview · 1280px README canvas · scroll right for dark mode</h1></header><main>${cardRows}</main></html>`;
await writeFile(path.join(root, 'profile/preview.html'), html.replaceAll('src="/profile/cards/', 'src="cards/'));

const server = createServer(async (req, res) => {
  const pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
  if (pathname === '/' || pathname === '/index.html') { res.writeHead(200, {'content-type':'text/html; charset=utf-8'});res.end(html);return; }
  const filename = path.resolve(root, `.${pathname}`);
  if (!filename.startsWith(root + path.sep)) {res.writeHead(403);res.end('Forbidden');return;}
  try { const body=await readFile(filename);res.writeHead(200,{'content-type':filename.endsWith('.svg')?'image/svg+xml':'application/octet-stream'});res.end(body); }
  catch {res.writeHead(404);res.end('Not found');}
});
if (process.env.PREVIEW_STATIC_ONLY !== '1') server.listen(Number(process.env.PORT)||4173, '127.0.0.1', () => console.log('Profile preview at http://127.0.0.1:4173'));
