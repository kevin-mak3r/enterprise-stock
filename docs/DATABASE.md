# Diccionario y Modelo de Base de Datos — Oracle Database Free

Este documento describe detalladamente la arquitectura de datos, el modelo relacional, las restricciones de integridad, los índices, las vistas analíticas y los procedimientos PL/SQL implementados en **Oracle Database Free (23c / 23ai)** para el ERP **EnterpriseStock**.

---

## 1. Diagrama Entidad-Relación (ERD)

```mermaid
erDiagram
    ROLES ||--o{ USER_ROLES : "asigna"
    USERS ||--o{ USER_ROLES : "posee"
    ROLES ||--o{ ROLE_PERMISSIONS : "contiene"
    PERMISSIONS ||--o{ ROLE_PERMISSIONS : "otorga"

    CATEGORIES ||--o{ PRODUCTS : "clasifica"
    SUPPLIERS ||--o{ PURCHASE_ORDERS : "suministra"

    PRODUCTS ||--o{ INVENTORY_BALANCES : "tiene saldo en"
    WAREHOUSES ||--o{ INVENTORY_BALANCES : "almacena"

    PRODUCTS ||--o{ INVENTORY_MOVEMENTS : "registra flujo"
    WAREHOUSES ||--o{ INVENTORY_MOVEMENTS : "ubicación física"
    USERS ||--o{ INVENTORY_MOVEMENTS : "operador"

    WAREHOUSES ||--o{ PURCHASE_ORDERS : "destino"
    PURCHASE_ORDERS ||--|{ PURCHASE_ORDER_ITEMS : "detalla"
    PRODUCTS ||--o{ PURCHASE_ORDER_ITEMS : "pedido"

    PURCHASE_ORDERS ||--o{ GOODS_RECEIPTS : "recibe"
    GOODS_RECEIPTS ||--|{ GOODS_RECEIPT_ITEMS : "detalla entrega"
    PRODUCTS ||--o{ GOODS_RECEIPT_ITEMS : "mercancía recibida"

    WAREHOUSES ||--o{ STOCK_TRANSFERS : "origen"
    WAREHOUSES ||--o{ STOCK_TRANSFERS : "destino"
    STOCK_TRANSFERS ||--|{ STOCK_TRANSFER_ITEMS : "transfiere"
    PRODUCTS ||--o{ STOCK_TRANSFER_ITEMS : "en tránsito"

    USERS ||--o{ AUDIT_LOGS : "genera evento"
```

---

## 2. Catálogo de Tablas del Sistema (18 Tablas)

### 2.1. Módulo de Seguridad y Accesos

#### `ROLES`
Roles jerárquicos del ERP (`ADMIN`, `WAREHOUSE_MANAGER`, `OPERATOR`, `AUDITOR`).
| Columna | Tipo de Dato | Nulo | Restricciones | Descripción |
|---|---|---|---|---|
| `role_id` | NUMBER | NO | PK, IDENTITY (1,1) | Identificador único del rol |
| `role_name` | VARCHAR2(50) | NO | UNIQUE | Nombre del rol (ej. `ROLE_ADMIN`) |
| `description` | VARCHAR2(200) | SÍ | | Descripción de responsabilidades |
| `is_active` | NUMBER(1) | NO | DEFAULT 1, CHECK (0, 1) | Estado lógico |

#### `PERMISSIONS`
Permisos granulares del sistema (`PRODUCT_CREATE`, `INVENTORY_ADJUST`, `TRANSFER_APPROVE`).
| Columna | Tipo de Dato | Nulo | Restricciones | Descripción |
|---|---|---|---|---|
| `permission_id` | NUMBER | NO | PK, IDENTITY (1,1) | Identificador único del permiso |
| `permission_code` | VARCHAR2(60) | NO | UNIQUE | Código técnico del permiso |
| `module_name` | VARCHAR2(50) | NO | | Módulo al que pertenece |
| `description` | VARCHAR2(200) | SÍ | | Detalle del alcance |

