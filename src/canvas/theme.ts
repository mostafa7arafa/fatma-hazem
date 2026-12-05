export function initTheme(): void {
  const btn = document.getElementById('theme');
  if (!btn) return;
  const root = document.documentElement;
  btn.addEventListener('click', () => {
    const next = root.dataset.theme === 'dark' ? 'light' : 'dark';
    root.dataset.theme = next;
    try {
      localStorage.setItem('fh-theme', next);
    } catch {
      // Ignore storage failures (e.g. private browsing restrictions).
    }
  });
}
