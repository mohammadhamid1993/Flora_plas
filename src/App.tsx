import React, {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {
  Bookmark,
  Check,
  Globe,
  Grid2X2,
  Heart,
  Home,
  Info,
  Search,
  ShoppingBag,
} from 'lucide-react';
import {AdminPanel} from './components/AdminPanel';
import {AdvancedSearchBar} from './components/AdvancedSearchBar';
import {BrandLogo} from './components/BrandLogo';
import {CartDrawer} from './components/CartDrawer';
import {DiscoverWheelModal} from './components/DiscoverWheelModal';
import {DrinkBuilderModal} from './components/DrinkBuilderModal';
import {HeroSection} from './components/HeroSection';
import {OfflineIndicator} from './components/OfflineIndicator';
import {ProductCard} from './components/ProductCard';
import {ProductDetailModal} from './components/ProductDetailModal';
import {PWAInstallButton} from './components/PWAInstallButton';
import {SavedMixCard} from './components/SavedMixCard';
import {SmartImage} from './components/SmartImage';
import {SpecialArcShowcase} from './components/SpecialArcShowcase';
import {StoreInfoView} from './components/StoreInfoView';
import staticMenuData from './data/menuData.json';
import type {Category, Language, MenuBundle, Product, ProductOption} from './types/menu';
import {useCart} from './utils/cart';
import {
  type SavedMix,
  useFavorites,
  useSavedMixes,
} from './utils/format';
import {searchAndScoreProducts, type SearchFilterState} from './utils/search';

type MainTab = 'home' | 'categories' | 'favorites' | 'info';
type SortFilter = 'all' | 'popular' | 'new' | 'featured' | 'price_asc' | 'price_desc';

export default function App() {
  const [isAdminRoute, setIsAdminRoute] = useState<boolean>(
    () => typeof window !== 'undefined' && window.location.pathname.startsWith('/admin')
  );
  const [lang, setLang] = useState<Language>('ar');
  const [activeTab, setActiveTab] = useState<MainTab>('home');
  const [bundle, setBundle] = useState<MenuBundle | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [searchFilters, setSearchFilters] = useState<SearchFilterState>({
    query: '',
    categoryId: 'all',
    badge: 'all',
    minPrice: null,
    maxPrice: null,
    maxCalories: null,
  });
  const [sortFilter, setSortFilter] = useState<SortFilter>('all');

  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [builderOpen, setBuilderOpen] = useState(false);
  const [mixToLoad, setMixToLoad] = useState<SavedMix | null>(null);
  const [wheelOpen, setWheelOpen] = useState(false);
  const [cartOpen, setCartOpen] = useState(false);
  const [cartFeedback, setCartFeedback] = useState<string | null>(null);

  const menuExploreRef = useRef<HTMLDivElement | null>(null);
  const cartFeedbackTimerRef = useRef<number | null>(null);
  const {favoriteIds, toggleFavorite, isFavorite} = useFavorites();
  const {savedMixes, saveMix, deleteMix} = useSavedMixes();
  const {
    items: cartItems,
    totalCount: cartCount,
    subtotalIqd: cartSubtotal,
    addItem: addCartItem,
    updateQuantity: updateCartQty,
    updateItemNote: updateCartItemNote,
    removeItem: removeCartItem,
    clearCart,
  } = useCart();

  useEffect(() => {
    return () => {
      if (cartFeedbackTimerRef.current) {
        window.clearTimeout(cartFeedbackTimerRef.current);
      }
    };
  }, []);

  const showCartFeedbackToast = useCallback((message: string) => {
    setCartFeedback(message);
    if (cartFeedbackTimerRef.current) {
      window.clearTimeout(cartFeedbackTimerRef.current);
    }
    cartFeedbackTimerRef.current = window.setTimeout(() => {
      setCartFeedback(null);
    }, 2600);
  }, []);

  const handleAddProductToCart = useCallback(
    (
      product: Product,
      quantity = 1,
      selectedOption?: ProductOption | null,
      note?: string
    ) => {
      const cleanNote = (note || '').trim();
      const optionKey = selectedOption ? selectedOption.label_ar : 'std';
      const cartKey = `product-${product.id}-${optionKey}-${cleanNote}`;
      const unitPrice = selectedOption ? selectedOption.price_iqd : product.price_iqd;

      addCartItem(
        {
          cartKey,
          type: 'product',
          productId: product.id,
          nameAr: product.name_ar,
          nameEn: product.name_en,
          unitPriceIqd: unitPrice,
          imageUrl: product.thumbnail_url || product.image_url,
          detailsAr: selectedOption ? [selectedOption.label_ar] : undefined,
          detailsEn: selectedOption ? [selectedOption.label_en] : undefined,
          note: cleanNote || undefined,
        },
        quantity
      );

      const itemTitle = lang === 'ar' ? product.name_ar : product.name_en;
      showCartFeedbackToast(itemTitle);
    },
    [addCartItem, lang, showCartFeedbackToast]
  );

  const handleAddMixToCart = useCallback(
    (mix: Omit<SavedMix, 'id' | 'createdAt'> | SavedMix) => {
      const recipeKey =
        'id' in mix
          ? `mix-${mix.id}`
          : `mix-custom-${mix.name}-${mix.itemsSummaryAr.join('|')}-${mix.estimatedPrice}`;

      addCartItem(
        {
          cartKey: recipeKey,
          type: 'custom_mix',
          nameAr: mix.name,
          nameEn: mix.name,
          unitPriceIqd: mix.estimatedPrice,
          primaryColor: mix.primaryColor,
          secondaryColor: mix.secondaryColor,
          detailsAr: mix.itemsSummaryAr,
          detailsEn: mix.itemsSummaryEn,
        },
        1
      );

      showCartFeedbackToast(mix.name);
    },
    [addCartItem, showCartFeedbackToast]
  );

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
  }, [lang]);

  useEffect(() => {
    const onPopState = () => {
      setIsAdminRoute(window.location.pathname.startsWith('/admin'));
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const navigateAdmin = (enter: boolean) => {
    const nextPath = enter ? '/admin' : '/';
    if (window.location.pathname !== nextPath) {
      window.history.pushState({}, '', nextPath);
    }
    setIsAdminRoute(enter);
    window.scrollTo({top: 0, behavior: 'smooth'});
  };

  const loadMenu = useCallback(
    async (silent = false) => {
      if (!silent) setLoading(true);
      try {
        const res = await fetch('/api/menu', {cache: 'no-store'});
        if (!res.ok) throw new Error('Failed to load menu');
        const data: MenuBundle = await res.json();
        setBundle(data);
        setError(null);
      } catch {
        // Fallback seamlessly to local project JSON file if API is offline
        if (staticMenuData && !bundle) {
          setBundle(staticMenuData as unknown as MenuBundle);
          setError(null);
        } else if (!silent && !bundle) {
          setError(lang === 'ar' ? 'تعذر تحميل المنيو حالياً' : 'Unable to load menu');
        }
      } finally {
        if (!silent) setLoading(false);
      }
    },
    [lang, bundle]
  );

  useEffect(() => {
    loadMenu();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Live cache invalidation polling on focus / interval
  useEffect(() => {
    if (isAdminRoute) return;
    const checkVersion = async () => {
      if (!bundle) return;
      try {
        const res = await fetch('/api/version', {cache: 'no-store'});
        if (!res.ok) return;
        const data = await res.json();
        if (typeof data.version === 'number' && data.version !== bundle.version) {
          loadMenu(true);
        }
      } catch {
        // ignore transient offline polling
      }
    };
    const timer = setInterval(checkVersion, 20000);
    window.addEventListener('focus', checkVersion);
    return () => {
      clearInterval(timer);
      window.removeEventListener('focus', checkVersion);
    };
  }, [bundle, isAdminRoute, loadMenu]);

  const categoryMap = useMemo(() => {
    const map = new Map<number, Category>();
    if (bundle) {
      for (const c of bundle.categories) map.set(c.id, c);
    }
    return map;
  }, [bundle]);

  const scoredResults = useMemo(() => {
    if (!bundle) return [];
    const effectiveBadge =
      sortFilter === 'popular' || sortFilter === 'new' || sortFilter === 'featured'
        ? sortFilter
        : searchFilters.badge;

    const scored = searchAndScoreProducts(
      bundle.products,
      categoryMap,
      {...searchFilters, badge: effectiveBadge},
      bundle.searchConfig,
      lang
    );

    if (sortFilter === 'price_asc') {
      return [...scored].sort((a, b) => a.product.price_iqd - b.product.price_iqd);
    }
    if (sortFilter === 'price_desc') {
      return [...scored].sort((a, b) => b.product.price_iqd - a.product.price_iqd);
    }
    return scored;
  }, [bundle, categoryMap, searchFilters, sortFilter, lang]);

  const filteredProducts = useMemo(() => scoredResults.map((s) => s.product), [scoredResults]);

  const hasActiveSearchOrFilter =
    searchFilters.query.trim().length > 0 ||
    searchFilters.minPrice !== null ||
    searchFilters.maxPrice !== null ||
    searchFilters.maxCalories !== null ||
    searchFilters.badge !== 'all';

  const newMenuItems = useMemo(() => {
    if (!bundle) return [];
    return bundle.products
      .filter((p) => p.badge === 'new' || p.badge === 'popular')
      .slice(0, 10);
  }, [bundle]);

  const favoriteProducts = useMemo(() => {
    if (!bundle) return [];
    return bundle.products.filter((p) => favoriteIds.includes(p.id));
  }, [bundle, favoriteIds]);

  const scrollToExplore = () => {
    setActiveTab('home');
    setTimeout(() => {
      menuExploreRef.current?.scrollIntoView({behavior: 'smooth', block: 'start'});
    }, 60);
  };

  const openCategoryFromAnywhere = (categoryId: number) => {
    setSearchFilters({
      query: '',
      categoryId,
      badge: 'all',
      minPrice: null,
      maxPrice: null,
      maxCalories: null,
    });
    setSortFilter('all');
    setActiveTab('home');
    setTimeout(() => {
      menuExploreRef.current?.scrollIntoView({behavior: 'smooth', block: 'start'});
    }, 80);
  };

  if (isAdminRoute) {
    return (
      <AdminPanel
        onExitAdmin={() => navigateAdmin(false)}
        onMenuUpdated={() => loadMenu(true)}
      />
    );
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F7F9F7] p-4 sm:p-8 max-w-7xl mx-auto space-y-6">
        <div className="h-80 rounded-[36px] bg-[#096841]/15 animate-pulse" />
        <div className="h-14 rounded-full bg-[#EFF3F0] animate-pulse max-w-2xl mx-auto" />
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {Array.from({length: 8}).map((_, i) => (
            <div key={i} className="h-64 rounded-[26px] bg-[#EFF3F0] animate-pulse" />
          ))}
        </div>
      </div>
    );
  }

  if (error || !bundle) {
    return (
      <div className="min-h-screen bg-[#F7F9F7] flex flex-col items-center justify-center p-6 text-center">
        <p className="text-base font-bold text-[#0D1813] mb-3">{error || 'Menu unavailable'}</p>
        <button
          type="button"
          onClick={() => loadMenu()}
          className="min-h-[44px] rounded-full bg-[#096841] text-white px-6 py-2.5 text-sm font-bold cursor-pointer"
        >
          {lang === 'ar' ? 'إعادة المحاولة' : 'Retry'}
        </button>
      </div>
    );
  }

  const {settings, searchConfig, categories, products, banners, customizationGroups} = bundle;
  const brandName = lang === 'ar' ? settings.name_ar : settings.name_en;
  const primaryColor = settings.primary_color || '#096841';

  const filterChips: Array<{id: SortFilter; ar: string; en: string}> = [
    {id: 'all', ar: 'الكل', en: 'All'},
    {id: 'popular', ar: 'الأكثر طلباً', en: 'Popular'},
    {id: 'new', ar: 'جديد', en: 'New'},
    {id: 'featured', ar: 'مميز', en: 'Featured'},
    {id: 'price_asc', ar: 'الأقل سعراً', en: 'Price Low'},
    {id: 'price_desc', ar: 'الأعلى سعراً', en: 'Price High'},
  ];

  const activeCategoryObj =
    searchFilters.categoryId !== 'all' ? categoryMap.get(searchFilters.categoryId) : undefined;

  const totalSavedBadgeCount = favoriteIds.length + savedMixes.length;

  return (
    <div className="min-h-screen bg-[#F7F9F7] text-[#0D1813] pb-24 md:pb-12">
      <OfflineIndicator lang={lang} />

      {/* Clean 3-Zone Top Bar Contract */}
      <header
        className="sticky top-0 z-30 text-white shadow-sm"
        style={{backgroundColor: primaryColor}}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-8 h-14 sm:h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single-line Brand Logo & Title */}
          <button
            type="button"
            onClick={() => {
              setActiveTab('home');
              setSearchFilters((prev) => ({...prev, categoryId: 'all'}));
              window.scrollTo({top: 0, behavior: 'smooth'});
            }}
            className="whitespace-nowrap shrink-0 cursor-pointer"
          >
            <BrandLogo
              variant="light"
              size="sm"
              brandName={brandName}
              customLogoUrl={settings.logo_url}
            />
          </button>

          {/* Zone 2: Concise Desktop Nav Links */}
          <nav className="hidden md:flex items-center gap-6 text-sm font-semibold text-emerald-50/90">
            <button
              type="button"
              onClick={() => setActiveTab('home')}
              className={`hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === 'home' ? 'text-white underline underline-offset-8' : ''
              }`}
            >
              {lang === 'ar' ? 'الرئيسية' : 'Home'}
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('categories')}
              className={`hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === 'categories' ? 'text-white underline underline-offset-8' : ''
              }`}
            >
              {lang === 'ar' ? 'التصنيفات' : 'Categories'}
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('favorites')}
              className={`hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === 'favorites' ? 'text-white underline underline-offset-8' : ''
              }`}
            >
              {lang === 'ar'
                ? `المفضلة (${totalSavedBadgeCount})`
                : `Saved (${totalSavedBadgeCount})`}
            </button>
            {Boolean(settings.wheel_enabled) && (
              <button
                type="button"
                onClick={() => setWheelOpen(true)}
                className="hover:text-amber-200 text-amber-200/95 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {lang === 'ar' ? 'العجلة' : 'Wheel'}
              </button>
            )}
            <button
              type="button"
              onClick={() => setActiveTab('info')}
              className={`hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === 'info' ? 'text-white underline underline-offset-8' : ''
              }`}
            >
              {lang === 'ar' ? 'معلومات المحل' : 'Store Info'}
            </button>
          </nav>

          {/* Zone 3: Cart & Language Actions */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setCartOpen(true)}
              aria-label={lang === 'ar' ? 'سلة الطلبات' : 'Order Cart'}
              className="relative inline-flex items-center gap-1.5 rounded-full bg-white text-[#096841] hover:bg-emerald-50 px-3.5 py-1.5 text-xs font-extrabold transition-colors min-h-[40px] whitespace-nowrap shrink-0 cursor-pointer shadow-sm"
            >
              <ShoppingBag className="w-4 h-4 shrink-0" />
              <span className="hidden sm:inline">{lang === 'ar' ? 'السلة' : 'Cart'}</span>
              {cartCount > 0 ? (
                <span className="min-w-[20px] h-5 px-1.5 rounded-full bg-amber-400 text-[#0D1813] text-[11px] font-extrabold inline-flex items-center justify-center tabular-nums">
                  {cartCount}
                </span>
              ) : (
                <span className="sm:hidden text-[11px] font-extrabold">
                  {lang === 'ar' ? 'السلة' : 'Cart'}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setLang((l) => (l === 'ar' ? 'en' : 'ar'))}
              className="inline-flex items-center gap-1.5 rounded-full bg-white/15 hover:bg-white/25 px-3 py-1.5 text-xs font-bold text-white transition-colors min-h-[40px] whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Globe className="w-3.5 h-3.5" />
              <span>{lang === 'ar' ? 'EN' : 'عربي'}</span>
            </button>
          </div>
        </div>
      </header>

      {/* TAB: HOME */}
      {activeTab === 'home' && (
        <main>
          <HeroSection
            settings={settings}
            lang={lang}
            onExploreClick={scrollToExplore}
            onOpenBuilder={
              settings.builder_enabled
                ? () => {
                    setMixToLoad(null);
                    setBuilderOpen(true);
                  }
                : undefined
            }
          />

          <div className="max-w-7xl mx-auto px-4 sm:px-8">
            {/* Admin-Configurable Advanced Search Bar */}
            <AdvancedSearchBar
              filters={searchFilters}
              onChangeFilters={setSearchFilters}
              config={searchConfig}
              categories={categories}
              categoryMap={categoryMap}
              scoredResults={scoredResults}
              lang={lang}
              onSelectProduct={setSelectedProduct}
              onSubmitSearch={scrollToExplore}
            />

            {/* Editorial Promotional Banners */}
            {Boolean(settings.banners_enabled) &&
              banners.length > 0 &&
              !hasActiveSearchOrFilter && (
                <section className="mt-8">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    {banners.map((banner) => (
                      <button
                        key={banner.id}
                        type="button"
                        onClick={() => {
                          if (banner.target_type === 'category' && banner.target_id) {
                            openCategoryFromAnywhere(banner.target_id);
                          } else if (banner.target_type === 'product' && banner.target_id) {
                            const targetProd = products.find((p) => p.id === banner.target_id);
                            if (targetProd) setSelectedProduct(targetProd);
                          }
                        }}
                        className="relative h-48 sm:h-52 rounded-[28px] overflow-hidden text-start shadow-sm group cursor-pointer"
                      >
                        <SmartImage
                          src={banner.image_url}
                          alt={lang === 'ar' ? banner.title_ar : banner.title_en}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/82 via-black/35 to-transparent p-5 flex flex-col justify-end text-white">
                          <h3 className="text-base sm:text-lg font-extrabold leading-snug">
                            {lang === 'ar' ? banner.title_ar : banner.title_en}
                          </h3>
                          <p className="text-xs text-white/85 line-clamp-1 mt-1">
                            {lang === 'ar' ? banner.subtitle_ar : banner.subtitle_en}
                          </p>
                        </div>
                      </button>
                    ))}
                  </div>
                </section>
              )}

            {/* New Menu Horizontal Showcase */}
            {!hasActiveSearchOrFilter &&
              searchFilters.categoryId === 'all' &&
              sortFilter === 'all' && (
                <section className="mt-10">
                  <div className="flex items-center justify-between mb-4">
                    <h2 className="text-xl sm:text-2xl font-extrabold text-[#0D1813]">
                      {lang === 'ar' ? 'جديد المنيو والأكثر طلباً' : 'New & Signature Selections'}
                    </h2>
                    <button
                      type="button"
                      onClick={() => setActiveTab('categories')}
                      className="text-xs sm:text-sm font-bold text-[#096841] hover:underline min-h-[44px] flex items-center whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      {lang === 'ar' ? 'جميع التصنيفات' : 'All Categories'}
                    </button>
                  </div>

                  <div className="flex gap-4 overflow-x-auto no-scrollbar pb-2">
                    {newMenuItems.map((item) => (
                      <div key={item.id} className="w-56 sm:w-64 shrink-0">
                        <ProductCard
                          product={item}
                          category={categoryMap.get(item.category_id)}
                          lang={lang}
                          isFavorite={isFavorite(item.id)}
                          onToggleFavorite={toggleFavorite}
                          onAddToCart={(p) => handleAddProductToCart(p, 1)}
                          onSelect={setSelectedProduct}
                        />
                      </div>
                    ))}
                  </div>
                </section>
              )}

            {/* Curved Emerald Special Arc Showcase */}
            {Boolean(settings.special_arc_enabled) &&
              !hasActiveSearchOrFilter &&
              searchFilters.categoryId === 'all' && (
                <SpecialArcShowcase
                  products={products}
                  categories={categories}
                  lang={lang}
                  primaryColor={primaryColor}
                  isFavorite={isFavorite}
                  onToggleFavorite={toggleFavorite}
                  onAddToCart={(p) => handleAddProductToCart(p, 1)}
                  onSelectProduct={setSelectedProduct}
                />
              )}

            {/* Full Interactive Menu Explorer */}
            <section ref={menuExploreRef} id="menu-explore" className="mt-10 scroll-mt-20">
              <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                <div>
                  <h2 className="text-xl sm:text-2xl font-extrabold text-[#0D1813]">
                    {hasActiveSearchOrFilter
                      ? lang === 'ar'
                        ? 'نتائج البحث المتقدم'
                        : 'Search Results'
                      : activeCategoryObj
                      ? lang === 'ar'
                        ? activeCategoryObj.name_ar
                        : activeCategoryObj.name_en
                      : lang === 'ar'
                      ? 'استكشف القائمة الكاملة'
                      : 'Explore Full Menu'}
                  </h2>
                  {activeCategoryObj && !hasActiveSearchOrFilter && (
                    <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
                      {lang === 'ar'
                        ? activeCategoryObj.description_ar
                        : activeCategoryObj.description_en}
                    </p>
                  )}
                </div>

                <span className="text-xs font-semibold text-slate-500 tabular-nums">
                  {filteredProducts.length} {lang === 'ar' ? 'صنف متاح' : 'items'}
                </span>
              </div>

              {/* Category Horizontal Selector */}
              <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-3">
                <button
                  type="button"
                  onClick={() => setSearchFilters((prev) => ({...prev, categoryId: 'all'}))}
                  className={`min-h-[44px] rounded-2xl px-4 py-2 text-xs sm:text-sm font-bold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    searchFilters.categoryId === 'all'
                      ? 'bg-[#096841] text-white shadow-sm'
                      : 'bg-[#EFF3F0] text-[#0D1813] hover:bg-emerald-950/10'
                  }`}
                >
                  {lang === 'ar' ? 'جميع التصنيفات' : 'All Categories'}
                </button>
                {categories.map((cat) => {
                  const active = searchFilters.categoryId === cat.id;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setSearchFilters((prev) => ({...prev, categoryId: cat.id}))}
                      className={`min-h-[44px] rounded-2xl px-3.5 py-2 text-xs sm:text-sm font-bold flex items-center gap-2 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                        active
                          ? 'text-white shadow-sm'
                          : 'bg-[#EFF3F0] text-[#0D1813] hover:bg-emerald-950/10'
                      }`}
                      style={active ? {backgroundColor: cat.accent_color || primaryColor} : undefined}
                    >
                      <img
                        src={cat.image_url}
                        alt=""
                        className="w-6 h-6 rounded-lg object-cover shrink-0"
                      />
                      <span>{lang === 'ar' ? cat.name_ar : cat.name_en}</span>
                    </button>
                  );
                })}
              </div>

              {/* Smart Sort & Filter Tabs */}
              <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-5">
                {filterChips.map((chip) => {
                  const active = sortFilter === chip.id;
                  return (
                    <button
                      key={chip.id}
                      type="button"
                      onClick={() => setSortFilter(chip.id)}
                      className={`min-h-[40px] rounded-xl px-3.5 py-1.5 text-xs font-bold whitespace-nowrap shrink-0 transition-colors cursor-pointer border ${
                        active
                          ? 'bg-[#0D1813] text-white border-[#0D1813]'
                          : 'bg-white text-slate-600 border-emerald-950/10 hover:text-[#0D1813]'
                      }`}
                    >
                      {chip[lang]}
                    </button>
                  );
                })}
              </div>

              {/* Products Grid or Empty State */}
              {filteredProducts.length === 0 ? (
                <div className="rounded-[32px] bg-white border border-emerald-950/8 p-10 text-center">
                  <Search className="w-10 h-10 text-slate-300 mx-auto mb-3" />
                  <h3 className="text-base font-extrabold text-[#0D1813]">
                    {lang === 'ar'
                      ? 'لم يتم العثور على منتجات مطابقة'
                      : 'No matching items found'}
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-500 mt-1">
                    {lang === 'ar'
                      ? 'جرّب البحث بكلمة أخرى أو أعد ضبط الفلاتر'
                      : 'Try another keyword or reset active filters'}
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setSearchFilters({
                        query: '',
                        categoryId: 'all',
                        badge: 'all',
                        minPrice: null,
                        maxPrice: null,
                        maxCalories: null,
                      });
                      setSortFilter('all');
                    }}
                    className="mt-4 min-h-[44px] rounded-full bg-[#096841] text-white px-6 py-2 text-xs font-bold cursor-pointer"
                  >
                    {lang === 'ar' ? 'إعادة عرض كل المنيو' : 'Reset Filters'}
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3.5 sm:gap-5">
                  {filteredProducts.map((product) => (
                    <ProductCard
                      key={product.id}
                      product={product}
                      category={categoryMap.get(product.category_id)}
                      lang={lang}
                      isFavorite={isFavorite(product.id)}
                      onToggleFavorite={toggleFavorite}
                      onAddToCart={(p) => handleAddProductToCart(p, 1)}
                      onSelect={setSelectedProduct}
                    />
                  ))}
                </div>
              )}
            </section>

            {/* Quiet Footer with BrandLogo, PWA Install & Discreet Admin Link */}
            <footer className="mt-14 pt-8 pb-6 border-t border-emerald-950/10 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
              <div className="flex flex-wrap items-center justify-center sm:justify-start gap-3">
                <BrandLogo
                  variant="dark"
                  size="sm"
                  brandName={brandName}
                  customLogoUrl={settings.logo_url}
                />
                <span aria-hidden="true">·</span>
                <span>{lang === 'ar' ? settings.address_ar : settings.address_en}</span>
              </div>
              <div className="flex items-center gap-3">
                <PWAInstallButton lang={lang} />
                <button
                  type="button"
                  onClick={() => navigateAdmin(true)}
                  className="hover:text-[#096841] font-semibold min-h-[40px] px-2 cursor-pointer"
                >
                  {lang === 'ar' ? 'الإدارة' : 'Admin'}
                </button>
              </div>
            </footer>
          </div>
        </main>
      )}

      {/* TAB: CATEGORIES */}
      {activeTab === 'categories' && (
        <main className="max-w-7xl mx-auto px-4 sm:px-8 py-6">
          <div className="mb-6">
            <h1 className="text-2xl sm:text-3xl font-extrabold text-[#0D1813]">
              {lang === 'ar' ? 'تصنيفات المنيو' : 'Menu Categories'}
            </h1>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
            {categories.map((cat) => {
              const count = products.filter((p) => p.category_id === cat.id).length;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => openCategoryFromAnywhere(cat.id)}
                  className="group relative h-48 sm:h-52 rounded-[30px] overflow-hidden text-start shadow-sm hover:shadow-xl transition-all active:scale-[0.985] cursor-pointer"
                >
                  <SmartImage
                    src={cat.cover_url || cat.image_url}
                    alt={lang === 'ar' ? cat.name_ar : cat.name_en}
                    fallbackColor={cat.accent_color}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent p-5 flex flex-col justify-end text-white">
                    <span className="text-[11px] font-bold text-emerald-200 tabular-nums">
                      {count} {lang === 'ar' ? 'منتج' : 'items'}
                    </span>
                    <h2 className="text-xl font-extrabold mt-0.5">
                      {lang === 'ar' ? cat.name_ar : cat.name_en}
                    </h2>
                    <p className="text-xs text-white/80 line-clamp-1 mt-0.5">
                      {lang === 'ar' ? cat.description_ar : cat.description_en}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </main>
      )}

      {/* TAB: FAVORITES & SAVED MIXES */}
      {activeTab === 'favorites' && (
        <main className="max-w-7xl mx-auto px-4 sm:px-8 py-6 space-y-10">
          {/* Saved Custom Drink Mixes */}
          <section>
            <div className="mb-4 flex items-center justify-between gap-3">
              <h1 className="text-2xl sm:text-3xl font-extrabold text-[#0D1813]">
                {lang === 'ar' ? 'تركيباتي المحفوظة' : 'My Saved Blends'}
              </h1>
              {Boolean(settings.builder_enabled) && (
                <button
                  type="button"
                  onClick={() => {
                    setMixToLoad(null);
                    setBuilderOpen(true);
                  }}
                  className="min-h-[42px] rounded-2xl bg-[#096841] text-white px-4 py-2 text-xs font-bold cursor-pointer whitespace-nowrap"
                >
                  {lang === 'ar' ? 'تركيبة جديدة' : 'New Blend'}
                </button>
              )}
            </div>

            {savedMixes.length === 0 ? (
              <div className="rounded-[28px] bg-white border border-emerald-950/8 p-8 text-center">
                <Bookmark className="w-9 h-9 text-emerald-700/35 mx-auto mb-2" />
                <p className="text-sm font-bold text-[#0D1813]">
                  {lang === 'ar'
                    ? 'لا توجد تركيبات محفوظة'
                    : 'No custom drink blends saved'}
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {savedMixes.map((mix) => (
                  <SavedMixCard
                    key={mix.id}
                    mix={mix}
                    lang={lang}
                    actionLabel={lang === 'ar' ? 'فتح وتعديل' : 'Open & Edit'}
                    onLoad={(loadedMix) => {
                      setMixToLoad(loadedMix);
                      setBuilderOpen(true);
                    }}
                    onAddToCart={handleAddMixToCart}
                    onDelete={deleteMix}
                  />
                ))}
              </div>
            )}
          </section>

          {/* Favorite Menu Products */}
          <section>
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-xl sm:text-2xl font-extrabold text-[#0D1813]">
                {lang === 'ar' ? 'المنتجات المفضلة' : 'Favorite Menu Items'}
              </h2>
              <span className="text-sm font-bold text-[#096841] tabular-nums">
                {favoriteProducts.length}
              </span>
            </div>

            {favoriteProducts.length === 0 ? (
              <div className="rounded-[32px] bg-white border border-emerald-950/8 p-10 text-center max-w-lg mx-auto">
                <Heart className="w-10 h-10 text-rose-200 mx-auto mb-3" />
                <h3 className="text-base font-extrabold text-[#0D1813]">
                  {lang === 'ar' ? 'لا توجد منتجات مفضلة بعد' : 'No favorites saved yet'}
                </h3>
                <button
                  type="button"
                  onClick={() => setActiveTab('home')}
                  className="mt-5 min-h-[44px] rounded-full bg-[#096841] text-white px-6 py-2.5 text-sm font-bold cursor-pointer"
                >
                  {lang === 'ar' ? 'تصفح المنيو' : 'Browse Menu'}
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3.5 sm:gap-5">
                {favoriteProducts.map((product) => (
                  <ProductCard
                    key={product.id}
                    product={product}
                    category={categoryMap.get(product.category_id)}
                    lang={lang}
                    isFavorite={true}
                    onToggleFavorite={toggleFavorite}
                    onAddToCart={(p) => handleAddProductToCart(p, 1)}
                    onSelect={setSelectedProduct}
                  />
                ))}
              </div>
            )}
          </section>
        </main>
      )}

      {/* TAB: STORE INFO */}
      {activeTab === 'info' && (
        <StoreInfoView
          settings={settings}
          lang={lang}
          onOpenAdmin={() => navigateAdmin(true)}
        />
      )}

      {/* Mobile Fixed Bottom Navigation Bar with Prominent Centered Wheel */}
      <nav
        aria-label={lang === 'ar' ? 'التنقل الرئيسي' : 'Primary Navigation'}
        className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-white/95 backdrop-blur-md border-t border-emerald-950/10 pb-safe shadow-[0_-8px_30px_rgba(0,0,0,0.08)]"
      >
        <div
          className={`grid items-end h-[58px] px-1 ${
            Boolean(settings.wheel_enabled) ? 'grid-cols-5' : 'grid-cols-4'
          }`}
        >
          <button
            type="button"
            onClick={() => {
              setActiveTab('home');
              window.scrollTo({top: 0, behavior: 'smooth'});
            }}
            className={`flex flex-col items-center justify-end pb-2 gap-1 h-full min-h-[44px] cursor-pointer transition-colors ${
              activeTab === 'home' ? 'text-[#096841]' : 'text-slate-400'
            }`}
          >
            <Home className={`w-[18px] h-[18px] ${activeTab === 'home' ? 'stroke-[2.4]' : ''}`} />
            <span className="text-[10px] font-bold tracking-tight leading-none whitespace-nowrap">
              {lang === 'ar' ? 'الرئيسية' : 'Home'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              setActiveTab('categories');
              window.scrollTo({top: 0, behavior: 'smooth'});
            }}
            className={`flex flex-col items-center justify-end pb-2 gap-1 h-full min-h-[44px] cursor-pointer transition-colors ${
              activeTab === 'categories' ? 'text-[#096841]' : 'text-slate-400'
            }`}
          >
            <Grid2X2
              className={`w-[18px] h-[18px] ${activeTab === 'categories' ? 'stroke-[2.4]' : ''}`}
            />
            <span className="text-[10px] font-bold tracking-tight leading-none whitespace-nowrap">
              {lang === 'ar' ? 'التصنيفات' : 'Categories'}
            </span>
          </button>

          {/* Center Prominent Wheel Button */}
          {Boolean(settings.wheel_enabled) && (
            <button
              type="button"
              onClick={() => setWheelOpen(true)}
              aria-label={lang === 'ar' ? 'عجلة المفاجآت' : 'Surprise Wheel'}
              className="relative flex flex-col items-center justify-end pb-2 h-full cursor-pointer group"
            >
              <span className="-mt-7 mb-1 w-[58px] h-[58px] rounded-full bg-gradient-to-br from-[#0E8353] via-[#096841] to-[#043320] ring-4 ring-[#F7F9F7] shadow-[0_10px_24px_-4px_rgba(9,104,65,0.55)] flex items-center justify-center group-active:scale-95 transition-transform">
                <svg
                  viewBox="0 0 64 64"
                  aria-hidden="true"
                  className="w-9 h-9 transition-transform duration-500 group-hover:rotate-45"
                >
                  <circle cx="32" cy="32" r="28" fill="#FFFFFF" opacity="0.16" />
                  <path d="M32,32 L32,6 A26,26 0 0,1 50.4,13.6 Z" fill="#FBBF24" />
                  <path d="M32,32 L50.4,13.6 A26,26 0 0,1 58,32 Z" fill="#FB7185" />
                  <path d="M32,32 L58,32 A26,26 0 0,1 50.4,50.4 Z" fill="#34D399" />
                  <path d="M32,32 L50.4,50.4 A26,26 0 0,1 32,58 Z" fill="#F59E0B" />
                  <path d="M32,32 L32,58 A26,26 0 0,1 13.6,50.4 Z" fill="#A78BFA" />
                  <path d="M32,32 L13.6,50.4 A26,26 0 0,1 6,32 Z" fill="#2DD4BF" />
                  <path d="M32,32 L6,32 A26,26 0 0,1 13.6,13.6 Z" fill="#F43F5E" />
                  <path d="M32,32 L13.6,13.6 A26,26 0 0,1 32,6 Z" fill="#FDE047" />
                  <circle
                    cx="32"
                    cy="32"
                    r="26"
                    fill="none"
                    stroke="#FFFFFF"
                    strokeWidth="2"
                  />
                  <circle cx="32" cy="32" r="7" fill="#FFFFFF" />
                  <circle cx="32" cy="32" r="3.5" fill="#096841" />
                </svg>
              </span>
              <span className="text-[10px] font-extrabold text-[#096841] tracking-tight leading-none whitespace-nowrap">
                {lang === 'ar' ? 'العجلة' : 'Wheel'}
              </span>
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              setActiveTab('favorites');
              window.scrollTo({top: 0, behavior: 'smooth'});
            }}
            className={`relative flex flex-col items-center justify-end pb-2 gap-1 h-full min-h-[44px] cursor-pointer transition-colors ${
              activeTab === 'favorites' ? 'text-[#096841]' : 'text-slate-400'
            }`}
          >
            <div className="relative">
              <Heart
                className={`w-[18px] h-[18px] ${
                  activeTab === 'favorites' ? 'fill-[#096841] stroke-[2.4]' : ''
                }`}
              />
              {totalSavedBadgeCount > 0 && (
                <span className="absolute -top-1.5 -end-2.5 min-w-[15px] h-[15px] px-1 rounded-full bg-rose-500 text-white text-[9px] font-bold flex items-center justify-center tabular-nums">
                  {totalSavedBadgeCount}
                </span>
              )}
            </div>
            <span className="text-[10px] font-bold tracking-tight leading-none whitespace-nowrap">
              {lang === 'ar' ? 'المفضلة' : 'Saved'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              setActiveTab('info');
              window.scrollTo({top: 0, behavior: 'smooth'});
            }}
            className={`flex flex-col items-center justify-end pb-2 gap-1 h-full min-h-[44px] cursor-pointer transition-colors ${
              activeTab === 'info' ? 'text-[#096841]' : 'text-slate-400'
            }`}
          >
            <Info className={`w-[18px] h-[18px] ${activeTab === 'info' ? 'stroke-[2.4]' : ''}`} />
            <span className="text-[10px] font-bold tracking-tight leading-none whitespace-nowrap">
              {lang === 'ar' ? 'المحل' : 'Info'}
            </span>
          </button>
        </div>
      </nav>

      {/* Compact Mobile-First Add-to-Cart Toast */}
      {cartFeedback && !cartOpen && (
        <div className="fixed top-[68px] sm:top-20 inset-x-4 sm:inset-x-auto sm:end-6 z-40 flex justify-center sm:justify-end pointer-events-none">
          <div className="pointer-events-auto inline-flex items-center gap-2.5 rounded-full bg-[#0D1813]/95 backdrop-blur-md text-white ps-2 pe-2 py-1.5 shadow-[0_12px_30px_-8px_rgba(13,24,19,0.45)] border border-white/10 max-w-[320px]">
            <span className="w-8 h-8 rounded-full bg-[#096841] text-white flex items-center justify-center shrink-0">
              <Check className="w-4 h-4" />
            </span>
            <div className="min-w-0 leading-tight">
              <p className="text-[11px] font-extrabold text-white whitespace-nowrap">
                {lang === 'ar' ? 'تمت الإضافة للسلة' : 'Added to cart'}
              </p>
              <p className="text-[10px] font-medium text-emerald-200/90 truncate max-w-[135px]">
                {cartFeedback}
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setCartFeedback(null);
                setCartOpen(true);
              }}
              className="inline-flex items-center gap-1 rounded-full bg-amber-400 hover:bg-amber-300 text-[#0D1813] px-3.5 min-h-[34px] text-[11px] font-extrabold whitespace-nowrap shrink-0 cursor-pointer transition-colors"
            >
              <ShoppingBag className="w-3.5 h-3.5" />
              <span>{lang === 'ar' ? 'السلة' : 'Cart'}</span>
            </button>
          </div>
        </div>
      )}

      {/* Product Details Modal */}
      <ProductDetailModal
        product={selectedProduct}
        categories={categories}
        allProducts={products}
        lang={lang}
        isFavorite={isFavorite}
        onToggleFavorite={toggleFavorite}
        onAddToCart={handleAddProductToCart}
        onSelectProduct={setSelectedProduct}
        onClose={() => setSelectedProduct(null)}
      />

      {/* Interactive Craft Your Drink Modal */}
      <DrinkBuilderModal
        key={mixToLoad?.id || (builderOpen ? 'open' : 'closed')}
        isOpen={builderOpen}
        groups={customizationGroups}
        lang={lang}
        savedMixes={savedMixes}
        onSaveMix={saveMix}
        onAddMixToCart={handleAddMixToCart}
        onDeleteMix={deleteMix}
        initialMixToLoad={mixToLoad}
        onClose={() => {
          setBuilderOpen(false);
          setMixToLoad(null);
        }}
      />

      {/* Interactive Discover Wheel Modal */}
      <DiscoverWheelModal
        isOpen={wheelOpen}
        products={products}
        lang={lang}
        onSelectProduct={setSelectedProduct}
        onClose={() => setWheelOpen(false)}
      />

      {/* Slide-Over Shopping Cart & WhatsApp Order Checkout */}
      <CartDrawer
        isOpen={cartOpen}
        items={cartItems}
        subtotalIqd={cartSubtotal}
        settings={settings}
        lang={lang}
        onUpdateQuantity={updateCartQty}
        onUpdateItemNote={updateCartItemNote}
        onRemoveItem={removeCartItem}
        onClearCart={clearCart}
        onClose={() => setCartOpen(false)}
      />
    </div>
  );
}
