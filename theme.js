// Běží v <head> před vykreslením, aby stránka neproblikla druhým vzhledem.
document.documentElement.dataset.theme = localStorage.getItem('turnaj-theme') ?? 'dark';
document.addEventListener('click', (e) => {
  if (!e.target.closest('.theme')) return;
  const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
  document.documentElement.dataset.theme = next;
  localStorage.setItem('turnaj-theme', next);
});
