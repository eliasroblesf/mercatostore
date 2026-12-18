import { useEffect, useState } from 'react';
import { Check, Copy, Download, ExternalLink, Puzzle, RefreshCw, X, Zap } from 'lucide-react';
import { useExtensionBridge } from '../hooks/useExtensionBridge';
import { getTranslations } from '../i18n/translations';
import { CategoryItem, Language, Product, StoreSettings } from '../types/store';
import { downloadMercatoExtensionZip, resolveImagesToDataUrls } from '../utils/chromeExtension';
import {
  buildFacebookMarketplaceListing,
  copyTextToClipboard,
  downloadImageAsset,
  FB_MARKETPLACE_CREATE_URL,
  formatCurrency,
} from '../utils/marketplace';
import { ProductMedia } from './ProductMedia';

interface FacebookMarketplaceModalProps {
  product: Product | null;
  categories: CategoryItem[];
  settings: StoreSettings;
  lang: Language;
  onClose: () => void;
  onMarkPosted: (productId: string, listingUrl?: string) => void;
}

export function FacebookMarketplaceModal({
  product,
  categories,
  settings,
  lang,
  onClose,
  onMarkPosted,
}: FacebookMarketplaceModalProps) {
  const t = getTranslations(lang);
  const ext = useExtensionBridge();
  const [formatLang, setFormatLang] = useState<'en' | 'es' | 'both'>(lang);
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const [fbUrlInput, setFbUrlInput] = useState('');
  const [autofillState, setAutofillState] = useState<'idle' | 'sending' | 'sent'>('idle');

  useEffect(() => {
    if (!product) return;
    setFormatLang(lang);
    setCopiedField(null);
    setAutofillState('idle');
    setFbUrlInput(product.fbMarketplace.listingUrl || '');
    ext.pingExtension();
  }, [product, lang, ext.pingExtension]);

  if (!product) return null;

  const listing = buildFacebookMarketplaceListing(product, settings, categories, formatLang);
  const downloadableImages = product.images.filter((img) => !img.startsWith('builtin:'));

  const handleCopy = async (fieldKey: string, text: string) => {
    const ok = await copyTextToClipboard(text);
    if (ok) {
      setCopiedField(fieldKey);
      setTimeout(() => setCopiedField((prev) => (prev === fieldKey ? null : prev)), 2200);
    }
  };

  const handleOneClickAutofill = async () => {
    setAutofillState('sending');
    const dataImages = await resolveImagesToDataUrls(product.images);
    ext.sendToFacebookAutofill({
      title: listing.title,
      price: listing.priceText,
      fbCategory: listing.fbCategory,
      fbCondition: listing.fbCondition,
      location: listing.location,
      description: listing.description,
      images: dataImages,
    });
    setAutofillState('sent');
    setTimeout(() => setAutofillState('idle'), 4500);
  };

  const handleMarkPosted = () => {
    onMarkPosted(product.id, fbUrlInput);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-black/50 backdrop-blur-[2px]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={t.fbModal.title}
    >
      <div
        className="w-full max-w-2xl max-h-[92vh] flex flex-col bg-white rounded-2xl border border-neutral-200 shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 py-5 border-b border-neutral-200 flex items-start justify-between gap-4">
          <div>
            <h2 className="font-display text-xl text-[#111111]">{t.fbModal.title}</h2>
            <p className="text-xs text-neutral-500 mt-1">{t.fbModal.subtitle}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.pdp.close}
            className="w-9 h-9 flex items-center justify-center rounded-lg text-neutral-500 hover:text-[#111111] hover:bg-neutral-100 transition-colors cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-6 py-6 space-y-6">
          {/* Language format selector */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs font-medium text-neutral-600">{t.fbModal.listingLang}</span>
            <div className="inline-flex items-center p-1 bg-neutral-100 rounded-lg">
              {(
                [
                  ['en', t.fbModal.langEn],
                  ['es', t.fbModal.langEs],
                  ['both', t.fbModal.langBoth],
                ] as const
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setFormatLang(key)}
                  className={`px-3 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                    formatLang === key
                      ? 'bg-white text-[#111111] shadow-xs'
                      : 'text-neutral-600 hover:text-[#111111]'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          {/* Chrome Extension Zero-Copy-Paste Action Box */}
          {ext.installed ? (
            <div className="p-4 rounded-xl bg-[#F5F7FF] border border-blue-200 space-y-3">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="inline-flex items-center gap-1.5 font-medium text-emerald-700">
                  <Check className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{t.fbModal.extensionConnected}</span>
                </span>
                <span className="font-mono-num text-neutral-500">v{ext.extensionVersion}</span>
              </div>
              <button
                type="button"
                onClick={() => void handleOneClickAutofill()}
                disabled={autofillState === 'sending'}
                className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-medium text-white bg-[#1D4ED8] rounded-lg hover:bg-blue-700 disabled:opacity-60 transition-colors cursor-pointer"
              >
                <Zap className="w-4 h-4" aria-hidden="true" />
                <span>
                  {autofillState === 'sending'
                    ? t.fbModal.autofillLaunching
                    : t.fbModal.autofillBtn}
                </span>
              </button>
              <p className="text-xs text-neutral-600">
                {autofillState === 'sent' ? t.fbModal.autofillSent : t.fbModal.autofillHelper}
              </p>
            </div>
          ) : (
            <div className="p-4 rounded-xl bg-[#FAFAFA] border border-neutral-200 space-y-3">
              <div className="flex items-start gap-3">
                <Puzzle className="w-5 h-5 text-[#1D4ED8] shrink-0 mt-0.5" aria-hidden="true" />
                <div className="min-w-0">
                  <h3 className="text-sm font-semibold text-[#111111]">
                    {t.fbModal.extensionNotDetectedTitle}
                  </h3>
                  <p className="text-xs text-neutral-600 mt-0.5 leading-relaxed">
                    {t.fbModal.extensionNotDetectedBody}
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={downloadMercatoExtensionZip}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-[#1D4ED8] rounded-lg hover:bg-blue-700 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Download className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{t.fbModal.downloadExtensionBtn}</span>
                </button>
                <button
                  type="button"
                  onClick={ext.pingExtension}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-neutral-700 bg-white border border-neutral-300 rounded-lg hover:border-[#111111] transition-colors cursor-pointer whitespace-nowrap"
                >
                  <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{t.fbModal.recheckExtension}</span>
                </button>
              </div>
            </div>
          )}

          {/* Formatted Listing Preview & Fallback Copy Fields */}
          <div className="border border-neutral-200 rounded-xl divide-y divide-neutral-200 bg-[#FAFAFA]">
            {/* Title */}
            <div className="p-3.5 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-[11px] font-medium text-neutral-500">{t.fbModal.fieldTitle}</p>
                <p className="text-sm font-medium text-[#111111] truncate">{listing.title}</p>
              </div>
              <button
                type="button"
                onClick={() => handleCopy('title', listing.title)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#111111] bg-white border border-neutral-300 rounded-md hover:border-[#111111] transition-colors shrink-0 cursor-pointer"
              >
                {copiedField === 'title' ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-700" aria-hidden="true" />
                    <span>{t.fbModal.copied}</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{t.fbModal.copy}</span>
                  </>
                )}
              </button>
            </div>

            {/* Price, Category, Condition Row */}
            <div className="p-3.5 grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="flex items-center justify-between sm:block">
                <div>
                  <p className="text-[11px] font-medium text-neutral-500">{t.fbModal.fieldPrice}</p>
                  <p className="text-sm font-mono-num font-medium text-[#111111]">
                    {formatCurrency(product.price, settings.currency, lang)}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleCopy('price', listing.priceText)}
                  className="sm:mt-1.5 text-xs text-[#1D4ED8] hover:underline cursor-pointer"
                >
                  {copiedField === 'price' ? t.fbModal.copied : t.fbModal.copy}
                </button>
              </div>

              <div>
                <p className="text-[11px] font-medium text-neutral-500">{t.fbModal.fieldCategory}</p>
                <p className="text-xs font-medium text-neutral-800 mt-0.5">{listing.fbCategory}</p>
              </div>

              <div>
                <p className="text-[11px] font-medium text-neutral-500">{t.fbModal.fieldCondition}</p>
                <p className="text-xs font-medium text-neutral-800 mt-0.5">{listing.fbCondition}</p>
              </div>
            </div>

            {/* Description */}
            <div className="p-3.5">
              <div className="flex items-center justify-between gap-2 mb-2">
                <p className="text-[11px] font-medium text-neutral-500">
                  {t.fbModal.fieldDescription}
                </p>
                <button
                  type="button"
                  onClick={() => handleCopy('description', listing.description)}
                  className="inline-flex items-center gap-1.5 px-3 py-1 text-xs font-medium text-[#111111] bg-white border border-neutral-300 rounded-md hover:border-[#111111] transition-colors cursor-pointer"
                >
                  {copiedField === 'description' ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-700" aria-hidden="true" />
                      <span>{t.fbModal.copied}</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{t.fbModal.copy}</span>
                    </>
                  )}
                </button>
              </div>
              <pre className="text-xs font-sans text-neutral-700 whitespace-pre-wrap bg-white border border-neutral-200 rounded-lg p-3 max-h-36 overflow-y-auto leading-relaxed">
                {listing.description}
              </pre>
            </div>
          </div>

          {/* Photo Quick Downloads */}
          {downloadableImages.length > 0 && (
            <div>
              <p className="text-xs font-medium text-neutral-600 mb-2.5">{t.fbModal.photosReady}</p>
              <div className="flex items-center gap-3 overflow-x-auto pb-1">
                {downloadableImages.map((src, idx) => (
                  <div
                    key={`${src.slice(0, 20)}-${idx}`}
                    className="w-28 shrink-0 border border-neutral-200 rounded-lg overflow-hidden bg-white"
                  >
                    <div className="aspect-[4/3] bg-[#F1F1EE]">
                      <ProductMedia src={src} alt={`${listing.title} ${idx + 1}`} />
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        void downloadImageAsset(src, `${product.id}-photo-${idx + 1}.jpg`)
                      }
                      className="w-full py-1.5 px-2 text-[11px] font-medium text-neutral-700 hover:bg-neutral-50 inline-flex items-center justify-center gap-1 cursor-pointer border-t border-neutral-200"
                    >
                      <Download className="w-3 h-3" aria-hidden="true" />
                      <span>{t.fbModal.downloadPhoto}</span>
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Fallback Manual Launch (always available for mobile/non-Chrome) */}
          {!ext.installed && (
            <div className="space-y-2">
              <a
                href={FB_MARKETPLACE_CREATE_URL}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => {
                  void handleCopy('full', listing.description);
                }}
                className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-medium text-white bg-[#111111] rounded-lg hover:bg-neutral-800 transition-colors"
              >
                <span>{t.fbModal.primaryLaunch}</span>
                <ExternalLink className="w-4 h-4" aria-hidden="true" />
              </a>
              <p className="text-xs text-neutral-500 text-center">{t.fbModal.launchHelper}</p>
            </div>
          )}

          {/* Track Posted Status */}
          <div className="pt-5 border-t border-neutral-200 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-semibold text-neutral-700">
                {t.fbModal.alreadyPostedHeading}
              </h3>
              {product.fbMarketplace.posted && (
                <span className="text-xs font-medium text-emerald-700 inline-flex items-center gap-1">
                  <Check className="w-3.5 h-3.5" aria-hidden="true" />
                  {t.fbModal.postedStatus}
                </span>
              )}
            </div>
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="url"
                value={fbUrlInput}
                onChange={(e) => setFbUrlInput(e.target.value)}
                placeholder={t.fbModal.fbUrlPlaceholder}
                className="flex-1 px-3.5 py-2 text-xs bg-white border border-neutral-300 rounded-lg focus:border-[#1D4ED8] focus:outline-none"
              />
              <button
                type="button"
                onClick={handleMarkPosted}
                className="px-4 py-2 text-xs font-medium text-white bg-[#111111] rounded-lg hover:bg-neutral-800 transition-colors cursor-pointer whitespace-nowrap"
              >
                {product.fbMarketplace.posted ? t.fbModal.updatePosted : t.fbModal.markAsPosted}
              </button>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-neutral-200 bg-[#FAFAFA] flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-sm font-medium text-neutral-700 hover:text-[#111111] cursor-pointer"
          >
            {t.fbModal.closeDone}
          </button>
        </div>
      </div>
    </div>
  );
}
