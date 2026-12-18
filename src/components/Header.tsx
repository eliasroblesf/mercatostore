import { Plus, ShoppingBag } from 'lucide-react';
import { BRAND_LOGO_PATH } from '../data/seedData';
import { getTranslations } from '../i18n/translations';
import { CategoryItem, Language, ProductCategory } from '../types/store';
import { getCategoryLabel } from '../utils/marketplace';

interface HeaderProps {
  storeName: string;
  lang: Language;
  onToggleLang: () => void;
  activeView: 'storefront' | 'dashboard';
  adminUnlocked: boolean;
  onNavigateView: (view: 'storefront' | 'dashboard') => void;
  categories: CategoryItem[];
  selectedCategory: 'all' | ProductCategory;
  onSelectCategory: (categoryId: 'all' | ProductCategory) => void;
  cartCount: number;
  onOpenCart: () => void;
  onOpenNewItem: () => void;
}

export function Header({
  storeName,
  lang,
  onToggleLang,
  activeView,
  adminUnlocked,
  onNavigateView,
  categories,
  selectedCategory,
  onSelectCategory,
  cartCount,
  onOpenCart,
  onOpenNewItem,
}: HeaderProps) {
  const t = getTranslations(lang);

  const handleAnchorNav = (sectionId: string) => {
    if (activeView !== 'storefront') {
      onNavigateView('storefront');
      setTimeout(() => {
        document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth' });
      }, 60);
    } else {
      document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const handleHeaderCategoryClick = (categoryId: 'all' | ProductCategory) => {
    onSelectCategory(categoryId);
    if (activeView !== 'storefront') {
      onNavigateView('storefront');
      setTimeout(() => {
        document.getElementById('catalog')?.scrollIntoView({ behavior: 'smooth' });
      }, 60);
    } else {
      document.getElementById('catalog')?.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <header className="sticky top-0 z-30 bg-[#FAFAFA]/95 backdrop-blur-sm border-b border-neutral-200">
      {/* Primary Top Bar */}
      <div className="max-w-[1240px] mx-auto px-4 sm:px-8 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Attached Brand Logo Icon + Wordmark */}
        <button
          type="button"
          onClick={() => {
            onSelectCategory('all');
            onNavigateView('storefront');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          className="inline-flex items-center gap-2.5 whitespace-nowrap shrink-0 cursor-pointer hover:opacity-85 transition-opacity"
        >
          <img
            src={BRAND_LOGO_PATH}
            alt={`${storeName} logo`}
            className="w-9 h-9 rounded-full object-contain shrink-0"
          />
          <span className="font-display text-2xl font-medium tracking-tight text-[#111111]">
            {storeName}
          </span>
        </button>

        {/* Zone 2: Primary Navigation Links */}
        <nav
          aria-label="Primary"
          className="flex items-center gap-4 sm:gap-7 text-sm font-medium text-neutral-600 overflow-x-auto"
        >
          <button
            type="button"
            onClick={() => handleAnchorNav('catalog')}
            className={`whitespace-nowrap shrink-0 py-1 cursor-pointer transition-colors hover:text-[#111111] ${
              activeView === 'storefront'
                ? 'text-[#111111] underline underline-offset-8 decoration-neutral-900'
                : ''
            }`}
          >
            {t.nav.catalog}
          </button>

          <button
            type="button"
            onClick={() => handleAnchorNav('how-to-buy')}
            className="hidden md:inline-block whitespace-nowrap shrink-0 py-1 cursor-pointer transition-colors hover:text-[#111111]"
          >
            {t.nav.howToBuy}
          </button>

          <button
            type="button"
            onClick={() => onNavigateView(activeView === 'dashboard' ? 'storefront' : 'dashboard')}
            className={`whitespace-nowrap shrink-0 py-1 cursor-pointer transition-colors hover:text-[#111111] ${
              activeView === 'dashboard'
                ? 'text-[#1D4ED8] underline underline-offset-8 decoration-[#1D4ED8]'
                : ''
            }`}
          >
            {activeView === 'dashboard' ? t.nav.viewStore : t.nav.dashboard}
          </button>

          <button
            type="button"
            onClick={onToggleLang}
            className="whitespace-nowrap shrink-0 py-1 cursor-pointer text-neutral-500 hover:text-[#111111] transition-colors"
            title={lang === 'en' ? 'Cambiar a Español' : 'Switch to English'}
          >
            {t.nav.switchLang}
          </button>
        </nav>

        {/* Zone 3: Primary Action */}
        <div className="shrink-0">
          {activeView === 'dashboard' && adminUnlocked ? (
            <button
              type="button"
              onClick={onOpenNewItem}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-[#111111] rounded-lg hover:bg-neutral-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              <span>{t.nav.newItem}</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={onOpenCart}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-[#111111] rounded-lg hover:bg-neutral-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <ShoppingBag className="w-4 h-4" aria-hidden="true" />
              <span>{t.nav.bag}</span>
              <span className="font-mono-num text-xs opacity-85">({cartCount})</span>
            </button>
          )}
        </div>
      </div>

      {/* Dynamic Categories Bar (every created category shows up here automatically) */}
      <div className="border-t border-neutral-200/80 bg-white/95">
        <nav
          aria-label="Categories"
          className="max-w-[1240px] mx-auto px-4 sm:px-8 h-10 flex items-center gap-5 sm:gap-6 overflow-x-auto text-xs font-medium"
        >
          <button
            type="button"
            onClick={() => handleHeaderCategoryClick('all')}
            className={`whitespace-nowrap shrink-0 py-1 transition-colors cursor-pointer ${
              activeView === 'storefront' && selectedCategory === 'all'
                ? 'text-[#111111] underline underline-offset-8 decoration-[#111111]'
                : 'text-neutral-500 hover:text-[#111111]'
            }`}
          >
            {t.catalog.allCategories}
          </button>

          {categories.map((cat) => {
            const isSelected = activeView === 'storefront' && selectedCategory === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => handleHeaderCategoryClick(cat.id)}
                className={`whitespace-nowrap shrink-0 py-1 transition-colors cursor-pointer ${
                  isSelected
                    ? 'text-[#1D4ED8] underline underline-offset-8 decoration-[#1D4ED8]'
                    : 'text-neutral-500 hover:text-[#111111]'
                }`}
              >
                {getCategoryLabel(cat.id, categories, lang)}
              </button>
            );
          })}
        </nav>
      </div>
    </header>
  );
}
