import React from 'react';
import {Heart, Plus} from 'lucide-react';
import type {Category, Language, Product} from '../types/menu';
import {formatIQD} from '../utils/format';
import {SmartImage} from './SmartImage';

interface Props {
  product: Product;
  category?: Category;
  lang: Language;
  isFavorite: boolean;
  onToggleFavorite: (id: number) => void;
  onAddToCart?: (product: Product) => void;
  onSelect: (product: Product) => void;
}

const BADGE_LABELS: Record<'popular' | 'new' | 'featured', {ar: string; en: string}> = {
  popular: {ar: 'الأكثر طلباً', en: 'Popular'},
  new: {ar: 'جديد', en: 'New'},
  featured: {ar: 'مميز', en: 'Featured'},
};

export const ProductCard: React.FC<Props> = ({
  product,
  category,
  lang,
  isFavorite,
  onToggleFavorite,
  onAddToCart,
  onSelect,
}) => {
  const name = lang === 'ar' ? product.name_ar : product.name_en;
  const desc = lang === 'ar' ? product.description_ar : product.description_en;
  const catName = category ? (lang === 'ar' ? category.name_ar : category.name_en) : '';
  const badgeText = product.badge ? BADGE_LABELS[product.badge]?.[lang] : null;
  const accent = category?.accent_color || '#096841';

  return (
    <article
      onClick={() => onSelect(product)}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onSelect(product);
        }
      }}
      className="group relative flex flex-col rounded-[26px] bg-[#EFF3F0] p-3 transition-all duration-200 hover:-translate-y-0.5 hover:bg-white hover:shadow-[0_18px_40px_-16px_rgba(9,104,65,0.22)] active:scale-[0.985] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#096841]"
    >
      {/* Product Photo Container */}
      <div className="relative aspect-[4/3] w-full rounded-[20px] overflow-hidden bg-white">
        <SmartImage
          src={product.thumbnail_url || product.image_url}
          alt={name}
          fallbackColor={accent}
          className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
        />

        {/* Favorite Toggle Button (44x44px minimum touch target) */}
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onToggleFavorite(product.id);
          }}
          aria-label={lang === 'ar' ? 'إضافة للمفضلة' : 'Toggle favorite'}
          className="absolute top-2 end-2 min-h-[40px] min-w-[40px] flex items-center justify-center rounded-full bg-white/85 backdrop-blur-md shadow-sm hover:bg-white transition-transform active:scale-90 cursor-pointer"
        >
          <Heart
            className={`w-4.5 h-4.5 transition-colors ${
              isFavorite ? 'fill-rose-500 text-rose-500' : 'text-slate-600'
            }`}
          />
        </button>
      </div>

      {/* Card Metadata & Title */}
      <div className="flex flex-col flex-1 pt-3 px-1 pb-1">
        <div className="flex items-center gap-1.5 text-[11px] font-medium text-slate-500 truncate">
          <span className="truncate">{catName}</span>
          {badgeText && (
            <>
              <span aria-hidden="true">·</span>
              <span className="font-semibold" style={{color: accent}}>
                {badgeText}
              </span>
            </>
          )}
        </div>

        <h3 className="mt-1 text-base font-bold text-[#0D1813] leading-snug line-clamp-1">
          {name}
        </h3>

        <p className="mt-1 text-xs text-slate-600 line-clamp-1">{desc}</p>

        <div className="mt-3 pt-2 border-t border-emerald-950/6 flex items-center justify-between gap-2">
          <div className="min-w-0">
            <span className="block text-sm sm:text-base font-extrabold text-[#096841] tabular-nums">
              {formatIQD(product.price_iqd, lang)}
            </span>
            {product.serving_size && (
              <span className="block text-[10px] font-medium text-slate-500 tabular-nums truncate">
                {product.serving_size}
              </span>
            )}
          </div>

          {onAddToCart && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onAddToCart(product);
              }}
              aria-label={lang === 'ar' ? 'إضافة إلى السلة' : 'Add to cart'}
              className="min-h-[40px] min-w-[40px] px-2.5 rounded-2xl bg-[#096841] hover:bg-[#075233] text-white flex items-center justify-center gap-1 shadow-sm active:scale-95 transition-all cursor-pointer shrink-0"
            >
              <Plus className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>
    </article>
  );
};
