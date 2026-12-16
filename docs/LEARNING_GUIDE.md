# Guía Educativa de Conceptos y Código Real — EnterpriseStock ERP

Esta guía didáctica está diseñada para explicar los conceptos fundamentales de ingeniería de software, arquitectura empresarial y tecnologías utilizadas en **EnterpriseStock**, conectando cada definición teórica con su implementación exacta en el código fuente del proyecto.

---

## 1. Fundamentos del Backend (Java & Spring Boot)

### 1.1. ¿Qué es Spring Boot?
**Spring Boot** es un framework de desarrollo en Java que simplifica la creación de aplicaciones listas para producción mediante el paradigma de *convención sobre configuración* y *servidores embebidos* (como Apache Tomcat). En lugar de configurar manualmente decenas de archivos XML o clases complejas de configuración web, Spring Boot auto-configura los componentes según las dependencias declaradas en el archivo `pom.xml`.

- **En este proyecto:**
  Ver archivo: [EnterpriseStockApplication.java](file:///D:/Repositorio/OWN-PROYECT/02-EnterpriseStock/backend/src/main/java/com/enterprisestock/EnterpriseStockApplication.java)
  ```java
  @SpringBootApplication
  public class EnterpriseStockApplication {
      public static void main(String[] args) {
          SpringApplication.run(EnterpriseStockApplication.class, args);
      }
  }
  ```
  La anotación `@SpringBootApplication` combina tres anotaciones clave:
  1. `@Configuration`: Marca la clase como fuente de beans para el contenedor de inversión de control (IoC).
  2. `@EnableAutoConfiguration`: Instruye a Spring Boot a adivinar y configurar automáticamente beans (como el DataSource de Oracle o la seguridad).
  3. `@ComponentScan`: Escanea automáticamente el paquete `com.enterprisestock` buscando clases anotadas con `@Component`, `@Service`, `@Repository` o `@RestController`.

---

### 1.2. ¿Qué es Spring Data JPA y qué es Hibernate?
- **JPA (Java Persistence API / Jakarta Persistence):** Es una especificación estándar de Java que define cómo mapear objetos en memoria a tablas de una base de datos relacional (ORM - Object Relational Mapping).
- **Hibernate:** Es la **implementación concreta** más popular de la especificación JPA. Es el "motor" que traduce las operaciones sobre objetos Java en sentencias SQL nativas de Oracle (`SELECT`, `INSERT`, `UPDATE`).
- **Spring Data JPA:** Es una capa de abstracción construida sobre JPA/Hibernate. Elimina la necesidad de escribir código repetitivo (Boilerplate) de acceso a datos permitiendo definir interfaces que heredan de `JpaRepository`.

- **En este proyecto:**
  Hibernate se configura en [application.yml](file:///D:/Repositorio/OWN-PROYECT/02-EnterpriseStock/backend/src/main/resources/application.yml) con el dialecto `org.hibernate.dialect.OracleDialect` para que sepa cómo manejar secuencias, bloqueos `FOR UPDATE` y tipos de datos propios de Oracle.

---

### 1.3. ¿Qué es una Entidad (@Entity)?
Una **Entidad** es una clase Java ordinaria que representa una tabla física de la base de datos relacional. Cada instancia de la entidad corresponde a una fila (tupla) de dicha tabla.

- **En este proyecto:**
  Ver archivo: [Product.java](file:///D:/Repositorio/OWN-PROYECT/02-EnterpriseStock/backend/src/main/java/com/enterprisestock/erp/model/entity/Product.java)
  ```java
  @Entity
  @Table(name = "PRODUCTS")
  public class Product {
      @Id
      @GeneratedValue(strategy = GenerationType.IDENTITY)
      @Column(name = "product_id")
      private Long id;

      @Column(name = "sku", nullable = false, unique = true, length = 50)
      private String sku;

      @Column(name = "name", nullable = false, length = 150)
      private String name;

      @ManyToOne(fetch = FetchType.LAZY)
      @JoinColumn(name = "category_id", nullable = false)
      private Category category;
  }
  ```
  - `@Table(name = "PRODUCTS")`: Vincula la clase con la tabla `PRODUCTS` de Oracle.
  - `@ManyToOne(fetch = FetchType.LAZY)`: Establece una relación de Foreign Key hacia la categoría, cargando los datos solo cuando se acceden explícitamente para optimizar el rendimiento.

---

### 1.4. ¿Qué es un Repositorio (@Repository)?
Un **Repositorio** encapsula el almacenamiento, recuperación y búsqueda de entidades. En Spring Data JPA, solo se declara una interfaz y el framework genera en tiempo de ejecución la implementación completa.

- **En este proyecto:**
  Ver archivo: [InventoryBalanceRepository.java](file:///D:/Repositorio/OWN-PROYECT/02-EnterpriseStock/backend/src/main/java/com/enterprisestock/repository/InventoryBalanceRepository.java)
  ```java
  @Repository
  public interface InventoryBalanceRepository extends JpaRepository<InventoryBalance, Long> {
      
      @Lock(LockModeType.PESSIMISTIC_WRITE)
      @Query("SELECT b FROM InventoryBalance b WHERE b.warehouse.id = :warehouseId AND b.product.id = :productId")
      Optional<InventoryBalance> findByWarehouseIdAndProductIdWithLock(
          @Param("warehouseId") Long warehouseId, 
          @Param("productId") Long productId
      );
  }
  ```
  Al usar `@Lock(LockModeType.PESSIMISTIC_WRITE)`, Spring Data JPA instruye a Hibernate a emitir:
  `SELECT ... FROM INVENTORY_BALANCES ... FOR UPDATE`, bloqueando la fila a nivel de Oracle para evitar condiciones de carrera.

---

### 1.5. ¿Qué es un Service (@Service)?
El **Service** es el corazón de la aplicación: alberga la **lógica de negocio**. No se comunica directamente con la interfaz ni maneja protocolos HTTP; su responsabilidad es coordinar reglas empresariales, validaciones, cálculos financieros y orquestar llamadas a repositorios dentro de transacciones.

- **En este proyecto:**
  Ver archivo: [InventoryMovementService.java](file:///D:/Repositorio/OWN-PROYECT/02-EnterpriseStock/backend/src/main/java/com/enterprisestock/service/InventoryMovementService.java)
  En este servicio se implementa:
  - La verificación de no permitir saldos negativos.
  - El recálculo del Costo Promedio Ponderado (CPP).
  - La persistencia del movimiento en el Kardex.

---

### 1.6. ¿Qué es un Controller (@RestController)?
El **Controller** es la puerta de entrada HTTP de la aplicación. Maneja las peticiones web (`GET`, `POST`, `PUT`, `DELETE`), extrae los parámetros o el cuerpo JSON de la solicitud, delega el trabajo al Service correspondiente y empaqueta el resultado en una respuesta HTTP adecuada con su respectivo código de estado (ej. 200 OK, 201 Created, 400 Bad Request).

- **En este proyecto:**
  Ver archivo: [InventoryMovementController.java](file:///D:/Repositorio/OWN-PROYECT/02-EnterpriseStock/backend/src/main/java/com/enterprisestock/erp/controller/InventoryMovementController.java)
  ```java
  @RestController
  @RequestMapping("/api/v1/inventory")
  public class InventoryMovementController {
      private final InventoryMovementService movementService;

      @PostMapping("/movements")
      public ResponseEntity<ApiResponse<InventoryMovementDto>> registerMovement(
          @Valid @RequestBody InventoryMovementRequest request,
          @AuthenticationPrincipal UserDetails userDetails
      ) {
          InventoryMovementDto result = movementService.processMovement(request, userDetails.getUsername());
          return ResponseEntity.status(HttpStatus.CREATED)
              .body(ApiResponse.success("Movimiento registrado", result));
      }
  }
  ```

---

### 1.7. ¿Qué es un DTO (Data Transfer Object)?
Un **DTO** es un objeto simple diseñado exclusivamente para transportar datos entre capas (por ejemplo, entre el frontend Angular y el backend Spring Boot).
- **¿Por qué no exponer directamente las Entidades JPA?**
  1. **Seguridad:** Evita exponer campos sensibles (como contraseñas o datos de auditoría interna).
  2. **Rendimiento:** Evita serializar relaciones circulares infinitas o disparar consultas perezosas (`LazyInitializationException`).
  3. **Desacoplamiento:** Permite que la estructura de la base de datos cambie sin romper las interfaces de los clientes que consumen la API.

- **En este proyecto:**
  Ver archivos: [InventoryMovementRequest.java](file:///D:/Repositorio/OWN-PROYECT/02-EnterpriseStock/backend/src/main/java/com/enterprisestock/erp/model/dto/InventoryMovementRequest.java) y [InventoryMovementDto.java](file:///D:/Repositorio/OWN-PROYECT/02-EnterpriseStock/backend/src/main/java/com/enterprisestock/erp/model/dto/InventoryMovementDto.java).

---

### 1.8. ¿Qué es Dependency Injection (Inyección de Dependencias)?
La **Inyección de Dependencias (DI)** es un patrón de diseño donde un objeto no crea sus propias dependencias con el operador `new`, sino que le son suministradas desde el exterior por un contenedor (el contenedor IoC de Spring).
- **Ventajas:** Código desacoplado, fácil de mantener y 100% testeable mediante mocks.
- **En este proyecto:** Se utiliza la inyección por constructor asistida por `@RequiredArgsConstructor` de Lombok:
  ```java
  @Service
  @RequiredArgsConstructor
  public class ProductService {
      private final ProductRepository productRepository; // Inyectado automáticamente por Spring
      private final CategoryRepository categoryRepository;
  }
  ```

---

### 1.9. ¿Qué es una Transacción y qué hace @Transactional?
Una **Transacción** es una unidad lógica de trabajo que agrupa múltiples operaciones en la base de datos bajo los principios **ACID** (Atomicidad, Consistencia, Aislamiento y Durabilidad):
- **Atomicidad (Todo o Nada):** Si falla una sola operación intermedia, todas las operaciones previas se deshacen (**Rollback**).

La anotación `@Transactional` de Spring inicia automáticamente una transacción de base de datos antes de entrar al método y:
1. Si el método termina con éxito, ejecuta un `COMMIT` en Oracle.
2. Si se lanza una excepción (como `InsufficientStockException`), ejecuta inmediatamente un `ROLLBACK`.

- **En este proyecto:**
  Ver archivo: [StockTransferService.java](file:///D:/Repositorio/OWN-PROYECT/02-EnterpriseStock/backend/src/main/java/com/enterprisestock/service/StockTransferService.java#L40-L75). Al transferir stock entre dos sedes, si el incremento en el almacén destino falla, el descuento en el almacén origen se revierte en el mismo instante.

---

## 2. Fundamentos de Base de Datos (Oracle Database & PL/SQL)

### 2.1. ¿Qué es Oracle Database Free (23c / 23ai)?
**Oracle Database** es un sistema gestor de bases de datos relacionales empresariales (RDBMS) reconocido mundialmente por su alta disponibilidad, seguridad avanzada y rendimiento en cargas de trabajo de misión crítica.
La edición **Oracle Free** permite ejecutar legalmente y sin costo el motor completo en entornos de desarrollo y contenedores Docker, soportando hasta 12 GB de datos de usuario y 2 GB de memoria RAM.

### 2.2. ¿Qué es una Pluggable Database (PDB)?
Desde Oracle 12c, Oracle utiliza una arquitectura multitenant compuesta por:
- **CDB (Container Database):** La base de datos raíz (`FREE`).
- **PDB (Pluggable Database):** Bases de datos aisladas e independientes (`FREEPDB1`) que se conectan al contenedor raíz. Todas las tablas, usuarios y esquemas del ERP EnterpriseStock residen en `FREEPDB1`.

### 2.3. ¿Qué es PL/SQL?
**PL/SQL (Procedural Language/Structured Query Language)** es la extensión procedimental de Oracle para SQL. Permite combinar la potencia de las consultas declarativas de SQL con estructuras de control de flujo clásicas: bucles (`LOOP`, `WHILE`), condicionales (`IF-THEN-ELSE`), variables locales, manejo de excepciones (`EXCEPTION WHEN OTHERS`) y cursores.

- **En este proyecto:**
  Ver archivo: [03_stored_procedures.sql](file:///D:/Repositorio/OWN-PROYECT/02-EnterpriseStock/database/oracle-init/03_stored_procedures.sql)
  El procedimiento `SP_PROCESS_INVENTORY_MOVEMENT` contiene la lógica para calcular el costo promedio ponderado y bloquear la fila con `SELECT ... FOR UPDATE` directamente en el motor de base de datos.

---

## 3. Fundamentos del Frontend (Angular 18 Moderno)

### 3.1. ¿Cómo funciona Angular 18?
Angular es una plataforma y framework para construir aplicaciones de una sola página (SPA) en el navegador del cliente utilizando TypeScript y HTML dinámico.
En Angular 18, la arquitectura estándar utiliza **Standalone Components**: ya no existen los módulos pesados `NgModule`, haciendo que cada componente declare explícitamente sus dependencias en la propiedad `imports`:

```typescript
@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, RouterModule, MatCardModule, MatIconModule],
  template: `...`
})
export class DashboardComponent { ... }
```

### 3.2. ¿Qué son Angular Signals?
Las **Signals** son el nuevo modelo reactivo de Angular introducido para proporcionar un seguimiento de dependencias granular y síncrono. Una signal es un contenedor reactivo que notifica a la interfaz exactamente qué nodo del DOM debe actualizarse cuando su valor cambia, sin necesidad de recorrer todo el árbol de componentes (reemplazando progresivamente los mecanismos clásicos de Zone.js).

- **En este proyecto:**
  Ver archivo: [theme.service.ts](file:///D:/Repositorio/OWN-PROYECT/02-EnterpriseStock/frontend/src/app/core/services/theme.service.ts)
  ```typescript
  export class ThemeService {
    isDarkMode = signal<boolean>(false);

    toggleTheme(): void {
      this.isDarkMode.update(dark => !dark);
    }
  }
  ```
  La vista de la aplicación reacciona instantáneamente alternando entre temas claro y oscuro cuando la signal muta.

### 3.3. ¿Qué es RxJS?
**RxJS (Reactive Extensions for JavaScript)** es una biblioteca para programar flujos de datos asíncronos mediante **Observables**. En Angular se utiliza principalmente con `HttpClient` para manejar solicitudes de red HTTP, cancelación de peticiones, reintentos y encadenamiento de flujos de datos.

- **En este proyecto:**
  Ver archivo: [erp.service.ts](file:///D:/Repositorio/OWN-PROYECT/02-EnterpriseStock/frontend/src/app/core/services/erp.service.ts).

---

## 4. Fundamentos de Infraestructura y Contenedores (Docker)

### 4.1. ¿Cómo funciona Docker?
Docker utiliza características nativas del kernel (namespaces y cgroups) para aislar procesos en **contenedores**. A diferencia de una máquina virtual pesada que emula un sistema operativo completo y su hardware, los contenedores comparten el kernel del host, lo que los hace extremadamente livianos, rápidos de iniciar y reproducibles en cualquier entorno.

### 4.2. ¿Cómo interactúan los tres componentes?

```mermaid
flowchart LR
    subgraph Browser ["Navegador Web (Host)"]
        AngularApp["Angular SPA (Puerto 4200)\nTypeScript en tiempo de ejecución"]
    end

    subgraph HostBackend ["Entorno Host o Contenedor"]
        SpringApp["Spring Boot (Puerto 8085)\nJVM + HikariCP Connection Pool"]
    end

    subgraph ContainerDocker ["Contenedor Docker (WSL2)"]
        OracleDB["Oracle Free 23c (Puerto 1521)\nInstancia FREE -> FREEPDB1"]
        Vol["Volumen Persistente\noracle_data"]
    end

    AngularApp -->|Petición HTTP JSON / REST| SpringApp
    SpringApp -->|Protocolo TNS / JDBC Thin Driver| OracleDB
    OracleDB --- Vol
```

1. El usuario interactúa con la interfaz Angular en el navegador.
2. Angular emite una solicitud HTTP asíncrona mediante RxJS enviando un token JWT en la cabecera `Authorization`.
3. El filtro `JwtAuthenticationFilter` en Spring Boot intercepta la petición, verifica la firma criptográfica del token y establece el contexto de seguridad.
4. El `Controller` delega la operación al `Service`, que abre una transacción `@Transactional`.
5. El `Repository` solicita una conexión al pool HikariCP y ejecuta consultas SQL nativas sobre el puerto `1521` de Oracle Database.
6. Oracle ejecuta las validaciones relacionales (`CHECK (current_quantity >= 0)`), persiste los cambios en el volumen montado en disco y responde con éxito.
