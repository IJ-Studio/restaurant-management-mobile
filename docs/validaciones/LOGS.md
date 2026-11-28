# Registros (logs) · móvil

Sin cambios: el código de la app no usa `console.*` (ESLint `no-console`) y Sentry pasa por `scrubEvent` (sin nombre, teléfono ni correo del cliente; `reservationPrivacy.test.ts`). La prueba cruzada no imprime tokens ni cuerpos.
