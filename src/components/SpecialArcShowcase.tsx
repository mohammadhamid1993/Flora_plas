import React, {useState} from 'react';
import {AnimatePresence, motion} from 'motion/react';
import {ArrowLeft, ArrowRight, Heart, ShoppingBag} from 'lucide-react';
import type {Category, Language, Product} from '../types/menu';
import {formatIQD} from '../utils/format';
import {SmartImage} from './SmartImage';

interface Props {
  products: Product[];
  categories: Category[];
  lang: Language;
  primaryColor: string;
  isFavorite: (id: number) => boolean;
  onToggleFavorite: (id: number) => void;
  onAddToCart?: (product: Product) => void;
  onSelectProduct: (product: Product) => void;
}

export const SpecialArcShowcase: React.FC<Props> = ({
  products,
  categories,
  lang,
  primaryColor,
  isFavorite,
  onToggleFavorite,
  onAddToCart,
  onSelectProduct,
}) => {
  const featured = products
    .filter((p) => p.badge === 'featured' || p.badge === 'popular')
    .slice(0, 5);
  const [activeIndex, setActiveIndex] = useState(0);

  if (featured.length === 0) return null;

  const active = featured[activeIndex] || featured[0];
  const category = categories.find((c) => c.id === active.category_id);
  const title = lang === 'ar' ? active.name_ar : active.name_en;
  const catName = category ? (lang === 'ar' ? category.name_ar : category.name_en) : '';
  const fav = isFavorite(active.id);

  return (
    <section className="my-10">
      <div className="flex items-center justify-between mb-4 px-1">
        <h2 className="text-xl sm:text-2xl font-extrabold text-[#0D1813]">
          {lang === 'ar' ? 'مختاراتنا لك' : 'Special For You'}
        </h2>
        <span className="text-xs font-medium text-slate-500 tabular-nums">
          {activeIndex + 1} / {featured.length}
        </span>
      </div>

      {/* Organic Curved Emerald Showcase */}
      <div
        className="relative overflow-hidden rounded-[36px] sm:rounded-[44px] text-white p-6 sm:p-8 lg:p-10 shadow-[0_24px_50px_-18px_rgba(9,104,65,0.4)]"
        style={{
          background: `radial-gradient(circle at 18% 15%, #108A58 0%, ${primaryColor || '#096841'} 45%, #053A24 100%)`,
        }}
      >
        <svg
          aria-hidden="true"
          className="pointer-events-none absolute -top-10 -start-10 w-[120%] h-40 opacity-15"
          viewBox="0 0 800 180"
          fill="none"
        >
          <path
            d="M0 160 Q400 10 800 160"
            stroke="#FFFFFF"
            strokeWidth="2"
            strokeDasharray="6 8"
          />
        </svg>

        <div className="relative z-10 grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
          {/* Circular Medallions along Arc */}
          <div className="md:col-span-5 flex items-center justify-center gap-3 sm:gap-4 flex-wrap md:flex-nowrap">
            {featured.map((item, idx) => {
              const isSelected = idx === activeIndex;
              const offsetY = idx === 1 || idx === 3 ? '-translate-y-2' : idx === 2 ? '-translate-y-4' : '';
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveIndex(idx)}
                  aria-label={lang === 'ar' ? item.name_ar : item.name_en}
                  className={`relative rounded-full overflow-hidden transition-all duration-200 cursor-pointer shrink-0 ${offsetY} ${
                    isSelected
                      ? 'w-16 h-16 sm:w-20 sm:h-20 ring-2 ring-amber-300 scale-105 shadow-xl'
                      : 'w-12 h-12 sm:w-14 sm:h-14 opacity-70 hover:opacity-100 border border-white/30'
                  }`}
                >
                  <SmartImage
                    src={item.thumbnail_url || item.image_url}
                    alt={lang === 'ar' ? item.name_ar : item.name_en}
                    className="w-full h-full object-cover"
                  />
                </button>
              );
            })}
          </div>

          {/* Spotlight Card */}
          <div className="md:col-span-7">
            <AnimatePresence mode="wait">
              <motion.div
                key={active.id}
                initial={{opacity: 0, y: 10}}
                animate={{opacity: 1, y: 0}}
                exit={{opacity: 0, y: -10}}
                transition={{duration: 0.22}}
                className="flex flex-col sm:flex-row items-center gap-5 bg-black/18 backdrop-blur-md rounded-3xl p-4 sm:p-5 border border-white/15"
              >
                <div
                  onClick={() => onSelectProduct(active)}
                  className="w-36 h-44 sm:w-40 sm:h-48 rounded-t-full rounded-b-[24px] overflow-hidden shrink-0 shadow-lg ring-1 ring-amber-200/35 cursor-pointer"
                >
                  <SmartImage
                    src={active.image_url}
                    alt={title}
                    className="w-full h-full object-cover hover:scale-105 transition-transform duration-300"
                  />
                </div>

                <div className="flex-1 text-center sm:text-start min-w-0">
                  <div className="flex items-center justify-center sm:justify-start gap-2 text-xs text-emerald-100/80 mb-1">
                    <span>{catName}</span>
                    {active.calories && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums">
                          {active.calories} {lang === 'ar' ? 'سعرة' : 'kcal'}
                        </span>
                      </>
                    )}
                  </div>

                  <h3 className="text-lg sm:text-xl font-bold text-white truncate">{title}</h3>
                  <p className="mt-1 text-xs sm:text-sm text-emerald-50/80 line-clamp-2">
                    {lang === 'ar' ? active.description_ar : active.description_en}
                  </p>

                  <div className="mt-4 flex flex-wrap items-center justify-center sm:justify-between gap-3">
                    <span className="text-lg font-extrabold text-amber-300 tabular-nums">
                      {formatIQD(active.price_iqd, lang)}
                    </span>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onToggleFavorite(active.id)}
                        aria-label={lang === 'ar' ? 'إضافة للمفضلة' : 'Toggle favorite'}
                        className="min-h-[44px] min-w-[44px] rounded-full bg-white/15 flex items-center justify-center hover:bg-white/25 transition-colors cursor-pointer"
                      >
                        <Heart
                          className={`w-5 h-5 ${fav ? 'fill-rose-400 text-rose-400' : 'text-white'}`}
                        />
                      </button>

                      {onAddToCart && (
                        <button
                          type="button"
                          onClick={() => onAddToCart(active)}
                          aria-label={lang === 'ar' ? 'إضافة للسلة' : 'Add to cart'}
                          className="min-h-[44px] min-w-[44px] rounded-full bg-amber-400 hover:bg-amber-300 text-[#0A0F0D] flex items-center justify-center transition-colors cursor-pointer shadow-sm"
                        >
                          <ShoppingBag className="w-4 h-4" />
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => onSelectProduct(active)}
                        className="inline-flex items-center gap-2 rounded-full bg-[#0A0F0D] px-5 py-2.5 text-xs sm:text-sm font-bold text-white hover:bg-black transition-colors min-h-[44px] whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        <span>{lang === 'ar' ? 'التفاصيل' : 'Details'}</span>
                        {lang === 'ar' ? (
                          <ArrowLeft className="w-4 h-4" />
                        ) : (
                          <ArrowRight className="w-4 h-4" />
                        )}
                      </button>
                    </div>
                  </div>
                </div>
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      </div>
    </section>
  );
};
