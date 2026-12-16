# Especificación de la API REST — EnterpriseStock ERP

## 1. Información General y Acceso

- **URL Base:** `http://localhost:8085/api/v1`
- **Formato de Comunicación:** JSON (`Content-Type: application/json; charset=UTF-8`)
- **Documentación Interactiva Swagger UI:** [http://localhost:8085/api/v1/swagger-ui.html](http://localhost:8085/api/v1/swagger-ui.html)
- **Especificación OpenAPI 3 (JSON):** [http://localhost:8085/api/v1/v3/api-docs](http://localhost:8085/api/v1/v3/api-docs)

---

## 2. Autenticación y Autorización

La API utiliza autenticación sin estado mediante **JSON Web Tokens (JWT)**:

### Encabezado HTTP Obligatorio
Para cualquier solicitud a rutas protegidas, envíe el token en el encabezado `Authorization`:
```http
Authorization: Bearer <LOCAL>
```

### Roles y Permisos en el Sistema
| Rol | Nombre Técnico | Privilegios |
|---|---|---|
| Administrador General | `ROLE_ADMIN` | Control total del sistema, usuarios, catálogos y auditoría |
| Jefe de Almacén | `ROLE_WAREHOUSE_MANAGER` | Aprobación de órdenes de compra, transferencias y ajustes |
| Operador de Almacén | `ROLE_OPERATOR` | Registro de movimientos (entradas/salidas) y recepciones |
| Auditor | `ROLE_AUDITOR` | Acceso de solo lectura a Kardex, balances y auditoría |

---

## 3. Estructura Estándar de Respuestas

### 3.1. Respuesta Exitosa (`ApiResponse<T>`)
```json
{
  "success": true,
  "message": "Operación completada exitosamente",
  "data": { ... },
  "timestamp": "2026-11-22T18:30:00"
}
```

### 3.2. Respuesta Paginada (`PageResponse<T>`)
```json
{
  "content": [ ... ],
  "pageNumber": 0,
  "pageSize": 10,
  "totalElements": 45,
  "totalPages": 5,
  "isLast": false
}
```

### 3.3. Respuesta de Error (`ApiErrorResponse`)
```json
{
  "timestamp": "2026-11-22T18:30:00",
  "status": 400,
  "error": "Bad Request",
  "message": "Stock insuficiente para realizar el movimiento",
  "path": "/api/v1/inventory/movements",
  "fieldErrors": [
    {
      "field": "quantity",
      "message": "La cantidad debe ser mayor a 0"
    }
  ]
}
```

---

## 4. Catálogo Detallado de Endpoints

### 4.1. Módulo de Autenticación (`/auth`)

#### `POST /auth/login`
Inicia sesión y genera el token JWT.
- **Acceso:** Público
- **Cuerpo de Solicitud (Request):**
  ```json
  {
    "username": "admin",
    "password": "<LOCAL>"
  }
  ```
- **Respuesta (200 OK):**
  ```json
  {
    "success": true,
    "message": "Autenticación exitosa",
    "data": {
      "token": "<LOCAL>",
      "username": "admin",
      "fullName": "Administrador Principal",
      "roles": ["ROLE_ADMIN"]
    }
  }
  ```

#### `GET /auth/me`
Obtiene los datos del usuario actualmente autenticado según su token Bearer.
- **Acceso:** Requiere Token

---

### 4.2. Módulo de Productos (`/products`)

#### `GET /products`
Consulta paginada del catálogo de productos con filtros dinámicos.
- **Parámetros Query:**
  - `categoryId` (opcional): Filtra por categoría.
  - `isActive` (opcional): 1 = Activo, 0 = Inactivo.
  - `search` (opcional): Búsqueda por SKU o nombre.
  - `page` (default: 0), `size` (default: 10), `sort` (default: "name,asc")

#### `POST /products`
Crea un nuevo producto en el catálogo maestro.
- **Acceso:** `ROLE_ADMIN`, `ROLE_WAREHOUSE_MANAGER`
- **Request Body:**
  ```json
  {
    "sku": "PROD-TECH-010",
    "name": "Monitor Curvo 34 Pulgadas 144Hz",
    "description": "Monitor para estaciones de diseño",
    "categoryId": 1,
    "unitOfMeasure": "UNIDAD",
    "unitPrice": 489.99,
    "minStockLevel": 5,
    "maxStockLevel": 50,
    "barcode": "7751234567890"
  }
  ```

---

### 4.3. Módulo Central de Inventario (`/inventory`)

#### `POST /inventory/movements`
**Operación Núcleo del ERP:** Registra un movimiento físico de entrada, salida o ajuste en un almacén.
- **Acceso:** `ROLE_ADMIN`, `ROLE_WAREHOUSE_MANAGER`, `ROLE_OPERATOR`
- **Request Body:**
  ```json
  {
    "productId": 1,
    "warehouseId": 1,
    "movementType": "OUT_SALE",
    "quantity": 10.0,
    "unitCost": 120.50,
    "referenceType": "FACTURA_VENTA",
    "referenceId": "FAC-2026-0089",
    "notes": "Venta corporativa a cliente B2B"
  }
  ```
- **Validaciones Críticas:**
  - Si `movementType` es de salida (`OUT_SALE`, `OUT_ADJUSTMENT`, etc.) y la cantidad solicitada excede la existencia actual del almacén, el endpoint responde **HTTP 400 Bad Request** con mensaje de saldo insuficiente.
  - Actualiza el Costo Promedio Ponderado de forma automática en movimientos de entrada.
- **Respuesta Exitosa (201 Created):**
  ```json
  {
    "success": true,
    "message": "Movimiento registrado correctamente",
    "data": {
      "movementId": 12,
      "movementNumber": "MOV-202611-000012",
      "movementType": "OUT_SALE",
      "productSku": "PROD-TECH-001",
      "quantity": 10.0,
      "previousBalance": 50.0,
      "newBalance": 40.0
    }
  }
  ```

#### `GET /inventory/kardex`
Consulta el historial de movimientos de inventario con formato contable de Kardex permanente.
- **Parámetros:** `productId` (opcional), `warehouseId` (opcional), `startDate`, `endDate`, `page`, `size`.

#### `GET /inventory/alerts`
Retorna la lista de productos cuyo stock disponible se encuentra igual o por debajo del umbral mínimo de seguridad (`min_stock_level`).

---

### 4.4. Módulo de Transferencias Inter-Almacén (`/transfers`)

#### `POST /transfers`
Crea una solicitud de transferencia de mercancías entre dos almacenes diferentes.
- **Request Body:**
  ```json
  {
    "sourceWarehouseId": 1,
    "destinationWarehouseId": 2,
    "notes": "Reabastecimiento de Sede Norte",
    "items": [
      {
        "productId": 1,
        "quantity": 15.0
      }
    ]
  }
  ```

#### `POST /transfers/{id}/complete`
Ejecuta la transferencia atómica: descuenta el stock del almacén origen y lo incrementa en el almacén destino dentro de una única transacción `@Transactional`.

---

### 4.5. Módulo de Órdenes de Compra (`/purchase-orders`)

#### `POST /purchase-orders`
Registra una orden de compra a un proveedor en estado `PENDING`.

#### `POST /purchase-orders/{id}/approve`
Aprueba formalmente la orden de compra (`APPROVED`).

#### `POST /purchase-orders/{id}/receive`
Registra la recepción física de mercancía en el almacén de destino, actualizando de inmediato los saldos de inventario y el costo promedio de los productos recibidos.

---

### 4.6. Módulo de Dashboard (`/dashboard`)

#### `GET /dashboard/summary`
Genera el resumen de indicadores clave de desempeño (KPIs) en una sola llamada:
- Total de productos y almacenes.
- Valor total del inventario valorizado en moneda local.
- Cantidad de alertas de stock bajo o agotado.
- Movimientos ejecutados durante el día.
- Lista resumida de las principales alertas de reposición urgente.
