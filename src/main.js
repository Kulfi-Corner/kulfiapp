// Start-up only: load records, put the screens on the page, connect them.
import { loadState } from './data/flavours.js';
import { registerScreen, initNavigation } from './app/navigation.js';
import * as dashboard from './features/dashboard/view.js';
import * as inventory from './features/inventory/view.js';
import * as inventoryActions from './features/inventory/actions.js';
import * as cart from './features/cart/view.js';
import * as cartActions from './features/cart/actions.js';
import * as recon from './features/reconciliation/view.js';
import * as reconActions from './features/reconciliation/actions.js';
import * as creditBook from './features/credit-book/view.js';
import * as creditBookActions from './features/credit-book/actions.js';
import * as cashDeposit from './features/cash-deposit/view.js';
import * as cashDepositActions from './features/cash-deposit/actions.js';
import * as history from './features/history/view.js';
import * as admin from './features/admin/view.js';
import * as adminActions from './features/admin/actions.js';

// Order here is the order of the screens in the page.
const screens = [
  { id:'dashboard',   view:dashboard,   show:dashboard.refreshDashboard },
  { id:'inventory',   view:inventory,   show:inventory.renderInventory,     init:inventoryActions.init },
  { id:'cart',        view:cart,        show:cart.renderCartGrids,          init:cartActions.init },
  { id:'recon',       view:recon,       show:recon.updateReconTop,          init:reconActions.init },
  { id:'creditbook',  view:creditBook,  show:creditBook.renderCreditBook,   init:creditBookActions.init },
  { id:'cashdeposit', view:cashDeposit, show:cashDeposit.renderCashDeposit, init:cashDepositActions.init },
  { id:'history',     view:history,     show:history.renderHistory,         init:history.init },
  { id:'admin',       view:admin,       show:admin.renderAdmin,             init:adminActions.init },
];

loadState();
document.getElementById('headerDate').textContent=new Date().toLocaleDateString('en-IN',{weekday:'long',day:'numeric',month:'long',year:'numeric'});

const toastEl=document.getElementById('toast');
screens.forEach(s=>{
  toastEl.insertAdjacentHTML('beforebegin', s.view.markup);
  if(s.init) s.init(document.getElementById('page-'+s.id));
  registerScreen(s.id, s.show);
});
initNavigation(document.querySelector('.nav'));

cart.buildMorningGrid();
cart.buildEveningGrid();
dashboard.refreshDashboard();
