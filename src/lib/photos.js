import { getImage } from 'astro:assets'

// Resized webp copies of a photo for srcset, made at build time: 640, 960 and 1280 px wide plus the full
// width (at most 1920), never wider than the original. 960 suits common phones (412 px at 1.75x needs about
// 720 px). Use in .astro files only; pass the result to components.
export async function photo(src) {
  const widths = [...new Set([640, 960, 1280, Math.min(src.width, 1920)])].filter((w) => w <= src.width)
  const img = await getImage({ src, widths, format: 'webp', quality: 75 })
  return { src: img.src, srcSet: img.srcSet.attribute, width: src.width, height: src.height }
}
