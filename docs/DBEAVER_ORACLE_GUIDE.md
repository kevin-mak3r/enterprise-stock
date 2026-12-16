# Guía Integral de Inspección y Operación de Oracle Database con DBeaver

**Proyecto:** EnterpriseStock ERP  
**Herramienta:** DBeaver Community Edition (v25.0+)  
**Motor de Base de Datos:** Oracle Database Free (23c / 23ai) Container  
**Idioma:** Español  

---

## 1. Introducción y Propósito

Esta guía proporciona las instrucciones detalladas paso a paso para conectar, explorar, consultar y depurar la base de datos de **EnterpriseStock ERP** utilizando **DBeaver**. DBeaver es un cliente SQL y gestor de bases de datos universal potente y ligero, ideal para trabajar con Oracle sin necesidad de instalar entornos pesados como SQL Developer.

---

## 2. Parámetros de Conexión de EnterpriseStock

Para conectarse a la instancia de desarrollo local, utilice los siguientes parámetros:

| Parámetro | Valor para Desarrollo Local | Descripción |
| :--- | :--- | :--- |
| **Driver de Conexión** | `Oracle` | Driver oficial JDBC Thin incluido y descargable por DBeaver |
| **Connect by** | `Service Name` | **Crucial:** Oracle Free es multitenant y usa Servicios |
| **Host** | `localhost` o `127.0.0.1` | Dirección IP de la máquina anfitriona donde corre Docker |
| **Port (Puerto)** | `1521` | Puerto estándar del Listener de Oracle |
| **Service Name** | `FREEPDB1` | Nombre del servicio de la Pluggable Database (PDB) del ERP |
| **Database / Schema** | `ENTERPRISE_STOCK` | Esquema y usuario de la aplicación |
| **Username** | `ENTERPRISE_STOCK` | Usuario propietario de las tablas del ERP |
| **Password** | *[La definida en su archivo .env]* | Ej: `REDACTED_LOCAL_ONLY` |

> [!IMPORTANT]
> **¿Qué es un Service Name en Oracle?**  
> A diferencia de motores como MySQL o PostgreSQL donde se especifica simplemente el nombre de la base de datos, en Oracle moderno (arquitectura Multitenant CDB/PDB) existe una base de datos contenedora (`CDB$ROOT`) y una o más bases de datos conectables (*Pluggable Databases* o PDBs). El **Service Name** identifica la PDB específica a la que deseamos dirigir nuestras sesiones. Para Oracle Free, el service name predeterminado es **`FREEPDB1`**. Nunca seleccione `SID` con el valor `FREEPDB1`, ya que el SID corresponde únicamente al contenedor raíz (`FREE`).

---

## 3. Paso a Paso: Crear la Conexión en DBeaver

1. **Abrir DBeaver:**
   Inicie DBeaver desde el acceso directo de Windows o menú Inicio.
2. **Crear Nueva Conexión:**
   - En la barra de herramientas superior, haga clic en el icono del enchufe con signo más (**Nueva conexión**), o presione `Ctrl + N` y seleccione **Base de datos > Conexión**.
   - En la lista de motores, elija la categoría **SQL** y seleccione **Oracle**. Haga clic en **Siguiente**.
3. **Configuración de los Parámetros Principales:**
   - En la pestaña **Principal (Main)**:
     - **Connect by:** Seleccione el botón radial **Service Name**.
     - **Host:** Escriba `localhost`.
     - **Port:** Escriba `1521`.
     - **Service Name:** Escriba `FREEPDB1`.
     - **Username:** Escriba `ENTERPRISE_STOCK`.
     - **Password:** Ingrese la contraseña de desarrollo configurada.
4. **Descarga del Driver JDBC (Primera vez):**
   - Haga clic en el botón **Probar conexión (Test Connection)** en la esquina inferior izquierda.
   - Si es la primera vez que conecta a Oracle, DBeaver mostrará una ventana ofreciendo descargar automáticamente el driver oficial `ojdbc8` u `ojdbc11`.
   - Haga clic en **Descargar (Download)**. DBeaver gestionará la descarga en segundos.
5. **Verificación Exitosa:**
   - Una vez descargado el driver, verá una ventana emergente que indica:
     `Conectado (Connected) — Oracle Database 23c/23ai Free Release - 64bit Production`.
   - Haga clic en **Aceptar** y luego en **Finalizar**.

---

## 4. Inspección de Estructuras y Objetos en DBeaver

En el panel lateral izquierdo (**Navegador de Base de Datos / Database Navigator**), expanda el nodo de su conexión `ENTERPRISE_STOCK@localhost:1521/FREEPDB1`:

```
▼ ENTERPRISE_STOCK@localhost:1521/FREEPDB1
   ▼ Schemas
      ▼ ENTERPRISE_STOCK
         ► Tables (18 tablas)
         ► Views (VW_KARDEX_REPORT, VW_STOCK_ALERTS)
         ► Indexes
         ► Procedures (SP_PROCESS_INVENTORY_MOVEMENT, SP_PROCESS_STOCK_TRANSFER)
         ► Triggers (TRG_AUDIT_PRODUCTS)
         ► Sequences
```

