/**
 * E VETMJA PJESË QË NDRYSHOHET SHPESH.
 *
 * Çmimet: shkruaj numrin në euro te `price`. Sa të jetë `null`, faqja thotë
 * "Çmimi me marrëveshje" dhe totali nuk shfaqet askund. Sapo t'i plotësosh,
 * çmimet dhe totali dalin vetë te kartelat, shporta, porosia, tabela dhe emaili.
 */

export interface Size { id: string; label: string; dimensions: string | null; price: number | null }
export interface Product { slug: string; name: string; yarn: string; intro: string; badge?: string }

export const sizes: Size[] = [
  { id: 'vogel', label: 'E vogël', dimensions: null, price: null },
  { id: 'mesme', label: 'E mesme', dimensions: null, price: null },
  { id: 'madhe', label: 'E madhe', dimensions: null, price: null },
];
export const defaultSize = 'mesme';

export const products: Product[] = [
  { slug: 'vjollce-e-celet', name: 'Vjollcë e çelët', yarn: '#c9b4f8', intro: 'Ngjyra e markës. E çelët sa të rrijë qetë mbi një divan të bardhë, e fortë sa të shihet.', badge: 'E re' },
  { slug: 'qumesht', name: 'Qumësht', yarn: '#f1ebe3', intro: 'E bardhë e ngrohtë. Shkon me çdo dhomë dhe e nxjerr thurjen më shumë se çdo ngjyrë tjetër.' },
  { slug: 'vjollce', name: 'Vjollcë', yarn: '#a485ea', intro: 'Më e plotë se e çeleta. Një batanije e vetme mjafton për t\'i dhënë dhomës ngjyrë.' },
  { slug: 'kumbull', name: 'Kumbull', yarn: '#4b3772', intro: 'E errët dhe e thellë. Bukur mbi divan gri, bezhë ose të bardhë.' },
];

/** Të dhënat e produktit. Rreshtat me `null` nuk shfaqen. */
export const details: { label: string; value: string | null }[] = [
  { label: 'Thurja', value: 'Fije shumë e trashë' },
  { label: 'Materiali', value: null },
  { label: 'Pesha', value: null },
  { label: 'Kujdesi', value: null },
  { label: 'Dërgesa', value: 'Në tërë Kosovën' },
  { label: 'Koha e dërgesës', value: null },
];

export const shop = {
  name: 'Vjollce',
  /** Adresa e website-it. E përkohshme deri sa të blihet domeni; ndërrohet vetëm këtu. */
  url: 'https://vjollce.atlantik-jashari.workers.dev',
  instagram: 'vjollce',
  /** Vendose sapo të aktivizohet domeni, p.sh. 'info@vjollceshop.com'. */
  email: null as string | null,
  /** Bëje `false` kur fotot 3D të zëvendësohen me foto të batanijeve të vërteta. */
  imagesAre3D: true,
  maxQuantity: 10,
};

/** Në adresën e përkohshme Google nuk e indekson faqen. Hiqet vetvetiu me domenin e vërtetë. */
export const isTemporaryUrl = shop.url.endsWith('.workers.dev');

export const municipalities = [
  'Deçan', 'Dragash', 'Drenas', 'Ferizaj', 'Fushë Kosovë', 'Gjakovë', 'Gjilan', 'Graçanicë', 'Hani i Elezit', 'Istog',
  'Junik', 'Kaçanik', 'Kamenicë', 'Klinë', 'Kllokot', 'Leposaviq', 'Lipjan', 'Malishevë', 'Mamushë', 'Mitrovicë',
  'Mitrovicë e Veriut', 'Novobërdë', 'Obiliq', 'Partesh', 'Pejë', 'Podujevë', 'Prishtinë', 'Prizren', 'Rahovec',
  'Ranillug', 'Skenderaj', 'Shtërpcë', 'Shtime', 'Suharekë', 'Viti', 'Vushtrri', 'Zubin Potok', 'Zveçan',
];

export const productBySlug = (slug: string) => products.find((p) => p.slug === slug);
export const sizeById = (id: string) => sizes.find((s) => s.id === id);
export const hasPrices = sizes.every((s) => s.price !== null);
export const euro = (n: number) => `${Number.isInteger(n) ? n : n.toFixed(2).replace('.', ',')} €`;
export const priceLabel = (n: number | null) => (n === null ? 'Çmimi me marrëveshje' : euro(n));
export const fromPrice = hasPrices ? Math.min(...sizes.map((s) => s.price as number)) : null;
