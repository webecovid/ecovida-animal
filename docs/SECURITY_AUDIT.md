# Auditoría inicial del código · 29 de noviembre de 2026

Se revisó el commit 9f4b08d. La lista de administradores reside en un esquema privado sin acceso directo para clientes. La función private.is_admin() de la migración 20261124000000_catalog.sql comprueba solo la pertenencia por auth.uid(). Por tanto, la política versionada permite que una sesión de administrador con contraseña gestione fichas y fotos y consulte contenido oculto. Es el primer hallazgo a corregir. La revisión fue estática y no se probó contra el proyecto alojado.

El bucket es privado, limita tipos MIME y tamaño y condiciona la lectura pública a una ficha visible. Existen restricciones de nombres, vinculación de fotos y borrado de objetos. El registro público y el acceso anónimo de Auth están desactivados en el archivo local. La configuración efectiva del servicio alojado sigue sin verificar.

npm audit informó cero avisos conocidos para las dependencias del lockfile al consultar el registro público el 29 de noviembre. Quedan pendientes las pruebas de RLS, MFA, recuperación, cabeceras en un origen servido y configuración alojada. El script de integración existente puede crear, modificar y eliminar datos en la URL configurada y requiere un destino desechable.
