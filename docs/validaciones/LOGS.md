# Registros (logs) · móvil

Sin `console.*` en el código de la app; desde el 28-nov lo vigila `src/core/__tests__/registros.test.ts`. Sentry pasa por `scrubEvent` (sin nombre, teléfono ni correo del cliente; `reservationPrivacy.test.ts`). La prueba cruzada no imprime tokens ni cuerpos.
