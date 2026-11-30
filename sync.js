// Vorsichtungslisten mehrerer Geräte offline per QR zusammenführen.
// Format je QR-Teil: MSL1:<exportId>:<teil>:<anzahl>:<daten>; die Teile ergeben zusammen ein JSON.
import { STEPS } from './algorithm.js';

export const SYNC_PREFIX = 'MSL1:';
const CHUNK = 280; // Zeichen Nutzdaten je QR (gut scanbar auf dem Handy)
const FLAG_KEYS = ['tp', 'kind', 'sht', 'schwanger', 'verbr'];
const ACTIONS = STEPS.filter((s) => s.action).map((s) => s.action);
const SK = ['I', 'II', 'III', 'EX'];

// Nicht-ASCII (Umlaute) und % prozentkodieren: QR-Bibliotheken behandeln Bytes unterschiedlich.
const asc = (s) => s.replace(/%|[^\x20-\x7e]/gu, (c) => encodeURIComponent(c));
const unasc = (s) => decodeURIComponent(s);
const b36 = (ms) => Math.round(ms / 1000).toString(36);
const unb36 = (s) => parseInt(s, 36) * 1000;

// Schlüssel eines Eintrags über alle Geräte hinweg.
export const keyOf = (p, ownDev) => `${p.dev || ownDev}:${p.id}`;
// Zeitpunkt der letzten Änderung (Sichtung oder Nachsichtung).
export const changedAt = (p) => Math.max(p.ts, ...(p.history || []).map((h) => h.ts));

function packPatient(p, ownDev) {
  const flags = FLAG_KEYS.reduce((n, k, i) => n | (p[k] ? 1 << i : 0), 0);
  const acts = (p.actions || []).map((a) => (ACTIONS.includes(a) ? ACTIONS.indexOf(a) : a));
  const hist = (p.history || []).map((h) => [b36(h.ts), SK.indexOf(h.from), SK.indexOf(h.sk)]);
  return [p.dev || ownDev, p.id, b36(p.ts), SK.indexOf(p.sk), p.nr || '', flags, p.note || '', acts, hist, p.team || ''];
}
function unpackPatient(a, team) {
  const [dev, id, ts, sk, nr, flags, note, acts, hist, pteam] = a;
  const p = { dev, id, ts: unb36(ts), sk: SK[sk], nr, note, team: pteam || team,
    actions: acts.map((x) => (typeof x === 'number' ? ACTIONS[x] : x)),
    history: hist.map(([t, f, s]) => ({ ts: unb36(t), from: SK[f], sk: SK[s] })) };
  FLAG_KEYS.forEach((k, i) => { p[k] = !!(flags & (1 << i)); });
  return p;
}

// Liste → QR-Texte. ownDev/team kennzeichnen eigene Einträge; übernommene behalten ihre Herkunft.
export function encodeList(db) {
  const own = db.meta.dev;
  const body = asc(JSON.stringify({ t: db.meta.team || '', a: db.meta.abschnitt || '', p: db.patients.map((p) => packPatient(p, own)) }));
  const n = Math.max(1, Math.ceil(body.length / CHUNK));
  const xid = Date.now().toString(36).slice(-5);
  return Array.from({ length: n }, (_, i) => `${SYNC_PREFIX}${xid}:${i + 1}:${n}:${body.slice(i * CHUNK, (i + 1) * CHUNK)}`);
}

// Sammelt gescannte Teile. add() liefert { status: 'neu'|'doppelt'|'fremd', got, n, list? }.
export function collector() {
  const sets = new Map();
  return {
    add(text) {
      if (!text.startsWith(SYNC_PREFIX)) return { status: 'fremd' };
      const m = text.slice(SYNC_PREFIX.length).match(/^([0-9a-z]+):(\d+):(\d+):([\s\S]*)$/);
      if (!m) return { status: 'fremd' };
      const [, xid, i, n, data] = m;
      const s = sets.get(xid) || { n: +n, parts: new Map() };
      sets.set(xid, s);
      const dup = s.parts.has(+i);
      s.parts.set(+i, data);
      const res = { status: dup ? 'doppelt' : 'neu', got: s.parts.size, n: s.n };
      if (s.parts.size === s.n) {
        const body = Array.from({ length: s.n }, (_, k) => s.parts.get(k + 1)).join('');
        const j = JSON.parse(unasc(body));
        res.list = { team: j.t, abschnitt: j.a, patients: j.p.map((a) => unpackPatient(a, j.t)) };
        sets.delete(xid);
      }
      return res;
    },
  };
}

// Führt eine empfangene Liste in db ein. Gleicher Eintrag (Gerät+ID): neuerer Stand gilt.
// Gleiche VAK-Nummer aus verschiedenen Einträgen: gilt als derselbe Patient, die neuere Sichtung gilt.
export function mergeInto(db, incoming) {
  const own = db.meta.dev;
  const r = { neu: 0, aktualisiert: 0, unveraendert: 0, vakDoppelt: [] };
  const byKey = new Map(db.patients.map((p) => [keyOf(p, own), p]));
  const norm = (nr) => (nr || '').replace(/\s+/g, '').toUpperCase();
  for (const p of incoming.patients) {
    if (p.dev === own) { p.dev = undefined; delete p.dev; }
    const k = keyOf(p, own);
    const cur = byKey.get(k) || (norm(p.nr) && db.patients.find((q) => norm(q.nr) === norm(p.nr)));
    if (!cur) { db.patients.push(p); byKey.set(k, p); r.neu++; continue; }
    if (keyOf(cur, own) !== k) r.vakDoppelt.push(p.nr);
    if (changedAt(p) > changedAt(cur)) {
      const i = db.patients.indexOf(cur);
      db.patients[i] = p; byKey.delete(keyOf(cur, own)); byKey.set(k, p); r.aktualisiert++;
    } else r.unveraendert++;
  }
  db.patients.sort((a, b) => a.ts - b.ts);
  return r;
}
