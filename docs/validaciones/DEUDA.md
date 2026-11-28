# Deuda de validaciones · móvil (28-nov-2026)

| Id | Descripción | Impacto | Razón | Prioridad |
|---|---|---|---|---|
| DM-V01 | La ficha del admin usa teléfono y correo de la reserva: impide recortarlos por rol en el API (DV-P01) | Mesero y cajero reciben datos que no usan | Cambiar el contrato requiere coordinar API y app | Media |
| DM-V02 | Doble toque muy rápido antes de que `loading` se pinte podría disparar dos mutaciones | Pedido duplicado (el API no lo deduplica, DV-P03) | Necesita llave de idempotencia en el API | Baja |
| DM-V03 | Lo de dispositivo (gestos, teclado, permisos, push, rendimiento, Stripe) no se verificó | — | Sin teléfono en esta revisión; cubierto antes con Maestro en el Pixel | — |
