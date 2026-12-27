// Amounts entered but not yet saved as a day's record.
import { state } from './store.js';

const amounts = { phonepe:0, cash:0, expCash:0, expPhonepe:0 };

export function draftAmounts(){ return { ...amounts }; }
export function setDraftAmount(name, value){ amounts[name]=parseFloat(value)||0; }
export function clearDraftAmounts(){ Object.keys(amounts).forEach(k=>amounts[k]=0); }

export function draftCredits(){ return state.credits; }
export function addDraftCredit(name, amt){ state.credits.push({name,amt}); }
export function removeDraftCredit(index){ state.credits.splice(index,1); }
export function clearDraftCredits(){ state.credits=[]; }
export function draftCreditTotal(){ return state.credits.reduce((a,c)=>a+c.amt,0); }
