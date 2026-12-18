import { FormEvent, useState } from 'react';
import { Check, Copy, MessageCircle, ShoppingBag, Trash2, X } from 'lucide-react';
import { getTranslations } from '../i18n/translations';
import { Language, OrderInquiry, Product, StoreSettings } from '../types/store';
import {
  buildWhatsAppUrl,
  copyTextToClipboard,
  formatCurrency,
  getLocalizedTitle,
} from '../utils/marketplace';
import { ProductMedia } from './ProductMedia';

interface CartDrawerProps {
  open: boolean;
  items: Product[];
  settings: StoreSettings;
  lang: Language;
  onClose: () => void;
  onRemoveItem: (productId: string) => void;
  onSubmitReservation: (payload: {
    buyerName: string;
    buyerPhone: string;
    buyerEmail?: string;
    deliveryMethod: 'pickup' | 'delivery';
    notes?: string;
  }) => OrderInquiry;
}

export function CartDrawer({
  open,
  items,
  settings,
  lang,
  onClose,
  onRemoveItem,
  onSubmitReservation,
}: CartDrawerProps) {
  const t = getTranslations(lang);
  const [buyerName, setBuyerName] = useState('');
  const [buyerPhone, setBuyerPhone] = useState('');
  const [buyerEmail, setBuyerEmail] = useState('');
  const [deliveryMethod, setDeliveryMethod] = useState<'pickup' | 'delivery'>('pickup');
  const [notes, setNotes] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [confirmedOrder, setConfirmedOrder] = useState<OrderInquiry | null>(null);
  const [copiedSummary, setCopiedSummary] = useState(false);

  if (!open) return null;

  const subtotal = items.reduce((sum, item) => sum + item.price, 0);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!buyerName.trim() || !buyerPhone.trim()) {
      setErrorMsg(t.bag.validationRequired);
      return;
    }
    setErrorMsg('');
    const order = onSubmitReservation({
      buyerName,
      buyerPhone,
      buyerEmail,
      deliveryMethod,
      notes,
    });
    setConfirmedOrder(order);
    setBuyerName('');
    setBuyerPhone('');
    setBuyerEmail('');
    setNotes('');
  };

  const handleClose = () => {
    setConfirmedOrder(null);
    setErrorMsg('');
    setCopiedSummary(false);
    onClose();
  };

  const buildOrderSummaryText = (order: OrderInquiry) => {
    const itemLines = order.items
      .map(
        (i) =>
          `- ${lang === 'es' ? i.titleEs || i.titleEn : i.titleEn || i.titleEs} (${formatCurrency(i.price, settings.currency, lang)})`
      )
      .join('\n');
    const handoffLabel = order.deliveryMethod === 'pickup' ? t.bag.pickup : t.bag.delivery;
    return [
      `${settings.storeName} · ${order.orderNumber}`,
      `${t.bag.buyerName}: ${order.buyerName}`,
      `${t.bag.buyerPhone}: ${order.buyerPhone}`,
      `${t.bag.deliveryMethod}: ${handoffLabel}`,
      order.notes ? `${t.bag.notes}: ${order.notes}` : '',
      '',
      itemLines,
      `${t.bag.subtotal}: ${formatCurrency(order.total, settings.currency, lang)}`,
    ]
      .filter(Boolean)
      .join('\n');
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/45 backdrop-blur-[2px]"
      onClick={handleClose}
      role="dialog"
      aria-modal="true"
      aria-label={t.bag.title}
    >
      <div
        className="w-full max-w-md bg-white h-full flex flex-col border-l border-neutral-200 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 py-5 border-b border-neutral-200 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <h2 className="font-display text-xl text-[#111111]">{t.bag.title}</h2>
            {!confirmedOrder && (
              <span className="font-mono-num text-xs text-neutral-500">({items.length})</span>
            )}
          </div>
          <button
            type="button"
            onClick={handleClose}
            aria-label={t.pdp.close}
            className="w-9 h-9 flex items-center justify-center rounded-lg text-neutral-500 hover:text-[#111111] hover:bg-neutral-100 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-6 py-6">
          {confirmedOrder ? (
            <div className="space-y-6">
              <div className="pb-5 border-b border-neutral-200">
                <p className="text-xs font-medium text-emerald-700 mb-1">
                  {t.bag.orderNumber} {confirmedOrder.orderNumber}
                </p>
                <h3 className="font-display text-2xl text-[#111111] mb-2">
                  {t.bag.orderConfirmed}
                </h3>
                <p className="text-sm text-neutral-600 leading-relaxed">
                  {t.bag.orderSummaryHint}
                </p>
              </div>

              <div className="space-y-3">
                {confirmedOrder.items.map((item) => (
                  <div
                    key={item.productId}
                    className="flex items-center justify-between gap-3 text-sm"
                  >
                    <span className="text-neutral-700 truncate">
                      {lang === 'es' ? item.titleEs || item.titleEn : item.titleEn || item.titleEs}
                    </span>
                    <span className="font-mono-num text-[#111111] shrink-0">
                      {formatCurrency(item.price, settings.currency, lang)}
                    </span>
                  </div>
                ))}
                <div className="pt-3 border-t border-neutral-200 flex items-center justify-between text-sm font-semibold">
                  <span>{t.bag.subtotal}</span>
                  <span className="font-mono-num">
                    {formatCurrency(confirmedOrder.total, settings.currency, lang)}
                  </span>
                </div>
              </div>

              <div className="space-y-2.5 pt-2">
                <a
                  href={buildWhatsAppUrl(
                    settings.whatsappPhone,
                    buildOrderSummaryText(confirmedOrder)
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-medium text-white bg-[#111111] rounded-lg hover:bg-neutral-800 transition-colors"
                >
                  <MessageCircle className="w-4 h-4" aria-hidden="true" />
                  <span>{t.bag.sendWhatsappOrder}</span>
                </a>
                <button
                  type="button"
                  onClick={async () => {
                    const ok = await copyTextToClipboard(buildOrderSummaryText(confirmedOrder));
                    if (ok) {
                      setCopiedSummary(true);
                      setTimeout(() => setCopiedSummary(false), 2000);
                    }
                  }}
                  className="w-full inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-medium text-[#111111] bg-white border border-neutral-300 rounded-lg hover:border-[#111111] transition-colors cursor-pointer"
                >
                  {copiedSummary ? (
                    <>
                      <Check className="w-4 h-4 text-emerald-700" aria-hidden="true" />
                      <span>{t.bag.summaryCopied}</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-4 h-4" aria-hidden="true" />
                      <span>{t.bag.copyOrderSummary}</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={handleClose}
                  className="w-full px-5 py-2.5 text-sm font-medium text-neutral-600 hover:text-[#111111] transition-colors cursor-pointer"
                >
                  {t.bag.done}
                </button>
              </div>
            </div>
          ) : items.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center py-16">
              <ShoppingBag className="w-10 h-10 text-neutral-300 stroke-[1.4] mb-4" aria-hidden="true" />
              <h3 className="font-display text-lg text-[#111111] mb-1.5">{t.bag.emptyTitle}</h3>
              <p className="text-sm text-neutral-500 max-w-xs mb-6">{t.bag.emptyBody}</p>
              <button
                type="button"
                onClick={handleClose}
                className="px-4 py-2 text-sm font-medium text-white bg-[#111111] rounded-lg hover:bg-neutral-800 transition-colors cursor-pointer"
              >
                {t.bag.browseBtn}
              </button>
            </div>
          ) : (
            <div className="space-y-8">
              {/* Itemized List */}
              <div className="divide-y divide-neutral-200">
                {items.map((item) => {
                  const title = getLocalizedTitle(item, lang);
                  return (
                    <div key={item.id} className="py-4 first:pt-0 flex items-center gap-4">
                      <div className="w-18 h-14 rounded-lg overflow-hidden bg-[#F1F1EE] border border-neutral-200 shrink-0">
                        <ProductMedia src={item.images[0]} alt={title} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-[#111111] truncate">{title}</p>
                        <p className="font-mono-num text-sm text-neutral-600 mt-0.5">
                          {formatCurrency(item.price, settings.currency, lang)}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => onRemoveItem(item.id)}
                        aria-label={t.bag.remove}
                        className="p-2 text-neutral-400 hover:text-red-600 transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" aria-hidden="true" />
                      </button>
                    </div>
                  );
                })}
              </div>

              {/* Subtotal */}
              <div className="pt-4 border-t border-neutral-200 space-y-1.5">
                <div className="flex items-center justify-between text-base font-semibold">
                  <span>{t.bag.subtotal}</span>
                  <span className="font-mono-num">
                    {formatCurrency(subtotal, settings.currency, lang)}
                  </span>
                </div>
                <p className="text-xs text-neutral-500">{t.bag.paymentNote}</p>
              </div>

              {/* Direct Reservation Form */}
              <form onSubmit={handleSubmit} className="space-y-4 pt-4 border-t border-neutral-200">
                <h3 className="text-sm font-semibold text-[#111111]">{t.bag.checkoutHeading}</h3>

                <div>
                  <label className="block text-xs font-medium text-neutral-600 mb-1">
                    {t.bag.buyerName} *
                  </label>
                  <input
                    type="text"
                    required
                    value={buyerName}
                    onChange={(e) => setBuyerName(e.target.value)}
                    placeholder={t.bag.buyerNamePlaceholder}
                    className="w-full px-3.5 py-2 text-sm bg-white border border-neutral-300 rounded-lg focus:border-[#1D4ED8] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-neutral-600 mb-1">
                    {t.bag.buyerPhone} *
                  </label>
                  <input
                    type="tel"
                    required
                    value={buyerPhone}
                    onChange={(e) => setBuyerPhone(e.target.value)}
                    placeholder={t.bag.buyerPhonePlaceholder}
                    className="w-full px-3.5 py-2 text-sm bg-white border border-neutral-300 rounded-lg focus:border-[#1D4ED8] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-neutral-600 mb-1">
                    {t.bag.buyerEmail}
                  </label>
                  <input
                    type="email"
                    value={buyerEmail}
                    onChange={(e) => setBuyerEmail(e.target.value)}
                    placeholder={t.bag.buyerEmailPlaceholder}
                    className="w-full px-3.5 py-2 text-sm bg-white border border-neutral-300 rounded-lg focus:border-[#1D4ED8] focus:outline-none"
                  />
                </div>

                <div>
                  <span className="block text-xs font-medium text-neutral-600 mb-1.5">
                    {t.bag.deliveryMethod}
                  </span>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setDeliveryMethod('pickup')}
                      className={`px-3 py-2 text-xs font-medium rounded-lg border transition-colors cursor-pointer ${
                        deliveryMethod === 'pickup'
                          ? 'bg-[#111111] text-white border-[#111111]'
                          : 'bg-white text-neutral-700 border-neutral-300 hover:border-neutral-500'
                      }`}
                    >
                      {t.bag.pickup}
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeliveryMethod('delivery')}
                      className={`px-3 py-2 text-xs font-medium rounded-lg border transition-colors cursor-pointer ${
                        deliveryMethod === 'delivery'
                          ? 'bg-[#111111] text-white border-[#111111]'
                          : 'bg-white text-neutral-700 border-neutral-300 hover:border-neutral-500'
                      }`}
                    >
                      {t.bag.delivery}
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-neutral-600 mb-1">
                    {t.bag.notes}
                  </label>
                  <textarea
                    rows={2}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder={t.bag.notesPlaceholder}
                    className="w-full px-3.5 py-2 text-sm bg-white border border-neutral-300 rounded-lg focus:border-[#1D4ED8] focus:outline-none resize-none"
                  />
                </div>

                {errorMsg && <p className="text-xs text-red-600 font-medium">{errorMsg}</p>}

                <button
                  type="submit"
                  className="w-full py-3 px-5 text-sm font-medium text-white bg-[#111111] rounded-lg hover:bg-neutral-800 transition-colors cursor-pointer"
                >
                  {t.bag.submitOrder}
                </button>
              </form>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
