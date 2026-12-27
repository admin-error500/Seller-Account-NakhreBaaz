# NAKHREBAAZ Seller Hub

Seller dashboard for Meesho, Flipkart, Amazon and direct sales. This repository contains the Seller Hub.

## Run locally

Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` from the Seller Hub Supabase project in `.env.local`, then run:

```sh
npm ci
npm run dev
npm run build
```

## Purchase invoices

Open **Products & Stock** to view quantity and use Adjust Stock to enter the new total (choose New stock received for restocking). The separate T-Shirts section is removed from navigation. Historical receipts and stock adjustments remain visible in each product’s details. Previously saved attachment metadata and files remain unchanged, and existing invoice links still work. Enter their financial cost and invoices in **Purchases → Material Purchases** only. Historical T-shirt purchase payments and GST are retained in the stored records but excluded from Overview and Monthly Business Report totals. Stock references can match a financial invoice without registering a second financial document.

Material and equipment purchases support multiple product or fee invoices. Enter actual cash or card payment independently of the invoices. Upload a PDF, JPG or PNG, or enter document details manually. The reader uses PDF text when available and runs Tesseract OCR in the browser for images and scanned pages. All OCR assets are served by the app. Review the extracted fields before saving. Automatic reading accepts files up to 10 MB and PDFs up to 20 pages. Unfamiliar layouts or low-quality scans can require manual entry.

Use **Add invoices** from an existing purchase to add documents without changing its stock quantity or unit price. Use **Verify** to complete a legacy invoice attachment whose totals were never recorded. The actual payment field is editable on that form. Legacy payments display the prior calculated amount as an estimate until confirmed.

| Status | Condition |
| --- | --- |
| Pending | No invoice amounts have been received |
| Partially received | Received invoices total less than the payment |
| Reconciled | Received invoices equal the payment |
| Mismatch | Received invoices exceed the payment |

Overview and Monthly Reports show purchase payments, invoice totals, documented GST, pending amounts and amounts above payment. The monthly figures are grouped by purchase date and update when invoices arrive. Historical recorded GST estimates are shown separately. Documented GST still requires review for input tax credit eligibility.

## Database rollout

Apply `supabase/migrations/20261124043313_smart_invoice_reconciliation.sql` to the existing Seller Hub Supabase schema before deploying this app version. The migration adds payment and revision columns and backfills duplicate detection from existing invoice metadata while preserving purchase records. It uses the existing purchase and material RLS policies and private `purchase-invoices` bucket. The production project uses email authentication and owner-scoped purchase data.

## Automated checks

```sh
npm test
npx playwright install chromium
npm run test:browser
npm run build
```

The browser tests use a mocked Supabase API and exercise the production build, PDF text extraction and local OCR. To test the migration on an empty, disposable PostgreSQL 17 database, apply these files in order with `psql -v ON_ERROR_STOP=1`:

1. `tests/invoice-migration-fixture.sql`
2. `supabase/migrations/20261124043313_smart_invoice_reconciliation.sql`
3. `tests/invoice-migration-test.sql`

## Supplier advances

Record the supplier, amount, payment date and optional reference in **Supplier Advances**. After saving the purchase and verifying its invoices, choose **Apply supplier advance** in the purchase row actions. The supplier names must match. Enter direct purchase payments separately when recording the purchase. Enter 0 if the advance is the only payment so far.

The purchase shows the applied amount and remaining bill balance. Monthly cash movement counts an advance on its payment date and direct purchase payments on the purchase date. Applying an advance does not change stock or record another cash payment.

Apply all files in `supabase/migrations/` in order before deploying Supplier Advances. To validate against the disposable PostgreSQL fixture above, apply the supplier advances migration after the reconciliation migration, then run `tests/advance-migration-test.sql`.


## Sales, settlement reconciliation and GST register

Before deploying, apply the additive migration `20261227150000_sale_accounting.sql` to the correct Seller Hub database after inspecting the existing sales and settlement schema. It leaves all previous data intact. Verify the owner-scoped settlement foreign key and linked reference uniqueness.

Enter the listing price for reference and the actual per-unit invoiced selling price for GST calculation. Select the GST rate, inclusive/exclusive price, invoice number/date, HSN, place of supply, GST type and buyer GSTIN where applicable, based on the invoice. Record marketplace fees, shipping, other deductions and TDS/TCS separately as total order amounts. Enter the cost per unit, including direct printing/packaging costs as applicable, and other direct order costs only once. A blank cost means that profit is unknown.

Record actual received payments in Settlements. Link a payment to the relevant sale if the amount is specific to that sale; bulk payouts remain unlinked. Edit a previously recorded payment rather than recording it twice. Expected settlement subtracts marketplace deductions and withholding from the billed amount. An unmatched difference is marked for review. Profit is an order-level estimate based on taxable sales minus costs and fees, without subtracting the already-net settlement again; withholding is tracked separately. Returns require individual review of credit notes and profit. Not a full business net profit or statutory GST return.

Monthly Business Report exports a GST sales register CSV by invoice month (fallback to sale date for missing invoice dates). Check entries flagged for review, compare with tax invoices and credit notes, and review with your accountant before filing.
