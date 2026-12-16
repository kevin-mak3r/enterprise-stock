# Guía Práctica de Procedimientos y PL/SQL Empresarial

**Proyecto:** EnterpriseStock ERP  
**Motor:** Oracle Database Free (23c / 19c)  
**Esquema:** `ENTERPRISE_STOCK`  
**Herramienta recomendada:** DBeaver  
**Idioma:** Español  

---

## 1. Introducción al Lenguaje PL/SQL en Oracle

**PL/SQL (Procedural Language/Structured Query Language)** es la extensión procedimental propietaria de Oracle que añade estructuras de control de flujo (bucles, condicionales), variables, cursores y manejo estructurado de excepciones al SQL estándar.

En **EnterpriseStock**, las operaciones críticas de inventario están respaldadas por lógica PL/SQL para garantizar que el cálculo del costo promedio, la integridad del Kardex y la prevención de stock negativo se resuelvan con máxima eficiencia y aislamiento transaccional directo en la base de datos.

---

## 2. Estructura de un Bloque PL/SQL

Todo bloque PL/SQL consta de tres secciones fundamentales:
```sql
[DECLARE]
    -- Declaración opcional de variables, constantes y cursores
BEGIN
    -- Bloque obligatorio de sentencias ejecutables
[EXCEPTION]
    -- Sección opcional de captura y manejo de excepciones
END;
/
```
> [!IMPORTANT]
> Recuerde colocar la barra diagonal (`/`) en una nueva línea al final del bloque para que DBeaver envíe la unidad completa al compilador de Oracle.

---

## 3. Práctica 1: Bloque Anónimo Básico con Salida por Consola

Active la consola de salida y declare variables con tipos de datos Oracle:

```sql
SET SERVEROUTPUT ON;

DECLARE
    v_product_name   VARCHAR2(150);
    v_stock_actual   NUMBER(12, 4);
    v_min_stock      NUMBER(10, 2);
    v_estado_alerta  VARCHAR2(50);
BEGIN
    -- Consultar datos de la Laptop Lenovo ThinkPad (ID = 1) en Almacén Central Lima (ID = 1)
    SELECT p.name, ib.current_quantity, p.min_stock_level
    INTO v_product_name, v_stock_actual, v_min_stock
    FROM INVENTORY_BALANCES ib
    JOIN PRODUCTS p ON ib.product_id = p.product_id
    WHERE ib.product_id = 1 AND ib.warehouse_id = 1;

    -- Lógica condicional
    IF v_stock_actual <= v_min_stock THEN
        v_estado_alerta := '¡ALERTA CRÍTICA: REQUERIDO REORDEN!';
    ELSE
        v_estado_alerta := 'NIVEL DE STOCK ÓPTIMO';
    END IF;

    -- Impresión en consola de DBeaver
    DBMS_OUTPUT.PUT_LINE('====================================================');
    DBMS_OUTPUT.PUT_LINE('Producto:      ' || v_product_name);
    DBMS_OUTPUT.PUT_LINE('Stock Físico:  ' || TO_CHAR(v_stock_actual, '999,990.00'));
    DBMS_OUTPUT.PUT_LINE('Stock Mínimo:  ' || TO_CHAR(v_min_stock, '999,990.00'));
    DBMS_OUTPUT.PUT_LINE('Diagnóstico:   ' || v_estado_alerta);
    DBMS_OUTPUT.PUT_LINE('====================================================');
EXCEPTION
    WHEN NO_DATA_FOUND THEN
        DBMS_OUTPUT.PUT_LINE('No se encontró saldo registrado para el producto.');
    WHEN OTHERS THEN
        DBMS_OUTPUT.PUT_LINE('Error no controlado: ' || SQLERRM);
END;
/
```

---

## 4. Práctica 2: Ejecución del Procedimiento Transaccional `SP_PROCESS_INVENTORY_MOVEMENT`

Este procedimiento ejecuta el núcleo transaccional del ERP:
1. Aplica un bloqueo pesimista a nivel de fila (`SELECT ... FOR UPDATE`).
2. Valida la cantidad y el saldo disponible.
3. Si es una salida y la cantidad excede el stock, levanta una excepción de negocio controlada.
4. Si es una entrada, suma el stock y recalcula el costo promedio ponderado.
5. Inserta la fila en `INVENTORY_MOVEMENTS` y actualiza `INVENTORY_BALANCES`.

