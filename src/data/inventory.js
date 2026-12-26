import { state } from './store.js';
import { nowStr } from '../shared/format.js';

export function movements(){ return state.invHistory; }

// Every change to freezer stock goes through here, so stock and log stay together.
export function moveStock(flavour, qty, type, note){
  if(state.flavours[flavour]) state.flavours[flavour].freezer=(state.flavours[flavour].freezer||0)+qty;
  state.invHistory.push({datetime:nowStr(), flavour, type, qty, note});
}
