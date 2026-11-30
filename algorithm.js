// mSTaRT – Modell Bayern 2025
// Grundlage: „Checkliste Vorsichtung MAN Bayern“, AG 7 des Rettungsdienstausschusses Bayern,
// Version 1.0 vom 30.04.2025 (Seite 19 der Empfehlung 01/07-2025 vom 23.07.2025),
// sowie MAN-RL Anlage „Ersteinschätzung – Vorsichtung – Kennzeichnung – Registrierung“ (StMI, Jan. 2025).
// Fragetexte wörtlich aus der Checkliste. Änderungen nur mit Quellenangabe (siehe docs/KONZEPT.md).

export const VERSION = 'mSTaRT Modell Bayern 2025 (Checkliste V1.0, 30.04.2025)';

export const CATEGORIES = {
  I:   { id: 'I',   label: 'SK I',   color: 'rot',     name: 'Sofortbehandlung',          desc: 'vital bedroht' },
  II:  { id: 'II',  label: 'SK II',  color: 'gelb',    name: 'Dringliche Behandlung',     desc: 'schwer verletzt / erkrankt' },
  III: { id: 'III', label: 'SK III', color: 'gruen',   name: 'Nicht dringliche Behandlung', desc: 'leicht verletzt / erkrankt' },
  EX:  { id: 'EX',  label: 'Tot',    color: 'schwarz', name: 'Tödliche Verletzung',       desc: 'mit dem Leben nicht vereinbare Verletzung' },
};

// Kennzeichnung im Rahmen der Vorsichtung (MAN-RL Anlage, Abschnitt 3.1)
export const MARKING = {
  I:   ['Erst Nummer in Vorsichtungsliste schreiben, dann Karte umhängen.', 'VAK rot (SK I) komplett stecken.', 'Rot-weißes Flatterband an obenliegender Extremität.'],
  II:  ['Erst Nummer in Vorsichtungsliste schreiben, dann Karte umhängen.', 'VAK gelb (SK II) komplett stecken.'],
  III: ['Zur Sammelstelle schicken (z. B. SK-III-Sammelstelle).', 'Zunächst ohne Kennzeichnung – VAK grün, sobald Ressourcen vorhanden.'],
  EX:  ['Schwarz-weißes Flatterband (kein gelb-schwarzes!).', 'Todesfeststellung durch Arzt. In Auffindesituation belassen.'],
};

// Schritte der Checkliste. Die Bearbeitung endet, sobald ein Punkt mit Ergebnis zutrifft.
// yes/no: Ziel = Kategorie-ID oder 'next'. action: Sofortmaßnahme bei „ja“.
export const STEPS = [
  {
    id: 'sicher', tag: '!',
    q: 'Kann ich sicher sichten?',
    hint: 'Achtung bei: LbEL, Geruch nach Knoblauch, Senf, Heu, Bittermandel, Chlor und/oder mehr als einem Vergifteten!',
    yesLabel: 'Ja, sicher', noLabel: 'Nein',
    yes: 'next', no: 'ABBRUCH',
  },
  {
    id: 'gehfaehig',
    q: 'Patient gehfähig?', hint: 'Zur Sammelstelle schicken.',
    yesLabel: 'Gehfähig', noLabel: 'Nicht gehfähig',
    yes: 'III', no: 'next',
  },
  {
    id: 'toedlich',
    q: 'Tödliche Verletzung?',
    hint: 'Nur: vollständige Abtrennung des Kopfes (Dekapitation, Enthirnung) oder Durchtrennung des Körpers mit offensichtlicher schwerwiegender Verletzung der inneren Organe im Brust- bzw. Bauchbereich.',
    yesLabel: 'Ja', noLabel: 'Nein',
    yes: 'EX', no: 'next',
  },
  {
    id: 'blutung', tag: 'C',
    q: 'Kritische Blutung?',
    action: 'Tourniquet anlegen, ggf. Druck durch Helfer',
    yesLabel: 'Ja', noLabel: 'Nein',
    yes: 'ACTION_NEXT', no: 'next',
  },
  {
    id: 'atemwege', tag: 'A',
    q: 'Offenhalten der Atemwege erforderlich?',
    action: 'Wendltubus oder Seitenlage!',
    yesLabel: 'Ja', noLabel: 'Nein',
    yes: 'I', no: 'next',
  },
  {
    id: 'stridor', tag: 'A',
    q: 'Inhalationstrauma mit Stridor?',
    yesLabel: 'Ja', noLabel: 'Nein',
    yes: 'I', no: 'next',
  },
  {
    id: 'af', tag: 'B',
    q: 'Atemfrequenz < 10 oder > 30/min?',
    qKind: 'Atemfrequenz Kind unter 10 Jahre < 15 oder > 45/min?',
    yesLabel: 'Ja', noLabel: 'Nein',
    yes: 'I', no: 'next',
  },
  {
    id: 'puls', tag: 'C',
    q: 'Fehlender Puls am Handgelenk ODER kapilläre Füllungszeit > 2 s?',
    yesLabel: 'Kein Puls / > 2 s', noLabel: 'Puls da',
    yes: 'I', no: 'next',
  },
  {
    id: 'kommando', tag: 'D',
    q: 'Kann Kommando „Heben Sie den Arm“ nicht ausführen?',
    yesLabel: 'Führt NICHT aus', noLabel: 'Führt aus',
    yes: 'I', no: 'II',
  },
];

// Reine Logik: wertet eine Antwortfolge aus. answers: Array von true/false in Schrittreihenfolge.
// Rückgabe: { done, result, stepIndex, actions }
export function evaluate(answers) {
  const actions = [];
  let i = 0;
  for (const a of answers) {
    const s = STEPS[i];
    if (!s) break;
    const t = a ? s.yes : s.no;
    if (a && s.action) actions.push(s.action);
    if (t === 'next' || t === 'ACTION_NEXT') { i++; continue; }
    return { done: true, result: t, stepIndex: i, actions };
  }
  return { done: false, result: null, stepIndex: i, actions };
}
