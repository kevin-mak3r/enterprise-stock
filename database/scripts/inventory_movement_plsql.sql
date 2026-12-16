-- ====================================================================
-- EnterpriseStock — Ejercicios Prácticos de Bloques Anónimos PL/SQL
-- Archivo: database/scripts/inventory_movement_plsql.sql
-- Ejecutar en DBeaver conectado a: ENTERPRISE_STOCK @ FREEPDB1
-- ====================================================================

-- EJERCICIO 1: Bloque anónimo para ejecutar el procedimiento SP_PROCESS_INVENTORY_MOVEMENT
SET SERVEROUTPUT ON;

DECLARE
    v_mov_id   NUMBER;
    v_status   VARCHAR2(50);
    v_msg      VARCHAR2(500);
BEGIN
    DBMS_OUTPUT.PUT_LINE('--- INICIANDO PROCESAMIENTO DE MOVIMIENTO ENTRADA ---');
    
    SP_PROCESS_INVENTORY_MOVEMENT(
        p_product_id    => 1,                 -- Laptop ThinkPad
        p_warehouse_id  => 1,                 -- Almacén Central Lima
        p_movement_type => 'IN_PURCHASE',     -- Entrada por Compra
        p_quantity      => 5,                 -- 5 unidades
        p_unit_cost     => 3200.00,           -- Costo unitario
        p_ref_type      => 'TEST_SCRIPT',
        p_ref_id        => 'DEMO-001',
        p_user_id       => 1,                 -- Usuario admin
        p_notes         => 'Entrada de prueba ejecutada desde script PL/SQL',
        o_movement_id   => v_mov_id,
        o_status        => v_status,
        o_message       => v_msg
    );
    
    DBMS_OUTPUT.PUT_LINE('Resultado: ' || v_status);
    DBMS_OUTPUT.PUT_LINE('Mensaje:   ' || v_msg);
    DBMS_OUTPUT.PUT_LINE('ID Mov:    ' || v_mov_id);
    
    IF v_status = 'SUCCESS' THEN
        COMMIT;
        DBMS_OUTPUT.PUT_LINE('Transacción confirmada con COMMIT.');
    ELSE
        ROLLBACK;
        DBMS_OUTPUT.PUT_LINE('Transacción revertida con ROLLBACK.');
    END IF;
END;
/

-- EJERCICIO 2: Bloque anónimo probando la regla de negocio de STOCK INSUFICIENTE
DECLARE
    v_mov_id   NUMBER;
    v_status   VARCHAR2(50);
    v_msg      VARCHAR2(500);
BEGIN
    DBMS_OUTPUT.PUT_LINE('--- PROBANDO INTENTO DE SALIDA CON STOCK INSUFICIENTE ---');
    
    SP_PROCESS_INVENTORY_MOVEMENT(
        p_product_id    => 1,
        p_warehouse_id  => 1,
        p_movement_type => 'OUT_SALE',
        p_quantity      => 99999,             -- Cantidad exagerada para forzar error controlado
        p_unit_cost     => 0,
        p_ref_type      => 'TEST_OVERFLOW',
        p_ref_id        => 'FAIL-001',
        p_user_id       => 1,
        p_notes         => 'Prueba de validación de consistencia',
        o_movement_id   => v_mov_id,
        o_status        => v_status,
        o_message       => v_msg
    );
    
    DBMS_OUTPUT.PUT_LINE('Código de Respuesta: ' || v_status);
    DBMS_OUTPUT.PUT_LINE('Detalle del Mensaje:  ' || v_msg);
    
    -- Debe retornar ERROR_INSUFFICIENT_STOCK
    IF v_status = 'ERROR_INSUFFICIENT_STOCK' THEN
        DBMS_OUTPUT.PUT_LINE('VALIDACIÓN EXITOSA: La regla de negocio impidió el stock negativo.');
    END IF;
END;
/

-- EJERCICIO 3: Cursor explícito para auditar y listar saldos valorizados
DECLARE
    CURSOR c_balances IS
        SELECT 
            w.name AS wh_name,
            p.sku,
            p.name AS prod_name,
            ib.current_quantity,
            ib.average_unit_cost,
            (ib.current_quantity * ib.average_unit_cost) AS total_val
        FROM INVENTORY_BALANCES ib
        JOIN WAREHOUSES w ON ib.warehouse_id = w.warehouse_id
        JOIN PRODUCTS p ON ib.product_id = p.product_id
        WHERE ib.current_quantity > 0
        ORDER BY total_val DESC;
        
    v_rec c_balances%ROWTYPE;
BEGIN
    DBMS_OUTPUT.PUT_LINE('================ SALDOS VALORIZADOS ================');
    OPEN c_balances;
    LOOP
        FETCH c_balances INTO v_rec;
        EXIT WHEN c_balances%NOTFOUND;
        DBMS_OUTPUT.PUT_LINE(
            RPAD(v_rec.wh_name, 25) || ' | ' ||
            RPAD(v_rec.sku, 15) || ' | ' ||
            RPAD(v_rec.prod_name, 35) || ' | ' ||
            TO_CHAR(v_rec.current_quantity, '999,990.00') || ' | S/ ' ||
            TO_CHAR(v_rec.total_val, '999,999,990.00')
        );
    END LOOP;
    CLOSE c_balances;
END;
/
