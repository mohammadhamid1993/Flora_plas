import React, {useEffect, useState} from 'react';
import {AnimatePresence, motion} from 'motion/react';
import {Flame, Heart, Minus, Plus, Scale, ShoppingBag, X, ZoomIn, ZoomOut} from 'lucide-react';
import type {Category, Language, Product, ProductOption} from '../types/menu';
import {formatIQD} from '../utils/format';
import {SmartImage} from './SmartImage';

interface Props {
  product: Product | null;
  categories: Category[];
  allProducts: Product[];
  lang: Language;
  isFavorite: (id: number) => boolean;
  onToggleFavorite: (id: number) => void;
  onAddToCart?: (
    product: Product,
    quantity: number,
    selectedOption?: ProductOption | null,
    note?: string
  ) => void;
  onSelectProduct: (product: Product) => void;
  onClose: () => void;
}

export const ProductDetailModal: React.FC<Props> = ({
  product,
  categories,
  allProducts,
  lang,
  isFavorite,
  onToggleFavorite,
  onAddToCart,
  onSelectProduct,
  onClose,
}) => {
  const [zoomed, setZoomed] = useState(false);
  const [quantity, setQuantity] = useState(1);
  const [selectedOptionIdx, setSelectedOptionIdx] = useState<number>(0);
  const [note, setNote] = useState('');

  useEffect(() => {
    setQuantity(1);
    setSelectedOptionIdx(0);
    setNote('');
    setZoomed(false);
  }, [product?.id]);

  if (!product) return null;

  const category = categories.find((c) => c.id === product.category_id);
  const name = lang === 'ar' ? product.name_ar : product.name_en;
  const secondaryName = lang === 'ar' ? product.name_en : product.name_ar;
  const desc = lang === 'ar' ? product.description_ar : product.description_en;
  const ingredients = lang === 'ar' ? product.ingredients_ar : product.ingredients_en;
  const catName = category ? (lang === 'ar' ? category.name_ar : category.name_en) : '';
  const fav = isFavorite(product.id);
  const accent = category?.accent_color || '#096841';

  const hasOptions = Array.isArray(product.options) && product.options.length > 0;
  const activeOption = hasOptions ? product.options[selectedOptionIdx] || product.options[0] : null;
  const effectiveUnitPrice = activeOption ? activeOption.price_iqd : product.price_iqd;

  const related = allProducts
    .filter((p) => p.category_id === product.category_id && p.id !== product.id)
    .slice(0, 6);

  return (
    <AnimatePresence>
      <div
        className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-sm p-4 sm:p-6"
        onClick={onClose}
      >
        <motion.div
          initial={{opacity: 0, y: 32, scale: 0.97}}
          animate={{opacity: 1, y: 0, scale: 1}}
          exit={{opacity: 0, y: 32, scale: 0.97}}
          transition={{duration: 0.25, ease: [0.16, 1, 0.3, 1]}}
          onClick={(e) => e.stopPropagation()}
          className="relative w-full max-w-2xl max-h-[calc(100dvh-2rem)] sm:max-h-[calc(100dvh-3rem)] overflow-y-auto rounded-[28px] sm:rounded-[32px] bg-[#F8FAF8] shadow-2xl border border-emerald-950/10"
        >

          {/* Header Controls */}
          <div className="sticky top-0 z-20 flex items-center justify-between px-5 py-3 bg-[#F8FAF8]/85 backdrop-blur-md">
            <button
              type="button"
              onClick={onClose}
              aria-label={lang === 'ar' ? 'إغلاق' : 'Close'}
              className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-full bg-white shadow-sm border border-emerald-950/10 hover:bg-slate-50 cursor-pointer"
            >
              <X className="w-5 h-5 text-[#0D1813]" />
            </button>

            <span className="text-xs font-semibold text-slate-500">{catName}</span>

            <button
              type="button"
              onClick={() => onToggleFavorite(product.id)}
              aria-label={lang === 'ar' ? 'المفضلة' : 'Favorite'}
              className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-full bg-white shadow-sm border border-emerald-950/10 hover:bg-slate-50 cursor-pointer"
            >
              <Heart
                className={`w-5 h-5 transition-colors ${
                  fav ? 'fill-rose-500 text-rose-500' : 'text-slate-600'
                }`}
              />
            </button>
          </div>

          <div className="px-5 pb-8">
            {/* Large Product Photography with Interactive Zoom */}
            <div className="relative aspect-[4/3] w-full rounded-[26px] overflow-hidden bg-white shadow-sm">
              <div
                className={`w-full h-full transition-transform duration-300 ${
                  zoomed ? 'scale-125 cursor-zoom-out' : 'scale-100 cursor-zoom-in'
                }`}
                onClick={() => setZoomed((z) => !z)}
              >
                <SmartImage
                  src={product.image_url}
                  alt={name}
                  fallbackColor={accent}
                  className="w-full h-full object-cover"
                />
              </div>

              <button
                type="button"
                onClick={() => setZoomed((z) => !z)}
                aria-label={lang === 'ar' ? 'تكبير الصورة' : 'Zoom image'}
                className="absolute bottom-3 end-3 min-h-[44px] min-w-[44px] flex items-center justify-center rounded-full bg-black/55 text-white backdrop-blur-md hover:bg-black/75 transition-colors cursor-pointer"
              >
                {zoomed ? <ZoomOut className="w-5 h-5" /> : <ZoomIn className="w-5 h-5" />}
              </button>
            </div>

            {/* Title & Price */}
            <div className="mt-5 flex flex-wrap items-start justify-between gap-4">
              <div className="min-w-0 flex-1">
                <h2 className="text-2xl sm:text-3xl font-extrabold text-[#0D1813] leading-snug">
                  {name}
                </h2>
                {secondaryName && secondaryName !== name && (
                  <p className="text-sm font-medium text-slate-500 mt-0.5">{secondaryName}</p>
                )}
              </div>

              <div className="text-end shrink-0">
                <span className="text-xl sm:text-2xl font-extrabold text-[#096841] tabular-nums">
                  {formatIQD(effectiveUnitPrice, lang)}
                </span>
              </div>
            </div>

            {/* Serving Size & Calories Metadata */}
            {(product.serving_size || product.calories) && (
              <div className="mt-4 flex flex-wrap items-center gap-4 text-xs sm:text-sm text-slate-600 py-3 border-y border-emerald-950/8">
                {product.serving_size && (
                  <div className="flex items-center gap-1.5">
                    <Scale className="w-4 h-4 text-[#096841]" />
                    <span>
                      {lang === 'ar' ? 'الحجم:' : 'Size:'}{' '}
                      <strong className="text-[#0D1813]">{product.serving_size}</strong>
                    </span>
                  </div>
                )}
                {product.calories !== null && (
                  <div className="flex items-center gap-1.5">
                    <Flame className="w-4 h-4 text-amber-600" />
                    <span className="tabular-nums">
                      {lang === 'ar' ? 'السعرات:' : 'Calories:'}{' '}
                      <strong className="text-[#0D1813]">
                        {product.calories} {lang === 'ar' ? 'سعرة حرارية' : 'kcal'}
                      </strong>
                    </span>
                  </div>
                )}
              </div>
            )}

            {/* Full Description */}
            <p className="mt-4 text-sm sm:text-base text-slate-700 leading-relaxed">{desc}</p>

            {/* Ingredients */}
            {ingredients.length > 0 && (
              <div className="mt-6">
                <h3 className="text-sm font-bold text-[#0D1813] mb-2.5">
                  {lang === 'ar' ? 'المكونات الطبيعية' : 'Natural Ingredients'}
                </h3>
                <div className="flex flex-wrap items-center gap-2 text-xs sm:text-sm text-slate-700">
                  {ingredients.map((ing, i) => (
                    <React.Fragment key={`${ing}-${i}`}>
                      {i > 0 && <span aria-hidden="true" className="text-slate-300">·</span>}
                      <span className="font-medium">{ing}</span>
                    </React.Fragment>
                  ))}
                </div>
              </div>
            )}

            {/* Size / Variant Options (when defined on product) */}
            {hasOptions && (
              <div className="mt-5">
                <h3 className="text-sm font-bold text-[#0D1813] mb-2">
                  {lang === 'ar' ? 'الخيارات' : 'Options'}
                </h3>
                <div className="flex flex-wrap gap-2">
                  {product.options.map((opt, idx) => {
                    const active = idx === selectedOptionIdx;
                    return (
                      <button
                        key={opt.id ?? idx}
                        type="button"
                        onClick={() => setSelectedOptionIdx(idx)}
                        className={`min-h-[42px] rounded-xl px-4 py-2 text-xs font-bold border transition-colors cursor-pointer ${
                          active
                            ? 'bg-[#096841] text-white border-[#096841]'
                            : 'bg-white text-[#0D1813] border-emerald-950/12 hover:bg-[#EFF3F0]'
                        }`}
                      >
                        <span>{lang === 'ar' ? opt.label_ar : opt.label_en}</span>
                        <span className="ms-1.5 tabular-nums opacity-85">
                          ({formatIQD(opt.price_iqd, lang)})
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Preparation Note */}
            {onAddToCart && (
              <div className="mt-5">
                <input
                  type="text"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder={
                    lang === 'ar' ? 'ملاحظة للتحضير (اختياري)' : 'Preparation note (optional)'
                  }
                  className="w-full min-h-[44px] rounded-2xl bg-white border border-emerald-950/12 px-4 py-2.5 text-sm outline-none focus:border-[#096841]"
                />
              </div>
            )}

            {/* Order Action Bar */}
            <div className="mt-5 flex items-center gap-3">
              {onAddToCart && (
                <div className="flex items-center gap-1 bg-white border border-emerald-950/12 rounded-2xl p-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    aria-label={lang === 'ar' ? 'تقليل الكمية' : 'Decrease'}
                    className="w-10 h-10 rounded-xl hover:bg-[#EFF3F0] flex items-center justify-center cursor-pointer"
                  >
                    <Minus className="w-4 h-4" />
                  </button>
                  <span className="w-8 text-center text-sm font-extrabold tabular-nums">
                    {quantity}
                  </span>
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => q + 1)}
                    aria-label={lang === 'ar' ? 'زيادة الكمية' : 'Increase'}
                    className="w-10 h-10 rounded-xl hover:bg-[#EFF3F0] flex items-center justify-center cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>
              )}

              {onAddToCart ? (
                <button
                  type="button"
                  onClick={() => {
                    onAddToCart(product, quantity, activeOption, note);
                    onClose();
                  }}
                  className="flex-1 min-h-[48px] rounded-2xl bg-[#096841] hover:bg-[#075233] text-white font-bold text-sm flex items-center justify-center gap-2 shadow-md transition-all cursor-pointer"
                >
                  <ShoppingBag className="w-4 h-4" />
                  <span>{lang === 'ar' ? 'إضافة للسلة' : 'Add to Cart'}</span>
                  <span className="tabular-nums opacity-90">
                    ({formatIQD(effectiveUnitPrice * quantity, lang)})
                  </span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => onToggleFavorite(product.id)}
                  className={`flex-1 min-h-[48px] rounded-2xl font-bold text-sm flex items-center justify-center gap-2.5 transition-all cursor-pointer ${
                    fav
                      ? 'bg-rose-50 text-rose-700 border border-rose-200 hover:bg-rose-100'
                      : 'bg-[#096841] text-white hover:bg-[#075233] shadow-md'
                  }`}
                >
                  <Heart className={`w-5 h-5 ${fav ? 'fill-rose-500 text-rose-500' : ''}`} />
                  <span>
                    {fav
                      ? lang === 'ar'
                        ? 'محفوظ في المفضلة'
                        : 'Saved in Favorites'
                      : lang === 'ar'
                      ? 'إضافة للمفضلة'
                      : 'Save to Favorites'}
                  </span>
                </button>
              )}
            </div>

            {/* Related Products */}
            {related.length > 0 && (
              <div className="mt-8 pt-6 border-t border-emerald-950/10">
                <h3 className="text-base font-bold text-[#0D1813] mb-3">
                  {lang === 'ar' ? 'منتجات مشابهة' : 'Related Selections'}
                </h3>
                <div className="flex gap-3 overflow-x-auto no-scrollbar pb-2">
                  {related.map((rel) => (
                    <button
                      key={rel.id}
                      type="button"
                      onClick={() => {
                        setZoomed(false);
                        onSelectProduct(rel);
                      }}
                      className="w-36 shrink-0 text-start rounded-2xl bg-white p-2 border border-emerald-950/8 hover:border-[#096841]/40 transition-colors cursor-pointer"
                    >
                      <div className="aspect-[4/3] rounded-xl overflow-hidden bg-[#EFF3F0]">
                        <SmartImage
                          src={rel.thumbnail_url || rel.image_url}
                          alt={lang === 'ar' ? rel.name_ar : rel.name_en}
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <p className="mt-2 text-xs font-bold text-[#0D1813] line-clamp-1">
                        {lang === 'ar' ? rel.name_ar : rel.name_en}
                      </p>
                      <p className="mt-0.5 text-xs font-bold text-[#096841] tabular-nums">
                        {formatIQD(rel.price_iqd, lang)}
                      </p>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
