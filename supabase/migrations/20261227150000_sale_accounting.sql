-- Additive only; existing sales, settlement rows and RLS stay intact.
BEGIN;
ALTER TABLE public.sales
 ADD COLUMN IF NOT EXISTS listing_price numeric CHECK (listing_price >= 0),
 ADD COLUMN IF NOT EXISTS other_deduction numeric CHECK (other_deduction >= 0),
 ADD COLUMN IF NOT EXISTS tds numeric CHECK (tds >= 0),
 ADD COLUMN IF NOT EXISTS tcs numeric CHECK (tcs >= 0),
 ADD COLUMN IF NOT EXISTS unit_cost numeric CHECK (unit_cost >= 0),
 ADD COLUMN IF NOT EXISTS external_cost numeric CHECK (external_cost >= 0),
 ADD COLUMN IF NOT EXISTS invoice_number text,
 ADD COLUMN IF NOT EXISTS invoice_date date,
 ADD COLUMN IF NOT EXISTS hsn text,
 ADD COLUMN IF NOT EXISTS buyer_gstin text,
 ADD COLUMN IF NOT EXISTS place_of_supply text,
 ADD COLUMN IF NOT EXISTS tax_type text CHECK (tax_type IN ('CGST + SGST','IGST'));
ALTER TABLE public.settlements ADD COLUMN IF NOT EXISTS sale_id uuid REFERENCES public.sales(id) ON DELETE RESTRICT;
-- A linked payout belongs to the same seller and marketplace as its sale.
CREATE UNIQUE INDEX IF NOT EXISTS sales_owner_id_platform_uidx ON public.sales(owner_id,id,platform);
ALTER TABLE public.settlements ADD CONSTRAINT settlements_sale_owner_platform_fk
 FOREIGN KEY (owner_id,sale_id,platform) REFERENCES public.sales(owner_id,id,platform) ON DELETE RESTRICT;
CREATE UNIQUE INDEX IF NOT EXISTS linked_settlement_reference_uidx
 ON public.settlements (sale_id,lower(trim(reference))) WHERE sale_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS settlement_sale_id_idx ON public.settlements(sale_id);
COMMIT;
