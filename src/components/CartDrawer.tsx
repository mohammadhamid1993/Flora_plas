import React, {useEffect, useMemo, useState} from 'react';
import {AnimatePresence, motion} from 'motion/react';
import {
  ArrowLeft,
  ArrowRight,
  Bike,
  Check,
  Copy,
  ExternalLink,
  MessageCircle,
  Minus,
  Plus,
  ShoppingBag,
  Store,
  Trash2,
  UtensilsCrossed,
  X,
} from 'lucide-react';
import type {Language, RestaurantSettings} from '../types/menu';
import {
  buildWhatsAppOrderMessage,
  buildWhatsAppOrderUrl,
  type CartItem,
  type OrderCustomerDetails,
  type OrderType,
} from '../utils/cart';
import {formatIQD} from '../utils/format';
import {SmartImage} from './SmartImage';

interface Props {
  isOpen: boolean;
  items: CartItem[];
  subtotalIqd: number;
  settings: RestaurantSettings;
  lang: Language;
  onUpdateQuantity: (cartKey: string, delta: number) => void;
  onUpdateItemNote: (cartKey: string, note: string) => void;
  onRemoveItem: (cartKey: string) => void;
  onClearCart: () => void;
  onClose: () => void;
}

type DrawerStep = 'cart' | 'review' | 'sent';

interface ReviewOrderSnapshot {
  customer: OrderCustomerDetails;
  items: CartItem[];
  subtotalIqd: number;
  deliveryFeeIqd: number;
  totalIqd: number;
  message: string;
  whatsappUrl: string;
}

