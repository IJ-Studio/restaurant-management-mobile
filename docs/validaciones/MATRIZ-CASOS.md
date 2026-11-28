# Matriz de casos · móvil, HU-04 (28-nov-2026)

| Caso | Esperado | Antes | Después |
|---|---|---|---|
| Nombre «Juan 23», `<script>`, 121 caracteres, emoji | Error junto al campo, sin enviar | **se enviaba** | bloquea |
| O'Brien, Zoë, María-José, Ñandú | Pasa | sí | sí |
| Teléfono de 9 dígitos, `0000000000`, `1771234567` | Error junto al campo | **se enviaba** | bloquea |
| `477-123 45 67`, `+52 …`, `+1 415 555 0100` | Pasa y el API lo guarda en E.164 | sí | sí |
| Correo `a@b.c`, 65 antes de la @, 151 | Error junto al campo | **se enviaba** | bloquea |
| Fecha pasada, fuera de horario, menos de 1 h, 0/51/1.5 personas | Error con el texto de `/reglas` | sí | sí |
| El API rechaza con detalles | El motivo | «Datos inválidos.» | el motivo |
| 409 (mesa ocupada) | El texto del API, sin reintento | texto, tipo `unknown` | texto, tipo `conflict` |
| Estado: reserva cerrada | Sin opciones, «Esa reserva ya no se puede modificar.» | 5 opciones | sin opciones |
| Estado: pendiente → completada; «no se presentó» antes de la hora | No se ofrece | se ofrecía | no |
| Cancelar sin motivo / 2 letras / 301 | Error junto al campo | sí | sí |
| Número de mesa en la tarjeta | «Mesa A03» | «Mesa 7» (id) | «Mesa A03» |

## Cifras

| Suite | `develop` (`a3bf12b`) | Rama |
|---|---|---|
| `npx jest` | 726 pasan, 8 omitidas | 765 pasan, 15 omitidas (las 7 nuevas cruzadas se omiten sin `CRUZADAS_API_URL`) |
| `npx tsc --noEmit` | 0 | 0 |
| `npx eslint . --max-warnings 0` | 0 | 0 |
| Cruzadas contra el API local | — | 7/7 (dos corridas seguidas) |
| `npm run test:acceptance` | 24/24 | 24/24 (CA-2 de HU-04 al día con los mensajes del API) |
| `npm run test:stress` (en esta máquina) | 12/14 | 12/14: los mismos 2 por tiempo (`ui.stress` p95 331 ms > 300 y `burst` 503), iguales en `develop`; van en su propio workflow |
