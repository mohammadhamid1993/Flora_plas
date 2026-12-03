import fs from 'node:fs';
import path from 'node:path';
import {
  SEED_BANNERS,
  SEED_CATEGORIES,
  SEED_CUSTOMIZATION_GROUPS,
  SEED_SEARCH_CONFIG,
  SEED_SETTINGS,
  STUDIO_IMAGES,
} from './seedData.ts';
import type {
  Banner,
  Category,
  CustomizationGroup,
  CustomizationOption,
  MenuBundle,
  Product,
  ProductBadge,
  RestaurantSettings,
  SearchConfig,
} from '../src/types/menu.ts';

export interface AdminUserRecord {
  id: number;
  username: string;
  password_hash: string;
  created_at: string;
  updated_at: string;
}

const DATA_DIR = path.resolve(process.cwd(), 'data');
const SRC_DATA_DIR = path.resolve(process.cwd(), 'src/data');
export const PROJECT_IMAGES_DIR = path.resolve(process.cwd(), 'src/assets/images');
export const PROJECT_UPLOADS_DIR = path.resolve(PROJECT_IMAGES_DIR, 'uploads');
export const MENU_DATA_PATH = path.resolve(SRC_DATA_DIR, 'menuData.json');
export const ADMIN_DATA_PATH = path.resolve(DATA_DIR, 'admin.json');

let cachedMenuStore: MenuBundle | null = null;

function ensureDirs(): void {
  for (const dir of [DATA_DIR, SRC_DATA_DIR, PROJECT_IMAGES_DIR, PROJECT_UPLOADS_DIR]) {
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, {recursive: true});
    }
  }
}

function writeJsonAtomic(filePath: string, payload: unknown): void {
  ensureDirs();
  const tmpPath = `${filePath}.${process.pid}.tmp`;
  fs.writeFileSync(tmpPath, `${JSON.stringify(payload, null, 2)}\n`, 'utf8');
  fs.renameSync(tmpPath, filePath);
}

function buildSeedBundle(): MenuBundle {
  const settings: RestaurantSettings = {
    id: 1,
    ...SEED_SETTINGS,
    menu_version: 1,
  };

  const categories: Category[] = [];
  const products: Product[] = [];
  let nextProductId = 1;

  SEED_CATEGORIES.forEach((cat, catIdx) => {
    const categoryId = catIdx + 1;
    categories.push({
      id: categoryId,
      slug: cat.slug,
      name_ar: cat.name_ar,
      name_en: cat.name_en,
      description_ar: cat.description_ar,
      description_en: cat.description_en,
      image_url: cat.image_url,
      cover_url: cat.cover_url,
      accent_color: cat.accent_color,
      sort_order: catIdx + 1,
      is_visible: 1,
    });

    cat.items.forEach((item, prodIdx) => {
      const img = item.image_url || cat.image_url || STUDIO_IMAGES.juices;
      products.push({
        id: nextProductId++,
        category_id: categoryId,
        name_ar: item.name_ar,
        name_en: item.name_en,
        description_ar: item.description_ar,
        description_en: item.description_en,
        price_iqd: item.price_iqd,
        image_url: img,
        thumbnail_url: img,
        badge: (item.badge ?? null) as ProductBadge,
        serving_size: item.serving_size ?? '350 مل',
        calories: item.calories ?? 180,
        sort_order: prodIdx + 1,
        is_visible: 1,
        ingredients_ar: [...item.ingredients_ar],
        ingredients_en: [...item.ingredients_en],
        keywords_ar: [],
        keywords_en: [],
        options: [],
      });
    });
  });

  let nextOptId = 1;
  const customizationGroups: CustomizationGroup[] = SEED_CUSTOMIZATION_GROUPS.map((grp, gIdx) => {
    const groupId = gIdx + 1;
    const options: CustomizationOption[] = grp.options.map((opt, oIdx) => ({
      id: nextOptId++,
      group_id: groupId,
      name_ar: opt.name_ar,
      name_en: opt.name_en,
      extra_price_iqd: opt.extra_price_iqd,
      color_hex: opt.color_hex,
      sort_order: oIdx + 1,
      is_visible: 1,
    }));
    return {
      id: groupId,
      key: grp.key,
      name_ar: grp.name_ar,
      name_en: grp.name_en,
      selection_type: grp.selection_type,
      sort_order: gIdx + 1,
      is_visible: 1,
      options,
    };
  });

  const banners: Banner[] = SEED_BANNERS.map((b, bIdx) => ({
    id: bIdx + 1,
    ...b,
  }));

  const searchConfig: SearchConfig = {
    ...SEED_SEARCH_CONFIG,
    trending_ar: [...SEED_SEARCH_CONFIG.trending_ar],
    trending_en: [...SEED_SEARCH_CONFIG.trending_en],
  };

  return {
    settings,
    searchConfig,
    categories,
    products,
    customizationGroups,
    banners,
    version: 1,
  };
}