#### `USERS`
Usuarios con credenciales de acceso protegidas por BCrypt.
| Columna | Tipo de Dato | Nulo | Restricciones | Descripción |
|---|---|---|---|---|
| `user_id` | NUMBER | NO | PK, IDENTITY (1,1) | Identificador único de usuario |
| `username` | VARCHAR2(50) | NO | UNIQUE | Nombre de usuario para login |
| `password_hash` | VARCHAR2(255) | NO | | Hash de contraseña con salt |
| `email` | VARCHAR2(100) | NO | UNIQUE | Correo corporativo |
| `first_name` | VARCHAR2(60) | NO | | Nombres del empleado |
| `last_name` | VARCHAR2(60) | NO | | Apellidos del empleado |
| `is_active` | NUMBER(1) | NO | DEFAULT 1, CHECK (0, 1) | 1 = Activo, 0 = Inactivo |
| `created_at` | TIMESTAMP | NO | DEFAULT SYSTIMESTAMP | Fecha de registro |

#### `USER_ROLES` & `ROLE_PERMISSIONS`
Tablas asociativas Many-to-Many con Foreign Keys a sus respectivas entidades y Primary Keys compuestas.

---

### 2.2. Módulo de Catálogos Maestros

#### `CATEGORIES`
Jerarquía de clasificación de mercancías.
| Columna | Tipo de Dato | Nulo | Restricciones | Descripción |
|---|---|---|---|---|
| `category_id` | NUMBER | NO | PK, IDENTITY (1,1) | Identificador de categoría |
| `category_code` | VARCHAR2(20) | NO | UNIQUE | Código alfanumérico (ej. `CAT-COMP`) |
| `name` | VARCHAR2(100) | NO | | Nombre descriptivo |
| `is_active` | NUMBER(1) | NO | DEFAULT 1, CHECK (0, 1) | Estado |

#### `SUPPLIERS`
Proveedores homologados para abastecimiento.
| Columna | Tipo de Dato | Nulo | Restricciones | Descripción |
|---|---|---|---|---|
| `supplier_id` | NUMBER | NO | PK, IDENTITY (1,1) | Identificador de proveedor |
| `tax_id` | VARCHAR2(30) | NO | UNIQUE | RUC / CIF / NIF tributario |
| `company_name` | VARCHAR2(150) | NO | | Razón social de la empresa |
| `email` | VARCHAR2(100) | SÍ | | Correo de contacto comercial |
| `phone` | VARCHAR2(30) | SÍ | | Teléfono de contacto |
| `is_active` | NUMBER(1) | NO | DEFAULT 1, CHECK (0, 1) | Estado |

#### `WAREHOUSES`
Almacenes y sucursales físicas donde se custodia el inventario.
| Columna | Tipo de Dato | Nulo | Restricciones | Descripción |
|---|---|---|---|---|
| `warehouse_id` | NUMBER | NO | PK, IDENTITY (1,1) | Identificador del almacén |
| `warehouse_code`| VARCHAR2(20) | NO | UNIQUE | Código mnemotécnico (ej. `ALM-CENTRAL`) |
| `name` | VARCHAR2(100) | NO | | Nombre de la sede física |
| `address` | VARCHAR2(200) | SÍ | | Dirección física |
| `is_active` | NUMBER(1) | NO | DEFAULT 1, CHECK (0, 1) | Estado |

#### `PRODUCTS`
Maestro de artículos y bienes de inventario.
| Columna | Tipo de Dato | Nulo | Restricciones | Descripción |
|---|---|---|---|---|
| `product_id` | NUMBER | NO | PK, IDENTITY (1,1) | Identificador único del producto |
| `sku` | VARCHAR2(50) | NO | UNIQUE | Stock Keeping Unit único |
| `barcode` | VARCHAR2(50) | SÍ | UNIQUE | Código de barras EAN-13 / UPC |
| `name` | VARCHAR2(150) | NO | | Nombre comercial del artículo |
| `category_id` | NUMBER | NO | FK -> `CATEGORIES` | Categoría asignada |
| `unit_of_measure`| VARCHAR2(20) | NO | DEFAULT 'UNIDAD' | Unidad física (UNIDAD, KG, LITRO) |
| `unit_price` | NUMBER(14,4) | NO | CHECK (unit_price >= 0) | Precio de venta sugerido |
| `min_stock_level`| NUMBER(12,4)| NO | DEFAULT 0, CHECK (>= 0) | Punto de reorden (alerta mínima) |
| `max_stock_level`| NUMBER(12,4)| SÍ | CHECK (>= 0) | Capacidad máxima recomendada |
| `is_active` | NUMBER(1) | NO | DEFAULT 1, CHECK (0, 1) | Estado de comercialización |

