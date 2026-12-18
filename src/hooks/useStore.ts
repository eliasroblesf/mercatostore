import { useCallback, useEffect, useState } from 'react';
import { DEFAULT_CATEGORIES, DEFAULT_SETTINGS, INITIAL_PRODUCTS } from '../data/seedData';
import {
  CategoryItem,
  ItemStatus,
  Language,
  OrderInquiry,
  Product,
  StoreBackupPayload,
  StoreSettings,
} from '../types/store';

const STORAGE_KEYS = {
  products: 'mercato_products_v1',
  categories: 'mercato_categories_v1',
  orders: 'mercato_orders_v1',
  settings: 'mercato_settings_v1',
  cart: 'mercato_cart_v1',
  lang: 'mercato_lang_v1',
};

function readStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function detectInitialLang(): Language {
  const saved = readStorage<Language | null>(STORAGE_KEYS.lang, null);
  if (saved === 'en' || saved === 'es') return saved;
  if (typeof navigator !== 'undefined' && navigator.language.toLowerCase().startsWith('es')) {
    return 'es';
  }
  return 'en';
}

function loadInitialSettings(): StoreSettings {
  const saved = readStorage<Partial<StoreSettings> | null>(STORAGE_KEYS.settings, null);
  if (!saved) return DEFAULT_SETTINGS;

  // Migrate legacy initial placeholders automatically to the owner's Costa Rica info
  const migrated: StoreSettings = { ...DEFAULT_SETTINGS, ...saved };
  if (migrated.city === 'Austin, TX') migrated.city = DEFAULT_SETTINGS.city;
  if (migrated.whatsappPhone === '15550192834') migrated.whatsappPhone = DEFAULT_SETTINGS.whatsappPhone;
  if (migrated.contactEmail === 'hello@mercato-store.example') {
    migrated.contactEmail = DEFAULT_SETTINGS.contactEmail;
  }
  if (migrated.sellerName === 'Elias') migrated.sellerName = DEFAULT_SETTINGS.sellerName;
  if (!migrated.sellerPin || !migrated.sellerPin.trim()) {
    migrated.sellerPin = DEFAULT_SETTINGS.sellerPin;
  }
  const currencyMigrated = readStorage<boolean>('mercato_crc_migrated_v1', false);
  if (!currencyMigrated && migrated.currency === 'USD') {
    migrated.currency = 'CRC';
    try {
      localStorage.setItem('mercato_crc_migrated_v1', 'true');
    } catch {
      // ignore
    }
  }
  return migrated;
}

const LEGACY_SEED_USD_PRICES: Record<string, { price: number; originalPrice?: number }> = {
  'item-camera-xpro3': { price: 1450, originalPrice: 1899 },
  'item-walnut-lounge-chair': { price: 890, originalPrice: 1290 },
  'item-studio-headphones': { price: 265, originalPrice: 399 },
  'item-walnut-turntable': { price: 420, originalPrice: 580 },
  'item-espresso-machine': { price: 540, originalPrice: 749 },
  'item-swiss-archival-print': { price: 165, originalPrice: 220 },
};

function loadInitialProducts(): Product[] {
  const saved = readStorage<Product[] | null>(STORAGE_KEYS.products, null);
  if (!saved) return INITIAL_PRODUCTS;
  return saved.map((item) => {
    let next =
      item.location === 'Austin, TX' ? { ...item, location: DEFAULT_SETTINGS.city } : item;
    const legacyPrice = LEGACY_SEED_USD_PRICES[next.id];
    if (legacyPrice && next.price === legacyPrice.price) {
      const freshSeed = INITIAL_PRODUCTS.find((p) => p.id === next.id);
      if (freshSeed) {
        next = { ...next, price: freshSeed.price, originalPrice: freshSeed.originalPrice };
      }
    }
    return next;
  });
}

function loadInitialCategories(): CategoryItem[] {
  const saved = readStorage<CategoryItem[] | null>(STORAGE_KEYS.categories, null);
  if (Array.isArray(saved) && saved.length > 0) return saved;
  return DEFAULT_CATEGORIES;
}

function slugifyCategory(text: string): string {
  const base = text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return base || `cat-${Date.now().toString(36)}`;
}

