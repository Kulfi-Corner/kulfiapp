import { setDraftAmount, addDraftCredit, removeDraftCredit } from '../../data/draft.js';
import { toast, onAction } from '../../shared/ui.js';
import { nav } from '../../app/navigation.js';
import { calcRecon, renderCredits } from './view.js';
import { closeDay } from './closeDay.js';

function addCredit(){
  const name=document.getElementById('credit-name').value.trim();
  const amt=parseFloat(document.getElementById('credit-amt').value)||0;
  if(!name||amt<=0){ toast('Enter a name and amount.'); return; }
  addDraftCredit(name, amt);
  document.getElementById('credit-name').value=''; document.getElementById('credit-amt').value='';
  renderCredits(); calcRecon();
}
function saveDay(){
  if(!closeDay()){ toast('No sales data. Complete cart operations first.'); return; }
  ['inp-phonepay','inp-cash','inp-exp-cash','inp-exp-pp'].forEach(id=>{ const el=document.getElementById(id); if(el) el.value=0; });
  renderCredits();
  toast('Day saved. Account balances updated.'); nav('dashboard');
}

export function init(root){
  onAction(root, {
    'add-credit': addCredit,
    'remove-credit': d=>{ removeDraftCredit(Number(d.index)); renderCredits(); calcRecon(); },
    'save-day': saveDay,
    'go': d=>nav(d.to),
  });
  root.addEventListener('input', e=>{
    const name=e.target.dataset.draft;
    if(name){ setDraftAmount(name, e.target.value); calcRecon(); }
  });
}
