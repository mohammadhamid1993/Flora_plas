import {useCallback, useEffect, useState} from 'react';
import type {Language} from '../types/menu';

export function formatIQD(amount: number, lang: Language = 'ar'): string {
  const formatted = new Intl.NumberFormat('en-US').format(Math.round(amount));
  return lang === 'ar' ? `${formatted} د.ع` : `${formatted} IQD`;
}

const FAVORITES_STORAGE_KEY = 'flora_bliss_favorites_v1';
const SAVED_MIXES_STORAGE_KEY = 'flora_bliss_saved_mixes_v1';

export interface SavedMixOptionDetail {
  id: number;
  nameAr: string;
  nameEn: string;
  colorHex: string;
  extraPriceIqd: number;
}

export interface SavedMixGroupDetail {
  groupKey: string;
  groupNameAr: string;
  groupNameEn: string;
  options: SavedMixOptionDetail[];
}

export interface SavedMix {
  id: string;
  name: string;
  createdAt: string;
  selectedMap: Record<string, number[]>;
  details?: SavedMixGroupDetail[];
  itemsSummaryAr: string[];
  itemsSummaryEn: string[];
  estimatedPrice: number;
  primaryColor: string;
  secondaryColor: string;
  visual?: {
    hasMilk: boolean;
    hasCream: boolean;
    hasBoba: boolean;
    hasGarnish: boolean;
    iceCount: number;
  };
}

export function useFavorites() {
  const [favoriteIds, setFavoriteIds] = useState<number[]>(() => {
    try {
      const raw = localStorage.getItem(FAVORITES_STORAGE_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed.filter((n) => typeof n === 'number') : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(FAVORITES_STORAGE_KEY, JSON.stringify(favoriteIds));
    } catch {
      // ignore storage quota issues
    }
  }, [favoriteIds]);

  const toggleFavorite = useCallback((productId: number) => {
    setFavoriteIds((prev) =>
      prev.includes(productId) ? prev.filter((id) => id !== productId) : [...prev, productId]
    );
  }, []);

  const isFavorite = useCallback(
    (productId: number) => favoriteIds.includes(productId),
    [favoriteIds]
  );

  return {favoriteIds, toggleFavorite, isFavorite};
}

export function useSavedMixes() {
  const [savedMixes, setSavedMixes] = useState<SavedMix[]>(() => {
    try {
      const raw = localStorage.getItem(SAVED_MIXES_STORAGE_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(SAVED_MIXES_STORAGE_KEY, JSON.stringify(savedMixes));
    } catch {
      // ignore storage quota issues
    }
  }, [savedMixes]);

  const saveMix = useCallback((mix: Omit<SavedMix, 'id' | 'createdAt'>): SavedMix => {
    const newMix: SavedMix = {
      ...mix,
      id: `mix-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      createdAt: new Date().toISOString(),
    };
    setSavedMixes((prev) => [newMix, ...prev].slice(0, 30));
    return newMix;
  }, []);

  const deleteMix = useCallback((id: string) => {
    setSavedMixes((prev) => prev.filter((m) => m.id !== id));
  }, []);

  return {savedMixes, saveMix, deleteMix};
}

export function downloadMixRecipeCard(
  mix: {
    name: string;
    items: string[];
    estimatedPrice: number;
    primaryColor: string;
    secondaryColor: string;
  },
  lang: Language
): void {
  const canvas = document.createElement('canvas');
  canvas.width = 900;
  canvas.height = 1200;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  // Deep luxury emerald backdrop
  const bg = ctx.createLinearGradient(0, 0, 900, 1200);
  bg.addColorStop(0, '#096841');
  bg.addColorStop(0.6, '#053A24');
  bg.addColorStop(1, '#032416');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 900, 1200);

  // Subtle champagne gold frame
  ctx.strokeStyle = 'rgba(245, 158, 11, 0.45)';
  ctx.lineWidth = 3;
  ctx.strokeRect(36, 36, 828, 1128);

  // Header brand
  ctx.fillStyle = '#FDE68A';
  ctx.font = 'bold 26px Cairo, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('FLORA BLISS · فلورا بلس', 450, 108);

  // Drink swatch circle
  const orb = ctx.createLinearGradient(350, 160, 550, 360);
  orb.addColorStop(0, mix.primaryColor);
  orb.addColorStop(1, mix.secondaryColor);
  ctx.fillStyle = orb;
  ctx.beginPath();
  ctx.arc(450, 260, 96, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.65)';
  ctx.lineWidth = 5;
  ctx.stroke();

  // Title
  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'bold 42px Cairo, sans-serif';
  ctx.fillText(mix.name, 450, 425);

  ctx.fillStyle = '#A7F3D0';
  ctx.font = '600 22px Cairo, sans-serif';
  ctx.fillText(
    lang === 'ar' ? 'بطاقة تركيبة مشروبك' : 'Custom Drink Recipe',
    450,
    468
  );

  // Divider
  ctx.strokeStyle = 'rgba(255,255,255,0.16)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(110, 505);
  ctx.lineTo(790, 505);
  ctx.stroke();

  // Ingredients list (dynamic line spacing so all details fit cleanly)
  const itemsToDraw = mix.items.slice(0, 12);
  const availableHeight = 460;
  const lineStep = Math.min(50, Math.max(34, Math.floor(availableHeight / Math.max(1, itemsToDraw.length))));
  const fontSize = lineStep < 42 ? 22 : 25;

  ctx.textAlign = lang === 'ar' ? 'right' : 'left';
  ctx.fillStyle = '#ECFDF5';
  ctx.font = `600 ${fontSize}px Cairo, sans-serif`;
  const startX = lang === 'ar' ? 770 : 130;
  itemsToDraw.forEach((line, idx) => {
    ctx.fillText(`•  ${line}`, startX, 560 + idx * lineStep, 640);
  });

  // Price Box at bottom
  ctx.fillStyle = 'rgba(255,255,255,0.08)';
  ctx.fillRect(110, 1030, 680, 90);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#FCD34D';
  ctx.font = 'bold 34px Cairo, sans-serif';
  ctx.fillText(
    `${lang === 'ar' ? 'السعر التقديري:' : 'Estimated Price:'} ${formatIQD(mix.estimatedPrice, lang)}`,
    450,
    1087
  );

  const link = document.createElement('a');
  link.download = `flora-bliss-mix-${Date.now()}.png`;
  link.href = canvas.toDataURL('image/png');
  link.click();
}

export async function compressImageToWebP(
  file: File,
  maxDim = 1080,
  quality = 0.84
): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read file'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image file'));
      img.onload = () => {
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const targetW = Math.max(1, Math.round(img.width * scale));
        const targetH = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = targetW;
        canvas.height = targetH;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas context unavailable'));
          return;
        }
        ctx.drawImage(img, 0, 0, targetW, targetH);
        const webpUrl = canvas.toDataURL('image/webp', quality);
        if (webpUrl.startsWith('data:image/webp')) {
          resolve(webpUrl);
        } else {
          resolve(canvas.toDataURL('image/jpeg', quality));
        }
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}
