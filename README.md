# EnterpriseStock ERP — Sistema Empresarial de Gestión de Inventarios

[Inicio con Oracle local](docs/ORACLE_LOCAL.md) · [Pruebas, cobertura y versiones](docs/VALIDACION.md)

EnterpriseStock es una plataforma ERP modular, moderna y de alta concurrencia diseñada para la gestión integral de inventarios, almacenes, compras y movimientos de existencias con trazabilidad financiera mediante Kardex permanente.

---

## 🚀 Tecnologías Principales

- **Backend:** Java JDK 21, Spring Boot 4.2.0, Spring Data JPA, Spring Security (JWT sin estado), Bean Validation, Maven Wrapper (`./mvnw.cmd`), Springdoc OpenAPI 3 (Swagger).
- **Base de Datos:** Oracle Database Free (23c / 23ai) en contenedor Docker, Pluggable Database `FREEPDB1`, procedimientos PL/SQL, vistas analíticas, restricciones CHECK y Flyway.
- **Frontend:** Angular 22, TypeScript, Angular Material, Angular Signals reactivas, Reactive Forms, RxJS, soporte de Dark/Light mode.
- **Gestión DBA:** DBeaver Community Edition (v25.0.1) como herramienta principal de inspección y práctica SQL/PLSQL.
- **Infraestructura:** Docker Compose, Dockerfiles multi-stage, Nginx reverse proxy.

---

## 📂 Estructura del Proyecto

```
02-EnterpriseStock/
├── backend/                  # Código fuente de Spring Boot 4.2.0
│   ├── src/main/java/        # Controladores, Servicios, Repositorios, Entidades, DTOs, Seguridad
│   ├── src/main/resources/   # application.yml y migraciones Flyway (db/migration/)
│   └── src/test/java/        # Pruebas automatizadas unitarias y de integración
├── frontend/                 # Aplicación SPA Angular 22
│   ├── src/app/core/         # Servicios con Signals, Interceptors JWT, Guards y Modelos
│   ├── src/app/features/     # Componentes: Dashboard, Productos, Movimientos, Kardex, etc.
│   └── src/app/layout/       # Sidebar, Topbar y Selector de Tema (Dark Mode)
├── database/                 # Scripts SQL y PL/SQL nativos de Oracle
│   ├── oracle-init/          # 01_init_user.sql, 02_schema.sql, 03_stored_procedures.sql, 04_seed_data.sql
│   └── scripts/              # kardex_queries.sql, inventory_movement_plsql.sql
├── docker/                   # Orquestación de contenedores (docker-compose.yml, .env)
├── docs/                     # 10 Documentos técnicos y educativos en español
├── PROJECT_STATUS.md         # Informe ejecutivo de estado y entrega
└── README.md                 # Este documento
```

---

## ⚡ Inicio Rápido (Quickstart)

### 1. Iniciar Oracle Database en Docker
```powershell
cd docker
docker compose up -d oracle-db
```

### 2. Iniciar el Backend (Puerto 8085)
```powershell
cd ../backend
.\mvnw.cmd spring-boot:run
```
- Swagger UI: [http://localhost:8085/api/v1/swagger-ui.html](http://localhost:8085/api/v1/swagger-ui.html)

### 3. Iniciar el Frontend (Puerto 4200)
```powershell
cd ../frontend
npm start
```
- Aplicación Web: [http://localhost:4200](http://localhost:4200)

### 4. Credenciales de Prueba
- **Admin:** `admin` / `REDACTED_LOCAL_ONLY`
- **Manager:** `manager` / `REDACTED_LOCAL_ONLY`
- **Operador:** `operator` / `REDACTED_LOCAL_ONLY`

---

## 📚 Documentación Técnica y Educativa

Consulte la documentación detallada en español:

1. [docs/ENVIRONMENT_REPORT.md](file:///D:/Repositorio/OWN-PROYECT/02-EnterpriseStock/docs/ENVIRONMENT_REPORT.md) — Inspección completa de herramientas del sistema.
2. [docs/DBEAVER_ORACLE_GUIDE.md](file:///D:/Repositorio/OWN-PROYECT/02-EnterpriseStock/docs/DBEAVER_ORACLE_GUIDE.md) — Manual de conexión e inspección en DBeaver.
3. [docs/ORACLE_SQL_PRACTICE.md](file:///D:/Repositorio/OWN-PROYECT/02-EnterpriseStock/docs/ORACLE_SQL_PRACTICE.md) — 12 Ejercicios prácticos de SQL de Oracle.
4. [docs/PLSQL_PRACTICE.md](file:///D:/Repositorio/OWN-PROYECT/02-EnterpriseStock/docs/PLSQL_PRACTICE.md) — Ejercicios de PL/SQL (bloques, cursores, excepciones y procedimientos).
5. [docs/ARCHITECTURE.md](file:///D:/Repositorio/OWN-PROYECT/02-EnterpriseStock/docs/ARCHITECTURE.md) — Arquitectura por capas, control de concurrencia y diagramas Mermaid.
6. [docs/DATABASE.md](file:///D:/Repositorio/OWN-PROYECT/02-EnterpriseStock/docs/DATABASE.md) — Diccionario de datos de las 18 tablas, vistas e índices.
7. [docs/API.md](file:///D:/Repositorio/OWN-PROYECT/02-EnterpriseStock/docs/API.md) — Catálogo de endpoints REST, esquemas de error y Swagger.
8. [docs/SETUP.md](file:///D:/Repositorio/OWN-PROYECT/02-EnterpriseStock/docs/SETUP.md) — Guía detallada de despliegue en Windows 11.
9. [docs/LEARNING_GUIDE.md](file:///D:/Repositorio/OWN-PROYECT/02-EnterpriseStock/docs/LEARNING_GUIDE.md) — Conceptos educativos explicados con código real del proyecto.
10. [docs/TECHNICAL_DECISIONS.md](file:///D:/Repositorio/OWN-PROYECT/02-EnterpriseStock/docs/TECHNICAL_DECISIONS.md) — Registro de Decisiones de Arquitectura (ADRs).
11. [PROJECT_STATUS.md](file:///D:/Repositorio/OWN-PROYECT/02-EnterpriseStock/PROJECT_STATUS.md) — Informe de verificación de entrega.
