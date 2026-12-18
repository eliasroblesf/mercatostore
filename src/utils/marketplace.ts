import {
  CategoryItem,
  CurrencyCode,
  ItemCondition,
  Language,
  Product,
  ProductCategory,
  StoreSettings,
} from '../types/store';

export const FB_MARKETPLACE_CREATE_URL = 'https://www.facebook.com/marketplace/create/item';
export const FB_MARKETPLACE_SELLING_URL = 'https://www.facebook.com/marketplace/you/selling';

export const FB_CATEGORY_MAP: Record<string, { en: string; es: string }> = {
  electronics: { en: 'Electronics', es: 'Electrónica' },
  furniture: { en: 'Furniture', es: 'Muebles' },
  audio: { en: 'Electronics > Home Audio & Headphones', es: 'Electrónica > Audio' },
  kitchen: { en: 'Home Goods > Kitchen & Dining', es: 'Artículos para el hogar > Cocina' },
  fashion: { en: 'Apparel & Accessories', es: 'Ropa y accesorios' },
  art: { en: 'Home Goods > Home Decor', es: 'Artículos para el hogar > Decoración' },
  sports: { en: 'Sporting Goods', es: 'Artículos deportivos' },
  other: { en: 'Miscellaneous', es: 'Varios' },
};

export const FB_CONDITION_MAP: Record<ItemCondition, { en: string; es: string; metaFeed: string }> = {
  new: { en: 'New', es: 'Nuevo', metaFeed: 'new' },
  like_new: { en: 'Used – Like New', es: 'Usado - Como nuevo', metaFeed: 'used' },
  gently_used: { en: 'Used – Good', es: 'Usado - Buen estado', metaFeed: 'used' },
  vintage: { en: 'Used – Fair / Vintage', es: 'Usado - Aceptable / Vintage', metaFeed: 'used' },
};

export function getCategoryLabel(
  categoryId: ProductCategory,
  categories: CategoryItem[],
  lang: Language
): string {
  const found = categories.find((c) => c.id === categoryId);
  if (found) {
    return lang === 'es'
      ? found.labelEs.trim() || found.labelEn.trim()
      : found.labelEn.trim() || found.labelEs.trim();
  }
  return categoryId;
}

export function getFbCategoryName(
  categoryId: ProductCategory,
  categories: CategoryItem[],
  lang: Language
): string {
  const known = FB_CATEGORY_MAP[categoryId];
  if (known) return known[lang];
  const found = categories.find((c) => c.id === categoryId);
  if (found?.fbCategory) return found.fbCategory;
  if (found) return lang === 'es' ? found.labelEs || found.labelEn : found.labelEn || found.labelEs;
  return lang === 'es' ? 'Varios' : 'Miscellaneous';
}

export function getLocalizedTitle(product: Product, lang: Language): string {
  if (lang === 'es') {
    return product.titleEs.trim() || product.titleEn.trim();
  }
  return product.titleEn.trim() || product.titleEs.trim();
}

export function getLocalizedDescription(product: Product, lang: Language): string {
  if (lang === 'es') {
    return product.descriptionEs.trim() || product.descriptionEn.trim();
  }
  return product.descriptionEn.trim() || product.descriptionEs.trim();
}

export function getCurrencySymbol(currency: CurrencyCode): string {
  switch (currency) {
    case 'CRC':
      return '₡';
    case 'EUR':
      return '€';
    default:
      return '$';
  }
}

export function formatCurrency(amount: number, currency: CurrencyCode, lang: Language): string {
  const digits = new Intl.NumberFormat('en-US', {
    maximumFractionDigits: amount % 1 === 0 ? 0 : 2,
  }).format(amount);

  if (currency === 'CRC') {
    return `₡${digits}`;
  }

  const locale = lang === 'es' ? 'es-CR' : 'en-US';
  try {
    return new Intl.NumberFormat(locale, {
      style: 'currency',
      currency,
      currencyDisplay: 'narrowSymbol',
      maximumFractionDigits: amount % 1 === 0 ? 0 : 2,
    }).format(amount);
  } catch {
    return `${getCurrencySymbol(currency)}${digits}`;
  }
}

export function buildItemShareUrl(productId: string): string {
  if (typeof window === 'undefined') return '';
  const url = new URL(window.location.href);
  url.search = '';
  url.hash = '';
  url.searchParams.set('item', productId);
  return url.toString();
}

