import { DAYS, TEAMS, isMatch } from './data.js';
import { STRINGS } from './i18n.js';
import { isLoggedIn, loadScores, login, logout, saveScore } from './api.js';

const $ = (id) => document.getElementById(id);
const input = (name, team) => `<label><span>${TEAMS[team].name}</span><input name="${name}" type="number" inputmode="numeric" min="0" max="99" step="1"></label>`;

const DRAFTS = 'turnaj-drafts';
const nav = document.querySelector('nav');
nav.innerHTML = DAYS.map((d) => `<button type="button" data-show="${d.id}">${STRINGS.cs[d.id]}</button>`).join('');
$('matches').innerHTML = DAYS.map((d) => `<section id="${d.id}"><h2 class="sr">${STRINGS.cs[d.id]}</h2>${d.program.filter(isMatch).flatMap(([from, , id, home, away]) => [id, id + 15].map((scoreId, i) => `
  <form class="entry" data-id="${scoreId}"><time datetime="${from}">${from}, ${i + 1}. zápas</time>${input('home', home)}<i>:</i>${input('away', away)}
  <button>Uložit</button><output></output></form>`)).join('')}</section>`).join('');

const forms = [...document.querySelectorAll('.entry')];
const values = (f) => [f.home.value, f.away.value];

function show(id) {
  for (const b of nav.children) {
    b.setAttribute('aria-pressed', b.dataset.show === id);
    $(b.dataset.show).hidden = b.dataset.show !== id;
  }
}
let placed = false; // na první zápas bez výsledku skočíme jen jednou, po prvním načtení
nav.addEventListener('click', (e) => {
  if (!e.target.dataset.show) return;
  placed = true;
  show(e.target.dataset.show);
  $(e.target.dataset.show).scrollIntoView();
});
show(DAYS[0].id);

function setDirty(f, dirty) {
  if (dirty) f.dataset.dirty = '1'; else delete f.dataset.dirty;
  // Rozepsané skóre přežije obnovení i odchod ze stránky (iPhone varování beforeunload nezobrazuje).
  sessionStorage.setItem(DRAFTS, JSON.stringify(Object.fromEntries(forms.filter((x) => x.dataset.dirty).map((x) => [x.dataset.id, values(x)]))));
}
const markUnsaved = (f) => { const out = f.querySelector('output'); out.className = 'bad'; out.textContent = 'Neuloženo. Klepněte na Uložit.'; };
const drafts = JSON.parse(sessionStorage.getItem(DRAFTS)) ?? {};
for (const f of forms) {
  if (!drafts[f.dataset.id]) continue;
  [f.home.value, f.away.value] = drafts[f.dataset.id];
  f.dataset.dirty = '1';
  markUnsaved(f);
}
addEventListener('beforeunload', (e) => { if (forms.some((f) => f.dataset.dirty)) e.preventDefault(); });

let saves = 0;
// Přepíše jen řádky, ve kterých pořadatel nemá rozepsanou změnu.
async function refresh() {
  if (document.hidden || !isLoggedIn()) return;
  try {
    const before = saves;
    const scores = await loadScores();
    if (saves !== before) return; // mezitím se uložilo, načtená data už mohou být stará
    for (const f of forms) {
      if (f.dataset.dirty) continue;
      const [h, a] = scores[f.dataset.id] ?? ['', ''];
      f.home.value = h; f.away.value = a;
    }
    $('status').textContent = '';
    if (!placed) {
      placed = true;
      const f = forms.find((x) => x.dataset.dirty) ?? forms.find((x) => values(x).includes('')) ?? forms.at(-1);
      show(f.closest('section').id);
      if (f.previousElementSibling?.matches('.entry')) f.scrollIntoView();
    }
  } catch { $('status').textContent = 'Nejde načíst uložené výsledky. Zkontrolujte připojení.'; }
}

function view() {
  $('login').hidden = isLoggedIn();
  $('editor').hidden = !isLoggedIn();
  refresh();
}

$('login').addEventListener('submit', async (e) => {
  e.preventDefault();
  const f = e.target; const out = f.querySelector('output'); const button = f.querySelector('button');
  button.disabled = true; out.textContent = '';
  try {
    await login(f.password.value);
    f.reset(); view();
  } catch (err) {
    out.textContent = err.status === 400 ? 'Heslo nesouhlasí.'
      : err.status === 429 ? 'Příliš mnoho pokusů. Zkuste to za chvíli.' : 'Přihlášení se nepovedlo. Zkontrolujte připojení a zkuste to znovu.';
  }
  button.disabled = false;
});
$('logout').addEventListener('click', () => { logout(); view(); });

for (const f of forms) {
  const out = f.querySelector('output'); const button = f.querySelector('button');
  f.addEventListener('input', () => { setDirty(f, true); markUnsaved(f); });
  f.addEventListener('submit', async (e) => {
    e.preventDefault();
    const sent = values(f);
    if ((sent[0] === '') !== (sent[1] === '')) { out.className = 'bad'; out.textContent = 'Vyplňte obě čísla, nebo obě smažte.'; return; }
    button.disabled = true; out.className = ''; out.textContent = 'Ukládám…';
    try {
      await saveScore(f.dataset.id, ...sent.map((v) => (v === '' ? null : Number(v))));
      saves++;
      if (values(f).join() !== sent.join()) markUnsaved(f);
      else { setDirty(f, false); out.className = 'good'; out.textContent = sent[0] === '' ? 'Smazáno' : 'Uloženo'; }
    } catch (err) {
      out.className = 'bad';
      // 400 vrací obnova přihlášení, které už neplatí
      if ([400, 401].includes(err.status)) { logout(); view(); $('login').querySelector('output').textContent = 'Přihlášení vypršelo. Přihlaste se a skóre uložte znovu.'; }
      out.textContent = err.status === 403 ? 'Tento účet nesmí skóre měnit.' : 'Neuloženo, zkuste to znovu.';
    }
    button.disabled = false;
  });
}
view();
setInterval(refresh, 15000);
document.addEventListener('visibilitychange', refresh);
