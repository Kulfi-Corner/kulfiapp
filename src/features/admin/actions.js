import { getFlavour, createFlavour, updateFlavour } from '../../data/flavours.js';
import { persist } from '../../data/store.js';
import { toast, showErr, onAction } from '../../shared/ui.js';
import { cssId, renderAdmin } from './view.js';

function addFlavour(){
  const name=document.getElementById('nf-name').value.trim();
  const cost=parseFloat(document.getElementById('nf-cost').value);
  const price=parseFloat(document.getElementById('nf-price').value);
  const reorder=parseFloat(document.getElementById('nf-reorder').value);

  if(!name){ showErr('nf-err','Flavour Name is mandatory.'); return; }
  if(getFlavour(name)){ showErr('nf-err','A flavour named "'+name+'" already exists. Duplicate names are not permitted.'); return; }
  if(isNaN(price) || price<=0){ showErr('nf-err','Selling Price must be greater than zero.'); return; }
  if(isNaN(cost) || cost<0){ showErr('nf-err','Purchase Cost must be zero or greater.'); return; }
  if(isNaN(reorder) || reorder<0){ showErr('nf-err','Reorder Level must be zero or greater.'); return; }

  showErr('nf-err',null);
  createFlavour(name, { cost, price, reorder });
  persist(); renderAdmin();
  document.getElementById('nf-name').value='';
  document.getElementById('nf-cost').value=0;
  document.getElementById('nf-price').value=50;
  document.getElementById('nf-reorder').value=10;
  toast('Flavour "'+name+'" added.');
}
function saveFlavour(name){
  const id=cssId(name);
  const cost=parseFloat(document.getElementById('adm-cost-'+id).value);
  const price=parseFloat(document.getElementById('adm-price-'+id).value);
  const reorder=parseFloat(document.getElementById('adm-reorder-'+id).value);
  const active=document.getElementById('adm-active-'+id).checked;

  if(isNaN(price) || price<=0){ toast('Selling Price must be greater than zero for '+name+'.'); return; }
  if(isNaN(cost) || cost<0){ toast('Purchase Cost must be zero or greater for '+name+'.'); return; }
  if(isNaN(reorder) || reorder<0){ toast('Reorder Level must be zero or greater for '+name+'.'); return; }

  updateFlavour(name, { cost, price, reorder, active });
  persist(); renderAdmin();
  toast(name+' updated. Changes apply to future transactions only.');
}

export function init(root){
  onAction(root, { 'add-flavour': addFlavour, 'save-flavour': d=>saveFlavour(d.flavour) });
}
