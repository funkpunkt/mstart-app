// Nachschlage-Checklisten, wörtlich aus der MAN-RL-Anlage „Ersteinschätzung – Vorsichtung – Kennzeichnung – Registrierung“ (StMI, Januar 2025).
export const LOOKUP = [
  {
    id: 'sicht',
    title: 'Kurze Rückmeldung „Lage auf Sicht“',
    ref: 'MAN-RL-Anlage, Abschnitt 1 (Ersteinschätzung)',
    intro: 'Dabei soll frühestmöglich eine kurze Rückmeldung mit einem ersten Eindruck („Lage auf Sicht“) per Sprechfunk an die ILS übermittelt werden',
    items: [
      'Bestätigung bzw. Korrektur des Einsatzortes',
      'Bestätigung der Einsatzmeldung oder Meldung einer offensichtlichen Diskrepanz zur Lage vor Ort',
      'Mitteilung offensichtlicher Gefahren an der Einsatzstelle (z. B. Gefahrgut, Feuer, Explosion)',
    ],
  },
  {
    id: 'lage',
    title: 'Erste Lagemeldung',
    ref: 'MAN-RL-Anlage, Abschnitt 1 (Ersteinschätzung)',
    intro: 'Nach dieser Erkundung und taktischen Lagebeurteilung soll eine erste Lagemeldung mit folgendem Inhalt per Sprechfunk abgesetzt werden (s. a. Anlage Checklisten der MAN RL):',
    items: [
      'Gefahren an der Einsatzstelle',
      'Schätzung über die Anzahl der Patienten (mit Art und Ausmaß der Verletzungen/Erkrankungen) sowie der betroffenen Personen; alternativ, wenn eine Zuordnung noch nicht möglich ist: Schätzung über die Anzahl der exponierten Personen',
      'Ggf. erste Nachforderung',
      'einsatztaktische Hinweise für nachrückende Einsatzkräfte',
      'Erreichbarkeit und Standort der vorläufigen Einsatzführung',
    ],
  },
  {
    id: 'tasche',
    title: 'Inhalt Vorsichtungstasche',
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
  },
];
