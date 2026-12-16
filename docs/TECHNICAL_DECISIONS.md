# Registro de Decisiones de Arquitectura (ADR) — EnterpriseStock ERP

Este documento recopila las decisiones de diseño arquitectónico y técnico más significativas tomadas durante el desarrollo de **EnterpriseStock**, detallando el contexto, las alternativas evaluadas, la decisión adoptada y sus consecuencias.

---

## Índice de Decisiones (ADR)

- [ADR-001: Selección de Puerto 8085 para el Backend Spring Boot](#adr-001-selección-de-puerto-8085-para-el-backend-spring-boot)
- [ADR-002: Bloqueo Pesimista (Pessimistic Locking) para Saldos de Inventario](#adr-002-bloqueo-pesimista-pessimistic-locking-para-saldos-de-inventario)
- [ADR-003: Adopción de Oracle Database Free en Contenedor Docker](#adr-003-adopción-de-oracle-database-free-en-contenedor-docker)
- [ADR-004: Frontend Angular 18 con Componentes Standalone y Signals](#adr-004-frontend-angular-18-con-componentes-standalone-y-signals)
- [ADR-005: Valoración por Costo Promedio Ponderado (CPP) en Tiempo Real](#adr-005-valoración-por-costo-promedio-ponderado-cpp-en-tiempo-real)
- [ADR-006: Seguridad Stateless Basada en JWT con BCrypt](#adr-006-seguridad-stateless-basada-en-jwt-con-bcrypt)
- [ADR-007: Migraciones Versionadas y Scripts Nativos DDL/PLSQL](#adr-007-migraciones-versionadas-y-scripts-nativos-ddlplsql)

---

### ADR-001: Selección de Puerto 8085 para el Backend Spring Boot

#### Estado: Aceptado
#### Contexto
Durante la inspección inicial del entorno Windows 11, se detectó que el puerto predeterminado de Spring Boot (`8080`) estaba ocupado por el proceso del sistema de Windows `svchost.exe` (PID 4044).
Intentar iniciar Tomcat en el puerto 8080 provocaría la excepción fatal `java.net.BindException: Address already in use`.

#### Alternativas
1. Terminar o deshabilitar el servicio del sistema de Windows que ocupa el puerto 8080 (Alto riesgo de inestabilidad en el sistema operativo del usuario).
2. Asignar un puerto alternativo explícito y no conflictivo para el ERP (`8085`).

#### Decisión
Se fijó el puerto del servidor backend en **`8085`** mediante la propiedad `SERVER_PORT=8085` en [application.yml](file:///D:/Repositorio/OWN-PROYECT/02-EnterpriseStock/backend/src/main/resources/application.yml) y [docker-compose.yml](file:///D:/Repositorio/OWN-PROYECT/02-EnterpriseStock/docker/docker-compose.yml).
El frontend Angular y el archivo de entornos `environment.ts` fueron configurados para apuntar a `http://localhost:8085/api/v1`.

#### Consecuencias
- Cero fricción o conflictos de puertos al arrancar el backend en Windows.
- No se alteró ningún servicio del sistema operativo.

---

### ADR-002: Bloqueo Pesimista (Pessimistic Locking) para Saldos de Inventario

#### Estado: Aceptado
#### Contexto
En un ERP empresarial donde múltiples cajeros, operadores de almacén o procesos de pedidos en línea intentan registrar salidas o ventas simultáneas del mismo producto en el mismo almacén, existe un riesgo severo de **condición de carrera (race condition)**.

#### Alternativas
1. **Bloqueo Optimista (`@Version`):**
   - *Ventaja:* No bloquea filas en la base de datos; asume que los conflictos son raros.
   - *Desventaja:* Ante colisiones concurrentes, lanza `OptimisticLockingFailureException`, abortando la transacción y obligando al usuario a reintentar manualmente la venta.
2. **Bloqueo Pesimista (`@Lock(LockModeType.PESSIMISTIC_WRITE)`):**
   - *Ventaja:* Utiliza `SELECT ... FOR UPDATE` de Oracle. El primer hilo adquiere el bloqueo exclusivo; los hilos subsiguientes esperan milisegundos a que se libere, garantizando que lean siempre el saldo consolidado real.
   - *Desventaja:* Requiere mantener transacciones breves para no saturar el pool de conexiones.

#### Decisión
Se implementó **Bloqueo Pesimista** en [InventoryBalanceRepository.java](file:///D:/Repositorio/OWN-PROYECT/02-EnterpriseStock/backend/src/main/java/com/enterprisestock/repository/InventoryBalanceRepository.java) complementado con una restricción `CHECK (current_quantity >= 0)` a nivel físico en Oracle.

#### Consecuencias
- Es técnicamente imposible registrar stock negativo, incluso ante picos de alta concurrencia.
- Los saldos calculados en el Kardex y en `INVENTORY_BALANCES` se mantienen 100% consistentes.

---

### ADR-003: Adopción de Oracle Database Free en Contenedor Docker

#### Estado: Aceptado
#### Contexto
El usuario requería practicar Oracle SQL y PL/SQL avanzado pero no tenía Oracle Database instalado localmente en Windows. La instalación tradicional en Windows ("bare-metal") de Oracle exige gigabytes de servicios en segundo plano y registros complejos de Windows.

#### Alternativas
1. Sustituir Oracle por PostgreSQL o MySQL (Explícitamente prohibido por los requerimientos del usuario).
2. Instalador manual Windows MSI de Oracle XE/Free (Requiere privilegios administrativos invasivos y desinstalaciones complejas).
3. Contenedor oficial Docker con la imagen `container-registry.oracle.com/database/free:latest`.

#### Decisión
Se preparó la orquestación en Docker Compose conectada a la Pluggable Database `FREEPDB1` con volumen persistente `oracle_data`. Se documentó el acceso detallado mediante **DBeaver Community** en [DBEAVER_ORACLE_GUIDE.md](file:///D:/Repositorio/OWN-PROYECT/02-EnterpriseStock/docs/DBEAVER_ORACLE_GUIDE.md).

#### Consecuencias
- Aislamiento absoluto: no contamina el registro de Windows ni interfiere con otros proyectos.
- Inicio y detención limpia mediante `docker compose up -d` y `docker compose down`.

---

### ADR-004: Frontend Angular 18 con Componentes Standalone y Signals

#### Estado: Aceptado
#### Contexto
Angular 18 introduce formalmente los **Standalone Components** como el estándar de la industria, marcando la obsolescencia de los pesados módulos `NgModule`. Asimismo, las **Angular Signals** proporcionan reactividad síncrona de alto rendimiento.

#### Alternativas
1. Arquitectura clásica con `AppModule` y `SharedModule`.
2. Arquitectura moderna con `standalone: true`, `provideHttpClient()`, `provideRouter()` y Signals reactivas.

#### Decisión
Se adoptó la arquitectura 100% moderna de **Standalone Components** y **Signals** para la gestión reactiva de autenticación y cambio de tema (Dark/Light mode).

#### Consecuencias
- Menor tamaño de empaquetado (*bundle size* total: 764 kB en build de producción).
- Compilación más rápida y modularidad limpia sin imports circulares entre módulos.

---

### ADR-005: Valoración por Costo Promedio Ponderado (CPP) en Tiempo Real

#### Estado: Aceptado
#### Contexto
Los inventarios contables requieren un método normativo de valorización de existencias (NIC 2 / IAS 2). Los métodos principales son PEPS (FIFO), UEPS (LIFO) y Costo Promedio Ponderado (CPP).

#### Decisión
Se implementó el método de **Costo Promedio Ponderado (CPP)** calculado y persistido en tiempo real en cada movimiento de entrada física a almacén (`INBOUND_PURCHASE`, `INBOUND_TRANSFER`, `INBOUND_ADJUSTMENT`).

#### Consecuencias
- La columna `average_unit_cost` en `INVENTORY_BALANCES` siempre refleja la realidad financiera actual.
- Los reportes del Kardex muestran inmediatamente el costo unitario exacto sin necesidad de costosos procesos batch nocturnos de recálculo.

---

### ADR-006: Seguridad Stateless Basada en JWT con BCrypt

#### Estado: Aceptado
#### Contexto
Las aplicaciones ERP modernas requieren desacoplar la capa de presentación de la capa de datos y soportar escalamiento horizontal.

#### Decisión
Se implementó seguridad basada en **Spring Security 6** con gestión de sesiones sin estado (`SessionCreationPolicy.STATELESS`), validación de tokens JWT mediante `JwtAuthenticationFilter` y hashing de contraseñas con `BCryptPasswordEncoder(strength = 12)`.

#### Consecuencias
- No se consume memoria en el servidor para almacenar sesiones de usuario.
- Interoperabilidad perfecta con el cliente Angular y cualquier futuro cliente móvil o API externa.

---

### ADR-007: Migraciones Versionadas y Scripts Nativos DDL/PLSQL

#### Estado: Aceptado
#### Contexto
Para el desarrollo se necesitan scripts SQL nativos de Oracle ejecutables en DBeaver (`01_init_user.sql`, `02_schema.sql`, `03_stored_procedures.sql`) y al mismo tiempo soporte para control de versiones en el backend mediante Flyway.

#### Decisión
Se crearon los scripts nativos en `database/oracle-init/` y se estructuraron las migraciones Flyway equivalentes en `backend/src/main/resources/db/migration/` (`V1__init_schema.sql`, `V2__stored_procedures.sql`, `V3__seed_data.sql`).

#### Consecuencias
- El desarrollador puede aprender y practicar en DBeaver ejecutando scripts directos.
- La aplicación Spring Boot puede auto-migrar esquemas en entornos productivos mediante Flyway.
