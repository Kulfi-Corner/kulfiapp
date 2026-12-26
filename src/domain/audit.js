export function netCollections({ phonepe, cash, credit, expCash, expPhonepe }){
  return phonepe+cash+credit-expCash-expPhonepe;
}
export function auditResult(diff){
  return Math.abs(diff)<1 ? 'balanced' : (diff>0 ? 'surplus' : 'short');
}