---

### 2.3. Módulo Central de Inventario y Concurrencia

#### `INVENTORY_BALANCES`
Representa la existencia consolidada en tiempo real de un producto dentro de un almacén específico.
| Columna | Tipo de Dato | Nulo | Restricciones | Descripción |
|---|---|---|---|---|
| `balance_id` | NUMBER | NO | PK, IDENTITY (1,1) | Identificador único de saldo |
| `warehouse_id` | NUMBER | NO | FK -> `WAREHOUSES` | Almacén de custodia |
| `product_id` | NUMBER | NO | FK -> `PRODUCTS` | Producto custodiado |
| `current_quantity`| NUMBER(14,4)| NO | DEFAULT 0, **CHECK (>= 0)** | Existencia física disponible |
| `reserved_quantity`| NUMBER(14,4)| NO | DEFAULT 0, **CHECK (>= 0)** | Unidades apartadas / comprometidas |
| `average_unit_cost`| NUMBER(14,4)| NO | DEFAULT 0, CHECK (>= 0) | Costo Promedio Ponderado (CPP) |
| `last_movement_date`| TIMESTAMP | SÍ | | Momento del último movimiento |
| `updated_at` | TIMESTAMP | NO | DEFAULT SYSTIMESTAMP | Fecha de última modificación |

> [!IMPORTANT]
> **Restricciones Clave de Consistencia:**
> - `CONSTRAINT uq_wh_prod UNIQUE (warehouse_id, product_id)`: Un producto solo puede tener exactamente un registro de saldo por almacén.
> - `CONSTRAINT chk_bal_positive CHECK (current_quantity >= 0)`: Garantiza que el motor de Oracle jamás acepte saldos negativos bajo ninguna circunstancia.

#### `INVENTORY_MOVEMENTS`
Libro diario de movimientos de almacén (**Kardex Permanente**). Es una tabla de solo inserción (Append-only).
| Columna | Tipo de Dato | Nulo | Restricciones | Descripción |
|---|---|---|---|---|
| `movement_id` | NUMBER | NO | PK, IDENTITY (1,1) | Identificador del movimiento |
| `movement_number`| VARCHAR2(50) | NO | UNIQUE | Folio único (ej. `MOV-202611-000001`) |
| `movement_type` | VARCHAR2(30) | NO | CHECK (`IN_PURCHASE`, `OUT_SALE`, etc.) | Tipo de transacción de inventario |
| `product_id` | NUMBER | NO | FK -> `PRODUCTS` | Producto afectado |
| `warehouse_id` | NUMBER | NO | FK -> `WAREHOUSES` | Almacén donde ocurre el movimiento |
| `quantity` | NUMBER(14,4) | NO | CHECK (quantity > 0) | Unidades transferidas |
| `unit_cost` | NUMBER(14,4) | NO | CHECK (unit_cost >= 0) | Costo unitario al momento del registro |
| `total_cost` | NUMBER(16,4) | NO | CHECK (total_cost >= 0) | Valor total (`quantity * unit_cost`) |
| `previous_balance`| NUMBER(14,4)| NO | | Saldo previo a la operación |
| `new_balance` | NUMBER(14,4) | NO | | Saldo posterior a la operación |
| `reference_type`| VARCHAR2(50) | SÍ | | Tipo de documento soporte (PO, TRANSFER, etc.) |
| `reference_id` | VARCHAR2(50) | SÍ | | Número de documento soporte |
| `created_by` | NUMBER | NO | FK -> `USERS` | Operador que ejecutó la transacción |
| `created_at` | TIMESTAMP | NO | DEFAULT SYSTIMESTAMP | Fecha y hora exacta del registro |

---

### 2.4. Módulo de Transferencias y Compras

