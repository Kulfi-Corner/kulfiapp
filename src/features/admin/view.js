import { getFlavour, allFlavours } from '../../data/flavours.js';
import { showErr } from '../../shared/ui.js';

export const markup = `
<div class="page" id="page-admin">
  <div class="slabel">Add a new flavour</div>
  <div class="card">
    <div class="ctitle">➕ New flavour</div>
    <div class="new-flavour-form">
      <div class="nff-field"><label>Flavour Name *</label><input type="text" id="nf-name" placeholder="e.g. Pista"></div>
      <div class="nff-field"><label>Purchase Cost (₹) *</label><input type="number" id="nf-cost" min="0" value="0"></div>
      <div class="nff-field"><label>Selling Price (₹) *</label><input type="number" id="nf-price" min="0" value="50"></div>
      <div class="nff-field"><label>Reorder Level *</label><input type="number" id="nf-reorder" min="0" value="10"></div>
      <button class="btn btn-p" data-action="add-flavour">Add flavour</button>
    </div>
    <div id="nf-err" class="err-inline" style="display:none;"></div>
  </div>

  <div class="slabel">All flavours</div>
  <div class="card" style="padding:0;overflow:hidden;">
    <table class="admin-table">
      <thead><tr><th>Flavour Name</th><th class="num">Purchase Cost</th><th class="num">Selling Price</th><th class="num">Reorder Level</th><th class="num">Active</th><th>Save</th></tr></thead>
      <tbody id="admin-body"></tbody>
    </table>
  </div>
  <p style="font-size:12px;color:var(--text-muted);margin-top:8px;">Deactivated flavours are hidden from Inventory and Cart Operations for new entries, but remain visible in historical records. Changes to price or cost apply only to future transactions.</p>
</div>
`;

export function cssId(name){ return name.replace(/[^a-zA-Z0-9]/g,'_'); }

export function renderAdmin(){
  showErr('nf-err',null);
  const names=allFlavours().sort();
  document.getElementById('admin-body').innerHTML = names.map(f=>{
    const fl=getFlavour(f);
    return `<tr class="${fl.active?'':'inactive'}" id="admin-row-${cssId(f)}">
      <td>${f}</td>
      <td class="num"><input class="ai" id="adm-cost-${cssId(f)}" value="${fl.cost}" min="0" step="0.01"></td>
      <td class="num"><input class="ai" id="adm-price-${cssId(f)}" value="${fl.price}" min="0" step="0.01"></td>
      <td class="num"><input class="ai" id="adm-reorder-${cssId(f)}" value="${fl.reorder}" min="0"></td>
      <td class="num"><label class="toggle"><input type="checkbox" id="adm-active-${cssId(f)}" ${fl.active?'checked':''}><span class="toggle-slider"></span></label></td>
      <td><button class="btn btn-s btn-sm" data-action="save-flavour" data-flavour="${f}">Save</button></td>
    </tr>`;
  }).join('');
}
