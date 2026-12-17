# Puesta en marcha

Para evaluar la interfaz sin infraestructura, abre la [demo](DEMO.md). Para el ERP local, consulta [Oracle y Docker Compose](ORACLE_LOCAL.md) antes de iniciar los servicios. El volumen externo requiere una copia preparada del esquema. Las credenciales de ejemplo están deshabilitadas.

## Entorno de desarrollo

Usa Java 21 y Node.js 24. La [guía de validación](VALIDACION.md) documenta las versiones y las pruebas. Para consultar la base, sigue la [guía de DBeaver](DBEAVER_ORACLE_GUIDE.md).

Mantén los secretos fuera de Git. No ejecutes los scripts de inicialización sobre un esquema con datos.
