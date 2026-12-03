import {useCallback, useEffect, useMemo, useState} from 'react';
import type {Language, RestaurantSettings} from '../types/menu';
import {formatIQD} from './format';

export type OrderType = 'delivery' | 'dine_in' | 'pickup';

export interface CartItem {
  cartKey: string;
  type: 'product' | 'custom_mix';
  productId?: number;
  nameAr: string;
  nameEn: string;
  unitPriceIqd: number;
  quantity: number;
  imageUrl?: string;
  primaryColor?: string;
  secondaryColor?: string;
  detailsAr?: string[];
  detailsEn?: string[];
  note?: string;
}

export interface OrderCustomerDetails {
  orderType: OrderType;
  customerName: string;
  phone: string;
  tableNumber: string;
  address: string;
  pickupTime: string;
  notes: string;
}

const CART_STORAGE_KEY = 'flora_bliss_cart_v1';

export function useCart() {
  const [items, setItems] = useState<CartItem[]>(() => {
    try {
      const raw = localStorage.getItem(CART_STORAGE_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(items));
    } catch {
      // ignore storage quota errors
    }
  }, [items]);

  const addItem = useCallback((newItem: Omit<CartItem, 'quantity'>, qty = 1) => {
    const safeQty = Math.max(1, Math.round(qty));
    setItems((prev) => {
      const idx = prev.findIndex((item) => item.cartKey === newItem.cartKey);
      if (idx !== -1) {
        const updated = [...prev];
        updated[idx] = {
          ...updated[idx],
          quantity: updated[idx].quantity + safeQty,
          note: newItem.note ?? updated[idx].note,
        };
        return updated;
      }
      return [...prev, {...newItem, quantity: safeQty}];
    });
  }, []);

  const updateQuantity = useCallback((cartKey: string, delta: number) => {
    setItems((prev) =>
      prev
        .map((item) =>
          item.cartKey === cartKey ? {...item, quantity: item.quantity + delta} : item
        )
        .filter((item) => item.quantity > 0)
    );
  }, []);

  const updateItemNote = useCallback((cartKey: string, note: string) => {
    setItems((prev) =>
      prev.map((item) => (item.cartKey === cartKey ? {...item, note} : item))
    );
  }, []);

  const removeItem = useCallback((cartKey: string) => {
    setItems((prev) => prev.filter((item) => item.cartKey !== cartKey));
  }, []);

  const clearCart = useCallback(() => {
    setItems([]);
  }, []);

  const totalCount = useMemo(
    () => items.reduce((sum, item) => sum + item.quantity, 0),
    [items]
  );

  const subtotalIqd = useMemo(
    () => items.reduce((sum, item) => sum + item.unitPriceIqd * item.quantity, 0),
    [items]
  );

  return {
    items,
    totalCount,
    subtotalIqd,
    addItem,
    updateQuantity,
    updateItemNote,
    removeItem,
    clearCart,
  };
}

export function extractWhatsAppDigits(settings: RestaurantSettings): string {
  const fromUrl = (settings.whatsapp_url || '').trim();
  if (fromUrl) {
    const digits = fromUrl.replace(/[^\d]/g, '');
    if (digits.length >= 7) {
      return digits.startsWith('0') ? `964${digits.slice(1)}` : digits;
    }
  }
  const fromPhone = (settings.phone_primary || '').replace(/[^\d]/g, '');
  if (fromPhone.length >= 7) {
    return fromPhone.startsWith('0') ? `964${fromPhone.slice(1)}` : fromPhone;
  }
  return '';
}

export function buildWhatsAppOrderMessage(params: {
  settings: RestaurantSettings;
  items: CartItem[];
  customer: OrderCustomerDetails;
  subtotalIqd: number;
  deliveryFeeIqd: number;
  totalIqd: number;
  lang: Language;
}): string {
  const {settings, items, customer, subtotalIqd, deliveryFeeIqd, totalIqd, lang} = params;
  const isAr = lang === 'ar';
  const brand = isAr ? settings.name_ar : settings.name_en;

  const orderTypeLabel = (() => {
    if (customer.orderType === 'delivery') return isAr ? 'توصيل للمنزل' : 'Delivery';
    if (customer.orderType === 'dine_in') return isAr ? 'حجز صالة (داخل المحل)' : 'Dine-In (Table)';
    return isAr ? 'حجز استلام من المحل' : 'Store Pickup';
  })();

  const lines: string[] = [];
  lines.push(isAr ? `طلب جديد — ${brand}` : `New Order — ${brand}`);
  lines.push(`━━━━━━━━━━━━━━━━`);
  lines.push(`${isAr ? 'نوع الطلب:' : 'Order Type:'} ${orderTypeLabel}`);
  lines.push(`${isAr ? 'الاسم:' : 'Name:'} ${customer.customerName.trim()}`);

  if (customer.orderType === 'dine_in') {
    lines.push(`${isAr ? 'رقم الطاولة:' : 'Table No.:'} ${customer.tableNumber.trim()}`);
  } else if (customer.orderType === 'delivery') {
    lines.push(`${isAr ? 'رقم الهاتف:' : 'Phone:'} ${customer.phone.trim()}`);
    lines.push(`${isAr ? 'العنوان:' : 'Address:'} ${customer.address.trim()}`);
  } else {
    lines.push(`${isAr ? 'رقم الهاتف:' : 'Phone:'} ${customer.phone.trim()}`);
    if (customer.pickupTime.trim()) {
      lines.push(`${isAr ? 'موعد الاستلام:' : 'Pickup Time:'} ${customer.pickupTime.trim()}`);
    }
  }

  lines.push('');
  lines.push(isAr ? 'تفاصيل الطلب:' : 'Order Items:');
  items.forEach((item, idx) => {
    const name = isAr ? item.nameAr : item.nameEn;
    const lineTotal = formatIQD(item.unitPriceIqd * item.quantity, lang);
    lines.push(`${idx + 1}. ${name} × ${item.quantity} — ${lineTotal}`);
    const details = isAr ? item.detailsAr : item.detailsEn;
    if (details && details.length > 0) {
      details.forEach((d) => {
        lines.push(`   • ${d}`);
      });
    }
    if (item.note && item.note.trim()) {
      lines.push(`   ${isAr ? 'ملاحظة:' : 'Note:'} ${item.note.trim()}`);
    }
  });

  lines.push('');
  lines.push(`━━━━━━━━━━━━━━━━`);
  lines.push(`${isAr ? 'المجموع الفرعي:' : 'Subtotal:'} ${formatIQD(subtotalIqd, lang)}`);
  if (customer.orderType === 'delivery') {
    lines.push(`${isAr ? 'أجرة التوصيل:' : 'Delivery Fee:'} ${formatIQD(deliveryFeeIqd, lang)}`);
  }
  lines.push(`${isAr ? 'الإجمالي النهائي:' : 'Total:'} ${formatIQD(totalIqd, lang)}`);

  if (customer.notes.trim()) {
    lines.push('');
    lines.push(`${isAr ? 'ملاحظات إضافية:' : 'Notes:'} ${customer.notes.trim()}`);
  }

  return lines.join('\n');
}

export function buildWhatsAppOrderUrl(settings: RestaurantSettings, message: string): string {
  const digits = extractWhatsAppDigits(settings);
  const encoded = encodeURIComponent(message);
  if (digits) {
    return `https://wa.me/${digits}?text=${encoded}`;
  }
  return `https://api.whatsapp.com/send?text=${encoded}`;
}
