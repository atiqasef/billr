-- Performance indexes for Billr hot paths.
-- Do NOT auto-apply from the app. Run manually when ready.
-- Column names match lib/db/schema.ts.

CREATE INDEX IF NOT EXISTS invoices_user_id_idx
  ON invoices (user_id);

CREATE INDEX IF NOT EXISTS invoices_user_id_status_idx
  ON invoices (user_id, status);

CREATE INDEX IF NOT EXISTS invoices_user_id_created_at_idx
  ON invoices (user_id, created_at);

CREATE INDEX IF NOT EXISTS line_items_invoice_id_idx
  ON line_items (invoice_id);

CREATE INDEX IF NOT EXISTS clients_user_id_idx
  ON clients (user_id);
