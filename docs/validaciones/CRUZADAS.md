# Pruebas cruzadas · lado móvil

`src/features/reservations/__tests__/cruzadas.integration.test.ts` corre la app real (HttpClient, repositorios, casos de uso y mappers) contra el API local, sin teléfono ni emulador. Se omite sin `CRUZADAS_API_URL` y se niega a correr si no es `localhost`. En jest-expo `fetch` es el polyfill de React Native: la prueba le pasa al `HttpClient` un `fetch` mínimo sobre `node:http`.

```bash
CRUZADAS_API_URL=http://localhost:10100 \
CRUZADAS_ENTRADAS=../restaurant-management-web/scripts/cruzadas/entradas-reserva.json \
CRUZADAS_SALIDA=/tmp/cruzadas npx jest cruzadas --coverage=false
```

Resultado (X-01, X-02, X-04, X-05, X-06, X-07, X-08): 7/7. La tabla X-04 con la web y el detalle de cada X-xx están en `docs/validaciones/CRUZADAS.md` de la web.

**No verificado en dispositivo:** gestos, teclado nativo, permisos de Android, rendimiento, notificaciones push reales y el pago con tarjeta en la app.
