-- Q1. Index Scan | 1.5ms
CREATE INDEX idx_listings_price ON listings (price);

-- Q2. Index Scan | 1.3ms
CREATE INDEX idx_listings_active_date ON listings (created_at)
WHERE
    status = 'active';

-- Q3. Bitmap Index Scan | 160ms
CREATE EXTENSION IF NOT EXISTS pg_trgm;

CREATE INDEX idx_listings_name_trgm ON listings USING GIN (name gin_trgm_ops);

-- Q4. Bitmap Index Scan | 490ms
CREATE INDEX idx_listings_atts ON listings USING GIN (attrs jsonb_path_ops);

-- Q5. Bitmap Index Scan | 0.1ms
CREATE INDEX idx_listings_seller_id ON listings (seller_id, status);

-- Q6. Index Only | 0.06ms
CREATE INDEX idx_orders_date ON orders (buyer_id, created_at);