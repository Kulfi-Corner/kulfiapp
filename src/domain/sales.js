export function totalSold(sold){ return Object.keys(sold).reduce((a,f)=>a+(sold[f]||0),0); }
export function expectedRevenue(sold, priceOf){ return Object.keys(sold).reduce((a,f)=>a+(sold[f]||0)*priceOf(f),0); }
