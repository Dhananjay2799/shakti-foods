const menu = document.querySelector('.menu');
const nav = document.querySelector('nav');
function setOpen(open) {
  nav.classList.toggle('open', open);
  menu.setAttribute('aria-expanded', String(open));
}
menu.addEventListener('click', () => setOpen(!nav.classList.contains('open')));
document.addEventListener('click', event => {
  if (!menu.contains(event.target)) setOpen(false);
  const trigger = event.target.closest('[data-panel]');
  if (trigger) {
    document.querySelector('dialog[open]')?.close();
    document.getElementById(trigger.dataset.panel).showModal();
  }
  if (event.target.matches('dialog')) {
    const box = event.target.getBoundingClientRect();
    if (event.clientX < box.left || event.clientX > box.right ||
        event.clientY < box.top || event.clientY > box.bottom) event.target.close();
  }
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && nav.classList.contains('open')) {
    setOpen(false);
    menu.focus();
  }
});
function highlight() {
  for (const link of nav.querySelectorAll('a')) {
    if (link.hash === (location.hash || '#home')) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  }
}
window.addEventListener('hashchange', highlight);
highlight();
const year = document.getElementById('year');
if (year) year.textContent = new Date().getFullYear();
