import { HAS_DB, query } from '@/lib/db';

/** Pictures uploaded in the admin panel: /media/12-1600x1000.webp. A picture never changes, so it may be kept forever. */
export async function GET(_: Request, { params }: { params: Promise<{ file: string }> }) {
  const id = Number((await params).file.match(/^(\d{1,9})-\d+x\d+\.\w+$/)?.[1]);
  const { rows } = HAS_DB && id ? await query<{ type: string; data: Buffer }>('select type, data from images where id = $1', [id]) : { rows: [] };
  if (!rows[0]) return new Response('Not found', { status: 404 });
  return new Response(new Uint8Array(rows[0].data), {
    headers: {
      'Content-Type': rows[0].type,
      'Cache-Control': 'public, max-age=31536000, s-maxage=86400, immutable',
      'X-Content-Type-Options': 'nosniff',
    },
  });
}
