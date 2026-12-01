// Ablauf der Ersteinschätzung als Workflow. Texte wörtlich aus der MAN-RL-Anlage
// „Ersteinschätzung – Vorsichtung – Kennzeichnung – Registrierung“ (StMI, Januar 2025), Abschnitt 1 und 2.1.
// Überschriften der Erklärungen (type 'info') sind eigene Zusammenfassungen, die Texte darunter Zitate.
const A1 = 'MAN-RL-Anlage, Abschnitt 1 (Ersteinschätzung)';

export const FLOW = [
  { type: 'info', id: 'i1', title: 'Ersteinschätzung: erster Eindruck an die ILS', ref: A1, paras: [
    'Die Ersteinschätzung ist Aufgabe der vorläufigen Einsatzführung und wird verstanden als die erste Erfassung und Beurteilung der Lage durch eine Einsatzkraft in der Phase des ersten Augenscheins, aus der eine Abschätzung der Anzahl an exponierten Personen sowie der vorhandenen Gefahren als Grundlage für eine Lagemeldung an eine übergeordnete Stelle (Einsatzleitung, ILS) hervorgehen muss.',
    'Dabei soll frühestmöglich eine kurze Rückmeldung mit einem ersten Eindruck („Lage auf Sicht“) per Sprechfunk an die ILS übermittelt werden',
  ] },
  { type: 'check', id: 'sicht', title: 'Kurze Rückmeldung „Lage auf Sicht“', items: [
      'Bestätigung bzw. Korrektur des Einsatzortes',
      'Bestätigung der Einsatzmeldung oder Meldung einer offensichtlichen Diskrepanz zur Lage vor Ort',
      'Mitteilung offensichtlicher Gefahren an der Einsatzstelle (z. B. Gefahrgut, Feuer, Explosion)',
  ] },
  { type: 'info', id: 'i2', title: 'Gefährdungsbeurteilung, dann erste Lagemeldung', ref: A1, paras: [
    'Nach Ankunft an der Einsatzstelle soll zuerst eine Gefährdungsbeurteilung gemeinsam mit Polizei und Feuerwehr sowie ggf. weiteren beteiligten Fachdiensten (z. B. THW) und dem Örtlichen Einsatzleiter (ÖEL), sofern bereits im Einsatz, durchgeführt werden, um vor allem nötige Maßnahmen für den Eigenschutz abschätzen zu können. Diese bildet die Grundlage für weitere taktische Entscheidungen wie beispielsweise die Raumordnung zur Aufstellung der Rettungsmittel oder zum Einrichten einer Patientenablage.',
    'Nach dieser Erkundung und taktischen Lagebeurteilung soll eine erste Lagemeldung mit folgendem Inhalt per Sprechfunk abgesetzt werden (s. a. Anlage Checklisten der MAN RL):',
  ] },
  { type: 'check', id: 'lage', title: 'Erste Lagemeldung', items: [
      'Gefahren an der Einsatzstelle',
      'Schätzung über die Anzahl der Patienten (mit Art und Ausmaß der Verletzungen/Erkrankungen) sowie der betroffenen Personen; alternativ, wenn eine Zuordnung noch nicht möglich ist: Schätzung über die Anzahl der exponierten Personen',
      'Ggf. erste Nachforderung',
      'einsatztaktische Hinweise für nachrückende Einsatzkräfte',
      'Erreichbarkeit und Standort der vorläufigen Einsatzführung',
  ] },
  { type: 'info', id: 'i3', title: 'Danach: Vorsichtung einleiten', ref: A1, paras: [
    'Die Ersteinschätzung dient dem Abgleich der alarmierten Einsatzmittel gegenüber dem tatsächlichen Bedarf. Sie bereitet Entscheidungen zur Raumordnung und Initiierung einer Vorsichtung vor.',
  ] },
];

export const TASCHE = {
  type: 'check', id: 'tasche', title: 'Material: Inhalt Vorsichtungstasche',
  ref: 'MAN-RL-Anlage, Abschnitt 2.1 (Inhalt Vorsichtungs- und LSM-Taschen RD Bayern)',
  intro: '… soll in jedem öffentlich-rechtlichen RTW sowie KTW eine Vorsichtungstasche mit folgendem Material vorhanden sein:',
  items: [
      'Kennzeichnungswesten „Vorsichtung“',
      'Wetterfester Algorithmus zur Vorsichtung',
      '25 Verletztenanhängekarte, vorab farbcodiert (15 rot, 10 gelb), mit Nummerierung gemäß Punkt 3.2.',
      '25 Aufkleber zur Kenntlichmachung der Transportpriorität (∅ 50 mm, leuchtorange RAL 2005)',
      'Vorsichtungsliste',
      'Flatterband rot-weiß',
      'Flatterband schwarz-weiß',
      '4 Tourniquet',
      'Pharyngealtuben (Wendl-Tubus CH 16 3x/28 6x)',
  ],
};
