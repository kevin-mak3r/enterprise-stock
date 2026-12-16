# Guía de Puesta en Marcha (Setup) — EnterpriseStock ERP

Esta guía describe el procedimiento paso a paso para desplegar y ejecutar el ERP **EnterpriseStock** en un entorno de desarrollo **Windows 11**.

---

## 1. Requisitos Previos

Verifique que su sistema cuente con las siguientes herramientas instaladas (o consulte el reporte completo en [ENVIRONMENT_REPORT.md](file:///D:/Repositorio/OWN-PROYECT/02-EnterpriseStock/docs/ENVIRONMENT_REPORT.md)):

| Herramienta | Versión Mínima | Versión Detectada en el Sistema |
|---|---|---|
| Sistema Operativo | Windows 11 (x64) | Windows 11 Pro 64-bit |
| Java JDK | JDK 17 o superior | JDK 19.0.2 (`C:\Program Files\Java\jdk-19`) |
| Maven | 3.8+ (o Maven Wrapper) | Maven 3.10.0 + `./mvnw.cmd` incluido |
| Node.js | v18 o superior | v22.16.0 |
| npm | v9 o superior | 10.9.2 |
| Angular CLI | 18 | 18.2.14 |
| Docker Desktop | Con soporte WSL2 | Instalado |
| DBeaver | 24+ | DBeaver Community 25.0.1 |

---

## 2. Paso 1: Levantar Oracle Database Free en Docker

El proyecto incluye la orquestación completa de Docker Compose para la imagen oficial de **Oracle Database Free (23c / 23ai)**.

1. Abra una terminal de **PowerShell** y navegue a la carpeta `docker`:
   ```powershell
   cd D:\Repositorio\OWN-PROYECT\02-EnterpriseStock\docker
   ```

2. Asegúrese de que **Docker Desktop** esté iniciado en Windows (icono activo en la bandeja del sistema).

3. Inicie el contenedor de Oracle Database:
   ```powershell
   docker compose up -d oracle-db
   ```

4. Verifique el estado de salud del contenedor:
   ```powershell
   docker ps
   ```
   > [!NOTE]
   > El contenedor de Oracle tarda aproximadamente 60 a 90 segundos en su primera inicialización para crear la Pluggable Database `FREEPDB1`. Durante este tiempo, los scripts en `database/oracle-init/` se ejecutan automáticamente para crear el usuario `ENTERPRISE_STOCK`, las 18 tablas, las vistas y los procedimientos almacenados.

---

## 3. Paso 2: Conectar DBeaver a Oracle Database

Para inspeccionar las tablas, datos y ejecutar consultas de práctica:

1. Abra **DBeaver Community**.
2. Vaya a **Base de datos > Nueva conexión > Oracle**.
3. Configure los parámetros:
   - **Host:** `localhost`
   - **Puerto:** `1521`
   - **Base de datos:** Seleccione **Service Name** y escriba: `FREEPDB1`
   - **Usuario:** `ENTERPRISE_STOCK`
   - **Contraseña:** `REDACTED_LOCAL_ONLY` (o la que haya definido en su archivo `docker/.env`)
4. Haga clic en **Probar conexión (Test Connection)**.
5. Para más detalles paso a paso, consulte la guía completa en [DBEAVER_ORACLE_GUIDE.md](file:///D:/Repositorio/OWN-PROYECT/02-EnterpriseStock/docs/DBEAVER_ORACLE_GUIDE.md).

---

## 4. Paso 3: Ejecutar el Backend (Spring Boot 3.2.5)

El backend de EnterpriseStock está configurado en el puerto **`8085`** para evitar colisiones con el proceso del sistema de Windows (`svchost.exe` en el puerto 8080).

1. Abra una terminal de PowerShell y sitúese en la carpeta `backend`:
   ```powershell
   cd D:\Repositorio\OWN-PROYECT\02-EnterpriseStock\backend
   ```

2. Ejecute las pruebas unitarias y de integración para validar la lógica:
   ```powershell
   .\mvnw.cmd test
   ```
   *(Deberá ver: `BUILD SUCCESS — Tests run: 6, Failures: 0, Errors: 0`)*

3. Inicie el servidor de desarrollo:
   ```powershell
   .\mvnw.cmd spring-boot:run
   ```

4. Una vez iniciado, verifique el acceso a la documentación interactiva:
   - **Swagger UI:** [http://localhost:8085/api/v1/swagger-ui.html](http://localhost:8085/api/v1/swagger-ui.html)
   - **Healthcheck / API Docs:** [http://localhost:8085/api/v1/v3/api-docs](http://localhost:8085/api/v1/v3/api-docs)

---

## 5. Paso 4: Ejecutar el Frontend (Angular 18)

1. Abra otra terminal de PowerShell y sitúese en la carpeta `frontend`:
   ```powershell
   cd D:\Repositorio\OWN-PROYECT\02-EnterpriseStock\frontend
   ```

2. Verifique la compilación de producción:
   ```powershell
   npm run build
   ```

3. Inicie el servidor de desarrollo de Angular:
   ```powershell
   npm start
   ```
   *(La aplicación se servirá en [http://localhost:4200](http://localhost:4200))*.

---

## 6. Credenciales de Acceso al ERP

El sistema viene preconfigurado con usuarios para cada nivel de responsabilidad:

| Rol | Usuario | Contraseña | Perfil y Capacidades |
|---|---|---|---|
| **Administrador** | `admin` | `REDACTED_LOCAL_ONLY` | Acceso total al ERP, gestión de usuarios, catálogos y auditoría |
| **Jefe de Almacén** | `manager` | `REDACTED_LOCAL_ONLY` | Autorización de transferencias, aprobación de compras y ajustes |
| **Operador** | `operator` | `REDACTED_LOCAL_ONLY` | Registro diario de entradas, salidas y recepciones de mercancía |

> [!TIP]
> En la pantalla de inicio de sesión (`/login`), puede hacer clic en cualquiera de los botones de **"Acceso Rápido Demo"** para autocompletar las credenciales correspondientes.

---

## 7. Despliegue Automatizado Completo con Docker Compose

Si desea levantar toda la plataforma (Oracle + Backend compilado en JAR + Frontend servido con Nginx) con un único comando:

```powershell
cd D:\Repositorio\OWN-PROYECT\02-EnterpriseStock\docker
docker compose up --build -d
```

Puntos de acceso en modo contenedor:
- **Frontend ERP:** [http://localhost:4200](http://localhost:4200) (o puerto 80)
- **Backend API:** [http://localhost:8085/api/v1](http://localhost:8085/api/v1)
- **Oracle DB:** `localhost:1521/FREEPDB1`

---

## 8. Diagnóstico de Problemas Comunes (Troubleshooting)

1. **Error: `Port 8080 is already in use`:**
   - *Solución:* El ERP ya está preconfigurado en el puerto `8085` para prevenir este problema en Windows. Si necesita cambiarlo, modifique `SERVER_PORT` en `backend/src/main/resources/application.yml`.

2. **Docker Named Pipe Error (`//./pipe/dockerDesktopLinuxEngine`):**
   - *Solución:* Inicie la aplicación Docker Desktop desde el menú de inicio de Windows y espere hasta que el indicador esté en verde.

3. **Error ORA-02290 en movimientos de inventario:**
   - *Causa:* Se intentó registrar una salida superior a las existencias físicas.
   - *Comportamiento esperado:* La base de datos y Spring Boot bloquean activamente cualquier saldo negativo (`chk_bal_positive`).
