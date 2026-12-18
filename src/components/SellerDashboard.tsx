import { ChangeEvent, FormEvent, useMemo, useState } from 'react';
import {
  Check,
  Download,
  Edit3,
  ExternalLink,
  FolderPlus,
  Inbox,
  Lock,
  MessageCircle,
  Package,
  Plus,
  Puzzle,
  RefreshCw,
  RotateCcw,
  Search,
  Settings,
  Share2,
  Trash2,
  Upload,
} from 'lucide-react';
import { useExtensionBridge } from '../hooks/useExtensionBridge';
import { getTranslations } from '../i18n/translations';
import { downloadMercatoExtensionZip } from '../utils/chromeExtension';
import {
  CategoryItem,
  CurrencyCode,
  ItemStatus,
  Language,
  OrderInquiry,
  Product,
  StoreSettings,
} from '../types/store';
import {
  buildWhatsAppUrl,
  downloadMetaCommerceCsv,
  FB_MARKETPLACE_CREATE_URL,
  FB_MARKETPLACE_SELLING_URL,
  formatCurrency,
  getCategoryLabel,
  getLocalizedTitle,
} from '../utils/marketplace';
import { ProductMedia } from './ProductMedia';

interface SellerDashboardProps {
  products: Product[];
  categories: CategoryItem[];
  orders: OrderInquiry[];
  settings: StoreSettings;
  lang: Language;
  isUnlocked: boolean;
  onUnlock: () => void;
  onLock: () => void;
  onAddNew: () => void;
  onEditProduct: (product: Product) => void;
  onSetStatus: (productId: string, status: ItemStatus) => void;
  onDeleteProduct: (productId: string) => void;
  onCreateCategory: (labelEn: string, labelEs: string) => CategoryItem | null;
  onDeleteCategory: (categoryId: string) => void;
  onOpenFbModal: (product: Product) => void;
  onCompleteOrder: (orderId: string) => void;
  onDeleteOrder: (orderId: string) => void;
  onUpdateSettings: (next: StoreSettings) => void;
  onExportBackup: () => void;
  onImportBackup: (rawText: string) => boolean;
  onResetDemo: () => void;
  onExitDashboard: () => void;
}

type DashboardTab = 'inventory' | 'categories' | 'marketplace' | 'orders' | 'settings';

const CURRENCIES: CurrencyCode[] = ['USD', 'CRC', 'MXN', 'EUR', 'COP', 'ARS'];

