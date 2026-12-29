// Ekzekuton google-apps-script/Code.gs me zëvendësues të shërbimeve të Google.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { createHash } from 'node:crypto';

const SECRET = 'x'.repeat(32);
function load(mail: { fail?: boolean } = {}) {
  const rows: unknown[][] = [['Nr.']], emails: Record<string, string>[] = [];
  const sheet = {
    getLastRow: () => rows.length, getSheetId: () => 7,
    getRange: (r: number, c: number, n = 1) => ({ getValues: () => rows.slice(r - 1, r - 1 + n).map((x) => [x[c - 1]]), setValues: (v: unknown[][]) => { rows[r - 1] = v[0]!; } }),
  };
  const ctx: Record<string, any> = {
    console: { error() {} }, Date, JSON, String,
    SpreadsheetApp: { getActiveSpreadsheet: () => ({ getSheetByName: () => sheet, getUrl: () => 'https://sheet' }), flush() {} },
    LockService: { getScriptLock: () => ({ waitLock() {}, releaseLock() {} }) },
    MailApp: { sendEmail: (m: Record<string, string>) => { if (mail.fail) throw new Error('quota'); emails.push(m); } },
    // Google i kthen bajtet me shenjë (-128…127), si këtu.
    Utilities: { DigestAlgorithm: { SHA_256: 1 }, Charset: { UTF_8: 1 }, computeDigest: (_a: number, v: string) => [...new Int8Array(createHash('sha256').update(v).digest())] },
    ContentService: { MimeType: { JSON: 1 }, createTextOutput: (t: string) => ({ setMimeType: () => t }) },
  };
  runInNewContext(readFileSync(new URL('../google-apps-script/Code.gs', import.meta.url), 'utf8').replace(/(SECRET_SHA256 = ')[0-9a-f]{64}/, `$1${createHash('sha256').update(SECRET).digest('hex')}`), ctx);
  return { rows, emails, post: (o: unknown) => JSON.parse(ctx.doPost({ postData: { contents: JSON.stringify(o) } })) };
}
const order = { secret: SECRET, number: 'VJ-1001', createdAt: '2026-12-29T21:00:00Z', name: '=HYPERLINK("x")', phone: '+38344123456', email: 'a@b.com', city: 'Pejë', address: 'Rruga 1', note: '<b>kati 2</b>', lines: [{ product: 'Kumbull', size: 'E madhe', qty: 2, price: null }], total: null };

test('writes a row and sends one email', () => {
  const s = load();
  assert.deepEqual(s.post(order), { ok: true });
  assert.equal(s.rows[1]![0], 'VJ-1001');
  assert.equal(s.rows[1]![2], 'E re');
  assert.equal(s.rows[1]![8], '2 × Kumbull, e madhe');
  assert.equal(s.emails.length, 1);
  assert.equal(s.emails[0]!.to, 'deniraberveniku@gmail.com');
  assert.match(s.emails[0]!.body!, /https:\/\/sheet#gid=7&range=A2/);
});
test('customer text can not become a formula or HTML', () => {
  const s = load(); s.post(order);
  assert.equal(s.rows[1]![3], '\'=HYPERLINK("x")');
  assert.equal(s.rows[1]![4], "'+38344123456");
  assert.ok(!s.emails[0]!.htmlBody!.includes('<b>kati'));
});
test('the same order twice gives one row and one email', () => {
  const s = load(); s.post(order);
  assert.deepEqual(s.post(order), { ok: true, duplicate: true });
  assert.equal(s.rows.length, 2); assert.equal(s.emails.length, 1);
});
test('wrong secret is refused, failed email still keeps the row', () => {
  const s = load(); assert.equal(s.post({ ...order, secret: 'no' }).ok, false); assert.equal(s.rows.length, 1);
  const f = load({ fail: true }); assert.deepEqual(f.post(order), { ok: true }); assert.equal(f.rows.length, 2);
});
