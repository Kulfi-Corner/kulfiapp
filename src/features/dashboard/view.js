import { activeFlavours, allFlavours, priceOf, freezerOf, reorderOf } from '../../data/flavours.js';
import { soldToday } from '../../data/tradingDay.js';
import { draftAmounts, draftCreditTotal } from '../../data/draft.js';
import { savedDays } from '../../data/days.js';
import { balancesAreSet, balance } from '../../data/accounts.js';
import { totalSold, expectedRevenue } from '../../domain/sales.js';
import { netCollections, auditResult } from '../../domain/audit.js';
import { stockStatus, needsReorder } from '../../domain/stock.js';
import { fmt } from '../../shared/format.js';

export const markup = `
<div class="page active" id="page-dashboard">
  <div class="slabel">Account balances</div>
  <div class="bal-grid">
    <div class="bal-card cash"><label>💵 Cash in Hand</label><div class="bval" id="d-bal-cash">—</div><div class="bsub">Physical cash on hand</div></div>
    <div class="bal-card pp"><label>📱 PhonePe Balance</label><div class="bval" id="d-bal-pp">—</div><div class="bsub">Digital wallet balance</div></div>
    <div class="bal-card cr"><label>📒 Credit Receivables</label><div class="bval" id="d-bal-cr">—</div><div class="bsub">Owed by customers</div></div>
  </div>

  <div class="slabel">Today at a glance</div>
  <div class="kpi-bar">
    <div class="kpi-item"><label>Units sold</label><div class="kv" id="d-units">—</div></div>
    <div class="kpi-item"><label>Revenue</label><div class="kv" id="d-revenue">—</div></div>
    <div class="kpi-item"><label>Expenses</label><div class="kv" id="d-expenses">—</div></div>
    <div class="kpi-item"><label>Audit</label><div class="kv sm" id="d-audit">Pending</div></div>
  </div>

  <div class="slabel">Inventory alerts</div>
  <div class="card">
    <div class="ctitle">⚠️ Low stock &amp; reorder alerts</div>
    <div id="dash-alerts"><div style="color:var(--text-muted);font-size:13px;">No alerts. All flavours have sufficient stock.</div></div>
  </div>

  <div style="display:grid;grid-template-columns:1fr 1fr;gap:14px;">
    <div class="card"><div class="ctitle">📈 Top sellers (all time)</div><div class="bc" id="dash-top"><div style="color:var(--text-muted);font-size:13px;">No data yet.</div></div></div>
    <div class="card"><div class="ctitle">📉 Lowest sellers (all time)</div><div class="bc" id="dash-low"><div style="color:var(--text-muted);font-size:13px;">No data yet.</div></div></div>
  </div>

  <div class="slabel">Recent days</div>
  <div class="card" style="padding:0;overflow:hidden;">
    <table class="ltable"><thead><tr><th>Date</th><th>Units</th><th>Revenue</th><th>Expenses</th><th>Audit</th></tr></thead><tbody id="dash-hist"></tbody></table>
    <div class="lempty" id="dash-hist-empty">No saved days yet.</div>
  </div>
</div>
`;

const AUDIT_TEXT = { balanced:'✅ Balanced', surplus:'⚠️ Surplus', short:'⚠️ Short' };

export function refreshDashboard(){
  const units=totalSold(soldToday()), rev=expectedRevenue(soldToday(), priceOf);
  const { phonepe, cash, expCash, expPhonepe } = draftAmounts();
  document.getElementById('d-units').textContent=units||'—';
  document.getElementById('d-revenue').textContent=units?fmt(rev):'—';
  document.getElementById('d-expenses').textContent=(expCash+expPhonepe)?fmt(expCash+expPhonepe):'—';
  const set=balancesAreSet();
  document.getElementById('d-bal-cash').textContent=set?fmt(balance('cash')):'Not set up';
  document.getElementById('d-bal-pp').textContent=set?fmt(balance('phonepe')):'Not set up';
  document.getElementById('d-bal-cr').textContent=set?fmt(balance('credit')):'Not set up';

  const diff=netCollections({ phonepe, cash, credit:draftCreditTotal(), expCash, expPhonepe })-rev;
  let auditTxt='—';
  if(units>0 && (phonepe>0||cash>0)) auditTxt = AUDIT_TEXT[auditResult(diff)];
  document.getElementById('d-audit').textContent=auditTxt;

  const alertsEl=document.getElementById('dash-alerts');
  const alerts=activeFlavours().filter(f=>needsReorder(freezerOf(f), reorderOf(f)));
  alertsEl.innerHTML = alerts.length===0
    ? '<div style="color:var(--text-muted);font-size:13px;">No alerts. All flavours have sufficient stock.</div>'
    : alerts.map(f=>{ const isOut=stockStatus(freezerOf(f), reorderOf(f))==='out'; return `<span class="badge ${isOut?'out':'low'}" style="margin:3px;">${f} — ${freezerOf(f)} left${isOut?' (OUT)':''}</span>`; }).join('');

  const days=savedDays();
  const totals={}; allFlavours().forEach(f=>totals[f]=0);
  days.forEach(d=>Object.keys(d.sold||{}).forEach(f=>{ if(totals[f]!==undefined) totals[f]+=(d.sold[f]||0); }));
  const sorted=[...allFlavours()].sort((a,b)=>totals[b]-totals[a]);
  const maxV=totals[sorted[0]]||1;
  const barHTML=arr=>arr.map(f=>{ const pct=Math.round((totals[f]/maxV)*100); return `<div class="br"><div class="bl">${f}</div><div class="bo"><div class="bi" style="width:${pct}%"></div></div><div class="bv">${totals[f]}</div></div>`; }).join('')||'<div style="color:var(--text-muted);font-size:13px;">No data yet.</div>';
  document.getElementById('dash-top').innerHTML=barHTML(sorted.slice(0,5));
  document.getElementById('dash-low').innerHTML=barHTML(sorted.slice(-5).reverse());

  const tbody=document.getElementById('dash-hist'), empty=document.getElementById('dash-hist-empty');
  if(days.length===0){ tbody.innerHTML=''; empty.style.display='block'; }
  else{ empty.style.display='none';
    tbody.innerHTML=[...days].reverse().slice(0,7).map(d=>{ const result=auditResult(d.diff); return `<tr><td>${d.date}</td><td>${d.units}</td><td>${fmt(d.revenue)}</td><td>${fmt(d.expenses)}</td><td><span class="badge ${result==='balanced'?'ok':'low'}">${result==='balanced'?'Balanced':(result==='surplus'?'Surplus '+fmt(d.diff):'Short '+fmt(Math.abs(d.diff)))}</span></td></tr>`; }).join('');
  }
}
