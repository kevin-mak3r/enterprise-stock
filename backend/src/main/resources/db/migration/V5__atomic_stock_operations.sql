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
    SAVEPOINT es4_movement;
    -- Validar cantidad positiva
    IF p_quantity IS NULL OR p_quantity <= 0 THEN
        RAISE e_invalid_quantity;
    END IF;

    -- Validar tipo de movimiento
    IF p_movement_type IS NULL OR p_movement_type NOT IN ('IN_PURCHASE', 'OUT_SALE', 'TRANSFER_IN', 'TRANSFER_OUT', 'ADJUST_IN', 'ADJUST_OUT') THEN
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
        ROLLBACK TO es4_movement;
        o_status := 'ERROR_INSUFFICIENT_STOCK';
        o_message := 'Stock insuficiente. Disponible: ' || (v_current_qty - v_reserved_qty) || ', Solicitado: ' || p_quantity;
    WHEN e_invalid_quantity THEN
        ROLLBACK TO es4_movement;
        o_status := 'ERROR_INVALID_QUANTITY';
        o_message := 'La cantidad del movimiento debe ser estrictamente mayor a 0.';
    WHEN e_invalid_type THEN
        ROLLBACK TO es4_movement;
        o_status := 'ERROR_INVALID_TYPE';
        o_message := 'Tipo de movimiento no reconocido: ' || p_movement_type;
    WHEN OTHERS THEN
        ROLLBACK TO es4_movement;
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

    v_cost NUMBER;
    CURSOR c_items IS
        SELECT product_id, quantity_requested, quantity_sent
        FROM STOCK_TRANSFER_ITEMS
        WHERE transfer_id = p_transfer_id;
BEGIN
    SAVEPOINT es4_transfer;
    SELECT source_warehouse_id, destination_warehouse_id, status, transfer_number
    INTO v_source_wh_id, v_dest_wh_id, v_cur_status, v_transfer_num
    FROM STOCK_TRANSFERS
    WHERE transfer_id = p_transfer_id
    FOR UPDATE;

    IF v_cur_status <> 'PENDING' AND v_cur_status <> 'IN_TRANSIT' THEN
        o_status := 'INVALID_STATUS';
        o_message := 'La transferencia no se encuentra en estado transferible (estado actual: ' || v_cur_status || ')';
        ROLLBACK TO es4_transfer;
        RETURN;
    END IF;

    -- Procesar cada item: salida del origen y entrada al destino
    FOR r IN c_items LOOP
        SELECT average_unit_cost INTO v_cost FROM inventory_balances
        WHERE product_id=r.product_id AND warehouse_id=v_source_wh_id FOR UPDATE;
        -- 1. Salida del almacén origen
        SP_PROCESS_INVENTORY_MOVEMENT(
            p_product_id    => r.product_id,
            p_warehouse_id  => v_source_wh_id,
            p_movement_type => 'TRANSFER_OUT',
            p_quantity      => r.quantity_requested,
            p_unit_cost     => v_cost,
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
            ROLLBACK TO es4_transfer;
        RETURN;
        END IF;

        -- 2. Entrada al almacén destino
        SP_PROCESS_INVENTORY_MOVEMENT(
            p_product_id    => r.product_id,
            p_warehouse_id  => v_dest_wh_id,
            p_movement_type => 'TRANSFER_IN',
            p_quantity      => r.quantity_requested,
            p_unit_cost     => v_cost,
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
            ROLLBACK TO es4_transfer;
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
        ROLLBACK TO es4_transfer;
        o_status := 'ERROR_DB';
        o_message := 'Error en SP_PROCESS_STOCK_TRANSFER: ' || SQLERRM;
END SP_PROCESS_STOCK_TRANSFER;
/

-- 6. TRIGGER DE AUDITORÍA AUTOMÁTICA EN TABLA PRODUCTS
