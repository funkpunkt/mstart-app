// Glossar: Begriffe und Abkürzungen. `match` = Schreibweisen, die im Text antippbar werden.
export const GLOSSARY = [
  { term: 'mSTaRT', match: ['mSTaRT'], text: 'modified Simple Triage and Rapid Treatment: Vorsichtungsverfahren, um bei vielen Patienten schnell die vital Bedrohten zu finden. In Bayern gilt das „Modell Bayern 2025“.' },
  { term: 'MANV / MAN', match: ['MANV', 'MAN'], text: 'Massenanfall von Verletzten bzw. Massenanfall von Patienten und betroffenen Personen: mehr Patienten, als die Kräfte vor Ort regulär versorgen können.' },
  { term: 'MAN-RL', match: ['MAN-RL'], text: 'Bayerische Richtlinie zur Bewältigung von Ereignissen mit einem Massenanfall von Patienten (StMI, Januar 2025). Regelt Vorsichtung, Kennzeichnung und Registrierung.' },
  { term: 'Vorsichtung', match: ['Vorsichtung'], text: 'Erste, vorläufige Einteilung durch geschulte nichtärztliche Kräfte. Ziel: „Finde die Roten – verhindere vermeidbare Todesfälle!“ Später folgt die ärztliche Sichtung.' },
  { term: 'SK', match: ['SK'], text: 'Sichtungskategorie. SK I rot = Sofortbehandlung, SK II gelb = dringliche Behandlung, SK III grün = nicht dringliche Behandlung, SK IV blau = palliative Versorgung (nur ärztlich), EX schwarz = verstorben.' },
  { term: 'TP', match: ['TP'], text: 'Transportpriorität: Patient muss bevorzugt in eine Klinik, z. B. bei Verdacht auf schwere, blutungsgefährdete Bauch- oder Brustverletzung oder schwerem SHT. Kennzeichnung mit rundem orangenem „TP“-Aufkleber.' },
  { term: 'SHT', match: ['SHT'], text: 'Schädel-Hirn-Trauma: Verletzung des Kopfes mit Beteiligung des Gehirns.' },
  { term: 'Verbr.', match: ['Verbr.'], text: 'Verbrennung: Spalte in der Vorsichtungsliste, damit Brandverletzte gezielt in geeignete Kliniken verteilt werden können.' },
  { term: 'VAK', match: ['VAK'], text: 'Verletztenanhängekarte („Anhängekarte für Verletzte/Kranke“ des DRK). Trägt Patientennummer und QR-Code, Farbkärtchen zeigen die SK.' },
  { term: 'Patientennummer', match: ['Patientennummer'], text: 'Bayernweit eindeutig: Kfz-Kennzeichen der Kreisverwaltungsbehörde + vier Ziffern, Format „XX ZZZZ“, z. B. „RO 1244“. Die Nummernkreise teilt der Zweckverband (ZRF) den Organisationen zu.' },
  { term: 'LbEL', match: ['LbEL'], text: 'Lebensbedrohliche Einsatzlage, z. B. Amok- oder Terrorlage. Eigenschutz geht vor: Vorgaben der Polizei zu sicheren Bereichen beachten.' },
  { term: 'LSM', match: ['LSM'], text: 'Lebensrettende Sofortmaßnahmen während der Vorsichtung: nur Atemwege freihalten (Seitenlage, Wendltubus) und lebensbedrohliche Blutungen stillen (Tourniquet, Druck).' },
  { term: 'Tourniquet', match: ['Tourniquet'], text: 'Abbindesystem zur Stillung lebensbedrohlicher Blutungen an Armen oder Beinen. Bei Blutungen am Rumpf stattdessen Umstehende zum Abdrücken anleiten.' },
  { term: 'Wendltubus', match: ['Wendltubus', 'Wendl-Tubus'], text: 'Weicher Schlauch, der durch die Nase in den Rachen geschoben wird und die Atemwege offenhält. In der MAN-RL ausdrücklich empfohlen; Guedeltubus kann Erbrechen auslösen.' },
  { term: 'Stridor', match: ['Stridor'], text: 'Pfeifendes oder ziehendes Atemgeräusch durch Einengung der oberen Atemwege, z. B. nach Einatmen heißer Gase (Inhalationstrauma).' },
  { term: 'Inhalationstrauma', match: ['Inhalationstrauma'], text: 'Schädigung der Atemwege durch eingeatmeten Rauch, heiße Gase oder Reizstoffe.' },
  { term: 'Kapilläre Füllungszeit', match: ['kapilläre Füllungszeit', 'Füllungszeit', 'KFZ'], text: 'Rekapillarisierungszeit: Fingernagel oder Stirn kurz drücken, loslassen. Dauert das Wiederrosigwerden länger als 2 s, ist der Kreislauf gestört.' },
  { term: 'Radialispuls', match: ['Puls am Handgelenk'], text: 'Puls an der Speichenarterie am Handgelenk (Daumenseite). Fehlt er, ist der Blutdruck vermutlich stark erniedrigt.' },
  { term: 'xABCDE', match: ['xABCDE'], text: 'Untersuchungsreihenfolge: x = kritische Blutung, A = Atemweg, B = Atmung, C = Kreislauf, D = neurologischer Zustand, E = Erweiterte Untersuchung/Umgebung.' },
  { term: 'Sammelstelle', match: ['Sammelstelle'], text: 'Ort, an den gehfähige Patienten (SK III) geschickt werden. Sie werden dort später gekennzeichnet und registriert.' },
  { term: 'Flatterband', match: ['Flatterband'], text: 'Zusätzliche Fernkennzeichnung: rot-weiß an der obenliegenden Extremität bei SK I, schwarz-weiß bei Toten. Kein gelb-schwarzes Band (Verwechslung mit SK II).' },
  { term: 'ÄLRD', match: ['ÄLRD'], text: 'Ärztlicher Leiter Rettungsdienst: verantwortet die medizinischen Vorgaben im Rettungsdienstbereich.' },
  { term: 'LNA / OrgL', match: ['LNA', 'OrgL'], text: 'Leitender Notarzt / Organisatorischer Leiter Rettungsdienst: bilden zusammen die Sanitätseinsatzleitung (SanEL).' },
  { term: 'CBRN', match: ['CBRN'], text: 'Chemische, biologische, radiologische und nukleare Gefahren. Hinweise: ungewöhnlicher Geruch (Knoblauch, Senf, Heu, Bittermandel, Chlor) oder mehrere Vergiftete.' },
];

