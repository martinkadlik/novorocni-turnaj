// Pořadí podle propozic: body, vzájemné zápasy (minitabulka), rozdíl skóre, vstřelené góly, los.
// scores: { [id zápasu]: [góly domácích, góly hostů] }
export function standings(teamIds, matches, scores) {
  const played = matches.filter((m) => scores[m.id]);
  const row = (t, ms) => {
    const r = { team: t, played: 0, wins: 0, draws: 0, losses: 0, gf: 0, ga: 0, points: 0 };
    for (const m of ms) {
      if (m.home !== t && m.away !== t) continue;
      const [h, a] = scores[m.id];
      const [f, g] = m.home === t ? [h, a] : [a, h];
      r.played++; r.gf += f; r.ga += g;
      if (f > g) { r.wins++; r.points += 2; } else if (f === g) { r.draws++; r.points++; } else r.losses++;
    }
    return r;
  };
  const rows = teamIds.map((t) => row(t, played));

  const split = (group, key) => {
    const by = group.reduce((m, r) => m.set(key(r), [...(m.get(key(r)) ?? []), r]), new Map());
    return [...by].sort(([a], [b]) => b - a).map(([, g]) => g);
  };
  const breakTie = (group) => {
    if (group.length === 1) return [group];
    const ids = group.map((r) => r.team);
    const mutual = played.filter((m) => ids.includes(m.home) && ids.includes(m.away));
    for (const key of [(r) => row(r.team, mutual).points, (r) => r.gf - r.ga, (r) => r.gf]) {
      const parts = split(group, key);
      if (parts.length > 1) return parts.flatMap(breakTie);
    }
    return [group]; // rozhodl by los: společné pořadí
  };

  let place = 1;
  return split(rows, (r) => r.points).flatMap(breakTie).flatMap((group) => {
    const out = group.map((r) => ({ ...r, place }));
    place += group.length;
    return out;
  });
}
