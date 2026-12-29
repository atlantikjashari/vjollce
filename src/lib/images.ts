import type { ImageMetadata } from 'astro';

const files = import.meta.glob<{ default: ImageMetadata }>('../assets/*.{jpg,png}', { eager: true });
export type Shot = 'palosur' | 'divan' | 'thurja';

export function image(name: string): ImageMetadata {
  const hit = files[`../assets/${name}.jpg`] ?? files[`../assets/${name}.png`];
  if (!hit) throw new Error(`Mungon fotoja src/assets/${name}`);
  return hit.default;
}
export const shot = (kind: Shot, slug: string) => image(`${kind}-${slug}`);