function normalizeStore(raw: Partial<MenuBundle>): MenuBundle {
  const seed = buildSeedBundle();
  const settings: RestaurantSettings = {
    ...seed.settings,
    ...(raw.settings || {}),
    id: 1,
  };
  const searchConfig: SearchConfig = {
    ...seed.searchConfig,
    ...(raw.searchConfig || {}),
    trending_ar: Array.isArray(raw.searchConfig?.trending_ar)
      ? raw.searchConfig.trending_ar
      : seed.searchConfig.trending_ar,
    trending_en: Array.isArray(raw.searchConfig?.trending_en)
      ? raw.searchConfig.trending_en
      : seed.searchConfig.trending_en,
  };
  const version =
    typeof raw.version === 'number'
      ? raw.version
      : typeof settings.menu_version === 'number'
      ? settings.menu_version
      : 1;
  settings.menu_version = version;

  return {
    settings,
    searchConfig,
    categories: Array.isArray(raw.categories) ? raw.categories : seed.categories,
    products: Array.isArray(raw.products)
      ? raw.products.map((p) => ({
          ...p,
          ingredients_ar: Array.isArray(p.ingredients_ar) ? p.ingredients_ar : [],
          ingredients_en: Array.isArray(p.ingredients_en) ? p.ingredients_en : [],
          keywords_ar: Array.isArray(p.keywords_ar) ? p.keywords_ar : [],
          keywords_en: Array.isArray(p.keywords_en) ? p.keywords_en : [],
          options: Array.isArray(p.options) ? p.options : [],
        }))
      : seed.products,
    customizationGroups: Array.isArray(raw.customizationGroups)
      ? raw.customizationGroups
      : seed.customizationGroups,
    banners: Array.isArray(raw.banners) ? raw.banners : seed.banners,
    version,
  };
}

export function initDatabase(): void {
  ensureDirs();
  if (!fs.existsSync(MENU_DATA_PATH)) {
    const initial = buildSeedBundle();
    writeJsonAtomic(MENU_DATA_PATH, initial);
    cachedMenuStore = initial;
  } else {
    try {
      const parsed = JSON.parse(fs.readFileSync(MENU_DATA_PATH, 'utf8')) as Partial<MenuBundle>;
      cachedMenuStore = normalizeStore(parsed);
    } catch {
      const initial = buildSeedBundle();
      writeJsonAtomic(MENU_DATA_PATH, initial);
      cachedMenuStore = initial;
    }
  }

  if (!fs.existsSync(ADMIN_DATA_PATH)) {
    writeJsonAtomic(ADMIN_DATA_PATH, {users: []});
  }
}

export function readMenuStore(): MenuBundle {
  if (!cachedMenuStore) {
    initDatabase();
  }
  return structuredClone(cachedMenuStore!);
}

export function writeMenuStore(next: MenuBundle, bumpVersion = true): number {
  const normalized = normalizeStore(next);
  if (bumpVersion) {
    normalized.version = (normalized.version || 1) + 1;
    normalized.settings.menu_version = normalized.version;
  }
  writeJsonAtomic(MENU_DATA_PATH, normalized);
  cachedMenuStore = structuredClone(normalized);
  return normalized.version;
}

export function getMenuVersion(): number {
  const store = readMenuStore();
  return store.version || 1;
}

export function getPublicMenuBundle(): MenuBundle {
  const store = readMenuStore();
  const visibleCategoryIds = new Set(
    store.categories.filter((c) => c.is_visible === 1).map((c) => c.id)
  );

  const categories = [...store.categories]
    .filter((c) => c.is_visible === 1)
    .sort((a, b) => a.sort_order - b.sort_order || a.id - b.id);

  const products = [...store.products]
    .filter((p) => p.is_visible === 1 && visibleCategoryIds.has(p.category_id))
    .sort((a, b) => a.sort_order - b.sort_order || a.id - b.id);

  const customizationGroups = store.settings.builder_enabled
    ? [...store.customizationGroups]
        .filter((g) => g.is_visible === 1)
        .sort((a, b) => a.sort_order - b.sort_order || a.id - b.id)
        .map((g) => ({
          ...g,
          options: [...g.options]
            .filter((o) => o.is_visible === 1)
            .sort((a, b) => a.sort_order - b.sort_order || a.id - b.id),
        }))
    : [];

  const today = new Date().toISOString().slice(0, 10);
  const banners = store.settings.banners_enabled
    ? [...store.banners]
        .filter(
          (b) =>
            b.is_visible === 1 &&
            (!b.start_date || b.start_date <= today) &&
            (!b.end_date || b.end_date >= today)
        )
        .sort((a, b) => a.sort_order - b.sort_order || a.id - b.id)
    : [];

  return {
    settings: store.settings,
    searchConfig: store.searchConfig,
    categories,
    products,
    customizationGroups,
    banners,
    version: store.version,
  };
}

export function getAdminBundle(): MenuBundle {
  const store = readMenuStore();
  return {
    settings: store.settings,
    searchConfig: store.searchConfig,
    categories: [...store.categories].sort((a, b) => a.sort_order - b.sort_order || a.id - b.id),
    products: [...store.products].sort((a, b) => a.sort_order - b.sort_order || a.id - b.id),
    customizationGroups: [...store.customizationGroups]
      .sort((a, b) => a.sort_order - b.sort_order || a.id - b.id)
      .map((g) => ({
        ...g,
        options: [...g.options].sort((a, b) => a.sort_order - b.sort_order || a.id - b.id),
      })),
    banners: [...store.banners].sort((a, b) => a.sort_order - b.sort_order || a.id - b.id),
    version: store.version,
  };
}

export function readAdminUsers(): AdminUserRecord[] {
  ensureDirs();
  if (!fs.existsSync(ADMIN_DATA_PATH)) {
    return [];
  }
  try {
    const raw = JSON.parse(fs.readFileSync(ADMIN_DATA_PATH, 'utf8')) as {
      users?: AdminUserRecord[];
    };
    return Array.isArray(raw.users) ? raw.users : [];
  } catch {
    return [];
  }
}

export function writeAdminUsers(users: AdminUserRecord[]): void {
  writeJsonAtomic(ADMIN_DATA_PATH, {users});
}
