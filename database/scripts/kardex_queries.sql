-- ====================================================================
-- EnterpriseStock — Consultas SQL Empresariales sobre Oracle Database
-- Archivo: database/scripts/kardex_queries.sql
-- Ejecutar en DBeaver conectado a: ENTERPRISE_STOCK @ FREEPDB1
-- ====================================================================

-- 1. CONSULTA SIMPLE: Listar productos activos ordenados por nombre
SELECT 
    product_id,
    sku,
    name,
    cost_price,
    selling_price,
    (selling_price - cost_price) AS gross_margin,
    ROUND(((selling_price - cost_price) / cost_price) * 100, 2) AS margin_percentage
FROM PRODUCTS
WHERE is_active = 1
ORDER BY name ASC;

-- 2. INNER JOIN: Productos con su Categoría y Proveedor preferente
SELECT 
    p.sku,
    p.name AS producto,
    c.name AS categoria,
    p.unit_of_measure,
    p.cost_price,
    p.selling_price
FROM PRODUCTS p
INNER JOIN CATEGORIES c ON p.category_id = c.category_id
ORDER BY c.name, p.name;

-- 3. LEFT JOIN: Stock por producto en cada almacén (incluso si no tiene saldo registrado)
SELECT 
    w.name AS almacen,
    p.sku,
    p.name AS producto,
    NVL(ib.current_quantity, 0) AS stock_actual,
    NVL(ib.reserved_quantity, 0) AS stock_reservado,
    NVL(ib.available_quantity, 0) AS stock_disponible,
    p.min_stock_level,
    CASE 
        WHEN NVL(ib.available_quantity, 0) <= p.min_stock_level THEN 'ALERTA REORDEN'
        ELSE 'NORMAL'
    END AS estado
FROM PRODUCTS p
CROSS JOIN WAREHOUSES w
LEFT JOIN INVENTORY_BALANCES ib 
    ON p.product_id = ib.product_id AND w.warehouse_id = ib.warehouse_id
ORDER BY w.name, p.sku;

-- 4. GROUP BY Y HAVING: Valor total de inventario por almacén
SELECT 
    w.name AS almacen,
    COUNT(ib.product_id) AS total_items,
    SUM(ib.current_quantity) AS unidades_totales,
    SUM(ib.current_quantity * ib.average_unit_cost) AS valor_total_inventario
FROM WAREHOUSES w
JOIN INVENTORY_BALANCES ib ON w.warehouse_id = ib.warehouse_id
GROUP BY w.name
HAVING SUM(ib.current_quantity) > 0
ORDER BY valor_total_inventario DESC;

-- 5. SUBCONSULTA: Productos con costo superior al costo promedio de su categoría
SELECT 
    p.sku,
    p.name,
    p.cost_price,
    cat_avg.avg_cost AS costo_promedio_categoria
FROM PRODUCTS p
JOIN (
    SELECT category_id, ROUND(AVG(cost_price), 2) AS avg_cost
    FROM PRODUCTS
    GROUP BY category_id
) cat_avg ON p.category_id = cat_avg.category_id
WHERE p.cost_price > cat_avg.avg_cost;

-- 6. CONSULTA DE KARDEX DETALLADO (Línea de tiempo de movimientos)
SELECT 
    m.created_at,
    m.movement_number,
    p.sku,
    p.name,
    w.name AS almacen,
    m.movement_type,
    m.quantity,
    m.unit_cost,
    m.total_cost,
    m.previous_balance,
    m.new_balance,
    u.username AS usuario_responsable
FROM INVENTORY_MOVEMENTS m
JOIN PRODUCTS p ON m.product_id = p.product_id
JOIN WAREHOUSES w ON m.warehouse_id = w.warehouse_id
JOIN USERS u ON m.user_id = u.user_id
ORDER BY m.created_at DESC;
