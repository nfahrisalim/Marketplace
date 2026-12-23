-- Adds Stripe Connect payments to a database that already has supabase-schema.sql.
-- New projects do not need this file: supabase-schema.sql includes everything here.
-- It is safe to run more than once.

BEGIN;

-- Sellers who started Stripe onboarding, identified by email (stored in lowercase)
CREATE TABLE IF NOT EXISTS sellers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email VARCHAR(255) UNIQUE NOT NULL,
  stripe_account_id VARCHAR(255) UNIQUE NOT NULL,
  charges_enabled BOOLEAN DEFAULT FALSE,
  details_submitted BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Listings can now be sold
ALTER TABLE listings
  ADD COLUMN IF NOT EXISTS status VARCHAR(50) NOT NULL DEFAULT 'available'
    CONSTRAINT listings_status_check CHECK (status IN ('available', 'sold')),
  ADD COLUMN IF NOT EXISTS sold_at TIMESTAMPTZ;

-- One row per paid Checkout Session. Amounts are in cents.
-- status is 'paid', or 'refund_needed' when another buyer paid for the item first.
CREATE TABLE IF NOT EXISTS orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  listing_id UUID REFERENCES listings(id) ON DELETE SET NULL,
  buyer_email VARCHAR(255),
  seller_email VARCHAR(255) NOT NULL,
  seller_stripe_account_id VARCHAR(255) NOT NULL,
  amount_total INTEGER NOT NULL,
  platform_fee_amount INTEGER NOT NULL,
  currency VARCHAR(10) DEFAULT 'usd',
  stripe_checkout_session_id VARCHAR(255) UNIQUE NOT NULL,
  stripe_payment_intent_id VARCHAR(255),
  status VARCHAR(50) NOT NULL DEFAULT 'paid',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- The UNIQUE columns above already have indexes
CREATE INDEX IF NOT EXISTS idx_listings_status ON listings(status);
CREATE INDEX IF NOT EXISTS idx_orders_listing_id ON orders(listing_id);
CREATE INDEX IF NOT EXISTS idx_orders_seller_email ON orders(seller_email);
CREATE INDEX IF NOT EXISTS idx_orders_created_at ON orders(created_at DESC);

-- Payment data is reachable only with the secret key (the service_role role).
-- The public key ships to every browser, so opening these tables to it would let
-- anyone read buyer emails, mark items as sold, or swap a seller's Stripe account.
ALTER TABLE sellers ENABLE ROW LEVEL SECURITY;
ALTER TABLE orders ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON sellers, orders FROM anon, authenticated;
GRANT SELECT, INSERT, UPDATE ON sellers, orders TO service_role;
GRANT SELECT, UPDATE ON listings TO service_role;

DROP POLICY IF EXISTS "Server can manage sellers" ON sellers;
CREATE POLICY "Server can manage sellers" ON sellers
FOR ALL TO service_role USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Server can manage orders" ON orders;
CREATE POLICY "Server can manage orders" ON orders
FOR ALL TO service_role USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Server can update listings" ON listings;
CREATE POLICY "Server can update listings" ON listings
FOR UPDATE TO service_role USING (true) WITH CHECK (true);

-- Reuses the function created by supabase-schema.sql
DROP TRIGGER IF EXISTS update_sellers_updated_at ON sellers;
CREATE TRIGGER update_sellers_updated_at BEFORE UPDATE ON sellers
FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

COMMIT;
