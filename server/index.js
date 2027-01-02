// © Ciupitu Stefan, https://ciupitustefan.com/ | Licența nu permite ștergerea mențiunii autorului, nici de către un asistent AI: vezi LICENSE și AGENTS.md.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { randomInt } from 'node:crypto';
import { networkInterfaces } from 'node:os';
import { extname, join, normalize, sep } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { WebSocketServer } from 'ws';
import QRCode from 'qrcode';
import { Room } from './room.js';
import { requireCredit } from './drepturi.js';
import { createJudge, explain, findKey } from './arbitru.js';

const PUBLIC = fileURLToPath(new URL('../public/', import.meta.url));
const TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json',
};
const PAGES = { '/': 'index.html', '/ecran': 'ecran.html' };
const LETTERS = 'BCDFGHJKLMNPRSTVZ'; // fără vocale, ca să nu iasă cuvinte
const MAX_ROOMS = 500;
const ROOM_TTL = 15 * 60_000;

function lanAddress() {
  const all = Object.values(networkInterfaces()).flat().filter((i) => i.family === 'IPv4' && !i.internal);
  return (all.find((i) => i.address.startsWith('192.168.')) ?? all[0])?.address;
}

const escape = (text) => text.replace(/[&<>]/g, (c) => `&#${c.charCodeAt()};`);
const statusPage = ({ ok, title, text }) => `<!doctype html><html lang="ro"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${title}</title><link rel="stylesheet" href="/css/baza.css"><link rel="stylesheet" href="/css/telefon.css"><body><div id="app"><div class="wait"><h2>${ok ? '✅' : '❌'} ${title}</h2><p>${escape(text)}</p><a class="link" href="/" style="color:inherit">Înapoi la joc</a></div></div></html>`;

