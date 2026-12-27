// Switches between screens. main.js registers what each screen does when opened.
const screens = {};

export function registerScreen(id, show){ screens[id]=show; }

export function nav(id){
  document.querySelectorAll('.page').forEach(p=>p.classList.remove('active'));
  document.querySelectorAll('.ni').forEach(n=>n.classList.toggle('active', n.dataset.screen===id));
  document.getElementById('page-'+id).classList.add('active');
  if(screens[id]) screens[id]();
}

export function initNavigation(root){
  root.addEventListener('click', e=>{ const tab=e.target.closest('[data-screen]'); if(tab) nav(tab.dataset.screen); });
}
