import {number, purchaseTotals} from './purchaseReconciliation.js';

// T-shirt entries are inventory receipts. Their invoices and payments are
// already recorded through Material Purchases, so never aggregate them.
export function financialPurchaseTotals(records) {
  return purchaseTotals([...records.materialPurchases, ...records.equipmentPurchases]);
}

export function stockPurchaseQuantity(value) {
  const qty = Number(value);
  if (!Number.isSafeInteger(qty) || qty <= 0) throw Error('Enter a positive whole quantity.');
  return qty;
}

// Keep the existing database contract without creating another paid invoice.
// purchaseOrderId is the optional stock receipt reference; unlike invoice,
// it does not reserve a financial invoice key across purchase categories.
export function stockPurchaseRecord(form) {
  return {
    productId: form.productId,
    qty: stockPurchaseQuantity(form.qty),
    supplier: form.supplier?.trim() || null,
    purchaseOrderId: form.purchaseOrderId?.trim() || null,
    date: form.date,
    rate: 0, gstRate: 0, gstInclusive: false,
    purchaseDiscount: 0, rewardsUsed: 0, actualPayment: 0,
    invoiceDetails: [],
  };
}

export function stockPurchaseExport(row) {
  return {
    id: row.id, productId: row.productId, qty: number(row.qty),
    supplier: row.supplier, reference: row.purchaseOrderId || row.invoice,
    date: row.date,
  };
}
