export function toast(msg){ const t=document.getElementById('toast'); t.textContent=msg; t.classList.add('show'); setTimeout(()=>t.classList.remove('show'),3000); }
export function showErr(id,msg){ const el=document.getElementById(id); if(!el) return; if(msg){el.textContent=msg; el.style.display='block';} else el.style.display='none'; }

// One click listener per screen: runs the handler named in data-action.
export function onAction(root, handlers){
  root.addEventListener('click', e=>{
    const el=e.target.closest('[data-action]');
    if(el && handlers[el.dataset.action]) handlers[el.dataset.action](el.dataset);
  });
}
