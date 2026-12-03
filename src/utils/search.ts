import type {Category, Language, Product, ProductBadge, SearchConfig} from '../types/menu';

export interface SearchFilterState {
  query: string;
  categoryId: number | 'all';
  badge: ProductBadge | 'all';
  minPrice: number | null;
  maxPrice: number | null;
  maxCalories: number | null;
}

export type MatchSource = 'name' | 'keyword' | 'category' | 'ingredient' | 'description';

export interface ScoredProduct {
  product: Product;
  score: number;
  matchSource: MatchSource | null;
  matchHint?: string;
}

export function normalizeSearchText(input: string): string {
  return input
    .toLowerCase()
    .replace(/[\u064B-\u065F\u0670\u0640]/g, '') // strip Arabic tashkeel & tatweel
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .replace(/ؤ/g, 'و')
    .replace(/ئ/g, 'ي')
    .replace(/\s+/g, ' ')
    .trim();
}

export function searchAndScoreProducts(
  products: Product[],
  categoriesById: Map<number, Category>,
  filters: SearchFilterState,
  config: SearchConfig,
  lang: Language
): ScoredProduct[] {
  const normalizedQuery = normalizeSearchText(filters.query);
  const tokens = normalizedQuery ? normalizedQuery.split(' ').filter(Boolean) : [];

  const results: ScoredProduct[] = [];

  for (const product of products) {
    if (filters.categoryId !== 'all' && product.category_id !== filters.categoryId) {
      continue;
    }
    if (filters.badge !== 'all' && product.badge !== filters.badge) {
      continue;
    }
    if (filters.minPrice !== null && product.price_iqd < filters.minPrice) {
      continue;
    }
    if (filters.maxPrice !== null && product.price_iqd > filters.maxPrice) {
      continue;
    }
    if (
      filters.maxCalories !== null &&
      product.calories !== null &&
      product.calories > filters.maxCalories
    ) {
      continue;
    }

    if (tokens.length === 0) {
      results.push({product, score: 1, matchSource: null});
      continue;
    }

    const cat = categoriesById.get(product.category_id);
    const nameFields = [normalizeSearchText(product.name_ar), normalizeSearchText(product.name_en)];
    const keywordFields = config.search_by_keywords
      ? [
          ...(product.keywords_ar || []).map(normalizeSearchText),
          ...(product.keywords_en || []).map(normalizeSearchText),
        ]
      : [];
    const catFields = cat
      ? [normalizeSearchText(cat.name_ar), normalizeSearchText(cat.name_en)]
      : [];
    const ingPairs = config.search_by_ingredients
      ? [
          ...product.ingredients_ar.map((raw) => ({raw, norm: normalizeSearchText(raw)})),
          ...product.ingredients_en.map((raw) => ({raw, norm: normalizeSearchText(raw)})),
        ]
      : [];
    const descFields = config.search_by_description
      ? [
          normalizeSearchText(product.description_ar),
          normalizeSearchText(product.description_en),
        ]
      : [];

    let totalScore = 0;
    let bestSource: MatchSource | null = null;
    let matchHint: string | undefined;
    let allTokensMatched = true;

    for (const token of tokens) {
      let tokenScore = 0;

      if (nameFields.some((f) => f.includes(token))) {
        tokenScore = 100;
        if (nameFields.some((f) => f.startsWith(token))) tokenScore += 25;
        if (!bestSource) bestSource = 'name';
      } else if (keywordFields.some((f) => f.includes(token))) {
        tokenScore = 80;
        if (!bestSource) bestSource = 'keyword';
      } else if (catFields.some((f) => f.includes(token))) {
        tokenScore = 65;
        if (!bestSource) bestSource = 'category';
      } else {
        const matchedIng = ingPairs.find((ing) => ing.norm.includes(token));
        if (matchedIng) {
          tokenScore = 55;
          if (!bestSource) {
            bestSource = 'ingredient';
            matchHint = matchedIng.raw;
          }
        } else if (descFields.some((f) => f.includes(token))) {
          tokenScore = 30;
          if (!bestSource) bestSource = 'description';
        }
      }

      if (tokenScore === 0) {
        allTokensMatched = false;
        break;
      }
      totalScore += tokenScore;
    }

    if (allTokensMatched) {
      if (product.badge === 'popular') totalScore += 5;
      if (product.badge === 'featured') totalScore += 4;
      results.push({product, score: totalScore, matchSource: bestSource, matchHint});
    }
  }

  if (tokens.length > 0) {
    results.sort((a, b) => b.score - a.score || a.product.sort_order - b.product.sort_order);
  }

  return results;
}

export function getMatchSourceLabel(
  source: MatchSource | null,
  hint: string | undefined,
  lang: Language
): string | null {
  if (!source || source === 'name') return null;
  if (source === 'ingredient') {
    return lang === 'ar'
      ? `مكون: ${hint || ''}`
      : `Ingredient: ${hint || ''}`;
  }
  if (source === 'keyword') {
    return lang === 'ar' ? 'تطابق وسوم البحث' : 'Keyword match';
  }
  if (source === 'category') {
    return lang === 'ar' ? 'تطابق التصنيف' : 'Category match';
  }
  return lang === 'ar' ? 'تطابق الوصف' : 'Description match';
}

const RECENT_SEARCH_KEY = 'flora_bliss_recent_searches_v1';

export function loadRecentSearches(): string[] {
  try {
    const raw = localStorage.getItem(RECENT_SEARCH_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((s) => typeof s === 'string').slice(0, 6) : [];
  } catch {
    return [];
  }
}

export function saveRecentSearch(query: string): string[] {
  const clean = query.trim();
  if (clean.length < 2) return loadRecentSearches();
  const prev = loadRecentSearches().filter((s) => s.toLowerCase() !== clean.toLowerCase());
  const next = [clean, ...prev].slice(0, 6);
  try {
    localStorage.setItem(RECENT_SEARCH_KEY, JSON.stringify(next));
  } catch {
    // ignore storage errors
  }
  return next;
}

export function clearRecentSearches(): void {
  try {
    localStorage.removeItem(RECENT_SEARCH_KEY);
  } catch {
    // ignore
  }
}
