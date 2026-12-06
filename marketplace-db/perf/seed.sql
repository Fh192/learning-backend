BEGIN;

SET LOCAL TIME ZONE 'UTC';

-- ========================================
-- 1. USERS
-- ========================================

INSERT INTO
    users (
        email,
        username,
        avatar,
        status,
        created_at,
        updated_at
    )
SELECT
    'user_' || i || '@' || (
        ARRAY[
            'gmail.com',
            'yandex.ru',
            'outlook.com',
            'mail.ru'
        ]
    ) [random(1, 4)],
    'user_' || i,
    CASE
        WHEN random() < 0.7 THEN 'https://static.example.com/' || md5(random()::TEXT) || '.webp'
        ELSE NULL
    END,
    CASE
        WHEN random() < 0.9 THEN 'active'
        ELSE 'deleted'
    END,
    ts,
    ts
FROM (
        SELECT i, now() - interval '1 day' * random(365, 730) AS ts
        FROM generate_series(1, 100000) AS g (i)
    ) u;

-- ========================================
-- 2. USER ROLES
-- ========================================

INSERT INTO
    user_roles (user_id, ROLE)
SELECT id, (ARRAY['user', 'seller']) [i]
FROM (
        SELECT id, random() AS rnd
        FROM users
    ) u
    CROSS JOIN generate_series(
        1, CASE
            WHEN rnd < 0.7 THEN 1
            ELSE 2
        END
    ) AS g (i);

-- ========================================
-- 3. GAMES
-- ========================================

INSERT INTO
    games (
        name,
        slug,
        created_at,
        updated_at
    )
SELECT 'game_' || i, 'game-' || i, now() - interval '730 days', now() - interval '730 days'
FROM generate_series(1, 100) AS g (i);

-- ========================================
-- 4. CATEGORIES
-- ========================================

INSERT INTO
    categories (
        name,
        slug,
        created_at,
        updated_at
    )
SELECT 'category_' || i, 'category-' || i, now() - interval '730 days', now() - interval '730 days'
FROM generate_series(1, 20) AS g (i);

-- ========================================
-- 5. GAME CATEGORIES
-- ========================================

INSERT INTO
    game_categories (game_id, category_id)
SELECT g.id, c.id
FROM games g
    CROSS JOIN categories c
WHERE
    random() < 0.3;

-- Гарантируем хотя бы одну категорию
-- для каждой игры.

INSERT INTO
    game_categories (game_id, category_id)
SELECT g.id, c.id
FROM games g
    CROSS JOIN (
        SELECT id
        FROM categories
        ORDER BY id
        LIMIT 1
    ) c
WHERE
    NOT EXISTS (
        SELECT 1
        FROM game_categories gc
        WHERE
            gc.game_id = g.id
    );

-- ========================================
-- 6. TEMPORARY LOOKUP TABLES
-- ========================================

CREATE TEMP TABLE seed_sellers ON
COMMIT
DROP AS
SELECT row_number() OVER (
        ORDER BY u.id
    )::int AS idx, u.id
FROM users u
    JOIN user_roles ur ON ur.user_id = u.id
    AND ur.role = 'seller'
WHERE
    u.status = 'active';

ALTER TABLE seed_sellers ADD PRIMARY KEY (idx);

CREATE TEMP TABLE seed_game_categories ON
COMMIT
DROP AS
SELECT row_number() OVER (
        ORDER BY game_id, category_id
    )::int AS idx, game_id, category_id
FROM game_categories;

ALTER TABLE seed_game_categories ADD PRIMARY KEY (idx);

CREATE TEMP TABLE seed_buyers ON
COMMIT
DROP AS
SELECT row_number() OVER (
        ORDER BY id
    )::int AS idx, id
FROM users
WHERE
    status = 'active';

ALTER TABLE seed_buyers ADD PRIMARY KEY (idx);

ANALYZE seed_sellers;

ANALYZE seed_game_categories;

ANALYZE seed_buyers;

-- ========================================
-- 7. LISTINGS
-- ========================================

WITH
    bounds AS (
        SELECT (
                SELECT count(*)::int
                FROM seed_sellers
            ) AS seller_count, (
                SELECT count(*)::int
                FROM seed_game_categories
            ) AS gc_count
    ),
    GENERATED AS MATERIALIZED (
        SELECT
            i,
            random(1, seller_count) AS seller_idx,
            random(1, gc_count) AS gc_idx,
            random() AS status_rnd,
            random() AS name_rnd,
            random(60, 10000) AS price,
            random(1, 1000) AS quantity,
            random(1, 6) AS server_idx,
            now() - interval '1 second' * random(0, 31536000) AS ts
        FROM generate_series(1, 3000000) AS g (i)
            CROSS JOIN bounds
    )
