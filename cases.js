// Trainingsfälle. Das erwartete Ergebnis wird NICHT von Hand gepflegt, sondern aus den Befunden
// mit derselben Logik wie im Einsatz berechnet (expectedAnswers/evaluate) – so bleiben Fälle und Algorithmus konsistent.
// Befunde f: sicher, gehfaehig, toedlich, blutung, atemwege (Offenhalten nötig), stridor,
//            af (/min), puls (Radialispuls tastbar), kfz (s), kommando (befolgt „Heben Sie den Arm“)
import { STEPS, evaluate } from './algorithm.js';

const base = { sicher: true, gehfaehig: false, toedlich: false, blutung: false, atemwege: false, stridor: false, af: 18, puls: true, kfz: 1.5, kommando: true };
const C = (id, title, scene, f, note = '', kind = false, alter = '') => ({ id, title, scene, f: { ...base, ...f }, note, kind, alter });

export const CASES = [
  C('01', 'Fußgänger mit Prellungen', 'Mann, ca. 40 J., steht neben dem Bus, hält sich den Arm, schimpft laut.', { gehfaehig: true, af: 20 }, 'Gehfähig → sofort SK III, keine weiteren Fragen. Zur Sammelstelle schicken.'),
  C('02', 'Unterschenkelfraktur', 'Frau, ca. 30 J., sitzt am Boden, Bein sichtbar fehlgestellt, kann nicht aufstehen. Ansprechbar, blass, wirkt ängstlich.', { af: 22, kfz: 1.5 }, 'Nicht gehfähig, aber alle Vitalfragen unauffällig → SK II.'),
  C('03', 'Spritzende Oberschenkelblutung', 'Mann, ca. 25 J., liegt, Hose am Oberschenkel blutdurchtränkt, Blut spritzt pulsierend. Spricht.', { blutung: true, af: 24, puls: true, kfz: 2 }, 'Kritische Blutung → Tourniquet, dann weiter prüfen. Nach Blutstillung unauffällig → SK II. Die Blutung allein vergibt keine Kategorie.'),
  C('04', 'Blutung mit Schock', 'Frau, ca. 50 J., liegt, Unterarm stark blutend, wirkt verwirrt, kaltschweißig.', { blutung: true, af: 28, puls: false, kfz: 4 }, 'Tourniquet, weiter prüfen: kein Puls am Handgelenk → SK I.'),
  C('05', 'Bewusstloser mit Schnarchatmung', 'Mann, ca. 60 J., liegt auf dem Rücken, reagiert nicht, schnarchende Atmung.', { atemwege: true, af: 12, kommando: false }, 'Offenhalten der Atemwege erforderlich → Wendltubus/Seitenlage, SK I.'),
  C('06', 'Rauchgas aus dem Tunnel', 'Frau, ca. 35 J., rußverschmiertes Gesicht, versengte Nasenhaare, heiser, pfeifendes Einatemgeräusch.', { stridor: true, af: 26 }, 'Inhalationstrauma mit Stridor → SK I, auch wenn die übrigen Werte noch gut wirken.'),
  C('07', 'Thoraxtrauma', 'Mann, ca. 45 J., sitzt angelehnt, hält sich die Brust, atmet schnell und flach.', { af: 36 }, 'AF über 30/min → SK I.'),
  C('08', 'AF genau an der Grenze', 'Frau, ca. 20 J., liegt, Rückenschmerzen, atmet etwas schneller.', { af: 30 }, 'AF 30 ist nicht „über 30“ → kein SK I wegen der Atmung. Ergebnis SK II.'),
  C('09', 'Langsame Atmung nach Sturz', 'Älterer Mann, ca. 75 J., liegt, schläfrig, atmet auffallend langsam.', { af: 8, kommando: false }, 'AF unter 10/min → SK I.'),
  C('10', 'Becken eingeklemmt', 'Frau, ca. 40 J., war eingeklemmt, jetzt befreit, sehr blass, kaltschweißig.', { af: 24, puls: false, kfz: 3 }, 'Fehlender Puls am Handgelenk → SK I.'),
  C('11', 'Nur Rekap auffällig', 'Mann, ca. 55 J., liegt, blass, Puls am Handgelenk schwach tastbar.', { af: 22, puls: true, kfz: 3 }, 'Puls tastbar, aber kapilläre Füllungszeit > 2 s → SK I. Die Frage ist ein ODER.'),
  C('12', 'Schädel-Hirn-Trauma', 'Mann, ca. 30 J., liegt, Platzwunde an der Stirn, Augen offen, antwortet nicht sinnvoll.', { af: 18, kommando: false }, 'Kann „Heben Sie den Arm“ nicht ausführen → SK I. Für die Liste: SHT ankreuzen.'),
  C('13', 'Gehörlose Patientin', 'Frau, ca. 50 J., liegt, wirkt orientiert, reagiert nicht auf Zuruf, zeigt auf ihre Ohren.', { af: 16, kommando: true }, 'Kommando per Geste/Zeichen geben. Befolgt sie es, gilt „führt aus“ → SK II. Nicht vorschnell SK I.'),
  C('14', 'Dekapitation', 'Person im Fahrzeugwrack, Kopf vollständig abgetrennt.', { toedlich: true, af: 0, puls: false }, 'Mit dem Leben nicht vereinbar → Tot, schwarz-weißes Flatterband, keine weiteren Fragen.'),
  C('15', 'Atemstillstand ohne tödliche Verletzung', 'Junge Frau, ca. 25 J., liegt regungslos, keine sichtbaren Verletzungen, keine Atembewegung.', { atemwege: true, af: 0, puls: false, kommando: false }, 'Nicht „tödlich verletzt“ im Sinne der MAN-RL. Atemwege freimachen → SK I. Todesfeststellung nur durch Arzt.'),
  C('16', 'Chlorgeruch', 'Industriehalle: stechender Chlorgeruch, mehrere Personen husten und reiben sich die Augen.', { sicher: false, gehfaehig: true }, 'Hinweis auf Gefahrstoff → nicht sichten, Eigenschutz, Lage melden.'),
  C('17', 'Kind, schnelle Atmung', 'Mädchen, ca. 6 J., liegt, weint, Bauchschmerzen nach Gurtverletzung.', { af: 40, kfz: 2 }, 'Kind unter 10 J.: Grenze ist < 15 oder > 45/min. AF 40 ist unauffällig → SK II. Kind ankreuzen.', true, '6 J.'),
  C('18', 'Kind, sehr schnelle Atmung', 'Junge, ca. 4 J., liegt, stöhnt, zieht bei der Atmung ein.', { af: 52 }, 'Kind unter 10 J.: AF über 45/min → SK I.', true, '4 J.'),
  C('19', 'Kind, langsame Atmung', 'Junge, ca. 8 J., liegt, schläfrig nach Kopfanprall.', { af: 13, kommando: false }, 'Kind unter 10 J.: AF unter 15/min → SK I.', true, '8 J.'),
  C('20', 'Jugendlicher läuft herum', 'Jugendlicher, ca. 15 J., läuft verstört umher, Schnittwunden an den Händen.', { gehfaehig: true }, 'Gehfähig → SK III. Altersgrenze für die Kinder-AF ist hier unerheblich.', false, '15 J.'),
  C('21', 'Verbrennung, gehfähig', 'Mann, ca. 35 J., geht auf Sie zu, Brandblasen an beiden Unterarmen, starke Schmerzen.', { gehfaehig: true }, 'Gehfähig → SK III, auch wenn Verbrennungen schmerzhaft aussehen. Ärztliche Sichtung folgt.'),
  C('22', 'Schwangere mit Bauchschmerz', 'Frau, sichtbar schwanger, sitzt, hält sich den Bauch, Puls am Handgelenk kräftig.', { af: 20 }, 'Vitalfragen unauffällig → SK II. Für die Liste: Schwanger ankreuzen.'),
  C('23', 'Blutung am Rumpf', 'Mann, ca. 40 J., liegt, Stichwunde am Bauch, blutet stark, ansprechbar.', { blutung: true, af: 26, puls: true, kfz: 2.5 }, 'Rumpfblutung: Umstehende zum Abdrücken anleiten. Weiter: Rekap > 2 s → SK I.'),
  C('24', 'Kopfverletzung, alles knapp unauffällig', 'Frau, ca. 65 J., liegt, Kopfplatzwunde, beantwortet Fragen langsam.', { af: 11, kfz: 2, kommando: true }, 'AF 11 ist nicht unter 10, KFZ 2 s ist nicht über 2 s, Kommando befolgt → SK II. Grenzwerte genau nehmen.'),
];

