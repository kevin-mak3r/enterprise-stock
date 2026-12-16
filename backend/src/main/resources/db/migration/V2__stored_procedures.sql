-- ====================================================================
-- Script 03 / Migración V2: Procedimientos Almacenados, Vistas y PL/SQL
-- Base de Datos: Oracle Database Free / 23c / 19c
-- Esquema: ENTERPRISE_STOCK
-- ====================================================================

-- 1. VISTA: REPORTE KARDEX VALORIZADO
CREATE OR REPLACE VIEW VW_KARDEX_REPORT AS
SELECT 
    m.movement_id,
    m.movement_number,
    m.created_at AS movement_date,
    p.product_id,
    p.sku,
    p.name AS product_name,
    c.name AS category_name,
    w.warehouse_id,
    w.name AS warehouse_name,
    m.movement_type,
    CASE 
        WHEN m.movement_type IN ('IN_PURCHASE', 'TRANSFER_IN', 'ADJUST_IN') THEN m.quantity 
        ELSE 0 
    END AS qty_in,
    CASE 
        WHEN m.movement_type IN ('OUT_SALE', 'TRANSFER_OUT', 'ADJUST_OUT') THEN m.quantity 
        ELSE 0 
    END AS qty_out,
    m.unit_cost,
    m.total_cost,
    m.previous_balance,
    m.new_balance,
    m.reference_type,
    m.reference_id,
    u.username AS operator_user,
    m.notes
FROM INVENTORY_MOVEMENTS m
JOIN PRODUCTS p ON m.product_id = p.product_id
JOIN CATEGORIES c ON p.category_id = c.category_id
JOIN WAREHOUSES w ON m.warehouse_id = w.warehouse_id
JOIN USERS u ON m.user_id = u.user_id;
/

-- 2. VISTA: ALERTAS DE STOCK MÍNIMO Y REABASTECIMIENTO
CREATE OR REPLACE VIEW VW_STOCK_ALERTS AS
SELECT 
    p.product_id,
    p.sku,
    p.name AS product_name,
    c.name AS category_name,
    w.warehouse_id,
    w.name AS warehouse_name,
    NVL(ib.current_quantity, 0) AS current_quantity,
    NVL(ib.reserved_quantity, 0) AS reserved_quantity,
    NVL(ib.available_quantity, 0) AS available_quantity,
    p.min_stock_level,
    p.max_stock_level,
    CASE 
        WHEN NVL(ib.available_quantity, 0) <= 0 THEN 'CRITICAL_OUT_OF_STOCK'
        WHEN NVL(ib.available_quantity, 0) <= p.min_stock_level THEN 'WARNING_LOW_STOCK'
        ELSE 'NORMAL'
    END AS alert_status,
    GREATEST(0, p.max_stock_level - NVL(ib.available_quantity, 0)) AS recommended_reorder_qty
FROM PRODUCTS p
CROSS JOIN WAREHOUSES w
JOIN CATEGORIES c ON p.category_id = c.category_id
LEFT JOIN INVENTORY_BALANCES ib ON p.product_id = ib.product_id AND w.warehouse_id = ib.warehouse_id
WHERE p.is_active = 1 AND w.is_active = 1
  AND NVL(ib.available_quantity, 0) <= p.min_stock_level;
/

-- 3. FUNCIÓN PL/SQL: OBTENER STOCK DISPONIBLE DE PRODUCTO
CREATE OR REPLACE FUNCTION FN_GET_PRODUCT_AVAILABLE_STOCK(
    p_product_id   IN NUMBER,
    p_warehouse_id IN NUMBER DEFAULT NULL
) RETURN NUMBER IS
    v_available NUMBER(12, 4) := 0;
BEGIN
    IF p_warehouse_id IS NOT NULL THEN
        SELECT NVL(available_quantity, 0)
        INTO v_available
        FROM INVENTORY_BALANCES
        WHERE product_id = p_product_id AND warehouse_id = p_warehouse_id;
    ELSE
        SELECT NVL(SUM(available_quantity), 0)
        INTO v_available
        FROM INVENTORY_BALANCES
        WHERE product_id = p_product_id;
    END IF;

    RETURN v_available;
EXCEPTION
    WHEN NO_DATA_FOUND THEN
        RETURN 0;
    WHEN OTHERS THEN
        RETURN 0;
END FN_GET_PRODUCT_AVAILABLE_STOCK;
/

