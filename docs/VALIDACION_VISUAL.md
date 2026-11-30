# Validación visual de responsables y QR

Chrome en localhost, a 375 y 1280 px. Playwright interceptó la API y usó identidades ficticias. El QR contiene únicamente el texto «ECOVIDA QA - SIN VALIDEZ DE PAGO». Las capturas muestran la aplicación ejecutada.

| Pantalla | Comprobación |
| --- | --- |
| Responsables | El superadministrador ve las cuentas y el estado del factor. Puede revisar con Enter. Antes de confirmar no sale ninguna escritura. Al confirmar, el panel muestra el resultado y el evento de historial. La cuenta administrativa ordinaria no ve esta sección. |
| QR de donación | La carga PNG muestra una vista previa. La revisión muestra el QR nuevo y pide comprobar el destino. Se simuló la exigencia de MFA reciente. Tras confirmar, el QR se muestra en el catálogo y carga con texto alternativo. |
| Ajuste a pantalla | Ambas pantallas conservaron el ancho del dispositivo. Se revisaron las dos capturas y la prueba terminó sin errores de JavaScript de página. |

![Revisión de aprobación de factor en móvil](images/responsables-movil.png)

![Confirmación del QR ficticio y verificación reciente en escritorio](images/qr-confirmacion.png)

La prueba cubre la interfaz. Los permisos y la verificación TOTP real tienen su propia evidencia de Supabase desechable en el [informe de pruebas](TEST_REPORT.md). El destino real del QR y la recepción de avisos se comprueban durante la [autorización de despliegue](AUTORIZACION_DESPLIEGUE.md).
