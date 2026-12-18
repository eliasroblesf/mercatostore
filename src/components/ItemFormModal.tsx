import { ChangeEvent, DragEvent, FormEvent, useEffect, useState } from 'react';
import { ImagePlus, Plus, Star, Trash2, Upload, X } from 'lucide-react';
import { getTranslations } from '../i18n/translations';
import {
  CategoryItem,
  ItemCondition,
  ItemStatus,
  Language,
  Product,
  ProductCategory,
  StoreSettings,
} from '../types/store';
import {
  compressImageFile,
  getCategoryLabel,
  getCurrencySymbol,
  getFbCategoryName,
} from '../utils/marketplace';
import { ProductMedia } from './ProductMedia';

interface ItemFormModalProps {
  open: boolean;
  editingProduct: Product | null;
  categories: CategoryItem[];
  settings: StoreSettings;
  lang: Language;
  onClose: () => void;
  onCreateCategory: (labelEn: string, labelEs: string) => CategoryItem | null;
  onSave: (
    payload: {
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
      fbCategory: string;
    },
    openFacebookAfterSave: boolean
  ) => void;
}

const CONDITIONS: ItemCondition[] = ['new', 'like_new', 'gently_used', 'vintage'];
const STATUSES: ItemStatus[] = ['available', 'reserved', 'sold'];

