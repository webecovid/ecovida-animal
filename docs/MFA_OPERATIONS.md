# Alta y recuperación supervisadas de MFA

El panel permite configurar un TOTP a una cuenta autenticada que ya figura en `private.admins` y todavía no tiene factor aprobado. La persona inicia sesión, escanea el QR en su autenticador, valida el código y comparte con el responsable únicamente el UUID del factor mostrado por el panel. La clave TOTP y el QR se mantienen en la pantalla de configuración.

## Aprobar un factor

Confirma por un canal acordado la identidad del titular y que el UUID corresponde a su dispositivo. Desde una sesión operativa autorizada de PostgreSQL, sustituye ambos UUID por los valores comprobados. El SQL solo aprueba un factor TOTP verificado perteneciente a la cuenta indicada y con el cupo de aprobación vacío.

```sql
update private.admins as a
set approved_totp_factor_id = f.id
from auth.mfa_factors as f
where a.user_id = 'UUID_DE_LA_CUENTA'::uuid
  and f.id = 'UUID_DEL_FACTOR'::uuid
  and f.user_id = a.user_id
  and f.factor_type = 'totp'
  and f.status = 'verified'
  and a.approved_totp_factor_id is null
returning a.user_id, a.approved_totp_factor_id;
```

La persona pulsa **Comprobar aprobación** en el panel. Cero filas actualizadas indica que hay que revisar los UUID, el estado del factor o una aprobación anterior.

## Sustituir un dispositivo perdido

1. Confirma la identidad fuera de la sesión afectada y revoca la aprobación de la cuenta, asignando `NULL` a `private.admins.approved_totp_factor_id` para su UUID. El acceso administrativo se pierde incluso para JWT que todavía indiquen AAL2.
2. Desde el entorno administrativo de Auth, retira el factor perdido y gestiona la revocación de sesiones según el incidente. Usa la opción administrativa de Supabase Auth para retirar factores y conserva sus credenciales en el entorno operativo.
3. Pide que la persona vuelva a iniciar sesión, configure el nuevo factor y complete el procedimiento de aprobación. Comprueba también que una cuenta sin rol sigue sin acceso.

Aplica ambas migraciones de V1.1 y el panel como una entrega coordinada. Prepara un operador con acceso administrativo a Supabase para admitir los primeros factores y recuperar cuentas.

## Prueba reproducible

`scripts/supabase-mfa-local.mjs` solo acepta el stack Docker desechable `ecovida-v11-auth` con API local en el puerto 55421. Crea un proyecto local independiente con ese nombre, habilita el alta y la verificación TOTP, aplica las migraciones del repositorio y arranca PostgreSQL, Auth, REST y Storage. Para ejecutarla, indica el binario local de Supabase CLI y el directorio del proyecto desechable.

```sh
node scripts/supabase-mfa-local.mjs "$(command -v supabase)" /ruta/al/proyecto-local
```

La prueba crea cuentas ficticias y genera sus códigos TOTP en memoria. También restaura una ficha y su foto a partir de archivos temporales, verificando el hash SHA-256 y la relación ficha–objeto. Usa un stack desechable porque las cuentas ficticias quedan en el volumen local.


## Configuración y restauración en V1.2

El operador de PostgreSQL concede `private.admins.can_manage_site` solo a responsables autorizados. La cuenta necesita además una sesión administrativa con su factor aprobado. El cambio de esta marca se realiza por el canal operativo fuera del navegador. Las ediciones financieras requieren una verificación TOTP registrada en la sesión y en la credencial durante los cinco minutos anteriores. El historial privado muestra las veinte entradas más recientes y permite proponer una restauración. Restaurar exige la misma verificación que editar.

Para comprobar los permisos de configuración en el stack desechable, agrega `--settings` al comando de prueba anterior.