export const CartDrawer: React.FC<Props> = ({
  isOpen,
  items,
  subtotalIqd,
  settings,
  lang,
  onUpdateQuantity,
  onUpdateItemNote,
  onRemoveItem,
  onClearCart,
  onClose,
}) => {
  const availableModes = useMemo(() => {
    const list: Array<{id: OrderType; ar: string; en: string}> = [];
    if (settings.order_delivery_enabled !== 0) {
      list.push({id: 'delivery', ar: 'توصيل', en: 'Delivery'});
    }
    if (settings.order_dinein_enabled !== 0) {
      list.push({id: 'dine_in', ar: 'حجز صالة', en: 'Dine-In'});
    }
    if (settings.order_pickup_enabled !== 0) {
      list.push({id: 'pickup', ar: 'حجز استلام', en: 'Pickup'});
    }
    if (list.length === 0) {
      list.push({id: 'delivery', ar: 'توصيل', en: 'Delivery'});
    }
    return list;
  }, [
    settings.order_delivery_enabled,
    settings.order_dinein_enabled,
    settings.order_pickup_enabled,
  ]);

  const [selectedOrderType, setSelectedOrderType] = useState<OrderType>(availableModes[0].id);
  const orderType: OrderType = availableModes.some((m) => m.id === selectedOrderType)
    ? selectedOrderType
    : availableModes[0].id;

  const [customerName, setCustomerName] = useState('');
  const [phone, setPhone] = useState('');
  const [tableNumber, setTableNumber] = useState('');
  const [address, setAddress] = useState('');
  const [pickupTime, setPickupTime] = useState(lang === 'ar' ? 'خلال ١٥ دقيقة' : 'In 15 mins');
  const [notes, setNotes] = useState('');
  const [editingNoteKey, setEditingNoteKey] = useState<string | null>(null);
  const [formError, setFormError] = useState('');
  const [step, setStep] = useState<DrawerStep>('cart');
  const [reviewOrder, setReviewOrder] = useState<ReviewOrderSnapshot | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setStep('cart');
      setReviewOrder(null);
      setFormError('');
      setCopied(false);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const configuredDeliveryFee =
    typeof settings.delivery_fee_iqd === 'number' && settings.delivery_fee_iqd >= 0
      ? settings.delivery_fee_iqd
      : 2000;
  const activeDeliveryFee = orderType === 'delivery' ? configuredDeliveryFee : 0;
  const finalTotalIqd = subtotalIqd + activeDeliveryFee;

  const pickupPresets =
    lang === 'ar'
      ? ['فوراً (١٥ دقيقة)', 'خلال ٣٠ دقيقة', 'خلال ساعة']
      : ['Now (15 min)', 'In 30 min', 'In 1 hour'];

  const handleCloseDrawer = () => {
    if (step === 'sent') {
      setStep('cart');
      setReviewOrder(null);
    }
    onClose();
  };

  const handleProceedToReview = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');

    if (items.length === 0) return;

    if (!customerName.trim()) {
      setFormError(lang === 'ar' ? 'يرجى كتابة الاسم' : 'Please enter your name');
      return;
    }

    if (orderType === 'dine_in' && !tableNumber.trim()) {
      setFormError(lang === 'ar' ? 'يرجى كتابة رقم الطاولة' : 'Please enter your table number');
      return;
    }

    if (orderType === 'delivery') {
      if (!phone.trim()) {
        setFormError(lang === 'ar' ? 'يرجى كتابة رقم الهاتف' : 'Please enter your phone number');
        return;
      }
      if (!address.trim()) {
        setFormError(lang === 'ar' ? 'يرجى كتابة عنوان التوصيل' : 'Please enter delivery address');
        return;
      }
    }

    if (orderType === 'pickup' && !phone.trim()) {
      setFormError(lang === 'ar' ? 'يرجى كتابة رقم الهاتف' : 'Please enter your phone number');
      return;
    }

    const customer: OrderCustomerDetails = {
      orderType,
      customerName: customerName.trim(),
      phone: phone.trim(),
      tableNumber: tableNumber.trim(),
      address: address.trim(),
      pickupTime: pickupTime.trim(),
      notes: notes.trim(),
    };

    const message = buildWhatsAppOrderMessage({
      settings,
      items,
      customer,
      subtotalIqd,
      deliveryFeeIqd: activeDeliveryFee,
      totalIqd: finalTotalIqd,
      lang,
    });

    const whatsappUrl = buildWhatsAppOrderUrl(settings, message);

    setReviewOrder({
      customer,
      items: items.map((item) => ({...item})),
      subtotalIqd,
      deliveryFeeIqd: activeDeliveryFee,
      totalIqd: finalTotalIqd,
      message,
      whatsappUrl,
    });
    setStep('review');
  };

  const handleConfirmWhatsAppSend = () => {
    onClearCart();
    setCustomerName('');
    setPhone('');
    setTableNumber('');
    setAddress('');
    setNotes('');
    setEditingNoteKey(null);
    setStep('sent');
  };

  const handleCopyOrder = async () => {
    if (!reviewOrder?.message) return;
    try {
      await navigator.clipboard.writeText(reviewOrder.message);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {
      // ignore clipboard errors
    }
  };

  const getOrderTypeLabel = (type: OrderType) => {
    if (type === 'delivery') return lang === 'ar' ? 'توصيل' : 'Delivery';
    if (type === 'dine_in') return lang === 'ar' ? 'حجز صالة' : 'Dine-In';
    return lang === 'ar' ? 'حجز استلام' : 'Pickup';
  };

  return (
    <AnimatePresence>
      <div
        className="fixed inset-0 z-50 flex items-center justify-center sm:justify-end bg-black/55 backdrop-blur-sm p-4 sm:p-6"
        onClick={handleCloseDrawer}
      >
        <motion.div
          initial={{opacity: 0, y: 32, scale: 0.98}}
          animate={{opacity: 1, y: 0, scale: 1}}
          exit={{opacity: 0, y: 32, scale: 0.98}}
          transition={{duration: 0.24, ease: [0.16, 1, 0.3, 1]}}
          onClick={(e) => e.stopPropagation()}
          className="w-full sm:max-w-lg max-h-[calc(100dvh-2rem)] sm:max-h-[calc(100dvh-3rem)] flex flex-col rounded-[28px] sm:rounded-[32px] overflow-hidden bg-[#F8FAF8] shadow-2xl border border-emerald-950/10"
        >
          {/* Drawer Header */}
          <div className="flex items-center justify-between px-5 py-4 bg-white border-b border-emerald-950/10 shrink-0">
            <div className="flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-2xl bg-[#EFF3F0] text-[#096841] flex items-center justify-center">
                <ShoppingBag className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-lg font-extrabold text-[#0D1813]">
                  {step === 'review'
                    ? lang === 'ar'
                      ? 'مراجعة الطلب'
                      : 'Review Order'
                    : step === 'sent'
                    ? lang === 'ar'
                      ? 'تم إرسال الطلب'
                      : 'Order Sent'
                    : lang === 'ar'
                    ? 'سلة الطلبات'
                    : 'Order Cart'}
                </h2>
                <span className="text-xs text-slate-500 tabular-nums">
                  {step === 'cart'
                    ? `${items.reduce((s, i) => s + i.quantity, 0)} ${
                        lang === 'ar' ? 'منتج' : 'items'
                      }`
                    : reviewOrder
                    ? `${reviewOrder.items.reduce((s, i) => s + i.quantity, 0)} ${
                        lang === 'ar' ? 'منتج' : 'items'
                      }`
                    : ''}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2">
              {step === 'cart' && items.length > 0 && (
                <button
                  type="button"
                  onClick={onClearCart}
                  className="text-xs font-bold text-rose-600 hover:bg-rose-50 px-3 py-2 rounded-xl transition-colors cursor-pointer"
                >
                  {lang === 'ar' ? 'إفراغ' : 'Clear'}
                </button>
              )}
              <button
                type="button"
                onClick={handleCloseDrawer}
                aria-label={lang === 'ar' ? 'إغلاق' : 'Close'}
                className="min-h-[42px] min-w-[42px] rounded-full bg-[#EFF3F0] hover:bg-emerald-950/10 flex items-center justify-center cursor-pointer"
              >
                <X className="w-5 h-5 text-[#0D1813]" />
              </button>
            </div>
          </div>

          {/* STEP: SENT CONFIRMATION (Cart automatically cleared) */}
          {step === 'sent' && reviewOrder ? (
            <div className="flex-1 overflow-y-auto p-5 sm:p-6 flex flex-col justify-between gap-5">
              <div className="space-y-4">
                <div className="rounded-3xl bg-white p-6 border border-emerald-950/10 text-center space-y-3">
                  <div className="w-14 h-14 rounded-full bg-emerald-100 text-[#096841] flex items-center justify-center mx-auto">
                    <Check className="w-7 h-7" />
                  </div>
                  <h3 className="text-lg font-extrabold text-[#0D1813]">
                    {lang === 'ar'
                      ? 'تم تحويل طلبك إلى واتساب وإفراغ السلة'
                      : 'Order sent to WhatsApp & cart cleared'}
                  </h3>

                  <a
                    href={reviewOrder.whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full min-h-[46px] rounded-2xl bg-[#25D366] hover:bg-[#1ebe5d] text-white font-bold text-xs flex items-center justify-center gap-2 shadow-sm transition-colors"
                  >
                    <MessageCircle className="w-4 h-4" />
                    <span>{lang === 'ar' ? 'فتح واتساب مرة أخرى' : 'Open WhatsApp Again'}</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>

                  <button
                    type="button"
                    onClick={handleCopyOrder}
                    className="w-full min-h-[44px] rounded-2xl bg-[#EFF3F0] hover:bg-emerald-950/10 text-[#0D1813] text-xs font-bold flex items-center justify-center gap-2 cursor-pointer"
                  >
                    {copied ? (
                      <Check className="w-4 h-4 text-[#096841]" />
                    ) : (
                      <Copy className="w-4 h-4" />
                    )}
                    <span>
                      {copied
                        ? lang === 'ar'
                          ? 'تم نسخ تفاصيل الطلب'
                          : 'Order copied'
                        : lang === 'ar'
                        ? 'نسخ نص الطلب'
                        : 'Copy Order Text'}
                    </span>
                  </button>
                </div>
              </div>

              <button
                type="button"
                onClick={handleCloseDrawer}
                className="w-full min-h-[48px] rounded-2xl bg-[#096841] hover:bg-[#075233] text-white text-sm font-extrabold cursor-pointer transition-colors"
              >
                {lang === 'ar' ? 'العودة إلى المنيو' : 'Back to Menu'}
              </button>
            </div>
          ) : step === 'review' && reviewOrder ? (
            /* STEP: ORDER REVIEW PAGE */
            <div className="flex-1 flex flex-col min-h-0">
              <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
                {/* Customer & Order Mode Summary */}
                <div className="rounded-3xl bg-white p-4 border border-emerald-950/8 space-y-2.5">
                  <div className="flex items-center justify-between gap-2 pb-2 border-b border-emerald-950/8">
                    <span className="text-xs font-bold text-slate-500">
                      {lang === 'ar' ? 'تفاصيل الحجز والتواصل' : 'Order Details'}
                    </span>
                    <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#096841]">
                      {reviewOrder.customer.orderType === 'delivery' ? (
                        <Bike className="w-3.5 h-3.5" />
                      ) : reviewOrder.customer.orderType === 'dine_in' ? (
                        <UtensilsCrossed className="w-3.5 h-3.5" />
                      ) : (
                        <Store className="w-3.5 h-3.5" />
                      )}
                      <span>{getOrderTypeLabel(reviewOrder.customer.orderType)}</span>
                    </span>
                  </div>

                  <div className="grid grid-cols-1 gap-1.5 text-xs">
                    <div className="flex items-center justify-between gap-3">
                      <span className="text-slate-500">{lang === 'ar' ? 'الاسم' : 'Name'}</span>
                      <span className="font-bold text-[#0D1813]">
                        {reviewOrder.customer.customerName}
                      </span>
                    </div>

                    {reviewOrder.customer.orderType === 'dine_in' && (
                      <div className="flex items-center justify-between gap-3">
                        <span className="text-slate-500">
                          {lang === 'ar' ? 'رقم الطاولة' : 'Table'}
                        </span>
                        <span className="font-bold text-[#0D1813]">
                          {reviewOrder.customer.tableNumber}
                        </span>
                      </div>
                    )}

                    {(reviewOrder.customer.orderType === 'delivery' ||
                      reviewOrder.customer.orderType === 'pickup') && (
                      <div className="flex items-center justify-between gap-3">
                        <span className="text-slate-500">
                          {lang === 'ar' ? 'رقم الهاتف' : 'Phone'}
                        </span>
                        <span className="font-bold text-[#0D1813] tabular-nums" dir="ltr">
                          {reviewOrder.customer.phone}
                        </span>
                      </div>
                    )}

                    {reviewOrder.customer.orderType === 'delivery' && (
                      <div className="flex items-start justify-between gap-3">
                        <span className="text-slate-500 shrink-0">
                          {lang === 'ar' ? 'العنوان' : 'Address'}
                        </span>
                        <span className="font-bold text-[#0D1813] text-end">
                          {reviewOrder.customer.address}
                        </span>
                      </div>
                    )}

                    {reviewOrder.customer.orderType === 'pickup' &&
                      reviewOrder.customer.pickupTime && (
                        <div className="flex items-center justify-between gap-3">
                          <span className="text-slate-500">
                            {lang === 'ar' ? 'موعد الاستلام' : 'Pickup Time'}
                          </span>
                          <span className="font-bold text-[#0D1813]">
                            {reviewOrder.customer.pickupTime}
                          </span>
                        </div>
                      )}

                    {reviewOrder.customer.notes && (
                      <div className="flex items-start justify-between gap-3 pt-1 border-t border-emerald-950/6">
                        <span className="text-slate-500 shrink-0">
                          {lang === 'ar' ? 'ملاحظات' : 'Notes'}
                        </span>
                        <span className="font-semibold text-slate-700 text-end">
                          {reviewOrder.customer.notes}
                        </span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Itemized Summary */}
                <div className="rounded-3xl bg-white p-4 border border-emerald-950/8 space-y-3">
                  <h3 className="text-xs font-bold text-slate-500">
                    {lang === 'ar' ? 'الأصناف المختارة' : 'Selected Items'}
                  </h3>

                  <div className="divide-y divide-emerald-950/8">
                    {reviewOrder.items.map((item) => {
                      const title = lang === 'ar' ? item.nameAr : item.nameEn;
                      const details = lang === 'ar' ? item.detailsAr : item.detailsEn;
                      return (
                        <div key={item.cartKey} className="py-2.5 first:pt-0 last:pb-0 space-y-1">
                          <div className="flex items-start justify-between gap-3 text-xs sm:text-sm">
                            <div className="min-w-0">
                              <span className="font-extrabold text-[#0D1813] tabular-nums">
                                {item.quantity} ×{' '}
                              </span>
                              <span className="font-bold text-[#0D1813]">{title}</span>
                            </div>
                            <span className="font-extrabold text-[#096841] tabular-nums shrink-0">
                              {formatIQD(item.unitPriceIqd * item.quantity, lang)}
                            </span>
                          </div>
                          {details && details.length > 0 && (
                            <p className="text-[11px] text-slate-500 leading-relaxed">
                              {details.join(' · ')}
                            </p>
                          )}
                          {item.note && (
                            <p className="text-[11px] font-medium text-amber-700">
                              {lang === 'ar' ? `ملاحظة: ${item.note}` : `Note: ${item.note}`}
                            </p>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Review Sticky Footer */}
              <div className="bg-white border-t border-emerald-950/10 p-4 sm:p-5 space-y-3 shrink-0">
                <div className="space-y-1.5 text-xs">
                  <div className="flex items-center justify-between text-slate-600">
                    <span>{lang === 'ar' ? 'المجموع الفرعي' : 'Subtotal'}</span>
                    <span className="font-bold tabular-nums">
                      {formatIQD(reviewOrder.subtotalIqd, lang)}
                    </span>
                  </div>
                  {reviewOrder.customer.orderType === 'delivery' && (
                    <div className="flex items-center justify-between text-slate-600">
                      <span>{lang === 'ar' ? 'أجرة التوصيل' : 'Delivery Fee'}</span>
                      <span className="font-bold text-amber-700 tabular-nums">
                        {formatIQD(reviewOrder.deliveryFeeIqd, lang)}
                      </span>
                    </div>
                  )}
                  <div className="flex items-center justify-between pt-1.5 border-t border-emerald-950/8 text-sm sm:text-base font-extrabold text-[#0D1813]">
                    <span>{lang === 'ar' ? 'الإجمالي النهائي' : 'Total'}</span>
                    <span className="text-[#096841] tabular-nums">
                      {formatIQD(reviewOrder.totalIqd, lang)}
                    </span>
                  </div>
                </div>

                <a
                  href={reviewOrder.whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={handleConfirmWhatsAppSend}
                  className="w-full min-h-[48px] rounded-2xl bg-[#25D366] hover:bg-[#1ebe5d] text-white font-extrabold text-sm flex items-center justify-center gap-2 shadow-lg transition-colors"
                >
                  <MessageCircle className="w-5 h-5" />
                  <span>
                    {lang === 'ar' ? 'تأكيد وإرسال عبر واتساب' : 'Confirm & Send via WhatsApp'}
                  </span>
                  <ExternalLink className="w-4 h-4" />
                </a>

                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setStep('cart')}
                    className="min-h-[42px] rounded-2xl bg-[#EFF3F0] hover:bg-emerald-950/10 text-[#0D1813] text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                  >
                    {lang === 'ar' ? (
                      <ArrowRight className="w-3.5 h-3.5" />
                    ) : (
                      <ArrowLeft className="w-3.5 h-3.5" />
                    )}
                    <span>{lang === 'ar' ? 'تعديل الطلب' : 'Edit Order'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleCopyOrder}
                    className="min-h-[42px] rounded-2xl bg-[#EFF3F0] hover:bg-emerald-950/10 text-[#0D1813] text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                  >
                    {copied ? (
                      <Check className="w-3.5 h-3.5 text-[#096841]" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                    <span>
                      {copied
                        ? lang === 'ar'
                          ? 'تم النسخ'
                          : 'Copied'
                        : lang === 'ar'
                        ? 'نسخ النص'
                        : 'Copy Text'}
                    </span>
                  </button>
                </div>
              </div>
            </div>
          ) : items.length === 0 ? (
            /* STEP: EMPTY CART */
            <div className="flex-1 flex flex-col items-center justify-center p-8 text-center">
              <div className="w-16 h-16 rounded-full bg-[#EFF3F0] text-[#096841]/45 flex items-center justify-center mb-4">
                <ShoppingBag className="w-8 h-8" />
              </div>
              <h3 className="text-base font-extrabold text-[#0D1813]">
                {lang === 'ar' ? 'السلة فارغة حالياً' : 'Your cart is empty'}
              </h3>
              <button
                type="button"
                onClick={handleCloseDrawer}
                className="mt-5 min-h-[44px] rounded-full bg-[#096841] text-white px-6 py-2.5 text-sm font-bold cursor-pointer"
              >
                {lang === 'ar' ? 'تصفح المنيو' : 'Browse Menu'}
              </button>
            </div>
          ) : (
            /* STEP: CART ITEMS & CUSTOMER DETAILS FORM */
            <form onSubmit={handleProceedToReview} className="flex-1 flex flex-col min-h-0">
              <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-5">
                {/* Cart Items */}
                <div className="space-y-3">
                  {items.map((item) => {
                    const name = lang === 'ar' ? item.nameAr : item.nameEn;
                    const details = lang === 'ar' ? item.detailsAr : item.detailsEn;
                    const isEditingNote = editingNoteKey === item.cartKey;
                    return (
                      <div
                        key={item.cartKey}
                        className="rounded-3xl bg-white p-3.5 border border-emerald-950/8 shadow-sm space-y-2.5"
                      >
                        <div className="flex items-start gap-3">
                          {item.type === 'custom_mix' ? (
                            <div
                              className="w-14 h-16 rounded-t-full rounded-b-xl shrink-0 border border-black/10"
                              style={{
                                background: `linear-gradient(160deg, ${
                                  item.primaryColor || '#096841'
                                }, ${item.secondaryColor || '#F59E0B'})`,
                              }}
                            />
                          ) : (
                            <div className="w-16 h-16 rounded-2xl overflow-hidden bg-[#EFF3F0] shrink-0">
                              <SmartImage
                                src={item.imageUrl || ''}
                                alt={name}
                                className="w-full h-full object-cover"
                              />
                            </div>
                          )}

                          <div className="flex-1 min-w-0">
                            <div className="flex items-start justify-between gap-2">
                              <h3 className="text-sm font-extrabold text-[#0D1813] leading-snug">
                                {name}
                              </h3>
                              <button
                                type="button"
                                onClick={() => onRemoveItem(item.cartKey)}
                                aria-label={lang === 'ar' ? 'حذف' : 'Remove'}
                                className="min-h-[32px] min-w-[32px] rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 flex items-center justify-center cursor-pointer shrink-0"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>

                            {details && details.length > 0 && (
                              <div className="mt-1 space-y-0.5 text-[11px] text-slate-500">
                                {details.map((line, i) => (
                                  <p key={i} className="leading-snug">
                                    • {line}
                                  </p>
                                ))}
                              </div>
                            )}

                            <div className="mt-2.5 flex items-center justify-between gap-2">
                              <span className="text-sm font-extrabold text-[#096841] tabular-nums">
                                {formatIQD(item.unitPriceIqd * item.quantity, lang)}
                              </span>

                              <div className="flex items-center gap-1.5 bg-[#EFF3F0] rounded-xl p-1">
                                <button
                                  type="button"
                                  onClick={() => onUpdateQuantity(item.cartKey, -1)}
                                  aria-label={lang === 'ar' ? 'تقليل' : 'Decrease'}
                                  className="w-8 h-8 rounded-lg bg-white text-[#0D1813] hover:bg-slate-50 flex items-center justify-center shadow-xs cursor-pointer"
                                >
                                  <Minus className="w-3.5 h-3.5" />
                                </button>
                                <span className="w-7 text-center text-xs font-extrabold text-[#0D1813] tabular-nums">
                                  {item.quantity}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => onUpdateQuantity(item.cartKey, 1)}
                                  aria-label={lang === 'ar' ? 'زيادة' : 'Increase'}
                                  className="w-8 h-8 rounded-lg bg-[#096841] text-white hover:bg-[#075233] flex items-center justify-center shadow-xs cursor-pointer"
                                >
                                  <Plus className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </div>
                          </div>
                        </div>

                        {/* Item Note */}
                        {isEditingNote || item.note ? (
                          <div className="pt-2 border-t border-emerald-950/6 flex items-center gap-2">
                            <input
                              type="text"
                              value={item.note || ''}
                              onChange={(e) => onUpdateItemNote(item.cartKey, e.target.value)}
                              placeholder={
                                lang === 'ar' ? 'ملاحظة للصنف (مثال: سكر قليل)' : 'Item note'
                              }
                              className="flex-1 rounded-xl bg-[#F8FAF8] border border-emerald-950/10 px-3 py-1.5 text-xs text-[#0D1813] outline-none focus:border-[#096841]"
                            />
                            {isEditingNote && (
                              <button
                                type="button"
                                onClick={() => setEditingNoteKey(null)}
                                className="text-xs font-bold text-[#096841] px-2 py-1 cursor-pointer"
                              >
                                {lang === 'ar' ? 'تم' : 'Done'}
                              </button>
                            )}
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setEditingNoteKey(item.cartKey)}
                            className="text-[11px] font-semibold text-slate-400 hover:text-[#096841] cursor-pointer"
                          >
                            + {lang === 'ar' ? 'إضافة ملاحظة' : 'Add note'}
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>

                {/* Order Type Selector: Delivery / Dine-In / Pickup */}
                <div className="rounded-3xl bg-white p-4 border border-emerald-950/8 space-y-4">
                  <h3 className="text-sm font-extrabold text-[#0D1813]">
                    {lang === 'ar' ? 'طريقة الطلب' : 'Order Type'}
                  </h3>

                  <div
                    className={`grid gap-2 ${
                      availableModes.length === 3
                        ? 'grid-cols-3'
                        : availableModes.length === 2
                        ? 'grid-cols-2'
                        : 'grid-cols-1'
                    }`}
                  >
                    {availableModes.map((mode) => {
                      const active = orderType === mode.id;
                      const Icon =
                        mode.id === 'delivery'
                          ? Bike
                          : mode.id === 'dine_in'
                          ? UtensilsCrossed
                          : Store;
                      return (
                        <button
                          key={mode.id}
                          type="button"
                          onClick={() => {
                            setSelectedOrderType(mode.id);
                            setFormError('');
                          }}
                          className={`min-h-[60px] rounded-2xl px-2 py-2.5 flex flex-col items-center justify-center gap-1 text-xs font-bold border transition-all cursor-pointer ${
                            active
                              ? 'bg-[#096841] text-white border-[#096841] shadow-sm'
                              : 'bg-[#F8FAF8] text-[#0D1813] border-emerald-950/10 hover:bg-[#EFF3F0]'
                          }`}
                        >
                          <Icon className="w-4 h-4" />
                          <span className="whitespace-nowrap">
                            {lang === 'ar' ? mode.ar : mode.en}
                          </span>
                          {mode.id === 'delivery' && (
                            <span
                              className={`text-[10px] tabular-nums ${
                                active ? 'text-amber-200' : 'text-slate-500'
                              }`}
                            >
                              {formatIQD(configuredDeliveryFee, lang)}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>

                  {/* Dynamic Form Fields */}
                  <div className="space-y-3 pt-1">
                    <div>
                      <label className="block text-xs font-bold text-slate-600 mb-1">
                        {lang === 'ar' ? 'الاسم *' : 'Name *'}
                      </label>
                      <input
                        type="text"
                        required
                        value={customerName}
                        onChange={(e) => setCustomerName(e.target.value)}
                        placeholder={lang === 'ar' ? 'الاسم الكريم' : 'Your full name'}
                        className="w-full min-h-[44px] rounded-2xl bg-[#F8FAF8] border border-emerald-950/12 px-3.5 py-2.5 text-sm outline-none focus:border-[#096841]"
                      />
                    </div>

                    {orderType === 'dine_in' && (
                      <div>
                        <label className="block text-xs font-bold text-slate-600 mb-1">
                          {lang === 'ar' ? 'رقم الطاولة *' : 'Table Number *'}
                        </label>
                        <input
                          type="text"
                          required
                          value={tableNumber}
                          onChange={(e) => setTableNumber(e.target.value)}
                          placeholder={lang === 'ar' ? 'مثال: طاولة 5' : 'e.g. Table 5'}
                          className="w-full min-h-[44px] rounded-2xl bg-[#F8FAF8] border border-emerald-950/12 px-3.5 py-2.5 text-sm outline-none focus:border-[#096841]"
                        />
                      </div>
                    )}

                    {(orderType === 'delivery' || orderType === 'pickup') && (
                      <div>
                        <label className="block text-xs font-bold text-slate-600 mb-1">
                          {lang === 'ar' ? 'رقم الهاتف *' : 'Phone Number *'}
                        </label>
                        <input
                          type="tel"
                          required
                          dir="ltr"
                          value={phone}
                          onChange={(e) => setPhone(e.target.value)}
                          placeholder="0770 000 0000"
                          className="w-full min-h-[44px] rounded-2xl bg-[#F8FAF8] border border-emerald-950/12 px-3.5 py-2.5 text-sm text-start outline-none focus:border-[#096841]"
                        />
                      </div>
                    )}

                    {orderType === 'delivery' && (
                      <div>
                        <label className="block text-xs font-bold text-slate-600 mb-1">
                          {lang === 'ar' ? 'عنوان التوصيل وأقرب نقطة دالة *' : 'Delivery Address *'}
                        </label>
                        <textarea
                          rows={2}
                          required
                          value={address}
                          onChange={(e) => setAddress(e.target.value)}
                          placeholder={
                            lang === 'ar'
                              ? 'المنطقة، الشارع، أقرب نقطة دالة'
                              : 'District, street, landmark'
                          }
                          className="w-full rounded-2xl bg-[#F8FAF8] border border-emerald-950/12 px-3.5 py-2.5 text-sm outline-none focus:border-[#096841]"
                        />
                      </div>
                    )}

                    {orderType === 'pickup' && (
                      <div>
                        <label className="block text-xs font-bold text-slate-600 mb-1.5">
                          {lang === 'ar' ? 'موعد الاستلام' : 'Pickup Time'}
                        </label>
                        <div className="flex flex-wrap gap-1.5 mb-2">
                          {pickupPresets.map((preset) => (
                            <button
                              key={preset}
                              type="button"
                              onClick={() => setPickupTime(preset)}
                              className={`min-h-[36px] rounded-xl px-3 py-1.5 text-xs font-bold transition-colors cursor-pointer ${
                                pickupTime === preset
                                  ? 'bg-[#0D1813] text-white'
                                  : 'bg-[#EFF3F0] text-[#0D1813] hover:bg-emerald-950/10'
                              }`}
                            >
                              {preset}
                            </button>
                          ))}
                        </div>
                        <input
                          type="text"
                          value={pickupTime}
                          onChange={(e) => setPickupTime(e.target.value)}
                          placeholder={lang === 'ar' ? 'أو حدد وقتاً آخر' : 'Or specify time'}
                          className="w-full min-h-[40px] rounded-xl bg-[#F8FAF8] border border-emerald-950/12 px-3 py-2 text-xs outline-none focus:border-[#096841]"
                        />
                      </div>
                    )}

                    <div>
                      <label className="block text-xs font-bold text-slate-600 mb-1">
                        {lang === 'ar' ? 'ملاحظات إضافية' : 'Additional Notes'}
                      </label>
                      <input
                        type="text"
                        value={notes}
                        onChange={(e) => setNotes(e.target.value)}
                        placeholder={lang === 'ar' ? 'اختياري' : 'Optional'}
                        className="w-full min-h-[42px] rounded-2xl bg-[#F8FAF8] border border-emerald-950/12 px-3.5 py-2 text-sm outline-none focus:border-[#096841]"
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* Sticky Checkout Footer */}
              <div className="bg-white border-t border-emerald-950/10 p-4 sm:p-5 space-y-3 shrink-0">
                {formError && (
                  <p className="text-xs font-bold text-rose-600 bg-rose-50 px-3.5 py-2 rounded-xl">
                    {formError}
                  </p>
                )}

                <div className="space-y-1.5 text-xs">
                  <div className="flex items-center justify-between text-slate-600">
                    <span>{lang === 'ar' ? 'المجموع الفرعي' : 'Subtotal'}</span>
                    <span className="font-bold tabular-nums">{formatIQD(subtotalIqd, lang)}</span>
                  </div>
                  {orderType === 'delivery' && (
                    <div className="flex items-center justify-between text-slate-600">
                      <span>{lang === 'ar' ? 'أجرة التوصيل' : 'Delivery Fee'}</span>
                      <span className="font-bold text-amber-700 tabular-nums">
                        {formatIQD(activeDeliveryFee, lang)}
                      </span>
                    </div>
                  )}
                  <div className="flex items-center justify-between pt-1.5 border-t border-emerald-950/8 text-sm sm:text-base font-extrabold text-[#0D1813]">
                    <span>{lang === 'ar' ? 'الإجمالي النهائي' : 'Total'}</span>
                    <span className="text-[#096841] tabular-nums">
                      {formatIQD(finalTotalIqd, lang)}
                    </span>
                  </div>
                </div>

                <button
                  type="submit"
                  className="w-full min-h-[48px] rounded-2xl bg-[#096841] hover:bg-[#075233] text-white font-extrabold text-sm flex items-center justify-center gap-2 shadow-lg transition-colors cursor-pointer"
                >
                  <span>{lang === 'ar' ? 'إرسال الطلب' : 'Submit Order'}</span>
                  {lang === 'ar' ? (
                    <ArrowLeft className="w-4 h-4" />
                  ) : (
                    <ArrowRight className="w-4 h-4" />
                  )}
                </button>
              </div>
            </form>
          )}
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
