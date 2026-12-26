import { savedDays } from '../../data/days.js';
import { ledger } from '../../data/accounts.js';
import { auditResult } from '../../domain/audit.js';
import { fmt } from '../../shared/format.js';
import { onAction } from '../../shared/ui.js';

export const markup = `
<div class="page" id="page-history">
  <div class="tabset">
    <div class="ttab active" id="htab-days" data-action="tab" data-tab="days">Daily records</div>
    <div class="ttab" id="htab-ledger" data-action="tab" data-tab="ledger">Account ledger</div>
  </div>

  <div id="hist-days-view">
    <div class="slabel">Saved daily records</div>
    <div class="card" style="padding:0;overflow:hidden;">
      <table class="ltable">
        <thead><tr><th>Date</th><th>Units</th><th>Revenue</th><th>PhonePe</th><th>Cash</th><th>Credit</th><th>Expenses</th><th>Diff</th><th>Audit</th></tr></thead>
        <tbody id="hist-body"></tbody>
      </table>
      <div class="lempty" id="hist-empty">No saved days yet.</div>
    </div>

    <div class="slabel">Monthly summary</div>
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:14px;">
      <div class="card"><div class="ctitle">📅 This month</div><div id="monthly-summary"></div></div>
      <div class="card"><div class="ctitle">📈 Revenue — last 14 days</div><div class="bc" id="rev-chart"></div></div>
    </div>
  </div>

  <div id="hist-ledger-view" style="display:none;">
    <div class="slabel">Account ledger — every movement across all three accounts</div>
    <div class="ce" style="margin-bottom:14px;">
      <select id="ledger-filter">
        <option value="all">All accounts</option>
        <option value="cash">Cash in Hand</option>
        <option value="phonepe">PhonePe Balance</option>
        <option value="credit">Credit Receivables</option>
      </select>
    </div>
    <div class="card" style="padding:0;overflow:hidden;">
      <table class="ltable">
        <thead><tr><th>Date &amp; time</th><th>Account</th><th>Description</th><th>Amount</th><th>Balance after</th></tr></thead>
        <tbody id="ledger-body"></tbody>
      </table>
      <div class="lempty" id="ledger-empty">No transactions yet.</div>
    </div>
  </div>
</div>
`;

const DIFF_COLOUR = { balanced:'var(--ok-text)', surplus:'var(--warn-text)', short:'var(--err-text)' };

export function init(root){
  onAction(root, { 'tab': d=>histTab(d.tab) });
  root.addEventListener('change', e=>{ if(e.target.id==='ledger-filter') renderLedger(); });
}
function histTab(which){
  document.getElementById('hist-days-view').style.display = which==='days'?'block':'none';
  document.getElementById('hist-ledger-view').style.display = which==='ledger'?'block':'none';
  document.getElementById('htab-days').classList.toggle('active', which==='days');
  document.getElementById('htab-ledger').classList.toggle('active', which==='ledger');
  if(which==='ledger') renderLedger();
}
export function renderHistory(){
  const days=savedDays();
  const tbody=document.getElementById('hist-body'), empty=document.getElementById('hist-empty');
  if(days.length===0){ tbody.innerHTML=''; empty.style.display='block'; }
  else{ empty.style.display='none';
    tbody.innerHTML=[...days].reverse().map(d=>`<tr><td>${d.date}</td><td>${d.units}</td><td>${fmt(d.revenue)}</td><td>${fmt(d.phonepay)}</td><td>${fmt(d.cash)}</td><td>${fmt(d.credit)}</td><td>${fmt(d.expenses)}</td><td style="font-weight:600;color:${DIFF_COLOUR[auditResult(d.diff)]}">${d.diff>=0?'+':''}${fmt(d.diff)}</td><td><span class="badge ${auditResult(d.diff)==='balanced'?'ok':'low'}">${auditResult(d.diff)==='balanced'?'Balanced':'Mismatch'}</span></td></tr>`).join('');
  }
  const now=new Date();
  const mDays=days.filter(d=>{ const dt=new Date(d.dateISO); return dt.getMonth()===now.getMonth()&&dt.getFullYear()===now.getFullYear(); });
  const mU=mDays.reduce((a,d)=>a+d.units,0), mR=mDays.reduce((a,d)=>a+d.revenue,0), mE=mDays.reduce((a,d)=>a+d.expenses,0);
  document.getElementById('monthly-summary').innerHTML=`<div style="display:flex;flex-direction:column;gap:10px;"><div><div style="font-size:11px;color:var(--text-muted)">Days recorded</div><div style="font-size:20px;font-weight:700">${mDays.length}</div></div><div><div style="font-size:11px;color:var(--text-muted)">Units sold</div><div style="font-size:20px;font-weight:700">${mU}</div></div><div><div style="font-size:11px;color:var(--text-muted)">Revenue</div><div style="font-size:20px;font-weight:700;color:var(--saffron-dark)">${fmt(mR)}</div></div><div><div style="font-size:11px;color:var(--text-muted)">Expenses</div><div style="font-size:20px;font-weight:700">${fmt(mE)}</div></div><div><div style="font-size:11px;color:var(--text-muted)">Gross profit</div><div style="font-size:20px;font-weight:700;color:var(--ok-text)">${fmt(mR-mE)}</div></div></div>`;
  const last14=[...days].slice(-14);
  const maxR=Math.max(...last14.map(d=>d.revenue),1);
  document.getElementById('rev-chart').innerHTML=last14.length===0?'<div style="color:var(--text-muted);font-size:13px;">No data yet.</div>':last14.map(d=>{ const pct=Math.round((d.revenue/maxR)*100); const lbl=d.date.split(' ').slice(0,2).join(' '); return `<div class="br"><div class="bl">${lbl}</div><div class="bo"><div class="bi" style="width:${pct}%"></div></div><div class="bv">${fmt(d.revenue)}</div></div>`; }).join('');
}
function renderLedger(){
  const filter=document.getElementById('ledger-filter').value;
  const tbody=document.getElementById('ledger-body'), empty=document.getElementById('ledger-empty');
  const rows=[...ledger()].reverse().filter(l=>filter==='all'||l.account===filter);
  if(rows.length===0){ tbody.innerHTML=''; empty.style.display='block'; return; }
  empty.style.display='none';
  const accName={cash:'Cash in Hand',phonepe:'PhonePe',credit:'Credit Receivables'};
  tbody.innerHTML=rows.map(l=>`<tr><td>${l.datetime}</td><td><span class="badge ${l.account==='cash'?'low':l.account==='phonepe'?'info':'purple'}">${accName[l.account]}</span></td><td>${l.desc}</td><td style="font-weight:600;color:${l.amount>=0?'var(--ok-text)':'var(--err-text)'}">${l.amount>=0?'+':''}${fmt(l.amount)}</td><td>${fmt(l.balanceAfter)}</td></tr>`).join('');
}
