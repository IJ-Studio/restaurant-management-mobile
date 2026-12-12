import { isFinalStatus, nextStatuses } from '../entities/reservationTransitions';

// Las mismas transiciones que el API y la web (G-02).
describe('nextStatuses', () => {
  const now = new Date('2026-11-30T18:00:00Z');
  const later = new Date('2026-11-30T20:00:00Z');
  const earlier = new Date('2026-11-30T16:00:00Z');

  it('pendiente: confirmar o cancelar; «no se presentó» solo después de la hora', () => {
    expect(nextStatuses('pendiente', later, now)).toEqual(['confirmada', 'cancelada']);
    expect(nextStatuses('pendiente', earlier, now)).toEqual(['confirmada', 'cancelada', 'no_show']);
  });

  it('confirmada: completar, cancelar o no se presentó', () => {
    expect(nextStatuses('confirmada', earlier, now)).toEqual(['completada', 'no_show', 'cancelada']);
  });

  it.each(['cancelada', 'completada', 'no_show'])('%s es final', (status) => {
    expect(isFinalStatus(status)).toBe(true);
    expect(nextStatuses(status, earlier, now)).toEqual([]);
  });
});
