# Guía Práctica de Oracle SQL Empresarial

**Proyecto:** EnterpriseStock ERP  
**Motor:** Oracle Database Free (23c/23ai / 19c)  
**Esquema:** `ENTERPRISE_STOCK`  
**Herramienta recomendada:** DBeaver  
**Idioma:** Español  

---

## 1. Introducción

Esta guía contiene ejercicios prácticos y consultas reales de negocio diseñadas para repasar y dominar la sintaxis de **Oracle SQL** sobre el modelo de datos de EnterpriseStock ERP. Todas las consultas son ejecutables de inmediato en DBeaver sin destruir datos existentes.

---

## 2. Consultas Básicas (SELECT, WHERE, ORDER BY)

### Ejercicio 2.1: Listado de productos activos ordenados por margen comercial
Permite calcular el margen bruto en soles y el porcentaje de margen sobre el costo:
```sql
SELECT 
    product_id,
    sku,
    name,
    cost_price,
    selling_price,
    (selling_price - cost_price) AS margen_bruto_soles,
    ROUND(((selling_price - cost_price) / cost_price) * 100, 2) AS porcentaje_margen
FROM PRODUCTS
WHERE is_active = 1
ORDER BY porcentaje_margen DESC;
```
> [!NOTE]
> En Oracle SQL, la función `ROUND(valor, decimales)` redondea números con precisión fija.

---

## 3. Relaciones y Cruces (INNER JOIN, LEFT JOIN)

### Ejercicio 3.1: Catálogo de productos con categoría y niveles de reposición (INNER JOIN)
Combina la tabla `PRODUCTS` con `CATEGORIES`:
```sql
SELECT 
    p.sku,
    p.name AS nombre_producto,
    c.name AS categoria,
    p.unit_of_measure AS unidad,
    p.cost_price AS costo_unitario,
    p.selling_price AS precio_venta,
    p.min_stock_level AS stock_seguridad_minimo
FROM PRODUCTS p
INNER JOIN CATEGORIES c ON p.category_id = c.category_id
WHERE p.is_active = 1
ORDER BY c.name ASC, p.name ASC;
```

### Ejercicio 3.2: Matriz completa de stock por almacén usando LEFT JOIN
Muestra cada producto cruzado con cada almacén, indicando el stock disponible o cero si aún no se ha registrado saldo físico:
```sql
SELECT 
    w.code AS cod_almacen,
    w.name AS nombre_almacen,
    p.sku,
    p.name AS producto,
    NVL(ib.current_quantity, 0) AS stock_fisico,
    NVL(ib.reserved_quantity, 0) AS stock_reservado,
    NVL(ib.available_quantity, 0) AS stock_disponible,
    p.min_stock_level AS nivel_minimo,
    CASE 
        WHEN NVL(ib.available_quantity, 0) <= 0 THEN 'QUIEBRE DE STOCK'
        WHEN NVL(ib.available_quantity, 0) <= p.min_stock_level THEN 'ALERTA REORDEN'
        ELSE 'SALUDABLE'
    END AS estado_inventario
FROM PRODUCTS p
CROSS JOIN WAREHOUSES w
LEFT JOIN INVENTORY_BALANCES ib 
    ON p.product_id = ib.product_id AND w.warehouse_id = ib.warehouse_id
WHERE p.is_active = 1 AND w.is_active = 1
ORDER BY w.code, p.sku;
```
> [!NOTE]
> La función `NVL(expresion, valor_si_nulo)` es la función nativa de Oracle equivalente a `COALESCE` para sustituir nulos.

---

## 4. Agrupamiento, Agregación y Filtros (GROUP BY, HAVING)

### Ejercicio 4.1: Valorización total de inventario y conteo de SKUs por almacén
Calcula el capital inmovilizado en cada almacén valorizado al costo promedio ponderado:
```sql
SELECT 
    w.name AS almacen,
    COUNT(ib.product_id) AS total_skus,
    SUM(ib.current_quantity) AS unidades_totales,
    TO_CHAR(SUM(ib.current_quantity * ib.average_unit_cost), '999,999,990.00') AS valor_total_soles
FROM WAREHOUSES w
JOIN INVENTORY_BALANCES ib ON w.warehouse_id = ib.warehouse_id
GROUP BY w.name
HAVING SUM(ib.current_quantity) > 0
ORDER BY SUM(ib.current_quantity * ib.average_unit_cost) DESC;
```
> [!NOTE]
> La cláusula `HAVING` filtra después de la agregación, excluyendo almacenes sin stock.

---

## 5. Subconsultas y Funciones Analíticas

### Ejercicio 5.1: Productos con costo superior al costo promedio de su categoría
```sql
SELECT 
    p.sku,
    p.name,
    p.cost_price,
    cat_stats.costo_promedio_categoria
FROM PRODUCTS p
JOIN (
    SELECT category_id, ROUND(AVG(cost_price), 2) AS costo_promedio_categoria
    FROM PRODUCTS
    GROUP BY category_id
) cat_stats ON p.category_id = cat_stats.category_id
WHERE p.cost_price > cat_stats.costo_promedio_categoria;
```

---

## 6. Consultas de Modificación Segura (INSERT, UPDATE)

### Ejercicio 6.1: Inserción de una nueva categoría de prueba
```sql
INSERT INTO CATEGORIES (code, name, description, is_active)
VALUES ('CAT-SEG-TI', 'Seguridad Informática y Criptografía', 'Hardware tokens, llaves FIDO2 y módulos HSM', 1);

COMMIT;
```

### Ejercicio 6.2: Actualización de precio de venta con regla de negocio
Aumentar un 5% el precio de venta de los productos de la categoría de Herramientas:
```sql
UPDATE PRODUCTS
SET selling_price = ROUND(selling_price * 1.05, 2),
    updated_at = CURRENT_TIMESTAMP
WHERE category_id = (SELECT category_id FROM CATEGORIES WHERE code = 'CAT-HERR');

COMMIT;
```