// Text sicher escapen und bekannte Begriffe antippbar machen.
const escG = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const ENTRIES = GLOSSARY.flatMap((g, i) => g.match.map((m) => [m, i])).sort((a, b) => b[0].length - a[0].length);
const RE = new RegExp(`(^|[^\\wÄÖÜäöüß-])(${ENTRIES.map(([m]) => m.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})(?![\\wÄÖÜäöüß])`, 'g');
export function gl(text) {
  return escG(text).replace(RE, (all, pre, m) => {
    const hit = ENTRIES.find(([x]) => x === m);
    return `${pre}<button type="button" class="gl" data-gl="${hit[1]}">${m}</button>`;
  });
}

// Eine Erklärung als kleine Einblendung zeigen (wird per Ereignis-Delegation ausgelöst).
export function attachGlossary(root) {
  root.addEventListener('click', (e) => {
    const b = e.target.closest('[data-gl]');
    const old = document.querySelector('.gl-pop');
    if (old) old.remove();
    if (!b) return;
    e.preventDefault(); e.stopPropagation();
    const g = GLOSSARY[+b.dataset.gl];
    const pop = document.createElement('div');
    pop.className = 'gl-pop'; pop.setAttribute('role', 'note');
    pop.innerHTML = `<b>${escG(g.term)}</b><span>${escG(g.text)}</span>`;
    document.body.append(pop);
    const r = b.getBoundingClientRect();
    const top = r.bottom + 6 + pop.offsetHeight > innerHeight ? r.top - pop.offsetHeight - 6 : r.bottom + 6;
    pop.style.top = `${Math.max(8, top)}px`;
    pop.addEventListener('click', () => pop.remove());
  }, true);
}
