# Guía operativa de Ecovida Animal

## Consultar el catálogo

Abre el catálogo y filtra por especie, edad, tamaño o sexo, o busca por nombre. Al abrir una ficha verás su galería y su estado. Cada ficha tiene una dirección propia con `?animal=` que puedes compartir. El botón de WhatsApp de la ficha y las secciones **Dona** y **Voluntariado** solo aparecen si el refugio configuró esos datos.

![Portada con datos ficticios](images/catalogo.png)

## Gestionar fichas

1. Entra en `/admin` con tu correo y tu contraseña.
2. Pulsa **Registrar animal** para crear una ficha o **Editar** para modificar una existente. Elige las fotos (JPG, PNG o WebP, hasta 8 de 5 MB) y marca la portada antes de guardar.
3. Para retirar una ficha de forma temporal, cambia su estado a **Oculto**. Usa **Eliminar** solo cuando haya que borrar la ficha y sus fotos.
4. Cierra la sesión al terminar, sobre todo en equipos compartidos.

El panel solo permite gestionar fichas y fotos. Los teléfonos, las cuentas bancarias, Yape, Plin y el QR no se pueden cambiar desde el panel.

## Cambiar datos de contacto o donación

Los gestiona el custodio de Cloudflare, nunca desde el panel:

1. El refugio confirma el dato por escrito. En el caso de cuentas y QR, se coteja el titular y el destino en la aplicación bancaria.
2. En Cloudflare, ve a **Workers & Pages → proyecto → Settings → Variables and Secrets (Production)** y edita la variable correspondiente (ver la tabla del [README](../README.md#variables-del-sitio)). Si una variable queda vacía, el dato se oculta.
3. El QR oficial se añade como archivo `public/qr/NOMBRE.png` mediante un commit revisado, y `VITE_QR_DONACION=/qr/NOMBRE.png` apunta a él. El build rechaza QR externos, archivos inexistentes y formatos de número incorrectos.
4. Lanza un nuevo despliegue manual y comprueba en el sitio, como visitante, que el dato publicado es el correcto.

## Cuentas del panel

- **Alta:** el operador crea la cuenta en Supabase (**Authentication → Users → Add user**, con el correo confirmado) y añade su UUID a `private.admins`, como se indica en el [README](../README.md#configurar-supabase). La contraseña debe ser larga y única y se entrega por un canal seguro.
- **Baja:** se elimina el UUID de `private.admins` y, si la persona deja el refugio, también su usuario de Auth.
- **Contraseña olvidada o comprometida:** el operador cambia la contraseña en **Authentication → Users** y cierra sus sesiones. El registro público está desactivado: nadie puede crearse una cuenta.

## Seguridad de las cuentas de infraestructura

Activa MFA, con métodos de recuperación guardados en el gestor institucional, en estas cuentas: Supabase Dashboard, GitHub (`webecovid`), Cloudflare y el correo institucional. Quien controla estas cuentas controla el sitio y los datos de donación. Revisa cada trimestre quién tiene acceso.

## Respaldos

Antes de cada cambio importante, y con la periodicidad que acuerde el refugio, sigue [RESPALDOS.md](RESPALDOS.md).
