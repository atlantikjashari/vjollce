import { municipalities, productBySlug, shop, sizeById } from '../config/shop.ts';

export interface OrderLine { slug: string; size: string; qty: number }
export interface Customer { name: string; phone: string; email: string; city: string; address: string; note: string }
export type FieldErrors = Partial<Record<keyof Customer | 'items', string>>;
export interface PricedLine { product: string; size: string; qty: number; price: number | null }

const clean = (v: unknown, max: number) =>
  typeof v === 'string' ? v.replace(/[\u0000-\u001f\u007f]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max) : '';

/** 044 123 456, 0038344123456 dhe +383 44 123 456 bëhen +38344123456. Numrat e huaj duan prefiks. */
export function normalizePhone(raw: string): string | null {
  let d = raw.replace(/[^\d+]/g, '');
  if (d.startsWith('00')) d = '+' + d.slice(2);
  if (/^0\d{8}$/.test(d)) d = '+383' + d.slice(1);
  else if (/^383\d{8}$/.test(d)) d = '+' + d;
  if (d.startsWith('+383')) return /^\+383\d{8}$/.test(d) ? d : null;
  return /^\+[1-9]\d{7,14}$/.test(d) ? d : null;
}

export function validateCustomer(input: Record<string, unknown>): { value: Customer; errors: FieldErrors } {
  const value: Customer = {
    name: clean(input.name, 100), phone: clean(input.phone, 40), email: clean(input.email, 160).toLowerCase(),
    city: clean(input.city, 60), address: clean(input.address, 200), note: clean(input.note, 500),
  };
  const errors: FieldErrors = {};
  if (!/\p{L}{2,}\s+\p{L}{2,}/u.test(value.name)) errors.name = 'Shkruaje emrin dhe mbiemrin.';
  const phone = normalizePhone(value.phone);
  if (phone) value.phone = phone;
  else errors.phone = value.phone ? 'Numri duket i paplotë. Shembull: 044 123 456.' : 'Shkruaje numrin e telefonit.';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value.email)) errors.email = value.email ? 'Kontrollo emailin. Shembull: emri@gmail.com.' : 'Shkruaje emailin.';
  if (!municipalities.includes(value.city)) errors.city = 'Zgjidhe komunën.';
  if (value.address.length < 5) errors.address = 'Shkruaje rrugën dhe numrin, ose fshatin.';
  return { value, errors };
}

export function validateLines(input: unknown): OrderLine[] | null {
  if (!Array.isArray(input) || input.length === 0 || input.length > 20) return null;
  const lines: OrderLine[] = [];
  for (const raw of input) {
    const l = raw as Partial<OrderLine>;
    if (typeof l?.slug !== 'string' || typeof l.size !== 'string' || !productBySlug(l.slug) || !sizeById(l.size)) return null;
    if (!Number.isInteger(l.qty) || (l.qty as number) < 1 || (l.qty as number) > shop.maxQuantity) return null;
    lines.push({ slug: l.slug, size: l.size, qty: l.qty as number });
  }
  return lines;
}

/** Emrat dhe çmimet merren gjithmonë nga konfigurimi, kurrë nga shfletuesi. */
export function priceLines(lines: OrderLine[]): { lines: PricedLine[]; total: number | null } {
  const priced = lines.map((l) => {
    const size = sizeById(l.size)!;
    return { product: productBySlug(l.slug)!.name, size: size.dimensions ? `${size.label} (${size.dimensions})` : size.label, qty: l.qty, price: size.price };
  });
  const total = priced.every((l) => l.price !== null) ? priced.reduce((s, l) => s + (l.price as number) * l.qty, 0) : null;
  return { lines: priced, total };
}
