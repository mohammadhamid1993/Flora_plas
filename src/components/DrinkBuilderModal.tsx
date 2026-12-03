import React, {useMemo, useState} from 'react';
import {motion} from 'motion/react';
import {
  Bookmark,
  BookmarkCheck,
  Check,
  Copy,
  Download,
  RotateCcw,
  Share2,
  ShoppingBag,
  X,
} from 'lucide-react';
import type {CustomizationGroup, CustomizationOption, Language} from '../types/menu';
import {
  downloadMixRecipeCard,
  formatIQD,
  type SavedMix,
  type SavedMixGroupDetail,
} from '../utils/format';
import {SavedMixCard} from './SavedMixCard';

interface Props {
  isOpen: boolean;
  groups: CustomizationGroup[];
  lang: Language;
  savedMixes: SavedMix[];
  onSaveMix: (mix: Omit<SavedMix, 'id' | 'createdAt'>) => SavedMix;
  onAddMixToCart?: (mix: Omit<SavedMix, 'id' | 'createdAt'>) => void;
  onDeleteMix: (id: string) => void;
  initialMixToLoad?: SavedMix | null;
  onClose: () => void;
}

const BASE_DRINK_PRICE = 3000;

export const DrinkBuilderModal: React.FC<Props> = ({
  isOpen,
  groups,
  lang,
  savedMixes,
  onSaveMix,
  onAddMixToCart,
  onDeleteMix,
  initialMixToLoad,
  onClose,
}) => {
  const [viewMode, setViewMode] = useState<'builder' | 'saved'>('builder');
  const [mixName, setMixName] = useState(() => initialMixToLoad?.name || '');
  const [selectedMap, setSelectedMap] = useState<Record<string, number[]>>(() => {
    if (initialMixToLoad) return initialMixToLoad.selectedMap;
    const initial: Record<string, number[]> = {};
    for (const g of groups) {
      if (g.options.length > 0) {
        initial[g.key] = [g.options[0].id];
      }
    }
    return initial;
  });
  const [copied, setCopied] = useState(false);
  const [justSaved, setJustSaved] = useState(false);

  const activeGroups = useMemo(
    () => groups.filter((g) => g.is_visible && g.options.length > 0),
    [groups]
  );

  const selectedOptions = useMemo(() => {
    const list: Array<{group: CustomizationGroup; option: CustomizationOption}> = [];
    for (const g of activeGroups) {
      const ids = selectedMap[g.key] || [];
      for (const opt of g.options) {
        if (ids.includes(opt.id)) {
          list.push({group: g, option: opt});
        }
      }
    }
    return list;
  }, [activeGroups, selectedMap]);

  const groupedDetails = useMemo((): SavedMixGroupDetail[] => {
    const result: SavedMixGroupDetail[] = [];
    for (const g of activeGroups) {
      const ids = selectedMap[g.key] || [];
      const chosenOpts = g.options.filter((opt) => ids.includes(opt.id));
      if (chosenOpts.length > 0) {
        result.push({
          groupKey: g.key,
          groupNameAr: g.name_ar,
          groupNameEn: g.name_en,
          options: chosenOpts.map((opt) => ({
            id: opt.id,
            nameAr: opt.name_ar,
            nameEn: opt.name_en,
            colorHex: opt.color_hex,
            extraPriceIqd: opt.extra_price_iqd,
          })),
        });
      }
    }
    return result;
  }, [activeGroups, selectedMap]);

  const estimatedPrice = useMemo(() => {
    const extras = selectedOptions.reduce((sum, item) => sum + item.option.extra_price_iqd, 0);
    return BASE_DRINK_PRICE + extras;
  }, [selectedOptions]);

  const visualState = useMemo(() => {
    const fruitOpts = selectedOptions.filter(
      (x) => x.group.key === 'fruit_base' || x.group.key === 'flavor'
    );
    const primaryColor = fruitOpts[0]?.option.color_hex || '#F59E0B';
    const secondaryColor = fruitOpts[1]?.option.color_hex || primaryColor;

    const milkOpt = selectedOptions.find((x) => x.group.key === 'milk')?.option;
    const hasMilk = milkOpt ? milkOpt.extra_price_iqd > 0 : false;

    const iceOpt = selectedOptions.find((x) => x.group.key === 'ice')?.option;
    const iceIdx =
      activeGroups.find((g) => g.key === 'ice')?.options.findIndex((o) => o.id === iceOpt?.id) ?? 2;

    const sizeOpt = selectedOptions.find((x) => x.group.key === 'size')?.option;
    const sizeIdx =
      activeGroups
        .find((g) => g.key === 'size')
        ?.options.findIndex((o) => o.id === sizeOpt?.id) ?? 1;

    const toppings = selectedOptions.filter((x) => x.group.key === 'topping').map((x) => x.option);
    const hasCream = toppings.some((t) => t.name_en.toLowerCase().includes('cream'));
    const hasBoba = toppings.some((t) => t.name_en.toLowerCase().includes('boba'));
    const hasGarnish = toppings.some(
      (t) =>
        t.name_en.toLowerCase().includes('pistachio') ||
        t.name_en.toLowerCase().includes('chia') ||
        t.name_en.toLowerCase().includes('honey')
    );

    return {
      primaryColor,
      secondaryColor,
      hasMilk,
      iceCount: Math.max(0, iceIdx * 2),
      cupScale: sizeIdx === 0 ? 0.88 : sizeIdx === 2 ? 1.08 : 0.98,
      hasCream,
      hasBoba,
      hasGarnish,
    };
  }, [selectedOptions, activeGroups]);

  if (!isOpen) return null;

  const toggleOption = (group: CustomizationGroup, optionId: number) => {
    setSelectedMap((prev) => {
      const current = prev[group.key] || [];
      if (group.selection_type === 'single') {
        return {...prev, [group.key]: [optionId]};
      }
      if (current.includes(optionId)) {
        return {...prev, [group.key]: current.filter((id) => id !== optionId)};
      }
      return {...prev, [group.key]: [...current, optionId]};
    });
  };

  const handleReset = () => {
    const reset: Record<string, number[]> = {};
    for (const g of activeGroups) {
      if (g.options.length > 0) reset[g.key] = [g.options[0].id];
    }
    setSelectedMap(reset);
    setMixName('');
  };

  const getSuggestedName = () => {
    const fruits = groupedDetails.find((d) => d.groupKey === 'fruit_base')?.options || [];
    if (fruits.length > 0) {
      const names = fruits
        .slice(0, 2)
        .map((f) => (lang === 'ar' ? f.nameAr : f.nameEn))
        .join(lang === 'ar' ? ' و' : ' & ');
      return lang === 'ar' ? `توليفة ${names}` : `${names} Blend`;
    }
    return lang === 'ar' ? 'توليفة فلورا الخاصة' : 'Flora Custom Blend';
  };

  const buildSummaryItems = (targetLang: Language) =>
    groupedDetails.map(
      (g) =>
        `${targetLang === 'ar' ? g.groupNameAr : g.groupNameEn}: ${g.options
          .map((o) => (targetLang === 'ar' ? o.nameAr : o.nameEn))
          .join(targetLang === 'ar' ? '، ' : ', ')}`
    );

  const buildTextSummary = () => {
    const title = mixName.trim() || getSuggestedName();
    const lines = buildSummaryItems(lang).map((line) => `• ${line}`);
    return `${title}\n${lines.join('\n')}\n${
      lang === 'ar' ? 'السعر التقديري:' : 'Estimated Price:'
    } ${formatIQD(estimatedPrice, lang)}`;
  };

  const handleCopyRecipe = async () => {
    try {
      await navigator.clipboard.writeText(buildTextSummary());
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleSaveRecipe = () => {
    const finalName = mixName.trim() || getSuggestedName();
    onSaveMix({
      name: finalName,
      selectedMap,
      details: groupedDetails,
      itemsSummaryAr: buildSummaryItems('ar'),
      itemsSummaryEn: buildSummaryItems('en'),
      estimatedPrice,
      primaryColor: visualState.primaryColor,
      secondaryColor: visualState.secondaryColor,
      visual: {
        hasMilk: visualState.hasMilk,
        hasCream: visualState.hasCream,
        hasBoba: visualState.hasBoba,
        hasGarnish: visualState.hasGarnish,
        iceCount: visualState.iceCount,
      },
    });
    setJustSaved(true);
    setTimeout(() => setJustSaved(false), 2400);
  };

  const handleDownloadCard = () => {
    const finalName = mixName.trim() || getSuggestedName();
    downloadMixRecipeCard(
      {
        name: finalName,
        items: buildSummaryItems(lang),
        estimatedPrice,
        primaryColor: visualState.primaryColor,
        secondaryColor: visualState.secondaryColor,
      },
      lang
    );
  };

  const handleShareRecipe = async () => {
    const text = buildTextSummary();
    if (navigator.share) {
      try {
        await navigator.share({
          title: mixName.trim() || getSuggestedName(),
          text,
        });
        return;
      } catch {
        // user cancelled or unsupported
      }
    }
    await handleCopyRecipe();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-sm p-4 sm:p-6"
      onClick={onClose}
    >
      <motion.div
        initial={{opacity: 0, y: 32, scale: 0.97}}
        animate={{opacity: 1, y: 0, scale: 1}}
        transition={{duration: 0.25, ease: [0.16, 1, 0.3, 1]}}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-4xl max-h-[calc(100dvh-2rem)] sm:max-h-[calc(100dvh-3rem)] overflow-hidden flex flex-col rounded-[28px] sm:rounded-[32px] bg-[#F8FAF8] shadow-2xl border border-emerald-950/10"
      >
        {/* Modal Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 bg-white border-b border-emerald-950/8 shrink-0">
          <h2 className="text-lg sm:text-xl font-extrabold text-[#0D1813]">
            {lang === 'ar' ? 'اصنع مشروبك' : 'Craft Your Drink'}
          </h2>

          <div className="flex items-center gap-2">
            {/* Switch between Builder & Saved Mixes */}
            <div className="flex items-center gap-1 p-1 rounded-xl bg-[#EFF3F0]">
              <button
                type="button"
                onClick={() => setViewMode('builder')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors whitespace-nowrap cursor-pointer ${
                  viewMode === 'builder'
                    ? 'bg-white text-[#096841] shadow-sm'
                    : 'text-slate-600 hover:text-[#0D1813]'
                }`}
              >
                {lang === 'ar' ? 'التخصيص' : 'Builder'}
              </button>
              <button
                type="button"
                onClick={() => setViewMode('saved')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors whitespace-nowrap cursor-pointer tabular-nums ${
                  viewMode === 'saved'
                    ? 'bg-white text-[#096841] shadow-sm'
                    : 'text-slate-600 hover:text-[#0D1813]'
                }`}
              >
                {lang === 'ar'
                  ? `المحفوظة (${savedMixes.length})`
                  : `Saved (${savedMixes.length})`}
              </button>
            </div>

            {viewMode === 'builder' && (
              <button
                type="button"
                onClick={handleReset}
                aria-label={lang === 'ar' ? 'إعادة ضبط' : 'Reset'}
                className="min-h-[42px] min-w-[42px] flex items-center justify-center rounded-full bg-[#EFF3F0] hover:bg-emerald-950/10 cursor-pointer"
              >
                <RotateCcw className="w-4 h-4 text-[#0D1813]" />
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label={lang === 'ar' ? 'إغلاق' : 'Close'}
              className="min-h-[42px] min-w-[42px] flex items-center justify-center rounded-full bg-[#EFF3F0] hover:bg-emerald-950/10 cursor-pointer"
            >
              <X className="w-5 h-5 text-[#0D1813]" />
            </button>
          </div>
        </div>

        {/* Body */}
        {viewMode === 'saved' ? (
          <div className="flex-1 overflow-y-auto p-5">
            {savedMixes.length === 0 ? (
              <div className="rounded-[28px] bg-white border border-emerald-950/8 p-10 text-center max-w-md mx-auto my-6">
                <Bookmark className="w-10 h-10 text-emerald-700/40 mx-auto mb-3" />
                <h3 className="text-base font-extrabold text-[#0D1813]">
                  {lang === 'ar' ? 'لا توجد تركيبات محفوظة' : 'No saved blends yet'}
                </h3>
                <button
                  type="button"
                  onClick={() => setViewMode('builder')}
                  className="mt-4 min-h-[44px] rounded-full bg-[#096841] text-white px-6 py-2 text-xs font-bold cursor-pointer"
                >
                  {lang === 'ar' ? 'ابدأ التصميم' : 'Start Crafting'}
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {savedMixes.map((mix) => (
                  <SavedMixCard
                    key={mix.id}
                    mix={mix}
                    lang={lang}
                    actionLabel={lang === 'ar' ? 'تحميل للتعديل' : 'Load in Builder'}
                    onLoad={(loadedMix) => {
                      setSelectedMap(loadedMix.selectedMap);
                      setMixName(loadedMix.name);
                      setViewMode('builder');
                    }}
                    onAddToCart={onAddMixToCart ? (m) => onAddMixToCart(m) : undefined}
                    onDelete={onDeleteMix}
                  />
                ))}
              </div>
            )}
          </div>
        ) : (
          <div className="flex-1 overflow-y-auto grid grid-cols-1 md:grid-cols-12 gap-6 p-5">
            {/* Live Cup Visualizer & Save/Export Controls */}
            <div className="md:col-span-5 flex flex-col items-center justify-between rounded-[28px] bg-gradient-to-b from-[#096841] to-[#042E1C] text-white p-6">
              <div
                className="relative transition-transform duration-300 my-2"
                style={{transform: `scale(${visualState.cupScale})`}}
              >
                <svg viewBox="0 0 200 260" className="w-40 h-52 drop-shadow-2xl">
                  <defs>
                    <linearGradient id="drinkGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor={visualState.primaryColor} />
                      <stop offset="100%" stopColor={visualState.secondaryColor} />
                    </linearGradient>
                    <clipPath id="cupClip">
                      <path d="M44 68 L156 68 L138 232 C137 240 130 246 122 246 L78 246 C70 246 63 240 62 232 Z" />
                    </clipPath>
                  </defs>

                  <path
                    d="M116 14 L104 90"
                    stroke="#ECFDF5"
                    strokeWidth="8"
                    strokeLinecap="round"
                    opacity="0.9"
                  />

                  <g clipPath="url(#cupClip)">
                    <rect x="36" y="88" width="128" height="165" fill="url(#drinkGrad)" />
                    {visualState.hasMilk && (
                      <path
                        d="M40 165 Q80 140 105 170 T160 160 L160 250 L40 250 Z"
                        fill="#FFFFFF"
                        opacity="0.38"
                      />
                    )}
                    {Array.from({length: visualState.iceCount}).map((_, idx) => (
                      <rect
                        key={idx}
                        x={62 + (idx % 3) * 26}
                        y={96 + Math.floor(idx / 3) * 22}
                        width="18"
                        height="18"
                        rx="4"
                        fill="#FFFFFF"
                        opacity="0.45"
                        transform={`rotate(${idx * 15} ${71 + (idx % 3) * 26} ${
                          105 + Math.floor(idx / 3) * 22
                        })`}
                      />
                    ))}
                    {visualState.hasBoba &&
                      [68, 84, 100, 116, 130, 76, 92, 108, 122].map((cx, i) => (
                        <circle
                          key={i}
                          cx={cx}
                          cy={i > 4 ? 220 : 234}
                          r="6.5"
                          fill="#1C1917"
                          opacity="0.88"
                        />
                      ))}
                  </g>

                  {visualState.hasCream && (
                    <path
                      d="M50 86 C50 64 75 56 100 50 C125 56 150 64 150 86 Z"
                      fill="#FFFDF9"
                    />
                  )}
                  {visualState.hasGarnish && (
                    <g>
                      <circle cx="84" cy="84" r="3.5" fill="#15803D" />
                      <circle cx="102" cy="80" r="3" fill="#D97706" />
                      <circle cx="116" cy="85" r="3.5" fill="#15803D" />
                    </g>
                  )}

                  <path
                    d="M44 68 L156 68 L138 232 C137 240 130 246 122 246 L78 246 C70 246 63 240 62 232 Z"
                    fill="none"
                    stroke="rgba(255,255,255,0.65)"
                    strokeWidth="3.5"
                  />
                  <ellipse
                    cx="100"
                    cy="68"
                    rx="56"
                    ry="8"
                    fill="rgba(255,255,255,0.12)"
                    stroke="rgba(255,255,255,0.6)"
                    strokeWidth="2.5"
                  />
                </svg>
              </div>

              <div className="mt-3 text-center w-full space-y-3">
                <div>
                  <span className="text-xs text-emerald-100/80">
                    {lang === 'ar' ? 'السعر التقديري' : 'Estimated Price'}
                  </span>
                  <p className="text-2xl font-extrabold text-amber-300 tabular-nums mt-0.5">
                    {formatIQD(estimatedPrice, lang)}
                  </p>
                </div>

                <input
                  type="text"
                  value={mixName}
                  onChange={(e) => setMixName(e.target.value)}
                  placeholder={
                    lang === 'ar'
                      ? 'اسم التركيبة'
                      : 'Blend name'
                  }
                  className="w-full rounded-xl bg-white/12 border border-white/20 px-3.5 py-2.5 text-xs font-medium text-white placeholder:text-emerald-100/60 outline-none focus:bg-white/18 focus:border-amber-300/60"
                />

                {/* Primary Cart + Save Actions */}
                <div className="grid grid-cols-2 gap-2">
                  {onAddMixToCart && (
                    <button
                      type="button"
                      onClick={() => {
                        const finalName = mixName.trim() || getSuggestedName();
                        onAddMixToCart({
                          name: finalName,
                          selectedMap,
                          details: groupedDetails,
                          itemsSummaryAr: buildSummaryItems('ar'),
                          itemsSummaryEn: buildSummaryItems('en'),
                          estimatedPrice,
                          primaryColor: visualState.primaryColor,
                          secondaryColor: visualState.secondaryColor,
                          visual: {
                            hasMilk: visualState.hasMilk,
                            hasCream: visualState.hasCream,
                            hasBoba: visualState.hasBoba,
                            hasGarnish: visualState.hasGarnish,
                            iceCount: visualState.iceCount,
                          },
                        });
                        onClose();
                      }}
                      className="min-h-[44px] rounded-2xl bg-amber-400 hover:bg-amber-300 text-[#0D1813] px-3 py-2.5 text-xs font-extrabold flex items-center justify-center gap-1.5 transition-colors shadow-lg cursor-pointer"
                    >
                      <ShoppingBag className="w-4 h-4" />
                      <span>{lang === 'ar' ? 'إضافة للسلة' : 'Add to Cart'}</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={handleSaveRecipe}
                    className={`${
                      onAddMixToCart ? '' : 'col-span-2'
                    } min-h-[44px] rounded-2xl bg-white/15 hover:bg-white/25 border border-white/20 text-white px-3 py-2.5 text-xs font-extrabold flex items-center justify-center gap-1.5 transition-colors cursor-pointer`}
                  >
                    {justSaved ? (
                      <BookmarkCheck className="w-4 h-4 text-amber-300" />
                    ) : (
                      <Bookmark className="w-4 h-4" />
                    )}
                    <span>
                      {justSaved
                        ? lang === 'ar'
                          ? 'تم الحفظ'
                          : 'Saved'
                        : lang === 'ar'
                        ? 'حفظ التركيبة'
                        : 'Save Blend'}
                    </span>
                  </button>
                </div>

                {/* Secondary Actions: Download PNG Card, Share, Copy */}
                <div className="grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={handleDownloadCard}
                    className="min-h-[40px] rounded-xl bg-white/12 hover:bg-white/22 border border-white/15 px-2 py-2 text-[11px] font-bold text-white flex items-center justify-center gap-1 transition-colors cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>{lang === 'ar' ? 'كصورة' : 'Image'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleShareRecipe}
                    className="min-h-[40px] rounded-xl bg-white/12 hover:bg-white/22 border border-white/15 px-2 py-2 text-[11px] font-bold text-white flex items-center justify-center gap-1 transition-colors cursor-pointer"
                  >
                    <Share2 className="w-3.5 h-3.5" />
                    <span>{lang === 'ar' ? 'مشاركة' : 'Share'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleCopyRecipe}
                    className="min-h-[40px] rounded-xl bg-white/12 hover:bg-white/22 border border-white/15 px-2 py-2 text-[11px] font-bold text-white flex items-center justify-center gap-1 transition-colors cursor-pointer"
                  >
                    {copied ? (
                      <Check className="w-3.5 h-3.5 text-emerald-300" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                    <span>
                      {copied
                        ? lang === 'ar'
                          ? 'تم'
                          : 'Copied'
                        : lang === 'ar'
                        ? 'نسخ'
                        : 'Copy'}
                    </span>
                  </button>
                </div>
              </div>
            </div>

            {/* Interactive Selection Groups */}
            <div className="md:col-span-7 space-y-5">
              {activeGroups.map((group) => {
                const selectedIds = selectedMap[group.key] || [];
                return (
                  <div key={group.id} className="bg-white rounded-2xl p-4 border border-emerald-950/8">
                    <div className="flex items-center justify-between mb-3">
                      <h3 className="text-sm font-bold text-[#0D1813]">
                        {lang === 'ar' ? group.name_ar : group.name_en}
                      </h3>
                      {group.selection_type === 'multiple' && (
                        <span className="text-[11px] text-slate-500">
                          {lang === 'ar' ? 'اختيار متعدد' : 'Multiple'}
                        </span>
                      )}
                    </div>

                    <div className="flex flex-wrap gap-2">
                      {group.options.map((opt) => {
                        const active = selectedIds.includes(opt.id);
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => toggleOption(group, opt.id)}
                            className={`min-h-[44px] rounded-xl px-3.5 py-2 text-xs font-semibold flex items-center gap-2 transition-all cursor-pointer border ${
                              active
                                ? 'bg-[#096841] text-white border-[#096841] shadow-sm'
                                : 'bg-[#F8FAF8] text-[#0D1813] border-emerald-950/10 hover:bg-[#EFF3F0]'
                            }`}
                          >
                            <span
                              className="w-3 h-3 rounded-full shrink-0 border border-black/10"
                              style={{backgroundColor: opt.color_hex}}
                            />
                            <span>{lang === 'ar' ? opt.name_ar : opt.name_en}</span>
                            {opt.extra_price_iqd > 0 && (
                              <span
                                className={`tabular-nums text-[11px] ${
                                  active ? 'text-emerald-100' : 'text-slate-500'
                                }`}
                              >
                                +{formatIQD(opt.extra_price_iqd, lang)}
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </motion.div>
    </div>
  );
};
