import type { Reservation } from '../../domain/entities/Reservation';

const STATUS_LABEL: Record<string, string> = {
  pendiente: 'Pendiente',
  confirmada: 'Confirmada',
  cancelada: 'Cancelada',
  completada: 'Completada',
  no_show: 'No se presentó',
};

export function statusLabel(status: string): string {
  return STATUS_LABEL[status] ?? status;
}

export function reservationSummary(reservation: Reservation): string {
  const people = `${reservation.partySize} ${reservation.partySize === 1 ? 'persona' : 'personas'}`;
  // El número que ve el personal («A03»); el id solo si el API no lo manda.
  const mesa = reservation.tableNumber ?? reservation.tableId;
  const table = mesa ? `Mesa ${mesa}` : 'Sin mesa';
  return [people, table, statusLabel(reservation.status)].join(' · ');
}