-- 4. PROCEDIMIENTO ALMACENADO: PROCESAMIENTO ATÓMICO DE MOVIMIENTO DE INVENTARIO
CREATE OR REPLACE PROCEDURE SP_PROCESS_INVENTORY_MOVEMENT(
    p_product_id      IN NUMBER,
    p_warehouse_id    IN NUMBER,
    p_movement_type   IN VARCHAR2,
    p_quantity        IN NUMBER,
    p_unit_cost       IN NUMBER,
    p_ref_type        IN VARCHAR2,
    p_ref_id          IN VARCHAR2,
    p_user_id         IN NUMBER,
    p_notes           IN VARCHAR2,
    o_movement_id     OUT NUMBER,
    o_status          OUT VARCHAR2,
    o_message         OUT VARCHAR2
) IS
    v_current_qty     NUMBER(12, 4) := 0;
    v_reserved_qty    NUMBER(12, 4) := 0;
    v_avg_cost        NUMBER(12, 4) := 0;
    v_new_qty         NUMBER(12, 4) := 0;
    v_new_avg_cost    NUMBER(12, 4) := 0;
    v_total_cost      NUMBER(14, 4) := 0;
    v_movement_num    VARCHAR2(50);
    v_balance_exists  NUMBER := 0;

    -- Excepciones de negocio
    e_insufficient_stock EXCEPTION;
    e_invalid_quantity   EXCEPTION;
    e_invalid_type       EXCEPTION;
BEGIN
    -- Validar cantidad positiva
    IF p_quantity <= 0 THEN
        RAISE e_invalid_quantity;
    END IF;

    -- Validar tipo de movimiento
    IF p_movement_type NOT IN ('IN_PURCHASE', 'OUT_SALE', 'TRANSFER_IN', 'TRANSFER_OUT', 'ADJUST_IN', 'ADJUST_OUT') THEN
        RAISE e_invalid_type;
    END IF;

    -- Verificar si existe registro de saldo
    SELECT COUNT(*) INTO v_balance_exists 
    FROM INVENTORY_BALANCES 
    WHERE product_id = p_product_id AND warehouse_id = p_warehouse_id;

    IF v_balance_exists = 0 THEN
        -- Insertar registro inicial con bloqueo
        INSERT INTO INVENTORY_BALANCES (
            warehouse_id, product_id, current_quantity, reserved_quantity, average_unit_cost, last_movement_date, updated_at
        ) VALUES (
            p_warehouse_id, p_product_id, 0, 0, NVL(p_unit_cost, 0), CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
        );
    END IF;

    -- BLOQUEO PESIMISTA DE FILA (Row-level lock concurrente para evitar race conditions)
    SELECT current_quantity, reserved_quantity, average_unit_cost
    INTO v_current_qty, v_reserved_qty, v_avg_cost
    FROM INVENTORY_BALANCES
    WHERE product_id = p_product_id AND warehouse_id = p_warehouse_id
    FOR UPDATE;

    -- Calcular nuevo saldo y costo según el tipo de movimiento
    IF p_movement_type IN ('IN_PURCHASE', 'TRANSFER_IN', 'ADJUST_IN') THEN
        -- Entrada: suma inventario y recalcula costo promedio ponderado si es compra
        v_new_qty := v_current_qty + p_quantity;
        v_total_cost := ROUND(p_quantity * NVL(p_unit_cost, v_avg_cost), 4);

        IF v_new_qty > 0 AND p_unit_cost > 0 THEN
            v_new_avg_cost := ROUND(((v_current_qty * v_avg_cost) + (p_quantity * p_unit_cost)) / v_new_qty, 4);
        ELSE
            v_new_avg_cost := v_avg_cost;
        END IF;
    ELSE
        -- Salida: verifica disponibilidad suficiente
        IF (v_current_qty - v_reserved_qty) < p_quantity THEN
            RAISE e_insufficient_stock;
        END IF;

        v_new_qty := v_current_qty - p_quantity;
        v_new_avg_cost := v_avg_cost;
        v_total_cost := ROUND(p_quantity * v_avg_cost, 4);
    END IF;

    -- Generar código correlativo de movimiento
    v_movement_num := 'MOV-' || TO_CHAR(SYSDATE, 'YYYYMMDD') || '-' || LPAD(TO_CHAR(MOD(ABS(DBMS_RANDOM.RANDOM), 100000)), 5, '0');

    -- Insertar movimiento en Kardex
    INSERT INTO INVENTORY_MOVEMENTS (
        movement_number, movement_type, product_id, warehouse_id, quantity, unit_cost, total_cost,
        previous_balance, new_balance, reference_type, reference_id, user_id, notes, created_at
    ) VALUES (
        v_movement_num, p_movement_type, p_product_id, p_warehouse_id, p_quantity, NVL(p_unit_cost, v_avg_cost), v_total_cost,
        v_current_qty, v_new_qty, p_ref_type, p_ref_id, p_user_id, p_notes, CURRENT_TIMESTAMP
    ) RETURNING movement_id INTO o_movement_id;

    -- Actualizar saldo en INVENTORY_BALANCES
    UPDATE INVENTORY_BALANCES
    SET current_quantity = v_new_qty,
        average_unit_cost = v_new_avg_cost,
        last_movement_date = CURRENT_TIMESTAMP,
        updated_at = CURRENT_TIMESTAMP
    WHERE product_id = p_product_id AND warehouse_id = p_warehouse_id;

    o_status := 'SUCCESS';
    o_message := 'Movimiento procesado correctamente. Nuevo saldo: ' || v_new_qty;

