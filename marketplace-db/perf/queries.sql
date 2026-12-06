-- Q1. Seq Scan | 120ms
EXPLAIN (
    ANALYZE,
    BUFFERS
)
SELECT *
FROM listings l
    LEFT JOIN games g ON l.game_id = g.id
WHERE
    g.name = 'game_7'
    AND l.status = 'active'
    AND l.price BETWEEN 1000 AND 2500
ORDER BY l.price ASC
LIMIT 20;

-- Q2. Seq Scan | 125ms
EXPLAIN (
    ANALYZE,
    BUFFERS
)
SELECT *
FROM listings l
    JOIN games g ON l.game_id = g.id
WHERE
    g.name = 'game_7'
    AND l.status = 'active'
ORDER BY l.created_at DESC
LIMIT 20;

-- Q3. Seq Scan | 340ms
EXPLAIN (
    ANALYZE,
    BUFFERS
)
SELECT *
FROM listings l
WHERE
    l.name ILIKE '%dragon%';

-- Q4. Seq Scan | 450ms
EXPLAIN (
    ANALYZE,
    BUFFERS
)
SELECT *
FROM listings l
WHERE
    l.attrs @> '{"region": "RU"}';

-- Q5. Seq Scan | 65ms
EXPLAIN (
    ANALYZE,
    BUFFERS
)
SELECT *
FROM listings l
    JOIN users u ON l.seller_id = u.id
WHERE
    u.id = '01a23b54-daf8-7d19-8641-b08885201ca3'
    AND l.status = 'active';

-- Q6. Seq Scan | 20ms
EXPLAIN (
    ANALYZE,
    BUFFERS
)
SELECT o.id, o.status, o.unit_price * o.quantity AS price
FROM orders o
    JOIN users u ON o.buyer_id = u.id
WHERE
    o.buyer_id = '01a23b54-dbef-76f6-aa84-ee02f5e70cc6'
ORDER BY o.created_at DESC
LIMIT 20;

--- 3.3

-- Seq Scan | 250ms
EXPLAIN ANALYZE SELECT * FROM listings l WHERE status = 'active';

-- Bitmap Index Scan | 230ms
EXPLAIN ANALYZE SELECT * FROM listings l WHERE status = 'deleted';

-- Seq Scan | 0.02ms
EXPLAIN (
    ANALYZE,
    BUFFERS
)
SELECT *
FROM listings l
WHERE
    status = 'active'
LIMIT 20;

-- index only | 50ms
EXPLAIN (
    ANALYZE,
    BUFFERS
)
SELECT COUNT(*)
FROM listings l
WHERE
    status = 'active';