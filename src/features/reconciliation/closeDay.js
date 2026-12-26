// "Save day's record": writes the day, the balances, the ledger and the credit book together.
import { priceOf } from '../../data/flavours.js';
import { soldToday, clearTradingDay } from '../../data/tradingDay.js';
import { draftAmounts, draftCredits, draftCreditTotal, clearDraftAmounts, clearDraftCredits } from '../../data/draft.js';
import { addDay } from '../../data/days.js';
import { balancesAreSet, changeBalance, floorAtZero, addLedger } from '../../data/accounts.js';
import { addCreditSale } from '../../data/credit.js';
import { persist } from '../../data/store.js';
import { totalSold, expectedRevenue } from '../../domain/sales.js';
import { netCollections } from '../../domain/audit.js';
import { todayStr } from '../../shared/format.js';

function post(account, desc, amount){
  changeBalance(account, amount);
  addLedger(account, desc, amount);
}

// Returns false, and saves nothing, when there are no sales to record.
export function closeDay(){
  const { phonepe, cash, expCash, expPhonepe } = draftAmounts();
  const credit=draftCreditTotal();
  const sold=soldToday();
  const units=totalSold(sold), revenue=expectedRevenue(sold, priceOf);
  const net=netCollections({ phonepe, cash, credit, expCash, expPhonepe }), diff=net-revenue;
  if(units===0) return false;

  addDay({ date:todayStr(), dateISO:new Date().toISOString().split('T')[0], units, revenue, phonepay:phonepe, cash, credit, expenses:expCash+expPhonepe, net, diff, sold:{...sold}, credits:[...draftCredits()] });

  if(balancesAreSet()){
    if(cash>0) post('cash','Cash sales received',cash);
    if(expCash>0) post('cash','Cash expense',-expCash);
    if(phonepe>0) post('phonepe','PhonePe sales received',phonepe);
    if(expPhonepe>0) post('phonepe','PhonePe expense',-expPhonepe);
    floorAtZero('cash');
    floorAtZero('phonepe');
  }

  draftCredits().forEach(c=>{
    addCreditSale(c.name, c.amt);
    changeBalance('credit', c.amt);
    if(balancesAreSet()) addLedger('credit','Credit sale — '+c.name, c.amt);
  });

  clearTradingDay(); clearDraftCredits(); clearDraftAmounts();
  persist();
  return true;
}
