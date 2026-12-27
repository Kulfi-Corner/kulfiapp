import { state } from './store.js';
import { nowStr } from '../shared/format.js';

export function creditTransactions(){ return state.creditTxns; }
export function owedBy(customer){ return state.customers[customer]||0; }
export function customersWithBalance(){ return Object.keys(state.customers).filter(n=>(state.customers[n]||0)>0.5); }

export function addCreditSale(customer, amount){
  state.customers[customer]=(state.customers[customer]||0)+amount;
  state.creditTxns.push({datetime:nowStr(), customer, type:'Credit sale', amount, method:'—'});
}
export function addRepayment(customer, amount, method){
  state.customers[customer]-=amount;
  state.creditTxns.push({datetime:nowStr(), customer, type:'Repayment', amount, method});
}
