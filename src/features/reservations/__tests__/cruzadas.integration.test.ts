/**
 * Pruebas cruzadas web ↔ móvil ↔ API (X-01, X-02, X-04, X-05, X-06, X-07, X-08) con el HttpClient,
 * los repositorios, los casos de uso y los mappers reales de la app contra el API local: sin
 * teléfono, sin emulador. Se omiten si no hay CRUZADAS_API_URL y se niegan a correr si no es local.
 *
 *   CRUZADAS_API_URL=http://localhost:10100 \
 *   CRUZADAS_ENTRADAS=../web/scripts/cruzadas/entradas-reserva.json \
 *   CRUZADAS_SALIDA=/carpeta/resultados npx jest cruzadas --coverage=false
 * Cómo se une con la parte de la web: docs/validaciones/CRUZADAS.md.
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { request } from 'node:http';
import { join } from 'node:path';

import { AppError } from '../../../core/errors/AppError';
import { HttpClient } from '../../../core/http/httpClient';
import { OperationRulesRemoteDataSource } from '../data/datasources/OperationRulesRemoteDataSource';
import { ReservationRemoteDataSource } from '../data/datasources/ReservationRemoteDataSource';
import type { OperationRules } from '../domain/entities/OperationRules';
import { ReservationRepositoryImpl } from '../data/repositories/ReservationRepositoryImpl';
import { toReservation } from '../data/mappers/reservationMapper';
import type { ReservationDto } from '../data/dtos/ReservationDto';
import { validateReservation } from '../domain/entities/reservationRules';
import { ChangeReservationStatusUseCase } from '../domain/usecases/ChangeReservationStatusUseCase';
import { ListActiveReservationsUseCase } from '../domain/usecases/ListActiveReservationsUseCase';

const API = process.env.CRUZADAS_API_URL ?? '';
const esLocal = (url: string) => {
  const u = new URL(url);
  return u.protocol === 'http:' && ['localhost', '127.0.0.1'].includes(u.hostname);
};
if (API && !esLocal(API)) {
  throw new Error('CRUZADAS_API_URL no es local: la prueba se aborta.');
}
const describeLocal = API ? describe : describe.skip;
const CLAVE = 'Prueba#2026';

type Json = Record<string, unknown>;

/** En jest-expo `fetch` es el polyfill de React Native (sin red real): uno mínimo sobre node:http. */
const fetchNodo = ((url: string, init: RequestInit = {}) =>
  new Promise<Response>((ok, falla) => {
    const req = request(
      url,
      { method: init.method ?? 'GET', headers: init.headers as Record<string, string> },
      (res) => {
        let texto = '';
        res.setEncoding('utf8');
        res.on('data', (c: string) => (texto += c));
        res.on('end', () => ok(new Response(texto || null, { status: res.statusCode ?? 0 })));
      },
    );
    req.on('error', falla);
    if (typeof init.body === 'string') req.write(init.body);
    req.end();
  })) as unknown as typeof fetch;

async function crudo(metodo: string, ruta: string, cuerpo?: unknown, token?: string) {
  const r = await fetchNodo(`${API}${ruta}`, {
    method: metodo,
    headers: { 'content-type': 'application/json', ...(token ? { authorization: `Bearer ${token}` } : {}) },
    body: cuerpo === undefined ? undefined : JSON.stringify(cuerpo),
  });
  const texto = await r.text();
  return { status: r.status, body: (texto ? JSON.parse(texto) : {}) as Json };
}
async function sesion(rol: string): Promise<string> {
  for (;;) {
    const r = await crudo('POST', '/auth/sign-in', { email: `${rol}@prueba.local`, password: CLAVE });
    if (r.status !== 429) return r.body.accessToken as string;
    await new Promise((ok) => setTimeout(ok, 61_000));
  }
}

