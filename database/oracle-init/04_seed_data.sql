-- ====================================================================
-- Script 04 / Migración V3: Datos Semilla (Seed Data)
-- Base de Datos: Oracle Database Free / 23c / 19c
-- Esquema: ENTERPRISE_STOCK
-- ====================================================================

-- 1. INSERTAR ROLES
INSERT INTO ROLES (role_id, name, description) VALUES (1, 'ROLE_ADMIN', 'Administrador General del Sistema ERP');
INSERT INTO ROLES (role_id, name, description) VALUES (2, 'ROLE_MANAGER', 'Gerente de Operaciones y Logística');
INSERT INTO ROLES (role_id, name, description) VALUES (3, 'ROLE_OPERATOR', 'Operador de Almacén y Movimientos');
INSERT INTO ROLES (role_id, name, description) VALUES (4, 'ROLE_AUDITOR', 'Auditor de Inventarios y Reportes');

-- 2. INSERTAR PERMISOS
INSERT INTO PERMISSIONS (permission_id, name, module, description) VALUES (1, 'PRODUCT_READ', 'CATALOG', 'Consultar catálogo de productos');
INSERT INTO PERMISSIONS (permission_id, name, module, description) VALUES (2, 'PRODUCT_WRITE', 'CATALOG', 'Crear y modificar productos');
INSERT INTO PERMISSIONS (permission_id, name, module, description) VALUES (3, 'INVENTORY_MOVE', 'INVENTORY', 'Registrar entradas, salidas y transferencias');
INSERT INTO PERMISSIONS (permission_id, name, module, description) VALUES (4, 'PO_MANAGE', 'PURCHASES', 'Crear y autorizar órdenes de compra');
INSERT INTO PERMISSIONS (permission_id, name, module, description) VALUES (5, 'USER_ADMIN', 'SECURITY', 'Administrar usuarios y roles');

-- 3. ASIGNAR PERMISOS A ROLES
INSERT INTO ROLE_PERMISSIONS (role_id, permission_id) VALUES (1, 1);
INSERT INTO ROLE_PERMISSIONS (role_id, permission_id) VALUES (1, 2);
INSERT INTO ROLE_PERMISSIONS (role_id, permission_id) VALUES (1, 3);
INSERT INTO ROLE_PERMISSIONS (role_id, permission_id) VALUES (1, 4);
INSERT INTO ROLE_PERMISSIONS (role_id, permission_id) VALUES (1, 5);

INSERT INTO ROLE_PERMISSIONS (role_id, permission_id) VALUES (2, 1);
INSERT INTO ROLE_PERMISSIONS (role_id, permission_id) VALUES (2, 2);
INSERT INTO ROLE_PERMISSIONS (role_id, permission_id) VALUES (2, 3);
INSERT INTO ROLE_PERMISSIONS (role_id, permission_id) VALUES (2, 4);

INSERT INTO ROLE_PERMISSIONS (role_id, permission_id) VALUES (3, 1);
INSERT INTO ROLE_PERMISSIONS (role_id, permission_id) VALUES (3, 3);

INSERT INTO ROLE_PERMISSIONS (role_id, permission_id) VALUES (4, 1);

-- 4. INSERTAR USUARIOS
-- Configure demo users locally
-- Hash BCrypt estándar: DISABLED_DEMO_LOGIN
INSERT INTO USERS (user_id, username, password_hash, full_name, email, phone, is_active)
VALUES (1, 'admin', 'DISABLED_DEMO_LOGIN', 'Administrador Principal', 'admin@enterprisestock.com', '+51 987654321', 1);

INSERT INTO USERS (user_id, username, password_hash, full_name, email, phone, is_active)
VALUES (2, 'manager', 'DISABLED_DEMO_LOGIN', 'Carlos Gerente Logístico', 'manager@enterprisestock.com', '+51 912345678', 1);

INSERT INTO USERS (user_id, username, password_hash, full_name, email, phone, is_active)
VALUES (3, 'operator', 'DISABLED_DEMO_LOGIN', 'Mario Operador Almacén', 'operator@enterprisestock.com', '+51 955667788', 1);

