# Evidencia de pruebas

Base de Git 9f4b08d, Node v25.2.0, 29 de noviembre de 2026. Codex ejecutó las pruebas de referencia antes de integrar cambios de DeepSeek.

| Comprobación | Resultado observado |
| --- | --- |
| npm test | 3 de 3 pruebas del catálogo pasaron. Cubren edades, búsqueda normalizada y etiquetas. |
| npm run lint | Pasó sobre el árbol original. |
| npm run build | Pasó en una copia de fuentes sin archivos .env. Con configuración pública sintética, el JavaScript inicial midió 471,76 kB y 134,73 kB gzip según Vite. |
| npm audit | 0 avisos conocidos en el lockfile. |
| Integración de Supabase, MFA, pruebas de navegador y restauración | Pendientes. El destino real no se utilizó. |

El tamaño del bundle corresponde a un artefacto compilado. El tiempo de carga del sitio en un dispositivo sigue pendiente de medición.

## Auditoría final local

La revisión final del 29 de noviembre de 2026 se ejecutó con identidades ficticias y un stack exclusivo en localhost. La prueba inicial de la cola llegó a la fase de guardado y falló al cambiar al rol técnico. En una transacción desechable se reprodujo el rechazo de `SET ROLE` sin la concesión correspondiente. La corrección revisada prueba el acuse y revierte la concesión y el acuse de ensayo. La suite completa de configuración pasó tras integrar el cambio.

| Comprobación | Resultado |
| --- | --- |
| Auth y Storage local | Alta, aprobación, lectura pública, escritura restringida, recuperación y revocación. Se verificó una ficha y una foto restauradas. |
| PostgreSQL local | RLS, permisos efectivos, roles, factor ajeno rechazado, validaciones, historial, revisión concurrente y restauración. |
| MFA financiero y aviso | TOTP vencido rechazado, paso con desafío real, canal deshabilitado bloquea el cambio y acuse con rol restringido. |
| Código local | 3 pruebas Node y 3 pruebas Python del emisor, lint, compilación y comprobación del diff. |
| Pendiente | Correo institucional, ensayo integral de respaldo, interfaz de las correcciones finales y entrega al refugio. |

Consulta el [informe final](AUDITORIA_FINAL.md) para consultar el alcance de cada prueba.
