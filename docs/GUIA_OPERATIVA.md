# Guía operativa de Ecovida Animal

## Consultar el catálogo

Abre el catálogo, elige especie, edad, tamaño o sexo y busca por nombre. Abre una ficha para ver su galería y su estado. Puedes compartir la dirección que contiene `?animal=`. Si el refugio publicó su WhatsApp, usa el botón de contacto de la ficha. La sección **Dona** muestra las opciones publicadas por el refugio.

![Portada con datos ficticios](images/catalogo.png)

## Gestionar fichas

Entra en `/admin` con tu cuenta y un autenticador aprobado. Pulsa **Registrar animal** para crear la ficha o **Editar** para actualizarla. Elige las fotos y marca la portada antes de guardar. Si necesitas retirar temporalmente una ficha, cambia su estado a **Oculto**. Usa **Eliminar** cuando corresponda borrar la ficha y sus fotos. Cierra sesión al terminar.

## Revisar contacto y donaciones

Si tienes la autorización de configuración, abre **Contacto y donaciones**. Edita los valores, pulsa **Revisar cambios** y comprueba el valor anterior y el propuesto. Si pasaron más de cinco minutos desde la última verificación TOTP, ingresa un código nuevo para confirmar un cambio financiero.

Para recuperar una configuración anterior, usa **Revisar restauración** en el historial y vuelve a comprobar los valores. El mismo control protege la restauración de datos financieros.

![Confirmación de un cambio financiero con datos ficticios](images/confirmacion.png)

La captura muestra datos de prueba. Usa únicamente los medios de donación confirmados por el refugio. Consulta la [operación de MFA](MFA_OPERATIONS.md) si necesitas recuperar una cuenta o repetir el ensayo de restauración.

## Acceso de responsables

El superadministrador puede dar de alta una cuenta confirmada que el operador haya creado, aprobar su factor, revocar el factor o retirar el acceso de un administrador ordinario. En **Responsables del refugio**, pega el identificador de cuenta. Para aprobar un factor, pide y coteja también su identificador mediante el canal acordado. Pulsa **Revisar operación** y vuelve a comprobar el identificador antes de confirmar. Si el sistema pide una verificación reciente, vuelve a entrar con el autenticador y repite la operación.

Usa **WhatsApp de adopciones**, **WhatsApp de voluntariado** y **Correo de contacto** para que cada consulta llegue al destino correcto. Para incorporar un QR de donación, sube un PNG y verifica el titular y el destino con la aplicación bancaria en la pantalla de revisión. Tras un cambio de donaciones, el custodio del buzón registra que recibió el aviso, con su identificador.