-- 5. ASIGNAR ROLES A USUARIOS
INSERT INTO USER_ROLES (user_id, role_id) VALUES (1, 1);
INSERT INTO USER_ROLES (user_id, role_id) VALUES (2, 2);
INSERT INTO USER_ROLES (user_id, role_id) VALUES (3, 3);

-- 6. INSERTAR CATEGORÍAS
INSERT INTO CATEGORIES (category_id, code, name, description, is_active)
VALUES (1, 'CAT-ELEC', 'Electrónica y Cómputo', 'Laptops, computadoras, servidores y accesorios informáticos', 1);

INSERT INTO CATEGORIES (category_id, code, name, description, is_active)
VALUES (2, 'CAT-IND', 'Seguridad Industrial (EPP)', 'Equipos de protección personal, cascos, chalecos y guantes', 1);

INSERT INTO CATEGORIES (category_id, code, name, description, is_active)
VALUES (3, 'CAT-HERR', 'Herramientas y Maquinaria', 'Herramientas manuales, eléctricas e instrumentación de precisión', 1);

INSERT INTO CATEGORIES (category_id, code, name, description, is_active)
VALUES (4, 'CAT-EMP', 'Materiales de Empaque', 'Cajas, cintas de alta adherencia y film alveolar para despachos', 1);

INSERT INTO CATEGORIES (category_id, code, name, description, is_active)
VALUES (5, 'CAT-RED', 'Redes y Telecomunicaciones', 'Switches, routers, fibra óptica y cableado estructurado', 1);

-- 7. INSERTAR PROVEEDORES
INSERT INTO SUPPLIERS (supplier_id, tax_id, company_name, contact_name, email, phone, address, city, is_active)
VALUES (1, '20501234567', 'TechDistributor Perú S.A.C.', 'Juan Tech', 'ventas@techdistributor.pe', '+51 1 4567890', 'Av. Javier Prado Este 2550', 'Lima', 1);

INSERT INTO SUPPLIERS (supplier_id, tax_id, company_name, contact_name, email, phone, address, city, is_active)
VALUES (2, '20609876543', 'Seguridad Industrial Global E.I.R.L.', 'Ana Valdés', 'contacto@seguridadglobal.pe', '+51 1 2345678', 'Calle Los Ficus 340', 'Callao', 1);

INSERT INTO SUPPLIERS (supplier_id, tax_id, company_name, contact_name, email, phone, address, city, is_active)
VALUES (3, '20108765432', 'Ferretería & Maquinarias Andina S.A.', 'Roberto Roca', 'comercial@ferreteriaandina.com', '+51 54 289012', 'Parque Industrial Mz A', 'Arequipa', 1);

-- 8. INSERTAR ALMACENES
INSERT INTO WAREHOUSES (warehouse_id, code, name, address, city, capacity, is_active)
VALUES (1, 'ALM-LIMA-01', 'Almacén Central Lima', 'Av. Materiales 1200, Cercado', 'Lima', 50000.00, 1);

INSERT INTO WAREHOUSES (warehouse_id, code, name, address, city, capacity, is_active)
VALUES (2, 'ALM-CALLAO-02', 'Centro Logístico Callao (Hub Portuario)', 'Av. Néstor Gambetta Km 8.5', 'Callao', 85000.00, 1);

INSERT INTO WAREHOUSES (warehouse_id, code, name, address, city, capacity, is_active)
VALUES (3, 'ALM-AQP-03', 'Almacén Regional Arequipa', 'Vía de Evitamiento Km 3.2', 'Arequipa', 25000.00, 1);

-- 9. INSERTAR PRODUCTOS
INSERT INTO PRODUCTS (product_id, sku, barcode, name, description, category_id, unit_of_measure, cost_price, selling_price, min_stock_level, max_stock_level, is_active)
VALUES (1, 'PRD-LPT-001', '775001234501', 'Laptop Corporativa Lenovo ThinkPad T14', 'Core i7 16GB RAM 512GB SSD PCIe NVMe', 1, 'UND', 3200.00, 4150.00, 10, 100, 1);

INSERT INTO PRODUCTS (product_id, sku, barcode, name, description, category_id, unit_of_measure, cost_price, selling_price, min_stock_level, max_stock_level, is_active)
VALUES (2, 'PRD-MON-002', '775001234502', 'Monitor Profesional Dell 27 pulg 4K IPS', 'Resolución 3840x2160 USB-C Hub 90W Power', 1, 'UND', 1150.00, 1580.00, 15, 120, 1);

