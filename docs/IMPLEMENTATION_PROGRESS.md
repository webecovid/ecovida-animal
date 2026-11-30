# Estado para retomar el trabajo

El 29 de noviembre de 2026 se confirmó el recibo de validación desde Terminal y la línea de consumo del proveedor. El sandbox anidado de Desktop impide lanzar el subagente directamente desde este chat. El contexto autorizado de Terminal permite usar el lanzador existente con su sandbox y el llavero.

Base auditada 9f4b08d en main, árbol inicialmente limpio y alineado con la referencia local origin/main. Se completaron la revisión inicial, el informe de pruebas de referencia y el plan de V1.1. Se preparó el primer encargo de autorización de MFA para DeepSeek en un repositorio independiente que contiene exclusivamente la migración de catálogo revisada y su historial sintético. El comando iniciar-v11.command del espacio de esta sesión inicia el encargo desde Terminal.

Antes de integrar, comprobar el estado en work/v11-autorizacion, el registro del lanzador, el diff y las pruebas independientes. Este checkpoint aún no acredita una migración implementada o probada ni un despliegue. La siguiente decisión de producto es la aprobación de V1.2 tras cerrar V1.1.

## V1.1 retomada desde la sesión del MVP

El lanzador existente completó una prueba mínima con una solicitud HTTP 200 y salida `OK`. Su preflight confirmó el aislamiento y el proceso terminó normalmente. En delegaciones posteriores se comprobó que cada invocación vuelve a consultar el llavero. macOS solicitó al usuario autorización repetida. La autorización de ejecución de Codex es independiente de la del llavero.

DeepSeek V4 Pro High escribió la migración de MFA en la copia independiente `work/v11-autorizacion`. Codex inspeccionó el cambio y ejecutó ambas migraciones en PGlite con esquemas Auth y Storage sintéticos. Pasaron la lectura pública, el acceso administrativo con AAL2 y TOTP aprobado, el rechazo ante sesión ausente o vencida, AAL1, factor equivocado o revocado, la protección de escritura en Storage y el bloqueo de autoasignación. La prueba ejercitó PostgreSQL y RLS localmente. Sigue pendiente validar el flujo del emisor Auth en un entorno desechable y coordinar la migración con el panel.

## Sesión del lanzador y panel MFA

El modo `deepseek-delegate sesion` acepta una orden JSON por línea en la entrada estándar. `{"accion":"probar"}` permite una sola prueba autenticada por sesión. Para delegar, envía `{"accion":"run","repo":"RUTA_DE_LA_COPIA","prompt":"ENCARGO","tarea":"ETIQUETA"}`. Observa los eventos durante el encargo y pulsa Ctrl+C para cancelarlo. Con el lanzador libre, `{"accion":"estado"}` confirma que está disponible y `{"accion":"cerrar"}` termina y libera la credencial. El lanzador consulta el llavero una vez, después de pasar el primer preflight, y vuelve a comprobar el sandbox para cada encargo.

Codex verificó reutilización, cancelación, cierre de conexiones y lectura por terminal con cinco pruebas locales sin proveedor. La única prueba autenticada devolvió `OK` con HTTP 200. En ese mismo proceso DeepSeek High conectó el desafío TOTP al panel. La sesión se cerró al terminar el encargo.

La migración revisada y el panel quedaron juntos en el árbol local. Pasaron las pruebas unitarias, lint y build. Falta completar el flujo supervisado de alta y recuperación y validar el desafío completo con Auth en un proyecto desechable. Docker local no estaba disponible. No se aplicó ninguna migración ni se publicó en producción.

## MFA de punta a punta y restauración en Supabase local

Los dos encargos corrieron secuencialmente con DeepSeek V4 Pro High en una sesión. Sus copias Git y archivos fueron independientes. Codex revisó ambos diffs y corrigió el tipo opcional de los factores en el panel y la conservación del comprobante al reconsultar la aprobación.

En un stack Supabase Docker exclusivo en el puerto 55421 pasaron el alta TOTP, el bloqueo de AAL1 y de AAL2 sin aprobación, la aprobación por operador, la lectura pública, el rechazo de escrituras de visitante y cuenta sin rol, la protección y limpieza de fotos, la revocación, la sustitución del factor y el cierre de sesión. Se restauró una ficha y su objeto desde archivos temporales, comprobando sus datos, la ruta y el SHA-256. El ensayo usa Auth, PostgREST y Storage reales con cuentas ficticias. La prueba es de API/SDK.

El panel ahora se descarga como un chunk separado. En el build local con la misma configuración, el JavaScript inicial pasó de 135,55 kB gzip a 132,16 kB gzip. Las pruebas unitarias, lint y build pasaron. [Operación de MFA](MFA_OPERATIONS.md).

