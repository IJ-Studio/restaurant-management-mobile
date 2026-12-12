# Hallazgos · móvil (28-nov-2026)

Lista completa de G-xx en `docs/validaciones/HALLAZGOS.md` del API. Aquí, lo de la app (HU-04 y errores HTTP).

| Id | Hallazgo | Estado | Prueba | Commit |
|---|---|---|---|---|
| M-01 | Una validación del API llega como `message: "Datos inválidos."` + `details`; la app solo leía `message` y mostraba «Datos inválidos.» sin decir qué corregir | Arreglado: se muestra el primer motivo de `details` | `httpClient.test.ts` | `bfece5c` |
| M-02 | Un 409 (mesa ocupada, reserva cerrada, pedido cobrado) caía en `unknown`, que se reintenta | Arreglado: tipo `conflict`, no se reintenta | `httpClient.test.ts` | `bfece5c` |
| M-03 | Nueva reservación: nombre con números o de hasta 150, teléfono de 8 a 20 caracteres (9 dígitos, `0000000000`), correo `a@b.c`, de más de 64 antes de la @ o de más de 150: la app los dejaba pasar y el API los rechazaba | Arreglado: mismas reglas que `CreateReservationDto` (más estrictas o iguales, nunca más permisivas); sin expresiones con cuantificadores anidados | `reservationRules.test.ts`, X-04 | `bbd7ac1` |
| G-02 (app) | «Estado de …» ofrecía los 5 estados a cualquier reserva | Arreglado: solo las transiciones que acepta el API; las cerradas lo dicen y no dejan guardar; el caso de uso lo revisa antes de llamar | `reservationTransitions.test.ts`, `ReservationStatusScreen.test.tsx`, `ChangeReservationStatusUseCase.test.ts` | `cb99c81` |
| M-04 | La tarjeta de la reserva mostraba el id interno de la mesa («Mesa 7») en lugar de su número («Mesa A03») | Arreglado con `mesaNumero` del API (cae al id si el API es anterior) | `reservationMapper.test.ts` | `120f30e` |
| — | Pedido y cobro: doble envío | Ya cumplía: `Button` se desactiva mientras `loading` | — | — |
| — | Red caída y tiempo límite | Ya cumplía: `network` y `timeout` con mensaje y reintento de consultas | `httpClient.test.ts` | — |
| — | Privacidad (`reservationPrivacy.test.ts`) | Ya cumplía; la web aplica la misma regla en sala (no muestra teléfono ni correo) | — | — |

Pendiente (DEUDA.md): la app usa teléfono y correo de la reserva para WhatsApp y correo; por eso el API no los recorta por rol (DV-P01 del API).