- `STOCK_TRANSFERS` & `STOCK_TRANSFER_ITEMS`: Gestiona traslados entre dos almacenes con estados `PENDING`, `IN_TRANSIT`, `COMPLETED` y `CANCELLED`.
- `PURCHASE_ORDERS` & `PURCHASE_ORDER_ITEMS`: Órdenes de abastecimiento a proveedores con cálculo de subtotales, impuestos y estados de aprobación.
- `GOODS_RECEIPTS` & `GOODS_RECEIPT_ITEMS`: Recepción formal de mercancías en almacén vinculada a órdenes de compra.
- `AUDIT_LOGS`: Registro de auditoría de eventos de seguridad y cambios de estado.

---

## 3. Índices de Rendimiento Diseñados

Para soportar consultas de alta concurrencia y reportería de Kardex en milisegundos:

1. `IDX_PROD_CATEGORY` en `PRODUCTS(category_id)`: Agiliza filtrados de catálogo.
2. `IDX_PROD_SKU` en `PRODUCTS(sku)`: Búsqueda inmediata de artículos por código.
3. `IDX_BAL_WH_PROD` en `INVENTORY_BALANCES(warehouse_id, product_id)`: Clave para bloqueos `SELECT ... FOR UPDATE`.
4. `IDX_MOV_PROD_DATE` en `INVENTORY_MOVEMENTS(product_id, created_at)`: Optimiza la consulta secuencial del Kardex.
5. `IDX_MOV_WH_DATE` en `INVENTORY_MOVEMENTS(warehouse_id, created_at)`: Filtrado rápido de actividad por almacén.
6. `IDX_PO_SUPP_STATUS` en `PURCHASE_ORDERS(supplier_id, status)`: Monitoreo de órdenes pendientes.
7. `IDX_TRANS_STATUS` en `STOCK_TRANSFERS(status)`: Tablero de transferencias en tránsito.

---

## 4. Procedimientos Almacenados y Funciones PL/SQL

El esquema incluye lógica empresarial empaquetada en PL/SQL:

### `SP_PROCESS_INVENTORY_MOVEMENT`
Ejecuta la actualización atómica de saldos dentro de la base de datos con bloqueo de fila:
- Bloquea la fila con `SELECT ... FOR UPDATE`.
- Valida si el movimiento es de salida que `v_current_stock >= p_quantity`. Si no lo es, eleva el error `-20001: Stock insuficiente`.
- Si es de entrada, recalcula el Costo Promedio Ponderado:
  $$CPP = \frac{(Stock \times CostoActual) + (Entrada \times CostoEntrada)}{Stock + Entrada}$$
- Actualiza `INVENTORY_BALANCES` e inserta la fila auditable en `INVENTORY_MOVEMENTS`.

### `SP_PROCESS_STOCK_TRANSFER`
Orquesta de forma transaccional el egreso del almacén origen y el ingreso al almacén destino dentro de una única unidad atómica de trabajo.

### `FN_GET_PRODUCT_AVAILABLE_STOCK`
Función determinística que retorna la cantidad neta disponible (`current_quantity - reserved_quantity`) de un producto en un almacén.

---

## 5. Vistas Analíticas

- `VW_KARDEX_REPORT`: Cruza movimientos con productos, almacenes, categorías y usuarios para presentar el historial detallado con costos y saldos.
- `VW_STOCK_ALERTS`: Evalúa en tiempo real qué productos han caído por debajo de su `min_stock_level` y clasifica la severidad en `CRITICAL_OUT_OF_STOCK` o `WARNING_LOW_STOCK`, sugiriendo el reorden necesario.

---

## 6. Archivos de Inicialización y Migraciones

- DDL Completo: [02_schema.sql](file:///D:/Repositorio/OWN-PROYECT/02-EnterpriseStock/database/oracle-init/02_schema.sql)
- Procedimientos PL/SQL: [03_stored_procedures.sql](file:///D:/Repositorio/OWN-PROYECT/02-EnterpriseStock/database/oracle-init/03_stored_procedures.sql)
- Datos Iniciales (Seed): [04_seed_data.sql](file:///D:/Repositorio/OWN-PROYECT/02-EnterpriseStock/database/oracle-init/04_seed_data.sql)
- Migraciones Flyway del Backend: [db/migration/](file:///D:/Repositorio/OWN-PROYECT/02-EnterpriseStock/backend/src/main/resources/db/migration)