Quedan por completar en V1.1 la verificación visual/accesibilidad, la medición de descargas de fotos, las URLs de fichas y los metadatos con un origen público confirmado. No se realizaron cambios en producción.

## Revisión en navegador y bloque público pendiente

Codex probó el catálogo en Chrome a 375 y 1440 px y el panel MFA a 375 px con respuestas de API sintéticas. En el catálogo, abrir con Enter y cerrar con Escape devolvió el foco a la ficha y no hubo desbordamiento horizontal. La prueba inicial sacó a la luz la pérdida de foco. Se corrigió la restauración y se hizo visible el foco de teclado. También se mejoró el contraste de textos y controles de los colores principales. Las combinaciones de texto oscuro sobre turquesa y naranja subieron de 2,42:1 y 2,38:1 a 5,43:1 y 5,52:1, respectivamente. No se realizó una auditoría exhaustiva de accesibilidad.

Con una ficha sintética de dos fotos, Chrome pidió una imagen antes de abrirla y tres en total al mostrar la galería, en ambos anchos. Una solicitud correspondió a una foto ya mostrada en el catálogo. La medición usó una API simulada y conserva el comportamiento de caché `no-store`.

El panel pasó la verificación de QR, código rechazado, código aceptado, espera de aprobación, entrada al panel y cierre de sesión. Esta prueba de interfaz complementa la validación previa de Auth, RLS y Storage en Supabase local.

Se preparó una copia Git aislada para el encargo agrupado de enlaces a fichas, metadatos, robots y sitemap. El lanzador terminó sin entregar cambios. Queda pendiente ese bloque y la confirmación del origen público. No se abrió V1.2 ni se modificó producción.

## Cierre local de V1.1 y avance de V1.2

El encargo público anterior terminó sin salida ni cambios en su copia. El registro disponible no contiene una solicitud de ese encargo al proveedor, por lo que no se atribuye a un fallo de generación. No se pudo demostrar qué provocó la salida inicial. Se reutilizó el mismo lanzador y se separó el encargo en enlaces y metadatos. Ambos dejaron diffs revisados.

Chrome comprobó la apertura directa, navegación atrás y adelante, cierre, foco, preservación de parámetros y aviso de ficha ausente con datos sintéticos. El build emitió `robots.txt`. Con un origen ficticio comprobó también canonical, Open Graph y un sitemap de portada. El dominio público y su respuesta quedan pendientes del despliegue autorizado. Los enlaces de fichas conservan el título dinámico del navegador. Las previsualizaciones sociales estáticas usan los metadatos del sitio.

V1.2 añadió ajustes públicos editables de contacto y donaciones, revisión de valores, control de versión de la configuración, avisos financieros en el historial y restauración supervisada. Un rol de operación asigna la capacidad de configuración. Los cambios financieros comprueban TOTP reciente en el servidor y la credencial. Chrome verificó el diálogo de revisión, el desafío, el guardado y la restauración con datos ficticios. Supabase local validó permisos, rechazo de formatos inválidos, conflicto de versión, bloqueo con TOTP antiguo, desafío nuevo y restauración. No se usaron cuentas ni datos de producción. Los avisos son internos al panel.

## Entrega local de V1.3

Se integraron [la guía operativa](GUIA_OPERATIVA.md) y [el acta](ACTA_ENTREGA.md). Codex verificó las capturas de Chrome con datos sintéticos, las referencias locales y el cierre de la sesión de delegación. Se detuvieron los servicios de prueba. La recepción, la configuración del dominio y el despliegue quedan pendientes de autorización.

## Auditoría final independiente

La revisión del plan original encontró omisiones en alertas independientes, gestión de responsables, contacto y QR. Se incorporaron correcciones locales, con revisión de diffs y pruebas de Auth y PostgreSQL desechables. El ensayo de configuración fallaba al intentar asumir el rol emisor sin permiso. DeepSeek aisló la concesión dentro de una transacción revertida y Codex verificó el resultado. El panel de responsables se terminó localmente tras un encargo sin entrega de interfaz y el cierre de la sesión por el control de huella del lanzador. El [dictamen](AUDITORIA_FINAL.md) sigue siendo no desplegar hasta resolver las verificaciones operativas pendientes.

## Punto de control previo al despliegue

Se cerró la [validación visual de responsables y QR](VALIDACION_VISUAL.md) en Chrome a 375 y 1280 px con una API interceptada y un QR sin validez de pago. La [secuencia de autorización](AUTORIZACION_DESPLIEGUE.md) identifica los pasos, responsables, accesos, datos y decisiones pendientes antes de publicar. Retomar desde esa secuencia y desde el commit de punto de control.
