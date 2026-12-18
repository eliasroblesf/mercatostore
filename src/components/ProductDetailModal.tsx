import { useEffect, useState } from 'react';
import { Check, Link2, MessageCircle, ShoppingBag, X } from 'lucide-react';
import { getTranslations } from '../i18n/translations';
import { CategoryItem, Language, Product, StoreSettings } from '../types/store';
import {
  buildItemShareUrl,
  copyTextToClipboard,
  formatCurrency,
  getCategoryLabel,
  getLocalizedDescription,
  getLocalizedTitle,
} from '../utils/marketplace';
import { ProductMedia } from './ProductMedia';

interface ProductDetailModalProps {
  product: Product | null;
  categories: CategoryItem[];
  settings: StoreSettings;
  lang: Language;
  inBag: boolean;
  onClose: () => void;
  onAskWhatsApp: (product: Product) => void;
  onAddToCart: (productId: string) => void;
  onOpenCart: () => void;
}

export function ProductDetailModal({
  product,
  categories,
  settings,
  lang,
  inBag,
  onClose,
  onAskWhatsApp,
  onAddToCart,
  onOpenCart,
}: ProductDetailModalProps) {
  const t = getTranslations(lang);
  const [activePhotoIndex, setActivePhotoIndex] = useState(0);
  const [copiedLink, setCopiedLink] = useState(false);

  useEffect(() => {
    setActivePhotoIndex(0);
    setCopiedLink(false);
  }, [product?.id]);

  useEffect(() => {
    if (!product) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [product, onClose]);

  if (!product) return null;

  const title = getLocalizedTitle(product, lang);
  const description = getLocalizedDescription(product, lang);
  const photos = product.images.length > 0 ? product.images : [''];
  const currentPhoto = photos[activePhotoIndex] || photos[0];
  const isSold = product.status === 'sold';
  const isReserved = product.status === 'reserved';

  const shareUrl = buildItemShareUrl(product.id);

  const handleCopyLink = async () => {
    const ok = await copyTextToClipboard(shareUrl);
    if (ok) {
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2000);
    }
  };

  const formattedDate = new Intl.DateTimeFormat(lang === 'es' ? 'es-CR' : 'en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(new Date(product.createdAt));

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-black/50 backdrop-blur-[2px]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div
        className="relative w-full max-w-4xl max-h-[90vh] overflow-y-auto bg-white rounded-2xl border border-neutral-200 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label={t.pdp.close}
          className="absolute top-4 right-4 z-10 w-10 h-10 flex items-center justify-center rounded-lg bg-white/90 border border-neutral-200 text-neutral-700 hover:text-[#111111] hover:border-neutral-400 transition-colors cursor-pointer"
        >
          <X className="w-5 h-5" aria-hidden="true" />
        </button>

        <div className="grid grid-cols-1 md:grid-cols-12">
          {/* Left: Gallery */}
          <div className="md:col-span-7 p-5 sm:p-7 bg-[#FAFAFA] border-b md:border-b-0 md:border-r border-neutral-200">
            <div className="aspect-[4/3] w-full rounded-xl overflow-hidden bg-[#F1F1EE] border border-neutral-200/80">
              <ProductMedia
                src={currentPhoto}
                alt={title}
                className={isSold ? 'opacity-70 grayscale-[35%]' : ''}
              />
            </div>

            {photos.length > 1 && (
              <div className="mt-4 flex items-center gap-3 overflow-x-auto pb-1">
                {photos.map((photo, idx) => (
                  <button
                    key={`${photo.slice(0, 24)}-${idx}`}
                    type="button"
                    onClick={() => setActivePhotoIndex(idx)}
                    className={`w-20 aspect-[4/3] rounded-lg overflow-hidden border transition-all shrink-0 cursor-pointer ${
                      idx === activePhotoIndex
                        ? 'border-[#111111] ring-1 ring-[#111111]'
                        : 'border-neutral-200 opacity-70 hover:opacity-100'
                    }`}
                  >
                    <ProductMedia src={photo} alt={`${title} ${idx + 1}`} />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Right: Contiguous Purchase Module */}
          <div className="md:col-span-5 p-6 sm:p-8 flex flex-col justify-between">
            <div>
              {/* Unboxed Metadata */}
              <div className="flex flex-wrap items-center gap-2 text-xs text-neutral-500 mb-3 pr-10">
                <span>{getCategoryLabel(product.category, categories, lang)}</span>
                <span aria-hidden="true">·</span>
                <span>{t.conditions[product.condition]}</span>
                <span aria-hidden="true">·</span>
                <span>{product.location || settings.city}</span>
              </div>

              <h2 className="font-display text-2xl leading-tight text-[#111111] mb-4">{title}</h2>

              {/* Price + WhatsApp Inquiry Block */}
              <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
                <div className="flex items-baseline gap-3">
                  <span
                    className={`font-mono-num text-2xl font-medium ${
                      isSold ? 'text-neutral-400 line-through' : 'text-[#111111]'
                    }`}
                  >
                    {formatCurrency(product.price, settings.currency, lang)}
                  </span>
                  {product.originalPrice && product.originalPrice > product.price && !isSold && (
                    <span className="font-mono-num text-sm text-neutral-400 line-through">
                      {formatCurrency(product.originalPrice, settings.currency, lang)}
                    </span>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => onAskWhatsApp(product)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#15803D] bg-[#F0FDF4] border border-emerald-200 rounded-md hover:bg-[#15803D] hover:text-white hover:border-[#15803D] transition-colors cursor-pointer whitespace-nowrap"
                >
                  <MessageCircle className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{t.catalog.askWhatsappShort}</span>
                </button>
              </div>

              {/* Availability Statement */}
              <div className="pb-5 mb-5 border-b border-neutral-200 text-xs">
                {isSold ? (
                  <p className="font-medium text-neutral-600">{t.pdp.soldOut}</p>
                ) : isReserved ? (
                  <p className="font-medium text-amber-700">{t.pdp.reservedNotice}</p>
                ) : (
                  <p className="text-emerald-700 font-medium">
                    {t.statuses.available} · {t.pdp.listedOn} {formattedDate}
                  </p>
                )}
              </div>

              {/* Description */}
              <p className="text-sm text-neutral-600 leading-relaxed whitespace-pre-line mb-6">
                {description || t.pdp.noDescription}
              </p>
            </div>

            {/* Purchase & Contact Actions */}
            <div className="space-y-2.5 pt-4 border-t border-neutral-200">
              {!isSold && !isReserved && (
                <button
                  type="button"
                  onClick={() => {
                    if (inBag) {
                      onClose();
                      onOpenCart();
                    } else {
                      onAddToCart(product.id);
                    }
                  }}
                  className={`w-full inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-medium rounded-lg transition-colors cursor-pointer ${
                    inBag
                      ? 'bg-[#1D4ED8] text-white hover:bg-blue-700'
                      : 'bg-[#111111] text-white hover:bg-neutral-800'
                  }`}
                >
                  {inBag ? (
                    <>
                      <Check className="w-4 h-4" aria-hidden="true" />
                      <span>{t.pdp.alreadyInBag}</span>
                    </>
                  ) : (
                    <>
                      <ShoppingBag className="w-4 h-4" aria-hidden="true" />
                      <span>{t.pdp.addToBag}</span>
                    </>
                  )}
                </button>
              )}

              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => onAskWhatsApp(product)}
                  className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 text-xs font-medium text-[#111111] bg-white border border-neutral-300 rounded-lg hover:border-[#111111] transition-colors cursor-pointer whitespace-nowrap"
                >
                  <MessageCircle className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{t.pdp.askWhatsapp}</span>
                </button>
                <button
                  type="button"
                  onClick={handleCopyLink}
                  className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 text-xs font-medium text-[#111111] bg-white border border-neutral-300 rounded-lg hover:border-[#111111] transition-colors cursor-pointer whitespace-nowrap"
                >
                  {copiedLink ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-700" aria-hidden="true" />
                      <span>{t.pdp.linkCopied}</span>
                    </>
                  ) : (
                    <>
                      <Link2 className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{t.pdp.copyLink}</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
