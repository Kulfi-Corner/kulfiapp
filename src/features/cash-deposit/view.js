import { balancesAreSet, balance, deposits } from '../../data/accounts.js';
import { fmt } from '../../shared/format.js';

export const markup = `
<div class="page" id="page-cashdeposit">
  <div id="setup-panel" style="display:none;">
    <div class="setup-box">
      <h3>One-time setup — enter opening balances</h3>
      <p>Enter the current balances to start tracking. You only need to do this once.</p>
      <div style="display:flex;flex-direction:column;gap:10px;">
        <div class="setup-row"><label>Cash in hand (₹)</label><input type="number" id="setup-cash" value="0" min="0"></div>
        <div class="setup-row"><label>PhonePe balance (₹)</label><input type="number" id="setup-pp" value="0" min="0"></div>
        <div class="setup-row"><label>Credit receivables (₹)</label><input type="number" id="setup-cr" value="0" min="0"></div>
      </div>
      <div class="brow"><button class="btn btn-p" data-action="set-opening">Set opening balances</button></div>
    </div>
  </div>

  <div id="deposit-main" style="display:none;">
    <div class="slabel">Current balances</div>
    <div class="bal-grid">
      <div class="bal-card cash"><label>💵 Cash in hand</label><div class="bval" id="cd-cash-bal">₹0</div><div class="bsub">Available to deposit</div></div>
      <div class="bal-card pp"><label>📱 PhonePe balance</label><div class="bval" id="cd-pp-bal">₹0</div><div class="bsub">Digital wallet balance</div></div>
    </div>

    <div class="slabel">Record a cash deposit</div>
    <div class="card">
      <div class="ctitle">💳 Transfer cash → PhonePe</div>
      <div class="mrow">
        <div class="mlabel"><strong>Amount to deposit</strong><span>Will move from Cash in Hand to PhonePe</span></div>
        <div class="mwrap"><input class="mi" type="number" id="dep-amount" value="0" min="0"></div>
      </div>
      <div class="mrow">
        <div class="mlabel"><strong>Notes (optional)</strong><span>e.g. weekly deposit, expenses float</span></div>
        <input type="text" id="dep-notes" placeholder="Enter notes…" style="flex:1;padding:7px 12px;border:1px solid var(--border);border-radius:var(--radius);font-size:13px;background:var(--surface-2);color:var(--text-primary);">
      </div>
      <div id="dep-preview" style="display:none;margin-top:14px;">
        <div class="rbox info" id="dep-preview-box">
          <div class="rlabel">After deposit</div>
          <div style="display:flex;gap:32px;margin-top:8px;flex-wrap:wrap;">
            <div><div style="font-size:11px;color:var(--info-text);font-weight:600;">CASH IN HAND</div><div style="font-size:20px;font-weight:700;color:var(--info-text);" id="dep-after-cash">—</div></div>
            <div><div style="font-size:11px;color:var(--info-text);font-weight:600;">PHONEPE</div><div style="font-size:20px;font-weight:700;color:var(--info-text);" id="dep-after-pp">—</div></div>
          </div>
        </div>
      </div>
      <div id="dep-err" class="err-inline" style="display:none;"></div>
      <div class="brow"><button class="btn btn-p" data-action="deposit">Record deposit</button></div>
    </div>

    <div class="slabel">Deposit history</div>
    <div class="card" style="padding:0;overflow:hidden;">
      <table class="ltable">
        <thead><tr><th>Date &amp; time</th><th>Amount deposited</th><th>Cash after</th><th>PhonePe after</th><th>Notes</th></tr></thead>
        <tbody id="dep-hist-body"></tbody>
      </table>
      <div class="lempty" id="dep-hist-empty">No deposits recorded yet.</div>
    </div>

    <hr>
    <button class="btn btn-d btn-sm" data-action="reset-opening">Reset opening balances</button>
  </div>
</div>
`;

export function renderCashDeposit(){
  const setup=document.getElementById('setup-panel'), main=document.getElementById('deposit-main');
  if(!balancesAreSet()){ setup.style.display='block'; main.style.display='none'; }
  else{ setup.style.display='none'; main.style.display='block'; updateBalanceDisplay(); renderDepHist(); }
}
export function updateBalanceDisplay(){ document.getElementById('cd-cash-bal').textContent=fmt(balance('cash')); document.getElementById('cd-pp-bal').textContent=fmt(balance('phonepe')); }
export function renderDepHist(){
  const tbody=document.getElementById('dep-hist-body'), empty=document.getElementById('dep-hist-empty');
  const rows=[...deposits()].reverse();
  if(rows.length===0){ tbody.innerHTML=''; empty.style.display='block'; return; }
  empty.style.display='none';
  tbody.innerHTML=rows.map(d=>`<tr><td>${d.datetime}</td><td style="font-weight:600;color:var(--saffron-dark)">${fmt(d.amount)}</td><td>${fmt(d.cashAfter)}</td><td>${fmt(d.ppAfter)}</td><td>${d.notes}</td></tr>`).join('');
}
