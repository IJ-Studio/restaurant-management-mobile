import { readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';

/**
 * Regla de registros: el código de la app no usa `console.*` (en un teléfono termina en el logcat,
 * que otras apps de depuración pueden leer) ni lo llama con datos del cliente. Los errores van a
 * Sentry pasando por `scrubEvent`.
 */
const RAIZ = join(__dirname, '..', '..');
const archivos = (dir: string): string[] =>
  // eslint-disable-next-line security/detect-non-literal-fs-filename -- recorre el propio src
  readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const ruta = join(dir, e.name);
    if (e.isDirectory())
      return ['__tests__', '__fixtures__', 'testing', '__perf__'].includes(e.name) ? [] : archivos(ruta);
    return /\.tsx?$/.test(e.name) && !/\.test\.tsx?$/.test(e.name) ? [ruta] : [];
  });

it('sin console.* en el código de la app', () => {
  const con = archivos(RAIZ)
    // eslint-disable-next-line security/detect-non-literal-fs-filename -- rutas del propio src
    .filter((ruta) => /\bconsole\.(log|error|warn|info|debug)\(/.test(readFileSync(ruta, 'utf8')))
    .map((ruta) => relative(RAIZ, ruta));
  expect(con).toEqual([]);
});
