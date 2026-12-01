import { STEPS, CATEGORIES, MARKING, VERSION, evaluate } from './algorithm.js';
export const APP_VERSION = '0.5.1';
import { SOURCES } from './sources.js';
import { GLOSSARY, gl, attachGlossary } from './glossary.js';
import { FlowChart } from './flowchart.js';
import { scanQr, qrSvg, preloadScanner } from './scanner.js';
import { FLOW, TASCHE } from './lookup.js';
import { encodeList, collector, mergeInto } from './sync.js';
import { CASES, QR_PREFIX, caseById, expectedAnswers, finding, vakFor } from './cases.js';

const KEY = 'mstart.v1';
const TKEY = 'mstart.training';
const LKEY = 'mstart.lookup';
const $view = document.getElementById('view');
const $title = document.getElementById('title');
const $counter = document.getElementById('counter');
attachGlossary(document.body);

// ---------- Speicher ----------
const read = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* voll/privat */ } };
let db = read(KEY, null) || { meta: { abschnitt: '', team: '', prefix: '' }, patients: [] };
let stats = read(TKEY, []);
if (!db.meta.dev) { db.meta.dev = Math.random().toString(36).slice(2, 8); write(KEY, db); } // Geräte-ID für das Zusammenführen
function save() { write(KEY, db); updateCounter(); }

// ---------- Hilfen ----------
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const time = (ts) => new Date(ts).toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' });
const secs = (ms) => `${Math.round(ms / 1000)} s`;
const FLAGS = [['tp', 'TP'], ['kind', 'Kind'], ['sht', 'SHT'], ['schwanger', 'Schwanger'], ['verbr', 'Verbr.']];
const glIdx = (label) => GLOSSARY.findIndex((g) => g.match.includes(label));
const info = (label) => (glIdx(label) >= 0 ? `<button type="button" class="gl-i" data-gl="${glIdx(label)}" aria-label="Erklärung ${esc(label)}">i</button>` : '');
const QR_ICON = '<svg class="qri" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" fill-rule="evenodd" d="M3 3h7v7H3zM5 5v3h3V5zM14 3h7v7h-7zM16 5v3h3V5zM3 14h7v7H3zM5 16v3h3v-3zM14 14h3v3h-3zM18 18h3v3h-3zM18 14h3v2h-3zM14 18h2v3h-2z"/></svg>';
const skBadge = (id) => `<span class="sk r-${CATEGORIES[id].color}">${esc(CATEGORIES[id].label)}</span>`;

function totals() {
  const t = { all: db.patients.length, I: 0, II: 0, III: 0, EX: 0, tp: 0, kind: 0, sht: 0, schwanger: 0, verbr: 0 };
  for (const p of db.patients) { t[p.sk]++; for (const [k] of FLAGS) if (p[k]) t[k]++; }
  return t;
}
function updateCounter() {
  const t = totals();
  $counter.innerHTML = t.all ? `<span class="c-I">${t.I}</span><span class="c-II">${t.II}</span><span class="c-III">${t.III}</span>` : '';
}
let wakeLock = null;
async function keepAwake(on) {
  try {
    if (on && 'wakeLock' in navigator && !wakeLock) wakeLock = await navigator.wakeLock.request('screen');
    if (!on && wakeLock) { await wakeLock.release(); wakeLock = null; }
  } catch { /* nicht unterstützt */ }
}
function render(html, title = 'mSTaRT') {
  $title.textContent = title;
  $view.innerHTML = html;
  $view.focus({ preventScroll: true });
  window.scrollTo(0, 0);
}
const on = (sel, ev, fn) => $view.querySelectorAll(sel).forEach((el) => el.addEventListener(ev, fn));
function armed(btn, label) {
  if (btn.dataset.armed) return true;
  btn.dataset.armed = '1'; const old = btn.innerHTML; btn.innerHTML = label; btn.classList.add('armed');
  setTimeout(() => { if (btn.isConnected) { delete btn.dataset.armed; btn.innerHTML = old; btn.classList.remove('armed'); } }, 3000);
  return false;
}

// ---------- Navigation ----------
function go(route) { if (location.hash !== '#' + route) location.hash = route; else route_(); }
window.addEventListener('hashchange', route_);
document.getElementById('btnHome').addEventListener('click', () => go('start'));
const ROUTES = {
  sichten: () => viewFlow(), liste: () => viewList(), quellen: () => viewSources(), einsatz: () => viewSetup(),
  glossar: () => viewGlossary(), training: () => viewTraining(), senden: () => viewSend(), ablauf: () => viewLookup(), checklisten: () => viewLookup(), fallgeber: () => viewCaseGiver(), start: () => viewHome(),
};
function route_() {
  const r = location.hash.slice(1) || 'start';
  keepAwake(r === 'sichten' || r === 'fallgeber' || r === 'senden');
  document.body.classList.toggle('in-flow', r === 'sichten');
  (ROUTES[r] || viewHome)();
}
const bindGo = () => on('[data-go]', 'click', (e) => go(e.currentTarget.dataset.go));

