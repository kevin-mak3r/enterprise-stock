# Arquitectura del Sistema — EnterpriseStock ERP

## 1. Visión General del Sistema

**EnterpriseStock** es una plataforma ERP modular de gestión integral de inventarios empresariales, diseñada bajo los estándares de la industria para garantizar **alta consistencia transaccional**, **prevención estricta de saldos negativos**, **control de concurrencia pesimista** y **trazabilidad auditable mediante Kardex permanente**.

El sistema desacopla completamente el frontend y el backend mediante una arquitectura cliente-servidor basada en APIs REST protegidas por tokens JWT sin estado (stateless).

```mermaid
flowchart TD
    subgraph ClientLayer ["Capa de Cliente (SPA)"]
        UI["Angular 18 Frontend\n(Signals, Material, Dark Mode)"]
        DBeaver["DBeaver Community\n(Herramienta DBA / SQL Developer)"]
    end

    subgraph GatewaySecurity ["Seguridad y Enrutamiento"]
        CORS["CORS Filter\n(Port 4200 / 80)"]
        JWT["JwtAuthenticationFilter\n(Bearer Token Auth)"]
    end

    subgraph BackendLayer ["Backend Spring Boot 3.2.5 (Puerto 8085)"]
        Controllers["REST Controllers\n(@RestController, OpenAPI 3)"]
        Services["Domain Services\n(@Transactional, Business Logic)"]
        ValuationEngine["Motor de Valoración\n(Costo Promedio Ponderado)"]
        LockingEngine["Control de Concurrencia\n(@Lock PESSIMISTIC_WRITE)"]
        Repos["Spring Data JPA Repositories\n(Hibernate 6.4)"]
    end

    subgraph DatabaseLayer ["Base de Datos Oracle Free (23c / 23ai)"]
        PDB["Pluggable Database: FREEPDB1\nSchema: ENTERPRISE_STOCK"]
        Tables["18 Tablas Relacionales\n(Constraints, Indices, Triggers)"]
        Procedures["Procedimientos PL/SQL\n(SP_PROCESS_INVENTORY_MOVEMENT, etc.)"]
        KardexView["Vistas Analíticas\n(VW_KARDEX_REPORT, VW_STOCK_ALERTS)"]
    end

    UI -->|HTTP JSON / REST| CORS
    CORS --> JWT
    JWT --> Controllers
    Controllers --> Services
    Services --> ValuationEngine
    Services --> LockingEngine
    Services --> Repos
    Repos -->|JDBC Pool HikariCP / Port 1521| PDB
    DBeaver -->|Oracle JDBC Thin / Port 1521| PDB
    PDB --- Tables
    PDB --- Procedures
    PDB --- KardexView
```

---

## 2. Arquitectura del Backend (Spring Boot 3.2.5)

El backend sigue rigurosamente el patrón arquitectónico **Layered Architecture (Arquitectura por Capas)** con inversión de dependencias:

```
backend/src/main/java/com/enterprisestock/
├── config/             # Configuración de Spring Security, JWT, CORS, OpenAPI Swagger
├── controller/         # Endpoints REST (@RestController) que reciben DTOs y devuelven ApiResponse<T>
├── exception/          # Manejo global de excepciones (@RestControllerAdvice) y errores de negocio
├── model/
│   ├── dto/            # Data Transfer Objects para requests y responses tipadas
│   ├── entity/         # Entidades JPA (@Entity) mapeadas al esquema de Oracle
│   └── enums/          # Enumeraciones de dominio (MovementType, OrderStatus, TransferStatus)
├── repository/         # Interfaces Spring Data JPA con consultas JPQL y bloqueo pesimista
└── service/            # Lógica de negocio (@Service, @Transactional) y orquestación
```

### 2.1. Inyección de Dependencias
Todos los componentes de Spring utilizan **inyección de dependencias por constructor** generada mediante `@RequiredArgsConstructor` de Lombok. Esto garantiza:
- **Inmutabilidad:** Las dependencias se declaran como `final`.
- **Facilidad de testing:** No se requiere reflexión ni contenedores Spring para inyectar mocks en pruebas unitarias.
- **Detección temprana:** Falla en tiempo de compilación o inicio si falta un bean requerido.

### 2.2. Manejo de Transacciones y Consistencia
Toda mutación de inventario (`InventoryMovementService`, `StockTransferService`, `PurchaseOrderService`) está decorada con:
```java
@Transactional(isolation = Isolation.READ_COMMITTED, rollbackFor = Exception.class)
```
Si ocurre cualquier error en tiempo de ejecución (ej. `InsufficientStockException`, fallo de validación o violación de constraint), la transacción completa revierte de inmediato (**Rollback**) garantizando atomicidad (ACID).

---

## 3. Modelo de Control de Concurrencia y Kardex

Uno de los problemas más críticos en sistemas ERP es la **condición de carrera (Race Condition)** al actualizar existencias concurrentes.

