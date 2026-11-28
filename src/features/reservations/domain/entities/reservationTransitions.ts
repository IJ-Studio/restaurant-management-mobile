/**
 * Cambios de estatus que acepta el API (TRANSICIONES de reservations.service.ts) y la web
 * (lib/reservas/estados.ts): cancelada, completada y no_show son finales; «no se presentó» solo
 * después de la hora de la reserva.
 */
const TRANSITIONS: Readonly<Record<string, readonly string[]>> = {
  pendiente: ['confirmada', 'cancelada', 'no_show'],
  confirmada: ['completada', 'no_show', 'cancelada'],
};

export const isFinalStatus = (status: string): boolean => !(status in TRANSITIONS);

/** Estados a los que puede pasar ahora; sin la hora, «no se presentó» se deja al servidor. */
export function nextStatuses(status: string, dateTime?: Date, now: Date = new Date()): string[] {
  const arrived = !dateTime || dateTime.getTime() <= now.getTime();
  return (TRANSITIONS[status] ?? []).filter((s) => s !== 'no_show' || arrived);
}

export const ALREADY_CLOSED = 'Esa reserva ya no se puede modificar.';