export function useStore() {
  const [lang, setLangState] = useState<Language>(detectInitialLang);
  const [products, setProducts] = useState<Product[]>(loadInitialProducts);
  const [categories, setCategories] = useState<CategoryItem[]>(loadInitialCategories);
  const [orders, setOrders] = useState<OrderInquiry[]>(() =>
    readStorage<OrderInquiry[]>(STORAGE_KEYS.orders, [])
  );
  const [settings, setSettings] = useState<StoreSettings>(loadInitialSettings);
  const [cartIds, setCartIds] = useState<string[]>(() =>
    readStorage<string[]>(STORAGE_KEYS.cart, [])
  );

  // Persist to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.products, JSON.stringify(products));
    } catch {
      // ignore quota error
    }
  }, [products]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.categories, JSON.stringify(categories));
    } catch {
      // ignore
    }
  }, [categories]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.orders, JSON.stringify(orders));
    } catch {
      // ignore
    }
  }, [orders]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.settings, JSON.stringify(settings));
    } catch {
      // ignore
    }
  }, [settings]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.cart, JSON.stringify(cartIds));
    } catch {
      // ignore
    }
  }, [cartIds]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.lang, JSON.stringify(lang));
      document.documentElement.lang = lang;
    } catch {
      // ignore
    }
  }, [lang]);

  // Sync page title with store name
  useEffect(() => {
    document.title = `${settings.storeName} — ${lang === 'es' ? 'Tienda Personal · Costa Rica' : 'Personal Online Store · Costa Rica'}`;
  }, [settings.storeName, lang]);

  // Keep cart pruned of items that were deleted or marked sold
  useEffect(() => {
    setCartIds((prev) =>
      prev.filter((id) => {
        const found = products.find((p) => p.id === id);
        return found && found.status === 'available';
      })
    );
  }, [products]);

  const setLang = useCallback((next: Language) => {
    setLangState(next);
  }, []);

  const toggleLang = useCallback(() => {
    setLangState((prev) => (prev === 'en' ? 'es' : 'en'));
  }, []);

  const addCategory = useCallback(
    (labelEnInput: string, labelEsInput: string): CategoryItem | null => {
      const labelEn = labelEnInput.trim() || labelEsInput.trim();
      const labelEs = labelEsInput.trim() || labelEnInput.trim();
      if (!labelEn && !labelEs) return null;

      const baseSlug = slugifyCategory(labelEn);
      const duplicate = categories.find(
        (c) =>
          c.id === baseSlug ||
          c.labelEn.toLowerCase() === labelEn.toLowerCase() ||
          c.labelEs.toLowerCase() === labelEs.toLowerCase()
      );
      if (duplicate) return null;

      const created: CategoryItem = {
        id: baseSlug,
        labelEn,
        labelEs,
        fbCategory: labelEn,
      };
      setCategories((prev) => [...prev, created]);
      return created;
    },
    [categories]
  );

  const deleteCategory = useCallback(
    (categoryId: string) => {
      if (categories.length <= 1) return;
      const remaining = categories.filter((c) => c.id !== categoryId);
      const fallbackId = remaining.find((c) => c.id === 'other')?.id || remaining[0].id;
      setCategories(remaining);
      setProducts((prev) =>
        prev.map((item) => (item.category === categoryId ? { ...item, category: fallbackId } : item))
      );
    },
    [categories]
  );

  const addProduct = useCallback(
    (
      draft: Omit<Product, 'id' | 'createdAt' | 'updatedAt' | 'fbMarketplace'> & {
        fbCategory?: string;
      }
    ): Product => {
      const now = new Date().toISOString();
      const created: Product = {
        ...draft,
        id: `item-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
        createdAt: now,
        updatedAt: now,
        fbMarketplace: {
          posted: false,
          fbCategory: draft.fbCategory,
        },
      };
      setProducts((prev) => [created, ...prev]);
      return created;
    },
    []
  );

  const updateProduct = useCallback((id: string, updates: Partial<Product>) => {
    const now = new Date().toISOString();
    setProducts((prev) =>
      prev.map((item) => {
        if (item.id !== id) return item;
        const nextStatus = updates.status ?? item.status;
        return {
          ...item,
          ...updates,
          updatedAt: now,
          soldAt: nextStatus === 'sold' ? item.soldAt || now : undefined,
        };
      })
    );
  }, []);

  const setProductStatus = useCallback((id: string, status: ItemStatus) => {
    const now = new Date().toISOString();
    setProducts((prev) =>
      prev.map((item) => {
        if (item.id !== id) return item;
        return {
          ...item,
          status,
          updatedAt: now,
          soldAt: status === 'sold' ? now : undefined,
        };
      })
    );
  }, []);

  const markFacebookPosted = useCallback((id: string, listingUrl?: string) => {
    const now = new Date().toISOString();
    setProducts((prev) =>
      prev.map((item) => {
        if (item.id !== id) return item;
        return {
          ...item,
          updatedAt: now,
          fbMarketplace: {
            ...item.fbMarketplace,
            posted: true,
            postedAt: item.fbMarketplace.postedAt || now,
            listingUrl: listingUrl?.trim() || item.fbMarketplace.listingUrl,
          },
        };
      })
    );
  }, []);

  const deleteProduct = useCallback((id: string) => {
    setProducts((prev) => prev.filter((item) => item.id !== id));
    setCartIds((prev) => prev.filter((cid) => cid !== id));
  }, []);

  const addToCart = useCallback((productId: string) => {
    setCartIds((prev) => (prev.includes(productId) ? prev : [...prev, productId]));
  }, []);

  const removeFromCart = useCallback((productId: string) => {
    setCartIds((prev) => prev.filter((id) => id !== productId));
  }, []);

  const clearCart = useCallback(() => {
    setCartIds([]);
  }, []);

  const createOrderInquiry = useCallback(
    (payload: {
      buyerName: string;
      buyerPhone: string;
      buyerEmail?: string;
      deliveryMethod: 'pickup' | 'delivery';
      notes?: string;
    }): OrderInquiry => {
      const selectedItems = cartIds
        .map((id) => products.find((p) => p.id === id))
        .filter((p): p is Product => Boolean(p && p.status === 'available'));

      const total = selectedItems.reduce((sum, item) => sum + item.price, 0);
      const orderNumber = `ORD-${Math.floor(1000 + Math.random() * 9000)}`;
      const now = new Date().toISOString();

      const inquiry: OrderInquiry = {
        id: `ord-${Date.now().toString(36)}`,
        orderNumber,
        buyerName: payload.buyerName.trim(),
        buyerPhone: payload.buyerPhone.trim(),
        buyerEmail: payload.buyerEmail?.trim() || undefined,
        deliveryMethod: payload.deliveryMethod,
        notes: payload.notes?.trim() || undefined,
        items: selectedItems.map((item) => ({
          productId: item.id,
          titleEn: item.titleEn,
          titleEs: item.titleEs,
          price: item.price,
          image: item.images[0],
        })),
        total,
        createdAt: now,
        status: 'pending',
      };

      setOrders((prev) => [inquiry, ...prev]);
      setCartIds([]);
      return inquiry;
    },
    [cartIds, products]
  );

  const completeOrderAndMarkSold = useCallback((orderId: string) => {
    let itemIdsToSell: string[] = [];
    setOrders((prev) =>
      prev.map((ord) => {
        if (ord.id !== orderId) return ord;
        itemIdsToSell = ord.items.map((i) => i.productId);
        return { ...ord, status: 'completed' };
      })
    );
    const now = new Date().toISOString();
    setProducts((prev) =>
      prev.map((prod) =>
        itemIdsToSell.includes(prod.id)
          ? { ...prod, status: 'sold', soldAt: now, updatedAt: now }
          : prod
      )
    );
  }, []);

  const deleteOrder = useCallback((orderId: string) => {
    setOrders((prev) => prev.filter((ord) => ord.id !== orderId));
  }, []);

  const updateSettings = useCallback((next: StoreSettings) => {
    setSettings((prev) => ({
      ...next,
      sellerPin: next.sellerPin.trim() || prev.sellerPin.trim() || DEFAULT_SETTINGS.sellerPin,
    }));
  }, []);

  const exportBackupJson = useCallback(() => {
    const payload: StoreBackupPayload = {
      version: 2,
      exportedAt: new Date().toISOString(),
      settings,
      categories,
      products,
      orders,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${settings.storeName.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-backup-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }, [settings, categories, products, orders]);

  const importBackupJson = useCallback((rawText: string): boolean => {
    try {
      const parsed = JSON.parse(rawText) as Partial<StoreBackupPayload>;
      if (!Array.isArray(parsed.products)) return false;
      setProducts(parsed.products);
      if (Array.isArray(parsed.categories) && parsed.categories.length > 0) {
        setCategories(parsed.categories);
      }
      if (parsed.settings && typeof parsed.settings === 'object') {
        setSettings({ ...DEFAULT_SETTINGS, ...parsed.settings });
      }
      if (Array.isArray(parsed.orders)) {
        setOrders(parsed.orders);
      }
      setCartIds([]);
      return true;
    } catch {
      return false;
    }
  }, []);

  const resetToDemoCatalog = useCallback(() => {
    setProducts(INITIAL_PRODUCTS);
    setCategories(DEFAULT_CATEGORIES);
    setSettings(DEFAULT_SETTINGS);
    setOrders([]);
    setCartIds([]);
  }, []);

  const cartProducts = cartIds
    .map((id) => products.find((p) => p.id === id))
    .filter((p): p is Product => Boolean(p && p.status === 'available'));

  return {
    lang,
    setLang,
    toggleLang,
    products,
    categories,
    orders,
    settings,
    cartIds,
    cartProducts,
    addCategory,
    deleteCategory,
    addProduct,
    updateProduct,
    setProductStatus,
    markFacebookPosted,
    deleteProduct,
    addToCart,
    removeFromCart,
    clearCart,
    createOrderInquiry,
    completeOrderAndMarkSold,
    deleteOrder,
    updateSettings,
    exportBackupJson,
    importBackupJson,
    resetToDemoCatalog,
  };
}