export function SellerDashboard({
  products,
  categories,
  orders,
  settings,
  lang,
  isUnlocked,
  onUnlock,
  onLock,
  onAddNew,
  onEditProduct,
  onSetStatus,
  onDeleteProduct,
  onCreateCategory,
  onDeleteCategory,
  onOpenFbModal,
  onCompleteOrder,
  onDeleteOrder,
  onUpdateSettings,
  onExportBackup,
  onImportBackup,
  onResetDemo,
  onExitDashboard,
}: SellerDashboardProps) {
  const t = getTranslations(lang);
  const ext = useExtensionBridge();
  const [activeTab, setActiveTab] = useState<DashboardTab>('inventory');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | ItemStatus>('all');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [soldFbReminder, setSoldFbReminder] = useState<string | null>(null);

  // Categories tab state
  const [newCategoryEn, setNewCategoryEn] = useState('');
  const [newCategoryEs, setNewCategoryEs] = useState('');
  const [categoryError, setCategoryError] = useState('');

  // Mandatory Admin Password Gate
  const [pinInput, setPinInput] = useState('');
  const [pinError, setPinError] = useState(false);

  // Settings form state
  const [draftSettings, setDraftSettings] = useState<StoreSettings>({
    ...settings,
    sellerPin: '',
  });
  const [settingsSaved, setSettingsSaved] = useState(false);
  const [importFeedback, setImportFeedback] = useState<'ok' | 'err' | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  // Metrics
  const stats = useMemo(() => {
    const available = products.filter((p) => p.status === 'available');
    const sold = products.filter((p) => p.status === 'sold');
    const fbPosted = products.filter((p) => p.fbMarketplace.posted);
    const activeValue = available.reduce((sum, item) => sum + item.price, 0);
    return {
      availableCount: available.length,
      soldCount: sold.length,
      activeValue,
      fbPostedCount: fbPosted.length,
    };
  }, [products]);

  const filteredInventory = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return products.filter((item) => {
      if (statusFilter !== 'all' && item.status !== statusFilter) return false;
      if (q) {
        const catLabel = getCategoryLabel(item.category, categories, lang);
        const hay = `${item.titleEn} ${item.titleEs} ${catLabel} ${item.location}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [products, searchQuery, statusFilter, categories, lang]);

  const pendingFbItems = useMemo(
    () => products.filter((p) => p.status === 'available' && !p.fbMarketplace.posted),
    [products]
  );

  const postedFbItems = useMemo(
    () => products.filter((p) => p.fbMarketplace.posted),
    [products]
  );

  const pendingOrdersCount = orders.filter((o) => o.status === 'pending').length;

  // Mandatory Private Admin Password Gate
  const requiredPassword = settings.sellerPin.trim() || '021003';
  if (!isUnlocked) {
    const handleUnlock = (e: FormEvent) => {
      e.preventDefault();
      if (pinInput.trim() === requiredPassword) {
        onUnlock();
        setPinError(false);
        setPinInput('');
      } else {
        setPinError(true);
      }
    };

    return (
      <div className="min-h-[calc(100vh-6.5rem)] flex items-center justify-center px-4 py-16 bg-[#FAFAFA]">
        <form
          onSubmit={handleUnlock}
          className="w-full max-w-sm bg-white border border-neutral-200 rounded-2xl p-8 space-y-5"
        >
          <div className="w-10 h-10 rounded-lg bg-neutral-100 flex items-center justify-center text-[#111111]">
            <Lock className="w-5 h-5" aria-hidden="true" />
          </div>
          <div>
            <h1 className="font-display text-2xl text-[#111111]">{t.dashboard.pinTitle}</h1>
            <p className="text-sm text-neutral-500 mt-1">{t.dashboard.pinSubtitle}</p>
          </div>
          <div>
            <input
              type="password"
              autoComplete="current-password"
              autoFocus
              value={pinInput}
              onChange={(e) => {
                setPinInput(e.target.value);
                setPinError(false);
              }}
              placeholder={t.dashboard.pinPlaceholder}
              className="w-full px-3.5 py-2.5 text-sm font-mono-num bg-white border border-neutral-300 rounded-lg focus:border-[#1D4ED8] focus:outline-none"
            />
            {pinError && <p className="text-xs text-red-600 mt-1.5">{t.dashboard.pinWrong}</p>}
          </div>
          <div className="flex flex-col gap-2">
            <button
              type="submit"
              className="w-full py-2.5 text-sm font-medium text-white bg-[#111111] rounded-lg hover:bg-neutral-800 transition-colors cursor-pointer"
            >
              {t.dashboard.pinUnlock}
            </button>
            <button
              type="button"
              onClick={onExitDashboard}
              className="w-full py-2 text-xs font-medium text-neutral-500 hover:text-[#111111] cursor-pointer"
            >
              {t.dashboard.backToStore}
            </button>
          </div>
        </form>
      </div>
    );
  }

  const handleToggleSold = (product: Product) => {
    const nextStatus: ItemStatus = product.status === 'sold' ? 'available' : 'sold';
    onSetStatus(product.id, nextStatus);
    if (nextStatus === 'sold' && product.fbMarketplace.posted) {
      setSoldFbReminder(getLocalizedTitle(product, lang));
    }
  };

  const handleAddCategorySubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!newCategoryEn.trim() && !newCategoryEs.trim()) {
      setCategoryError(t.categoriesTab.validationRequired);
      return;
    }
    const created = onCreateCategory(newCategoryEn, newCategoryEs);
    if (!created) {
      setCategoryError(t.categoriesTab.duplicateError);
      return;
    }
    setNewCategoryEn('');
    setNewCategoryEs('');
    setCategoryError('');
  };

  const handleSaveSettings = (e: FormEvent) => {
    e.preventDefault();
    onUpdateSettings({
      ...draftSettings,
      sellerPin: draftSettings.sellerPin.trim() || settings.sellerPin || '021003',
    });
    setDraftSettings((prev) => ({ ...prev, sellerPin: '' }));
    setSettingsSaved(true);
    setTimeout(() => setSettingsSaved(false), 2500);
  };

  const handleImportFile = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const ok = onImportBackup(String(reader.result || ''));
      setImportFeedback(ok ? 'ok' : 'err');
      setTimeout(() => setImportFeedback(null), 3500);
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const navItems: { id: DashboardTab; label: string; icon: typeof Package; count?: number }[] = [
    { id: 'inventory', label: t.dashboard.navInventory, icon: Package, count: products.length },
    {
      id: 'categories',
      label: t.dashboard.navCategories,
      icon: FolderPlus,
      count: categories.length,
    },
    {
      id: 'marketplace',
      label: t.dashboard.navMarketplace,
      icon: Share2,
      count: pendingFbItems.length > 0 ? pendingFbItems.length : undefined,
    },
    {
      id: 'orders',
      label: t.dashboard.navOrders,
      icon: Inbox,
      count: pendingOrdersCount > 0 ? pendingOrdersCount : undefined,
    },
    { id: 'settings', label: t.dashboard.navSettings, icon: Settings },
  ];

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-[#FAFAFA] text-[#111111]">
      <div className="max-w-[1240px] mx-auto px-4 sm:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left Sidebar */}
          <aside className="lg:col-span-3 lg:sticky lg:top-28">
            <div className="pb-4 mb-4 border-b border-neutral-200 hidden lg:block">
              <h1 className="font-display text-xl text-[#111111]">{t.dashboard.title}</h1>
              <p className="text-xs text-neutral-500 mt-0.5">
                {settings.storeName} · {settings.city}
              </p>
            </div>

            <nav
              aria-label="Dashboard sections"
              className="flex lg:flex-col gap-1 overflow-x-auto pb-2 lg:pb-0"
            >
              {navItems.map((item) => {
                const Icon = item.icon;
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setActiveTab(item.id);
                      if (item.id === 'settings') {
                        setDraftSettings({ ...settings, sellerPin: '' });
                      }
                    }}
                    className={`flex items-center justify-between gap-3 px-3.5 py-2.5 text-sm font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      active
                        ? 'bg-white text-[#111111] border border-neutral-200 shadow-2xs'
                        : 'text-neutral-600 hover:text-[#111111] hover:bg-neutral-200/50 border border-transparent'
                    }`}
                  >
                    <span className="inline-flex items-center gap-2.5">
                      <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span>{item.label}</span>
                    </span>
                    {typeof item.count === 'number' && (
                      <span className="font-mono-num text-xs text-neutral-500">{item.count}</span>
                    )}
                  </button>
                );
              })}
            </nav>

            <div className="mt-4 lg:mt-6 pt-3 lg:pt-5 border-t border-neutral-200">
              <button
                type="button"
                onClick={onLock}
                className="w-full inline-flex items-center justify-center gap-2 px-3.5 py-2 text-xs font-medium text-neutral-600 bg-white border border-neutral-200 rounded-lg hover:text-[#111111] hover:border-neutral-400 transition-colors cursor-pointer"
              >
                <Lock className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{t.dashboard.lockPanel}</span>
              </button>
            </div>
          </aside>

          {/* Main Workspace Canvas */}
          <main className="lg:col-span-9 min-w-0">
            {/* TAB 1: INVENTORY */}
            {activeTab === 'inventory' && (
              <div className="space-y-6">
                {/* Clean 4-Metric KPI Strip */}
                <div className="grid grid-cols-2 sm:grid-cols-4 bg-white border border-neutral-200 rounded-xl divide-y sm:divide-y-0 sm:divide-x divide-neutral-200">
                  <div className="p-4 sm:p-5">
                    <p className="text-xs text-neutral-500">{t.dashboard.kpiAvailable}</p>
                    <p className="font-mono-num text-2xl font-medium text-[#111111] mt-1">
                      {stats.availableCount}
                    </p>
                  </div>
                  <div className="p-4 sm:p-5">
                    <p className="text-xs text-neutral-500">{t.dashboard.kpiSold}</p>
                    <p className="font-mono-num text-2xl font-medium text-[#111111] mt-1">
                      {stats.soldCount}
                    </p>
                  </div>
                  <div className="p-4 sm:p-5">
                    <p className="text-xs text-neutral-500">{t.dashboard.kpiActiveValue}</p>
                    <p className="font-mono-num text-2xl font-medium text-[#111111] mt-1">
                      {formatCurrency(stats.activeValue, settings.currency, lang)}
                    </p>
                  </div>
                  <div className="p-4 sm:p-5">
                    <p className="text-xs text-neutral-500">{t.dashboard.kpiFbListed}</p>
                    <p className="font-mono-num text-2xl font-medium text-[#1D4ED8] mt-1">
                      {stats.fbPostedCount}
                      <span className="text-sm text-neutral-400">/{products.length}</span>
                    </p>
                  </div>
                </div>

                {/* Facebook Sold Sync Reminder Banner */}
                {soldFbReminder && (
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 py-3.5 bg-white border border-neutral-300 rounded-xl">
                    <div className="text-xs text-neutral-700">
                      <span className="font-semibold text-[#111111]">
                        {t.dashboard.soldReminderTitle}
                      </span>{' '}
                      <span>
                        ({soldFbReminder}) — {t.dashboard.soldReminderBody}
                      </span>
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      <a
                        href={FB_MARKETPLACE_SELLING_URL}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-xs font-medium text-[#1D4ED8] hover:underline whitespace-nowrap"
                      >
                        <span>{t.dashboard.openFbSelling}</span>
                        <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                      </a>
                      <button
                        type="button"
                        onClick={() => setSoldFbReminder(null)}
                        className="text-xs text-neutral-500 hover:text-[#111111] cursor-pointer"
                      >
                        {t.dashboard.dismiss}
                      </button>
                    </div>
                  </div>
                )}

                {/* Toolbar */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="relative flex-1 max-w-sm">
                    <Search
                      className="w-4 h-4 text-neutral-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                      aria-hidden="true"
                    />
                    <input
                      type="search"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder={t.dashboard.searchInventory}
                      aria-label={t.dashboard.searchInventory}
                      className="w-full pl-10 pr-4 py-2 text-sm bg-white border border-neutral-200 rounded-lg focus:border-[#1D4ED8] focus:outline-none"
                    />
                  </div>

                  <div className="flex items-center gap-3">
                    <div className="inline-flex items-center p-1 bg-neutral-200/70 rounded-lg">
                      {(
                        [
                          ['all', t.dashboard.filterAll],
                          ['available', t.statuses.available],
                          ['reserved', t.statuses.reserved],
                          ['sold', t.statuses.sold],
                        ] as const
                      ).map(([key, label]) => (
                        <button
                          key={key}
                          type="button"
                          onClick={() => setStatusFilter(key)}
                          className={`px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                            statusFilter === key
                              ? 'bg-white text-[#111111] shadow-2xs'
                              : 'text-neutral-600 hover:text-[#111111]'
                          }`}
                        >
                          {label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* High-Density Inventory Table */}
                {products.length === 0 ? (
                  <div className="bg-white border border-neutral-200 rounded-xl p-12 text-center">
                    <h2 className="font-display text-xl text-[#111111] mb-2">
                      {t.dashboard.emptyInventoryTitle}
                    </h2>
                    <p className="text-sm text-neutral-500 max-w-md mx-auto mb-6">
                      {t.dashboard.emptyInventoryBody}
                    </p>
                    <button
                      type="button"
                      onClick={onAddNew}
                      className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-[#111111] rounded-lg hover:bg-neutral-800 transition-colors cursor-pointer"
                    >
                      <Plus className="w-4 h-4" aria-hidden="true" />
                      <span>{t.dashboard.addItem}</span>
                    </button>
                  </div>
                ) : (
                  <div className="bg-white border border-neutral-200 rounded-xl overflow-hidden">
                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse">
                        <thead>
                          <tr className="border-b border-neutral-200 bg-[#FAFAFA] text-xs font-medium text-neutral-500">
                            <th className="py-3 px-4">{t.dashboard.colItem}</th>
                            <th className="py-3 px-3 text-right">{t.dashboard.colPrice}</th>
                            <th className="py-3 px-3">{t.dashboard.colStatus}</th>
                            <th className="py-3 px-3">{t.dashboard.colFb}</th>
                            <th className="py-3 px-4 text-right">{t.dashboard.colActions}</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-neutral-200 text-sm">
                          {filteredInventory.map((item) => {
                            const title = getLocalizedTitle(item, lang);
                            const isSold = item.status === 'sold';
                            const isConfirmingDelete = confirmDeleteId === item.id;

                            return (
                              <tr
                                key={item.id}
                                className="hover:bg-neutral-50/80 transition-colors"
                              >
                                <td className="py-3.5 px-4">
                                  <div className="flex items-center gap-3.5 min-w-[220px]">
                                    <div className="w-14 h-11 rounded-md overflow-hidden bg-[#F1F1EE] border border-neutral-200 shrink-0">
                                      <ProductMedia
                                        src={item.images[0]}
                                        alt={title}
                                        className={isSold ? 'opacity-60 grayscale' : ''}
                                      />
                                    </div>
                                    <div className="min-w-0">
                                      <p className="font-medium text-[#111111] truncate max-w-[260px]">
                                        {title}
                                      </p>
                                      <p className="text-xs text-neutral-500 mt-0.5">
                                        {getCategoryLabel(item.category, categories, lang)} ·{' '}
                                        {t.conditions[item.condition]}
                                      </p>
                                    </div>
                                  </div>
                                </td>

                                <td className="py-3.5 px-3 text-right font-mono-num font-medium whitespace-nowrap">
                                  <span className={isSold ? 'text-neutral-400 line-through' : ''}>
                                    {formatCurrency(item.price, settings.currency, lang)}
                                  </span>
                                </td>

                                <td className="py-3.5 px-3 whitespace-nowrap">
                                  <span
                                    className={`text-xs font-medium ${
                                      item.status === 'available'
                                        ? 'text-emerald-700'
                                        : item.status === 'reserved'
                                          ? 'text-amber-700'
                                          : 'text-neutral-500'
                                    }`}
                                  >
                                    {t.statuses[item.status]}
                                  </span>
                                </td>

                                <td className="py-3.5 px-3 whitespace-nowrap">
                                  <button
                                    type="button"
                                    onClick={() => onOpenFbModal(item)}
                                    className={`inline-flex items-center gap-1.5 text-xs font-medium cursor-pointer hover:underline ${
                                      item.fbMarketplace.posted
                                        ? 'text-[#1D4ED8]'
                                        : 'text-neutral-600 hover:text-[#1D4ED8]'
                                    }`}
                                  >
                                    {item.fbMarketplace.posted ? (
                                      <>
                                        <Check className="w-3.5 h-3.5" aria-hidden="true" />
                                        <span>{t.dashboard.postedToFb}</span>
                                      </>
                                    ) : (
                                      <>
                                        <Share2 className="w-3.5 h-3.5" aria-hidden="true" />
                                        <span>{t.dashboard.postToFb}</span>
                                      </>
                                    )}
                                  </button>
                                </td>

                                <td className="py-3.5 px-4 text-right whitespace-nowrap">
                                  {isConfirmingDelete ? (
                                    <div className="inline-flex items-center gap-2">
                                      <button
                                        type="button"
                                        onClick={() => {
                                          onDeleteProduct(item.id);
                                          setConfirmDeleteId(null);
                                        }}
                                        className="px-2.5 py-1 text-xs font-medium text-white bg-red-600 rounded-md hover:bg-red-700 cursor-pointer"
                                      >
                                        {t.dashboard.confirmDelete}
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => setConfirmDeleteId(null)}
                                        className="px-2 py-1 text-xs text-neutral-600 hover:text-[#111111] cursor-pointer"
                                      >
                                        {t.dashboard.cancel}
                                      </button>
                                    </div>
                                  ) : (
                                    <div className="inline-flex items-center gap-1.5">
                                      <button
                                        type="button"
                                        onClick={() => handleToggleSold(item)}
                                        className={`px-2.5 py-1.5 text-xs font-medium rounded-md border transition-colors cursor-pointer ${
                                          isSold
                                            ? 'text-[#111111] bg-white border-neutral-300 hover:border-[#111111]'
                                            : 'text-neutral-700 bg-white border-neutral-200 hover:border-[#111111] hover:text-[#111111]'
                                        }`}
                                      >
                                        {isSold ? t.dashboard.markAvailable : t.dashboard.markSold}
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => onEditProduct(item)}
                                        aria-label={t.dashboard.edit}
                                        title={t.dashboard.edit}
                                        className="p-1.5 text-neutral-500 hover:text-[#111111] hover:bg-neutral-100 rounded-md transition-colors cursor-pointer"
                                      >
                                        <Edit3 className="w-4 h-4" aria-hidden="true" />
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => setConfirmDeleteId(item.id)}
                                        aria-label={t.dashboard.delete}
                                        title={t.dashboard.delete}
                                        className="p-1.5 text-neutral-400 hover:text-red-600 hover:bg-red-50 rounded-md transition-colors cursor-pointer"
                                      >
                                        <Trash2 className="w-4 h-4" aria-hidden="true" />
                                      </button>
                                    </div>
                                  )}
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* TAB 2: CATEGORIES MANAGER */}
            {activeTab === 'categories' && (
              <div className="space-y-6">
                <div>
                  <h2 className="font-display text-2xl text-[#111111]">
                    {t.categoriesTab.heading}
                  </h2>
                  <p className="text-sm text-neutral-500 mt-1 max-w-2xl">
                    {t.categoriesTab.subtitle}
                  </p>
                </div>

                {/* Create Category Form */}
                <form
                  onSubmit={handleAddCategorySubmit}
                  className="bg-white border border-neutral-200 rounded-xl p-6 space-y-4"
                >
                  <h3 className="text-sm font-semibold text-[#111111]">
                    {t.categoriesTab.addHeading}
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-medium text-neutral-700 mb-1">
                        {t.categoriesTab.labelEn}
                      </label>
                      <input
                        type="text"
                        value={newCategoryEn}
                        onChange={(e) => {
                          setNewCategoryEn(e.target.value);
                          setCategoryError('');
                        }}
                        placeholder={t.categoriesTab.labelEnPlaceholder}
                        className="w-full px-3.5 py-2 text-sm border border-neutral-300 rounded-lg focus:border-[#1D4ED8] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-neutral-700 mb-1">
                        {t.categoriesTab.labelEs}
                      </label>
                      <input
                        type="text"
                        value={newCategoryEs}
                        onChange={(e) => {
                          setNewCategoryEs(e.target.value);
                          setCategoryError('');
                        }}
                        placeholder={t.categoriesTab.labelEsPlaceholder}
                        className="w-full px-3.5 py-2 text-sm border border-neutral-300 rounded-lg focus:border-[#1D4ED8] focus:outline-none"
                      />
                    </div>
                  </div>
                  {categoryError && (
                    <p className="text-xs font-medium text-red-600">{categoryError}</p>
                  )}
                  <div>
                    <button
                      type="submit"
                      className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-[#111111] rounded-lg hover:bg-neutral-800 transition-colors cursor-pointer"
                    >
                      <Plus className="w-4 h-4" aria-hidden="true" />
                      <span>{t.categoriesTab.addButton}</span>
                    </button>
                  </div>
                </form>

                {/* Active Categories List */}
                <div className="bg-white border border-neutral-200 rounded-xl overflow-hidden">
                  <div className="px-5 py-4 border-b border-neutral-200 flex items-center justify-between">
                    <h3 className="text-sm font-semibold text-[#111111]">
                      {t.categoriesTab.listHeading}
                    </h3>
                    <span className="font-mono-num text-xs text-neutral-500">
                      {categories.length}
                    </span>
                  </div>
                  <div className="divide-y divide-neutral-200">
                    {categories.map((cat) => {
                      const count = products.filter((p) => p.category === cat.id).length;
                      return (
                        <div
                          key={cat.id}
                          className="px-5 py-3.5 flex items-center justify-between gap-4"
                        >
                          <div className="min-w-0">
                            <p className="text-sm font-medium text-[#111111]">
                              {cat.labelEn}
                              {cat.labelEs !== cat.labelEn && (
                                <span className="text-neutral-400 font-normal">
                                  {' '}
                                  · {cat.labelEs}
                                </span>
                              )}
                            </p>
                            <p className="text-xs text-neutral-500 font-mono-num mt-0.5">
                              {count} {t.categoriesTab.itemsCount}
                            </p>
                          </div>
                          {categories.length > 1 && (
                            <button
                              type="button"
                              onClick={() => onDeleteCategory(cat.id)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs text-neutral-500 hover:text-red-600 hover:bg-red-50 rounded-md transition-colors cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>{t.categoriesTab.deleteCategory}</span>
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {/* TAB 3: FACEBOOK MARKETPLACE HUB */}
            {activeTab === 'marketplace' && (
              <div className="space-y-8">
                <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                  <div>
                    <h2 className="font-display text-2xl text-[#111111]">
                      {t.marketplaceTab.heading}
                    </h2>
                    <p className="text-sm text-neutral-500 mt-1 max-w-2xl">
                      {t.marketplaceTab.subtitle}
                    </p>
                  </div>
                  <div className="flex items-center gap-2.5 shrink-0">
                    <a
                      href={FB_MARKETPLACE_CREATE_URL}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-[#1D4ED8] rounded-lg hover:bg-blue-700 transition-colors whitespace-nowrap"
                    >
                      <span>{t.marketplaceTab.openFbCreate}</span>
                      <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                    </a>
                    <a
                      href={FB_MARKETPLACE_SELLING_URL}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[#111111] bg-white border border-neutral-300 rounded-lg hover:border-[#111111] transition-colors whitespace-nowrap"
                    >
                      <span>{t.marketplaceTab.openFbSelling}</span>
                      <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                    </a>
                  </div>
                </div>

                {/* Private Chrome Autofill Extension Card */}
                <div className="bg-white border border-neutral-200 rounded-xl p-6 space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                    <div className="flex items-start gap-3 max-w-2xl">
                      <Puzzle className="w-5 h-5 text-[#1D4ED8] shrink-0 mt-0.5" aria-hidden="true" />
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-sm font-semibold text-[#111111]">
                            {t.marketplaceTab.extHeading}
                          </h3>
                          <span aria-hidden="true" className="text-neutral-300">
                            ·
                          </span>
                          <span
                            className={`text-xs font-medium ${
                              ext.installed ? 'text-emerald-700' : 'text-neutral-500'
                            }`}
                          >
                            {ext.installed
                              ? `${t.marketplaceTab.extConnectedStatus} (v${ext.extensionVersion})`
                              : t.marketplaceTab.extNotInstalledStatus}
                          </span>
                        </div>
                        <p className="text-xs text-neutral-600 mt-1 leading-relaxed">
                          {t.marketplaceTab.extBody}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={downloadMercatoExtensionZip}
                        className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-[#1D4ED8] rounded-lg hover:bg-blue-700 transition-colors cursor-pointer whitespace-nowrap"
                      >
                        <Download className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>{t.fbModal.downloadExtensionBtn}</span>
                      </button>
                      <button
                        type="button"
                        onClick={ext.pingExtension}
                        aria-label={t.fbModal.recheckExtension}
                        title={t.fbModal.recheckExtension}
                        className="p-2 text-neutral-600 bg-white border border-neutral-300 rounded-lg hover:border-[#111111] transition-colors cursor-pointer"
                      >
                        <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </div>

                  {!ext.installed && (
                    <ol className="pt-3 border-t border-neutral-200 grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-neutral-600">
                      <li>{t.marketplaceTab.extStep1}</li>
                      <li>{t.marketplaceTab.extStep2}</li>
                      <li>{t.marketplaceTab.extStep3}</li>
                      <li>{t.marketplaceTab.extStep4}</li>
                    </ol>
                  )}
                </div>

                {/* Pending FB Postings */}
                <div className="bg-white border border-neutral-200 rounded-xl overflow-hidden">
                  <div className="px-5 py-4 border-b border-neutral-200 flex items-center justify-between">
                    <h3 className="text-sm font-semibold text-[#111111]">
                      {t.marketplaceTab.pendingHeading}
                    </h3>
                    <span className="font-mono-num text-xs text-neutral-500">
                      {pendingFbItems.length}
                    </span>
                  </div>
                  {pendingFbItems.length === 0 ? (
                    <p className="p-6 text-sm text-neutral-500">{t.marketplaceTab.noPending}</p>
                  ) : (
                    <div className="divide-y divide-neutral-200">
                      {pendingFbItems.map((item) => {
                        const title = getLocalizedTitle(item, lang);
                        return (
                          <div
                            key={item.id}
                            className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                          >
                            <div className="flex items-center gap-3.5 min-w-0">
                              <div className="w-14 h-11 rounded-md overflow-hidden bg-[#F1F1EE] border border-neutral-200 shrink-0">
                                <ProductMedia src={item.images[0]} alt={title} />
                              </div>
                              <div className="min-w-0">
                                <p className="text-sm font-medium text-[#111111] truncate">
                                  {title}
                                </p>
                                <p className="text-xs text-neutral-500 font-mono-num mt-0.5">
                                  {formatCurrency(item.price, settings.currency, lang)} ·{' '}
                                  {getCategoryLabel(item.category, categories, lang)}
                                </p>
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() => onOpenFbModal(item)}
                              className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-[#1D4ED8] rounded-lg hover:bg-blue-700 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                            >
                              <Share2 className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>{t.marketplaceTab.publishNow}</span>
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Already Posted Items */}
                <div className="bg-white border border-neutral-200 rounded-xl overflow-hidden">
                  <div className="px-5 py-4 border-b border-neutral-200 flex items-center justify-between">
                    <h3 className="text-sm font-semibold text-[#111111]">
                      {t.marketplaceTab.postedHeading}
                    </h3>
                    <span className="font-mono-num text-xs text-neutral-500">
                      {postedFbItems.length}
                    </span>
                  </div>
                  {postedFbItems.length === 0 ? (
                    <p className="p-6 text-sm text-neutral-500">{t.marketplaceTab.noPosted}</p>
                  ) : (
                    <div className="divide-y divide-neutral-200">
                      {postedFbItems.map((item) => {
                        const title = getLocalizedTitle(item, lang);
                        return (
                          <div
                            key={item.id}
                            className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                          >
                            <div className="flex items-center gap-3.5 min-w-0">
                              <div className="w-14 h-11 rounded-md overflow-hidden bg-[#F1F1EE] border border-neutral-200 shrink-0">
                                <ProductMedia src={item.images[0]} alt={title} />
                              </div>
                              <div className="min-w-0">
                                <p className="text-sm font-medium text-[#111111] truncate">
                                  {title}
                                </p>
                                <p className="text-xs text-neutral-500 mt-0.5">
                                  <span className="font-mono-num">
                                    {formatCurrency(item.price, settings.currency, lang)}
                                  </span>{' '}
                                  · {t.statuses[item.status]}
                                </p>
                              </div>
                            </div>
                            <div className="flex items-center gap-2 shrink-0">
                              {item.fbMarketplace.listingUrl && (
                                <a
                                  href={item.fbMarketplace.listingUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-[#1D4ED8] border border-blue-200 rounded-md hover:bg-blue-50 whitespace-nowrap"
                                >
                                  <span>{t.marketplaceTab.viewListing}</span>
                                  <ExternalLink className="w-3 h-3" aria-hidden="true" />
                                </a>
                              )}
                              <button
                                type="button"
                                onClick={() => onOpenFbModal(item)}
                                className="px-3 py-1.5 text-xs font-medium text-neutral-700 bg-white border border-neutral-300 rounded-md hover:border-[#111111] cursor-pointer whitespace-nowrap"
                              >
                                {t.dashboard.edit}
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Meta Commerce Bulk CSV Feed */}
                <div className="bg-white border border-neutral-200 rounded-xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-5">
                  <div className="max-w-xl">
                    <h3 className="text-sm font-semibold text-[#111111]">
                      {t.marketplaceTab.catalogFeedHeading}
                    </h3>
                    <p className="text-xs text-neutral-600 mt-1 leading-relaxed">
                      {t.marketplaceTab.catalogFeedBody}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => downloadMetaCommerceCsv(products, settings, categories)}
                    className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-medium text-[#111111] bg-white border border-neutral-300 rounded-lg hover:bg-[#111111] hover:text-white hover:border-[#111111] transition-colors cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <Download className="w-4 h-4" aria-hidden="true" />
                    <span>{t.marketplaceTab.downloadCsv}</span>
                  </button>
                </div>
              </div>
            )}

            {/* TAB 4: ORDERS & INQUIRIES */}
            {activeTab === 'orders' && (
              <div className="space-y-6">
                <div>
                  <h2 className="font-display text-2xl text-[#111111]">{t.ordersTab.heading}</h2>
                  <p className="text-sm text-neutral-500 mt-1">{t.ordersTab.subtitle}</p>
                </div>

                {orders.length === 0 ? (
                  <div className="bg-white border border-neutral-200 rounded-xl p-12 text-center">
                    <Inbox className="w-8 h-8 text-neutral-300 mx-auto mb-3" aria-hidden="true" />
                    <h3 className="font-display text-lg text-[#111111] mb-1">
                      {t.ordersTab.emptyTitle}
                    </h3>
                    <p className="text-sm text-neutral-500 max-w-md mx-auto">
                      {t.ordersTab.emptyBody}
                    </p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {orders.map((order) => (
                      <div
                        key={order.id}
                        className="bg-white border border-neutral-200 rounded-xl p-5 space-y-4"
                      >
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-neutral-200">
                          <div className="flex flex-wrap items-center gap-2 text-xs text-neutral-500">
                            <span className="font-mono-num font-semibold text-[#111111]">
                              {order.orderNumber}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span className="font-medium text-[#111111]">{order.buyerName}</span>
                            <span aria-hidden="true">·</span>
                            <span className="font-mono-num">{order.buyerPhone}</span>
                            <span aria-hidden="true">·</span>
                            <span>
                              {order.deliveryMethod === 'pickup'
                                ? t.ordersTab.pickup
                                : t.ordersTab.delivery}
                            </span>
                          </div>
                          <span
                            className={`text-xs font-medium ${
                              order.status === 'completed' ? 'text-emerald-700' : 'text-amber-700'
                            }`}
                          >
                            {order.status === 'completed'
                              ? t.ordersTab.statusCompleted
                              : t.ordersTab.statusPending}
                          </span>
                        </div>

                        <div className="space-y-2">
                          {order.items.map((item) => (
                            <div
                              key={item.productId}
                              className="flex items-center justify-between text-sm"
                            >
                              <span className="text-neutral-700">
                                {lang === 'es'
                                  ? item.titleEs || item.titleEn
                                  : item.titleEn || item.titleEs}
                              </span>
                              <span className="font-mono-num text-[#111111]">
                                {formatCurrency(item.price, settings.currency, lang)}
                              </span>
                            </div>
                          ))}
                          {order.notes && (
                            <p className="text-xs text-neutral-500 pt-1">“{order.notes}”</p>
                          )}
                        </div>

                        <div className="pt-3 border-t border-neutral-200 flex flex-wrap items-center justify-between gap-3">
                          <span className="font-mono-num text-sm font-semibold text-[#111111]">
                            {formatCurrency(order.total, settings.currency, lang)}
                          </span>
                          <div className="flex flex-wrap items-center gap-2">
                            <a
                              href={buildWhatsAppUrl(
                                order.buyerPhone,
                                lang === 'es'
                                  ? `Hola ${order.buyerName}, recibí tu apartado ${order.orderNumber} en ${settings.storeName}.`
                                  : `Hi ${order.buyerName}, I received your reservation ${order.orderNumber} on ${settings.storeName}.`
                              )}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#111111] bg-white border border-neutral-300 rounded-md hover:border-[#111111]"
                            >
                              <MessageCircle className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>{t.ordersTab.replyWhatsapp}</span>
                            </a>
                            {order.status !== 'completed' && (
                              <button
                                type="button"
                                onClick={() => onCompleteOrder(order.id)}
                                className="px-3 py-1.5 text-xs font-medium text-white bg-[#111111] rounded-md hover:bg-neutral-800 cursor-pointer"
                              >
                                {t.ordersTab.completeAndSell}
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => onDeleteOrder(order.id)}
                              className="p-1.5 text-neutral-400 hover:text-red-600 cursor-pointer"
                              aria-label={t.ordersTab.deleteOrder}
                            >
                              <Trash2 className="w-4 h-4" aria-hidden="true" />
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* TAB 5: SETTINGS & BACKUP */}
            {activeTab === 'settings' && (
              <div className="space-y-8">
                <div>
                  <h2 className="font-display text-2xl text-[#111111]">{t.settingsTab.heading}</h2>
                  <p className="text-sm text-neutral-500 mt-1">{t.settingsTab.subtitle}</p>
                </div>

                <form
                  onSubmit={handleSaveSettings}
                  className="bg-white border border-neutral-200 rounded-xl p-6 space-y-5"
                >
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-medium text-neutral-700 mb-1">
                        {t.settingsTab.storeName}
                      </label>
                      <input
                        type="text"
                        required
                        value={draftSettings.storeName}
                        onChange={(e) =>
                          setDraftSettings({ ...draftSettings, storeName: e.target.value })
                        }
                        className="w-full px-3.5 py-2 text-sm border border-neutral-300 rounded-lg focus:border-[#1D4ED8] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-neutral-700 mb-1">
                        {t.settingsTab.sellerName}
                      </label>
                      <input
                        type="text"
                        value={draftSettings.sellerName}
                        onChange={(e) =>
                          setDraftSettings({ ...draftSettings, sellerName: e.target.value })
                        }
                        className="w-full px-3.5 py-2 text-sm border border-neutral-300 rounded-lg focus:border-[#1D4ED8] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-neutral-700 mb-1">
                        {t.settingsTab.city}
                      </label>
                      <input
                        type="text"
                        value={draftSettings.city}
                        onChange={(e) =>
                          setDraftSettings({ ...draftSettings, city: e.target.value })
                        }
                        className="w-full px-3.5 py-2 text-sm border border-neutral-300 rounded-lg focus:border-[#1D4ED8] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-neutral-700 mb-1">
                        {t.settingsTab.currency}
                      </label>
                      <select
                        value={draftSettings.currency}
                        onChange={(e) =>
                          setDraftSettings({
                            ...draftSettings,
                            currency: e.target.value as CurrencyCode,
                          })
                        }
                        className="w-full px-3.5 py-2 text-sm border border-neutral-300 rounded-lg focus:border-[#1D4ED8] focus:outline-none bg-white"
                      >
                        {CURRENCIES.map((c) => (
                          <option key={c} value={c}>
                            {c === 'CRC' ? 'CRC (₡)' : c}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-neutral-700 mb-1">
                        {t.settingsTab.whatsappPhone}
                      </label>
                      <input
                        type="text"
                        value={draftSettings.whatsappPhone}
                        onChange={(e) =>
                          setDraftSettings({ ...draftSettings, whatsappPhone: e.target.value })
                        }
                        className="w-full px-3.5 py-2 text-sm font-mono-num border border-neutral-300 rounded-lg focus:border-[#1D4ED8] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-neutral-700 mb-1">
                        {t.settingsTab.contactEmail}
                      </label>
                      <input
                        type="email"
                        value={draftSettings.contactEmail}
                        onChange={(e) =>
                          setDraftSettings({ ...draftSettings, contactEmail: e.target.value })
                        }
                        className="w-full px-3.5 py-2 text-sm border border-neutral-300 rounded-lg focus:border-[#1D4ED8] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-neutral-700 mb-1">
                        {t.settingsTab.taglineEn}
                      </label>
                      <input
                        type="text"
                        value={draftSettings.taglineEn}
                        onChange={(e) =>
                          setDraftSettings({ ...draftSettings, taglineEn: e.target.value })
                        }
                        className="w-full px-3.5 py-2 text-sm border border-neutral-300 rounded-lg focus:border-[#1D4ED8] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-neutral-700 mb-1">
                        {t.settingsTab.taglineEs}
                      </label>
                      <input
                        type="text"
                        value={draftSettings.taglineEs}
                        onChange={(e) =>
                          setDraftSettings({ ...draftSettings, taglineEs: e.target.value })
                        }
                        className="w-full px-3.5 py-2 text-sm border border-neutral-300 rounded-lg focus:border-[#1D4ED8] focus:outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-neutral-700 mb-1">
                      {t.settingsTab.sellerPin}
                    </label>
                    <input
                      type="password"
                      autoComplete="new-password"
                      value={draftSettings.sellerPin}
                      onChange={(e) =>
                        setDraftSettings({ ...draftSettings, sellerPin: e.target.value })
                      }
                      placeholder={t.settingsTab.sellerPinPlaceholder}
                      className="w-full sm:w-72 px-3.5 py-2 text-sm font-mono-num border border-neutral-300 rounded-lg focus:border-[#1D4ED8] focus:outline-none"
                    />
                  </div>

                  <label className="flex items-center gap-2.5 text-sm text-neutral-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={draftSettings.autoOpenFbOnPublish}
                      onChange={(e) =>
                        setDraftSettings({
                          ...draftSettings,
                          autoOpenFbOnPublish: e.target.checked,
                        })
                      }
                      className="w-4 h-4 rounded accent-[#1D4ED8]"
                    />
                    <span>{t.settingsTab.autoOpenFb}</span>
                  </label>

                  <div className="pt-3 border-t border-neutral-200 flex items-center gap-4">
                    <button
                      type="submit"
                      className="px-5 py-2.5 text-sm font-medium text-white bg-[#111111] rounded-lg hover:bg-neutral-800 transition-colors cursor-pointer"
                    >
                      {t.settingsTab.saveSettings}
                    </button>
                    {settingsSaved && (
                      <span className="text-xs font-medium text-emerald-700 inline-flex items-center gap-1">
                        <Check className="w-4 h-4" aria-hidden="true" />
                        {t.settingsTab.savedNotice}
                      </span>
                    )}
                  </div>
                </form>

                {/* Backup & Portability Section */}
                <div className="bg-white border border-neutral-200 rounded-xl p-6 space-y-4">
                  <div>
                    <h3 className="text-sm font-semibold text-[#111111]">
                      {t.settingsTab.backupHeading}
                    </h3>
                    <p className="text-xs text-neutral-600 mt-1 leading-relaxed max-w-2xl">
                      {t.settingsTab.backupBody}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-3 pt-1">
                    <button
                      type="button"
                      onClick={onExportBackup}
                      className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-[#111111] bg-white border border-neutral-300 rounded-lg hover:border-[#111111] cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{t.settingsTab.exportBackup}</span>
                    </button>

                    <label className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-[#111111] bg-white border border-neutral-300 rounded-lg hover:border-[#111111] cursor-pointer">
                      <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{t.settingsTab.importBackup}</span>
                      <input
                        type="file"
                        accept="application/json"
                        onChange={handleImportFile}
                        className="sr-only"
                      />
                    </label>

                    {confirmReset ? (
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            onResetDemo();
                            setConfirmReset(false);
                          }}
                          className="px-3.5 py-2 text-xs font-medium text-white bg-red-600 rounded-lg hover:bg-red-700 cursor-pointer"
                        >
                          {t.settingsTab.confirmReset}
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmReset(false)}
                          className="px-2.5 py-2 text-xs text-neutral-600 hover:text-[#111111] cursor-pointer"
                        >
                          {t.dashboard.cancel}
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmReset(true)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-neutral-500 hover:text-red-600 cursor-pointer"
                      >
                        <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>{t.settingsTab.resetDemo}</span>
                      </button>
                    )}
                  </div>

                  {importFeedback === 'ok' && (
                    <p className="text-xs font-medium text-emerald-700">
                      {t.settingsTab.importSuccess}
                    </p>
                  )}
                  {importFeedback === 'err' && (
                    <p className="text-xs font-medium text-red-600">{t.settingsTab.importError}</p>
                  )}
                </div>
              </div>
            )}
          </main>
        </div>
      </div>
    </div>
  );
}