INSERT INTO PRODUCTS (product_id, sku, barcode, name, description, category_id, unit_of_measure, cost_price, selling_price, min_stock_level, max_stock_level, is_active)
VALUES (3, 'PRD-SCN-003', '775001234503', 'Lector Código Barras Zebra DS2208 2D', 'Lector omnidireccional con base y cable USB', 1, 'UND', 240.00, 360.00, 20, 200, 1);

INSERT INTO PRODUCTS (product_id, sku, barcode, name, description, category_id, unit_of_measure, cost_price, selling_price, min_stock_level, max_stock_level, is_active)
VALUES (4, 'PRD-EPP-004', '775001234504', 'Casco de Seguridad Industrial 3M H-700', 'Arnés de 4 puntos ventilado con ajuste ratchet', 2, 'UND', 35.00, 58.00, 50, 500, 1);

INSERT INTO PRODUCTS (product_id, sku, barcode, name, description, category_id, unit_of_measure, cost_price, selling_price, min_stock_level, max_stock_level, is_active)
VALUES (5, 'PRD-GLV-005', '775001234505', 'Guantes Nitrilo Anticorte Nivel 5 Showa', 'Guantes con recubrimiento de poliuretano microporoso', 2, 'PAR', 18.50, 32.00, 100, 1500, 1);

INSERT INTO PRODUCTS (product_id, sku, barcode, name, description, category_id, unit_of_measure, cost_price, selling_price, min_stock_level, max_stock_level, is_active)
VALUES (6, 'PRD-TLD-006', '775001234506', 'Taladro Percutor Bosch Professional GSB 16 RE', 'Motor 750W con mandril metálico 1/2 pulg', 3, 'UND', 290.00, 420.00, 8, 80, 1);

INSERT INTO PRODUCTS (product_id, sku, barcode, name, description, category_id, unit_of_measure, cost_price, selling_price, min_stock_level, max_stock_level, is_active)
VALUES (7, 'PRD-SWT-007', '775001234507', 'Switch Administrable Cisco Catalyst 1000 24P', '24 Puertos Gigabit PoE+ 4x1G SFP Uplinks', 5, 'UND', 2100.00, 2890.00, 5, 40, 1);

INSERT INTO PRODUCTS (product_id, sku, barcode, name, description, category_id, unit_of_measure, cost_price, selling_price, min_stock_level, max_stock_level, is_active)
VALUES (8, 'PRD-BOX-008', '775001234508', 'Caja Cartón Corrugado Doble Onda 50x40x30', 'Resistencia estiba 45 kg para exportación', 4, 'CIENTO', 120.00, 185.00, 30, 600, 1);

-- 10. INSERTAR SALDOS INICIALES DE INVENTARIO
INSERT INTO INVENTORY_BALANCES (balance_id, warehouse_id, product_id, current_quantity, reserved_quantity, average_unit_cost, last_movement_date, updated_at)
VALUES (1, 1, 1, 45.0000, 5.0000, 3200.0000, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP);

INSERT INTO INVENTORY_BALANCES (balance_id, warehouse_id, product_id, current_quantity, reserved_quantity, average_unit_cost, last_movement_date, updated_at)
VALUES (2, 1, 2, 60.0000, 0.0000, 1150.0000, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP);

INSERT INTO INVENTORY_BALANCES (balance_id, warehouse_id, product_id, current_quantity, reserved_quantity, average_unit_cost, last_movement_date, updated_at)
VALUES (3, 1, 3, 85.0000, 10.0000, 240.0000, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP);

INSERT INTO INVENTORY_BALANCES (balance_id, warehouse_id, product_id, current_quantity, reserved_quantity, average_unit_cost, last_movement_date, updated_at)
VALUES (4, 2, 4, 350.0000, 0.0000, 35.0000, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP);

INSERT INTO INVENTORY_BALANCES (balance_id, warehouse_id, product_id, current_quantity, reserved_quantity, average_unit_cost, last_movement_date, updated_at)
VALUES (5, 2, 5, 800.0000, 50.0000, 18.5000, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP);

