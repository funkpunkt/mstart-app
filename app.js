import { STEPS, CATEGORIES, MARKING, VERSION, evaluate } from './algorithm.js';
export const APP_VERSION = '0.1.0';
import { SOURCES } from './sources.js';

const KEY = 'mstart.v1';
const $view = document.getElementById('view');
const $title = document.getElementById('title');
const $counter = document.getElementById('counter');

// ---------- Speicher ----------
function load() {
  try { return JSON.parse(localStorage.getItem(KEY)) || null; } catch { return null; }
}
let db = load() || { meta: { abschnitt: '', team: '', prefix: '' }, patients: [] };
function save() {
  try { localStorage.setItem(KEY, JSON.stringify(db)); } catch { /* voll/privat – Daten bleiben im Speicher */ }
  updateCounter();
}

// ---------- Hilfen ----------
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const time = (ts) => new Date(ts).toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' });
const FLAGS = [['tp', 'TP'], ['kind', 'Kind'], ['sht', 'SHT'], ['schwanger', 'Schwanger'], ['verbr', 'Verbr.']];

function totals() {
  const t = { all: db.patients.length, I: 0, II: 0, III: 0, EX: 0, tp: 0, kind: 0, sht: 0, schwanger: 0, verbr: 0 };
  for (const p of db.patients) {
    t[p.sk]++;
    for (const [k] of FLAGS) if (p[k]) t[k]++;
  }
  return t;
}
function updateCounter() {
  const t = totals();
  $counter.innerHTML = t.all
    ? `<span class="c-I">${t.I}</span><span class="c-II">${t.II}</span><span class="c-III">${t.III}</span>`
    : '';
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
// Zweimal tippen zum Bestätigen (keine Browser-Dialoge, funktioniert überall)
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

function route_() {
  const r = location.hash.slice(1) || 'start';
  keepAwake(r === 'sichten');
  if (r === 'sichten') return viewFlow();
  if (r === 'liste') return viewList();
  if (r === 'quellen') return viewSources();
  if (r === 'einsatz') return viewSetup();
  return viewHome();
}

// ---------- Start ----------
function viewHome() {
  const t = totals();
  render(`
    <section class="stack">
      <button class="big primary" id="new">Patient sichten</button>
      <button class="big" data-go="liste">Vorsichtungsliste <span class="pill">${t.all}</span></button>
      <button class="big" data-go="einsatz">Einsatzdaten</button>
      <button class="big ghost" data-go="quellen">Quellen &amp; Hinweise</button>
      <p class="small muted">App v${APP_VERSION} · ${esc(VERSION)}<br>Abschnitt: ${esc(db.meta.abschnitt) || '–'} · Team: ${esc(db.meta.team) || '–'}</p>
      ${installHint()}
      <p class="small warn">Hilfsmittel für geschulte Einsatzkräfte. Maßgeblich sind die gültige MAN-RL und die Vorgaben des ÄLRD.</p>
    </section>`, 'mSTaRT Vorsichtung');
  on('#new', 'click', startFlow);
  on('[data-go]', 'click', (e) => go(e.currentTarget.dataset.go));
}

function installHint() {
  const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
  if (standalone) return '';
  const ios = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  return `<details class="small hintbox"><summary>App installieren (offline nutzbar)</summary>
    ${ios
      ? '<p>In Safari unten auf <b>Teilen</b> (Quadrat mit Pfeil) tippen → <b>Zum Home-Bildschirm</b>. Danach immer über das Symbol auf dem Home-Bildschirm öffnen.</p>'
      : '<p>Im Browser-Menü (⋮) <b>App installieren</b> bzw. <b>Zum Startbildschirm hinzufügen</b> wählen.</p>'}
    <p>Vor dem Einsatz einmal mit Internet öffnen – danach funktioniert die App ohne Netz.</p></details>`;
}

// ---------- Einsatzdaten ----------
function viewSetup() {
  render(`
    <form class="stack" id="f">
      <label>Sichtungsabschnitt<input name="abschnitt" value="${esc(db.meta.abschnitt)}" autocomplete="off"></label>
      <label>Team<input name="team" value="${esc(db.meta.team)}" autocomplete="off"></label>
      <label>Kennzeichen-Präfix für Patientennummer (z. B. RO)
        <input name="prefix" value="${esc(db.meta.prefix)}" maxlength="3" autocapitalize="characters" autocomplete="off"></label>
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
    db = { meta: { abschnitt: '', team: '', prefix: db.meta.prefix }, patients: [] };
    save(); go('start');
  });
}

// ---------- Sichtungsablauf ----------
let flow = null; // { answers: [], kind: bool, pendingAction: string|null }
function startFlow() { flow = { answers: [], kind: false, pendingAction: null }; go('sichten'); }

function viewFlow() {
  if (!flow) return startFlow();
  const ev = evaluate(flow.answers);
  if (ev.done) return ev.result === 'ABBRUCH' ? viewAbort() : viewResult(ev);
  if (flow.pendingAction) return viewAction();
  const s = STEPS[ev.stepIndex];
  const q = flow.kind && s.qKind ? s.qKind : s.q;
  const done = ev.actions.map((a) => `<li>✓ ${esc(a)}</li>`).join('');
  render(`
    <div class="flow">
      <div class="flow-top">
        <button class="ghost sm" id="back" ${flow.answers.length ? '' : 'disabled'}>‹ Zurück</button>
        <span class="muted small">Schritt ${ev.stepIndex + 1}/${STEPS.length}</span>
        <label class="toggle"><input type="checkbox" id="kind" ${flow.kind ? 'checked' : ''}> Kind &lt; 10 J.</label>
      </div>
      ${done ? `<ul class="done">${done}</ul>` : ''}
      <div class="q">
        ${s.tag ? `<span class="tag tag-${esc(s.tag)}">${esc(s.tag)}</span>` : ''}
        <h2>${esc(q)}</h2>
        ${s.hint ? `<p class="hint">${esc(s.hint)}</p>` : ''}
        ${s.action ? `<p class="act">Bei Ja: ${esc(s.action)}</p>` : ''}
      </div>
      <div class="answers">
        <button class="ans yes" id="yes">${esc(s.yesLabel)}</button>
        <button class="ans no" id="no">${esc(s.noLabel)}</button>
      </div>
    </div>`, 'Sichten');
  on('#yes', 'click', () => answer(true));
  on('#no', 'click', () => answer(false));
  on('#back', 'click', back);
  on('#kind', 'change', (e) => { flow.kind = e.target.checked; viewFlow(); });
}
function answer(a) {
  const s = STEPS[evaluate(flow.answers).stepIndex];
  flow.answers.push(a);
  if (a && s.yes === 'ACTION_NEXT') flow.pendingAction = s.action;
  viewFlow();
}
function back() {
  if (flow.pendingAction) flow.pendingAction = null;
  else flow.answers.pop();
  viewFlow();
}
function viewAction() {
  render(`
    <div class="flow">
      <div class="flow-top"><button class="ghost sm" id="back">‹ Zurück</button></div>
      <div class="q action-box">
        <span class="tag tag-C">C</span>
        <h2>${esc(flow.pendingAction)}</h2>
        <p class="hint">Danach Checkliste fortsetzen.</p>
      </div>
      <div class="answers"><button class="ans yes" id="ok">Erledigt – weiter</button></div>
    </div>`, 'Sofortmaßnahme');
  on('#ok', 'click', () => { flow.pendingAction = null; viewFlow(); });
  on('#back', 'click', back);
}
function viewAbort() {
  render(`
    <div class="flow">
      <div class="q result r-abort">
        <h2>Nicht sichten!</h2>
        <p>Eigenschutz beachten. Gefahr (z. B. LbEL, CBRN-Hinweise) an Einsatzleitung melden.</p>
      </div>
      <div class="answers">
        <button class="ans no" id="back">‹ Zurück</button>
        <button class="ans" id="home">Abbrechen</button>
      </div>
    </div>`, 'Abbruch');
  on('#back', 'click', back);
  on('#home', 'click', () => { flow = null; go('start'); });
}

function viewResult(ev) {
  const c = CATEGORIES[ev.result];
  const marks = MARKING[ev.result].map((m) => `<li>${esc(m)}</li>`).join('');
  const acts = ev.actions.map((a) => `<li>✓ ${esc(a)}</li>`).join('');
  const reason = STEPS[ev.stepIndex];
  const pre = db.meta.prefix ? db.meta.prefix + ' ' : '';
  render(`
    <form class="flow result-form" id="f">
      <div class="result r-${c.color}">
        <div class="r-label">${esc(c.label)}</div>
        <div class="r-name">${esc(c.name)}</div>
        <div class="r-why">wegen: ${esc(flow.kind && reason.qKind ? reason.qKind : reason.q)}</div>
      </div>
      ${acts ? `<ul class="done">${acts}</ul>` : ''}
      <ul class="marks">${marks}</ul>
      <label>Patientennummer (VAK)
        <input name="nr" value="${esc(pre)}" autocomplete="off" autocapitalize="characters" inputmode="text"></label>
      <div class="flags">
        ${FLAGS.map(([k, l]) => `<label class="chk"><input type="checkbox" name="${k}" ${k === 'kind' && flow.kind ? 'checked' : ''}> ${l}</label>`).join('')}
      </div>
      <label>Bemerkung<input name="note" autocomplete="off"></label>
      <div class="answers">
        <button class="ans no" type="button" id="back">‹ Korrigieren</button>
        <button class="ans yes" type="submit">Speichern &amp; nächster</button>
      </div>
    </form>`, c.label);
  on('#back', 'click', back);
  on('#f', 'submit', (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    const nr = fd.get('nr').trim();
    const p = { id: Date.now().toString(36), ts: Date.now(), sk: ev.result, nr: nr === pre.trim() ? '' : nr, note: fd.get('note').trim(), actions: ev.actions };
    for (const [k] of FLAGS) p[k] = fd.get(k) === 'on';
    db.patients.push(p);
    save();
    startFlow();
  });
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
    const c = CATEGORIES[p.sk];
    const fl = FLAGS.filter(([k]) => p[k]).map(([, l]) => l).join(', ');
    return `<li class="row">
      <span class="sk r-${c.color}">${esc(c.label)}</span>
      <span class="row-main"><b>${esc(p.nr) || '<i class="muted">ohne Nr.</i>'}</b>
        <span class="small muted">${time(p.ts)}${fl ? ' · ' + esc(fl) : ''}${p.note ? ' · ' + esc(p.note) : ''}</span></span>
      <button class="ghost sm" data-del="${p.id}" aria-label="Eintrag löschen">✕</button>
    </li>`;
  }).join('');
  render(`
    <section class="stack">
      <div class="totals">
        <div class="t r-rot"><b>${t.I}</b>SK I</div>
        <div class="t r-gelb"><b>${t.II}</b>SK II</div>
        <div class="t r-gruen"><b>${t.III}</b>SK III</div>
        <div class="t r-schwarz"><b>${t.EX}</b>Tot</div>
      </div>
      <p class="small">Gesamt ${t.all} · TP ${t.tp} · Kind ${t.kind} · SHT ${t.sht} · Schwanger ${t.schwanger} · Verbr. ${t.verbr}</p>
      <div class="row2">
        <button class="big" id="copy">Rückmeldung kopieren</button>
        <button class="big" id="csv">CSV exportieren</button>
      </div>
      <textarea id="report" class="report" rows="4" readonly hidden></textarea>
      <ul class="list">${rows || '<li class="muted">Noch keine Einträge.</li>'}</ul>
      <button class="big primary" id="new">Patient sichten</button>
    </section>`, 'Vorsichtungsliste');
  on('#new', 'click', startFlow);
  on('[data-del]', 'click', (e) => {
    const id = e.currentTarget.dataset.del;
    if (!armed(e.currentTarget, 'Löschen?')) return;
    db.patients = db.patients.filter((p) => p.id !== id);
    save(); viewList();
  });
  on('#copy', 'click', async (e) => {
    const txt = reportText();
    const out = $view.querySelector('#report'); out.hidden = false; out.value = txt;
    try { await navigator.clipboard.writeText(txt); e.currentTarget.textContent = 'Kopiert ✓'; } catch { out.select(); }
  });
  on('#csv', 'click', () => {
    const head = ['Zeit', 'Patientennummer', 'SK', ...FLAGS.map(([, l]) => l), 'Maßnahmen', 'Bemerkung'];
    const q = (v) => `"${String(v).replace(/"/g, '""')}"`;
    const lines = db.patients.map((p) => [new Date(p.ts).toISOString(), p.nr, CATEGORIES[p.sk].label,
      ...FLAGS.map(([k]) => (p[k] ? 'x' : '')), (p.actions || []).join('; '), p.note].map(q).join(';'));
    const blob = new Blob(['﻿' + [head.map(q).join(';'), ...lines].join('\r\n')], { type: 'text/csv' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `vorsichtung_${new Date().toISOString().slice(0, 16).replace(/[:T]/g, '-')}.csv`;
    a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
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
        <li>Alle Daten bleiben ausschließlich auf diesem Gerät.</li>
      </ul>
      <button class="big" data-go="start">Zurück</button>
    </section>`, 'Quellen');
  on('[data-go]', 'click', (e) => go(e.currentTarget.dataset.go));
}

// ---------- Start ----------
updateCounter();
route_();
try { navigator.storage?.persist?.(); } catch { /* optional */ }
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