// ---------- Start ----------
function installHint() {
  const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
  if (standalone) return '';
  const ios = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  return `<details class="small hintbox"><summary>App installieren (offline nutzbar)</summary>
    ${ios
      ? '<p>In Safari unten auf <b>Teilen</b> (Quadrat mit Pfeil) tippen → <b>Zum Home-Bildschirm</b>. Danach immer über das Symbol auf dem Home-Bildschirm öffnen.</p>'
      : /firefox|fxios/i.test(navigator.userAgent)
        ? '<p>Firefox: Menü (⋮) → <b>Mehr</b> → <b>Zum Startbildschirm hinzufügen</b>. Zuverlässiger offline: Chrome.</p>'
        : '<p>Im Browser-Menü (⋮) <b>App installieren</b> bzw. <b>Zum Startbildschirm hinzufügen</b> wählen.</p>'}
    <p>Vor dem Einsatz einmal mit Internet öffnen – danach funktioniert die App ohne Netz.</p></details>`;
}
function viewHome() {
  const t = totals();
  render(`
    <section class="stack">
      <button class="big primary" id="new">Patient sichten</button>
      <button class="big" data-go="liste">Vorsichtungsliste <span class="pill">${t.all}</span></button>
      <div class="row2">
        <button class="big" data-go="training">Training</button>
        <button class="big" data-go="ablauf">Ablauf</button>
      </div>
      <div class="row2">
        <button class="big" data-go="glossar">Glossar</button>
        <button class="big" data-go="quellen">Quellen</button>
      </div>
      <button class="big" data-go="einsatz">Einsatzdaten</button>
      ${installHint()}
      <p class="small muted">App v${APP_VERSION} · ${esc(VERSION)}<br>Abschnitt: ${esc(db.meta.abschnitt) || '–'} · Team: ${esc(db.meta.team) || '–'}</p>
      <p class="small warn">Hilfsmittel für geschulte Einsatzkräfte. Maßgeblich sind die gültige MAN-RL und die Vorgaben des ÄLRD.</p>
    </section>`, 'mSTaRT Vorsichtung');
  on('#new', 'click', () => startFlow());
  bindGo();
}

// ---------- Einsatzdaten ----------
function viewSetup() {
  render(`
    <form class="stack" id="f">
      <label for="abschnitt">Sichtungsabschnitt</label><input id="abschnitt" name="abschnitt" value="${esc(db.meta.abschnitt)}" autocomplete="off">
      <label for="team">Team</label><input id="team" name="team" value="${esc(db.meta.team)}" autocomplete="off">
      <label for="prefix">Kennzeichen-Präfix der Patientennummer (z. B. RO)</label>
      <input id="prefix" name="prefix" value="${esc(db.meta.prefix)}" maxlength="3" autocapitalize="characters" autocomplete="off">
      <button class="big primary" type="submit">Speichern</button>
      <hr>
      <button class="big danger" type="button" id="reset">Einsatz beenden – alle Daten löschen</button>
    </form>`, 'Einsatzdaten');
  on('#f', 'submit', (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    db.meta.abschnitt = fd.get('abschnitt').trim();
    db.meta.team = fd.get('team').trim();
    db.meta.prefix = fd.get('prefix').trim().toUpperCase();
    save(); go('start');
  });
  on('#reset', 'click', (e) => {
    if (!armed(e.currentTarget, `Wirklich alle ${db.patients.length} Einträge löschen? Nochmal tippen`)) return;
    db = { meta: { abschnitt: '', team: '', prefix: db.meta.prefix, dev: db.meta.dev }, patients: [] };
    const lk = read(LKEY, {}); write(LKEY, lk.tasche ? { tasche: lk.tasche } : {}); // Häkchen im Ablauf zurück, Taschen-Check bleibt
    save(); go('start');
  });
}

