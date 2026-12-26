import { activeFlavours, getFlavour, freezerOf } from '../../data/flavours.js';
import { moveStock } from '../../data/inventory.js';
import { morningLoad, setMorningLoad, setEveningResult } from '../../data/tradingDay.js';
import { persist } from '../../data/store.js';
import { toast, showErr, onAction } from '../../shared/ui.js';
import { stepQuantity, readGrid } from '../../shared/quantityGrid.js';
import { nav } from '../../app/navigation.js';
import { buildEveningGrid, goStep, renderUnitsSold } from './view.js';

function stepLoad(f,delta){ const inp=document.getElementById('morning-grid-'+f); const stock=freezerOf(f); inp.value=Math.min(stock,Math.max(0,(parseInt(inp.value)||0)+delta)); }
function validateLoad(f){ const inp=document.getElementById('morning-grid-'+f); const stock=freezerOf(f); let v=parseInt(inp.value)||0; if(v>stock){inp.value=stock; toast(f+': cannot exceed freezer stock of '+stock+'.');} if(v<0) inp.value=0; }

function saveMorningLoad(){
  showErr('morning-err',null);
  const af=activeFlavours();
  const m=readGrid('morning-grid', af);
  const total=Object.values(m).reduce((a,b)=>a+b,0);
  if(total===0){ showErr('morning-err','Enter at least one quantity.'); return; }
  const blocked=af.filter(f=>m[f]>freezerOf(f));
  if(blocked.length>0){ showErr('morning-err','Cannot load more than freezer stock for: '+blocked.join(', ')+'.'); return; }
  af.forEach(f=>{ if(m[f]>0) moveStock(f, -m[f], 'Transfer to cart', 'Morning load-out'); });
  setMorningLoad(m); persist();
  buildEveningGrid();
  goStep(2);
  toast('Morning stock saved & freezer updated — '+total+' kulfis on cart.');
}
function saveEveningReturn(){
  const load=morningLoad();
  const loadedFlavours=Object.keys(load).filter(f=>load[f]>0);
  const ev=readGrid('evening-grid', loadedFlavours);
  const over=loadedFlavours.filter(f=>ev[f]>(load[f]||0));
  if(over.length>0){ toast('Evening return cannot exceed morning load for: '+over.join(', ')+'.'); return; }
  const sold={};
  loadedFlavours.forEach(f=>{
    sold[f]=Math.max(0,(load[f]||0)-(ev[f]||0));
    if(ev[f]>0 && getFlavour(f)) moveStock(f, ev[f], 'Return from cart', 'Evening return');
  });
  setEveningResult(ev, sold);
  persist();
  renderUnitsSold(loadedFlavours); goStep(3);
  toast('Units calculated & freezer updated with returns.');
}

export function init(root){
  onAction(root, {
    'step': d=>stepQuantity(d.grid, d.flavour, Number(d.delta)),
    'step-load': d=>stepLoad(d.flavour, Number(d.delta)),
    'go-step': d=>goStep(Number(d.step)),
    'save-load': saveMorningLoad,
    'save-return': saveEveningReturn,
    'go': d=>nav(d.to),
  });
  root.addEventListener('change', e=>{ if(e.target.closest('#morning-grid')) validateLoad(e.target.dataset.flavour); });
}
