# Plan de V1.1

1. **Autorización de base de datos y Storage.** Añadir una migración sobre la base existente. Conservar el catálogo público y exigir pertenencia, AAL2 y un TOTP aprobado para operaciones administrativas. Verificar el comportamiento con usuario anónimo, cuenta sin rol y administrador en estados de autenticación distintos. Comprobar revocación y la imposibilidad de autoasignarse el factor. Revisar el diff de DeepSeek antes de integrar.
2. **Acceso al panel.** Implementar desafío TOTP, cierre de sesión y estados de error, además de incorporación y recuperación supervisadas. Ensayar las transiciones con cuentas ficticias. Coordinar backend y frontend para evitar dejar al refugio sin acceso.
3. **Rendimiento y experiencia pública.** Medir la carga inicial y el número de descargas de fotos, separar el código administrativo cuando aporte una mejora y revisar la caché de material ocultable. Comprobar móvil, teclado, contraste y foco. Completar URLs de ficha, metadatos sociales, robots y sitemap con un origen público verificado.
4. **Copias y recuperación.** Ensayar respaldo y restauración de fichas y objetos en un destino local desechable. Comprobar integridad de archivos y correspondencia con fichas. Documentar la recuperación de cuentas y la custodia de copias.
5. **Checkpoint.** Repetir las pruebas unitarias, de permisos, Storage y recuperación. Informar resultados, riesgos, cambios, mediciones y consumo. Obtener autorización antes de V1.2.

La configuración de contacto y donaciones desde el panel, la reautenticación reciente para cambios financieros y los avisos de seguridad pertenecen a V1.2. Los manuales finales con capturas verificadas y el acta corresponden a V1.3.
