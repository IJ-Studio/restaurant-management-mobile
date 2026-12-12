import { makeDraft, NOW } from '../../__fixtures__/reservations';
import { hasErrors, toE164, validateReservation } from '../entities/reservationRules';

const hoursFromNow = (h: number) => new Date(NOW.getTime() + h * 60 * 60 * 1000);

describe('validateReservation', () => {
  it('acepta una reservación válida', () => {
    expect(hasErrors(validateReservation(makeDraft(), NOW))).toBe(false);
  });

  it('rechaza una fecha pasada', () => {
    expect(validateReservation(makeDraft({ dateTime: hoursFromNow(-1) }), NOW).dateTime).toBe(
      'La fecha ya pasó.',
    );
  });

  it('exige al menos 1 hora de anticipación (regla del API)', () => {
    expect(validateReservation(makeDraft({ dateTime: hoursFromNow(0.5) }), NOW).dateTime).toMatch(/1 hora/);
    expect(validateReservation(makeDraft({ dateTime: hoursFromNow(1) }), NOW).dateTime).toBeUndefined();
  });

  it('rechaza una fecha inválida', () => {
    expect(validateReservation(makeDraft({ dateTime: new Date('x') }), NOW).dateTime).toBe(
      'Elige la fecha y la hora.',
    );
  });

  it.each([0, -2, 1.5, Number.NaN])('rechaza %p personas', (partySize) => {
    expect(validateReservation(makeDraft({ partySize }), NOW).partySize).toBe(
      'El número de personas debe ser de 1 a 50.',
    );
  });

  it('acepta de 1 a 50 personas', () => {
    expect(validateReservation(makeDraft({ partySize: 1 }), NOW).partySize).toBeUndefined();
    expect(validateReservation(makeDraft({ partySize: 50 }), NOW).partySize).toBeUndefined();
    expect(validateReservation(makeDraft({ partySize: 51 }), NOW).partySize).toBe(
      'El número de personas debe ser de 1 a 50.',
    );
  });

  it('valida nombre, teléfono y correo', () => {
    const errors = validateReservation(
      makeDraft({ customerName: ' L ', customerPhone: '123', customerEmail: 'laura' }),
      NOW,
    );
    expect(Object.keys(errors).sort()).toEqual(['customerEmail', 'customerName', 'customerPhone']);
  });

  it('limita las peticiones especiales a 500 caracteres', () => {
    expect(
      validateReservation(makeDraft({ specialRequests: 'a'.repeat(501) }), NOW).specialRequests,
    ).toBeDefined();
  });

  // Mismas reglas que CreateReservationDto: lo que la app deja pasar, el API lo acepta.
  it.each(["O'Brien Smith", 'Zoë Ruiz', 'María-José', 'Ñandú López'])(
    'acepta el nombre %p',
    (customerName) => {
      expect(validateReservation(makeDraft({ customerName }), NOW).customerName).toBeUndefined();
    },
  );

  it.each(['Juan 23', '<script>', 'A'.repeat(121), 'Ana 😀', "'; DROP TABLE x;--", '   '])(
    'rechaza el nombre %p como el API',
    (customerName) => {
      expect(validateReservation(makeDraft({ customerName }), NOW).customerName).toBeDefined();
    },
  );

  it.each(['477123456', '47712345678', '0000000000', '1771234567', '477abc4567'])(
    'rechaza el teléfono %p como el API',
    (customerPhone) => {
      expect(validateReservation(makeDraft({ customerPhone }), NOW).customerPhone).toBeDefined();
    },
  );

  it.each(['477-123 45 67', '+52 477 123 4567', '+1 415 555 0100', '524771234567'])(
    'acepta el teléfono %p (se normaliza a E.164)',
    (customerPhone) => {
      expect(validateReservation(makeDraft({ customerPhone }), NOW).customerPhone).toBeUndefined();
    },
  );

  it('normaliza el teléfono igual que el API', () => {
    expect(toE164('477-123 45 67')).toBe('+524771234567');
    expect(toE164('+1 (415) 555-0100')).toBe('+14155550100');
    expect(toE164('52 477 123 4567')).toBe('+524771234567');
  });

  it.each([
    'a@b',
    'a@b.c',
    'ma@ria@correo.mx',
    `${'a'.repeat(65)}@correo.mx`,
    `${'a'.repeat(60)}@${'b'.repeat(40)}.${'c'.repeat(46)}.mx`,
  ])('rechaza el correo %p como el API', (customerEmail) => {
    expect(validateReservation(makeDraft({ customerEmail }), NOW).customerEmail).toBeDefined();
  });
});
