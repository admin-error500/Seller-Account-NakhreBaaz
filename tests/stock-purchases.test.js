import test from 'node:test';
import assert from 'node:assert/strict';
import {financialPurchaseTotals,stockPurchaseRecord,stockPurchaseQuantity,stockPurchaseExport} from '../src/stockPurchases.js';
import {productStock,entryChanges,validateStockEdit} from '../src/entryEdits.js';
import {invoiceLinksForCsv,linkedInvoicePath} from '../src/purchaseInvoiceLinks.js';

test('stock receipt ignores prices and GST, including values left in the form',()=>{
  const receipt=stockPurchaseRecord({productId:'tee',qty:'25',supplier:'Vendor',purchaseOrderId:'INV-1',date:'2026-12-27',rate:200,gstRate:5,actualPayment:5000,purchaseDiscount:2,invoice:'INV-1',invoicePath:'owner/old.pdf'});
  assert.equal(receipt.qty,25);
  assert.equal(receipt.rate,0);
  assert.equal(receipt.gstRate,0);
  assert.equal(receipt.actualPayment,0);
  assert.equal(receipt.purchaseDiscount,0);
  assert.equal(receipt.invoice,undefined);
  assert.equal(receipt.invoicePath,undefined);
  assert.equal(receipt.purchaseOrderId,'INV-1');
  assert.deepEqual(receipt.invoiceDetails,[]);
});
test('stock receipt requires a positive whole quantity',()=>{
  for (const value of ['',0,-1,0.5,'abc',Infinity]) assert.throws(()=>stockPurchaseQuantity(value));
  assert.equal(stockPurchaseQuantity('12'),12);
});
test('financial totals exclude both historical and new T-shirt receipts',()=>{
  const historical={qty:25,rate:200,gstRate:5,actualPayment:5250,invoiceDetails:[{kind:'Product',verified:true,amount:5250,gst:250}]};
  const material={qty:25,rate:200,gstRate:5,actualPayment:5250,invoiceDetails:[{kind:'Product',verified:true,amount:5250,gst:250}]};
  const equipment={actualPayment:1000,invoiceDetails:[{kind:'Product',verified:true,amount:1000,gst:0}]};
  const totals=financialPurchaseTotals({purchases:[historical,stockPurchaseRecord({productId:'tee',qty:10})],materialPurchases:[material],equipmentPurchases:[equipment]});
  assert.deepEqual(totals,{paid:6250,invoiceTotal:6250,tax:250,recordedTax:250,pending:0,mismatch:0});
  assert.equal(historical.actualPayment,5250);
});
test('new receipt and quantity edit increase stock without touching legacy amount',()=>{
  const data={products:[{id:'tee'}],purchases:[{id:'old',productId:'tee',qty:10,actualPayment:5250},{id:'new',...stockPurchaseRecord({productId:'tee',qty:25})}],stockAdjustments:[],sales:[],returns:[],production:[]};
  assert.equal(productStock(data).tee,35);
  const changes=entryChanges({qty:'10'},{qty:'12'},{qty:'number'});
  assert.deepEqual(changes,{qty:12});
  validateStockEdit('purchases',data,'old',changes);
  data.purchases[0]={...data.purchases[0],...changes};
  assert.equal(productStock(data).tee,37);
  assert.equal(data.purchases[0].actualPayment,5250);
});
test('stock CSV omits payment and attachments; previously exported invoice links still work',()=>{
  const row={id:'stock',productId:'tee',qty:10,purchaseOrderId:'INV-1',invoicePath:'owner/test.pdf',actualPayment:1000,rate:100};
  const csv=stockPurchaseExport(row);
  const oldLinks=invoiceLinksForCsv('purchases',row,'https://seller-account-nakhrebaaz.vercel.app/');
  assert.equal(csv.reference,'INV-1');
  assert.equal(csv.actualPayment,undefined);
  assert.equal(csv.rate,undefined);
  assert.equal(csv.invoicePath,undefined);
  assert.equal(csv.invoice_link_1,undefined);
  assert.equal(linkedInvoicePath({purchases:[row]},new URL(oldLinks.invoice_link_1)),row.invoicePath);
});


test('stock remains accurate after replacing separate receipts navigation with product stock adjustments',()=>{
  const data={products:[{id:'tee'}],purchases:[{id:'old',productId:'tee',qty:20,actualPayment:1000}],stockAdjustments:[{productId:'tee',qtyChange:15,reason:'New stock received'}],sales:[{id:'sale',productId:'tee',qty:3}],returns:[{saleId:'sale',condition:'SELLABLE',qty:1}],production:[]};
  assert.equal(productStock(data).tee,33);
  assert.equal(data.purchases[0].actualPayment,1000);
});
