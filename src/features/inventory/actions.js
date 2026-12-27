import { activeFlavours } from '../../data/flavours.js';
import { moveStock } from '../../data/inventory.js';
import { persist } from '../../data/store.js';
import { toast, showErr, onAction } from '../../shared/ui.js';
import { stepQuantity } from '../../shared/quantityGrid.js';
import { renderInventory } from './view.js';

function receiveIndent(){
  let total=0;
  activeFlavours().forEach(f=>{
    const qty=parseInt(document.getElementById('indent-grid-'+f)?.value)||0;
    if(qty>0){ moveStock(f, qty, 'Supplier indent', 'Received from supplier'); total+=qty; }
  });
  if(total===0){ showErr('indent-err','Enter at least one quantity to receive.'); return; }
  showErr('indent-err',null);
  persist(); renderInventory(); toast(total+' units added to freezer from supplier indent.');
}

export function init(root){
  onAction(root, {
    'step': d=>stepQuantity(d.grid, d.flavour, Number(d.delta)),
    'receive-indent': receiveIndent,
  });
}
