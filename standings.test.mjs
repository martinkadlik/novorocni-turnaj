// Spuštění: node standings.test.mjs
import assert from 'node:assert/strict';
import { standings } from './standings.js';
import { STRINGS } from './i18n.js';
import { DAYS, MATCHES, TEAMS, currentMatch } from './data.js';

const m = (id, home, away) => ({ id, home, away });
const order = (rows) => rows.map((r) => `${r.place}${r.team}`).join(' ');

// Rozpis: 15 dvojic po dvou zápasech, každý s každým, časy na sebe nenarážejí.
assert.deepEqual(MATCHES.map((x) => x.id).sort((a, b) => a - b), Array.from({ length: 30 }, (_, i) => i + 1));
assert.equal(new Set(MATCHES.map((x) => [x.home, x.away].sort().join())).size, 15);
const min = (t) => t.split(':').reduce((h, x) => h * 60 + +x, 0);
for (const d of DAYS) d.program.forEach((r, i, all) => i && assert.ok(min(r[0]) >= min(all[i - 1][1]), `${d.id} ${r[0]}`));

// Každý jazyk má všechny texty.
for (const s of Object.values(STRINGS)) assert.deepEqual(Object.keys(s), Object.keys(STRINGS.cs));
for (const d of DAYS) for (const k of [d.id, ...d.program.map((r) => r[2]).filter((k) => typeof k === 'string')]) assert.ok(STRINGS.cs[k], k);

// Aktuální zápas podle času v Česku.
const cur = (t) => currentMatch(Date.parse(`2027-01-${t}:00+01:00`));
assert.deepEqual(cur('01T12:00'), { id: 1, live: false });
assert.deepEqual(cur('02T10:15'), { id: 1, live: true });
assert.deepEqual(cur('02T11:15'), { id: 2, live: false });
assert.deepEqual(cur('02T17:50'), { id: 7, live: true });
assert.deepEqual(cur('02T22:00'), { id: 10, live: false });
assert.deepEqual(cur('03T07:20'), { id: 10, live: true });
assert.equal(cur('03T15:15'), undefined);

// Bez výsledků jsou všichni první.
assert.ok(standings(Object.keys(TEAMS), MATCHES, {}).every((r) => r.place === 1 && r.played === 0));

// Druhá třetina se počítá jako další zápas téže dvojice.
assert.deepEqual(standings(Object.keys(TEAMS), MATCHES, { 1: [2, 1], 16: [0, 0] })[0], { team: 'fm', played: 2, wins: 1, draws: 1, losses: 0, gf: 2, ga: 1, points: 3, place: 1 });

// Výhra 2 body, remíza 1, 0:0 je odehraný zápas.
const [a, b] = standings(['a', 'b'], [m(1, 'a', 'b'), m(2, 'b', 'a')], { 1: [0, 0], 2: [1, 3] });
assert.deepEqual(a, { team: 'a', played: 2, wins: 1, draws: 1, losses: 0, gf: 3, ga: 1, points: 3, place: 1 });
assert.equal(b.points, 1);

// Vzájemný zápas má přednost před rozdílem skóre.
const abc = [m(1, 'a', 'b'), m(2, 'b', 'c'), m(3, 'c', 'a'), m(4, 'a', 'd'), m(5, 'b', 'd'), m(6, 'c', 'd')];
assert.equal(order(standings(['b', 'a', 'c', 'd'], abc, { 1: [1, 0], 2: [9, 0], 3: [1, 0], 4: [0, 5], 5: [0, 1], 6: [0, 1] })), '1d 2b 3a 4c');
assert.equal(order(standings(['b', 'a', 'd'], [m(1, 'a', 'b'), m(4, 'a', 'd'), m(5, 'b', 'd')], { 1: [1, 0], 4: [0, 5], 5: [9, 0] })), '1b 2d 3a');
assert.equal(order(standings(['b', 'a', 'd', 'e'], [m(1, 'a', 'b'), m(2, 'b', 'd'), m(3, 'a', 'e')], { 1: [1, 0], 2: [9, 0], 3: [0, 1] })), '1e 2a 3b 4d');

// Cyklus tří týmů: minitabulka nerozhodne, dál rozdíl skóre, pak góly, nakonec společné místo.
const cyc = abc.slice(0, 3);
assert.equal(order(standings(['a', 'b', 'c'], cyc, { 1: [3, 0], 2: [1, 0], 3: [1, 0] })), '1a 2c 3b');
assert.equal(order(standings(['a', 'b', 'c'], cyc, { 1: [1, 0], 2: [1, 0], 3: [1, 0] })), '1a 1b 1c');
console.log('OK');
