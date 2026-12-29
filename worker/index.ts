import { priceLines, validateCustomer, validateLines, type PricedLine } from '../src/lib/order.ts';

export interface Env {
  ASSETS: Fetcher;
  DB: D1Database;
  ORDER_LIMIT: RateLimit;
  /** Adresa e Google Apps Script (…/exec) dhe fjalëkalimi i përbashkët. Vendosen si secrets. */
  SHEETS_URL?: string;
  SHEETS_SECRET?: string;
}

interface Row {
  id: number; created_at: string; name: string; phone: string; email: string; city: string; address: string;
  note: string; lines: string; total: number | null;
}

const json = (body: unknown, status = 200) => Response.json(body, { status, headers: { 'cache-control': 'no-store' } });
export const orderNumber = (id: number) => `VJ-${1000 + id}`;

async function createOrder(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
  if (request.headers.get('origin') !== new URL(request.url).origin) return json({ message: 'Kërkesa nuk u pranua.' }, 403);
  const { success } = await env.ORDER_LIMIT.limit({ key: request.headers.get('cf-connecting-ip') ?? 'local' });
  if (!success) return json({ message: 'Shumë prova njëra pas tjetrës. Prit një minutë dhe provo prapë.' }, 429);

  const text = await request.text();
  if (text.length > 10_000) return json({ message: 'Porosia është tepër e gjatë.' }, 413);
  let body: Record<string, unknown>;
  try {
    body = JSON.parse(text);
    if (typeof body !== 'object' || body === null) throw new Error();
  } catch {
    return json({ message: 'Porosia nuk u lexua. Provo edhe një herë.' }, 400);
  }

  // Fusha e fshehur: e plotësojnë vetëm robotët. Përgjigjja duket normale, por nuk ruhet asgjë.
  if (body.website) return json({ number: 'VJ-0000' });

  const { value: c, errors } = validateCustomer(body);
  if (Object.keys(errors).length) return json({ errors, message: 'Kontrollo fushat e shënuara.' }, 422);
  const lines = validateLines(body.items);
  if (!lines) return json({ message: 'Shporta ka ndryshuar. Rifreskoje faqen dhe provo prapë.' }, 422);
  if (typeof body.key !== 'string' || !/^[0-9a-f-]{36}$/i.test(body.key)) return json({ message: 'Rifreskoje faqen dhe provo prapë.' }, 422);

  const priced = priceLines(lines);
  try {
    // I njëjti çelës = e njëjta porosi, edhe nëse klienti e shtyp butonin dy herë.
    const row = await env.DB.prepare(
      `INSERT INTO orders (client_key, created_at, name, phone, email, city, address, note, lines, total)
       VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10)
       ON CONFLICT (client_key) DO UPDATE SET client_key = excluded.client_key
       RETURNING id`,
    ).bind(body.key, new Date().toISOString(), c.name, c.phone, c.email, c.city, c.address, c.note, JSON.stringify(priced.lines), priced.total)
      .first<{ id: number }>();
    if (!row) throw new Error('no row');
    ctx.waitUntil(syncPending(env, row.id));
    return json({ number: orderNumber(row.id) }, 201);
  } catch (e) {
    console.error('order not saved', e);
    return json({ message: 'Porosia nuk u ruajt. Provo prapë pas pak ose na shkruaj në Instagram.' }, 500);
  }
}

/** Dërgon në Google Sheet çdo porosi që s'ka arritur ende atje. Skripti atje i injoron dyfishet. */
async function syncPending(env: Env, onlyId?: number) {
  if (!env.SHEETS_URL || !env.SHEETS_SECRET) return;
  const query = onlyId
    ? env.DB.prepare('SELECT * FROM orders WHERE synced_at IS NULL AND id = ?1').bind(onlyId)
    : env.DB.prepare('SELECT * FROM orders WHERE synced_at IS NULL ORDER BY id LIMIT 20');
  const { results } = await query.all<Row>();
  for (const o of results) {
    try {
      const res = await fetch(env.SHEETS_URL, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          secret: env.SHEETS_SECRET, number: orderNumber(o.id), createdAt: o.created_at, name: o.name, phone: o.phone, email: o.email,
          city: o.city, address: o.address, note: o.note, lines: JSON.parse(o.lines) as PricedLine[], total: o.total,
        }),
        signal: AbortSignal.timeout(25_000),
      });
      const answer = await res.text();
      let ok = false;
      try { ok = res.ok && JSON.parse(answer).ok === true; } catch { /* Google ktheu faqe HTML */ }
      if (!ok) throw new Error(`${res.status} ${answer.slice(0, 200)}`);
      await env.DB.prepare('UPDATE orders SET synced_at = ?2, last_error = NULL WHERE id = ?1').bind(o.id, new Date().toISOString()).run();
    } catch (e) {
      console.error('sheet sync failed', orderNumber(o.id), String(e));
      await env.DB.prepare('UPDATE orders SET attempts = attempts + 1, last_error = ?2 WHERE id = ?1').bind(o.id, String(e).slice(0, 300)).run();
    }
  }
}

export default {
  async fetch(request, env, ctx) {
    const { pathname } = new URL(request.url);
    if (pathname === '/api/order') {
      return request.method === 'POST' ? createOrder(request, env, ctx) : json({ message: 'POST' }, 405);
    }
    if (pathname.startsWith('/api/')) return json({ message: 'Nuk ekziston.' }, 404);
    return env.ASSETS.fetch(request);
  },
  async scheduled(_event, env, ctx) {
    ctx.waitUntil(syncPending(env));
  },
} satisfies ExportedHandler<Env>;