```mermaid
sequenceDiagram
    autonumber
    actor Cajero1 as Cajero 1 (Venta 5 unid)
    actor Cajero2 as Cajero 2 (Venta 8 unid)
    participant Service as InventoryMovementService
    participant Repo as InventoryBalanceRepository
    participant DB as Oracle Database (FREEPDB1)

    Note over Cajero1,Cajero2: Stock actual en Almacén Central: 10 unidades

    Cajero1->>Service: Registrar Salida (5 unidades)
    Cajero2->>Service: Registrar Salida (8 unidades)

    Service->>Repo: findByWarehouseIdAndProductIdWithLock(W1, P1)
    Repo->>DB: SELECT * FROM INVENTORY_BALANCES WHERE ... FOR UPDATE
    DB-->>Repo: Fila bloqueada exclusivamente para Cajero 1

    Note over DB: Cajero 2 intenta SELECT ... FOR UPDATE y queda en espera activa (WAIT)

    Service->>Service: Valida: 10 >= 5 (Válido) -> Nuevo saldo: 5
    Service->>Repo: Guardar saldo (5) y registrar movimiento
    Repo->>DB: UPDATE INVENTORY_BALANCES SET current_quantity = 5
    Repo->>DB: INSERT INTO INVENTORY_MOVEMENTS ...
    Service-->>Cajero1: Transacción exitosa (Saldo restante: 5)
    Note over DB: Commit de Cajero 1 -> Se libera el bloqueo de fila

    DB-->>Repo: Fila entregada a Cajero 2 con saldo actualizado (5)
    Service->>Service: Valida: 5 >= 8 (INSUFICIENTE)
    Service-->>Cajero2: InsufficientStockException: Stock insuficiente (requerido: 8, disponible: 5)
    Note over Cajero2: Se evita saldo negativo sin inconsistencias
```

### 3.1. Doble Barrera de Protección de Stock
1. **Nivel Aplicación (Spring Data JPA):**
   `InventoryBalanceRepository` implementa:
   ```java
   @Lock(LockModeType.PESSIMISTIC_WRITE)
   @Query("SELECT b FROM InventoryBalance b WHERE b.warehouse.id = :warehouseId AND b.product.id = :productId")
   Optional<InventoryBalance> findByWarehouseIdAndProductIdWithLock(...);
   ```
   Esto genera un `SELECT ... FOR UPDATE` nativo en Oracle que bloquea la fila hasta que la transacción finaliza.
2. **Nivel Motor de Base de Datos (Oracle Constraint):**
   ```sql
   CONSTRAINT chk_bal_positive CHECK (current_quantity >= 0)
   ```
   Incluso si un script externo o llamada manual intenta restar existencias más allá de cero, el motor de Oracle rechaza físicamente la operación con el error ORA-02290.

### 3.2. Motor de Valoración: Costo Promedio Ponderado (CPP)
Cada entrada a almacén (`INBOUND_PURCHASE`, `INBOUND_TRANSFER`, `INBOUND_ADJUSTMENT`) recalcula el costo unitario del producto aplicando la fórmula de contabilidad financiera:

$$\text{Nuevo Costo Promedio} = \frac{(\text{Stock Actual} \times \text{Costo Promedio Actual}) + (\text{Cantidad Entrante} \times \text{Costo Unitario Entrada})}{\text{Stock Actual} + \text{Cantidad Entrante}}$$

---

## 4. Arquitectura del Frontend (Angular 18)

El cliente web es una Single Page Application (SPA) moderna desarrollada con **Angular 18** utilizando el nuevo paradigma de **Componentes Standalone** (sin módulos `NgModule` obsoletos):

```
frontend/src/app/
├── core/
│   ├── guards/         # auth.guard.ts (protección de rutas y roles)
│   ├── interceptors/   # jwt.interceptor.ts, error.interceptor.ts
│   ├── models/         # Interfaces TypeScript tipadas (Product, Movement, etc.)
│   └── services/       # AuthService, ErpService, ThemeService, NotificationService
├── layout/             # MainLayoutComponent (Sidebar, Topbar, ThemeToggle, Breadcrumb)
└── features/           # Componentes funcionales (Login, Dashboard, Products, Movements, Kardex, Alerts, Transfers, Purchases, Warehouses, Suppliers)
```

### 4.1. Reactividad con Angular Signals
Para la gestión del estado de la interfaz se utilizan **Angular Signals**:
- `ThemeService`: Controla el estado reactivo del tema oscuro/claro (`isDarkMode = signal<boolean>(...)`) persistido en `localStorage`.
- `AuthService`: Expone el usuario actual autenticado y el token JWT mediante signals reactivas (`currentUser = signal<User | null>(...)`).
- Notificaciones y diálogos en tiempo real con Angular Material SnackBars y Modales.

---

## 5. Mapeo de Componentes Clave en el Repositorio

- **Configuración de Seguridad y JWT:** [SecurityConfig.java](file:///D:/Repositorio/OWN-PROYECT/02-EnterpriseStock/backend/src/main/java/com/enterprisestock/config/SecurityConfig.java)
- **Bloqueo Pesimista en Inventario:** [InventoryBalanceRepository.java](file:///D:/Repositorio/OWN-PROYECT/02-EnterpriseStock/backend/src/main/java/com/enterprisestock/repository/InventoryBalanceRepository.java)
- **Núcleo de Movimientos y Costo Promedio:** [InventoryMovementService.java](file:///D:/Repositorio/OWN-PROYECT/02-EnterpriseStock/backend/src/main/java/com/enterprisestock/service/InventoryMovementService.java)
- **Transferencias Atómicas Inter-Almacenes:** [StockTransferService.java](file:///D:/Repositorio/OWN-PROYECT/02-EnterpriseStock/backend/src/main/java/com/enterprisestock/service/StockTransferService.java)
- **Esquema Relacional DDL de Oracle:** [02_schema.sql](file:///D:/Repositorio/OWN-PROYECT/02-EnterpriseStock/database/oracle-init/02_schema.sql)
- **Procedimientos Almacenados PL/SQL:** [03_stored_procedures.sql](file:///D:/Repositorio/OWN-PROYECT/02-EnterpriseStock/database/oracle-init/03_stored_procedures.sql)
