# Entorno local con Oracle recuperado

Este Compose usa el volumen externo enterprise-local-data. Requiere una copia de Oracle Free con FREEPDB1, el esquema ENTERPRISE_STOCK existente y su contraseña en docker/.env. No crea una base desde cero. No adjuntes el volumen original para probar cambios.

Desde la raíz del repositorio, con Docker Desktop iniciado, ejecuta en PowerShell

```powershell
docker compose -p enterprisephase3 -f docker/docker-compose.yml config --quiet
docker compose -p enterprisephase3 -f docker/docker-compose.yml up -d --build
docker compose -p enterprisephase3 -f docker/docker-compose.yml ps
Invoke-RestMethod http://127.0.0.1:4200/api/v1/actuator/health
```

Espera a que la API indique UP antes de usar [Angular](http://127.0.0.1:4200). Nginx reenvía /api/ al backend. Las conexiones directas de la API y Oracle se limitan a 127.0.0.1 en los puertos 8085 y 1521.

Para detener los servicios conservando los datos, ejecuta

```powershell
docker compose -p enterprisephase3 -f docker/docker-compose.yml stop
```

## Precauciones

- Conserva docker/.env y los respaldos fuera de Git. Las variables de inicialización no cambian las claves de una instancia existente.
- El volumen de trabajo tiene una línea base explícita en V3. Flyway aplica V4 para sincronizar las identidades, V5 para revertir operaciones parciales y V6 para recompilar y validar los objetos. El arranque normal mantiene baseline-on-migrate desactivado. No lo actives automáticamente en otras bases recuperadas. Verifica primero su esquema, versión y copia de seguridad.
- Los scripts de oracle-init no se montan. El script 01 solo sirve para crear una cuenta nueva de forma manual. No ejecutes los datos de ejemplo sobre un esquema recuperado.
- Los cambios que hagas desde la interfaz persistirán en la copia de trabajo.

## Accesos locales de prueba

Abre [Iniciar sesión](http://127.0.0.1:4200/login). Los botones Admin, Manager y Operador seleccionan respectivamente admin, manager y operator. Escribe la contraseña de la cuenta elegida. Cambiar de perfil vacía el campo. El botón de acceso envía el formulario una sola vez. La sesión se conserva en la pestaña y el servidor valida los permisos.

Los usuarios de la instancia recuperada tienen claves propias. Los datos de ejemplo del repositorio no las contienen. No compartas los archivos de credenciales ni los informes de auditoría.
