import { activeFlavours, freezerOf, reorderOf } from '../../data/flavours.js';
import { movements } from '../../data/inventory.js';
import { stockStatus } from '../../domain/stock.js';
import { buildSimpleGrid } from '../../shared/quantityGrid.js';

export const markup = `
<div class="page" id="page-inventory">
  <div class="slabel">Freezer stock</div>
  <div class="card" style="padding:0;overflow:hidden;">
    <table class="inv-table">
      <thead><tr><th>Flavour</th><th class="num">Freezer stock</th><th class="num">Reorder level</th><th class="num">Status</th></tr></thead>
      <tbody id="inv-body"></tbody>
    </table>
  </div>
  <p style="font-size:12px;color:var(--text-muted);margin-top:6px;">Reorder levels are set in the Admin module under each flavour's settings.</p>

  <div class="slabel">Record supplier indent (new delivery)</div>
  <div class="card">
    <div class="ctitle">📦 Add indent to freezer</div>
    <p style="font-size:13px;color:var(--text-muted);margin-bottom:14px;">Enter quantities received from supplier. These will be added to freezer stock.</p>
    <div class="fg" id="indent-grid"></div>
    <div id="indent-err" class="err-inline" style="display:none;"></div>
    <div class="brow"><button class="btn btn-p" data-action="receive-indent">Add to freezer stock</button></div>
  </div>

  <div class="slabel">Inventory movement history</div>
  <div class="card" style="padding:0;overflow:hidden;">
    <table class="ltable">
      <thead><tr><th>Date &amp; time</th><th>Flavour</th><th>Type</th><th>Qty</th><th>Note</th></tr></thead>
      <tbody id="inv-hist-body"></tbody>
    </table>
    <div class="lempty" id="inv-hist-empty">No movements recorded yet.</div>
  </div>
</div>
`;

const BADGE = {
  out:'<span class="badge out">Out of stock</span>',
  low:'<span class="badge low">Reorder now</span>',
  ok:'<span class="badge ok">OK</span>',
};

export function renderInventory(){
  document.getElementById('inv-body').innerHTML = activeFlavours().map(f=>{
    const stock=freezerOf(f), reorder=reorderOf(f);
    return `<tr><td>${f}</td><td class="num"><strong>${stock}</strong></td><td class="num">${reorder}</td><td class="num">${BADGE[stockStatus(stock, reorder)]}</td></tr>`;
  }).join('');
  buildSimpleGrid('indent-grid', activeFlavours(), {});
  renderInvHistory();
}
function renderInvHistory(){
  const tbody=document.getElementById('inv-hist-body'), empty=document.getElementById('inv-hist-empty');
  const rows=[...movements()].reverse().slice(0,40);
  if(rows.length===0){ tbody.innerHTML=''; empty.style.display='block'; return; }
  empty.style.display='none';
  tbody.innerHTML=rows.map(h=>`<tr><td>${h.datetime}</td><td>${h.flavour}</td><td>${h.type}</td><td style="font-weight:600;color:${h.qty>0?'var(--ok-text)':'var(--err-text)'}">${h.qty>0?'+':''}${h.qty}</td><td>${h.note}</td></tr>`).join('');
}
