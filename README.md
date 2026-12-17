# EnterpriseStock · Gestión de inventario

[Probar la demo](https://enterprisestock-kevin.pages.dev/) · [Guía de la demo](docs/DEMO.md) · [Arquitectura](docs/ARCHITECTURE.md) · [API](docs/API.md)

¿Cómo abastecer un almacén sin dejar otro por debajo de su reserva? En la demo, transfiere 12 lectores de Lima a Arequipa. Verifica que los tres almacenes conserven 60 unidades en total y que el Kardex refleje el traslado. El simulador funciona en el navegador con datos ficticios. Recarga la página para empezar de nuevo.

## Recorrido visual

| Antes del traslado · escritorio | Después de enviar 12 unidades · móvil |
| --- | --- |
| ![Lima dispone de 40 lectores y Arequipa necesita 12](docs/images/stock.png) | <img src="docs/images/mobile.png" alt="Lima conserva 28 lectores y Arequipa alcanza 20" width="195"> |

[Diagrama de arquitectura y secuencia](docs/ARCHITECTURE.md) · [Licencia MIT](LICENSE)

La licencia MIT cubre el código propio. Las dependencias, Oracle Database y el controlador JDBC conservan sus respectivas licencias. La demo estática funciona sin estos componentes.

## ERP local

| Capa | Tecnología | Responsabilidad |
| --- | --- | --- |
| Interfaz | Angular 22 y Material | Indicadores, alertas, formularios y consultas por almacén |
| API | Java 21 y Spring Boot 4 | Autenticación, autorización y operaciones de inventario |
| Datos | Oracle, PL/SQL y Flyway | Saldos, movimientos, trazabilidad y migraciones |
| Verificación | Vitest, Maven y GitHub Actions | Pruebas y compilación |

El dashboard agrupa por fecha los diez movimientos más recientes. Para consultar un periodo completo, usa el Kardex. Los operadores registran movimientos y reciben compras aprobadas. Gerentes y administradores también gestionan catálogos, órdenes y transferencias. La API aplica las reglas de autorización.

## Ejecución

Para probar únicamente la demo, sirve la carpeta `frontend/src/assets/demo` con un servidor HTTP estático. No requiere credenciales ni variables de entorno.

Para el ERP completo, sigue la [guía de Oracle local](docs/ORACLE_LOCAL.md). El entorno de Docker Compose requiere un volumen externo preparado con el esquema ENTERPRISE_STOCK y los secretos locales de Docker. No ejecutes los scripts iniciales sobre datos existentes.

## Pruebas

Con Node.js 24, desde la raíz del repositorio ejecuta

```sh
cd frontend
npm ci
npm test
npm run build
```

Consulta las [pruebas de backend, cobertura y concurrencia](docs/VALIDACION.md) y el [modelo de datos](docs/DATABASE.md). GitHub Actions comprueba cada cambio en la rama principal. El despliegue del simulador es independiente de la CI.

## Alcance público

Cloudflare Pages recibe únicamente HTML, CSS, JavaScript del simulador y reglas de cabeceras. La aplicación Angular autenticada, la API, los datos de Oracle y los respaldos permanecen fuera del sitio público.
