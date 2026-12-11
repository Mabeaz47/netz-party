const http = require("http");
const fs = require("fs");
const path = require("path");
const os = require("os");
const crypto = require("crypto");
const { WebSocketServer } = require("ws");
const { MODES, PHOTOS } = require("./content");
const modeById = (id) => MODES.find((m) => m.id === id);

// Meme-Vorlagen: Die Liste kommt von Imgflip, die Bilder werden nur verlinkt, nicht gespeichert.
const MEME_SHARE = 0.7; // Anteil Memes in der Foto-Runde
let memePool = [];
async function loadMemes() {
  try {
    const r = await fetch("https://api.imgflip.com/get_memes", { signal: AbortSignal.timeout(10000) });
    const j = await r.json();
    const list = (j.data?.memes || [])
      .map((m) => m.url)
      .filter((u) => /^https:\/\/i\.imgflip\.com\/[\w]+\.(jpg|png)$/.test(u));
    if (list.length > 10) {
      memePool = list;
      console.log(`Meme-Vorlagen geladen: ${list.length}`);
      return;
    }
  } catch (e) {
    console.log("Meme-Vorlagen konnten nicht geladen werden:", e.message);
  }
  setTimeout(loadMemes, 5 * 60 * 1000);
}
loadMemes();
setInterval(loadMemes, 12 * 60 * 60 * 1000);

// Zieht ein Foto: meist eine Meme-Vorlage, sonst eines der lokalen Fotos.
function pickPhoto(usedLocal, usedMemes) {
  if (memePool.length && Math.random() < MEME_SHARE) return pick(memePool, usedMemes);
  return pick(PHOTOS, usedLocal);
}

const PORT = process.env.PORT || 3000;
const PUBLIC = path.join(__dirname, "public");

const WRITE_SECONDS = 90;
const PHOTO_PICK_SECONDS = 30;
const TWIST_SECONDS = 100;
const VOTE_SECONDS = 30;
const RESULT_SECONDS = 6;
const MIN_PLAYERS = 3;
const MAX_PLAYERS = 10;
const MAX_TEXT = 220;

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".ico": "image/x-icon",
};

const server = http.createServer((req, res) => {
  let urlPath = decodeURIComponent(req.url.split("?")[0]);
  if (urlPath === "/") urlPath = "/index.html";
  const file = path.normalize(path.join(PUBLIC, urlPath));
  if (!file.startsWith(PUBLIC)) {
    res.writeHead(403).end();
    return;
  }
  fs.readFile(file, (err, data) => {
    if (err) {
      res.writeHead(404).end("Nicht gefunden");
      return;
    }
    res.writeHead(200, {
      "Content-Type": MIME[path.extname(file)] || "application/octet-stream",
      "Cache-Control": "no-cache",
    });
    res.end(data);
  });
});

const wss = new WebSocketServer({ server });

/** @type {Map<string, any>} */
const rooms = new Map();