### A. Inspeccionar Tablas y Datos
1. Despliegue la carpeta **Tables**.
2. Haga doble clic sobre una tabla (ej. `PRODUCTS` o `INVENTORY_BALANCES`).
3. En el visor central se abrirá el editor de la tabla:
   - Pestaña **Propiedades (Properties):** Permite ver nombres de columnas, tipos de datos Oracle (`VARCHAR2`, `NUMBER`, `TIMESTAMP`), valores por defecto y nulabilidad.
   - Pestaña **Datos (Data):** Muestra el contenido en tiempo real en forma de cuadrícula interactiva.
   - Pestaña **DDL:** Muestra la sentencia SQL `CREATE TABLE` exacta con la que Oracle generó la tabla.

### B. Consultar Constraints (Restricciones) e Índices
- Dentro de la vista de tabla, seleccione la sub-pestaña **Constraints**:
  - Verifique las **Primary Keys** (`PK_...`).
  - Verifique las **Foreign Keys** (`FK_...`) que enlazan con otras tablas.
  - Verifique las **Check Constraints** (ej. `CHK_IB_CURRENT_QTY` que asegura que `current_quantity >= 0`, impidiendo saldos negativos a nivel de motor).
- En la sub-pestaña **Indexes**, observe los índices B-Tree creados para optimizar búsquedas por SKU, almacén, fecha y correlativo.

---

## 5. Ejecución de Consultas SQL y PL/SQL en DBeaver

Para abrir un nuevo editor SQL, presione `F3` o `Ctrl + ]`, o haga clic en **SQL Editor > Nuevo editor SQL**.

### A. Ejecutar Consultas SQL Estándar
Escriba la consulta y colóquese sobre ella:
- Presione `Ctrl + Enter` para ejecutar únicamente la instrucción donde se encuentra el cursor.
- Presione `Alt + X` para ejecutar el script completo.

**Ejemplo de consulta en DBeaver:**
```sql
SELECT 
    p.sku, 
    p.name, 
    w.name AS almacen, 
    ib.current_quantity, 
    ib.average_unit_cost,
    (ib.current_quantity * ib.average_unit_cost) AS valor_total
FROM INVENTORY_BALANCES ib
JOIN PRODUCTS p ON ib.product_id = p.product_id
JOIN WAREHOUSES w ON ib.warehouse_id = w.warehouse_id
ORDER BY valor_total DESC;
```

---

## 6. Ejecución de Bloques Anónimos PL/SQL y Manejo de Salidas

A diferencia de las consultas SQL tradicionales que terminan en punto y coma (`;`), en Oracle los bloques procedimentales **PL/SQL** (`DECLARE ... BEGIN ... END;`) requieren terminar con una barra diagonal (**`/`**) en una línea propia para indicar al motor que finalice la compilación del bloque.

### Habilitar la Salida de Servidor (`DBMS_OUTPUT`) en DBeaver
1. En el editor SQL de DBeaver, en la barra lateral de herramientas vertical (a la derecha de la ventana SQL), busque el icono de la consola o presione el botón **Server Output**.
2. O bien, ejecute la siguiente directiva al inicio de su script:
```sql
SET SERVEROUTPUT ON;
```

### Ejecutar un Bloque PL/SQL de Prueba en DBeaver:
Seleccione todo el bloque desde `DECLARE` hasta `/` y presione `Ctrl + Enter`:

```sql
DECLARE
    v_mov_id   NUMBER;
    v_status   VARCHAR2(50);
    v_msg      VARCHAR2(500);
BEGIN
    SP_PROCESS_INVENTORY_MOVEMENT(
        p_product_id    => 1,
        p_warehouse_id  => 1,
        p_movement_type => 'IN_PURCHASE',
        p_quantity      => 2,
        p_unit_cost     => 3200.00,
        p_ref_type      => 'DBEAVER_TEST',
        p_ref_id        => 'TST-001',
        p_user_id       => 1,
        p_notes         => 'Prueba ejecutada desde DBeaver',
        o_movement_id   => v_mov_id,
        o_status        => v_status,
        o_message       => v_msg
    );
    
    DBMS_OUTPUT.PUT_LINE('Resultado: ' || v_status);
    DBMS_OUTPUT.PUT_LINE('Mensaje:   ' || v_msg);
    DBMS_OUTPUT.PUT_LINE('ID Movimiento: ' || v_mov_id);
END;
/
```
3. Observe la pestaña inferior **Salida de la consola (Console Output)** en DBeaver para ver las líneas impresas por `DBMS_OUTPUT.PUT_LINE`.

---

## 7. Inspección y Depuración de Procedimientos Almacenados

1. En el navegador izquierdo de DBeaver, expanda **Procedures**.
2. Haga doble clic sobre `SP_PROCESS_INVENTORY_MOVEMENT`.
3. Podrá inspeccionar:
   - Parámetros de entrada (`IN`) y salida (`OUT`).
   - El código fuente PL/SQL completo.
   - El estado de compilación (`VALID` o `INVALID`).
4. Si realiza cambios en el código desde DBeaver, presione `Ctrl + S` para recompilar el procedimiento en el motor de Oracle.
