import { reservationSummary } from '../../presentation/components/reservationLabels';
import type { ReservationDto } from '../dtos/ReservationDto';
import { toReservation } from '../mappers/reservationMapper';

const fila = (extra: Partial<ReservationDto> = {}): ReservationDto => ({
  id: 'r-1',
  mesaId: 7,
  clienteNombre: 'ZOË ÑANDÚ',
  clienteTelefono: null,
  clienteEmail: null,
  fechaHora: '2026-11-30 20:00:00+00',
  numComensales: 2,
  ocasion: null,
  peticionesEspeciales: null,
  estatus: 'pendiente',
  canal: 'web',
  ...extra,
});

describe('toReservation', () => {
  it('muestra el número de la mesa que manda el API, no su id (X-08)', () => {
    const r = toReservation(fila({ mesaNumero: 'A03' }));
    expect(r.tableNumber).toBe('A03');
    expect(reservationSummary(r)).toBe('2 personas · Mesa A03 · Pendiente');
  });

  it('con un API anterior sin mesaNumero, cae al id; sin mesa, «Sin mesa»', () => {
    expect(reservationSummary(toReservation(fila()))).toContain('Mesa 7');
    expect(reservationSummary(toReservation(fila({ mesaId: null })))).toContain('Sin mesa');
  });

  it('acentos, nulos y fecha de Postgres con zona se leen sin excepción (X-01)', () => {
    const r = toReservation(fila());
    expect(r.customerName).toBe('Zoë Ñandú');
    expect(r.specialRequests).toBeUndefined();
    expect(new Date(r.dateTime).toISOString()).toBe('2026-11-30T20:00:00.000Z');
  });
});
