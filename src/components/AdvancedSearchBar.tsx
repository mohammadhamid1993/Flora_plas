import React, {useEffect, useRef, useState} from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Clock,
  Flame,
  Search,
  SlidersHorizontal,
  TrendingUp,
  X,
} from 'lucide-react';
import type {Category, Language, Product, ProductBadge, SearchConfig} from '../types/menu';
import {formatIQD} from '../utils/format';
import {
  clearRecentSearches,
  getMatchSourceLabel,
  loadRecentSearches,
  saveRecentSearch,
  type ScoredProduct,
  type SearchFilterState,
} from '../utils/search';
import {SmartImage} from './SmartImage';

interface Props {
  filters: SearchFilterState;
  onChangeFilters: (next: SearchFilterState) => void;
  config: SearchConfig;
  categories: Category[];
  categoryMap: Map<number, Category>;
  scoredResults: ScoredProduct[];
  lang: Language;
  onSelectProduct: (product: Product) => void;
  onSubmitSearch: () => void;
}

export const AdvancedSearchBar: React.FC<Props> = ({
  filters,
  onChangeFilters,
  config,
  categories,
  categoryMap,
  scoredResults,
  lang,
  onSelectProduct,
  onSubmitSearch,
}) => {
  const [focused, setFocused] = useState(false);
  const [filtersExpanded, setFiltersExpanded] = useState(false);
  const [recentSearches, setRecentSearches] = useState<string[]>(() => loadRecentSearches());
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const onOutsideClick = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setFocused(false);
      }
    };
    document.addEventListener('mousedown', onOutsideClick);
    return () => document.removeEventListener('mousedown', onOutsideClick);
  }, []);

  if (!config.enabled) return null;

  const placeholder = lang === 'ar' ? config.placeholder_ar : config.placeholder_en;
  const trending = lang === 'ar' ? config.trending_ar : config.trending_en;

  const activeAdvancedCount =
    (filters.minPrice !== null || filters.maxPrice !== null ? 1 : 0) +
    (filters.maxCalories !== null ? 1 : 0) +
    (filters.badge !== 'all' ? 1 : 0) +
    (filters.categoryId !== 'all' ? 1 : 0);

  const hasQuery = filters.query.trim().length > 0;
  const previewResults = scoredResults.slice(0, config.max_results_preview || 6);

  const commitQuery = (q: string) => {
    const updated = saveRecentSearch(q);
    setRecentSearches(updated);
    onChangeFilters({...filters, query: q});
    setFocused(false);
    onSubmitSearch();
  };

  const resetAllFilters = () => {
    onChangeFilters({
      query: '',
      categoryId: 'all',
      badge: 'all',
      minPrice: null,
      maxPrice: null,
      maxCalories: null,
    });
  };

  const pricePresets = [
    {labelAr: 'الكل', labelEn: 'Any', min: null, max: null},
    {labelAr: 'حتى ٥,٠٠٠', labelEn: '≤ 5,000', min: null, max: 5000},
    {labelAr: '٥,٠٠٠ – ٧,٠٠٠', labelEn: '5k – 7k', min: 5000, max: 7000},
    {labelAr: 'فوق ٧,٠٠٠', labelEn: '7,000+', min: 7000, max: null},
  ];

  const caloriePresets = [
    {labelAr: 'الكل', labelEn: 'Any', max: null},
    {labelAr: 'خفيف (≤ ١٨٠ سعرة)', labelEn: 'Light (≤ 180 kcal)', max: 180},
    {labelAr: 'متوسط (≤ ٣٢٠ سعرة)', labelEn: 'Moderate (≤ 320 kcal)', max: 320},
  ];

  const badgeOptions: Array<{id: ProductBadge | 'all'; ar: string; en: string}> = [
    {id: 'all', ar: 'الكل', en: 'All'},
    {id: 'popular', ar: 'الأكثر طلباً', en: 'Popular'},
    {id: 'new', ar: 'جديد', en: 'New'},
    {id: 'featured', ar: 'مميز', en: 'Featured'},
  ];

  return (
    <div ref={containerRef} className="relative mt-6 max-w-3xl mx-auto z-20">
      {/* Main Search Input Container */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          commitQuery(filters.query);
        }}
        className={`relative flex items-center rounded-2xl sm:rounded-full bg-white border transition-all shadow-sm ${
          focused
            ? 'border-[#096841] shadow-[0_14px_36px_-12px_rgba(9,104,65,0.22)]'
            : 'border-emerald-950/10 hover:border-emerald-950/20'
        }`}
      >
        <Search className="w-5 h-5 text-[#096841] ms-4 shrink-0 pointer-events-none" />

        <input
          type="search"
          value={filters.query}
          onFocus={() => setFocused(true)}
          onChange={(e) => {
            onChangeFilters({...filters, query: e.target.value});
            setFocused(true);
          }}
          placeholder={placeholder}
          aria-label={lang === 'ar' ? 'البحث في المنيو' : 'Search menu'}
          className="flex-1 bg-transparent px-3 py-3.5 text-sm font-medium text-[#0D1813] placeholder:text-slate-400 outline-none min-h-[50px] min-w-0"
        />

        {hasQuery && (
          <button
            type="button"
            onClick={() => onChangeFilters({...filters, query: ''})}
            aria-label={lang === 'ar' ? 'مسح البحث' : 'Clear search'}
            className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-full hover:bg-slate-100 text-slate-500 cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        )}

        {/* Advanced Filter Toggle */}
        <button
          type="button"
          onClick={() => setFiltersExpanded((v) => !v)}
          aria-expanded={filtersExpanded}
          className={`me-1.5 min-h-[40px] px-3.5 rounded-xl sm:rounded-full text-xs font-bold flex items-center gap-1.5 transition-colors shrink-0 cursor-pointer ${
            filtersExpanded || activeAdvancedCount > 0
              ? 'bg-[#096841] text-white'
              : 'bg-[#EFF3F0] text-[#0D1813] hover:bg-emerald-950/10'
          }`}
        >
          <SlidersHorizontal className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">
            {lang === 'ar' ? 'فلترة متقدمة' : 'Filters'}
          </span>
          {activeAdvancedCount > 0 && (
            <span className="tabular-nums text-[11px] font-extrabold">({activeAdvancedCount})</span>
          )}
        </button>
      </form>

      {/* Trending Keywords Quick Row (Always accessible under search bar when configured) */}
      {trending.length > 0 && !focused && !filtersExpanded && (
        <div className="mt-2.5 flex items-center gap-2 overflow-x-auto no-scrollbar px-1">
          <span className="inline-flex items-center gap-1 text-[11px] font-bold text-slate-500 shrink-0">
            <TrendingUp className="w-3.5 h-3.5 text-[#096841]" />
            <span>{lang === 'ar' ? 'رائج:' : 'Trending:'}</span>
          </span>
          {trending.map((term) => {
            const isSelected = filters.query.trim() === term;
            return (
              <button
                key={term}
                type="button"
                onClick={() => commitQuery(isSelected ? '' : term)}
                className={`text-xs font-semibold px-3 py-1 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  isSelected
                    ? 'bg-[#096841] text-white'
                    : 'bg-[#EFF3F0] text-slate-700 hover:bg-emerald-950/10 hover:text-[#0D1813]'
                }`}
              >
                {term}
              </button>
            );
          })}
        </div>
      )}

      {/* Instant Search Suggestions Dropdown */}
      {focused && config.suggestions_enabled && (
        <div className="mt-2 rounded-[26px] bg-white border border-emerald-950/12 shadow-[0_24px_60px_-15px_rgba(13,24,19,0.2)] overflow-hidden">
          {!hasQuery ? (
            <div className="p-4 sm:p-5 space-y-4">
              {recentSearches.length > 0 && (
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-bold text-slate-500 flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5" />
                      <span>{lang === 'ar' ? 'عمليات البحث الأخيرة' : 'Recent Searches'}</span>
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        clearRecentSearches();
                        setRecentSearches([]);
                      }}
                      className="text-[11px] font-semibold text-slate-400 hover:text-rose-600 cursor-pointer"
                    >
                      {lang === 'ar' ? 'مسح السجل' : 'Clear'}
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {recentSearches.map((term) => (
                      <button
                        key={term}
                        type="button"
                        onClick={() => commitQuery(term)}
                        className="min-h-[36px] rounded-xl bg-[#F8FAF8] hover:bg-[#EFF3F0] border border-emerald-950/8 px-3 py-1.5 text-xs font-semibold text-[#0D1813] cursor-pointer"
                      >
                        {term}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {trending.length > 0 && (
                <div>
                  <span className="text-xs font-bold text-slate-500 flex items-center gap-1.5 mb-2">
                    <TrendingUp className="w-3.5 h-3.5 text-[#096841]" />
                    <span>{lang === 'ar' ? 'الأكثر بحثاً' : 'Popular Searches'}</span>
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {trending.map((term) => (
                      <button
                        key={term}
                        type="button"
                        onClick={() => commitQuery(term)}
                        className="min-h-[36px] rounded-xl bg-[#EFF3F0] hover:bg-[#096841] hover:text-white px-3 py-1.5 text-xs font-semibold text-[#0D1813] transition-colors cursor-pointer"
                      >
                        {term}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ) : previewResults.length === 0 ? (
            <div className="p-6 text-center">
              <p className="text-sm font-bold text-[#0D1813]">
                {lang === 'ar' ? 'لا توجد نتائج مطابقة لبحثك' : 'No matching items found'}
              </p>
              <p className="text-xs text-slate-500 mt-1">
                {lang === 'ar'
                  ? 'جرب كلمة أخرى مثل: مانجو، فستق، أو موهيتو'
                  : 'Try another keyword like mango, pistachio, or mojito'}
              </p>
            </div>
          ) : (
            <div>
              <div className="px-4 py-2.5 bg-[#F8FAF8] border-b border-emerald-950/8 flex items-center justify-between text-xs">
                <span className="font-bold text-slate-600 tabular-nums">
                  {lang === 'ar'
                    ? `تم العثور على ${scoredResults.length} نتيجة`
                    : `${scoredResults.length} matching results`}
                </span>
                <button
                  type="button"
                  onClick={() => commitQuery(filters.query)}
                  className="font-bold text-[#096841] hover:underline inline-flex items-center gap-1 cursor-pointer"
                >
                  <span>{lang === 'ar' ? 'عرض جميع النتائج' : 'View all results'}</span>
                  {lang === 'ar' ? (
                    <ArrowLeft className="w-3.5 h-3.5" />
                  ) : (
                    <ArrowRight className="w-3.5 h-3.5" />
                  )}
                </button>
              </div>

              <div className="divide-y divide-emerald-950/6 max-h-[340px] overflow-y-auto">
                {previewResults.map(({product, matchSource, matchHint}) => {
                  const cat = categoryMap.get(product.category_id);
                  const hintLabel = getMatchSourceLabel(matchSource, matchHint, lang);
                  return (
                    <button
                      key={product.id}
                      type="button"
                      onClick={() => {
                        saveRecentSearch(filters.query);
                        setRecentSearches(loadRecentSearches());
                        setFocused(false);
                        onSelectProduct(product);
                      }}
                      className="w-full px-4 py-3 flex items-center gap-3.5 hover:bg-[#F8FAF8] transition-colors text-start cursor-pointer"
                    >
                      <div className="w-12 h-12 rounded-xl overflow-hidden bg-[#EFF3F0] shrink-0">
                        <SmartImage
                          src={product.thumbnail_url || product.image_url}
                          alt={lang === 'ar' ? product.name_ar : product.name_en}
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div className="flex-1 min-w-0">
                        <h4 className="text-sm font-bold text-[#0D1813] truncate">
                          {lang === 'ar' ? product.name_ar : product.name_en}
                        </h4>
                        <div className="flex items-center gap-1.5 text-[11px] text-slate-500 truncate mt-0.5">
                          <span>{cat ? (lang === 'ar' ? cat.name_ar : cat.name_en) : ''}</span>
                          {hintLabel && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="text-[#096841] font-semibold">{hintLabel}</span>
                            </>
                          )}
                        </div>
                      </div>
                      <span className="text-xs sm:text-sm font-extrabold text-[#096841] tabular-nums shrink-0">
                        {formatIQD(product.price_iqd, lang)}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Expandable Advanced Filters Drawer */}
      {filtersExpanded && (
        <div className="mt-3 rounded-[26px] bg-white border border-emerald-950/10 p-4 sm:p-5 shadow-md space-y-4">
          <div className="flex items-center justify-between border-b border-emerald-950/8 pb-3">
            <h3 className="text-sm font-extrabold text-[#0D1813]">
              {lang === 'ar' ? 'خيارات البحث المتقدم' : 'Advanced Search Filters'}
            </h3>
            <button
              type="button"
              onClick={resetAllFilters}
              className="text-xs font-bold text-rose-600 hover:underline cursor-pointer"
            >
              {lang === 'ar' ? 'إعادة ضبط الفلاتر' : 'Reset Filters'}
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Category Filter */}
            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1.5">
                {lang === 'ar' ? 'القسم' : 'Category'}
              </label>
              <select
                value={filters.categoryId}
                onChange={(e) =>
                  onChangeFilters({
                    ...filters,
                    categoryId: e.target.value === 'all' ? 'all' : Number(e.target.value),
                  })
                }
                className="w-full min-h-[42px] rounded-xl bg-[#F8FAF8] border border-emerald-950/12 px-3 py-2 text-xs font-semibold text-[#0D1813] outline-none focus:border-[#096841]"
              >
                <option value="all">{lang === 'ar' ? 'جميع التصنيفات' : 'All Categories'}</option>
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {lang === 'ar' ? cat.name_ar : cat.name_en}
                  </option>
                ))}
              </select>
            </div>

            {/* Badge / Highlight Filter */}
            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1.5">
                {lang === 'ar' ? 'التصنيف الخاص' : 'Highlight'}
              </label>
              <div className="flex flex-wrap gap-1.5">
                {badgeOptions.map((opt) => {
                  const active = filters.badge === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => onChangeFilters({...filters, badge: opt.id})}
                      className={`min-h-[38px] rounded-xl px-3 py-1.5 text-xs font-bold transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#096841] text-white'
                          : 'bg-[#EFF3F0] text-[#0D1813] hover:bg-emerald-950/10'
                      }`}
                    >
                      {lang === 'ar' ? opt.ar : opt.en}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Price Range Filter (Admin Controlled) */}
            {config.price_filter_enabled && (
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1.5">
                  {lang === 'ar' ? 'نطاق السعر (د.ع)' : 'Price Range (IQD)'}
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {pricePresets.map((preset) => {
                    const active =
                      filters.minPrice === preset.min && filters.maxPrice === preset.max;
                    return (
                      <button
                        key={preset.labelEn}
                        type="button"
                        onClick={() =>
                          onChangeFilters({
                            ...filters,
                            minPrice: preset.min,
                            maxPrice: preset.max,
                          })
                        }
                        className={`min-h-[36px] rounded-xl px-3 py-1.5 text-xs font-semibold tabular-nums transition-colors cursor-pointer ${
                          active
                            ? 'bg-[#0D1813] text-white'
                            : 'bg-[#F8FAF8] border border-emerald-950/10 text-[#0D1813] hover:bg-[#EFF3F0]'
                        }`}
                      >
                        {lang === 'ar' ? preset.labelAr : preset.labelEn}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Calories Filter (Admin Controlled) */}
            {config.calories_filter_enabled && (
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1.5 flex items-center gap-1">
                  <Flame className="w-3.5 h-3.5 text-amber-600" />
                  <span>{lang === 'ar' ? 'السعرات الحرارية' : 'Calories Limit'}</span>
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {caloriePresets.map((preset) => {
                    const active = filters.maxCalories === preset.max;
                    return (
                      <button
                        key={preset.labelEn}
                        type="button"
                        onClick={() => onChangeFilters({...filters, maxCalories: preset.max})}
                        className={`min-h-[36px] rounded-xl px-3 py-1.5 text-xs font-semibold tabular-nums transition-colors cursor-pointer ${
                          active
                            ? 'bg-amber-600 text-white'
                            : 'bg-[#F8FAF8] border border-emerald-950/10 text-[#0D1813] hover:bg-[#EFF3F0]'
                        }`}
                      >
                        {lang === 'ar' ? preset.labelAr : preset.labelEn}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
