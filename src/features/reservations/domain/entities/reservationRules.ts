import { DEFAULT_RULES, partySizeProblem, scheduleProblem, type OperationRules } from './OperationRules';
import type { NewReservation } from './Reservation';

export type ReservationErrors = Partial<Record<keyof NewReservation, string>>;

// Formato de los datos del cliente: mismas reglas que CreateReservationDto del API (campos.ts),
// para no mandar algo que el servidor va a rechazar. Horario, antelación y personas vienen de
// GET /reglas (OperationRules).
/** Letras de cualquier alfabeto; espacio, guion o apóstrofo solo entre letras (NOMBRE_PERSONA). */
const LETTERS = /^\p{L}+$/u;
const isPersonName = (text: string) => text.split(/[ '’-]/).every((part) => LETTERS.test(part));
const NAME_MAX = 120;
/** TELEFONO_E164 del API: México con 10 dígitos que no empiezan con 0 ni 1; otras ladas de 8 a 15. */
const PHONE_E164 = /^(?:\+52[2-9]\d{9}|\+(?!52)[1-9]\d{7,14})$/;
/** La columna del API es de 150. */
const EMAIL_MAX = 150;
const EMAIL_PART = /^[^\s@]+$/;

/** Como IsEmail del API: una @, hasta 64 antes; dominio con punto, partes de hasta 63 y extensión de 2+. */
function isEmail(email: string): boolean {
  const parts = email.split('@');
  if (parts.length !== 2 || !EMAIL_PART.test(parts[0]) || parts[0].length > 64) return false;
  const labels = parts[1].split('.');
  return (
    labels.length >= 2 &&
    labels.every((label) => EMAIL_PART.test(label) && label.length <= 63) &&
    labels[labels.length - 1].length >= 2
  );
}

/** Igual que `telefono()` del API: 10 dígitos → +52; 52 + 10 → con +; con + conserva su lada. */
export function toE164(raw: string): string {
  const clean = raw.trim();
  const digits = clean.replace(/\D/g, '');
  if (clean.startsWith('+') && digits.length >= 10 && digits.length <= 15) return `+${digits}`;
  if (digits.length === 10) return `+52${digits}`;
  if (digits.length === 12 && digits.startsWith('52')) return `+${digits}`;
  return clean;
}

export function validateReservation(
  draft: NewReservation,
  now: Date = new Date(),
  rules: OperationRules = DEFAULT_RULES,
): ReservationErrors {
  const errors: ReservationErrors = {};
  const name = draft.customerName.trim();

  const normalized = name.normalize('NFC').replace(/\s+/g, ' ');
  if (normalized.length < 2 || normalized.length > NAME_MAX || !isPersonName(normalized))
    errors.customerName =
      'Escribe el nombre de quien reserva: solo letras, espacios, guion o apóstrofo (2 a 120).';
  if (!PHONE_E164.test(toE164(draft.customerPhone)))
    errors.customerPhone = 'Escribe un teléfono válido: 10 dígitos en México o de 6 a 12 con otra lada.';
  const email = draft.customerEmail.trim();
  if (email.length > EMAIL_MAX || !isEmail(email)) errors.customerEmail = 'Escribe un correo válido.';

  if (Number.isNaN(draft.dateTime.getTime())) errors.dateTime = 'Elige la fecha y la hora.';
  else {
    const problem = scheduleProblem(draft.dateTime, rules, now);
    if (problem) errors.dateTime = problem;
  }

  const party = partySizeProblem(draft.partySize, rules);
  if (party) errors.partySize = party;

  if ((draft.specialRequests ?? '').length > 500) errors.specialRequests = 'Máximo 500 caracteres.';

  return errors;
}

export function hasErrors(errors: ReservationErrors): boolean {
  return Object.keys(errors).length > 0;
}
