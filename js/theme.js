/**
 * Gestión de Tema Claro / Oscuro y Menú Desplegable (VetCare)
 */
const THEME_KEY = 'vetcare_theme_v1';

function aplicarTema(tema) {
  document.documentElement.setAttribute('data-theme', tema);
  const btn = document.getElementById('btn-theme-toggle');
  if (btn) {
    btn.textContent = tema === 'dark' ? '☀️ Modo Claro' : '🌙 Modo Oscuro';
  }
}

function alternarTema() {
  const actual = document.documentElement.getAttribute('data-theme') || 'light';
  const nuevo = actual === 'dark' ? 'light' : 'dark';
  localStorage.setItem(THEME_KEY, nuevo);
  aplicarTema(nuevo);
}

(function initTheme() {
  const guardado = localStorage.getItem(THEME_KEY);
  const prefiereOscuro = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
  const temaInicial = guardado || (prefiereOscuro ? 'dark' : 'light');
  aplicarTema(temaInicial);
})();

document.addEventListener('DOMContentLoaded', () => {
  const actual = document.documentElement.getAttribute('data-theme') || 'light';
  aplicarTema(actual);

  const btn = document.getElementById('btn-theme-toggle');
  if (btn) {
    btn.addEventListener('click', alternarTema);
  }

  const dropdownBtn = document.getElementById('btn-dropdown-clinica');
  const dropdownMenu = document.getElementById('menu-dropdown-clinica');

  if (dropdownBtn && dropdownMenu) {
    dropdownBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      dropdownMenu.classList.toggle('open');
    });

    document.addEventListener('click', (e) => {
      if (!dropdownMenu.contains(e.target) && e.target !== dropdownBtn) {
        dropdownMenu.classList.remove('open');
      }
    });
  }
});