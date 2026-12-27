import { activeFlavours, priceOf, freezerOf, reorderOf } from '../../data/flavours.js';
import { morningLoad, eveningReturn, soldToday } from '../../data/tradingDay.js';
import { totalSold, expectedRevenue } from '../../domain/sales.js';
import { stockStatus } from '../../domain/stock.js';
import { fmt } from '../../shared/format.js';
import { buildGrid } from '../../shared/quantityGrid.js';

export const markup = `
<div class="page" id="page-cart">
  <div class="steps">
    <div class="stab active" id="stab-1" data-action="go-step" data-step="1">1 · Morning load-out</div>
    <div class="stab" id="stab-2" data-action="go-step" data-step="2">2 · Evening return</div>
    <div class="stab" id="stab-3" data-action="go-step" data-step="3">3 · Units sold</div>
  </div>

  <div class="scontent active" id="sc-1">
    <div class="slabel">Enter how many of each flavour are loaded onto the cart this morning</div>
    <div class="card">
      <div class="ctitle">🌅 Morning load-out</div>
      <p style="font-size:12px;color:var(--text-muted);margin-bottom:12px;">Quantities cannot exceed available freezer stock. Blocked flavours are shown in red.</p>
      <div id="morning-grid"></div>
      <div id="morning-err" class="err-inline" style="display:none;"></div>
      <div class="brow"><button class="btn btn-p" data-action="save-load">Save morning stock →</button></div>
    </div>
  </div>

  <div class="scontent" id="sc-2">
    <div class="slabel">Enter what's left on the cart at end of day — these return to the freezer</div>
    <div class="card">
      <div class="ctitle">🌇 Evening return</div>
      <div id="evening-grid"></div>
      <div class="brow">
        <button class="btn btn-p" data-action="save-return">Calculate units sold →</button>
        <button class="btn btn-s" data-action="go-step" data-step="1">← Back</button>
      </div>
    </div>
  </div>

  <div class="scontent" id="sc-3">
    <div class="slabel">Units sold today — opening minus closing stock</div>
    <div class="kpi-bar">
      <div class="kpi-item"><label>Total sold</label><div class="kv" id="c-total">—</div></div>
      <div class="kpi-item"><label>Expected revenue</label><div class="kv" id="c-rev">—</div></div>
      <div class="kpi-item"><label>Flavours moved</label><div class="kv" id="c-count">—</div></div>
    </div>
    <div class="card">
      <div class="ctitle">📊 Breakdown by flavour</div>
      <div id="sold-list"></div>
    </div>
    <div class="brow">
      <button class="btn btn-p" data-action="go" data-to="recon">Go to reconciliation →</button>
      <button class="btn btn-s" data-action="go-step" data-step="2">← Edit closing stock</button>
    </div>
  </div>
</div>
`;

const STOCK_CLASS = { out:'err', low:'warn', ok:'' };

export function renderCartGrids(){ buildMorningGrid(); buildEveningGrid(); }
export function buildEveningGrid(){ buildGrid('evening-grid', eveningReturn(), morningLoad()); }
export function buildMorningGrid(){
  const g=document.getElementById('morning-grid'); if(!g) return; g.innerHTML='';
  const af=activeFlavours();
  if(af.length===0){ g.innerHTML='<div style="color:var(--text-muted);font-size:13px;">No active flavours configured. Add flavours in the Admin module.</div>'; return; }
  const rows=af.map(f=>{
    const val=morningLoad()[f]||0, stock=freezerOf(f), off=stock===0?'disabled':'';
    return `<tr class="${off?'blocked':''}"><td>${f}</td><td class="num fsub ${STOCK_CLASS[stockStatus(stock, reorderOf(f))]}">${stock}</td><td class="num"><div class="qw"><button class="qb" data-action="step-load" data-flavour="${f}" data-delta="-1" ${off}>−</button><input class="qi" id="morning-grid-${f}" data-flavour="${f}" value="${val}" min="0" max="${stock}" ${off}><button class="qb" data-action="step-load" data-flavour="${f}" data-delta="1" ${off}>+</button></div></td></tr>`;
  });
  g.innerHTML=`<table class="ltable qtable"><thead><tr><th>Flavour</th><th class="num">In freezer</th><th class="num">Load on cart</th></tr></thead><tbody>${rows.join('')}</tbody></table>`;
}
export function goStep(n){
  document.querySelectorAll('.scontent').forEach(s=>s.classList.remove('active'));
  document.querySelectorAll('.stab').forEach((t,i)=>{ t.classList.remove('active','done'); if(i+1<n) t.classList.add('done'); });
  document.getElementById('sc-'+n).classList.add('active');
  document.getElementById('stab-'+n).classList.add('active');
}
export function renderUnitsSold(loadedFlavours){
  const sold=soldToday();
  document.getElementById('c-total').textContent=totalSold(sold);
  document.getElementById('c-rev').textContent=fmt(expectedRevenue(sold, priceOf));
  document.getElementById('c-count').textContent=loadedFlavours.filter(f=>sold[f]>0).length;
  const rows=loadedFlavours.filter(f=>sold[f]>0).map(f=>`<tr><td>${f}</td><td class="num">${sold[f]}</td><td class="num">${fmt(priceOf(f))}</td><td class="num">${fmt(sold[f]*priceOf(f))}</td></tr>`);
  document.getElementById('sold-list').innerHTML=rows.length?`<table class="ltable qtable"><thead><tr><th>Flavour</th><th class="num">Sold</th><th class="num">Price</th><th class="num">Revenue</th></tr></thead><tbody>${rows.join('')}</tbody></table>`:'';
}
