import { state, loadStored } from './store.js';

const DEFAULT_FLAVOURS = [
  'Malai','Kesar','Pista','Rose','Mango','Chocolate','Strawberry',
  'Badam','Coconut','Thandai','Sitaphal','Anjeer',
  'Butterscotch','Lychee','Gulab Jamun','Rabri','Orange','Papaya'
];

export function loadState(){
  loadStored();
  // Seed default flavours if none configured yet
  if(!state.flavours || Object.keys(state.flavours).length===0){
    state.flavours = {};
    DEFAULT_FLAVOURS.forEach(f=>{
      state.flavours[f] = { cost:25, price:50, reorder:10, active:true, freezer:20 };
    });
  }
}

export function activeFlavours(){ return Object.keys(state.flavours).filter(f=>state.flavours[f].active); }
export function allFlavours(){ return Object.keys(state.flavours); }
export function getFlavour(f){ return state.flavours[f]; }
export function priceOf(f){ return state.flavours[f] ? state.flavours[f].price : 50; }
export function freezerOf(f){ return state.flavours[f] ? (state.flavours[f].freezer||0) : 0; }
export function reorderOf(f){ return state.flavours[f] ? (state.flavours[f].reorder||0) : 0; }

export function createFlavour(name, { cost, price, reorder }){
  state.flavours[name] = { cost, price, reorder, active:true, freezer:0 };
}
export function updateFlavour(name, changes){ Object.assign(state.flavours[name], changes); }