EXCEPTION
    WHEN e_insufficient_stock THEN
        o_status := 'ERROR_INSUFFICIENT_STOCK';
        o_message := 'Stock insuficiente. Disponible: ' || (v_current_qty - v_reserved_qty) || ', Solicitado: ' || p_quantity;
    WHEN e_invalid_quantity THEN
        o_status := 'ERROR_INVALID_QUANTITY';
        o_message := 'La cantidad del movimiento debe ser estrictamente mayor a 0.';
    WHEN e_invalid_type THEN
        o_status := 'ERROR_INVALID_TYPE';
        o_message := 'Tipo de movimiento no reconocido: ' || p_movement_type;
    WHEN OTHERS THEN
        o_status := 'ERROR_DB';
        o_message := 'Error en SP_PROCESS_INVENTORY_MOVEMENT: ' || SQLERRM;
END SP_PROCESS_INVENTORY_MOVEMENT;
/

-- 5. PROCEDIMIENTO: TRANSFERENCIA ENTRE ALMACENES EN DOS FASES
CREATE OR REPLACE PROCEDURE SP_PROCESS_STOCK_TRANSFER(
    p_transfer_id   IN NUMBER,
    p_user_id       IN NUMBER,
    o_status        OUT VARCHAR2,
    o_message       OUT VARCHAR2
) IS
    v_source_wh_id  NUMBER;
    v_dest_wh_id    NUMBER;
    v_cur_status    VARCHAR2(30);
    v_transfer_num  VARCHAR2(50);
    v_mov_id_out    NUMBER;
    v_mov_id_in     NUMBER;
    v_sub_status    VARCHAR2(50);
    v_sub_msg       VARCHAR2(500);

    CURSOR c_items IS
        SELECT product_id, quantity_requested, quantity_sent
        FROM STOCK_TRANSFER_ITEMS
        WHERE transfer_id = p_transfer_id;
