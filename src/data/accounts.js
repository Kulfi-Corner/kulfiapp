import { state } from './store.js';
import { nowStr } from '../shared/format.js';

const FIELD = { cash:'cashInHand', phonepe:'phonePeBal', credit:'creditReceivables' };

export function balancesAreSet(){ return state.balancesSet; }
export function balance(account){ return state[FIELD[account]]; }
export function deposits(){ return state.depositHistory; }
export function ledger(){ return state.ledger; }

export function changeBalance(account, amount){ state[FIELD[account]]+=amount; }
export function floorAtZero(account){ state[FIELD[account]]=Math.max(0,state[FIELD[account]]); }

export function addLedger(account, desc, amount){
  state.ledger.push({ datetime: nowStr(), account, desc, amount, balanceAfter: balance(account) });
}

export function setOpeningBalances(cash, phonepe, credit){
  state.cashInHand=cash; state.phonePeBal=phonepe; state.creditReceivables=credit; state.balancesSet=true;
}
export function clearOpeningBalances(){ state.balancesSet=false; }

export function addDeposit(amount, notes){
  state.depositHistory.push({datetime:nowStr(), amount, cashAfter:state.cashInHand, ppAfter:state.phonePeBal, notes});
}
