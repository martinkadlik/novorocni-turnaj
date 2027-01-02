export const TEAMS = {
  fm: { name: 'HC Frýdek-Místek', logo: 'frydek-mistek' },
  op: { name: 'HC Slezan Opava', logo: 'opava' },
  ko: { name: 'HC Kopřivnice', logo: 'koprivnice' },
  vr: { name: 'HC Stadion Vrchlabí', logo: 'vrchlabi' },
  wa: { name: 'HCM Warriors Brno', logo: 'warriors' },
  po: { name: 'PTH Koziołki Poznań', logo: 'poznan' },
};

// Zápas: [začátek, konec, id v databázi, domácí, hosté]. Hraje se na dvě třetiny a každá se počítá jako zápas,
// druhá má v databázi id + 15 (totéž v app.js a admin.js). Ostatní: [začátek, konec, klíč textu v i18n.js].
export const DAYS = [
  {
    id: 'sobota', date: '2027-01-02',
    program: [
      ['10:15', '11:15', 1, 'fm', 'op'],
      ['11:15', '11:30', 'ice'],
      ['11:30', '12:30', 2, 'vr', 'ko'],
      ['12:30', '12:45', 'ice'],
      ['12:45', '13:45', 3, 'po', 'wa'],
      ['13:45', '14:00', 'ice'],
      ['14:00', '15:00', 4, 'fm', 'ko'],
      ['15:00', '15:15', 'ice'],
      ['15:15', '16:15', 5, 'op', 'wa'],
      ['16:15', '16:30', 'ice'],
      ['16:30', '17:30', 6, 'vr', 'po'],
      ['17:30', '17:45', 'ice'],
      ['17:45', '18:45', 7, 'fm', 'wa'],
      ['18:45', '19:00', 'ice'],
      ['19:00', '20:00', 8, 'ko', 'po'],
      ['20:00', '20:15', 'ice'],
      ['20:15', '21:15', 9, 'op', 'vr'],
    ],
    lunches: [['11:30', ['fm']], ['12:00', ['op']], ['12:45', ['ko', 'vr']], ['13:45', ['po', 'wa']]],
  },
  {
    id: 'nedele', date: '2027-01-03',
    program: [
      ['7:15', '8:15', 10, 'fm', 'po'],
      ['8:15', '8:30', 'ice'],
      ['8:30', '9:00', 'training'],
      ['9:15', '10:15', 11, 'wa', 'vr'],
      ['10:15', '10:30', 'ice'],
      ['10:30', '11:30', 12, 'ko', 'op'],
      ['11:30', '11:45', 'ice'],
      ['11:45', '12:45', 13, 'fm', 'vr'],
      ['12:45', '13:00', 'ice'],
      ['13:00', '14:00', 14, 'po', 'op'],
      ['14:00', '14:15', 'ice'],
      ['14:15', '15:15', 15, 'wa', 'ko'],
      ['15:30', '', 'ceremony'],
    ],
    lunches: [['11:00', ['po', 'wa']], ['11:45', ['op', 'ko']], ['13:00', ['fm', 'vr']]],
  },
];

export const isMatch = (row) => typeof row[2] === 'number';
export const MATCHES = DAYS.flatMap((d) => d.program.filter(isMatch))
  .flatMap(([, , id, home, away]) => [{ id, home, away }, { id: id + 15, home, away }]);

// Zápas, který se podle rozpisu právě hraje, jinak nejbližší další. Po turnaji undefined.
export function currentMatch(now) {
  for (const day of DAYS) {
    const at = (time) => Date.parse(`${day.date}T${time.padStart(5, '0')}:00+01:00`);
    const row = day.program.find((r) => isMatch(r) && now < at(r[1]));
    if (row) return { id: row[2], live: now >= at(row[0]) };
  }
}
