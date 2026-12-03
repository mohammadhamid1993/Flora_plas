import React from 'react';
import {Download, ShoppingBag, Trash2} from 'lucide-react';
import type {Language} from '../types/menu';
import {downloadMixRecipeCard, formatIQD, type SavedMix} from '../utils/format';

interface Props {
  mix: SavedMix;
  lang: Language;
  actionLabel: string;
  onLoad: (mix: SavedMix) => void;
  onAddToCart?: (mix: SavedMix) => void;
  onDelete: (id: string) => void;
}

export const SavedMixCard: React.FC<Props> = ({
  mix,
  lang,
  actionLabel,
  onLoad,
  onAddToCart,
  onDelete,
}) => {
  const details = mix.details && mix.details.length > 0 ? mix.details : null;
  const fallbackLines = lang === 'ar' ? mix.itemsSummaryAr : mix.itemsSummaryEn;

  const formattedDate = (() => {
    try {
      return new Intl.DateTimeFormat(lang === 'ar' ? 'ar-IQ' : 'en-US', {
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      }).format(new Date(mix.createdAt));
    } catch {
      return '';
    }
  })();

  const cardItems = details
    ? details.map(
        (d) =>
          `${lang === 'ar' ? d.groupNameAr : d.groupNameEn}: ${d.options
            .map((o) => (lang === 'ar' ? o.nameAr : o.nameEn))
            .join(lang === 'ar' ? '، ' : ', ')}`
      )
    : fallbackLines;

  return (
    <div className="rounded-[26px] bg-white p-4 border border-emerald-950/10 shadow-sm flex flex-col justify-between gap-3.5">
      {/* Header: Color Cup Orb, Mix Name, Price & Delete */}
      <div className="flex items-start gap-3">
        <div
          className="w-12 h-14 rounded-t-full rounded-b-xl shrink-0 border border-black/10 shadow-inner relative overflow-hidden"
          style={{
            background: `linear-gradient(160deg, ${mix.primaryColor}, ${mix.secondaryColor})`,
          }}
        >
          {mix.visual?.hasCream && (
            <div className="absolute top-0 inset-x-0 h-3 bg-white/85 rounded-b-full" />
          )}
          {mix.visual?.hasBoba && (
            <div className="absolute bottom-1 inset-x-1.5 flex justify-center gap-0.5">
              <span className="w-1.5 h-1.5 rounded-full bg-stone-900/80" />
              <span className="w-1.5 h-1.5 rounded-full bg-stone-900/80" />
              <span className="w-1.5 h-1.5 rounded-full bg-stone-900/80" />
            </div>
          )}
        </div>

        <div className="flex-1 min-w-0">
          <h3 className="text-sm sm:text-base font-extrabold text-[#0D1813] truncate">
            {mix.name}
          </h3>
          <div className="flex flex-wrap items-center gap-2 mt-0.5 text-xs">
            <span className="font-extrabold text-[#096841] tabular-nums">
              {formatIQD(mix.estimatedPrice, lang)}
            </span>
            {formattedDate && (
              <>
                <span aria-hidden="true" className="text-slate-300">
                  ·
                </span>
                <span className="text-[11px] text-slate-400 tabular-nums">{formattedDate}</span>
              </>
            )}
          </div>
        </div>

        <button
          type="button"
          onClick={() => onDelete(mix.id)}
          aria-label={lang === 'ar' ? 'حذف' : 'Delete'}
          className="min-h-[38px] min-w-[38px] rounded-xl bg-rose-50 text-rose-600 hover:bg-rose-100 flex items-center justify-center cursor-pointer shrink-0"
        >
          <Trash2 className="w-4 h-4" />
        </button>
      </div>

      {/* Full Recipe Details Breakdown (never truncated) */}
      <div className="rounded-2xl bg-[#F7F9F7] border border-emerald-950/6 p-3 space-y-2">
        {details ? (
          details.map((group) => (
            <div
              key={group.groupKey}
              className="flex items-start justify-between gap-2 text-xs leading-relaxed border-b last:border-b-0 border-emerald-950/5 pb-1.5 last:pb-0"
            >
              <span className="font-bold text-slate-500 shrink-0">
                {lang === 'ar' ? group.groupNameAr : group.groupNameEn}:
              </span>
              <div className="flex flex-wrap items-center justify-end gap-x-2.5 gap-y-1 text-end">
                {group.options.map((opt) => (
                  <span
                    key={opt.id}
                    className="inline-flex items-center gap-1.5 font-semibold text-[#0D1813]"
                  >
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0 border border-black/10"
                      style={{backgroundColor: opt.colorHex}}
                    />
                    <span>{lang === 'ar' ? opt.nameAr : opt.nameEn}</span>
                    {opt.extraPriceIqd > 0 && (
                      <span className="text-[10px] font-bold text-[#096841] tabular-nums">
                        +{formatIQD(opt.extraPriceIqd, lang)}
                      </span>
                    )}
                  </span>
                ))}
              </div>
            </div>
          ))
        ) : (
          <ul className="space-y-1 text-xs text-slate-700">
            {fallbackLines.map((line, i) => (
              <li key={i} className="leading-relaxed font-medium">
                • {line}
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Actions */}
      <div className="flex items-center gap-2 pt-1">
        {onAddToCart && (
          <button
            type="button"
            onClick={() => onAddToCart(mix)}
            className="flex-1 min-h-[42px] rounded-xl bg-[#096841] text-white text-xs font-bold hover:bg-[#075233] transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <ShoppingBag className="w-3.5 h-3.5" />
            <span>{lang === 'ar' ? 'للسلة' : 'Add'}</span>
          </button>
        )}
        <button
          type="button"
          onClick={() => onLoad(mix)}
          className={`${
            onAddToCart ? 'px-3.5 bg-[#EFF3F0] text-[#0D1813] hover:bg-emerald-950/10' : 'flex-1 bg-[#096841] text-white hover:bg-[#075233]'
          } min-h-[42px] rounded-xl text-xs font-bold transition-colors cursor-pointer`}
        >
          {actionLabel}
        </button>
        <button
          type="button"
          onClick={() =>
            downloadMixRecipeCard(
              {
                name: mix.name,
                items: cardItems,
                estimatedPrice: mix.estimatedPrice,
                primaryColor: mix.primaryColor,
                secondaryColor: mix.secondaryColor,
              },
              lang
            )
          }
          aria-label={lang === 'ar' ? 'تحميل بطاقة التركيبة' : 'Download recipe card'}
          className="min-h-[42px] px-3 rounded-xl bg-[#EFF3F0] hover:bg-emerald-950/10 text-[#0D1813] text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
        >
          <Download className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
};
