// A small Postgres for working on this computer: `npm run db`, then `npm run dev`.
// Its data is in .data/postgres. RESET=1 starts with an empty database.
import { existsSync, mkdirSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { PGlite } from '@electric-sql/pglite';
import { PGLiteSocketServer } from '@electric-sql/pglite-socket';

const PORT = 5455;
const folder = join(import.meta.dirname, '../../.data/postgres');
if (process.env.RESET && existsSync(folder)) rmSync(folder, { recursive: true });
mkdirSync(folder, { recursive: true });

const db = await PGlite.create(folder);
const server = new PGLiteSocketServer({ db, port: PORT, host: '127.0.0.1' });
await server.start();
console.log(`Postgres is ready: postgres://postgres:postgres@127.0.0.1:${PORT}/postgres`);

const stop = async () => {
  await server.stop();
  await db.close();
  process.exit();
};
process.on('SIGINT', stop);
process.on('SIGTERM', stop);
