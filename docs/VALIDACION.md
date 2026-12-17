# Validación local de EnterpriseStock

## Entorno local

El backend usa Java 21, Spring Boot 4.2.0, Flyway 12.11.0 y ojdbc11 23.26.4.0.0. Se comprobó la transición desde Spring Boot 3.2.5 pasando por 3.5.16. Angular se compiló en las versiones 19, 20, 21 y 22 desde la base 18. La versión final usa Angular 22.3.3, Material 22.3.4, TypeScript 6.0.3 y Node 24. No se requieren cambios de versión globales para compilar mediante Docker.

## Repetir las pruebas

Con JDK 21 en la ruta y Node 24, ejecuta desde la raíz en PowerShell.

```powershell
Push-Location backend
./mvnw.cmd clean verify
Pop-Location
Push-Location frontend
npm ci
npm test
npm run build
npm audit
Pop-Location
```

| Suite | Resultado | Líneas | Ramas |
|---|---:|---:|---:|
| JUnit y JaCoCo | 31 de 31 | 469/995 (47,14 %) | 48/160 (30 %) |
| Vitest y V8 | 24 de 24 | 169/478 (35,35 %) | 42/179 (23,46 %) |

Los informes se generan en `backend/target/site/jacoco` y `frontend/coverage`. La suite HTTP usa MockMvc con el perfil test y H2. Incluye acceso anónimo, autenticación fallida y ocho consultas autenticadas. Las pruebas de Angular cubren sesión, interceptor y contratos del cliente HTTP. Los porcentajes excluyen el recorrido manual y las verificaciones externas del navegador.

## Integración y seguridad

En Docker se verificó que Flyway reconoce la versión 6 del esquema recuperado. Oracle no informó objetos inválidos. Se comparó una huella de las filas de las 18 tablas antes y después. Playwright comprobó las tres sesiones y nueve vistas con el perfil administrador. No se introdujeron movimientos contables de prueba en el volumen de trabajo.

npm audit no informó vulnerabilidades en el archivo de bloqueo final. Trivy no reportó hallazgos altos ni críticos en las imágenes locales de Angular/Nginx ni Spring Boot con la base de firmas del 16 de diciembre de 2026. Estos resultados no cubren vulnerabilidades desconocidas ni equivalen a una revisión manual completa. Conviene ampliar primero las pruebas de recepciones concurrentes y de formularios Angular.

## Oracle Linux

La imagen oficial se mantiene fijada por digest. El Dockerfile de oracle-build actualiza los paquetes afectados desde BaseOS y AppStream con verificación GPG. La inspección completa de la imagen superó el tiempo límite. Trivy analizó el inventario RPM del sistema y sus metadatos de distribución antes y después del parche.

| Oracle Linux 9.8 | Paquetes identificados | Críticas | Altas |
|---|---:|---:|---:|
| Imagen base | 284 | 17 | 404 |
| Imagen con 35 paquetes actualizados | 284 | 0 | 0 |

Los recuentos corresponden a pares de paquete y alerta. El alcance de esta comprobación no incluye el motor propietario de Oracle ni sustituye sus actualizaciones de seguridad. El arranque necesita una red con dirección IP privada. El contenedor de trabajo usa la red de Compose y un volumen externo que no se incluye en la imagen.

## Fase 7 · Concurrencia y rendimiento

En una copia desechable de Oracle se lanzaron seis peticiones simultáneas contra cada transición de una compra y una transferencia. En dos rondas, cada aprobación, recepción final y transferencia registró un HTTP 200 y cinco rechazos HTTP 400. El saldo físico de origen aumentó en una unidad neta y el destino en dos por ronda. Se comprobó la recepción parcial antes de la final.

El script scripts/verify-isolated.cjs modifica datos. Solo se debe ejecutar con una API de prueba en 127.0.0.1:18087 conectada a una copia desechable con los datos iniciales y una clave de administrador temporal suministrada por entrada estándar. No apunta al ERP habitual. Tras el calentamiento, alterna productos, saldos, resumen, compras, transferencias y Kardex.

| Clientes | Consultas | Errores | p50 | p95 | p99 | Consultas/s |
|---|---:|---:|---:|---:|---:|---:|
| 1 | 60 | 0 | 14 ms | 29 ms | 32 ms | 60 |
| 6 durante 60 s | 17 013 | 0 | 17 ms | 49 ms | 79 ms | 283,4 |

La medición incluye la respuesta y la lectura de JSON. El volumen de datos es pequeño. Quedan por medir cargas largas, conjuntos grandes y transferencias en direcciones opuestas.

## Regresión visual del ERP local

La prueba Vitest de `frontend/tests/responsive.spec.ts` verifica la ayuda de selección cuando cambia el ancho. Para comprobar el diseño real en navegador, usar datos de prueba con nombres largos y una orden aprobada pendiente de recibir.

1. Revisar el acceso y las nueve vistas del menú en 320, 390, 600, 721, 768, 900, 1024, 1101, 1366, 1920 y 2560 píxeles CSS. Comprobar tanto la página como el ancho interno de tarjetas, formularios, filas y diálogos. Las tablas anchas deben desplazarse únicamente dentro de su región enfocable.
2. Abrir Movimientos, seleccionar almacén y producto y comprobar que los controles quedan dentro de su tarjeta. Si se acorta una selección, el valor completo debe aparecer debajo.
3. Abrir los formularios de productos, proveedores, almacenes, compras y transferencias. Añadir una segunda línea en compras y transferencias. Revisar precio, cantidad y botones de eliminación. Abrir también la recepción. Cerrar sin confirmar ninguna operación.
4. Comprobar con teclado que Escape cierra el menú o diálogo y devuelve el foco. En pantallas bajas, verificar que se alcanza el pie del diálogo desplazándose verticalmente.
5. Revisar contraste y etiquetas con axe en 390, 768 y 1366 píxeles en ambos temas. Complementar con lectura de pantalla y pruebas táctiles en dispositivos físicos.
