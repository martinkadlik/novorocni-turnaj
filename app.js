import { DAYS, MATCHES, TEAMS, currentMatch, isMatch } from './data.js';
import { standings } from './standings.js';
import { loadScores } from './api.js';
import { STRINGS } from './i18n.js';

const CACHE = 'turnaj-scores';
const LANG = 'turnaj-lang';
const $ = (id) => document.getElementById(id);

const browser = navigator.language.slice(0, 2);
let lang = localStorage.getItem(LANG) ?? (browser === 'sk' ? 'cs' : browser);
if (!STRINGS[lang]) lang = 'en';
const t = (key) => STRINGS[lang][key];
const logo = (team) => `<img src="img/${TEAMS[team].logo}.png" alt="" width="56" height="56">`;
const side = (team) => `<span class="team">${logo(team)}<b>${TEAMS[team].name}</b></span>`;

function matchRow([from, to, id, home, away], scores, current) {
  const label = current?.id === id && (current.live ? 'now' : 'next');
  return `<li class="match"${label ? ' id="current"' : ''}>
    <div class="when"><time>${from}<span class="to">-${to}</span></time>${label ? `<b class="${label}">${t(label)}</b>` : ''}</div>
    ${[scores[id], scores[id + 15]].map((s) => `${side(home)}
    <span class="score${s ? '' : ' empty'}">${s ? `${s[0]}<i>:</i>${s[1]}` : `<span class="sr">${t('noScore')}</span><span aria-hidden="true">-<i>:</i>-</span>`}</span>
    ${side(away)}`).join('')}
  </li>`;
}

function render(scores) {
  const current = currentMatch(Date.now());
  for (const day of DAYS) {
    $(day.id).innerHTML = `<h2 class="sr">${t(day.id)}</h2><ol class="program">${day.program.map((r) => (isMatch(r)
      ? matchRow(r, scores, current)
      : `<li class="break${r[1] ? '' : ' final'}"><span><time>${r[0]}${r[1] && `-${r[1]}`}</time> ${t(r[2])}</span></li>`)).join('')}</ol>
      <h3>${t('lunches')}</h3><ul class="lunch">${day.lunches.map(([time, teams]) => `<li><time>${time}</time> ${teams.map((x) => TEAMS[x].name).join(', ')}</li>`).join('')}</ul>`;
  }
  $('table-body').innerHTML = standings(Object.keys(TEAMS), MATCHES, scores).map((r) => `<tr>
    <td>${r.played ? `${r.place}.` : '-'}</td><th scope="row"><span>${logo(r.team)}${TEAMS[r.team].name}</span></th>
    <td>${r.played}</td><td>${r.wins}</td><td>${r.draws}</td><td>${r.losses}</td><td>${r.gf}:${r.ga}</td><td class="pts">${r.points}</td></tr>`).join('');
}

function show(id) {
  for (const b of document.querySelectorAll('nav button')) {
    b.setAttribute('aria-pressed', b.dataset.show === id);
    $(b.dataset.show).hidden = b.dataset.show !== id;
  }
}
document.querySelector('nav').addEventListener('click', (e) => {
  if (!e.target.dataset.show) return;
  show(e.target.dataset.show);
  // Nový obsah začíná vždy nahoře, hned pod přilepenou lištou.
  scrollTo(0, Math.min(scrollY, document.querySelector('header').offsetHeight));
});
show(new Date() >= new Date(`${DAYS[1].date}T00:00:00+01:00`) ? 'nedele' : 'sobota');

const clock = (t) => new Date(t).toLocaleString(lang === 'en' ? 'en-GB' : lang, { day: 'numeric', month: 'numeric', hour: '2-digit', minute: '2-digit' });
let last = JSON.parse(localStorage.getItem(CACHE)) ?? { scores: {}, at: null };
let shown;
function update() {
  const state = JSON.stringify([last.scores, currentMatch(Date.now())]);
  if (state !== shown) { shown = state; render(last.scores); }
}
let status = 'loading';
function showStatus() {
  $('status').textContent = status === 'offline' ? `${t('offline')} ${clock(last.at)}.` : status && t(status);
}

function setLang(l) {
  lang = l;
  document.documentElement.lang = l;
  document.title = `${t('title')} 2027, HC Frýdek-Místek`;
  for (const el of document.querySelectorAll('[data-t]')) el.textContent = t(el.dataset.t);
  for (const el of document.querySelectorAll('[data-title]')) el.title = t(el.dataset.title);
  for (const b of document.querySelectorAll('.langs button')) b.setAttribute('aria-pressed', b.lang === l);
  render(last.scores);
  showStatus();
}
document.querySelector('.langs').addEventListener('click', (e) => {
  if (!e.target.lang) return;
  localStorage.setItem(LANG, e.target.lang);
  setLang(e.target.lang);
});
setLang(lang);

// Kde prohlížeč neumí sdílet obrázek, odkaz ho stáhne.
$('share').addEventListener('click', async (e) => {
  if (!navigator.canShare?.({ files: [new File([], 'qr.png', { type: 'image/png' })] })) return;
  e.preventDefault();
  try {
    const image = await (await fetch('img/qr.png')).blob();
    await navigator.share({ files: [new File([image], 'novorocni-turnaj-qr.png', { type: 'image/png' })] });
  } catch (err) {
    if (err.name !== 'AbortError') location.href = 'img/qr.png'; // zavření nabídky není chyba
  }
});

async function refresh() {
  if (document.hidden) return;
  try {
    last = { scores: await loadScores(), at: Date.now() };
    localStorage.setItem(CACHE, JSON.stringify(last));
    status = '';
  } catch {
    status = last.at ? 'offline' : 'failed';
  }
  update();
  showStatus();
}
// Na aktuální zápas se posune, jen když není vidět. První zápas dne nechává stránku nahoře.
const current = $('current');
if (scrollY === 0 && current?.previousElementSibling && current.getBoundingClientRect().bottom > innerHeight) current.scrollIntoView({ block: 'center' });
refresh();
setInterval(refresh, 15000);
document.addEventListener('visibilitychange', refresh);
navigator.serviceWorker?.register('sw.js');