INSERT INTO INVENTORY_BALANCES (balance_id, warehouse_id, product_id, current_quantity, reserved_quantity, average_unit_cost, last_movement_date, updated_at)
VALUES (6, 3, 6, 25.0000, 0.0000, 290.0000, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP);

INSERT INTO INVENTORY_BALANCES (balance_id, warehouse_id, product_id, current_quantity, reserved_quantity, average_unit_cost, last_movement_date, updated_at)
VALUES (7, 1, 7, 12.0000, 2.0000, 2100.0000, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP);

-- Alerta de stock crítico (producto con saldo menor al mínimo)
INSERT INTO INVENTORY_BALANCES (balance_id, warehouse_id, product_id, current_quantity, reserved_quantity, average_unit_cost, last_movement_date, updated_at)
VALUES (8, 3, 8, 8.0000, 0.0000, 120.0000, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP);

-- 11. INSERTAR MOVIMIENTOS HISTÓRICOS EN KARDEX
INSERT INTO INVENTORY_MOVEMENTS (movement_id, movement_number, movement_type, product_id, warehouse_id, quantity, unit_cost, total_cost, previous_balance, new_balance, reference_type, reference_id, user_id, notes, created_at)
VALUES (1, 'MOV-20261101-00010', 'IN_PURCHASE', 1, 1, 50.0000, 3200.0000, 160000.0000, 0.0000, 50.0000, 'PURCHASE_ORDER', 'OC-2026-001', 1, 'Recepción de compra inicial lote ThinkPad', CURRENT_TIMESTAMP - 20);

INSERT INTO INVENTORY_MOVEMENTS (movement_id, movement_number, movement_type, product_id, warehouse_id, quantity, unit_cost, total_cost, previous_balance, new_balance, reference_type, reference_id, user_id, notes, created_at)
VALUES (2, 'MOV-20261105-00025', 'OUT_SALE', 1, 1, 5.0000, 3200.0000, 16000.0000, 50.0000, 45.0000, 'SALES_NOTE', 'NV-2026-108', 2, 'Despacho cliente corporativo Banco Futuro', CURRENT_TIMESTAMP - 15);

INSERT INTO INVENTORY_MOVEMENTS (movement_id, movement_number, movement_type, product_id, warehouse_id, quantity, unit_cost, total_cost, previous_balance, new_balance, reference_type, reference_id, user_id, notes, created_at)
VALUES (3, 'MOV-20261110-00040', 'IN_PURCHASE', 2, 1, 60.0000, 1150.0000, 69000.0000, 0.0000, 60.0000, 'PURCHASE_ORDER', 'OC-2026-002', 1, 'Ingreso monitores Dell 27 4K', CURRENT_TIMESTAMP - 10);

INSERT INTO INVENTORY_MOVEMENTS (movement_id, movement_number, movement_type, product_id, warehouse_id, quantity, unit_cost, total_cost, previous_balance, new_balance, reference_type, reference_id, user_id, notes, created_at)
VALUES (4, 'MOV-20261115-00055', 'IN_PURCHASE', 4, 2, 350.0000, 35.0000, 12250.0000, 0.0000, 350.0000, 'PURCHASE_ORDER', 'OC-2026-003', 3, 'Ingreso cascos 3M al Hub Callao', CURRENT_TIMESTAMP - 5);

-- 12. INSERTAR ORDEN DE COMPRA DE EJEMPLO
INSERT INTO PURCHASE_ORDERS (po_id, po_number, supplier_id, target_warehouse_id, order_date, expected_date, status, subtotal, tax_amount, total_amount, created_by, notes)
VALUES (1, 'PO-2026-00101', 1, 1, SYSDATE - 10, SYSDATE + 5, 'APPROVED', 32000.0000, 5760.0000, 37760.0000, 1, 'Orden de reposición estratégica de laptops');

INSERT INTO PURCHASE_ORDER_ITEMS (po_item_id, po_id, product_id, quantity_ordered, quantity_received, unit_price, line_total)
VALUES (1, 1, 1, 10.0000, 0.0000, 3200.0000, 32000.0000);

-- Actualizar correlativos de secuencia/identidad si corresponde
COMMIT;
