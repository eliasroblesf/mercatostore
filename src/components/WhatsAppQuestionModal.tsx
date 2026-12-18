import { useEffect, useState } from 'react';
import { ExternalLink, MessageCircle, X } from 'lucide-react';
import { getTranslations } from '../i18n/translations';
import { CategoryItem, Language, Product, StoreSettings } from '../types/store';
import {
  buildItemShareUrl,
  buildWhatsAppUrl,
  formatCurrency,
  getCategoryLabel,
  getLocalizedTitle,
} from '../utils/marketplace';
import { ProductMedia } from './ProductMedia';

interface WhatsAppQuestionModalProps {
  product: Product | null;
  categories: CategoryItem[];
  settings: StoreSettings;
  lang: Language;
  onClose: () => void;
}

export function WhatsAppQuestionModal({
  product,
  categories,
  settings,
  lang,
  onClose,
}: WhatsAppQuestionModalProps) {
  const t = getTranslations(lang);
  const [buyerName, setBuyerName] = useState('');
  const [question, setQuestion] = useState('');
  const [showError, setShowError] = useState(false);

  useEffect(() => {
    if (!product) return;
    setQuestion('');
    setShowError(false);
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
  const categoryLabel = getCategoryLabel(product.category, categories, lang);
  const conditionLabel = t.conditions[product.condition];
  const priceText = formatCurrency(product.price, settings.currency, lang);
  const locationText = product.location || settings.city;
  const itemUrl = buildItemShareUrl(product.id);
  const statusLabel = t.statuses[product.status];

  const trimmedQuestion = question.trim();

  const fullMessage =
    lang === 'es'
      ? [
          `Hola ${settings.sellerName}${buyerName.trim() ? `, soy ${buyerName.trim()}` : ''}. Tengo una consulta sobre este artículo de ${settings.storeName}:`,
          '',
          `• Artículo: ${title}`,
          `• Precio: ${priceText}`,
          `• Categoría: ${categoryLabel}`,
          `• Condición: ${conditionLabel}`,
          `• Estado: ${statusLabel}`,
          `• Ubicación: ${locationText}`,
          `• Enlace: ${itemUrl}`,
          '',
          `Pregunta: ${trimmedQuestion || t.whatsappModal.quickPrompt1}`,
        ].join('\n')
      : [
          `Hi ${settings.sellerName}${buyerName.trim() ? `, I'm ${buyerName.trim()}` : ''}. I have a question about this item on ${settings.storeName}:`,
          '',
          `• Item: ${title}`,
          `• Price: ${priceText}`,
          `• Category: ${categoryLabel}`,
          `• Condition: ${conditionLabel}`,
          `• Status: ${statusLabel}`,
          `• Location: ${locationText}`,
          `• Link: ${itemUrl}`,
          '',
          `Question: ${trimmedQuestion || t.whatsappModal.quickPrompt1}`,
        ].join('\n');

  const whatsappHref = buildWhatsAppUrl(settings.whatsappPhone, fullMessage);

  const quickPrompts = [
    t.whatsappModal.quickPrompt1,
    t.whatsappModal.quickPrompt2,
    t.whatsappModal.quickPrompt3,
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-black/50 backdrop-blur-[2px]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={t.whatsappModal.title}
    >
      <div
        className="w-full max-w-lg bg-white rounded-2xl border border-neutral-200 shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 py-4 border-b border-neutral-200 flex items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-xl text-[#111111]">{t.whatsappModal.title}</h2>
            <p className="text-xs text-neutral-500 mt-0.5">{t.whatsappModal.subtitle}</p>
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
        <div className="p-6 space-y-5">
          {/* Item Context Preview */}
          <div className="flex items-center gap-3.5 p-3 rounded-xl bg-[#FAFAFA] border border-neutral-200">
            <div className="w-16 h-12 rounded-lg overflow-hidden bg-[#F1F1EE] border border-neutral-200 shrink-0">
              <ProductMedia src={product.images[0]} alt={title} />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-[#111111] truncate">{title}</p>
              <p className="text-xs text-neutral-500 mt-0.5">
                <span className="font-mono-num font-medium text-[#111111]">{priceText}</span>
                {' · '}
                {categoryLabel}
                {' · '}
                {conditionLabel}
              </p>
            </div>
          </div>

          {/* Quick Question Buttons */}
          <div>
            <p className="text-xs font-medium text-neutral-600 mb-2">
              {t.whatsappModal.quickPromptsLabel}
            </p>
            <div className="flex flex-wrap gap-1.5">
              {quickPrompts.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  onClick={() => {
                    setQuestion(prompt);
                    setShowError(false);
                  }}
                  className={`px-3 py-1.5 text-xs rounded-md border transition-colors cursor-pointer ${
                    question === prompt
                      ? 'bg-[#111111] text-white border-[#111111]'
                      : 'bg-white text-neutral-700 border-neutral-200 hover:border-neutral-400'
                  }`}
                >
                  {prompt}
                </button>
              ))}
            </div>
          </div>

          {/* Buyer Question Input */}
          <div>
            <label className="block text-xs font-medium text-neutral-700 mb-1">
              {t.whatsappModal.questionLabel} *
            </label>
            <textarea
              rows={3}
              autoFocus
              value={question}
              onChange={(e) => {
                setQuestion(e.target.value);
                if (e.target.value.trim()) setShowError(false);
              }}
              placeholder={t.whatsappModal.questionPlaceholder}
              className="w-full px-3.5 py-2.5 text-sm bg-white border border-neutral-300 rounded-lg focus:border-[#1D4ED8] focus:outline-none resize-none"
            />
            {showError && (
              <p className="text-xs text-red-600 font-medium mt-1">
                {t.whatsappModal.validationEmpty}
              </p>
            )}
          </div>

          {/* Optional Buyer Name */}
          <div>
            <label className="block text-xs font-medium text-neutral-700 mb-1">
              {t.whatsappModal.yourName}
            </label>
            <input
              type="text"
              value={buyerName}
              onChange={(e) => setBuyerName(e.target.value)}
              placeholder={t.whatsappModal.yourNamePlaceholder}
              className="w-full px-3.5 py-2 text-sm bg-white border border-neutral-300 rounded-lg focus:border-[#1D4ED8] focus:outline-none"
            />
          </div>

          {/* Send Action */}
          <div className="pt-1 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-neutral-600 hover:text-[#111111] cursor-pointer"
            >
              {t.dashboard.cancel}
            </button>

            {trimmedQuestion ? (
              <a
                href={whatsappHref}
                target="_blank"
                rel="noopener noreferrer"
                onClick={onClose}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-[#15803D] rounded-lg hover:bg-[#166534] transition-colors whitespace-nowrap"
              >
                <MessageCircle className="w-4 h-4" aria-hidden="true" />
                <span>{t.whatsappModal.sendButton}</span>
                <ExternalLink className="w-3.5 h-3.5 opacity-80" aria-hidden="true" />
              </a>
            ) : (
              <button
                type="button"
                onClick={() => setShowError(true)}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-[#15803D] rounded-lg hover:bg-[#166534] transition-colors cursor-pointer whitespace-nowrap"
              >
                <MessageCircle className="w-4 h-4" aria-hidden="true" />
                <span>{t.whatsappModal.sendButton}</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
