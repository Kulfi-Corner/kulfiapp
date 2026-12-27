export function stockStatus(stock, reorderLevel){
  if(stock===0) return 'out';
  return stock<=reorderLevel ? 'low' : 'ok';
}
export function needsReorder(stock, reorderLevel){ return stock<=reorderLevel; }
