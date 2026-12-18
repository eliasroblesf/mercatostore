export type Language = 'en' | 'es';

export type ProductCategory = string;

export interface CategoryItem {
  id: string;
  labelEn: string;
  labelEs: string;
  fbCategory?: string;
}

export type ItemCondition = 'new' | 'like_new' | 'gently_used' | 'vintage';

export type ItemStatus = 'available' | 'reserved' | 'sold';

export type CurrencyCode = 'CRC' | 'USD' | 'MXN' | 'EUR' | 'COP' | 'ARS';

export interface FacebookMarketplaceMeta {
  posted: boolean;
  postedAt?: string;
  listingUrl?: string;
  fbCategory?: string;
}

export interface Product {
  id: string;
  titleEn: string;
  titleEs: string;
  descriptionEn: string;
  descriptionEs: string;
  price: number;
  originalPrice?: number;
  category: ProductCategory;
  condition: ItemCondition;
  status: ItemStatus;
  images: string[];
  location: string;
  createdAt: string;
  updatedAt: string;
  soldAt?: string;
  fbMarketplace: FacebookMarketplaceMeta;
}

export interface OrderItemSnapshot {
  productId: string;
  titleEn: string;
  titleEs: string;
  price: number;
  image?: string;
}

export interface OrderInquiry {
  id: string;
  orderNumber: string;
  buyerName: string;
  buyerPhone: string;
  buyerEmail?: string;
  deliveryMethod: 'pickup' | 'delivery';
  notes?: string;
  items: OrderItemSnapshot[];
  total: number;
  createdAt: string;
  status: 'pending' | 'completed' | 'cancelled';
}

export interface StoreSettings {
  storeName: string;
  sellerName: string;
  taglineEn: string;
  taglineEs: string;
  city: string;
  currency: CurrencyCode;
  whatsappPhone: string;
  contactEmail: string;
  autoOpenFbOnPublish: boolean;
  sellerPin: string;
}

export interface StoreBackupPayload {
  version: number;
  exportedAt: string;
  settings: StoreSettings;
  categories?: CategoryItem[];
  products: Product[];
  orders: OrderInquiry[];
}
