import { useMemo, useState } from 'react';
import { ArrowDownRight, ArrowUpRight, Check, Mail, MessageCircle, Search, ShoppingBag } from 'lucide-react';
import { BRAND_LOGO_PATH, HERO_IMAGE_PATH } from '../data/seedData';
import { getTranslations } from '../i18n/translations';
import { CategoryItem, Language, Product, ProductCategory, StoreSettings } from '../types/store';
import {
  buildWhatsAppUrl,
  formatCurrency,
  getCategoryLabel,
  getLocalizedDescription,
  getLocalizedTitle,
} from '../utils/marketplace';
import { ProductMedia } from './ProductMedia';

interface StorefrontProps {
  products: Product[];
  categories: CategoryItem[];
  selectedCategory: 'all' | ProductCategory;
  onSelectCategory: (category: 'all' | ProductCategory) => void;
  settings: StoreSettings;
  lang: Language;
  cartIds: string[];
  onSelectProduct: (product: Product) => void;
  onAskWhatsApp: (product: Product) => void;
  onAddToCart: (productId: string) => void;
  onOpenCart: () => void;
  onOpenDashboard: () => void;
}

export function Storefront({
  products,
  categories,
  selectedCategory,
  onSelectCategory,
  settings,
  lang,
  cartIds,
  onSelectProduct,
  onAskWhatsApp,
  onAddToCart,
  onOpenCart,
  onOpenDashboard,
}: StorefrontProps) {
  const t = getTranslations(lang);
  const [searchQuery, setSearchQuery] = useState('');
  const [availabilityFilter, setAvailabilityFilter] = useState<'all' | 'available' | 'sold'>('all');
  const [sortBy, setSortBy] = useState<'newest' | 'price_asc' | 'price_desc'>('newest');

  const availableCount = useMemo(
    () => products.filter((p) => p.status === 'available').length,
    [products]
  );

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = products.filter((item) => {
      if (selectedCategory !== 'all' && item.category !== selectedCategory) return false;
      if (availabilityFilter === 'available' && item.status !== 'available') return false;
      if (availabilityFilter === 'sold' && item.status !== 'sold') return false;
      if (q) {
        const catLabel = getCategoryLabel(item.category, categories, lang);
        const haystack = [
          item.titleEn,
          item.titleEs,
          item.descriptionEn,
          item.descriptionEs,
          catLabel,
          item.location,
        ]
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'newest') {
        if (a.status === 'sold' && b.status !== 'sold') return 1;
        if (a.status !== 'sold' && b.status === 'sold') return -1;
        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      }
      if (sortBy === 'price_asc') return a.price - b.price;
      return b.price - a.price;
    });
  }, [products, searchQuery, selectedCategory, availabilityFilter, sortBy, categories, lang]);

  const heroTitle =
    lang === 'es'
      ? settings.taglineEs.trim() || t.hero.title
      : settings.taglineEn.trim() || t.hero.title;

  const generalWhatsappUrl = buildWhatsAppUrl(
    settings.whatsappPhone,
    lang === 'es'
      ? `Hola ${settings.sellerName}, tengo una consulta sobre tu tienda ${settings.storeName}.`
      : `Hi ${settings.sellerName}, I have a question about an item on ${settings.storeName}.`
  );

  return (
    <div className="min-h-screen bg-[#FAFAFA] text-[#111111]">
      {/* Section 1: Storefront Split Hero */}
      <section className="border-b border-neutral-200 bg-white">
        <div className="max-w-[1240px] mx-auto px-4 sm:px-8 py-12 lg:py-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
            {/* Editorial Copy Column */}
            <div className="lg:col-span-5 flex flex-col justify-between py-2">
              <div>
                <p className="text-xs font-medium tracking-wide text-neutral-500 mb-4">
                  {t.hero.eyebrow} · {settings.city}
                </p>
                <h1 className="font-display text-[clamp(2.25rem,3.8vw,3.4rem)] leading-[1.08] tracking-tight text-[#111111] mb-6">
                  {heroTitle}
                </h1>
                <p className="text-[15px] leading-relaxed text-neutral-600 max-w-md mb-8">
                  {t.hero.subtitle}
                </p>

                <div className="flex flex-wrap items-center gap-4">
                  <button
                    type="button"
                    onClick={() =>
                      document.getElementById('catalog')?.scrollIntoView({ behavior: 'smooth' })
                    }
                    className="inline-flex items-center gap-2 px-6 py-3 text-sm font-medium text-white bg-[#111111] rounded-lg hover:bg-neutral-800 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <span>{t.hero.primaryCta}</span>
                    <ArrowDownRight className="w-4 h-4" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      document.getElementById('how-to-buy')?.scrollIntoView({ behavior: 'smooth' })
                    }
                    className="inline-flex items-center gap-1.5 px-3 py-3 text-sm font-medium text-neutral-700 hover:text-[#111111] transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <span>{t.hero.secondaryCta}</span>
                  </button>
                </div>
              </div>

              <div className="mt-10 pt-6 border-t border-neutral-200 flex items-center gap-4 text-xs text-neutral-500">
                <span>
                  <strong className="font-mono-num text-[#111111] font-medium">
                    {availableCount}
                  </strong>{' '}
                  {t.hero.availableCount}
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  {t.hero.pickupLocation} {settings.city}
                </span>
              </div>
            </div>

            {/* Hero Studio Photography */}
            <div className="lg:col-span-7 min-h-[280px] sm:min-h-[380px] lg:min-h-[460px] rounded-xl overflow-hidden bg-[#F1F1EE] border border-neutral-200/80">
              <ProductMedia
                src={HERO_IMAGE_PATH}
                alt={`${settings.storeName} curated objects`}
                className="w-full h-full lg:h-full object-cover"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Section 2: Catalog & Collection Grid */}
      <section id="catalog" className="max-w-[1240px] mx-auto px-4 sm:px-8 py-14 lg:py-18 scroll-mt-28">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl tracking-tight text-[#111111]">
              {selectedCategory === 'all'
                ? t.catalog.heading
                : getCategoryLabel(selectedCategory, categories, lang)}
            </h2>
            <p className="text-sm text-neutral-500 mt-1 tabular-nums">
              {filteredProducts.length} {t.catalog.itemsShown}
            </p>
          </div>

          {/* Search & Sort Controls */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
            <div className="relative">
              <Search
                className="w-4 h-4 text-neutral-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={t.catalog.searchPlaceholder}
                aria-label={t.catalog.searchPlaceholder}
                className="w-full sm:w-64 pl-10 pr-4 py-2 text-sm bg-white border border-neutral-200 rounded-lg text-[#111111] placeholder:text-neutral-400 focus:border-[#1D4ED8] focus:outline-none transition-colors"
              />
            </div>

            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as 'newest' | 'price_asc' | 'price_desc')}
              aria-label="Sort items"
              className="px-3.5 py-2 text-sm bg-white border border-neutral-200 rounded-lg text-neutral-700 focus:border-[#1D4ED8] focus:outline-none cursor-pointer"
            >
              <option value="newest">{t.catalog.sortNewest}</option>
              <option value="price_asc">{t.catalog.sortPriceAsc}</option>
              <option value="price_desc">{t.catalog.sortPriceDesc}</option>
            </select>
          </div>
        </div>

        {/* Category & Status Filter Bar */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-6 mb-8 border-b border-neutral-200">
          {/* Interactive Category Segmented Filter */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 lg:pb-0">
            <button
              type="button"
              onClick={() => onSelectCategory('all')}
              className={`px-3.5 py-1.5 text-sm font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                selectedCategory === 'all'
                  ? 'bg-[#111111] text-white'
                  : 'text-neutral-600 hover:bg-neutral-200/70 hover:text-[#111111]'
              }`}
            >
              {t.catalog.allCategories}
            </button>
            {categories.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => onSelectCategory(cat.id)}
                className={`px-3.5 py-1.5 text-sm font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  selectedCategory === cat.id
                    ? 'bg-[#111111] text-white'
                    : 'text-neutral-600 hover:bg-neutral-200/70 hover:text-[#111111]'
                }`}
              >
                {getCategoryLabel(cat.id, categories, lang)}
              </button>
            ))}
          </div>

          {/* Availability Segmented Control */}
          <div className="inline-flex items-center p-1 bg-neutral-200/70 rounded-lg self-start lg:self-auto shrink-0">
            {(
              [
                ['all', t.catalog.availabilityAll],
                ['available', t.catalog.availabilityAvailable],
                ['sold', t.catalog.availabilitySold],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setAvailabilityFilter(key)}
                className={`px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  availabilityFilter === key
                    ? 'bg-white text-[#111111] shadow-xs'
                    : 'text-neutral-600 hover:text-[#111111]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {/* Product Grid */}
        {filteredProducts.length === 0 ? (
          <div className="py-20 text-center border border-neutral-200 rounded-xl bg-white px-6">
            <h3 className="font-display text-xl text-[#111111] mb-2">{t.catalog.noResultsTitle}</h3>
            <p className="text-sm text-neutral-500 mb-6">{t.catalog.noResultsBody}</p>
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                onSelectCategory('all');
                setAvailabilityFilter('all');
              }}
              className="px-4 py-2 text-sm font-medium text-white bg-[#111111] rounded-lg hover:bg-neutral-800 transition-colors cursor-pointer"
            >
              {t.catalog.clearFilters}
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-8 gap-y-10">
            {filteredProducts.map((product) => {
              const title = getLocalizedTitle(product, lang);
              const desc = getLocalizedDescription(product, lang);
              const isSold = product.status === 'sold';
              const isReserved = product.status === 'reserved';
              const inBag = cartIds.includes(product.id);

              return (
                <article
                  key={product.id}
                  className="group flex flex-col transition-transform duration-200 hover:-translate-y-0.5"
                >
                  {/* 4:3 Studio Image Frame */}
                  <div
                    onClick={() => onSelectProduct(product)}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        onSelectProduct(product);
                      }
                    }}
                    className="relative aspect-[4/3] w-full rounded-xl overflow-hidden bg-[#F1F1EE] border border-neutral-200/80 mb-4 cursor-pointer"
                  >
                    <ProductMedia
                      src={product.images[0]}
                      alt={title}
                      className={`w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.02] ${
                        isSold ? 'opacity-65 grayscale-[35%]' : ''
                      }`}
                    />
                    {isSold && (
                      <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-transparent to-transparent flex items-end p-4">
                        <span className="text-xs font-medium tracking-wide text-white">
                          {t.catalog.soldLabel}
                        </span>
                      </div>
                    )}
                    {isReserved && (
                      <div className="absolute inset-0 bg-gradient-to-t from-black/45 via-transparent to-transparent flex items-end p-4">
                        <span className="text-xs font-medium tracking-wide text-white">
                          {t.catalog.reservedLabel}
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Clean Unboxed Metadata */}
                  <div className="flex items-center gap-2 text-xs text-neutral-500 mb-1.5">
                    <span>{getCategoryLabel(product.category, categories, lang)}</span>
                    <span aria-hidden="true">·</span>
                    <span>{t.conditions[product.condition]}</span>
                  </div>

                  {/* Title */}
                  <h3 className="text-base font-semibold text-[#111111] leading-snug mb-1.5">
                    <button
                      type="button"
                      onClick={() => onSelectProduct(product)}
                      className="text-left hover:text-[#1D4ED8] transition-colors cursor-pointer line-clamp-2"
                    >
                      {title}
                    </button>
                  </h3>

                  {/* Short excerpt */}
                  <p className="text-sm text-neutral-500 line-clamp-2 mb-4 flex-1">{desc}</p>

                  {/* Price + WhatsApp Inquiry & Action Footer */}
                  <div className="flex items-center justify-between gap-2 pt-3 border-t border-neutral-200/80">
                    <div className="flex items-center gap-2 min-w-0">
                      <div className="flex items-baseline gap-1.5 min-w-0">
                        <span
                          className={`font-mono-num text-[15px] font-medium whitespace-nowrap ${
                            isSold ? 'text-neutral-400 line-through' : 'text-[#111111]'
                          }`}
                        >
                          {formatCurrency(product.price, settings.currency, lang)}
                        </span>
                        {product.originalPrice && product.originalPrice > product.price && !isSold && (
                          <span className="font-mono-num text-xs text-neutral-400 line-through hidden xl:inline whitespace-nowrap">
                            {formatCurrency(product.originalPrice, settings.currency, lang)}
                          </span>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={() => onAskWhatsApp(product)}
                        title={t.catalog.askWhatsappTitle}
                        aria-label={`${t.catalog.askWhatsappTitle}: ${title}`}
                        className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-[#15803D] bg-[#F0FDF4] border border-emerald-200 rounded-md hover:bg-[#15803D] hover:text-white hover:border-[#15803D] transition-colors cursor-pointer whitespace-nowrap shrink-0"
                      >
                        <MessageCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        <span>{t.catalog.askWhatsappShort}</span>
                      </button>
                    </div>

                    {isSold ? (
                      <span className="text-xs font-medium text-neutral-500">
                        {t.catalog.soldLabel}
                      </span>
                    ) : isReserved ? (
                      <span className="text-xs font-medium text-amber-700">
                        {t.catalog.reservedLabel}
                      </span>
                    ) : inBag ? (
                      <button
                        type="button"
                        onClick={onOpenCart}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#1D4ED8] hover:underline cursor-pointer whitespace-nowrap"
                      >
                        <Check className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>{t.catalog.inBag}</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => onAddToCart(product.id)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium text-[#111111] bg-white border border-neutral-300 rounded-md hover:bg-[#111111] hover:text-white hover:border-[#111111] transition-colors cursor-pointer whitespace-nowrap"
                      >
                        <ShoppingBag className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>{t.catalog.addToBag}</span>
                      </button>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Section 3: How to Buy */}
      <section id="how-to-buy" className="border-t border-neutral-200 bg-white scroll-mt-28">
        <div className="max-w-[1240px] mx-auto px-4 sm:px-8 py-16">
          <div className="max-w-xl mb-12">
            <h2 className="font-display text-2xl sm:text-3xl tracking-tight text-[#111111] mb-3">
              {t.howToBuy.heading}
            </h2>
            <p className="text-[15px] text-neutral-600 leading-relaxed">{t.howToBuy.subtitle}</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-10 pb-12 border-b border-neutral-200">
            <div>
              <h3 className="text-base font-semibold text-[#111111] mb-2">{t.howToBuy.step1Title}</h3>
              <p className="text-sm text-neutral-600 leading-relaxed">{t.howToBuy.step1Body}</p>
            </div>
            <div>
              <h3 className="text-base font-semibold text-[#111111] mb-2">{t.howToBuy.step2Title}</h3>
              <p className="text-sm text-neutral-600 leading-relaxed">{t.howToBuy.step2Body}</p>
            </div>
            <div>
              <h3 className="text-base font-semibold text-[#111111] mb-2">{t.howToBuy.step3Title}</h3>
              <p className="text-sm text-neutral-600 leading-relaxed">{t.howToBuy.step3Body}</p>
            </div>
          </div>

          <div className="pt-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <p className="text-sm text-neutral-600">
              {t.howToBuy.contactNote}{' '}
              <span className="text-[#111111] font-medium">
                {settings.sellerName} · {settings.city}
              </span>
            </p>
            <div className="flex flex-wrap items-center gap-3">
              <a
                href={generalWhatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-[#111111] rounded-lg hover:bg-neutral-800 transition-colors whitespace-nowrap"
              >
                <MessageCircle className="w-4 h-4" aria-hidden="true" />
                <span>{t.howToBuy.messageWhatsapp}</span>
                <ArrowUpRight className="w-3.5 h-3.5 opacity-70" aria-hidden="true" />
              </a>
              {settings.contactEmail && (
                <a
                  href={`mailto:${settings.contactEmail}`}
                  className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-[#111111] bg-white border border-neutral-300 rounded-lg hover:border-[#111111] transition-colors whitespace-nowrap"
                >
                  <Mail className="w-4 h-4" aria-hidden="true" />
                  <span>{t.howToBuy.sendEmail}</span>
                </a>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Section 4: Quiet Footer */}
      <footer className="border-t border-neutral-200 bg-[#FAFAFA]">
        <div className="max-w-[1240px] mx-auto px-4 sm:px-8 py-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-neutral-500">
          <div className="flex flex-wrap items-center gap-2.5">
            <img
              src={BRAND_LOGO_PATH}
              alt={`${settings.storeName} logo`}
              className="w-6 h-6 rounded-full object-contain shrink-0"
            />
            <span className="font-display text-sm text-[#111111]">{settings.storeName}</span>
            <span aria-hidden="true">·</span>
            <span>{settings.city}</span>
            <span aria-hidden="true">·</span>
            <span>{t.footer.rights}</span>
          </div>
          <button
            type="button"
            onClick={onOpenDashboard}
            className="text-neutral-600 hover:text-[#111111] underline underline-offset-4 cursor-pointer whitespace-nowrap"
          >
            {t.footer.sellerAccess}
          </button>
        </div>
      </footer>
    </div>
  );
}
