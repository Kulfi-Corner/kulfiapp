import { priceOf } from '../../data/flavours.js';
import { soldToday } from '../../data/tradingDay.js';
import { draftAmounts, draftCredits, draftCreditTotal } from '../../data/draft.js';
import { totalSold, expectedRevenue } from '../../domain/sales.js';
import { netCollections, auditResult } from '../../domain/audit.js';
import { fmt } from '../../shared/format.js';

export const markup = `
<div class="page" id="page-recon">
  <div class="slabel">Record today's collections, expenses, and credit sales</div>
  <div class="kpi-bar">
    <div class="kpi-item"><label>Expected revenue</label><div class="kv" id="r-exp-top">₹0</div></div>
    <div class="kpi-item"><label>Units sold</label><div class="kv" id="r-units-top">—</div></div>
  </div>

  <div class="card">
    <div class="ctitle">💵 Collections</div>
    <div class="mrow">
      <div class="mlabel"><strong>PhonePe / UPI</strong><span>Total from PhonePe app receipts</span></div>
      <div class="mwrap"><input class="mi" type="number" id="inp-phonepay" value="0" min="0" data-draft="phonepe"></div>
    </div>
    <div class="mrow">
      <div class="mlabel"><strong>Cash collected</strong><span>Physical cash counted in hand</span></div>
      <div class="mwrap"><input class="mi" type="number" id="inp-cash" value="0" min="0" data-draft="cash"></div>
    </div>
  </div>

  <div class="card">
    <div class="ctitle">🧾 Expenses</div>
    <div class="mrow">
      <div class="mlabel"><strong>Cash expense</strong><span>Paid from Cash in Hand</span></div>
      <div class="mwrap"><input class="mi" type="number" id="inp-exp-cash" value="0" min="0" data-draft="expCash"></div>
    </div>
    <div class="mrow">
      <div class="mlabel"><strong>PhonePe expense</strong><span>Paid from PhonePe balance</span></div>
      <div class="mwrap"><input class="mi" type="number" id="inp-exp-pp" value="0" min="0" data-draft="expPhonepe"></div>
    </div>
  </div>

  <div class="card">
    <div class="ctitle">📒 Credit sales</div>
    <div class="ce">
      <input type="text" id="credit-name" placeholder="Customer name" />
      <div class="mwrap"><input class="mi" type="number" id="credit-amt" placeholder="Amount" min="0"></div>
      <button class="btn btn-s btn-sm" data-action="add-credit">Add</button>
    </div>
    <div id="credit-tags"></div>
    <div class="mrow" style="border-top:1px solid var(--border);padding-top:10px;margin-top:8px;">
      <div class="mlabel"><strong>Total credit</strong></div>
      <div style="font-weight:600;font-size:14px;" id="credit-total-disp">₹0</div>
    </div>
  </div>

  <div class="card">
    <div class="ctitle">⚖️ Daily audit</div>
    <table class="rtable">
      <thead><tr><th>Item</th><th style="text-align:right">Amount</th></tr></thead>
      <tbody>
        <tr><td>PhonePe / UPI</td><td id="rt-pp">₹0</td></tr>
        <tr><td>Cash collected</td><td id="rt-cash">₹0</td></tr>
        <tr><td>Credit sales</td><td id="rt-credit">₹0</td></tr>
        <tr><td class="neg">Less: cash expense</td><td class="neg" id="rt-exp-cash">−₹0</td></tr>
        <tr><td class="neg">Less: PhonePe expense</td><td class="neg" id="rt-exp-pp">−₹0</td></tr>
        <tr class="trow"><td>Net collections</td><td id="rt-net">₹0</td></tr>
        <tr style="color:var(--text-secondary)"><td>Expected revenue</td><td id="rt-expected">₹0</td></tr>
      </tbody>
    </table>
    <div class="rbox info" id="recon-rbox">
      <div class="rlabel" id="rb-label">Awaiting data</div>
      <div class="rval" id="rb-val">—</div>
      <div class="rnote" id="rb-note">Complete cart operations first, then enter collections above.</div>
    </div>
    <div class="brow">
      <button class="btn btn-p" data-action="save-day">Save day's record</button>
      <button class="btn btn-s" data-action="go" data-to="cart">← Back to cart</button>
    </div>
  </div>
</div>
`;

export function updateReconTop(){
  const units=totalSold(soldToday()), rev=expectedRevenue(soldToday(), priceOf);
  document.getElementById('r-exp-top').textContent=fmt(rev);
  document.getElementById('r-units-top').textContent=units||'—';
  document.getElementById('rt-expected').textContent=fmt(rev);
  calcRecon();
}
export function renderCredits(){
  document.getElementById('credit-tags').innerHTML=draftCredits().map((c,i)=>`<span class="ctag">${c.name} — ${fmt(c.amt)}<span class="rm" data-action="remove-credit" data-index="${i}">×</span></span>`).join('');
  document.getElementById('credit-total-disp').textContent=fmt(draftCreditTotal());
}
export function calcRecon(){
  const { phonepe, cash, expCash, expPhonepe } = draftAmounts();
  const credit=draftCreditTotal();
  const net=netCollections({ phonepe, cash, credit, expCash, expPhonepe });
  const expected=expectedRevenue(soldToday(), priceOf);
  const diff=net-expected;
  document.getElementById('rt-pp').textContent=fmt(phonepe);
  document.getElementById('rt-cash').textContent=fmt(cash);
  document.getElementById('rt-credit').textContent=fmt(credit);
  document.getElementById('rt-exp-cash').textContent='−'+fmt(expCash);
  document.getElementById('rt-exp-pp').textContent='−'+fmt(expPhonepe);
  document.getElementById('rt-net').textContent=fmt(net);
  document.getElementById('rt-expected').textContent=fmt(expected);
  const box=document.getElementById('recon-rbox');
  if(totalSold(soldToday())===0){ box.className='rbox info'; document.getElementById('rb-label').textContent='Awaiting data'; document.getElementById('rb-val').textContent='—'; document.getElementById('rb-note').textContent='Complete cart operations first, then enter collections above.'; return; }
  const result=auditResult(diff), ok=result==='balanced';
  box.className='rbox '+(ok?'ok':'warn');
  document.getElementById('rb-label').textContent=ok?'Balanced':(result==='surplus'?'Surplus':'Shortfall');
  document.getElementById('rb-val').textContent=ok?'No difference':fmt(Math.abs(diff));
  document.getElementById('rb-note').textContent=ok?'Collections match expected revenue. Day is clean.':result==='surplus'?'Collections exceed expected revenue by '+fmt(diff)+'. Check for an uncounted credit sale or stock count error.':'Collections are short by '+fmt(Math.abs(diff))+'. Recheck PhonePe receipts, recount cash, or review stock quantities.';
}
