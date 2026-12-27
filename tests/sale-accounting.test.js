import test from 'node:test';
import assert from 'node:assert/strict';
import {saleAccounting,saleExport,optionalMoney,validateSale} from '../src/saleAccounting.js';
import {entryChanges} from '../src/entryEdits.js';
const sale={id:'order-a',qty:1,price:140,listingPrice:140,gstRate:5,gstInclusive:true,taxType:'CGST + SGST',unitCost:70,fee:3,shipping:5};
test('140 invoice, 132 payout: GST based on invoice, deduction applied once',()=>{
 const a=saleAccounting(sale,[{saleId:sale.id,amount:132}]);
 assert.equal(a.total,140);assert.equal(a.base,133.33);assert.equal(a.tax,6.67);
 assert.equal(a.cgst+a.sgst,6.67);assert.equal(a.expected,132);assert.equal(a.received,132);
 assert.equal(a.status,'Received');assert.equal(a.profit,55.33);
});
test('120 payout with another 12 known charges, withholding is not profit loss',()=>{
 const a=saleAccounting({...sale,otherDeduction:9,tds:1,tcs:2},[{saleId:sale.id,amount:120}]);
 assert.equal(a.received,120);assert.equal(a.expected,120);assert.equal(a.profit,46.33);
 assert.equal(a.status,'Received');
});
test('unexplained gap is flagged without guessing shipping',()=>{
 const a=saleAccounting(sale,[{saleId:sale.id,amount:120},{amount:20}]);
 assert.equal(a.difference,12);assert.equal(a.status,'Partial / review');
 assert.equal(saleExport(sale,[],[]).profitStatus,'Provisional');
});
test('legacy values remain unknown, bulk payouts not applied to order',()=>{
 const a=saleAccounting({id:'legacy',qty:2,price:100,gstRate:5,gstInclusive:false},[{amount:210}]);
 assert.equal(a.total,210);assert.equal(a.profit,null);assert.equal(a.received,null);assert.equal(a.status,'Pending');
});
test('multiple linked payments, invoice actual differs from listing, zero cost valid',()=>{
 const a=saleAccounting({...sale,price:130,fee:0,shipping:0,unitCost:0,taxType:'IGST'},[{saleId:sale.id,amount:100},{saleId:sale.id,amount:30}]);
 assert.equal(a.total,130);assert.equal(a.igst,6.19);assert.equal(a.received,130);assert.equal(a.profit,123.81);
});
test('refund flags profit for manual review and reduces anticipated settlement once',()=>{
 const a=saleAccounting(sale,[],[{saleId:sale.id,refund:40,qty:1,condition:'SELLABLE'}]);
 assert.equal(a.expected,92);assert.equal(a.profit,null);
});
test('optional costs can be cleared without turning unknown into zero',()=>{
 assert.equal(optionalMoney(''),null);assert.equal(optionalMoney('0'),0);
 assert.deepEqual(entryChanges({unitCost:'70'},{unitCost:''},{unitCost:'number'}),{unitCost:null});
 assert.throws(()=>validateSale({hsn:'abc'}));assert.throws(()=>validateSale({unitCost:-1}));
});
test('actual payout cash margin does not deduct platform fees a second time',()=>{
 const a=saleAccounting(sale,[{saleId:sale.id,amount:132}]);
 assert.equal(a.cashMargin,55.33);assert.equal(a.totalPayoutGap,8);
 const b=saleAccounting({...sale,fee:0,shipping:0},[{saleId:sale.id,amount:120}]);
 assert.equal(b.cashMargin,43.33);assert.equal(b.totalPayoutGap,20);
 assert.equal(b.status,'Partial / review');assert.equal(b.profit,63.33);
});
