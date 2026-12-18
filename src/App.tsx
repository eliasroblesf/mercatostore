import { useEffect, useState } from 'react';
import { CartDrawer } from './components/CartDrawer';
import { FacebookMarketplaceModal } from './components/FacebookMarketplaceModal';
import { Header } from './components/Header';
import { ItemFormModal } from './components/ItemFormModal';
import { ProductDetailModal } from './components/ProductDetailModal';
import { SellerDashboard } from './components/SellerDashboard';
import { Storefront } from './components/Storefront';
import { WhatsAppQuestionModal } from './components/WhatsAppQuestionModal';
import { useStore } from './hooks/useStore';
import { Product, ProductCategory } from './types/store';

export default function App() {
  const store = useStore();
  const [activeView, setActiveView] = useState<'storefront' | 'dashboard'>(() => {
    if (typeof window !== 'undefined') {
      const path = window.location.pathname.toLowerCase();
      const hash = window.location.hash.toLowerCase();
      if (path === '/admin' || hash === '#admin') return 'dashboard';
    }
    return 'storefront';
  });
  const [adminUnlocked, setAdminUnlocked] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<'all' | ProductCategory>('all');
  const [selectedProductId, setSelectedProductId] = useState<string | null>(null);
  const [whatsappProductId, setWhatsappProductId] = useState<string | null>(null);
  const [cartOpen, setCartOpen] = useState(false);

  // Dashboard modals
  const [itemFormOpen, setItemFormOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [fbModalProductId, setFbModalProductId] = useState<string | null>(null);

  // Support shareable ?item=<id> links (e.g. pasted in Facebook Marketplace descriptions)
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const sharedItemId = params.get('item');
    if (sharedItemId) {
      const exists = store.products.some((p) => p.id === sharedItemId);
      if (exists) {
        setSelectedProductId(sharedItemId);
      }
    }
    // Only inspect initial deep-link on first load
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Reset selectedCategory to 'all' if that custom category gets deleted
  useEffect(() => {
    if (
      selectedCategory !== 'all' &&
      !store.categories.some((cat) => cat.id === selectedCategory)
    ) {
      setSelectedCategory('all');
    }
  }, [store.categories, selectedCategory]);

  const selectedProduct = selectedProductId
    ? store.products.find((p) => p.id === selectedProductId) || null
    : null;

  const whatsappProduct = whatsappProductId
    ? store.products.find((p) => p.id === whatsappProductId) || null
    : null;

  const fbModalProduct =
    adminUnlocked && fbModalProductId
      ? store.products.find((p) => p.id === fbModalProductId) || null
      : null;

  const handleOpenNewItem = () => {
    if (!adminUnlocked) return;
    setEditingProduct(null);
    setItemFormOpen(true);
  };

  const handleOpenEditItem = (product: Product) => {
    if (!adminUnlocked) return;
    setEditingProduct(product);
    setItemFormOpen(true);
  };

  const handleLockAdmin = () => {
    setAdminUnlocked(false);
    setItemFormOpen(false);
    setEditingProduct(null);
    setFbModalProductId(null);
  };

  return (
    <div className="min-h-screen bg-[#FAFAFA] text-[#111111]">
      <Header
        storeName={store.settings.storeName}
        lang={store.lang}
        onToggleLang={store.toggleLang}
        activeView={activeView}
        adminUnlocked={adminUnlocked}
        onNavigateView={(view) => {
          setActiveView(view);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        categories={store.categories}
        selectedCategory={selectedCategory}
        onSelectCategory={setSelectedCategory}
        cartCount={store.cartProducts.length}
        onOpenCart={() => setCartOpen(true)}
        onOpenNewItem={handleOpenNewItem}
      />

      {activeView === 'storefront' ? (
        <Storefront
          products={store.products}
          categories={store.categories}
          selectedCategory={selectedCategory}
          onSelectCategory={setSelectedCategory}
          settings={store.settings}
          lang={store.lang}
          cartIds={store.cartIds}
          onSelectProduct={(product) => setSelectedProductId(product.id)}
          onAskWhatsApp={(product) => setWhatsappProductId(product.id)}
          onAddToCart={store.addToCart}
          onOpenCart={() => setCartOpen(true)}
          onOpenDashboard={() => {
            setActiveView('dashboard');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
        />
      ) : (
        <SellerDashboard
          products={store.products}
          categories={store.categories}
          orders={store.orders}
          settings={store.settings}
          lang={store.lang}
          isUnlocked={adminUnlocked}
          onUnlock={() => setAdminUnlocked(true)}
          onLock={handleLockAdmin}
          onAddNew={handleOpenNewItem}
          onEditProduct={handleOpenEditItem}
          onSetStatus={store.setProductStatus}
          onDeleteProduct={store.deleteProduct}
          onCreateCategory={store.addCategory}
          onDeleteCategory={store.deleteCategory}
          onOpenFbModal={(product) => {
            if (!adminUnlocked) return;
            setFbModalProductId(product.id);
          }}
          onCompleteOrder={store.completeOrderAndMarkSold}
          onDeleteOrder={store.deleteOrder}
          onUpdateSettings={store.updateSettings}
          onExportBackup={store.exportBackupJson}
          onImportBackup={store.importBackupJson}
          onResetDemo={store.resetToDemoCatalog}
          onExitDashboard={() => setActiveView('storefront')}
        />
      )}

      {/* Product Detail Modal */}
      <ProductDetailModal
        product={selectedProduct}
        categories={store.categories}
        settings={store.settings}
        lang={store.lang}
        inBag={selectedProduct ? store.cartIds.includes(selectedProduct.id) : false}
        onClose={() => setSelectedProductId(null)}
        onAskWhatsApp={(product) => setWhatsappProductId(product.id)}
        onAddToCart={store.addToCart}
        onOpenCart={() => setCartOpen(true)}
      />

      {/* Contextual WhatsApp Question Modal */}
      <WhatsAppQuestionModal
        product={whatsappProduct}
        categories={store.categories}
        settings={store.settings}
        lang={store.lang}
        onClose={() => setWhatsappProductId(null)}
      />

      {/* Shopping Bag & Reservation Drawer */}
      <CartDrawer
        open={cartOpen}
        items={store.cartProducts}
        settings={store.settings}
        lang={store.lang}
        onClose={() => setCartOpen(false)}
        onRemoveItem={store.removeFromCart}
        onSubmitReservation={store.createOrderInquiry}
      />

      {/* Add / Edit Item Modal (Admin Only) */}
      <ItemFormModal
        open={adminUnlocked && itemFormOpen}
        editingProduct={editingProduct}
        categories={store.categories}
        settings={store.settings}
        lang={store.lang}
        onClose={() => {
          setItemFormOpen(false);
          setEditingProduct(null);
        }}
        onCreateCategory={store.addCategory}
        onSave={(payload, openFacebookAfterSave) => {
          if (!adminUnlocked) return;
          if (editingProduct) {
            store.updateProduct(editingProduct.id, {
              titleEn: payload.titleEn,
              titleEs: payload.titleEs,
              descriptionEn: payload.descriptionEn,
              descriptionEs: payload.descriptionEs,
              price: payload.price,
              originalPrice: payload.originalPrice,
              category: payload.category,
              condition: payload.condition,
              status: payload.status,
              images: payload.images,
              location: payload.location,
            });
            setItemFormOpen(false);
            setEditingProduct(null);
          } else {
            const created = store.addProduct({
              titleEn: payload.titleEn,
              titleEs: payload.titleEs,
              descriptionEn: payload.descriptionEn,
              descriptionEs: payload.descriptionEs,
              price: payload.price,
              originalPrice: payload.originalPrice,
              category: payload.category,
              condition: payload.condition,
              status: payload.status,
              images: payload.images,
              location: payload.location,
              fbCategory: payload.fbCategory,
            });
            setItemFormOpen(false);
            if (openFacebookAfterSave) {
              setFbModalProductId(created.id);
            }
          }
        }}
      />

      {/* Instant Facebook Marketplace Publisher Modal (Admin Only) */}
      <FacebookMarketplaceModal
        product={fbModalProduct}
        categories={store.categories}
        settings={store.settings}
        lang={store.lang}
        onClose={() => setFbModalProductId(null)}
        onMarkPosted={store.markFacebookPosted}
      />
    </div>
  );
}
