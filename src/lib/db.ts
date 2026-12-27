import 'server-only';
import { Pool, PoolClient, QueryResultRow } from 'pg';
import { readArticles } from './articleFiles';

const URL = process.env.DATABASE_URL ?? process.env.POSTGRES_URL;

/** Without a database the site still works: it shows the articles of content/blog, and there is no admin panel. */
export const HAS_DB = !!URL;

const SCHEMA = `
create table if not exists settings (key text primary key, value text not null);
create table if not exists posts (
  id serial primary key,
  slug text not null unique,
  old_slugs text[] not null default '{}',
  title text not null,
  topic text not null,
  excerpt text not null,
  body text not null,
  cover text not null,
  cover_alt text not null,
  meta_title text not null default '',
  meta_description text not null default '',
  keywords text[] not null default '{}',
  status text not null default 'draft' check (status in ('draft', 'published')),
  published_at timestamptz,
  updated_at timestamptz not null default now()
);
create table if not exists images (
  id serial primary key,
  type text not null,
  name text not null,
  width int not null,
  height int not null,
  data bytea not null,
  created_at timestamptz not null default now()
);
create table if not exists sessions (token_hash text primary key, expires_at timestamptz not null);
create table if not exists login_attempts (ip text not null, at timestamptz not null default now());
create index if not exists login_attempts_at on login_attempts (at);
`;

/** Makes the tables, and puts the articles of content/blog in them the first time. */
async function setUp(pool: Pool) {
  const client = await pool.connect();
  try {
    await client.query('begin');
    // Several builds or requests can start at once; only one of them sets things up
    await client.query('select pg_advisory_xact_lock(20012001)');
    await client.query(SCHEMA);
    const { rowCount } = await client.query("insert into settings values ('seeded', now()::text) on conflict do nothing");
    if (rowCount) await seed(client);
    await client.query('commit');
  } catch (error) {
    await client.query('rollback').catch(() => {});
    throw error;
  } finally {
    client.release();
  }
}

async function seed(client: PoolClient) {
  for (const a of readArticles()) {
    await client.query(
      `insert into posts (slug, title, topic, excerpt, body, cover, cover_alt, meta_title, meta_description, keywords, status, published_at, updated_at)
       values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, 'published', $11, $12) on conflict (slug) do nothing`,
      [a.slug, a.title, a.topic, a.excerpt, a.body, a.cover, a.coverAlt, a.metaTitle, a.metaDescription, a.keywords, a.published, a.updated]
    );
  }
}

const store = globalThis as typeof globalThis & { __pg?: { pool: Pool; ready?: Promise<void> } };

export async function query<T extends QueryResultRow>(text: string, values: unknown[] = []) {
  if (!URL) throw new Error('DATABASE_URL is not set');
  // The small local Postgres (tools/db/local.mjs) takes one connection at a time
  const local = /@?(localhost|127\.0\.0\.1)/.test(URL);
  store.__pg ??= {
    pool: new Pool({ connectionString: URL, max: local ? 1 : 4, idleTimeoutMillis: local ? 300 : 10_000, connectionTimeoutMillis: 20_000 }),
  };
  const pg = store.__pg;
  pg.ready ??= setUp(pg.pool).catch((error) => {
    pg.ready = undefined;
    throw error;
  });
  await pg.ready;
  return pg.pool.query<T>(text, values);
}