// ---------- Sichtungsablauf (Einsatz und Training) ----------
// flow: { mode: 'einsatz'|'solo'|'duo', answers, kind, pending, case?, t0, recheckId? }
let flow = null;
function startFlow(opts = {}) {
  const c = opts.case || null;
  const p = opts.recheckId ? db.patients.find((x) => x.id === opts.recheckId) : null;
  flow = { mode: opts.mode || 'einsatz', answers: [], kind: c ? c.kind : !!p?.kind, pending: null, case: c, t0: Date.now(), recheckId: opts.recheckId || null };
  go('sichten');
}
let chart = null;
function viewFlow() {
  if (!flow) return startFlow();
  const training = flow.mode !== 'einsatz';
  const recheck = flow.recheckId && db.patients.find((p) => p.id === flow.recheckId);
  render(`
    <div class="flowv">
      <div class="flow-top">
        <button class="ghost sm" id="back">‹ Zurück</button>
        <span class="muted small" id="stepno"></span>
        <label class="toggle"><input type="checkbox" id="kind" ${flow.kind ? 'checked' : ''}> Kind &lt; 10 J.</label>
      </div>
      ${recheck ? `<p class="banner">Nachsichtung ${esc(recheck.nr || 'ohne Nr.')} · bisher ${skBadge(recheck.sk)}</p>` : ''}
      ${training ? `<details class="banner scene" ${flow.mode === 'duo' ? 'open' : ''}><summary><b>Fall ${esc(flow.case.id)}:</b> ${esc(flow.case.title)}</summary>
        <p>${esc(flow.case.scene)}${flow.case.alter ? ` (Alter: ${esc(flow.case.alter)})` : ''}</p>
        ${flow.mode === 'duo' ? '<p class="small muted">Befunde beim Partner (Fallgeber) erfragen.</p>' : ''}</details>` : ''}
      <div id="chart"></div>
      <div class="answers" id="answers"></div>
    </div>`, training ? 'Training' : recheck ? 'Nachsichtung' : 'Sichten');
  chart = new FlowChart($view.querySelector('#chart'));
  on('#back', 'click', back);
  on('#kind', 'change', (e) => { flow.kind = e.target.checked; refresh(); });
  refresh();
}
function refresh() {
  const find = flow.mode === 'solo' ? (s) => `Befund: ${finding(flow.case, s.id)}` : null;
  const done = evaluate(flow.answers).done;
  const wrong = done && flow.mode !== 'einsatz' ? mistakes() : null;
  const ev = chart.update({ answers: flow.answers, kind: flow.kind, find, wrong: wrong && new Set(wrong.map((w) => w.i)) });
  $view.querySelector('#stepno').textContent = ev.done ? 'Ergebnis' : `Schritt ${ev.stepIndex + 1}/${STEPS.length}`;
  $view.querySelector('#back').disabled = !flow.answers.length;
  const $a = $view.querySelector('#answers');
  if (ev.done) {
    $a.hidden = true;
    if (ev.result === 'ABBRUCH') return showAbort();
    if (flow.mode === 'einsatz') return showResult(ev);
    return flow.mode === 'duo' && !flow.vakDone ? showVakStep(ev) : showEvaluation(ev, wrong);
  }
  $a.hidden = false;
  chart.after.innerHTML = '';
  if (flow.pending) {
    $a.innerHTML = `<button class="ans yes wide" id="ok">${esc(flow.pending)} – erledigt, weiter</button>`;
    $a.querySelector('#ok').onclick = () => { flow.pending = null; refresh(); };
    return;
  }
  const s = STEPS[ev.stepIndex];
  $a.innerHTML = `<button class="ans yes" id="yes">${esc(s.yesLabel)}</button><button class="ans no" id="no">${esc(s.noLabel)}</button>`;
  $a.querySelector('#yes').onclick = () => answer(true);
  $a.querySelector('#no').onclick = () => answer(false);
}
function answer(a) {
  const s = STEPS[evaluate(flow.answers).stepIndex];
  flow.answers.push(a);
  if (a && s.yes === 'ACTION_NEXT') flow.pending = s.action;
  navigator.vibrate?.(15);
  refresh();
}
function back() {
  if (flow.vakDone) { flow.vakDone = false; return refresh(); }
  if (flow.pending) flow.pending = null;
  else flow.answers.pop();
  refresh();
}
function showAbort() {
  chart.after.innerHTML = `
    <div class="result r-abort"><div class="r-name">Nicht sichten!</div>
      <p>${gl('Eigenschutz beachten. Gefahr (z. B. LbEL, CBRN-Hinweise) an Einsatzleitung melden.')}</p></div>
    ${flow.mode !== 'einsatz' ? evaluationHtml(evaluate(flow.answers), mistakes()) : ''}
    <div class="answers static"><button class="ans no" id="b2">‹ Zurück</button><button class="ans" id="home">Beenden</button></div>`;
  chart.after.querySelector('#b2').onclick = back;
  chart.after.querySelector('#home').onclick = () => { flow = null; go('start'); };
  bindTrainingButtons();
}

function showResult(ev) {
  const c = CATEGORIES[ev.result];
  const recheck = flow.recheckId && db.patients.find((p) => p.id === flow.recheckId);
  const marks = MARKING[ev.result].map((m) => `<li>${gl(m)}</li>`).join('');
  const acts = ev.actions.map((a) => `<li>✓ ${gl(a)}</li>`).join('');
  const pre = db.meta.prefix ? db.meta.prefix + ' ' : '';
  const val = (k) => (recheck ? recheck[k] : k === 'kind' ? flow.kind : false);
  chart.after.innerHTML = `
    <form class="stack result-form" id="f">
      <div class="result r-${c.color}"><div class="r-label">${esc(c.label)}</div><div class="r-name">${esc(c.name)}</div></div>
      ${recheck && recheck.sk !== ev.result ? `<p class="banner">Kategoriewechsel: ${skBadge(recheck.sk)} → ${skBadge(ev.result)}</p>` : ''}
      ${acts ? `<ul class="done">${acts}</ul>` : ''}
      <ul class="marks">${marks}</ul>
      <label for="nr">Patientennummer (${gl('VAK')})</label>
      <div class="inrow"><input id="nr" name="nr" value="${esc(recheck ? recheck.nr : pre)}" autocomplete="off" autocapitalize="characters">
        <button type="button" class="sm scanbtn" id="scan">${QR_ICON} VAK scannen</button></div>
      <div class="flags">
        ${FLAGS.map(([k, l]) => `<span class="chk"><label><input type="checkbox" name="${k}" ${val(k) ? 'checked' : ''}> ${l}</label>${info(l)}</span>`).join('')}
      </div>
      <label for="note">Bemerkung</label><input id="note" name="note" value="${esc(recheck?.note || '')}" autocomplete="off">
      <div class="answers static">
        <button class="ans no" type="button" id="b2">‹ Korrigieren</button>
        <button class="ans yes" type="submit">${recheck ? 'Speichern' : 'Speichern &amp; nächster'}</button>
      </div>
    </form>`;
  const f = chart.after.querySelector('#f');
  f.querySelector('#b2').onclick = back;
  f.querySelector('#scan').onclick = async () => {
    const v = await scanQr('Patientennummer (VAK) scannen');
    if (v) f.nr.value = v.startsWith(QR_PREFIX) ? f.nr.value : v;
  };
  f.onsubmit = (e) => {
    e.preventDefault();
    const fd = new FormData(f);
    const nr = fd.get('nr').trim();
    const data = { sk: ev.result, nr: nr === pre.trim() ? '' : nr, note: fd.get('note').trim() };
    for (const [k] of FLAGS) data[k] = fd.get(k) === 'on';
    if (recheck) {
      recheck.history = [...(recheck.history || []), { ts: Date.now(), sk: ev.result, from: recheck.sk }];
      recheck.actions = [...new Set([...(recheck.actions || []), ...ev.actions])];
      Object.assign(recheck, data);
      save(); flow = null; go('liste');
      return;
    }
    db.patients.push({ id: Date.now().toString(36), ts: Date.now(), actions: ev.actions, history: [], ...data });
    save();
    startFlow();
  };
}

