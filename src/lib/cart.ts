import type { OrderLine } from './order.ts';
import { productBySlug, shop, sizeById } from '../config/shop.ts';

const KEY = 'vjollce-shporta';
let memory: OrderLine[] = [];

export function readCart(): OrderLine[] {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) memory = JSON.parse(raw);
  } catch { /* shfletuesi e ndalon ruajtjen: shporta mbahet vetëm në këtë faqe */ }
  return (Array.isArray(memory) ? memory : []).filter((l) => l && productBySlug(l.slug) && sizeById(l.size) && l.qty > 0);
}

function write(lines: OrderLine[]) {
  memory = lines;
  try { localStorage.setItem(KEY, JSON.stringify(lines)); } catch { /* shih më lart */ }
  dispatchEvent(new CustomEvent('cart'));
}

export function addToCart(slug: string, size: string) {
  const lines = readCart();
  const same = lines.find((l) => l.slug === slug && l.size === size);
  if (same) same.qty = Math.min(shop.maxQuantity, same.qty + 1);
  else lines.push({ slug, size, qty: 1 });
  write(lines);
}

export function setQty(slug: string, size: string, qty: number) {
  write(readCart().flatMap((l) => (l.slug === slug && l.size === size ? (qty < 1 ? [] : [{ ...l, qty: Math.min(shop.maxQuantity, qty) }]) : [l])));
}

export const clearCart = () => write([]);
export const countItems = (lines = readCart()) => lines.reduce((n, l) => n + l.qty, 0);