// Wahrheitswert jeder Checklistenfrage für einen Fall
export function truth(c, stepId) {
  const f = c.f;
  switch (stepId) {
    case 'sicher': return f.sicher;
    case 'gehfaehig': return f.gehfaehig;
    case 'toedlich': return f.toedlich;
    case 'blutung': return f.blutung;
    case 'atemwege': return f.atemwege;
    case 'stridor': return f.stridor;
    case 'af': return c.kind ? (f.af < 15 || f.af > 45) : (f.af < 10 || f.af > 30);
    case 'puls': return !f.puls || f.kfz > 2;
    case 'kommando': return !f.kommando;
    default: return false;
  }
}
export function expectedAnswers(c) {
  const ans = [];
  while (!evaluate(ans).done) ans.push(truth(c, STEPS[evaluate(ans).stepIndex].id));
  return ans;
}
export const expectedResult = (c) => evaluate(expectedAnswers(c)).result;

// Befundtext zu einer Frage (für Übung allein und für das Fallgeber-Gerät)
export function finding(c, stepId) {
  const f = c.f;
  return {
    sicher: f.sicher ? 'Keine Gefahrenhinweise erkennbar.' : 'Auffälliger Geruch / mehrere Personen mit gleichen Beschwerden.',
    gehfaehig: f.gehfaehig ? 'Kann aufstehen und gehen.' : 'Kann nicht gehen.',
    toedlich: f.toedlich ? 'Mit dem Leben nicht vereinbare Verletzung.' : 'Keine tödliche Verletzung.',
    blutung: f.blutung ? 'Lebensbedrohliche Blutung sichtbar.' : 'Keine kritische Blutung.',
    atemwege: f.atemwege ? 'Atemweg nicht frei / keine Atmung ohne Hilfe.' : 'Atemweg frei.',
    stridor: f.stridor ? 'Pfeifendes Einatemgeräusch (Stridor).' : 'Kein Stridor.',
    af: `Atemfrequenz ${f.af}/min.`,
    puls: `Puls am Handgelenk ${f.puls ? 'tastbar' : 'nicht tastbar'}, kapilläre Füllungszeit ${String(f.kfz).replace('.', ',')} s.`,
    kommando: f.kommando ? 'Hebt den Arm auf Aufforderung.' : 'Hebt den Arm nicht.',
  }[stepId];
}

export const QR_PREFIX = 'MSTART-FALL:';
export const caseById = (id) => CASES.find((c) => c.id === id);

// Übungs-Kartennummer (simulierte VAK) je Fall, Format „XX ZZZZ“
export const vakFor = (c) => `TR 90${c.id}`;
