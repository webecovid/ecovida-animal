# Decisiones de seguridad para V1.1

Exigir MFA TOTP al administrar fichas, gestionar fotos y leer material oculto. Para el primer bloque se ha solicitado verificar la pertenencia del usuario, el AAL2 del JWT, la sesión vigente y el factor TOTP verificado asociado a esa sesión. Una persona autorizada debe vincular el factor correcto por un canal independiente. La migración propuesta debe conservar las cuentas existentes y dejar pendiente su autorización hasta completar ese vínculo.

Un segundo bloque debe ofrecer el desafío TOTP en el panel y definir incorporación y recuperación supervisadas. El registro público debe seguir deshabilitado. Ensayar pérdida y sustitución del dispositivo con identidades sintéticas antes de presentar el cambio para uso real.

Referencia técnica para revisar el nivel de autenticación y el vínculo de sesión con el factor. [MFA de Supabase](https://supabase.com/docs/guides/auth/auth-mfa) · [Modelo de sesiones de Supabase Auth](https://github.com/supabase/auth/blob/master/internal/models/sessions.go)