// ---------- Training: Auswertung ----------
function mistakes() {
  const exp = expectedAnswers(flow.case);
  const out = [];
  const i = flow.answers.findIndex((a, k) => a !== exp[k]);
  return i < 0 ? [] : [{ i, given: flow.answers[i], want: exp[i] }];
}
function evaluationHtml(ev, wrong) {
  const c = flow.case;
  const exp = evaluate(expectedAnswers(c));
  const ok = ev.result === exp.result && !wrong.length;
  const ms = Date.now() - flow.t0;
  if (!flow.logged) { stats.push({ id: c.id, ok, ms, ts: Date.now(), mode: flow.mode }); write(TKEY, stats.slice(-500)); flow.logged = true; flow.ms = ms; }
  const name = (id) => (id === 'ABBRUCH' ? 'Nicht sichten' : CATEGORIES[id].label);
  const w = wrong.map((x) => {
    const s = STEPS[x.i];
    return `<li><b>${esc(c.kind && s.qKind ? s.qKind : s.q)}</b><br>Deine Antwort: ${x.given ? s.yesLabel : s.noLabel} · richtig: ${x.want ? s.yesLabel : s.noLabel}<br><span class="muted">${esc(finding(c, s.id))}</span></li>`;
  }).join('');
  return `<div class="evalbox ${ok ? 'ok' : 'bad'}">
      <div class="ev-head">${ok ? '✓ Richtig' : '✗ Abweichung'}</div>
      <p>Dein Ergebnis: <b>${esc(name(ev.result))}</b> · Richtig: <b>${esc(name(exp.result))}</b> · Zeit: <b>${secs(flow.ms)}</b></p>
      ${flow.mode === 'duo' ? `<p class="small">VAK-Nummer: <b>${esc(flow.vakNr || '–')}</b> ${norm(flow.vakNr) === norm(vakFor(c)) ? '✓ richtig erfasst' : `✗ erwartet ${esc(vakFor(c))}`}</p>` : ''}
      ${w ? `<p class="small">Hier lag der Fehler (im Schaubild rot markiert):</p><ul class="small">${w}</ul>` : ''}
      ${c.note ? `<p class="small"><b>Merke:</b> ${gl(c.note)}</p>` : ''}
    </div>
    <div class="row2">
      <button class="big" id="again">Fall wiederholen</button>
      <button class="big primary" id="next">${flow.mode === 'duo' ? 'Nächsten Fall scannen' : 'Nächster Fall'}</button>
    </div>
    <button class="big ghost" data-go="training">Zum Trainingsmenü</button>`;
}
// Training zu zweit: VAK-Nummer erfassen wie im Einsatz, dann auswerten
function showVakStep(ev) {
  const c = CATEGORIES[ev.result];
  chart.after.innerHTML = `
    <form class="stack result-form" id="f">
      <div class="result r-${c.color}"><div class="r-label">${esc(c.label)}</div><div class="r-name">${esc(c.name)}</div></div>
      <ul class="marks">${MARKING[ev.result].map((m) => `<li>${gl(m)}</li>`).join('')}</ul>
      <label for="nr">Patientennummer (${gl('VAK')}) – Übungskarte auf Gerät B</label>
      <div class="inrow"><input id="nr" name="nr" value="${esc(flow.vakNr || '')}" autocomplete="off" autocapitalize="characters">
        <button type="button" class="sm scanbtn" id="scan">${QR_ICON} VAK scannen</button></div>
      <div class="answers static">
        <button class="ans no" type="button" id="b2">‹ Korrigieren</button>
        <button class="ans yes" type="submit">Auswerten</button>
      </div>
    </form>`;
  const f = chart.after.querySelector('#f');
  f.querySelector('#b2').onclick = back;
  f.querySelector('#scan').onclick = async () => { const v = await scanQr('Übungs-VAK scannen'); if (v && !v.startsWith(QR_PREFIX)) f.nr.value = v; };
  f.onsubmit = (e) => { e.preventDefault(); flow.vakNr = f.nr.value.trim(); flow.vakDone = true; refresh(); };
}
function showEvaluation(ev, wrong) {
  chart.after.innerHTML = `<div class="stack">
    <div class="result r-${CATEGORIES[ev.result].color}"><div class="r-label">${esc(CATEGORIES[ev.result].label)}</div><div class="r-name">${esc(CATEGORIES[ev.result].name)}</div></div>
    ${evaluationHtml(ev, wrong)}</div>`;
  bindTrainingButtons();
}
function bindTrainingButtons() {
  const a = chart.after;
  a.querySelector('#again')?.addEventListener('click', () => startFlow({ mode: flow.mode, case: flow.case }));
  a.querySelector('#next')?.addEventListener('click', () => (flow.mode === 'duo' ? scanCase() : startFlow({ mode: 'solo', case: randomCase(flow.case.id) })));
  a.querySelectorAll('[data-go]').forEach((b) => b.addEventListener('click', () => go(b.dataset.go)));
}
const norm = (v) => String(v || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
const randomCase = (not) => { const pool = CASES.filter((c) => c.id !== not); return pool[Math.floor(Math.random() * pool.length)]; };
async function scanCase() {
  const v = await scanQr('Falldaten vom Fallgeber scannen');
  if (!v) return;
  const id = v.startsWith(QR_PREFIX) ? v.slice(QR_PREFIX.length).trim() : v.replace(/\D/g, '').padStart(2, '0');
  const c = caseById(id);
  if (!c) { go('training'); setTimeout(() => { const m = $view.querySelector('#msg'); if (m) { m.textContent = `Kein Trainingsfall zu „${v}“ gefunden.`; m.hidden = false; } }, 50); return; }
  startFlow({ mode: 'duo', case: c });
}

// ---------- Training: Menü und Fallgeber ----------
function viewTraining() {
  const n = stats.length, ok = stats.filter((s) => s.ok).length;
  const avg = n ? stats.reduce((a, s) => a + s.ms, 0) / n : 0;
  render(`
    <section class="stack">
      <p class="small">Geübt wird in derselben Oberfläche wie im Einsatz. Ergebnisse werden nicht in die Vorsichtungsliste übernommen.</p>
      <h2 class="h">Allein üben</h2>
      <button class="big primary" id="solo">Zufälliger Fall</button>
      <details class="hintbox"><summary>Fall auswählen (${CASES.length})</summary>
        <ul class="caselist">${CASES.map((c) => `<li><button class="ghost" data-case="${c.id}">${esc(c.id)} · ${esc(c.title)}</button></li>`).join('')}</ul></details>
      <h2 class="h">Zu zweit (2 Geräte)</h2>
      <p class="small muted">Gerät B gibt den Fall vor und zeigt die Befunde für den Mimen oder Ausbilder. Gerät A scannt die Falldaten, sichtet ohne die Befunde zu sehen und scannt am Ende die Übungs-VAK.</p>
      <div class="row2">
        <button class="big" data-go="fallgeber">Gerät B: Fall geben</button>
        <button class="big" id="duo">${QR_ICON} Gerät A: Falldaten scannen</button>
      </div>
      <p id="msg" class="small warn" aria-live="polite" hidden></p>
      <h2 class="h">Deine Statistik</h2>
      <p class="small">${n ? `${n} Fälle · ${Math.round((ok / n) * 100)} % richtig · Ø ${secs(avg)}` : 'Noch keine Übungen.'}</p>
      ${n ? '<button class="big ghost" id="clr">Statistik löschen</button>' : ''}
    </section>`, 'Training');
  bindGo();
  on('#solo', 'click', () => startFlow({ mode: 'solo', case: randomCase() }));
  on('[data-case]', 'click', (e) => startFlow({ mode: 'solo', case: caseById(e.currentTarget.dataset.case) }));
  on('#duo', 'click', scanCase);
  on('#clr', 'click', (e) => { if (armed(e.currentTarget, 'Wirklich löschen? Nochmal tippen')) { stats = []; write(TKEY, stats); viewTraining(); } });
}
let giverCase = null;
async function viewCaseGiver() {
  giverCase ||= randomCase();
  const c = giverCase;
  const exp = evaluate(expectedAnswers(c));
  render(`
    <section class="stack">
      <div class="row2">
        <button class="big" id="rnd">Zufälliger Fall</button>
        <select id="pick" class="big" aria-label="Fall wählen">${CASES.map((x) => `<option value="${x.id}" ${x.id === c.id ? 'selected' : ''}>${esc(x.id)} · ${esc(x.title)}</option>`).join('')}</select>
      </div>
      <button class="big" id="showCase" aria-expanded="false">${QR_ICON} Falldaten scannen</button>
      <div id="caseBox" class="stack" hidden>
        <p class="small center"><b>Trainings-Fallkarte – nur für das Training.</b> Gerät A scannt diesen Code (Fall ${esc(c.id)}).</p>
        <div class="qrbox" id="qr" aria-label="QR-Code Falldaten"></div>
      </div>
      <div class="src">
        <b>Fall ${esc(c.id)}: ${esc(c.title)}</b>
        <span>${esc(c.scene)}${c.alter ? ` (Alter: ${esc(c.alter)})` : ''}</span>
      </div>
      <h2 class="h">Befunde (auf Nachfrage nennen)</h2>
      <ul class="findings">${STEPS.map((s) => `<li><span class="muted small">${esc(c.kind && s.qKind ? s.qKind : s.q)}</span><br>${esc(finding(c, s.id))}</li>`).join('')}</ul>
      <details class="hintbox"><summary>Lösung für Ausbilder</summary><p>${exp.result === 'ABBRUCH' ? 'Nicht sichten' : skBadge(exp.result)}</p><p class="small">${gl(c.note)}</p></details>
      <button class="big" id="showVak" aria-expanded="false">${QR_ICON} VAK scannen</button>
      <div id="vakBox" class="stack" hidden>
        <p class="small center"><b>Übungs-VAK</b> – Patientennummer ${esc(vakFor(c))}. Gerät A scannt sie am Ende der Sichtung.</p>
        <div class="qrbox" id="vqr" aria-label="QR-Code Übungs-VAK"></div>
      </div>
    </section>`, 'Fallgeber');
  const toggle = (btn, box, fill) => on(btn, 'click', async (e) => {
    const el = $view.querySelector(box); el.hidden = !el.hidden; e.currentTarget.setAttribute('aria-expanded', String(!el.hidden));
    if (!el.hidden) { await fill(); el.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }
  });
  const put = async (sel, text, fb) => { const el = $view.querySelector(sel); if (el.firstChild) return; try { el.innerHTML = await qrSvg(text, 260); } catch { el.textContent = fb; } };
  toggle('#showCase', '#caseBox', () => put('#qr', QR_PREFIX + c.id, `Fallnummer: ${c.id}`));
  toggle('#showVak', '#vakBox', () => put('#vqr', vakFor(c), vakFor(c)));
  on('#rnd', 'click', () => { giverCase = randomCase(c.id); viewCaseGiver(); });
  on('#pick', 'change', (e) => { giverCase = caseById(e.target.value); viewCaseGiver(); });
}

// ---------- Liste ----------
function reportText() {
  const t = totals();
  return `Vorsichtung ${db.meta.abschnitt || ''} ${db.meta.team ? '(Team ' + db.meta.team + ')' : ''}, Stand ${time(Date.now())}: `
    + `${t.all} Patienten – SK I: ${t.I}, SK II: ${t.II}, SK III: ${t.III}, Tot: ${t.EX}; `
    + `TP: ${t.tp}, Kinder: ${t.kind}, SHT: ${t.sht}, Schwangere: ${t.schwanger}, Verbrennungen: ${t.verbr}.`;
}
function viewList() {
  const t = totals();
  const rows = db.patients.slice().reverse().map((p) => {
    const fl = FLAGS.filter(([k]) => p[k]).map(([, l]) => l).join(', ');
    const hist = (p.history || []).map((h) => `${CATEGORIES[h.from].label}→${CATEGORIES[h.sk].label} ${time(h.ts)}`).join(' · ');
    return `<li class="row">
      ${skBadge(p.sk)}
      <span class="row-main"><b>${esc(p.nr) || '<i class="muted">ohne Nr.</i>'}</b>
        <span class="small muted">${time(p.ts)}${p.team ? ' · Team ' + esc(p.team) : ''}${fl ? ' · ' + esc(fl) : ''}${p.note ? ' · ' + esc(p.note) : ''}</span>
        ${hist ? `<span class="small">Nachsichtung: ${esc(hist)}</span>` : ''}</span>
      <span class="row-btns"><button class="ghost sm" data-re="${p.id}">Nach­sichten</button>
      <button class="ghost sm" data-del="${p.id}" aria-label="Eintrag löschen">✕</button></span>
    </li>`;
  }).join('');
  render(`
    <section class="stack">
      <div class="totals">
        <div class="t r-rot"><b>${t.I}</b>SK I</div><div class="t r-gelb"><b>${t.II}</b>SK II</div>
        <div class="t r-gruen"><b>${t.III}</b>SK III</div><div class="t r-schwarz"><b>${t.EX}</b>Tot</div>
      </div>
      <p class="small">Gesamt ${t.all} · ${gl('TP')} ${t.tp} · Kind ${t.kind} · ${gl('SHT')} ${t.sht} · Schwanger ${t.schwanger} · ${gl('Verbr.')} ${t.verbr}</p>
      <div class="row2"><button class="big" id="copy">Rückmeldung kopieren</button><button class="big" id="csv">CSV exportieren</button></div>
      <div class="row2"><button class="big" data-go="senden">${QR_ICON} Liste senden</button><button class="big" id="collect">${QR_ICON} Listen einsammeln</button></div>
      <p id="mergeMsg" class="banner" role="status" hidden></p>
      <textarea id="report" class="report" rows="4" readonly hidden></textarea>
      <ul class="list">${rows || '<li class="muted">Noch keine Einträge.</li>'}</ul>
      <button class="big primary" id="new">Patient sichten</button>
    </section>`, 'Vorsichtungsliste');
  on('#new', 'click', () => startFlow());
  bindGo();
  on('#collect', 'click', collectLists);
  on('[data-re]', 'click', (e) => startFlow({ recheckId: e.currentTarget.dataset.re }));
  on('[data-del]', 'click', (e) => {
    if (!armed(e.currentTarget, 'Löschen?')) return;
    db.patients = db.patients.filter((p) => p.id !== e.currentTarget.dataset.del);
    save(); viewList();
  });
  on('#copy', 'click', async (e) => {
    const txt = reportText();
    const out = $view.querySelector('#report'); out.hidden = false; out.value = txt;
    try { await navigator.clipboard.writeText(txt); e.currentTarget.textContent = 'Kopiert ✓'; } catch { out.select(); }
  });
  on('#csv', 'click', () => {
    const head = ['Zeit', 'Patientennummer', 'SK', ...FLAGS.map(([, l]) => l), 'Maßnahmen', 'Nachsichtungen', 'Bemerkung'];
    const q = (v) => `"${String(v).replace(/"/g, '""')}"`;
    const lines = db.patients.map((p) => [new Date(p.ts).toISOString(), p.nr, CATEGORIES[p.sk].label, ...FLAGS.map(([k]) => (p[k] ? 'x' : '')),
      (p.actions || []).join('; '), (p.history || []).map((h) => `${new Date(h.ts).toISOString()} ${CATEGORIES[h.from].label}->${CATEGORIES[h.sk].label}`).join('; '), p.note].map(q).join(';'));
    const blob = new Blob(['﻿' + [head.map(q).join(';'), ...lines].join('\r\n')], { type: 'text/csv' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `vorsichtung_${new Date().toISOString().slice(0, 16).replace(/[:T]/g, '-')}.csv`;
    a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  });
}

// ---------- Listen zusammenführen ----------
async function collectLists() {
  const c = collector(); const done = [];
  await scanQr('Listen einsammeln', { manual: false, onCode: (v) => {
    let r;
    try { r = c.add(v); } catch { return { msg: 'Code nicht lesbar – bitte erneut scannen.' }; }
    if (r.status === 'fremd') return { msg: 'Kein Listen-Code. Am anderen Gerät „Liste senden“ öffnen.' };
    if (!r.list) return { msg: `Teil ${r.got} von ${r.n} gelesen – weiter auf das andere Gerät halten …` };
    const m = mergeInto(db, r.list); save();
    done.push(`Team ${r.list.team || '?'}: ${m.neu} neu, ${m.aktualisiert} aktualisiert, ${m.unveraendert} unverändert`
      + (m.vakDoppelt.length ? `; doppelte VAK zusammengeführt: ${m.vakDoppelt.join(', ')}` : ''));
    return { msg: `✓ ${done.at(-1)}. Nächstes Gerät scannen oder „Fertig“.` };
  } });
  viewList();
  if (done.length) { const el = $view.querySelector('#mergeMsg'); el.hidden = false; el.textContent = 'Übernommen – ' + done.join(' · '); }
}
let sendGen = 0;
async function viewSend() {
  const gen = ++sendGen;
  const parts = encodeList(db);
  render(`<section class="stack center">
      <p>Am Sammelgerät <b>Vorsichtungsliste → Listen einsammeln</b> öffnen und auf diesen Bildschirm richten.</p>
      <div id="qrbox" class="qrbox"></div>
      <p><b id="part"></b> · ${db.patients.length} Einträge${db.meta.team ? ' · Team ' + esc(db.meta.team) : ''}</p>
      ${parts.length > 1 ? '<p class="small muted">Die Teile wechseln automatisch. Bildschirm ruhig halten, bis alle gelesen sind.</p><div class="row3"><button class="big" id="prev">‹ Teil</button><button class="big" id="pause">Pause</button><button class="big" id="next">Teil ›</button></div>' : ''}
      <button class="big" data-go="liste">Zurück zur Liste</button>
    </section>`, 'Liste senden');
  bindGo();
  const svgs = await Promise.all(parts.map((t) => qrSvg(t, 300, 'L')));
  let i = 0; let paused = false;
  const show = () => { const box = $view.querySelector('#qrbox'); if (!box || gen !== sendGen) return false; box.innerHTML = svgs[i]; $view.querySelector('#part').textContent = `Teil ${i + 1} von ${parts.length}`; return true; };
  show();
  on('#prev', 'click', () => { i = (i - 1 + parts.length) % parts.length; show(); });
  on('#next', 'click', () => { i = (i + 1) % parts.length; show(); });
  on('#pause', 'click', (e) => { paused = !paused; e.currentTarget.textContent = paused ? 'Weiter' : 'Pause'; });
  if (parts.length > 1) {
    const tick = () => { if (!paused) i = (i + 1) % parts.length; if (show()) setTimeout(tick, 1200); };
    setTimeout(tick, 1200);
  }
}

// ---------- Ablauf Ersteinschätzung ----------
function viewLookup() {
  const done = read(LKEY, {});
  const check = (c) => `<section class="card lookup" data-id="${c.id}">
      <h3>${esc(c.title)} <span class="small muted" data-n></span></h3>
      ${c.intro ? `<p class="small">${esc(c.intro)}</p>` : ''}
      <ul class="chklist">${c.items.map((it, i) => `<li><label><input type="checkbox" data-i="${i}" ${(done[c.id] || []).includes(i) ? 'checked' : ''}> <span>${esc(it)}</span></label></li>`).join('')}</ul>
      ${c.ref ? `<p class="small muted">Quelle: ${esc(c.ref)}</p>` : ''}
    </section>`;
  const info = (c) => `<details class="info"><summary><b>${esc(c.title)}</b></summary>
      ${c.paras.map((p) => `<p class="small">${esc(p)}</p>`).join('')}
      <p class="small muted">Quelle: ${esc(c.ref)}</p>
    </details>`;
  render(`<section class="stack">
      ${FLOW.map((c) => (c.type === 'info' ? info(c) : check(c))).join('')}
      <button class="big" data-go="sichten">Vorsichtung starten</button>
      <button type="button" class="ghost sm" data-reset="flow">Häkchen im Ablauf zurücksetzen</button>
      <details class="info"><summary><b>${esc(TASCHE.title)}</b></summary>${check(TASCHE)}
        <button type="button" class="ghost sm" data-reset="tasche">Häkchen Tasche zurücksetzen</button></details>
      <p class="small muted">Erklärungen und Checklisten wörtlich aus der MAN-RL-Anlage „Ersteinschätzung – Vorsichtung – Kennzeichnung – Registrierung“ (StMI, Januar 2025), Überschriften der Erklärungen zusammengefasst. Häkchen bleiben auf dem Gerät gespeichert.</p>
    </section>`, 'Ablauf');
  bindGo();
  const cards = [...$view.querySelectorAll('.lookup')];
  const count = (d) => { const b = d.querySelectorAll('input:checked').length, n = d.querySelectorAll('input').length; d.querySelector('[data-n]').textContent = b ? `${b}/${n}` : ''; };
  const store = (d) => { done[d.dataset.id] = [...d.querySelectorAll('input:checked')].map((x) => +x.dataset.i); write(LKEY, done); count(d); };
  cards.forEach((d) => { count(d); d.addEventListener('change', () => store(d)); });
  $view.querySelectorAll('[data-reset]').forEach((b) => { b.onclick = () => {
    cards.filter((d) => (b.dataset.reset === 'tasche') === (d.dataset.id === 'tasche')).forEach((d) => { d.querySelectorAll('input').forEach((x) => { x.checked = false; }); store(d); });
  }; });
}

// ---------- Glossar ----------
function viewGlossary() {
  render(`
    <section class="stack">
      <input id="q" type="search" placeholder="Begriff suchen …" aria-label="Glossar durchsuchen" autocomplete="off">
      <dl class="gloss">${GLOSSARY.map((g) => `<div data-t="${esc((g.term + ' ' + g.text).toLowerCase())}"><dt>${esc(g.term)}</dt><dd>${esc(g.text)}</dd></div>`).join('')}</dl>
      <p class="small muted">Tipp: Unterstrichene Begriffe in der App lassen sich antippen.</p>
    </section>`, 'Glossar');
  on('#q', 'input', (e) => {
    const v = e.target.value.trim().toLowerCase();
    $view.querySelectorAll('.gloss > div').forEach((d) => { d.hidden = v && !d.dataset.t.includes(v); });
  });
}

// ---------- Quellen ----------
function viewSources() {
  const item = (s) => `<li class="src">
      <b>${esc(s.title)}</b>
      <span class="small">${esc(s.by)} · ${esc(s.date)}</span>
      <span class="small muted">Verwendet für: ${esc(s.use)}</span>
      <a class="small" href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.urlNote || 'Dokument öffnen')}</a>
    </li>`;
  render(`
    <section class="stack">
      <p class="small">Diese App setzt die <b>${esc(VERSION)}</b> um. Fragetexte und Reihenfolge entsprechen der Checkliste Vorsichtung MAN Bayern.</p>
      <h2 class="h">Verbindliche Grundlagen</h2>
      <ul class="srcs">${SOURCES.filter((s) => s.role === 'verbindlich').map(item).join('')}</ul>
      <h2 class="h">Ergänzende Quellen</h2>
      <ul class="srcs">${SOURCES.filter((s) => s.role !== 'verbindlich').map(item).join('')}</ul>
      <h2 class="h">Hinweise</h2>
      <ul class="small notes">
        <li>Die App ersetzt keine Ausbildung und keine Weisung von Einsatzleitung oder ÄLRD.</li>
        <li>Die Altersgrenze „Kind“ soll laut MAN-RL regional festgelegt werden; die Checkliste nennt für die Atemfrequenz „Kind unter 10 Jahre“.</li>
        <li>Die Trainingsfälle sind Übungsbeispiele und keine amtlichen Fallbeschreibungen.</li>
        <li>Alle Daten bleiben ausschließlich auf diesem Gerät.</li>
        <li>Verwendete Bibliotheken: jsQR (Apache-2.0), qrcode-generator (MIT).</li>
      </ul>
      <button class="big" data-go="start">Zurück</button>
    </section>`, 'Quellen');
  bindGo();
}

// ---------- Start ----------
updateCounter();
route_();
preloadScanner();
try { navigator.storage?.persist?.(); } catch { /* optional */ }
if ('serviceWorker' in navigator) {
  // Neue Version im Hintergrund geladen: Hinweis statt automatischem Neuladen (könnte eine laufende Sichtung unterbrechen).
  const hadSw = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!hadSw || document.querySelector('.update')) return;
    const b = document.createElement('button');
    b.className = 'update'; b.textContent = 'Neue Version verfügbar – tippen zum Neuladen';
    b.onclick = () => location.reload();
    document.body.append(b);
  });
  // Auch beim Zurückholen aus dem Hintergrund nach Updates sehen: Eine installierte App wird oft nur fortgesetzt, nicht neu gestartet.
  navigator.serviceWorker.register('sw.js').then((r) => {
    const check = () => { if (navigator.onLine) r.update().catch(() => {}); };
    check();
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') check(); });
    setInterval(check, 30 * 60 * 1000);
  }).catch(() => {});
}
