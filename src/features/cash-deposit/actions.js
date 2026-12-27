import { balance, changeBalance, addLedger, setOpeningBalances, clearOpeningBalances, addDeposit } from '../../data/accounts.js';
import { persist } from '../../data/store.js';
import { fmt } from '../../shared/format.js';
import { toast, showErr, onAction } from '../../shared/ui.js';
import { renderCashDeposit, updateBalanceDisplay, renderDepHist } from './view.js';

const tooMuch = () => 'Amount exceeds Cash in Hand balance of '+fmt(balance('cash'))+'.';

function initBalances(){
  const cash=parseFloat(document.getElementById('setup-cash').value)||0;
  const pp=parseFloat(document.getElementById('setup-pp').value)||0;
  const cr=parseFloat(document.getElementById('setup-cr').value)||0;
  setOpeningBalances(cash, pp, cr);
  addLedger('cash','Opening balance', cash);
  addLedger('phonepe','Opening balance', pp);
  addLedger('credit','Opening balance', cr);
  persist(); renderCashDeposit();
  toast('Opening balances set.');
}
function resetBalances(){
  if(!confirm('Reset opening balances? This clears the setup but keeps all history.')) return;
  clearOpeningBalances(); persist(); renderCashDeposit();
}
function previewDeposit(){
  const amt=parseFloat(document.getElementById('dep-amount').value)||0;
  const preview=document.getElementById('dep-preview');
  if(amt<=0){ preview.style.display='none'; showErr('dep-err',null); return; }
  if(amt>balance('cash')){ preview.style.display='none'; showErr('dep-err',tooMuch()); return; }
  showErr('dep-err',null);
  document.getElementById('dep-after-cash').textContent=fmt(balance('cash')-amt);
  document.getElementById('dep-after-pp').textContent=fmt(balance('phonepe')+amt);
  preview.style.display='block';
}
function recordDeposit(){
  const amt=parseFloat(document.getElementById('dep-amount').value)||0;
  const notes=document.getElementById('dep-notes').value.trim();
  if(amt<=0){ showErr('dep-err','Enter an amount to deposit.'); return; }
  if(amt>balance('cash')){ showErr('dep-err',tooMuch()); return; }
  changeBalance('cash', -amt); changeBalance('phonepe', amt);
  addDeposit(amt, notes||'—');
  addLedger('cash','Deposit to PhonePe', -amt);
  addLedger('phonepe','Deposit from Cash', amt);
  document.getElementById('dep-amount').value=0; document.getElementById('dep-notes').value='';
  document.getElementById('dep-preview').style.display='none'; showErr('dep-err',null);
  persist(); updateBalanceDisplay(); renderDepHist();
  toast(fmt(amt)+' deposited. Cash: '+fmt(balance('cash'))+' | PhonePe: '+fmt(balance('phonepe'))+'.');
}

export function init(root){
  onAction(root, { 'set-opening': initBalances, 'deposit': recordDeposit, 'reset-opening': resetBalances });
  root.addEventListener('input', e=>{ if(e.target.id==='dep-amount') previewDeposit(); });
}