describeLocal('cruzadas web ↔ móvil ↔ API', () => {
  jest.setTimeout(240_000);
  let token = '';
  let repo: ReservationRepositoryImpl;
  let reglas: OperationRules;
  let offset = -360;
  /** Hora del restaurante → instante, como la web (`instanteDelRestaurante`). */
  const instante = (dias: number, hhmm: string) => {
    const d = new Date(Date.now() + dias * 86_400_000).toISOString().slice(0, 10);
    const [h, m] = hhmm.split(':').map(Number);
    const [y, mo, da] = d.split('-').map(Number);
    return new Date(Date.UTC(y, mo - 1, da, h, m) - offset * 60_000);
  };
  /** Una media hora distinta por entrada desde las 10:00: el mismo teléfono a la misma hora es un doble envío (G-09). */
  const mediaHora = (i: number) =>
    `${String(10 + Math.floor(i / 2)).padStart(2, '0')}:${i % 2 ? '30' : '00'}`;
  const telefono = () => `477${String(Date.now() + Math.floor(Math.random() * 1e6)).slice(-7)}`;

  beforeAll(async () => {
    offset = (await crudo('GET', '/reglas')).body.utcOffsetMin as number;
    token = await sesion('admin');
    const http = new HttpClient({ baseUrl: API, timeoutMs: 15_000, allowInsecure: true, fetchFn: fetchNodo });
    http.setTokenProvider(() => token);
    repo = new ReservationRepositoryImpl(new ReservationRemoteDataSource(http));
    // Las mismas reglas de GET /reglas que usa el formulario de la app.
    reglas = await new OperationRulesRemoteDataSource(http).get();
  });

  it('X-01 · una reserva creada como la web pública se lee sin excepción con los mappers de la app', async () => {
    const fecha = instante(1, '13:00');
    // El cuerpo exacto de ReservationSidebar (web): sin canal, sin ocasión, peticiones vacías.
    const web = await crudo('POST', '/reservations', {
      clienteNombre: 'Zoë Ñandú',
      clienteTelefono: `+52${telefono()}`,
      clienteEmail: 'zoe@ejemplo.mx',
      fechaHora: fecha.toISOString(),
      numComensales: 3,
      peticionesEspeciales: '',
      ocasion: '',
    });
    expect(web.status).toBe(201);
    const activas = await new ListActiveReservationsUseCase(repo).execute();
    const leida = activas.find((r) => r.id === web.body.id);
    expect(leida).toMatchObject({
      customerName: 'Zoë Ñandú',
      partySize: 3,
      status: 'pendiente',
      channel: 'web',
      specialRequests: undefined,
    });
    expect(new Date(leida!.dateTime).getTime()).toBe(fecha.getTime());
  });

  it('X-02 · el estatus cambiado desde la app se ve en el listado que usa la web; lo inválido da mensaje legible', async () => {
    const creada = await repo.create({
      customerName: 'Luis Pérez',
      customerPhone: telefono(),
      customerEmail: 'luis@ejemplo.mx',
      dateTime: instante(1, '14:00'),
      partySize: 2,
      channel: 'telefono',
    });
    const id = creada.reservation.id;
    const cambiar = new ChangeReservationStatusUseCase(repo);
    await cambiar.execute(id, 'confirmada', undefined, { status: 'pendiente' });
    const web = await crudo('GET', `/reservations?estatus=confirmada`, undefined, token);
    expect((web.body as unknown as ReservationDto[]).some((r) => r.id === id)).toBe(true);

    // Sin la guarda local (versión vieja de la app): el API responde 409 y la app lo muestra tal cual.
    await cambiar.execute(id, 'completada');
    const error = await cambiar.execute(id, 'pendiente').catch((e: unknown) => e);
    expect(error).toBeInstanceOf(AppError);
    expect(error).toMatchObject({ kind: 'conflict', message: 'Esa reserva ya no se puede modificar.' });
  });

  it('X-04 · la misma lista de entradas por la app y por el API', async () => {
    const ruta = process.env.CRUZADAS_ENTRADAS;
    if (!ruta) return;
    // La lista vive en el repo de la web; la ruta la da CRUZADAS_ENTRADAS.
    // eslint-disable-next-line security/detect-non-literal-fs-filename
    const entradas = JSON.parse(readFileSync(ruta, 'utf8')) as {
      caso: string;
      nombre: string;
      telefono: string;
      correo: string;
      comensales: number;
      horasDesdeAhora?: number;
      hora?: string;
    }[];
    const resultados = [];
    for (const [i, e] of entradas.entries()) {
      // La móvil reserva 9 días adelante y la web 8: el mismo teléfono a la misma hora sería un doble envío.
      const fecha =
        e.horasDesdeAhora !== undefined
          ? new Date(Date.now() + e.horasDesdeAhora * 3_600_000)
          : instante(9, e.hora ?? mediaHora(i));
      const errores = validateReservation(
        {
          customerName: e.nombre,
          customerPhone: e.telefono,
          customerEmail: e.correo,
          dateTime: fecha,
          partySize: e.comensales,
          channel: 'telefono',
        },
        new Date(),
        reglas,
      );
      const primero = Object.values(errores)[0];
      let api: { status: number; mensaje?: string };
      try {
        await repo.create({
          customerName: e.nombre,
          customerPhone: e.telefono,
          customerEmail: e.correo,
          dateTime: fecha,
          partySize: e.comensales,
          channel: 'telefono',
        });
        api = { status: 201 };
      } catch (err) {
        api = { status: (err as AppError).status ?? 0, mensaje: (err as AppError).message };
      }
      resultados.push({ caso: e.caso, bloquea: Boolean(primero), mensaje: primero ?? null, api });
      // El formulario nunca es más permisivo que el API (sección 8).
      if (api.status >= 400)
        expect({ caso: e.caso, bloquea: Boolean(primero), api }).toEqual({
          caso: e.caso,
          bloquea: true,
          api,
        });
    }
    const salida = process.env.CRUZADAS_SALIDA;
    if (salida) {
      // Carpeta de resultados que da CRUZADAS_SALIDA (fuera del repo).
      // eslint-disable-next-line security/detect-non-literal-fs-filename
      mkdirSync(salida, { recursive: true });
      // eslint-disable-next-line security/detect-non-literal-fs-filename
      writeFileSync(join(salida, 'movil.json'), JSON.stringify(resultados, null, 2));
    }
  });

  it('X-05 · el cuerpo que arma la app no trae campos que el pipe estricto rechace; fecha con y sin zona', async () => {
    const r = await repo.create({
      customerName: 'Ana Ruiz',
      customerPhone: `+52 ${telefono()}`,
      customerEmail: 'ana@ejemplo.mx',
      dateTime: instante(2, '12:30'),
      partySize: 2,
      channel: 'presencial',
      occasion: 'Cumpleaños',
      specialRequests: 'Silla para bebé',
    });
    expect(r.reservation.channel).toBe('presencial');
    const sinZona = await crudo('POST', '/reservations', {
      clienteNombre: 'Ana Ruiz',
      clienteTelefono: telefono(),
      clienteEmail: 'ana@ejemplo.mx',
      fechaHora: new Date(instante(2, '13:30').getTime() + offset * 60_000).toISOString().slice(0, 19),
      numComensales: 2,
    });
    expect(sinZona.status).toBe(201);
    expect(new Date(sinZona.body.fechaHora as string).getTime()).toBe(instante(2, '13:30').getTime());
  });

  it('X-06 · la misma mesa y hora desde la web y la app a la vez: una gana y la otra recibe 409 con alternativa', async () => {
    const fecha = instante(20 + Math.floor(Math.random() * 30), '19:30');
    // Una mesa libre a esa hora, como la ofrece la app (GET /reservations/availability).
    const [mesa] = await repo.freeTables(fecha, 2, offset);
    const [web, app] = await Promise.allSettled([
      crudo('POST', '/reservations', {
        clienteNombre: 'Web Uno',
        clienteTelefono: telefono(),
        clienteEmail: 'web@ejemplo.mx',
        fechaHora: fecha.toISOString(),
        numComensales: 2,
        mesaId: mesa.id,
      }),
      repo.create({
        customerName: 'App Dos',
        customerPhone: telefono(),
        customerEmail: 'app@ejemplo.mx',
        dateTime: fecha,
        partySize: 2,
        channel: 'telefono',
        tableId: mesa.id,
      }),
    ]);
    const webGano = web.status === 'fulfilled' && web.value.status === 201;
    const appGano = app.status === 'fulfilled';
    expect(Number(webGano) + Number(appGano)).toBe(1);
    const mensaje = appGano
      ? (web as PromiseFulfilledResult<{ body: Json }>).value.body.message
      : ((app as PromiseRejectedResult).reason as AppError).message;
    expect(String(mensaje)).toMatch(/otra mesa u otra hora/);
  });

  it('X-07 · cerrar sesión en un cliente no cierra la del otro (sesión por dispositivo, DM-14)', async () => {
    const webToken = await sesion('mesero');
    const appToken = await sesion('mesero');
    expect((await crudo('POST', '/auth/sign-out', undefined, webToken)).status).toBeLessThan(300);
    expect((await crudo('GET', '/reservations', undefined, webToken)).status).toBe(401);
    expect((await crudo('GET', '/reservations', undefined, appToken)).status).toBe(200);
  });

  it('X-08 · contrato: cada fila real de GET /reservations trae lo que lee el mapper de la app', async () => {
    const filas = (await crudo('GET', '/reservations', undefined, token)).body as unknown as ReservationDto[];
    expect(filas.length).toBeGreaterThan(0);
    const claves = [
      'id',
      'mesaId',
      'clienteNombre',
      'clienteTelefono',
      'clienteEmail',
      'fechaHora',
      'numComensales',
      'ocasion',
      'peticionesEspeciales',
      'estatus',
      'canal',
    ];
    for (const fila of filas.slice(0, 50)) {
      expect(Object.keys(fila)).toEqual(expect.arrayContaining(claves));
      const r = toReservation(fila);
      expect(Number.isNaN(new Date(r.dateTime).getTime())).toBe(false);
    }
  });
});
