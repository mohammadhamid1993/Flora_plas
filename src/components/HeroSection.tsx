import React from 'react';
import {motion} from 'motion/react';
import {ArrowDown, SlidersHorizontal} from 'lucide-react';
import type {Language, RestaurantSettings} from '../types/menu';
import {SmartImage} from './SmartImage';

interface Props {
  settings: RestaurantSettings;
  lang: Language;
  onExploreClick: () => void;
  onOpenBuilder?: () => void;
}

export const HeroSection: React.FC<Props> = ({
  settings,
  lang,
  onExploreClick,
  onOpenBuilder,
}) => {
  const brandName = lang === 'ar' ? settings.name_ar : settings.name_en;
  const tagline = lang === 'ar' ? settings.tagline_ar : settings.tagline_en;
  const desc = lang === 'ar' ? settings.description_ar : settings.description_en;
  const ctaLabel = lang === 'ar' ? settings.hero_cta_ar : settings.hero_cta_en;
  const primary = settings.primary_color || '#096841';

  return (
    <section
      className="relative overflow-hidden rounded-b-[40px] md:rounded-b-[56px] text-white shadow-[0_28px_70px_-24px_rgba(9,104,65,0.48)]"
      style={{
        background: `linear-gradient(148deg, ${primary} 0%, #064D30 52%, #032B1A 100%)`,
      }}
    >
      {/* Ambient botanical radial depth */}
      <div
        className="pointer-events-none absolute -top-28 -end-24 h-[420px] w-[420px] rounded-full opacity-25 blur-3xl animate-gradient-drift"
        style={{background: 'radial-gradient(circle, #34D399 0%, transparent 70%)'}}
      />
      <div
        className="pointer-events-none absolute -bottom-28 -start-20 h-80 w-80 rounded-full opacity-20 blur-3xl"
        style={{background: 'radial-gradient(circle, #F59E0B 0%, transparent 70%)'}}
      />

      <div className="relative z-10 max-w-7xl mx-auto px-5 sm:px-8 py-8 sm:py-10 lg:py-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
          {/* Editorial Copy & Actions (First on mobile and desktop start) */}
          <div className="lg:col-span-6 order-1 text-center lg:text-start flex flex-col justify-center items-center lg:items-start">
            <motion.h1
              initial={{opacity: 0, y: 14}}
              animate={{opacity: 1, y: 0}}
              transition={{duration: 0.45, ease: [0.16, 1, 0.3, 1]}}
              className="text-3xl sm:text-4xl lg:text-[2.85rem] font-extrabold leading-[1.22] text-white max-w-xl"
              style={{textWrap: 'balance'}}
            >
              {tagline}
            </motion.h1>

            <motion.p
              initial={{opacity: 0, y: 14}}
              animate={{opacity: 1, y: 0}}
              transition={{duration: 0.45, delay: 0.08, ease: [0.16, 1, 0.3, 1]}}
              className="mt-4 text-sm sm:text-base text-emerald-50/85 leading-relaxed max-w-lg"
            >
              {desc}
            </motion.p>

            {/* Primary CTA + Craft Drink */}
            <motion.div
              initial={{opacity: 0, y: 14}}
              animate={{opacity: 1, y: 0}}
              transition={{duration: 0.45, delay: 0.14, ease: [0.16, 1, 0.3, 1]}}
              className="mt-7 flex flex-wrap items-center justify-center lg:justify-start gap-3"
            >
              <button
                type="button"
                onClick={onExploreClick}
                className="inline-flex items-center justify-center gap-2.5 rounded-full bg-[#0A0F0D] px-8 py-3.5 text-sm sm:text-base font-bold text-white shadow-xl hover:bg-black active:scale-[0.98] transition-all min-h-[48px] whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>{ctaLabel}</span>
                <ArrowDown className="w-4 h-4 text-amber-300" />
              </button>

              {Boolean(settings.builder_enabled) && onOpenBuilder && (
                <button
                  type="button"
                  onClick={onOpenBuilder}
                  className="inline-flex items-center justify-center gap-2 rounded-full bg-white/14 backdrop-blur-md border border-white/25 px-6 py-3.5 text-sm font-semibold text-white hover:bg-white/22 active:scale-[0.98] transition-all min-h-[48px] whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <SlidersHorizontal className="w-4 h-4 text-amber-200" />
                  <span>{lang === 'ar' ? 'اصنع مشروبك' : 'Craft Drink'}</span>
                </button>
              )}
            </motion.div>
          </div>

          {/* Sculpted Botanical Arch Photography Showcase (Non-square luxury frame) */}
          <div className="lg:col-span-6 order-2 flex items-center justify-center">
            <motion.div
              initial={{opacity: 0, scale: 0.96, y: 14}}
              animate={{opacity: 1, scale: 1, y: 0}}
              transition={{duration: 0.55, ease: [0.16, 1, 0.3, 1]}}
              className="relative w-full max-w-[290px] sm:max-w-[340px] lg:max-w-[380px] aspect-[4/4.6]"
            >
              {/* Soft backlight behind arch */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-4 rounded-full bg-emerald-300/20 blur-2xl"
              />
              {/* Delicate concentric golden hairline arch */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -inset-2.5 sm:-inset-3 rounded-t-full rounded-b-[52px] border border-amber-300/35"
              />
              {/* Main sculpted botanical arch frame */}
              <div className="relative w-full h-full rounded-t-full rounded-b-[44px] overflow-hidden shadow-[0_32px_80px_-18px_rgba(0,0,0,0.55)] ring-1 ring-white/25 bg-[#053823]">
                <SmartImage
                  src={settings.hero_image_url}
                  alt={brandName}
                  priority
                  fallbackColor={primary}
                  className="w-full h-full object-cover"
                />
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#032B1A]/35 via-transparent to-black/10" />
              </div>
            </motion.div>
          </div>
        </div>
      </div>
    </section>
  );
};
