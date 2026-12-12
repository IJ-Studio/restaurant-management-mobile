import { AppError } from '../../../../core/errors/AppError';
import type { ReservationStatus } from '../entities/Reservation';
import type { ReservationRepository } from '../repositories/ReservationRepository';
import { ALREADY_CLOSED, isFinalStatus, nextStatuses } from '../entities/reservationTransitions';

export const REASON_REQUIRED = 'Escribe el motivo de la cancelación.';

/** Cambiar el estado de una reservación (administrador). Mismas reglas que la web y el API. */
export class ChangeReservationStatusUseCase {
  constructor(private readonly repository: Pick<ReservationRepository, 'changeStatus'>) {}

  /** `from`: estatus y hora actuales; con ellos se rechaza antes un cambio que el API no acepta. */
  async execute(
    id: string,
    status: ReservationStatus,
    reason?: string,
    from?: { status: string; dateTime?: Date },
  ): Promise<void> {
    if (from && status !== from.status) {
      if (isFinalStatus(from.status)) throw new AppError('conflict', ALREADY_CLOSED);
      if (!nextStatuses(from.status, from.dateTime).includes(status))
        throw new AppError('conflict', 'Ese cambio de estado no se puede hacer ahora.');
    }
    const motive = reason?.trim() ?? '';
    if (status === 'cancelada' && motive.length < 3) throw new AppError('validation', REASON_REQUIRED);
    if (motive.length > 300) throw new AppError('validation', 'El motivo puede tener hasta 300 caracteres.');
    await this.repository.changeStatus(id, status, status === 'cancelada' ? motive : undefined);
  }
}
