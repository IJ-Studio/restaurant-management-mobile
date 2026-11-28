export type ReservationStatus = 'pendiente' | 'confirmada' | 'cancelada' | 'completada' | 'no_show';
export type ReservationChannel = 'telefono' | 'presencial';

export interface Reservation {
  id: string;
  customerName: string;
  customerPhone?: string;
  customerEmail?: string;
  /** Fecha y hora en ISO 8601. */
  dateTime: string;
  partySize: number;
  tableId?: number;
  /** Número visible de la mesa («A03»); el API lo manda desde el 28-nov. */
  tableNumber?: string;
  occasion?: string;
  specialRequests?: string;
  status: ReservationStatus | string;
  channel?: string;
}

export interface NewReservation {
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  dateTime: Date;
  partySize: number;
  occasion?: string;
  specialRequests?: string;
  channel: ReservationChannel;
  /** Mesa elegida; sin ella el API asigna la primera libre con lugar. */
  tableId?: number;
}

/** Mesa libre para la fecha, hora y personas de la reservación. */
export interface FreeTable {
  id: number;
  number: string;
  capacity: number;
}

export interface CreatedReservation {
  reservation: Reservation;
  /** El API deja la reservación como "pendiente" si hay que confirmarla con el cliente. */
  requiresConfirmation: boolean;
  message: string;
}

// `no_show`: el cliente no llegó; la reservación ya no ocupa la mesa.
const INACTIVE: readonly string[] = ['cancelada', 'completada', 'no_show'];

export function isActive(reservation: Reservation): boolean {
  return !INACTIVE.includes(reservation.status);
}