const shuffle = (arr) => {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = crypto.randomInt(i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

function makeCode() {
  const letters = "ABCDEFGHJKLMNPQRSTUVWXYZ";
  for (;;) {
    let c = "";
    for (let i = 0; i < 4; i++) c += letters[crypto.randomInt(letters.length)];
    if (!rooms.has(c)) return c;
  }
}

function cleanName(n) {
  return String(n || "").replace(/\s+/g, " ").trim().slice(0, 14);
}
function cleanText(t, max = MAX_TEXT) {
  return String(t || "").replace(/\s+/g, " ").trim().slice(0, max);
}

function newRoom() {
  return {
    code: makeCode(),
    players: [], // {id, token, name, ws, score, connected}
    spectators: new Set(), // Fernseher-Ansichten (nur lesen)
    hostId: null,
    phase: "lobby", // lobby | write | twist | vote | voteResult | scores | final
    totalRounds: 3,
    round: 0,
    deadline: 0,
    timer: null,
    used: {}, // pro Modus: schon benutzte Aufgaben
    roundModes: [],
    order: [], // Spielerreihenfolge der Runde
    items: [], // pro Spieler ein Eintrag
    voteIndex: 0,
    lastEmpty: Date.now(),
  };
}

function twoPhotos(usedLocal, usedMemes) {
  const a = pickPhoto(usedLocal, usedMemes);
  let b = pickPhoto(usedLocal, usedMemes);
  for (let i = 0; i < 5 && b === a; i++) b = pickPhoto(usedLocal, usedMemes);
  return [a, b];
}

function pick(list, used) {
  if (!list.length) return null;
  let pool = list.map((_, i) => i).filter((i) => !used.has(i));
  if (pool.length === 0) {
    used.clear();
    pool = list.map((_, i) => i);
  }
  const i = pool[crypto.randomInt(pool.length)];
  used.add(i);
  return list[i];
}

function setTimer(room, seconds, fn) {
  clearTimeout(room.timer);
  if (seconds > 0) {
    room.deadline = Date.now() + seconds * 1000;
    room.timer = setTimeout(fn, seconds * 1000);
  } else {
    room.deadline = 0;
    room.timer = null;
  }
}

function byId(room, id) {
  return room.players.find((p) => p.id === id);
}

// ---------- Spielablauf ----------

function startGame(room) {
  room.players.forEach((p) => (p.score = 0));
  room.round = 0;
  room.used = {};
  const normal = shuffle(MODES.filter((m) => !m.photo)).map((m) => m.id);
  room.roundModes = [...normal.slice(0, room.totalRounds - 1), "photo"];
  startRound(room);
}

function startRound(room) {
  room.round += 1;
  room.order = shuffle(room.players.map((p) => p.id));
  const n = room.order.length;
  // Jeder Text geht an den Nachbarn in der Reihenfolge, der Versatz variiert je Runde.
  const shift = 1 + ((room.round - 1) % Math.max(1, n - 1));
  const mode = modeById(room.roundModes[room.round - 1]);
  const usedSet = (room.used[mode.id] = room.used[mode.id] || new Set());
  const usedPhotos = (room.used.photos = room.used.photos || new Set());
  const usedMemes = (room.used.memes = room.used.memes || new Set());
  room.items = room.order.map((authorId, i) => ({
    authorId,
    twisterId: room.order[(i + shift) % n],
    mode: mode.id,
    writePrompt: mode.photo ? null : pick(mode.prompts, usedSet),
    choices: mode.photo ? twoPhotos(usedPhotos, usedMemes) : null,
    original: null,
    twisted: null,
    votes: {}, // voterId -> 1..3
  }));
  room.phase = "write";
  setTimer(room, mode.photo ? PHOTO_PICK_SECONDS : WRITE_SECONDS, () => endWrite(room));
  broadcast(room);
}

function endWrite(room) {
  room.items.forEach((it) => {
    if (it.original === null)
      it.original = it.choices ? it.choices[crypto.randomInt(2)] : "(… hat nichts geschrieben …)";
  });
  room.phase = "twist";
  setTimer(room, TWIST_SECONDS, () => endTwist(room));
  broadcast(room);
}

function endTwist(room) {
  // Wer nicht umgeschrieben hat, lässt den Originaltext stehen.
  room.items.forEach((it) => {
    if (it.twisted === null) it.twisted = "(… ist nichts eingefallen …)";
  });
  room.voteIndex = 0;
  beginVote(room);
}

function beginVote(room) {
  room.phase = "vote";
  setTimer(room, VOTE_SECONDS, () => endVote(room));
  broadcast(room);
}

function eligibleVoters(room, it) {
  return room.players.filter((p) => p.id !== it.authorId && p.id !== it.twisterId);
}

function endVote(room) {
  const it = room.items[room.voteIndex];
  const sum = Object.values(it.votes).reduce((a, b) => a + b, 0);
  const mult = modeById(it.mode).mult || 1;
  it.points = { twister: sum * 100 * mult, author: sum * 50 * mult, sum, mult };
  const tw = byId(room, it.twisterId);
  const au = byId(room, it.authorId);
  if (tw) tw.score += it.points.twister;
  if (au) au.score += it.points.author;
  room.phase = "voteResult";
  setTimer(room, RESULT_SECONDS, () => nextVote(room));
  broadcast(room);
}

function nextVote(room) {
  room.voteIndex += 1;
  if (room.voteIndex >= room.items.length) {
    room.phase = room.round >= room.totalRounds ? "final" : "scores";
    setTimer(room, 0);
    broadcast(room);
  } else {
    beginVote(room);
  }
}

function everyoneDone(room) {
  const active = room.players.filter((p) => p.connected);
  if (room.phase === "write") {
    return room.items.every((it) => it.original !== null || !byId(room, it.authorId)?.connected);
  }
  if (room.phase === "twist") {
    return room.items.every((it) => it.twisted !== null || !byId(room, it.twisterId)?.connected);
  }
  if (room.phase === "vote") {
    const it = room.items[room.voteIndex];
    return eligibleVoters(room, it)
      .filter((p) => p.connected)
      .every((p) => it.votes[p.id] !== undefined);
  }
  return active.length === 0;
}

function maybeAdvance(room) {
  if (!everyoneDone(room)) return;
  if (room.phase === "write") endWrite(room);
  else if (room.phase === "twist") endTwist(room);
  else if (room.phase === "vote") endVote(room);
}

// ---------- Sicht pro Spieler ----------

function viewFor(room, me) {
  const base = {
    code: room.code,
    phase: room.phase,
    round: room.round,
    totalRounds: room.totalRounds,
    remainingMs: room.deadline ? Math.max(0, room.deadline - Date.now()) : 0,
    minPlayers: MIN_PLAYERS,
    maxText: MAX_TEXT,
    you: { id: me.id, name: me.name, host: me.id === room.hostId },
    players: room.players
      .map((p) => ({
        id: p.id,
        name: p.name,
        score: p.score,
        connected: p.connected,
        host: p.id === room.hostId,
        done: isDone(room, p),
      }))
      .sort((a, b) => (room.phase === "lobby" ? 0 : b.score - a.score)),
  };

  if (room.items.length && ["write", "twist", "vote", "voteResult"].includes(room.phase)) {
    base.mode = publicMode(modeById(room.items[0].mode));
  }
  if (room.phase === "write" && !me.tv) {
    const it = room.items.find((x) => x.authorId === me.id);
    base.task = { prompt: it.writePrompt, choices: it.choices, submitted: it.original !== null, text: it.original };
  } else if (room.phase === "twist" && !me.tv) {
    const it = room.items.find((x) => x.twisterId === me.id);
    base.task = {
      original: it.original,
      submitted: it.twisted !== null,
      text: it.twisted,
    };
  } else if (room.phase === "vote" || room.phase === "voteResult") {
    const it = room.items[room.voteIndex];
    const author = byId(room, it.authorId);
    const twister = byId(room, it.twisterId);
    const voters = eligibleVoters(room, it);
    base.vote = {
      index: room.voteIndex + 1,
      total: room.items.length,
      original: it.original,
      twisted: it.twisted,
      involved: me.id === it.authorId || me.id === it.twisterId,
      authorName: author ? author.name : "?",
      myVote: it.votes[me.id] || 0,
      votedCount: Object.keys(it.votes).length,
      voterCount: voters.length,
    };
    if (room.phase === "voteResult") {
      base.vote.authorName = author ? author.name : "?";
      base.vote.twisterName = twister ? twister.name : "?";
      base.vote.points = it.points;
    }
  }
  return base;
}

function publicMode(m) {
  return {
    id: m.id, name: m.name, emoji: m.emoji, photo: !!m.photo, mult: m.mult || 1,
    victimHint: m.victimHint, twistHint: m.twistHint, twistLabel: m.twistLabel,
    commentLabel: m.commentLabel, twistAfter: !!m.twistAfter,
    twistPlaceholder: m.twistPlaceholder, twistMax: m.twistMax,
  };
}

function isDone(room, p) {
  if (room.phase === "write") return room.items.find((x) => x.authorId === p.id)?.original !== null;
  if (room.phase === "twist") return room.items.find((x) => x.twisterId === p.id)?.twisted !== null;
  if (room.phase === "vote") {
    const it = room.items[room.voteIndex];
    if (p.id === it.authorId || p.id === it.twisterId) return true;
    return it.votes[p.id] !== undefined;
  }
  return false;
}

function send(ws, msg) {
  if (ws && ws.readyState === 1) ws.send(JSON.stringify(msg));
}

const TV_USER = { id: "tv", name: "TV", tv: true };

function broadcast(room) {
  for (const p of room.players) {
    if (p.connected) send(p.ws, { type: "state", state: viewFor(room, p) });
  }
  for (const ws of room.spectators) {
    send(ws, { type: "state", state: viewFor(room, TV_USER) });
  }
}

// ---------- Verbindungen ----------

wss.on("connection", (ws) => {
  let room = null;
  let player = null;
  let tvRoom = null;
  ws.isAlive = true;
  ws.on("pong", () => (ws.isAlive = true));

  const fail = (message) => send(ws, { type: "error", message });

  const attach = (r, p) => {
    room = r;
    player = p;
    p.ws = ws;
    p.connected = true;
    send(ws, { type: "joined", code: r.code, token: p.token });
    broadcast(r);
  };

  ws.on("message", (raw) => {
    let msg;
    try {
      msg = JSON.parse(raw);
    } catch {
      return;
    }

    if (msg.type === "create" || msg.type === "join") {
      const name = cleanName(msg.name);
      if (!name) return fail("Bitte gib einen Namen ein.");
      let r;
      if (msg.type === "create") {
        r = newRoom();
        rooms.set(r.code, r);
      } else {
        r = rooms.get(String(msg.code || "").toUpperCase().trim());
        if (!r) return fail("Diesen Raum gibt es nicht. Stimmt der Code?");
        if (r.phase !== "lobby") return fail("Das Spiel läuft schon. Du kannst nur beitreten, wenn du schon dabei warst.");
        if (r.players.length >= MAX_PLAYERS) return fail("Der Raum ist voll.");
        if (r.players.some((p) => p.name.toLowerCase() === name.toLowerCase()))
          return fail("Der Name ist schon vergeben.");
      }
      const p = {
        id: crypto.randomUUID(),
        token: crypto.randomBytes(16).toString("hex"),
        name,
        ws,
        score: 0,
        connected: true,
      };
      r.players.push(p);
      if (!r.hostId) r.hostId = p.id;
      attach(r, p);
      return;
    }

    if (msg.type === "tv") {
      let r = rooms.get(String(msg.code || "").toUpperCase().trim());
      if (!r) {
        if (msg.code && msg.strict) return send(ws, { type: "tvFailed" });
        r = newRoom();
        rooms.set(r.code, r);
      }
      tvRoom = r;
      r.spectators.add(ws);
      send(ws, { type: "tvjoined", code: r.code });
      send(ws, { type: "state", state: viewFor(r, TV_USER) });
      return;
    }

    if (msg.type === "rejoin") {
      const r = rooms.get(String(msg.code || "").toUpperCase());
      const p = r && r.players.find((x) => x.token === msg.token);
      if (!p) return send(ws, { type: "rejoinFailed" });
      attach(r, p);
      return;
    }

    if (!room || !player) return;

    switch (msg.type) {
      case "start": {
        if (player.id !== room.hostId || room.phase !== "lobby") return;
        if (room.players.filter((p) => p.connected).length < MIN_PLAYERS)
          return fail(`Ihr braucht mindestens ${MIN_PLAYERS} Spieler.`);
        // Wer offline ist, wird entfernt, damit niemand blockiert.
        room.players = room.players.filter((p) => p.connected);
        room.totalRounds = [2, 3, 4].includes(msg.rounds) ? msg.rounds : 3;
        startGame(room);
        break;
      }
      case "submit": {
        if (room.phase === "write") {
          const it = room.items.find((x) => x.authorId === player.id);
          if (!it || it.original !== null) return;
          if (it.choices) {
            const c = Number(msg.choice);
            if (![0, 1].includes(c)) return;
            it.original = it.choices[c];
          } else {
            const text = cleanText(msg.text);
            if (!text) return fail("Schreib erst etwas.");
            it.original = text;
          }
        } else if (room.phase === "twist") {
          const it = room.items.find((x) => x.twisterId === player.id);
          if (!it || it.twisted !== null) return;
          const text = cleanText(msg.text, modeById(it.mode).twistMax || MAX_TEXT);
          if (!text) return fail("Schreib erst etwas.");
          it.twisted = text;
        } else return;
        broadcast(room);
        maybeAdvance(room);
        break;
      }
      case "vote": {
        if (room.phase !== "vote") return;
        const it = room.items[room.voteIndex];
        if (player.id === it.authorId || player.id === it.twisterId) return;
        const v = Number(msg.value);
        if (![1, 2, 3].includes(v)) return;
        it.votes[player.id] = v;
        broadcast(room);
        maybeAdvance(room);
        break;
      }
      case "skip": {
        // Host darf eine Phase vorzeitig beenden.
        if (player.id !== room.hostId) return;
        if (room.phase === "write") endWrite(room);
        else if (room.phase === "twist") endTwist(room);
        else if (room.phase === "vote") endVote(room);
        else if (room.phase === "voteResult") nextVote(room);
        break;
      }
      case "nextRound": {
        if (player.id !== room.hostId || room.phase !== "scores") return;
        startRound(room);
        break;
      }
      case "again": {
        if (player.id !== room.hostId || room.phase !== "final") return;
        clearTimeout(room.timer);
        room.phase = "lobby";
        room.deadline = 0;
        room.players.forEach((p) => (p.score = 0));
        broadcast(room);
        break;
      }
    }
  });

  ws.on("close", () => {
    if (tvRoom) tvRoom.spectators.delete(ws);
    if (!room || !player || player.ws !== ws) return;
    player.connected = false;
    if (room.phase === "lobby") {
      // In der Lobby direkt entfernen
      room.players = room.players.filter((p) => p !== player);
      if (room.hostId === player.id) {
        const next = room.players.find((p) => p.connected);
        room.hostId = next ? next.id : null;
      }
    } else if (room.hostId === player.id) {
      const next = room.players.find((p) => p.connected);
      if (next) room.hostId = next.id;
    }
    if (room.players.every((p) => !p.connected)) room.lastEmpty = Date.now();
    broadcast(room);
    if (["write", "twist", "vote"].includes(room.phase)) maybeAdvance(room);
  });
});

// Hält Verbindungen am Leben und räumt leere Räume auf.
setInterval(() => {
  wss.clients.forEach((ws) => {
    if (!ws.isAlive) return ws.terminate();
    ws.isAlive = false;
    ws.ping();
  });
  for (const [code, room] of rooms) {
    const empty = room.players.every((p) => !p.connected);
    if (empty && Date.now() - room.lastEmpty > 60 * 60 * 1000) {
      clearTimeout(room.timer);
      rooms.delete(code);
    }
  }
}, 20000);

server.listen(PORT, "0.0.0.0", () => {
  console.log(`\nSpiel läuft auf Port ${PORT}`);
  console.log(`Am Laptop:  http://localhost:${PORT}`);
  const nets = os.networkInterfaces();
  for (const name of Object.keys(nets)) {
    for (const net of nets[name]) {
      if (net.family === "IPv4" && !net.internal) {
        console.log(`Im WLAN:    http://${net.address}:${PORT}   (${name})`);
      }
    }
  }
  console.log("");
});
