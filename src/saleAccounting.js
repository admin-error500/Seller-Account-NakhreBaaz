import {money,number,taxDetails} from './purchaseReconciliation.js';
export const saleOptionalAmounts=['listingPrice','otherDeduction','tds','tcs','unitCost','externalCost'];
export const saleOptionalText=['invoiceNumber','invoiceDate','hsn','buyerGstin','placeOfSupply','taxType'];
const supplied=v=>v!==null&&v!==undefined&&v!=='';
export const optionalMoney=v=>supplied(v)?money(v):null;
export function saleAccounting(sale,settlements=[],returns=[]){
  const tax=taxDetails(sale.qty,sale.price,sale.gstRate,sale.gstInclusive===true||sale.gstInclusive==='Yes');
  const linked=settlements.filter(s=>s.saleId===sale.id&&sale.id);
  const received=linked.reduce((a,s)=>a+number(s.amount),0);
  const fees=money(number(sale.fee)+number(sale.shipping)+number(sale.otherDeduction));
  const withholding=money(number(sale.tds)+number(sale.tcs));
  const orderReturns=returns.filter(r=>r.saleId===sale.id&&sale.id);
  const refunds=money(orderReturns.reduce((a,r)=>a+number(r.refund),0));
  const returnedUnits=returns.filter(r=>r.saleId===sale.id&&sale.id&&r.condition==='SELLABLE').reduce((a,r)=>a+number(r.qty),0);
  // Refunds are explicitly recorded separately; settlement deductions must exclude them.
  const expected=money(tax.total-fees-withholding-refunds);
  const difference=money(expected-received);
  const status=!linked.length?'Pending':difference===0?'Received':difference>0?'Partial / review':'Mismatch';
  const cost=supplied(sale.unitCost)?money(number(sale.unitCost)*Math.max(0,number(sale.qty)-returnedUnits)):null;
  // GST refund is not automatically treated as a GST credit note. Leave return profit for review.
  const profit=cost===null||orderReturns.length>0?null:money(tax.base-fees-cost-number(sale.externalCost));
  // Cash received already has actual marketplace deductions applied. Never subtract them again.
  const cashMargin=linked.length&&cost!==null&&!orderReturns.length?money(received-tax.tax-cost-number(sale.externalCost)):null;
  const totalPayoutGap=linked.length?money(tax.total-refunds-received):null;
  const cgst=sale.taxType==='CGST + SGST'?money(tax.tax/2):null;
  return {...tax,fees,withholding,refunds,expected,received:linked.length?money(received):null,difference:linked.length?difference:null,status,cost,profit,cashMargin,totalPayoutGap,cgst,sgst:cgst===null?null:money(tax.tax-cgst),igst:sale.taxType==='IGST'?tax.tax:null};
}
export function validateSale(sale){
  for(const key of saleOptionalAmounts){
    if(supplied(sale[key])&&(!Number.isFinite(Number(sale[key]))||Number(sale[key])<0))throw Error('Enter non-negative amounts in sale fields.');
  }
  if(sale.buyerGstin&&!/^[0-9]{2}[A-Z0-9]{13}$/.test(sale.buyerGstin))throw Error('Enter a valid 15-character buyer GSTIN or leave it blank.');
  if(sale.hsn&&!/^\d{4,8}$/.test(sale.hsn))throw Error('Enter a 4–8 digit HSN code or leave it blank.');
}
export function saleExport(sale,settlements,returns){
  const a=saleAccounting(sale,settlements,returns);
  return {taxableValue:a.base,gstAmount:a.tax,cgst:a.cgst,sgst:a.sgst,igst:a.igst,invoiceTotal:a.total,marketplaceDeductions:a.fees,withheldTax:a.withholding,expectedSettlement:a.expected,receivedSettlement:a.received,settlementDifference:a.difference,settlementStatus:a.status,totalPayoutGap:a.totalPayoutGap,cashMarginReceived:a.cashMargin,orderProfitEstimate:a.profit,profitStatus:a.profit===null?'Needs cost / return review':a.status==='Received'?'Reconciled estimate':'Provisional'};
}