### Caso Exitoso: Entrada por Compra
```sql
DECLARE
    v_movement_id NUMBER;
    v_status      VARCHAR2(50);
    v_message     VARCHAR2(500);
BEGIN
    SP_PROCESS_INVENTORY_MOVEMENT(
        p_product_id    => 2,                 -- Monitor Dell 27
        p_warehouse_id  => 1,                 -- Almacén Central Lima
        p_movement_type => 'IN_PURCHASE',     -- Entrada por Compra
        p_quantity      => 10,                -- 10 unidades
        p_unit_cost     => 1150.00,           -- Costo unitario
        p_ref_type      => 'TEST_SCRIPT',
        p_ref_id        => 'TEST-OC-999',
        p_user_id       => 1,                 -- Usuario admin
        p_notes         => 'Entrada de prueba ejecutada desde script PL/SQL',
        o_movement_id   => v_movement_id,
        o_status        => v_status,
        o_message       => v_message
    );

    DBMS_OUTPUT.PUT_LINE('Estado:     ' || v_status);
    DBMS_OUTPUT.PUT_LINE('Mensaje:    ' || v_message);
    DBMS_OUTPUT.PUT_LINE('ID Movimiento: ' || v_movement_id);

    IF v_status = 'SUCCESS' THEN
        COMMIT;
        DBMS_OUTPUT.PUT_LINE('-> Transacción confirmada en Oracle con COMMIT.');
    ELSE
        ROLLBACK;
        DBMS_OUTPUT.PUT_LINE('-> Operación cancelada con ROLLBACK.');
    END IF;
END;
/
```

### Caso de Excepción de Negocio: Prevención de Stock Negativo
```sql
DECLARE
    v_movement_id NUMBER;
    v_status      VARCHAR2(50);
    v_message     VARCHAR2(500);
BEGIN
    SP_PROCESS_INVENTORY_MOVEMENT(
        p_product_id    => 2,
        p_warehouse_id  => 1,
        p_movement_type => 'OUT_SALE',
        p_quantity      => 99999,             -- Cantidad deliberadamente imposible
        p_unit_cost     => 0,
        p_ref_type      => 'TEST_OVERFLOW',
        p_ref_id        => 'FAIL-001',
        p_user_id       => 1,
        p_notes         => 'Prueba de estrés para validar prevención de stock negativo',
        o_movement_id   => v_mov_id,
        o_status        => v_status,
        o_message       => v_message
    );

    DBMS_OUTPUT.PUT_LINE('Código Resultado: ' || v_status);
    DBMS_OUTPUT.PUT_LINE('Detalle Mensaje:   ' || v_message);
END;
/
```
> [!NOTE]
> Observe cómo el procedimiento retorna de inmediato `ERROR_INSUFFICIENT_STOCK` sin modificar los saldos físicos ni permitir números negativos.

---

## 5. Práctica 3: Uso de Cursores Explícitos (`CURSOR`, `OPEN`, `FETCH`, `CLOSE`)

Los cursores permiten procesar conjuntos de resultados fila por fila en memoria:

```sql
DECLARE
    CURSOR c_alertas IS
        SELECT 
            w.name AS almacen,
            p.sku,
            p.name AS producto,
            NVL(ib.current_quantity, 0) AS stock_actual,
            p.min_stock_level AS stock_minimo,
            (p.max_stock_level - NVL(ib.current_quantity, 0)) AS sugerido_compra
        FROM PRODUCTS p
        CROSS JOIN WAREHOUSES w
        LEFT JOIN INVENTORY_BALANCES ib ON p.product_id = ib.product_id AND w.warehouse_id = ib.warehouse_id
        WHERE p.is_active = 1
          AND NVL(ib.current_quantity, 0) <= p.min_stock_level
        ORDER BY w.name, p.sku;

    v_row c_alertas%ROWTYPE;
BEGIN
    DBMS_OUTPUT.PUT_LINE('REPORTE EJECUTIVO DE COMPRAS SUGERIDAS (GENERADO POR PL/SQL)');
    DBMS_OUTPUT.PUT_LINE('----------------------------------------------------------------------------------------');

    OPEN c_alertas;
    LOOP
        FETCH c_alertas INTO v_row;
        EXIT WHEN c_alertas%NOTFOUND;

        DBMS_OUTPUT.PUT_LINE(
            RPAD(v_row.almacen, 22) || ' | ' ||
            RPAD(v_row.sku, 14) || ' | ' ||
            RPAD(v_row.producto, 30) || ' | Stock: ' ||
            LPAD(TO_CHAR(v_row.stock_actual, '990.00'), 8) || ' | Reponer: ' ||
            LPAD(TO_CHAR(v_row.sugerido_compra, '990.00'), 8)
        );
    END LOOP;
    CLOSE c_alertas;

    DBMS_OUTPUT.PUT_LINE('----------------------------------------------------------------------------------------');
END;
/
```

---

## 6. Práctica 4: Función Almacenada `FN_GET_PRODUCT_AVAILABLE_STOCK`

Permite invocar la función tanto desde un bloque PL/SQL como directamente dentro de una sentencia `SELECT`:

```sql
-- Invocación directa en consulta SQL
SELECT 
    p.sku,
    p.name AS producto,
    FN_GET_PRODUCT_AVAILABLE_STOCK(p.product_id) AS stock_total_cadena,
    FN_GET_PRODUCT_AVAILABLE_STOCK(p.product_id, 1) AS stock_almacen_lima,
    FN_GET_PRODUCT_AVAILABLE_STOCK(p.product_id, 2) AS stock_almacen_callao
FROM PRODUCTS p
WHERE p.is_active = 1;
```
