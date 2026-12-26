import { creditTransactions, owedBy, customersWithBalance } from '../../data/credit.js';
import { fmt } from '../../shared/format.js';

export const markup = `
<div class="page" id="page-creditbook">
  <div class="slabel">Outstanding balances</div>
  <div class="kpi-bar">
    <div class="kpi-item"><label>Total receivable</label><div class="kv" id="cb-total">₹0</div></div>
    <div class="kpi-item"><label>Customers with balance</label><div class="kv" id="cb-count">0</div></div>
  </div>

  <div class="card" id="cb-customer-list">
    <div class="ctitle">📒 Customers who owe money</div>
    <div id="cb-list"></div>
    <div class="lempty" id="cb-empty" style="display:none;">No outstanding credit. All customers are settled.</div>
  </div>

  <div class="slabel">Record a repayment</div>
  <div class="card">
    <div class="ctitle">💰 Customer repayment</div>
    <div class="ce">
      <select id="repay-customer"></select>
      <div class="mwrap"><input class="mi" type="number" id="repay-amt" placeholder="Amount" min="0"></div>
      <select id="repay-method">
        <option value="cash">Cash</option>
        <option value="phonepe">PhonePe</option>
      </select>
      <button class="btn btn-p btn-sm" data-action="repay">Record repayment</button>
    </div>
    <div id="repay-err" class="err-inline" style="display:none;"></div>
  </div>

  <div class="slabel">Credit history — all transactions</div>
  <div class="card" style="padding:0;overflow:hidden;">
    <table class="ltable">
      <thead><tr><th>Date</th><th>Customer</th><th>Type</th><th>Amount</th><th>Method</th></tr></thead>
      <tbody id="cb-hist-body"></tbody>
    </table>
    <div class="lempty" id="cb-hist-empty">No credit transactions yet.</div>
  </div>
</div>
`;

export function renderCreditBook(){
  const names=customersWithBalance();
  const total=names.reduce((a,n)=>a+owedBy(n),0);
  document.getElementById('cb-total').textContent=fmt(total);
  document.getElementById('cb-count').textContent=names.length;

  const listEl=document.getElementById('cb-list'), emptyEl=document.getElementById('cb-empty');
  if(names.length===0){ listEl.innerHTML=''; emptyEl.style.display='block'; }
  else{
    emptyEl.style.display='none';
    listEl.innerHTML=names.sort((a,b)=>owedBy(b)-owedBy(a)).map(n=>
      `<div class="cust-row"><div><div class="cust-name">${n}</div><div class="cust-sub">Outstanding balance</div></div><div class="cust-bal">${fmt(owedBy(n))}</div></div>`
    ).join('');
  }

  const sel=document.getElementById('repay-customer');
  if(names.length===0){ sel.innerHTML='<option value="">No customers with balance</option>'; }
  else{ sel.innerHTML=names.sort().map(n=>`<option value="${n}">${n} (owes ${fmt(owedBy(n))})</option>`).join(''); }

  const tbody=document.getElementById('cb-hist-body'), hempty=document.getElementById('cb-hist-empty');
  const rows=[...creditTransactions()].reverse();
  if(rows.length===0){ tbody.innerHTML=''; hempty.style.display='block'; }
  else{ hempty.style.display='none';
    tbody.innerHTML=rows.map(t=>`<tr><td>${t.datetime}</td><td>${t.customer}</td><td><span class="badge ${t.type==='Credit sale'?'purple':'ok'}">${t.type}</span></td><td>${fmt(t.amount)}</td><td>${t.method==='—'?'—':t.method==='cash'?'Cash':'PhonePe'}</td></tr>`).join('');
  }
}
