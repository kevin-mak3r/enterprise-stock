# EnterpriseStock en Postman

Importa EnterpriseStock.postman_collection.json. Define password en un entorno local privado y selecciona ese entorno. Usa el usuario admin o cambia username. Deja baseUrl en http://127.0.0.1:4200/api/v1 para el proxy local. La otra URL permitida usa el puerto 18087 de pruebas.

Ejecuta la colección completa y en orden. La primera petición comprueba la denegación sin sesión. La segunda inicia sesión y conserva el token solo durante la ejecución. Las once consultas siguientes leen los módulos del ERP. Comprueba que se ejecuten 13 peticiones y 37 aserciones. No exportes el entorno con contraseñas. Las operaciones que crean datos están separadas en scripts/verify-isolated.cjs.
