import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizePhone, priceLines, validateCustomer, validateLines } from '../src/lib/order.ts';

const good = { name: 'Arta Krasniqi', phone: '044 123 456', email: 'Arta@Example.com', city: 'Prishtinë', address: 'Rr. Agim Ramadani 12', note: '' };

test('phone numbers', () => {
  for (const p of ['044 123 456', '044/123-456', '+383 44 123 456', '0038344123456', '383 44 123 456']) assert.equal(normalizePhone(p), '+38344123456', p);
  assert.equal(normalizePhone('+49 151 23456789'), '+4915123456789');
  for (const p of ['044', '', '12345678', '+383 44 12', 'abc']) assert.equal(normalizePhone(p), null, p);
});

test('a complete form passes and is tidied', () => {
  const { value, errors } = validateCustomer({ ...good, name: '  Arta   Krasniqi ' });
  assert.deepEqual(errors, {});
  assert.equal(value.name, 'Arta Krasniqi');
  assert.equal(value.email, 'arta@example.com');
  assert.equal(value.phone, '+38344123456');
});

test('every delivery field is required', () => {
  assert.deepEqual(Object.keys(validateCustomer({}).errors).sort(), ['address', 'city', 'email', 'name', 'phone']);
  assert.ok(validateCustomer({ ...good, name: 'Arta' }).errors.name);
  assert.ok(validateCustomer({ ...good, email: 'arta@' }).errors.email);
  assert.ok(validateCustomer({ ...good, city: 'Tiranë' }).errors.city);
});

test('cart lines are checked against the catalogue', () => {
  assert.deepEqual(validateLines([{ slug: 'kumbull', size: 'mesme', qty: 2, price: 1 }]), [{ slug: 'kumbull', size: 'mesme', qty: 2 }]);
  for (const bad of [[], null, [{ slug: 'x', size: 'mesme', qty: 1 }], [{ slug: 'kumbull', size: 'mesme', qty: 0 }], [{ slug: 'kumbull', size: 'mesme', qty: 1.5 }], [{ slug: 'kumbull', size: 'mesme', qty: 999 }]]) assert.equal(validateLines(bad), null);
});

test('names and prices come from the catalogue', () => {
  const { lines } = priceLines([{ slug: 'qumesht', size: 'madhe', qty: 1 }]);
  assert.equal(lines[0]!.product, 'Qumësht');
  assert.match(lines[0]!.size, /^E madhe/);
});