INSERT INTO
    listings (
        seller_id,
        game_id,
        category_id,
        name,
        description,
        status,
        price,
        quantity,
        attrs,
        created_at,
        updated_at
    )
SELECT
    s.id,
    gc.game_id,
    gc.category_id,
    CASE
        WHEN d.name_rnd < 0.01 THEN 'Dragon skin'
        ELSE (
            ARRAY[
                'Premium account',
                'Game currency',
                'Battle pass',
                'Rare weapon',
                'Character boost',
                'Starter pack',
                'Legendary armor',
                'Exclusive skin'
            ]
        ) [random(1, 8)]
    END || ' #' || d.i,
    'Marketplace product description #' || d.i,
    CASE
        WHEN d.status_rnd < 0.8 THEN 'active'
        WHEN d.status_rnd < 0.9 THEN 'paused'
        WHEN d.status_rnd < 0.95 THEN 'sold_out'
        ELSE 'deleted'
    END,
    d.price,
    CASE
        WHEN d.status_rnd >= 0.9
        AND d.status_rnd < 0.95 THEN 0
        ELSE d.quantity
    END,
    jsonb_build_object(
        'server',
        (
            ARRAY[
                'EU-1',
                'EU-2',
                'EU-3',
                'EU-4',
                'RU-1',
                'RU-2'
            ]
        ) [d.server_idx],
        'region',
        CASE
            WHEN d.server_idx <= 4 THEN 'EU'
            ELSE 'RU'
        END,
        'rarity',
        (
            ARRAY[
                'common',
                'rare',
                'epic',
                'legendary'
            ]
        ) [random(1, 4)],
        'level',
        random(1, 100)
    ),
    d.ts,
    d.ts
FROM
    GENERATED d
    JOIN seed_sellers s ON s.idx = d.seller_idx
    JOIN seed_game_categories gc ON gc.idx = d.gc_idx;

-- ========================================
-- 8. LISTINGS LOOKUP
-- ========================================

CREATE TEMP TABLE seed_listings ON
COMMIT
DROP AS
SELECT
    row_number() OVER (
        ORDER BY id
    )::int AS idx,
    id,
    seller_id,
    price,
    created_at
FROM listings;

ALTER TABLE seed_listings ADD PRIMARY KEY (idx);

ANALYZE seed_listings;

-- ========================================
-- 9. ORDERS
-- ========================================

WITH
    bounds AS (
        SELECT (
                SELECT count(*)::int
                FROM seed_listings
            ) AS listing_count, (
                SELECT count(*)::int
                FROM seed_buyers
            ) AS buyer_count
    ),
    GENERATED AS MATERIALIZED (
        SELECT
            i,
            random(1, listing_count) AS listing_idx,
            random(1, buyer_count) AS buyer_idx,
            buyer_count,
            random() AS status_rnd,
            random() AS date_rnd,
            random(1, 10) AS quantity
        FROM generate_series(1, 1000000) AS g (i)
            CROSS JOIN bounds
    )
INSERT INTO
    orders (
        listing_id,
        buyer_id,
        status,
        unit_price,
        quantity,
        created_at,
        updated_at
    )
SELECT l.id,

-- Покупатель не может купить собственный лот.
CASE
    WHEN b.id = l.seller_id THEN next_buyer.id
    ELSE b.id
END,
CASE
    WHEN d.status_rnd < 0.60 THEN 'completed'
    WHEN d.status_rnd < 0.75 THEN 'in_progress'
    WHEN d.status_rnd < 0.82 THEN 'delivered'
    WHEN d.status_rnd < 0.88 THEN 'awaiting_payment'
    WHEN d.status_rnd < 0.93 THEN 'canceled'
    WHEN d.status_rnd < 0.96 THEN 'unpaid'
    WHEN d.status_rnd < 0.99 THEN 'dispute'
    ELSE 'error'
END,
l.price,
d.quantity,
l.created_at + (now() - l.created_at) * d.date_rnd,
l.created_at + (now() - l.created_at) * d.date_rnd
FROM
    GENERATED d
    JOIN seed_listings l ON l.idx = d.listing_idx
    JOIN seed_buyers b ON b.idx = d.buyer_idx
    JOIN seed_buyers next_buyer ON next_buyer.idx = d.buyer_idx % d.buyer_count + 1;

COMMIT;

-- ========================================
-- 10. STATISTICS
-- ========================================

VACUUM ANALYZE;