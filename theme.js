// Běží v <head> před vykreslením, aby stránka neproblikla druhým vzhledem.
const applyTheme = () => { document.documentElement.dataset.theme = localStorage.getItem('turnaj-theme') ?? 'dark'; };
applyTheme();
// Přepnutí v jiném panelu a návrat tlačítkem Zpět, kdy se stránka znovu nenačítá.
addEventListener('storage', applyTheme);
addEventListener('pageshow', applyTheme);
document.addEventListener('click', (e) => {
  if (!e.target.closest('.theme')) return;
  const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
  document.documentElement.dataset.theme = next;
  localStorage.setItem('turnaj-theme', next);
});
