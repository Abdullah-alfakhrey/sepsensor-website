const toggle = document.querySelector('.menu-toggle');
const nav = document.querySelector('#nav');
const compact = window.matchMedia('(max-width: 48rem)');

function setMenu(open) {
  nav.hidden = compact.matches && !open;
  toggle.setAttribute('aria-expanded', String(open));
  toggle.textContent = open ? 'Close' : 'Menu';
}

function updateLayout() {
  toggle.hidden = !compact.matches;
  setMenu(false);
}

toggle.addEventListener('click', () => setMenu(nav.hidden));
nav.addEventListener('click', event => {
  if (event.target.closest('a')) setMenu(false);
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && compact.matches && !nav.hidden) {
    setMenu(false);
    toggle.focus();
  }
});
compact.addEventListener('change', updateLayout);
updateLayout();
