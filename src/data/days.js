import { state } from './store.js';

export function savedDays(){ return state.days; }
export function addDay(record){ state.days.push(record); }
