import { euro, productBySlug, shop, sizeById } from '../config/shop.ts';
import { priceLines } from './order.ts';
import { countItems, readCart, setQty } from './cart.ts';

const $ = <T extends Element>(s: string, r: ParentNode = document) => r.querySelector<T>(s);
const $$ = <T extends Element>(s: string) => [...document.querySelectorAll<T>(s)];

function lineNode(slug: string, sizeId: string, qty: number): HTMLElement {
  const product = productBySlug(slug)!, size = sizeById(sizeId)!;
  const node = $<HTMLTemplateElement>('#line-template')!.content.firstElementChild!.cloneNode(true) as HTMLElement;
  const name = `${product.name}, ${size.label.toLowerCase()}`;
  const img = $<HTMLImageElement>('img', node)!;
  img.src = $<HTMLElement>(`[data-thumb="${slug}"]`)!.dataset.src!;
  $('[data-name]', node)!.textContent = product.name;
  $('[data-size]', node)!.textContent = [size.label, size.dimensions].filter(Boolean).join(', ');
  $('[data-price]', node)!.textContent = size.price === null ? '' : euro(size.price * qty);
  $('output', node)!.textContent = String(qty);
  const [minus, plus] = [$<HTMLButtonElement>('[data-minus]', node)!, $<HTMLButtonElement>('[data-plus]', node)!];
  minus.setAttribute('aria-label', `Një më pak: ${name}`);
  plus.setAttribute('aria-label', `Një më shumë: ${name}`);
  minus.disabled = qty <= 1;
  plus.disabled = qty >= shop.maxQuantity;
  minus.onclick = () => change(slug, sizeId, qty - 1, '[data-minus]');
  plus.onclick = () => change(slug, sizeId, qty + 1, '[data-plus]');
  const remove = $<HTMLButtonElement>('[data-remove]', node)!;
  remove.setAttribute('aria-label', `Hiqe: ${name}`);
  remove.onclick = () => change(slug, sizeId, 0, '[data-remove]');
  node.dataset.key = `${slug}:${sizeId}`;
  return node;
}

/** Rreshtat vizatohen prapë pas çdo ndryshimi, prandaj fokusi kthehet te i njëjti buton. */
function change(slug: string, size: string, qty: number, button: string) {
  const list = document.activeElement?.closest('[data-lines]');
  setQty(slug, size, qty);
  const row = list?.querySelector(`[data-key="${slug}:${size}"]`);
  const target = row?.querySelector<HTMLButtonElement>(`${button}:not(:disabled)`) ?? row?.querySelector<HTMLButtonElement>('button:not(:disabled)')
    ?? list?.closest('dialog')?.querySelector<HTMLElement>('[data-close]');
  target?.focus();
}

export function render() {
  const lines = readCart(), count = countItems(lines), { total } = priceLines(lines);
  for (const el of $$<HTMLElement>('[data-count]')) { el.textContent = String(count); el.dataset.n = String(count); }
  for (const el of $$<HTMLElement>('[data-count-label]')) el.textContent = `Shporta, ${count} copë`;
  for (const el of $$<HTMLElement>('[data-lines]')) el.replaceChildren(...lines.map((l) => lineNode(l.slug, l.size, l.qty)));
  for (const el of $$<HTMLElement>('[data-when="full"]')) el.hidden = count === 0;
  for (const el of $$<HTMLElement>('[data-when="empty"]')) el.hidden = count > 0;
  for (const el of $$<HTMLElement>('[data-total]')) el.textContent = total === null ? 'Me marrëveshje' : euro(total);
}

const drawer = $<HTMLDialogElement>('#shporta');
export function openCart() { if (drawer && !drawer.open) drawer.showModal(); }

export function start() {
  render();
  addEventListener('cart', render);
  addEventListener('storage', render);
  addEventListener('pageshow', (e) => { if (e.persisted) render(); });
  for (const b of $$<HTMLButtonElement>('[data-open-cart]')) b.onclick = openCart;
  const menu = $<HTMLDialogElement>('#menyja');
  for (const b of $$<HTMLButtonElement>('[data-open-menu]')) b.onclick = () => menu?.showModal();
  for (const d of [drawer, menu]) {
    if (!d) continue;
    d.addEventListener('click', (e) => {
      const t = e.target as Element;
      if (t === d || t.closest('[data-close], a')) d.close();
    });
  }
  matchMedia('(min-width: 761px)').addEventListener('change', (e) => { if (e.matches) menu?.close(); });
}