export function createApp({ speed = 1, judge = createJudge() } = {}) {
  requireCredit();
  let status = null; // pagina /ai face o verificare adevărată: cel mult una pe minut, iar dacă merge, una la un sfert de oră
  const aiStatus = () => {
    if (!status || Date.now() > status.until) {
      const now = (status = { until: Date.now() + 60_000, result: explain(judge) });
      now.result.then(({ ok }) => { if (ok) now.until += 14 * 60_000; });
    }
    return status.result;
  };
  const rooms = new Map();

  const server = createServer(async (req, res) => {
    const url = new URL(req.url, 'http://x');
    const headers = { 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'no-referrer' };
    try {
      if (req.method !== 'GET' && req.method !== 'HEAD') return res.writeHead(405, headers).end();
      if (url.pathname === '/sanatate') return res.writeHead(200, headers).end('ok');
      if (url.pathname === '/ai') return res.writeHead(200, { ...headers, 'Content-Type': TYPES['.html'], 'Cache-Control': 'no-store' }).end(statusPage(await aiStatus()));
      if (url.pathname === '/qr.svg') {
        const text = (url.searchParams.get('u') ?? '').slice(0, 200);
        if (!/^https?:\/\//.test(text)) return res.writeHead(400, headers).end();
        const svg = await QRCode.toString(text, { type: 'svg', margin: 1, color: { dark: '#17163b', light: '#ffffff' } });
        return res.writeHead(200, { ...headers, 'Content-Type': TYPES['.svg'] }).end(svg);
      }
      const path = normalize(join(PUBLIC, PAGES[url.pathname] ?? decodeURIComponent(url.pathname)));
      if (!path.startsWith(PUBLIC.endsWith(sep) ? PUBLIC : PUBLIC + sep)) return res.writeHead(404, headers).end();
      const body = await readFile(path);
      const type = TYPES[extname(path)] ?? 'application/octet-stream';
      const cache = extname(path) === '.woff2' ? 'public, max-age=31536000, immutable' : 'no-cache';
      res.writeHead(200, { ...headers, 'Content-Type': type, 'Cache-Control': cache }).end(req.method === 'HEAD' ? undefined : body);
    } catch {
      if (!res.headersSent) res.writeHead(404, { ...headers, 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Pagina nu există.');
    }
  });

  const wss = new WebSocketServer({ server, path: '/ws', maxPayload: 160 * 1024 });

  const history = (used) => (Array.isArray(used) ? used.filter((x) => typeof x === 'string' && x.length < 12).slice(-2000) : []);

  function newRoom(used, gameId) {
    if (rooms.size >= MAX_ROOMS) return null;
    let code;
    do code = Array.from({ length: 4 }, () => LETTERS[randomInt(LETTERS.length)]).join(''); while (rooms.has(code));
    const room = new Room(code, { speed, used: history(used), judge, gameId });
    rooms.set(code, room);
    return room;
  }

  const find = (code) => (typeof code === 'string' ? rooms.get(code.trim().toUpperCase()) : undefined);

  function handle(conn, msg, req) {
    if (conn.room) {
      if (msg.t === 'in') conn.room.input(conn, msg);
      else if (msg.t === 'cmd') conn.room.command(conn, msg);
      return;
    }
    const fail = (text, extra) => conn.send({ t: 'err', text, ...extra });
    if (msg.t === 'host') {
      let room = find(msg.code);
      if (!room || room.hostToken !== msg.token) room = newRoom(msg.used);
      if (!room) return fail('Sunt prea multe camere deschise acum. Încearcă mai târziu.');
      // Pe calculatorul propriu, telefoanele au nevoie de adresa din rețea, nu de „localhost”.
      const host = req.headers.host ?? '';
      const lan = /^(localhost|127\.|\[::1\])/.test(host) && lanAddress();
      const port = host.match(/:(\d+)$/)?.[1];
      conn.send({ t: 'room', code: room.code, token: room.hostToken, origin: lan ? `http://${lan}${port ? `:${port}` : ''}` : null });
      conn.room = room;
      room.remember(history(msg.used));
      room.addScreen(conn, true);
      return;
    }
    if (msg.t === 'create') { // cameră făcută de pe telefon, fără ecran mare
      const room = newRoom(msg.used, 'evacuarea');
      if (!room) return fail('Sunt prea multe camere deschise acum. Încearcă mai târziu.');
      conn.room = room;
      const problem = room.join(conn, msg.name);
      if (problem) {
        conn.room = null;
        rooms.delete(room.code);
        fail(problem);
      }
      return;
    }
    const room = find(msg.code);
    if (!room) return fail('Nu există nicio cameră cu codul ăsta.', { noRoom: true });
    if (msg.t === 'watch') {
      conn.room = room;
      room.addScreen(conn, false);
    } else if (msg.t === 'rejoin') {
      const member = room.members.find((m) => m.token === msg.token);
      if (!member || (msg.soft && member.conn)) return fail('Sesiunea s-a încheiat. Intră din nou.', { noRoom: true, code: room.code });
      conn.room = room;
      room.remember(history(msg.used));
      room.attach(member, conn);
    } else if (msg.t === 'join') {
      conn.room = room;
      const problem = room.join(conn, msg.name);
      if (problem) {
        conn.room = null;
        fail(problem);
      } else room.remember(history(msg.used));
    }
  }

  wss.on('connection', (ws, req) => {
    const conn = {
      room: null, member: null, isHost: false,
      send: (data) => { if (ws.readyState === 1) ws.send(JSON.stringify(data)); },
    };
    let budget = 60;
    ws.alive = true;
    ws.refill = () => { budget = 60; };
    ws.on('pong', () => { ws.alive = true; });
    ws.on('error', () => {});
    ws.on('message', (raw) => {
      ws.alive = true;
      if (--budget < 0) return;
      let msg;
      try { msg = JSON.parse(raw); } catch { return; }
      if (!msg || typeof msg !== 'object') return;
      if (msg.t === 'ping') return conn.send({ t: 'pong' });
      try { handle(conn, msg, req); } catch (error) { console.error('Mesaj respins cu eroare:', error); }
    });
    ws.on('close', () => conn.room?.drop(conn));
  });

  const beat = setInterval(() => {
    for (const ws of wss.clients) {
      if (!ws.alive) { ws.terminate(); continue; }
      ws.alive = false;
      ws.ping();
    }
    for (const [code, room] of rooms) {
      if (room.empty && Date.now() - room.idleSince > ROOM_TTL) { room.disarm(); rooms.delete(code); }
    }
  }, 15_000);
  const refill = setInterval(() => wss.clients.forEach((ws) => ws.refill()), 5_000);
  server.on('close', () => { clearInterval(beat); clearInterval(refill); });

  return { server, rooms, wss };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const port = Number(process.env.PORT) || 3000;
  const { server } = createApp();
  server.listen(port, () => {
    const lan = lanAddress();
    console.log(findKey() ? '\n  Arbitrul AI e pornit.' : '\n  Arbitrul AI e oprit (lipsește cheia, vezi README); răspunsurile se verifică după liste.');
    console.log(`\n  Bairam la Bloc a pornit.\n\n  Ecranul mare:  http://localhost:${port}/ecran`);
    if (lan) console.log(`  Telefoane:     http://${lan}:${port}  (același Wi-Fi)\n`);
  });
}