export function buildFacebookMarketplaceListing(
  product: Product,
  settings: StoreSettings,
  categories: CategoryItem[],
  formatLang: 'en' | 'es' | 'both'
): {
  title: string;
  priceText: string;
  fbCategory: string;
  fbCondition: string;
  location: string;
  description: string;
} {
  const shareUrl = buildItemShareUrl(product.id);
  const titleEn = product.titleEn.trim() || product.titleEs.trim();
  const titleEs = product.titleEs.trim() || product.titleEn.trim();
  const descEn = product.descriptionEn.trim() || product.descriptionEs.trim();
  const descEs = product.descriptionEs.trim() || product.descriptionEn.trim();

  const location = product.location.trim() || settings.city;
  const priceText = `${product.price}`;

  if (formatLang === 'en') {
    const cond = FB_CONDITION_MAP[product.condition].en;
    const cat = getFbCategoryName(product.category, categories, 'en');
    const lines = [
      titleEn,
      `Condition: ${cond}`,
      `Pickup: ${location}`,
      '',
      descEn,
      '',
      `More photos & direct reservation: ${shareUrl}`,
    ];
    return {
      title: titleEn,
      priceText,
      fbCategory: cat,
      fbCondition: cond,
      location,
      description: lines.filter((line, idx) => line !== '' || idx === 3 || idx === 5).join('\n'),
    };
  }

  if (formatLang === 'es') {
    const cond = FB_CONDITION_MAP[product.condition].es;
    const cat = getFbCategoryName(product.category, categories, 'es');
    const lines = [
      titleEs,
      `Condición: ${cond}`,
      `Entrega: ${location}`,
      '',
      descEs,
      '',
      `Más fotos y apartado directo: ${shareUrl}`,
    ];
    return {
      title: titleEs,
      priceText,
      fbCategory: cat,
      fbCondition: cond,
      location,
      description: lines.filter((line, idx) => line !== '' || idx === 3 || idx === 5).join('\n'),
    };
  }

  const condEn = FB_CONDITION_MAP[product.condition].en;
  const condEs = FB_CONDITION_MAP[product.condition].es;
  const catEn = getFbCategoryName(product.category, categories, 'en');
  const catEs = getFbCategoryName(product.category, categories, 'es');
  const cat = catEn === catEs ? catEn : `${catEn} / ${catEs}`;
  const combinedTitle = titleEn === titleEs ? titleEn : `${titleEn} / ${titleEs}`;

  const lines = [
    `[EN] ${titleEn}`,
    `Condition: ${condEn} · Pickup: ${location}`,
    descEn,
    '',
    `[ES] ${titleEs}`,
    `Condición: ${condEs} · Entrega: ${location}`,
    descEs,
    '',
    `Store link / Enlace: ${shareUrl}`,
  ];

  return {
    title: combinedTitle.slice(0, 100),
    priceText,
    fbCategory: cat,
    fbCondition: `${condEn} / ${condEs}`,
    location,
    description: lines.join('\n'),
  };
}

function escapeCsvCell(value: string): string {
  const sanitized = value.replace(/\r?\n/g, ' ').trim();
  if (sanitized.includes(',') || sanitized.includes('"')) {
    return `"${sanitized.replace(/"/g, '""')}"`;
  }
  return sanitized;
}

export function downloadMetaCommerceCsv(
  products: Product[],
  settings: StoreSettings,
  categories: CategoryItem[]
): void {
  const headers = [
    'id',
    'title',
    'description',
    'availability',
    'condition',
    'price',
    'link',
    'image_link',
    'brand',
    'google_product_category',
  ];

  const origin = typeof window !== 'undefined' ? window.location.origin : 'https://example.com';

  const rows = products.map((item) => {
    const availability = item.status === 'available' ? 'in stock' : 'out of stock';
    const condition = FB_CONDITION_MAP[item.condition].metaFeed;
    const price = `${item.price.toFixed(2)} ${settings.currency}`;
    const link = buildItemShareUrl(item.id);
    const firstImage = item.images[0] || '';
    const imageLink = firstImage.startsWith('http')
      ? firstImage
      : firstImage.startsWith('/')
        ? `${origin}${firstImage}`
        : '';

    return [
      item.id,
      item.titleEn || item.titleEs,
      item.descriptionEn || item.descriptionEs,
      availability,
      condition,
      price,
      link,
      imageLink,
      settings.storeName,
      getFbCategoryName(item.category, categories, 'en'),
    ]
      .map(escapeCsvCell)
      .join(',');
  });

  const csvContent = [headers.join(','), ...rows].join('\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${settings.storeName.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-meta-catalog.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function buildWhatsAppUrl(phone: string, message: string): string {
  const digits = phone.replace(/[^0-9]/g, '');
  if (!digits) return `https://wa.me/?text=${encodeURIComponent(message)}`;
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}

export function compressImageFile(file: File, maxWidth = 1100, quality = 0.82): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read image file'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Failed to decode image'));
      img.onload = () => {
        const scale = Math.min(1, maxWidth / Math.max(img.width, img.height));
        const width = Math.round(img.width * scale);
        const height = Math.round(img.height * scale);
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(reader.result as string);
          return;
        }
        ctx.fillStyle = '#F5F5F5';
        ctx.fillRect(0, 0, width, height);
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.src = reader.result as string;
    };
    reader.readAsDataURL(file);
  });
}

export async function downloadImageAsset(imageSrc: string, filename: string): Promise<void> {
  if (imageSrc.startsWith('builtin:')) return;
  try {
    const response = await fetch(imageSrc);
    const blob = await response.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  } catch {
    const a = document.createElement('a');
    a.href = imageSrc;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  }
}

export function copyTextToClipboard(text: string): Promise<boolean> {
  if (typeof navigator !== 'undefined' && navigator.clipboard && navigator.clipboard.writeText) {
    return navigator.clipboard
      .writeText(text)
      .then(() => true)
      .catch(() => fallbackCopy(text));
  }
  return Promise.resolve(fallbackCopy(text));
}

function fallbackCopy(text: string): boolean {
  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.focus();
    textarea.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}
