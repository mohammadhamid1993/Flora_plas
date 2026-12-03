import React, {useState} from 'react';
import {Download, Share, X} from 'lucide-react';
import {usePWAInstall} from '../hooks/usePWAInstall';
import type {Language} from '../types/menu';

interface Props {
  lang: Language;
  variant?: 'hero' | 'card';
}

export const PWAInstallButton: React.FC<Props> = ({lang, variant = 'card'}) => {
  const {isInstallable, isInstalled, isIOS, install} = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) return null;

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        className={
          variant === 'hero'
            ? 'inline-flex items-center gap-2 rounded-full bg-white/15 px-4 py-2.5 text-xs font-semibold text-white backdrop-blur-md border border-white/20 hover:bg-white/25 transition-colors min-h-[44px] whitespace-nowrap shrink-0'
            : 'inline-flex items-center justify-center gap-2 rounded-2xl bg-[#096841] px-5 py-3 text-sm font-semibold text-white shadow-sm hover:bg-[#075233] transition-colors min-h-[44px] w-full sm:w-auto whitespace-nowrap shrink-0'
        }
      >
        <Download className="w-4 h-4 shrink-0" />
        <span>{lang === 'ar' ? 'تثبيت التطبيق على جهازك' : 'Install Menu App'}</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className={
            variant === 'hero'
              ? 'inline-flex items-center gap-2 rounded-full bg-white/15 px-4 py-2.5 text-xs font-semibold text-white backdrop-blur-md border border-white/20 hover:bg-white/25 transition-colors min-h-[44px] whitespace-nowrap shrink-0'
              : 'inline-flex items-center justify-center gap-2 rounded-2xl border border-[#096841]/25 bg-[#EFF3F0] px-5 py-3 text-sm font-semibold text-[#096841] hover:bg-[#096841]/10 transition-colors min-h-[44px] w-full sm:w-auto whitespace-nowrap shrink-0'
          }
        >
          <Share className="w-4 h-4 shrink-0" />
          <span>{lang === 'ar' ? 'تثبيت على آيفون' : 'Install on iPhone'}</span>
        </button>

        {showIOSGuide && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4 sm:p-6">
            <div className="w-full max-w-sm max-h-[calc(100dvh-2rem)] overflow-y-auto rounded-[28px] bg-white p-6 shadow-2xl border border-emerald-950/10">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-bold text-[#0D1813]">
                  {lang === 'ar' ? 'تثبيت التطبيق على iPhone' : 'Install on iPhone / iPad'}
                </h3>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  aria-label="Close"
                  className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-full hover:bg-emerald-950/5"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <ol className="mt-4 space-y-3 text-sm text-slate-700 leading-relaxed">
                <li>
                  {lang === 'ar'
                    ? '1. اضغط على زر المشاركة (Share) في شريط متصفح Safari بالأسفل.'
                    : '1. Tap the Share icon in the Safari toolbar.'}
                </li>
                <li>
                  {lang === 'ar'
                    ? '2. مرر للأسفل واختر "إضافة إلى الشاشة الرئيسية" (Add to Home Screen).'
                    : '2. Scroll down and tap Add to Home Screen.'}
                </li>
              </ol>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="mt-5 w-full rounded-2xl bg-[#096841] py-3 text-sm font-semibold text-white min-h-[44px]"
              >
                {lang === 'ar' ? 'فهمت' : 'Got it'}
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};
