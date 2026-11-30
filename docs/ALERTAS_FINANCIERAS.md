# Avisos financieros fuera del panel

El plan exige avisar a un correo de confianza cuando se publica o restaura un destino de donación. El aviso del historial solo lo ve quien abre el panel. El correo de contacto público tampoco sirve como destinatario de seguridad.

## Opciones para el refugio

| Opción | Requisitos y límites |
| --- | --- |
| Usar el correo institucional existente | Un operador designa un buzón independiente y autoriza el envío por SMTP con TLS. Un proceso programado lee únicamente identificadores de eventos. Se debe confirmar que el proveedor permite SMTP, sus cuotas y la recepción. |
| Usar un proveedor transaccional | Requiere autorizar proveedor, remitente y tratamiento de direcciones. Deben comprobarse límites y coste antes de crear una cuenta. |
| Revisión manual del historial | Sirve como comprobación adicional. Carece de notificación independiente. |

La decisión de contratar un servicio o habilitar un remitente real corresponde al refugio. Para el ensayo local se permite usar datos ficticios y un receptor de pruebas. El buzón de confianza y las credenciales pertenecen al operador por un canal separado del panel. Una aceptación por el servidor SMTP acredita la entrega al servidor. La puesta en servicio requiere que el responsable confirme también que recibió el aviso en su buzón.

## Preparación por el operador

1. Identifica al custodio del buzón, su suplente y el remitente institucional. Comprueba que el buzón funciona por un canal distinto de los datos editables del sitio.
2. En PostgreSQL crea mediante el gestor de credenciales un login técnico dedicado, sin privilegios administrativos. Concédele únicamente pertenencia a `ecovida_alert_sender`. Nunca reutilices `postgres`, `service_role` ni una cuenta del refugio para el envío.
3. Configura el entorno protegido de GitHub Actions `financial-alerts`. El workflow enumera los secretos de conexión de PostgreSQL y SMTP, el certificado raíz del servidor PostgreSQL, el remitente y el destinatario. Restringe el entorno a la rama por defecto, protege la rama y limita quién puede editar workflows y secretos. Activa la variable de repositorio `ECOVIDA_ALERTS_ENABLED=true`. Ningún valor utiliza el prefijo público `VITE_`.
4. Ejecuta el workflow manual con `probe`. Espera confirmación del custodio de que recibió el mensaje. Verifica también que una ejecución ordinaria consulta la cola con el login dedicado. Solo entonces el operador habilita los cambios financieros mediante `update private.financial_alert_control set enabled=true where singleton`. Hasta ese paso, un cambio financiero se revierte dentro de la transacción.
5. El workflow consulta los pendientes aproximadamente cada quince minutos. Un retraso del planificador, una suspensión de Actions o una caída del correo pueden demorar la entrega. Las ejecuciones con error dejan pendientes los eventos. Revisa los fallos de Actions y la antigüedad del evento pendiente más antiguo. Si el canal falla, el operador bloquea cambios nuevos con el mismo UPDATE poniendo `enabled=false` y comprueba que los pendientes llegan después de reparar el canal.
6. Un duplicado puede aparecer si el relay acepta el mensaje y falla su confirmación en PostgreSQL. Contrasta el identificador con el historial. Si el responsable desconoce el cambio, suspende la publicación financiera, verifica el destinatario bancario fuera del sitio y contacta al operador para revocar el acceso y revisar el historial. Rehabilita el canal solo después de resolver el incidente.

La configuración local aporta la cola y el emisor. El coste, la disponibilidad del programador y la recepción del correo institucional están pendientes de comprobación por sus responsables.
