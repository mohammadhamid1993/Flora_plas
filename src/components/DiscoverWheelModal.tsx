import React, {useState} from 'react';
import {AnimatePresence, motion} from 'motion/react';
import {ArrowLeft, ArrowRight, RotateCw, X} from 'lucide-react';
import type {Language, Product} from '../types/menu';
import {formatIQD} from '../utils/format';
import {SmartImage} from './SmartImage';

interface Props {
  isOpen: boolean;
  products: Product[];
  lang: Language;
  onSelectProduct: (product: Product) => void;
  onClose: () => void;
}

const WHEEL_COLORS = [
  '#096841',
  '#D97706',
  '#E11D48',
  '#7C3AED',
  '#108A58',
  '#B45309',
  '#0D9488',
  '#BE123C',
];

export const DiscoverWheelModal: React.FC<Props> = ({
  isOpen,
  products,
  lang,
  onSelectProduct,
  onClose,
}) => {
  const [rotation, setRotation] = useState(0);
  const [isSpinning, setIsSpinning] = useState(false);
  const [pickedProduct, setPickedProduct] = useState<Product | null>(null);

  if (!isOpen) return null;

  const spinWheel = () => {
    if (isSpinning || products.length === 0) return;
    setIsSpinning(true);
    setPickedProduct(null);

    const nextIdx = Math.floor(Math.random() * products.length);
    const chosen = products[nextIdx];
    const extraSpins = 360 * (4 + Math.floor(Math.random() * 3)) + Math.floor(Math.random() * 360);
    setRotation((prev) => prev + extraSpins);

    setTimeout(() => {
      setIsSpinning(false);
      setPickedProduct(chosen);
    }, 2800);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 sm:p-6"
      onClick={onClose}
    >
      <motion.div
        initial={{opacity: 0, y: 32, scale: 0.97}}
        animate={{opacity: 1, y: 0, scale: 1}}
        transition={{duration: 0.25, ease: [0.16, 1, 0.3, 1]}}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg max-h-[calc(100dvh-2rem)] sm:max-h-[calc(100dvh-3rem)] overflow-y-auto rounded-[28px] sm:rounded-[32px] bg-[#F8FAF8] p-5 sm:p-6 shadow-2xl border border-emerald-950/10"
      >
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-extrabold text-[#0D1813]">
            {lang === 'ar' ? 'عجلة اكتشف مشروبك' : 'Discover Your Drink'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={lang === 'ar' ? 'إغلاق' : 'Close'}
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-full bg-white border border-emerald-950/10 hover:bg-slate-50 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Spinning SVG Wheel */}
        <div className="relative flex flex-col items-center my-4">
          {/* Pointer Triangle */}
          <div
            aria-hidden="true"
            className="z-10 -mb-3 w-0 h-0 border-l-[12px] border-r-[12px] border-t-[20px] border-l-transparent border-r-transparent border-t-[#0D1813] drop-shadow"
          />

          <div
            className="w-64 h-64 sm:w-72 sm:h-72 rounded-full p-2 bg-white shadow-xl border border-emerald-950/10"
            style={{
              transform: `rotate(${rotation}deg)`,
              transition: isSpinning ? 'transform 2.8s cubic-bezier(0.12, 0.85, 0.16, 1)' : 'none',
            }}
          >
            <svg viewBox="0 0 200 200" className="w-full h-full rounded-full">
              {WHEEL_COLORS.map((color, idx) => {
                const angle = (360 / WHEEL_COLORS.length) * idx;
                const rad1 = ((angle - 90) * Math.PI) / 180;
                const rad2 = ((angle + 360 / WHEEL_COLORS.length - 90) * Math.PI) / 180;
                const x1 = 100 + 100 * Math.cos(rad1);
                const y1 = 100 + 100 * Math.sin(rad1);
                const x2 = 100 + 100 * Math.cos(rad2);
                const y2 = 100 + 100 * Math.sin(rad2);
                return (
                  <path
                    key={idx}
                    d={`M100,100 L${x1},${y1} A100,100 0 0,1 ${x2},${y2} Z`}
                    fill={color}
                    stroke="#FFFFFF"
                    strokeWidth="2"
                  />
                );
              })}
              <circle cx="100" cy="100" r="22" fill="#FFFFFF" stroke="#096841" strokeWidth="4" />
              <circle cx="100" cy="100" r="8" fill="#096841" />
            </svg>
          </div>
        </div>

        <button
          type="button"
          onClick={spinWheel}
          disabled={isSpinning}
          className="w-full min-h-[48px] rounded-2xl bg-[#096841] hover:bg-[#075233] disabled:opacity-60 text-white font-bold text-sm flex items-center justify-center gap-2 shadow-md transition-all cursor-pointer"
        >
          <RotateCw className={`w-4 h-4 ${isSpinning ? 'animate-spin' : ''}`} />
          <span>
            {isSpinning
              ? lang === 'ar'
                ? 'جاري الاختيار...'
                : 'Spinning...'
              : pickedProduct
              ? lang === 'ar'
                ? 'أعد تدوير العجلة'
                : 'Spin Again'
              : lang === 'ar'
              ? 'أدر العجلة الآن'
              : 'Spin the Wheel'}
          </span>
        </button>

        {/* Result Card */}
        <AnimatePresence>
          {pickedProduct && (
            <motion.div
              initial={{opacity: 0, y: 12, scale: 0.96}}
              animate={{opacity: 1, y: 0, scale: 1}}
              exit={{opacity: 0}}
              transition={{duration: 0.25}}
              className="mt-5 rounded-3xl bg-white p-4 border border-emerald-950/10 shadow-md flex items-center gap-4"
            >
              <div className="w-24 h-24 rounded-2xl overflow-hidden shrink-0 bg-[#EFF3F0]">
                <SmartImage
                  src={pickedProduct.thumbnail_url || pickedProduct.image_url}
                  alt={lang === 'ar' ? pickedProduct.name_ar : pickedProduct.name_en}
                  className="w-full h-full object-cover"
                />
              </div>

              <div className="flex-1 min-w-0">
                <span className="text-[11px] font-bold text-[#096841]">
                  {lang === 'ar' ? 'اقتراحنا لك الآن' : 'Picked For You'}
                </span>
                <h3 className="text-base font-extrabold text-[#0D1813] truncate">
                  {lang === 'ar' ? pickedProduct.name_ar : pickedProduct.name_en}
                </h3>
                <p className="text-sm font-bold text-amber-700 tabular-nums mt-0.5">
                  {formatIQD(pickedProduct.price_iqd, lang)}
                </p>

                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onSelectProduct(pickedProduct);
                  }}
                  className="mt-2 inline-flex items-center gap-1.5 text-xs font-bold text-[#096841] hover:underline cursor-pointer"
                >
                  <span>{lang === 'ar' ? 'فتح تفاصيل المنتج' : 'Open Product Details'}</span>
                  {lang === 'ar' ? <ArrowLeft className="w-3.5 h-3.5" /> : <ArrowRight className="w-3.5 h-3.5" />}
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </div>
  );
};
