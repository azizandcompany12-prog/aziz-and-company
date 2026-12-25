import { Product } from '../types';
import { SHOP_INFO } from './deliveryZone';

export const MAX_EXTRA_PRODUCT_PHOTOS = 6;

export interface ProductGallerySlide {
  id: string;
  kind: 'front' | 'back' | 'extra' | 'fssai';
  label: string;
  sublabel: string;
  src: string;
  alt: string;
}

/**
 * Returns the ordered gallery slides for the Product Detail Page:
 * 1. Front photo (product.image)
 * 2. Back photo (product.backImage, or a clean placeholder slot when not yet uploaded)
 * 3. Any extra photos (product.galleryImages[])
 * 4. FSSAI License certificate photo (always last / Slide 3 by default)
 */
export function getProductGallerySlides(product: Product): ProductGallerySlide[] {
  const slides: ProductGallerySlide[] = [
    {
      id: 'front',
      kind: 'front',
      label: 'Front Photo',
      sublabel: 'Slide 1',
      src: product.image,
      alt: product.name,
    },
  ];

  const backSrc = product.backImage?.trim() || '';
  slides.push({
    id: 'back',
    kind: 'back',
    label: 'Back Photo',
    sublabel: backSrc ? 'Slide 2 · Label' : 'Slide 2 · Info',
    src: backSrc,
    alt: `${product.name} — Back Photo`,
  });

  const extras = Array.isArray(product.galleryImages)
    ? product.galleryImages.map((u) => (typeof u === 'string' ? u.trim() : '')).filter(Boolean)
    : [];

  extras.forEach((src, i) => {
    const photoNum = slides.length + 1;
    slides.push({
      id: `extra-${i}`,
      kind: 'extra',
      label: `Photo ${photoNum}`,
      sublabel: 'Extra view',
      src,
      alt: `${product.name} — Photo ${photoNum}`,
    });
  });

  slides.push({
    id: 'fssai',
    kind: 'fssai',
    label: 'FSSAI License',
    sublabel: `Slide ${slides.length + 1} · Store`,
    src: SHOP_INFO.fssaiImage,
    alt: `FSSAI Registration Certificate ${SHOP_INFO.fssai} — ${SHOP_INFO.name}`,
  });

  return slides;
}

/**
 * Counts how many product photos exist (excluding the store FSSAI certificate).
 */
export function getProductPhotoCount(product: Product): number {
  let count = product.image?.trim() ? 1 : 0;
  if (product.backImage?.trim()) count += 1;
  if (Array.isArray(product.galleryImages)) {
    count += product.galleryImages.filter((u) => typeof u === 'string' && u.trim()).length;
  }
  return count;
}

export function getProductFallbackDescription(product: Product): string {
  if (product.description?.trim()) return product.description.trim();
  const regional = product.regionalName ? ` (${product.regionalName})` : '';
  return `${product.name}${regional} — ${product.packageSize}. Quality-checked stock supplied directly by Aziz&co., Alinagar, Jahanuma Road, Hyderabad (Est. 1977).`;
}
