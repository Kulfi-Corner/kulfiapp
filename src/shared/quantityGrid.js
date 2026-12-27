// Flavour boxes with minus and plus buttons.
const stepper = (gridId, f, val) => `<div class="qw"><button class="qb" data-action="step" data-grid="${gridId}" data-flavour="${f}" data-delta="-1">−</button><input class="qi" id="${gridId}-${f}" value="${val}" min="0"><button class="qb" data-action="step" data-grid="${gridId}" data-flavour="${f}" data-delta="1">+</button></div>`;

export function buildSimpleGrid(gridId, flavours, defaults){
  const g=document.getElementById(gridId); if(!g) return; g.innerHTML='';
  flavours.forEach(f=>{
    const val=defaults[f]||0;
    const div=document.createElement('div'); div.className='fr';
    div.innerHTML=`<div class="fn">${f}</div>${stepper(gridId, f, val)}`;
    g.appendChild(div);
  });
  if(flavours.length===0){ g.innerHTML='<div style="color:var(--text-muted);font-size:13px;">No active flavours. Add or activate flavours in the Admin module.</div>'; }
}

export function buildGrid(id, stateObj, defaults){
  const g=document.getElementById(id); if(!g) return; g.innerHTML='';
  const flavoursWithData = Object.keys(defaults).filter(f=>defaults[f]>0);
  if(flavoursWithData.length===0){ g.innerHTML='<div style="color:var(--text-muted);font-size:13px;">No morning stock loaded yet.</div>'; return; }
  const rows=flavoursWithData.map(f=>{
    const val=stateObj[f]!==undefined?stateObj[f]:(defaults[f]||0);
    return `<tr><td>${f}</td><td class="num">${defaults[f]||0}</td><td class="num">${stepper(id, f, val)}</td></tr>`;
  });
  g.innerHTML=`<table class="ltable qtable"><thead><tr><th>Flavour</th><th class="num">Loaded</th><th class="num">Returned</th></tr></thead><tbody>${rows.join('')}</tbody></table>`;
}

export function stepQuantity(grid,f,delta){ const inp=document.getElementById(grid+'-'+f); if(!inp) return; inp.value=Math.max(0,(parseInt(inp.value)||0)+delta); }
export function readGrid(grid, flavourList){ const out={}; flavourList.forEach(f=>{ const inp=document.getElementById(grid+'-'+f); out[f]=parseInt(inp?inp.value:0)||0; }); return out; }
