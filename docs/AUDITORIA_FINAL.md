# Ecovida Animal | Auditoría final

**Dictamen: no listo para desplegar en producción.** Revisión independiente de la copia local frente al plan maestro original de V1.1, V1.2 y V1.3, recuperado de la sesión de planificación. El trabajo conserva la base Git 9f4b08d. Las correcciones están en el árbol local. Producción quedó fuera de las pruebas y de las migraciones.

## Hallazgos por gravedad

| Gravedad | Hallazgo | Situación e impacto |
| --- | --- | --- |
| Crítico | Acceso no autorizado o sustitución directa de medios de pago | La revisión y el ensayo local no confirmaron un hallazgo crítico. El entorno alojado requiere su propia comprobación autorizada. |
| Alto | Canal independiente de alertas | Antes solo había marcas en el panel. Se añadió una cola transaccional y un emisor SMTP con permisos mínimos. Los cambios financieros se bloquean mientras el operador no habilite el canal. El acuse de PostgreSQL y el rechazo simulado del correo se probaron. Falta comprobar entrega al buzón, acceso al servidor, programación y coste operativo. |
| Alto | Recuperación de servicio | Se comprobó la restauración de una ficha y una foto con SHA-256, además de una configuración histórica. Falta restaurar un conjunto completo, reconciliar identidades y cola de avisos y ensayar la recuperación con el responsable y su suplente. |
| Alto | Publicación de valores financieros implícitos | Corregido. La configuración vacía podía mostrar datos de ejemplo integrados en el código actual. El frontend conserva vacíos los medios financieros sin configuración. El refugio debe confirmar titulares, números y destino del QR antes de publicar. |
| Alto | Habilitación de Auth alojado y entrega coordinada | Pendiente. Deben verificarse registro deshabilitado, TOTP habilitado, esquema expuesto, aprobación inicial y recuperación del primer superadministrador antes de migrar. El cambio corta el acceso de las cuentas sin factor aprobado. |
| Medio | Administración y auditoría de responsables | Se añadió alta de cuentas confirmadas, aprobación supervisada, revocación y retirada de administradores ordinarios. PostgreSQL bloquea autoasignación y modificación de superadministradores desde el panel. La creación de cuentas Auth y la recuperación de un superadministrador siguen bajo custodia técnica. |
| Medio | Contacto y medios de pago incompletos | Se añadieron los dos destinos de WhatsApp, correo, Yape y Plin separados y QR PNG. La API valida formato, límites e imagen básica. El titular debe comprobar el destino al escanear el QR. Falta ensayo visual de los flujos nuevos con el refugio. |
| Medio | Historial auditable y restauración | La escritura financiera registra actor, fecha y valores en la misma transacción. Los clientes no tienen acceso directo a editar el historial. Restaurar exige el mismo control que guardar. La interfaz muestra las veinte últimas configuraciones y los treinta últimos eventos de acceso. El operador privilegiado sigue siendo una cuenta de confianza. |
| Medio | Evidencia y autonomía operativa | La guía, el inventario de servicios y el acta tienen pasos reproducibles y capturas sintéticas de los flujos anteriores. Faltan validación de pantallas nuevas con usuarios del refugio, suplencias y recepción firmada. El código de CI se verificó localmente. Falta una ejecución sobre la revisión que se vaya a entregar. |
| Bajo | SEO, rendimiento y accesibilidad parcial | URLs compartibles por ficha, título dinámico, robots, canonical y sitemap de portada con origen configurado. Falta validar origen real. Las vistas sociales son genéricas, no hay ficha individual en el sitemap y se repite una descarga de portada al abrir la galería. Se comprobaron teclado, foco, contraste y dos anchos en los ensayos anteriores. Quedan accesibilidad completa y medición en condiciones reales. |

## Evidencia independiente

- **V1.1.** En Supabase Docker desechable pasaron Auth TOTP real, aprobación, revocación, sustitución, cierre de sesión, RLS y Storage con identidades ficticias. El acceso exige pertenencia, AAL2 en JWT y sesión vigente y el mismo factor TOTP aprobado, verificado y activo. Un TOTP verificado por el usuario no le concede por sí solo permiso administrativo. La aprobación requiere cotejar la identidad y el identificador por el canal acordado.
- **V1.2.** Las pruebas locales ejercitaron roles, autoasignación denegada, intento de aprobar un factor ajeno, valores inválidos, cambios concurrentes, cierre financiero con el canal apagado y restauración. El servidor requiere evidencia TOTP en el JWT y en la sesión durante los cinco minutos anteriores. La prueba envejeció la evidencia de la sesión, verificó el rechazo y completó un nuevo desafío real. El acuse de alertas se ejecutó con el rol técnico. La prueba original fallaba al intentar asumir ese rol sin permiso. Se reprodujo el rechazo y se verificó de forma independiente la corrección delegada, que limita la concesión a una transacción revertida y localiza el registro de la ejecución actual.
- **V1.3.** Pasaron pruebas unitarias de Node, tres pruebas del emisor con SMTP simulado, lint, build y comprobación de espacios en el diff. El escaneo por patrones del historial Git local y del árbol revisado no detectó secretos privados. Los archivos de entorno locales están ignorados. El frontend valida que la clave configurada sea pública. La clave de DeepSeek siguió bajo custodia del lanzador. Los ensayos anteriores en Chrome usaron respuestas ficticias y no sustituyen un ensayo integrado de navegador con el servicio alojado.

## Decisiones y pasos de aprobación

1. **Responsable del refugio.** Designa operador y suplente, confirma titulares y destinos de pago y completa el acta.
2. **Operador y custodio del correo.** Comprueban el acceso dedicado, TLS, funcionamiento del workflow, recepción del mensaje y recuperación cuando falla el canal. El diseño reutiliza GitHub Actions y SMTP institucional. La frecuencia y el coste efectivos dependen de las cuentas que el refugio decida usar.
3. **Operador.** Restaura el proyecto en un destino de ensayo y registra recuentos, hashes, verificación de acceso y tiempo de recuperación.
4. **Responsable de la publicación.** Tras los pasos anteriores, autoriza por separado el despliegue y la migración coordinada. Comprueba el dominio, Auth alojado y el acceso a Pages antes de abrir al público.

Referencias de operación: [guía](OPERACION_Y_ENTREGA.md), [MFA](MFA_OPERATIONS.md), [avisos](ALERTAS_FINANCIERAS.md), [copias](RESPALDOS.md) y [acta](ACTA_ENTREGA.md).
