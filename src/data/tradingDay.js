import { state } from './store.js';

export function morningLoad(){ return state.morning; }
export function eveningReturn(){ return state.evening; }
export function soldToday(){ return state.sold; }

export function setMorningLoad(load){ state.morning=load; }
export function setEveningResult(returned, sold){ state.evening=returned; state.sold=sold; }
export function clearTradingDay(){ state.morning={}; state.evening={}; state.sold={}; }