BEGIN
    SELECT source_warehouse_id, destination_warehouse_id, status, transfer_number
    INTO v_source_wh_id, v_dest_wh_id, v_cur_status, v_transfer_num
    FROM STOCK_TRANSFERS
    WHERE transfer_id = p_transfer_id
    FOR UPDATE;

    IF v_cur_status <> 'PENDING' AND v_cur_status <> 'IN_TRANSIT' THEN
        o_status := 'INVALID_STATUS';
        o_message := 'La transferencia no se encuentra en estado transferible (estado actual: ' || v_cur_status || ')';
        RETURN;
    END IF;

    -- Procesar cada item: salida del origen y entrada al destino
    FOR r IN c_items LOOP
        -- 1. Salida del almacén origen
        SP_PROCESS_INVENTORY_MOVEMENT(
            p_product_id    => r.product_id,
            p_warehouse_id  => v_source_wh_id,
            p_movement_type => 'TRANSFER_OUT',
            p_quantity      => r.quantity_requested,
            p_unit_cost     => 0,
            p_ref_type      => 'STOCK_TRANSFER',
            p_ref_id        => v_transfer_num,
            p_user_id       => p_user_id,
            p_notes         => 'Transferencia enviada a almacén destino #' || v_dest_wh_id,
            o_movement_id   => v_mov_id_out,
            o_status        => v_sub_status,
            o_message       => v_sub_msg
        );

        IF v_sub_status <> 'SUCCESS' THEN
            o_status := v_sub_status;
            o_message := 'Fallo al debitar origen: ' || v_sub_msg;
            RETURN;
        END IF;

        -- 2. Entrada al almacén destino
        SP_PROCESS_INVENTORY_MOVEMENT(
            p_product_id    => r.product_id,
            p_warehouse_id  => v_dest_wh_id,
            p_movement_type => 'TRANSFER_IN',
            p_quantity      => r.quantity_requested,
            p_unit_cost     => 0,
            p_ref_type      => 'STOCK_TRANSFER',
            p_ref_id        => v_transfer_num,
            p_user_id       => p_user_id,
            p_notes         => 'Transferencia recibida desde almacén origen #' || v_source_wh_id,
            o_movement_id   => v_mov_id_in,
            o_status        => v_sub_status,
            o_message       => v_sub_msg
        );

        IF v_sub_status <> 'SUCCESS' THEN
            o_status := v_sub_status;
            o_message := 'Fallo al acreditar destino: ' || v_sub_msg;
            RETURN;
        END IF;

        -- Actualizar items transferidos
        UPDATE STOCK_TRANSFER_ITEMS
        SET quantity_sent = r.quantity_requested,
            quantity_received = r.quantity_requested
        WHERE transfer_id = p_transfer_id AND product_id = r.product_id;
    END LOOP;

    -- Actualizar cabecera de transferencia
    UPDATE STOCK_TRANSFERS
    SET status = 'COMPLETED',
        approved_by = p_user_id,
        completed_date = CURRENT_TIMESTAMP
    WHERE transfer_id = p_transfer_id;

    o_status := 'SUCCESS';
    o_message := 'Transferencia ' || v_transfer_num || ' completada exitosamente.';
EXCEPTION
    WHEN OTHERS THEN
        o_status := 'ERROR_DB';
        o_message := 'Error en SP_PROCESS_STOCK_TRANSFER: ' || SQLERRM;
END SP_PROCESS_STOCK_TRANSFER;
/

-- 6. TRIGGER DE AUDITORÍA AUTOMÁTICA EN TABLA PRODUCTS
CREATE OR REPLACE TRIGGER TRG_AUDIT_PRODUCTS
AFTER INSERT OR UPDATE OR DELETE ON PRODUCTS
FOR EACH ROW
DECLARE
    v_action VARCHAR2(20);
    v_old_clob CLOB;
    v_new_clob CLOB;
BEGIN
    IF INSERTING THEN
        v_action := 'INSERT';
        v_new_clob := '{"sku":"' || :NEW.sku || '","name":"' || :NEW.name || '","cost":' || :NEW.cost_price || ',"price":' || :NEW.selling_price || '}';
        INSERT INTO AUDIT_LOGS (entity_name, entity_id, action, changed_by, changed_at, old_values, new_values)
        VALUES ('PRODUCTS', TO_CHAR(:NEW.product_id), v_action, USER, CURRENT_TIMESTAMP, NULL, v_new_clob);
    ELSIF UPDATING THEN
        v_action := 'UPDATE';
        v_old_clob := '{"sku":"' || :OLD.sku || '","name":"' || :OLD.name || '","cost":' || :OLD.cost_price || ',"price":' || :OLD.selling_price || '}';
        v_new_clob := '{"sku":"' || :NEW.sku || '","name":"' || :NEW.name || '","cost":' || :NEW.cost_price || ',"price":' || :NEW.selling_price || '}';
        INSERT INTO AUDIT_LOGS (entity_name, entity_id, action, changed_by, changed_at, old_values, new_values)
        VALUES ('PRODUCTS', TO_CHAR(:NEW.product_id), v_action, USER, CURRENT_TIMESTAMP, v_old_clob, v_new_clob);
    ELSIF DELETING THEN
        v_action := 'DELETE';
        v_old_clob := '{"sku":"' || :OLD.sku || '","name":"' || :OLD.name || '","cost":' || :OLD.cost_price || ',"price":' || :OLD.selling_price || '}';
        INSERT INTO AUDIT_LOGS (entity_name, entity_id, action, changed_by, changed_at, old_values, new_values)
        VALUES ('PRODUCTS', TO_CHAR(:OLD.product_id), v_action, USER, CURRENT_TIMESTAMP, v_old_clob, NULL);
    END IF;
END;
/

COMMIT;
