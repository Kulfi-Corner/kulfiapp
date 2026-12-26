import { owedBy, addRepayment } from '../../data/credit.js';
import { balancesAreSet, changeBalance, addLedger } from '../../data/accounts.js';
import { persist } from '../../data/store.js';
import { fmt } from '../../shared/format.js';
import { toast, showErr, onAction } from '../../shared/ui.js';
import { renderCreditBook } from './view.js';

function recordRepayment(){
  const customer=document.getElementById('repay-customer').value;
  const amt=parseFloat(document.getElementById('repay-amt').value)||0;
  const method=document.getElementById('repay-method').value;
  if(!customer){ showErr('repay-err','Select a customer.'); return; }
  if(amt<=0){ showErr('repay-err','Enter a valid amount.'); return; }
  const owed=owedBy(customer);
  if(amt>owed){ showErr('repay-err',customer+' only owes '+fmt(owed)+'. Amount exceeds balance.'); return; }
  showErr('repay-err',null);

  addRepayment(customer, amt, method);
  changeBalance('credit', -amt);

  if(balancesAreSet()){
    addLedger('credit','Repayment — '+customer, -amt);
    const account = method==='cash' ? 'cash' : 'phonepe';
    changeBalance(account, amt);
    addLedger(account,'Credit repayment — '+customer, amt);
  }
  document.getElementById('repay-amt').value='';
  persist(); renderCreditBook();
  toast(fmt(amt)+' repayment recorded from '+customer+' via '+(method==='cash'?'cash':'PhonePe')+'.');
}

export function init(root){
  onAction(root, { 'repay': recordRepayment });
}
