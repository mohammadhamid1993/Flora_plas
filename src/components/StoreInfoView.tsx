import React from 'react';
import {Clock, ExternalLink, Lock, MapPin, Phone} from 'lucide-react';
import type {Language, RestaurantSettings} from '../types/menu';
import {BrandLogo} from './BrandLogo';
import {PWAInstallButton} from './PWAInstallButton';
import {SmartImage} from './SmartImage';

interface Props {
  settings: RestaurantSettings;
  lang: Language;
  onOpenAdmin: () => void;
}

export const StoreInfoView: React.FC<Props> = ({settings, lang, onOpenAdmin}) => {
  const brandName = lang === 'ar' ? settings.name_ar : settings.name_en;
  const secondaryName = lang === 'ar' ? settings.name_en : settings.name_ar;
  const tagline = lang === 'ar' ? settings.tagline_ar : settings.tagline_en;
  const desc = lang === 'ar' ? settings.description_ar : settings.description_en;
  const address = lang === 'ar' ? settings.address_ar : settings.address_en;
  const hours = lang === 'ar' ? settings.hours_ar : settings.hours_en;

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-6 space-y-6">
      <div className="rounded-[32px] overflow-hidden bg-white border border-emerald-950/8 shadow-sm">
        <div className="relative h-56 sm:h-68 w-full">
          <SmartImage
            src={settings.cover_image_url}
            alt={brandName}
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/35 to-transparent" />
          <div className="absolute bottom-5 inset-x-5 flex flex-col sm:flex-row sm:items-end justify-between gap-3 text-white">
            <BrandLogo
              variant="light"
              size="lg"
              brandName={brandName}
              secondaryName={secondaryName}
              customLogoUrl={settings.logo_url}
            />
            <p className="text-xs sm:text-sm text-emerald-100/90 max-w-md">{tagline}</p>
          </div>
        </div>

        <div className="p-5 sm:p-7 space-y-5">
          <p className="text-sm sm:text-base text-slate-700 leading-relaxed">{desc}</p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-3 border-t border-emerald-950/8">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#EFF3F0] flex items-center justify-center shrink-0 text-[#096841]">
                <MapPin className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-xs font-bold text-slate-500">
                  {lang === 'ar' ? 'العنوان' : 'Location'}
                </h3>
                <p className="text-sm font-semibold text-[#0D1813] mt-0.5">{address}</p>
                {settings.maps_url && (
                  <a
                    href={settings.maps_url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-bold text-[#096841] mt-1 hover:underline"
                  >
                    <span>{lang === 'ar' ? 'فتح على الخريطة' : 'Open in Maps'}</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                )}
              </div>
            </div>

            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#EFF3F0] flex items-center justify-center shrink-0 text-[#096841]">
                <Clock className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-xs font-bold text-slate-500">
                  {lang === 'ar' ? 'ساعات العمل' : 'Opening Hours'}
                </h3>
                <p className="text-sm font-semibold text-[#0D1813] mt-0.5">{hours}</p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#EFF3F0] flex items-center justify-center shrink-0 text-[#096841]">
                <Phone className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-xs font-bold text-slate-500">
                  {lang === 'ar' ? 'أرقام التواصل' : 'Contact Numbers'}
                </h3>
                <div className="flex flex-col gap-1 mt-0.5">
                  {settings.phone_primary && (
                    <a
                      href={`tel:${settings.phone_primary.replace(/\s+/g, '')}`}
                      className="text-sm font-bold text-[#0D1813] tabular-nums hover:text-[#096841]"
                      dir="ltr"
                    >
                      {settings.phone_primary}
                    </a>
                  )}
                  {settings.phone_secondary && (
                    <a
                      href={`tel:${settings.phone_secondary.replace(/\s+/g, '')}`}
                      className="text-sm font-semibold text-slate-600 tabular-nums hover:text-[#096841]"
                      dir="ltr"
                    >
                      {settings.phone_secondary}
                    </a>
                  )}
                </div>
              </div>
            </div>

            <div className="flex flex-col justify-center gap-2">
              <h3 className="text-xs font-bold text-slate-500">
                {lang === 'ar' ? 'حساباتنا الاجتماعية' : 'Social Channels'}
              </h3>
              <div className="flex flex-wrap gap-2">
                {settings.instagram_url && (
                  <a
                    href={settings.instagram_url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#EFF3F0] px-3.5 py-2 text-xs font-bold text-[#0D1813] hover:bg-[#096841] hover:text-white transition-colors min-h-[44px]"
                  >
                    <span>Instagram</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                )}
                {settings.tiktok_url && (
                  <a
                    href={settings.tiktok_url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#EFF3F0] px-3.5 py-2 text-xs font-bold text-[#0D1813] hover:bg-[#096841] hover:text-white transition-colors min-h-[44px]"
                  >
                    <span>TikTok</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                )}
                {settings.whatsapp_url && (
                  <a
                    href={settings.whatsapp_url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#EFF3F0] px-3.5 py-2 text-xs font-bold text-[#0D1813] hover:bg-[#096841] hover:text-white transition-colors min-h-[44px]"
                  >
                    <span>WhatsApp</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                )}
              </div>
            </div>
          </div>

          <div className="pt-4 border-t border-emerald-950/8 flex flex-wrap items-center justify-between gap-3">
            <PWAInstallButton lang={lang} />

            <button
              type="button"
              onClick={onOpenAdmin}
              className="inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold text-slate-500 hover:text-[#096841] hover:bg-[#EFF3F0] transition-colors min-h-[44px] cursor-pointer"
            >
              <Lock className="w-3.5 h-3.5" />
              <span>{lang === 'ar' ? 'لوحة إدارة المنيو' : 'Menu Admin Portal'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
