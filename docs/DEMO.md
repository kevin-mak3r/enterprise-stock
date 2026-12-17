# EnterpriseStock · Demo de reposición

Desde el login local, elige **Explorar demo sin contraseña** o abre [el simulador](http://localhost:4200/assets/demo/index.html).

## Recorrido de un minuto

1. Detecta el déficit de Arequipa. Hay 8 lectores y el mínimo es 20.
2. Envía 12 desde Lima. Comprueba el saldo de 28 en origen, 20 en destino y 60 en total.
3. Intenta enviar 9 más. Solo quedan 8 transferibles sin romper la reserva de Lima.
4. Revisa el Kardex y reinicia. Los movimientos viven únicamente en memoria.

El simulador ilustra una regla de negocio con datos ficticios. No representa una transacción de Oracle. Para una futura publicación estática basta con los tres archivos de `frontend/src/assets/demo/` en la raíz del sitio. Excluir el resto del ERP, los respaldos y la configuración local.

## Opciones de alojamiento

- [Cloudflare Pages](https://developers.cloudflare.com/pages/platform/limits/) es la opción preferida para la demo por su tamaño y ausencia de procesos de servidor.
- [Render Free](https://render.com/docs/free) permitiría evaluar la API por separado. La suspensión tras 15 minutos inactiva puede retrasar la primera visita. Verificar memoria de Java y cuota compartida antes de crear servicios.
- [Oracle Cloud Free Tier](https://www.oracle.com/cloud/free/) permite estudiar recursos Always Free para Oracle. Antes de migrar habría que validar disponibilidad regional, conectividad, privilegios, PL/SQL y Flyway en un esquema aislado.

## Validación local

Se compararon los controles de creación en cinco módulos con las reglas de Spring Security. Administrador y gerente gestionan catálogos, compras y traslados. El operador conserva movimientos y recepción de órdenes aprobadas. Las pruebas de navegador se limitaron a lectura y apertura de formularios. El gráfico diario usa la muestra de los diez movimientos recientes.

La reparación de texto usó el esquema exportado con Data Pump como respaldo y los valores de V3 como referencia. Se preservó la auditoría histórica. Para futuras cargas con SQL*Plus usar archivos UTF-8, NLS_LANG con AL32UTF8 y SET DEFINE OFF para conservar los ampersands literales. Probar antes en una copia y revisar con ASCIISTR. No volver a ejecutar la semilla en la base activa.
