// The only file that reads or writes browser storage.
const KEY = 'kulfi4_state';

export const state = {
  flavours:{},        // { name: { cost, price, reorder, active, freezer } }
  morning:{}, evening:{}, sold:{}, credits:[],
  days:[], invHistory:[],
  balancesSet:false,
  cashInHand:0, phonePeBal:0, creditReceivables:0,
  depositHistory:[],
  customers:{},
  creditTxns:[],
  ledger:[],
};

export function persist(){ try{ localStorage.setItem(KEY, JSON.stringify(state)); }catch(e){} }

export function loadStored(){
  try{ const raw = localStorage.getItem(KEY); if(raw) Object.assign(state, JSON.parse(raw)); }catch(e){}
}