export function ItemFormModal({
  open,
  editingProduct,
  categories,
  settings,
  lang,
  onClose,
  onCreateCategory,
  onSave,
}: ItemFormModalProps) {
  const t = getTranslations(lang);
  const [formLangTab, setFormLangTab] = useState<'en' | 'es'>(lang);
  const [titleEn, setTitleEn] = useState('');
  const [titleEs, setTitleEs] = useState('');
  const [descriptionEn, setDescriptionEn] = useState('');
  const [descriptionEs, setDescriptionEs] = useState('');
  const [price, setPrice] = useState('');
  const [originalPrice, setOriginalPrice] = useState('');
  const [category, setCategory] = useState<ProductCategory>(categories[0]?.id || 'other');
  const [condition, setCondition] = useState<ItemCondition>('like_new');
  const [status, setStatus] = useState<ItemStatus>('available');
  const [location, setLocation] = useState(settings.city);
  const [images, setImages] = useState<string[]>([]);
  const [imageUrlInput, setImageUrlInput] = useState('');
  const [openFbAfter, setOpenFbAfter] = useState(settings.autoOpenFbOnPublish);
  const [isDragging, setIsDragging] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  // Inline create new category state
  const [addingCategory, setAddingCategory] = useState(false);
  const [newCatEn, setNewCatEn] = useState('');
  const [newCatEs, setNewCatEs] = useState('');
  const [catError, setCatError] = useState('');

  useEffect(() => {
    if (!open) return;
    setErrorMsg('');
    setImageUrlInput('');
    setAddingCategory(false);
    setNewCatEn('');
    setNewCatEs('');
    setCatError('');
    setFormLangTab(lang);
    if (editingProduct) {
      setTitleEn(editingProduct.titleEn);
      setTitleEs(editingProduct.titleEs);
      setDescriptionEn(editingProduct.descriptionEn);
      setDescriptionEs(editingProduct.descriptionEs);
      setPrice(String(editingProduct.price));
      setOriginalPrice(editingProduct.originalPrice ? String(editingProduct.originalPrice) : '');
      setCategory(editingProduct.category);
      setCondition(editingProduct.condition);
      setStatus(editingProduct.status);
      setLocation(editingProduct.location || settings.city);
      setImages(editingProduct.images);
      setOpenFbAfter(false);
    } else {
      setTitleEn('');
      setTitleEs('');
      setDescriptionEn('');
      setDescriptionEs('');
      setPrice('');
      setOriginalPrice('');
      setCategory(categories[0]?.id || 'other');
      setCondition('like_new');
      setStatus('available');
      setLocation(settings.city);
      setImages([]);
      setOpenFbAfter(settings.autoOpenFbOnPublish);
    }
  }, [open, editingProduct, settings.city, settings.autoOpenFbOnPublish, lang, categories]);

  if (!open) return null;

  const processFiles = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    const nextPhotos: string[] = [];
    for (const file of Array.from(fileList)) {
      if (!file.type.startsWith('image/')) continue;
      try {
        const compressed = await compressImageFile(file);
        nextPhotos.push(compressed);
      } catch {
        // skip unreadable file
      }
    }
    if (nextPhotos.length > 0) {
      setImages((prev) => [...prev, ...nextPhotos].slice(0, 8));
    }
  };

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    void processFiles(e.target.files);
    e.target.value = '';
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    void processFiles(e.dataTransfer.files);
  };

  const handleAddImageUrl = () => {
    const trimmed = imageUrlInput.trim();
    if (!trimmed) return;
    setImages((prev) => [...prev, trimmed].slice(0, 8));
    setImageUrlInput('');
  };

  const handleRemovePhoto = (index: number) => {
    setImages((prev) => prev.filter((_, idx) => idx !== index));
  };

  const handleSetPrimary = (index: number) => {
    setImages((prev) => {
      if (index <= 0 || index >= prev.length) return prev;
      const picked = prev[index];
      return [picked, ...prev.filter((_, i) => i !== index)];
    });
  };

  const handleInlineCreateCategory = () => {
    if (!newCatEn.trim() && !newCatEs.trim()) {
      setCatError(t.categoriesTab.validationRequired);
      return;
    }
    const created = onCreateCategory(newCatEn, newCatEs);
    if (!created) {
      setCatError(t.categoriesTab.duplicateError);
      return;
    }
    setCategory(created.id);
    setNewCatEn('');
    setNewCatEs('');
    setCatError('');
    setAddingCategory(false);
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!titleEn.trim() && !titleEs.trim()) {
      setErrorMsg(t.itemForm.validationTitle);
      return;
    }
    const parsedPrice = Number(price);
    if (!Number.isFinite(parsedPrice) || parsedPrice <= 0) {
      setErrorMsg(t.itemForm.validationPrice);
      return;
    }
    const parsedOriginal = originalPrice.trim() ? Number(originalPrice) : undefined;
    setErrorMsg('');

    onSave(
      {
        titleEn: titleEn.trim() || titleEs.trim(),
        titleEs: titleEs.trim() || titleEn.trim(),
        descriptionEn: descriptionEn.trim() || descriptionEs.trim(),
        descriptionEs: descriptionEs.trim() || descriptionEn.trim(),
        price: parsedPrice,
        originalPrice:
          parsedOriginal && Number.isFinite(parsedOriginal) && parsedOriginal > parsedPrice
            ? parsedOriginal
            : undefined,
        category,
        condition,
        status,
        images,
        location: location.trim() || settings.city,
        fbCategory: getFbCategoryName(category, categories, 'en'),
      },
      !editingProduct && openFbAfter
    );
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-black/50 backdrop-blur-[2px]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={editingProduct ? t.itemForm.editTitle : t.itemForm.addTitle}
    >
      <div
        className="w-full max-w-2xl max-h-[92vh] flex flex-col bg-white rounded-2xl border border-neutral-200 shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 py-5 border-b border-neutral-200 flex items-center justify-between">
          <h2 className="font-display text-xl text-[#111111]">
            {editingProduct ? t.itemForm.editTitle : t.itemForm.addTitle}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.pdp.close}
            className="w-9 h-9 flex items-center justify-center rounded-lg text-neutral-500 hover:text-[#111111] hover:bg-neutral-100 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto px-6 py-6 space-y-6">
          {/* Photos Upload Section */}
          <div>
            <label className="block text-xs font-semibold text-neutral-700 mb-2">
              {t.itemForm.photosLabel}
            </label>

            <div
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={handleDrop}
              className={`border border-dashed rounded-xl p-5 text-center transition-colors ${
                isDragging
                  ? 'border-[#1D4ED8] bg-blue-50/50'
                  : 'border-neutral-300 bg-[#FAFAFA] hover:border-neutral-400'
              }`}
            >
              <Upload className="w-5 h-5 text-neutral-400 mx-auto mb-2" aria-hidden="true" />
              <label className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium text-[#111111] bg-white border border-neutral-300 rounded-md hover:border-[#111111] cursor-pointer transition-colors">
                <ImagePlus className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{t.itemForm.uploadPhotos}</span>
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={handleFileChange}
                  className="sr-only"
                />
              </label>
              <p className="text-xs text-neutral-500 mt-2">{t.itemForm.uploadHint}</p>
            </div>

            <div className="mt-2.5 flex gap-2">
              <input
                type="url"
                value={imageUrlInput}
                onChange={(e) => setImageUrlInput(e.target.value)}
                placeholder={t.itemForm.addUrlPlaceholder}
                className="flex-1 px-3 py-2 text-xs bg-white border border-neutral-300 rounded-lg focus:border-[#1D4ED8] focus:outline-none"
              />
              <button
                type="button"
                onClick={handleAddImageUrl}
                className="px-3.5 py-2 text-xs font-medium text-neutral-700 bg-neutral-100 hover:bg-neutral-200 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
              >
                {t.itemForm.addUrlBtn}
              </button>
            </div>

            {images.length > 0 && (
              <div className="mt-3 grid grid-cols-3 sm:grid-cols-4 gap-3">
                {images.map((src, idx) => (
                  <div
                    key={`${src.slice(0, 20)}-${idx}`}
                    className="group relative aspect-[4/3] rounded-lg overflow-hidden border border-neutral-200 bg-[#F1F1EE]"
                  >
                    <ProductMedia src={src} alt={`Photo ${idx + 1}`} />
                    <div className="absolute inset-x-0 bottom-0 p-1.5 bg-gradient-to-t from-black/75 to-transparent flex items-center justify-between gap-1">
                      {idx === 0 ? (
                        <span className="text-[11px] font-medium text-white">
                          {t.itemForm.setPrimary}
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleSetPrimary(idx)}
                          title={t.itemForm.setPrimary}
                          className="text-[11px] text-white/90 hover:text-white inline-flex items-center gap-0.5 cursor-pointer"
                        >
                          <Star className="w-3 h-3" aria-hidden="true" />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => handleRemovePhoto(idx)}
                        aria-label={t.itemForm.removePhoto}
                        className="text-white/90 hover:text-red-300 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Bilingual Title & Description */}
          <div className="pt-4 border-t border-neutral-200">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3">
              <div className="inline-flex items-center p-1 bg-neutral-100 rounded-lg self-start">
                <button
                  type="button"
                  onClick={() => setFormLangTab('en')}
                  className={`px-3 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                    formLangTab === 'en'
                      ? 'bg-white text-[#111111] shadow-xs'
                      : 'text-neutral-600 hover:text-[#111111]'
                  }`}
                >
                  {t.itemForm.langTabEn} {titleEn.trim() ? '· ✓' : ''}
                </button>
                <button
                  type="button"
                  onClick={() => setFormLangTab('es')}
                  className={`px-3 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                    formLangTab === 'es'
                      ? 'bg-white text-[#111111] shadow-xs'
                      : 'text-neutral-600 hover:text-[#111111]'
                  }`}
                >
                  {t.itemForm.langTabEs} {titleEs.trim() ? '· ✓' : ''}
                </button>
              </div>
              <p className="text-xs text-neutral-500">{t.itemForm.langHelper}</p>
            </div>

            {formLangTab === 'en' ? (
              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-medium text-neutral-700 mb-1">
                    {t.itemForm.titleEnLabel}
                  </label>
                  <input
                    type="text"
                    value={titleEn}
                    onChange={(e) => setTitleEn(e.target.value)}
                    placeholder={t.itemForm.titleEnPlaceholder}
                    className="w-full px-3.5 py-2 text-sm bg-white border border-neutral-300 rounded-lg focus:border-[#1D4ED8] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-neutral-700 mb-1">
                    {t.itemForm.descEnLabel}
                  </label>
                  <textarea
                    rows={3}
                    value={descriptionEn}
                    onChange={(e) => setDescriptionEn(e.target.value)}
                    placeholder={t.itemForm.descEnPlaceholder}
                    className="w-full px-3.5 py-2 text-sm bg-white border border-neutral-300 rounded-lg focus:border-[#1D4ED8] focus:outline-none resize-y"
                  />
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-medium text-neutral-700 mb-1">
                    {t.itemForm.titleEsLabel}
                  </label>
                  <input
                    type="text"
                    value={titleEs}
                    onChange={(e) => setTitleEs(e.target.value)}
                    placeholder={t.itemForm.titleEsPlaceholder}
                    className="w-full px-3.5 py-2 text-sm bg-white border border-neutral-300 rounded-lg focus:border-[#1D4ED8] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-neutral-700 mb-1">
                    {t.itemForm.descEsLabel}
                  </label>
                  <textarea
                    rows={3}
                    value={descriptionEs}
                    onChange={(e) => setDescriptionEs(e.target.value)}
                    placeholder={t.itemForm.descEsPlaceholder}
                    className="w-full px-3.5 py-2 text-sm bg-white border border-neutral-300 rounded-lg focus:border-[#1D4ED8] focus:outline-none resize-y"
                  />
                </div>
              </div>
            )}
          </div>

          {/* Pricing & Details Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t border-neutral-200">
            <div>
              <label className="block text-xs font-medium text-neutral-700 mb-1">
                {t.itemForm.priceLabel} ({getCurrencySymbol(settings.currency)}) *
              </label>
              <input
                type="number"
                min="1"
                step="any"
                required
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                placeholder={settings.currency === 'CRC' ? '45000' : '250'}
                className="w-full px-3.5 py-2 text-sm font-mono-num bg-white border border-neutral-300 rounded-lg focus:border-[#1D4ED8] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-neutral-700 mb-1">
                {t.itemForm.originalPriceLabel} ({getCurrencySymbol(settings.currency)})
              </label>
              <input
                type="number"
                min="0"
                step="any"
                value={originalPrice}
                onChange={(e) => setOriginalPrice(e.target.value)}
                placeholder={settings.currency === 'CRC' ? '65000' : '399'}
                className="w-full px-3.5 py-2 text-sm font-mono-num bg-white border border-neutral-300 rounded-lg focus:border-[#1D4ED8] focus:outline-none"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="block text-xs font-medium text-neutral-700">
                  {t.itemForm.categoryLabel}
                </label>
                {!addingCategory && (
                  <button
                    type="button"
                    onClick={() => setAddingCategory(true)}
                    className="text-xs font-medium text-[#1D4ED8] hover:underline cursor-pointer"
                  >
                    {t.itemForm.newCategoryBtn}
                  </button>
                )}
              </div>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full px-3.5 py-2 text-sm bg-white border border-neutral-300 rounded-lg focus:border-[#1D4ED8] focus:outline-none"
              >
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {getCategoryLabel(cat.id, categories, lang)}
                  </option>
                ))}
              </select>

              {addingCategory && (
                <div className="mt-2.5 p-3 rounded-lg bg-[#FAFAFA] border border-neutral-200 space-y-2">
                  <input
                    type="text"
                    value={newCatEs}
                    onChange={(e) => {
                      setNewCatEs(e.target.value);
                      setCatError('');
                    }}
                    placeholder={t.itemForm.newCategoryEsPlaceholder}
                    className="w-full px-2.5 py-1.5 text-xs bg-white border border-neutral-300 rounded-md focus:border-[#1D4ED8] focus:outline-none"
                  />
                  <input
                    type="text"
                    value={newCatEn}
                    onChange={(e) => {
                      setNewCatEn(e.target.value);
                      setCatError('');
                    }}
                    placeholder={t.itemForm.newCategoryEnPlaceholder}
                    className="w-full px-2.5 py-1.5 text-xs bg-white border border-neutral-300 rounded-md focus:border-[#1D4ED8] focus:outline-none"
                  />
                  {catError && <p className="text-[11px] text-red-600">{catError}</p>}
                  <div className="flex items-center justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setAddingCategory(false);
                        setCatError('');
                      }}
                      className="px-2.5 py-1 text-xs text-neutral-600 hover:text-[#111111] cursor-pointer"
                    >
                      {t.itemForm.cancelCategoryBtn}
                    </button>
                    <button
                      type="button"
                      onClick={handleInlineCreateCategory}
                      className="inline-flex items-center gap-1 px-3 py-1 text-xs font-medium text-white bg-[#1D4ED8] rounded-md hover:bg-blue-700 cursor-pointer"
                    >
                      <Plus className="w-3 h-3" aria-hidden="true" />
                      <span>{t.itemForm.createCategoryBtn}</span>
                    </button>
                  </div>
                </div>
              )}
            </div>

            <div>
              <label className="block text-xs font-medium text-neutral-700 mb-1">
                {t.itemForm.conditionLabel}
              </label>
              <select
                value={condition}
                onChange={(e) => setCondition(e.target.value as ItemCondition)}
                className="w-full px-3.5 py-2 text-sm bg-white border border-neutral-300 rounded-lg focus:border-[#1D4ED8] focus:outline-none"
              >
                {CONDITIONS.map((cond) => (
                  <option key={cond} value={cond}>
                    {t.conditions[cond]}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-neutral-700 mb-1">
                {t.itemForm.locationLabel}
              </label>
              <input
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder={settings.city}
                className="w-full px-3.5 py-2 text-sm bg-white border border-neutral-300 rounded-lg focus:border-[#1D4ED8] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-neutral-700 mb-1">
                {t.itemForm.statusLabel}
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as ItemStatus)}
                className="w-full px-3.5 py-2 text-sm bg-white border border-neutral-300 rounded-lg focus:border-[#1D4ED8] focus:outline-none"
              >
                {STATUSES.map((st) => (
                  <option key={st} value={st}>
                    {t.statuses[st]}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Instant Facebook Marketplace Toggle on New Item */}
          {!editingProduct && (
            <label className="flex items-start gap-3 p-4 rounded-xl bg-[#F5F7FF] border border-blue-200/80 cursor-pointer">
              <input
                type="checkbox"
                checked={openFbAfter}
                onChange={(e) => setOpenFbAfter(e.target.checked)}
                className="mt-0.5 w-4 h-4 rounded accent-[#1D4ED8]"
              />
              <div>
                <span className="block text-sm font-medium text-[#111111]">
                  {t.itemForm.autoFbLabel}
                </span>
                <span className="block text-xs text-neutral-600 mt-0.5">
                  {t.itemForm.autoFbHint}
                </span>
              </div>
            </label>
          )}

          {errorMsg && <p className="text-xs font-medium text-red-600">{errorMsg}</p>}

          {/* Footer Submit Row */}
          <div className="pt-4 border-t border-neutral-200 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-neutral-600 hover:text-[#111111] transition-colors cursor-pointer"
            >
              {t.dashboard.cancel}
            </button>
            <button
              type="submit"
              className="px-5 py-2.5 text-sm font-medium text-white bg-[#111111] rounded-lg hover:bg-neutral-800 transition-colors cursor-pointer whitespace-nowrap"
            >
              {editingProduct ? t.itemForm.saveChanges : t.itemForm.saveAndPublish}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
